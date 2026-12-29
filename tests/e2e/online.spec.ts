import { readFileSync } from 'node:fs'
import { expect, type Page, test } from '@playwright/test'

/* eslint-disable @typescript-eslint/no-explicit-any */
type Shed = { game: any; input: any }
const read = <X>(page: Page, f: (s: Shed) => X): Promise<X> => page.evaluate(`(${f.toString()})(window.__shed)`)
const frames = (page: Page) => page.evaluate('new Promise(done => { let n = 0; const f = () => (++n > 4 ? done(1) : requestAnimationFrame(f)); f() })')
const skip = (page: Page, minutes: number) => page.evaluate(`window.__shed.skip(${minutes})`)
const use = async (page: Page, id: string) => {
  expect(await page.evaluate(`window.__shed.look(${JSON.stringify(id)})`), `can stand in front of ${id}`).toBe(true)
  await frames(page)
  await expect(page.locator('.prompt')).toBeVisible()
  await page.keyboard.press('KeyE')
  await frames(page)
}
/** Everything online that must survive closing the tab. */
const books = (page: Page) => read(page, s => {
  const { cash, owed, items, deliveries, crates, store, sales, orders, listings } = s.game.state
  return JSON.stringify({ cash, owed, deliveries, crates, store, sales, orders, live: listings.filter((l: any) => l.status !== 'closed').length, items: items.filter((i: any) => i.where.at !== 'curb').map((i: any) => [i.id, i.typeId, i.condition, i.where.at]) })
})
const reopen = async (page: Page) => {
  const before = await books(page)
  await page.reload()
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.waitForTimeout(300)
  expect(await books(page)).toBe(before)
}
const sit = async (page: Page, app: string) => {
  await use(page, 'computer')
  await expect.poll(() => read(page, s => s.input.mode)).toBe('computer')
  await page.waitForTimeout(700)
  for (const other of await page.locator('.win [aria-label^=Close]').all()) if (await other.isVisible()) await other.click()
  // The dock, because a notice can sit over the icons for a few seconds.
  await page.getByRole('button', { name: `${app} in dock` }).click()
}
const stand = async (page: Page) => {
  await page.getByText('HustleOS', { exact: true }).click()
  await page.getByText('Shut down').click()
  await expect.poll(() => read(page, s => s.input.mode)).toBe('walk')
}
const sleep = async (page: Page) => {
  const day = await read(page, s => Math.floor(s.game.state.now / 1440))
  await read(page, s => { s.game.state.now = Math.floor(s.game.state.now / 1440) * 1440 + 1300 })
  await use(page, 'bed')
  const stay = page.getByRole('button', { name: 'Sleep', exact: true })
  await page.waitForTimeout(250)
  if (await stay.isVisible()) await stay.click()
  await expect.poll(() => read(page, s => Math.floor(s.game.state.now / 1440))).toBe(day + 1)
  // You are stood by the bed when the screen clears, so nothing else can be looked at before that.
  await expect(page.locator('.fade.on')).toHaveCount(1)
  await expect(page.locator('.fade.on')).toHaveCount(0, { timeout: 8000 })
  await expect.poll(() => read(page, s => s.input.mode)).toBe('walk')
}

test('order from AliExcess, sell a box of fans, and run a store', async ({ page }) => {
  const problems: string[] = []
  page.on('pageerror', e => problems.push(e.message))
  page.on('console', m => { if (m.type() === 'error') problems.push(m.text()) })
  const advert = page.locator('.win[aria-label=Sponsored]')
  await page.addLocatorHandler(advert, async () => { await advert.locator('[aria-label^=Close]').dispatchEvent('click') })

  // Someone who last played before there was a supplier.
  await page.goto('/')
  await page.evaluate(text => localStorage.setItem('the-shed/save', text), readFileSync('tests/fixtures/save-v2-parcel.json', 'utf8'))
  await page.reload()
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.waitForTimeout(300)
  await read(page, s => { const g = s.game.state; g.cash = 40_000; g.stats.earned = 16_000; g.now = 5 * 1440 + 700; g.orders = []; g.flags.sawThrift = true; for (const l of g.listings) l.photo = null; for (const i of g.items) if (i.where.at === 'pockets') i.where = { at: 'placed', zone: 'yard', x: -4, z: 5, yaw: 0 } })

  // A sample and a ten-pack
  await sit(page, 'AliExcess')
  const fan = page.locator('.ax .card').filter({ hasText: /pocket fan|personal wind/i }).first()
  for (const pack of [0, 2]) {
    await page.locator('.ax .logo').click()
    await fan.click()
    await page.locator('.ax .packs button').nth(pack).click()
    await page.getByRole('button', { name: 'Add to cart' }).click()
  }
  await page.getByRole('button', { name: 'Go to cart' }).click()
  await page.getByRole('button', { name: 'Buy it all now' }).click()
  await expect.poll(() => read(page, s => s.game.state.deliveries.map((d: any) => [d.productId, d.count]))).toEqual([['fan', 1], ['fan', 10]])
  expect(await read(page, s => s.game.state.cash)).toBeLessThan(40_000)
  await stand(page)
  await sleep(page)
  await skip(page, 200)
  expect(await read(page, s => s.game.state.deliveries.every((d: any) => d.state === 'outside'))).toBe(true)
  await reopen(page)

  // Open both, take one out
  for (const id of await read(page, s => s.game.state.deliveries.map((d: any) => d.id))) { await use(page, `box:${id}`); await page.waitForTimeout(700) }
  expect(await read(page, s => [s.game.state.deliveries.length, s.game.state.items.filter((i: any) => i.typeId === 'fan').length])).toEqual([0, 11])
  const crate = await read(page, s => s.game.state.crates.find((c: any) => s.game.state.items.filter((i: any) => i.where.crateId === c.id).length === 10).id)
  await use(page, `crate:${crate}`)
  const taken = await read(page, s => s.game.state.items.find((i: any) => i.typeId === 'fan' && i.where.at !== 'crate').id)

  // Put it on the grass, photograph it, sell it and all its friends
  if (await read(page, s => s.game.state.items.some((i: any) => i.where.at === 'pockets'))) await page.keyboard.press('KeyQ')
  await page.evaluate('window.__shed.place({ x: 0, z: 6, yaw: 0, pitch: -0.5 })')
  await frames(page)
  await page.keyboard.press('KeyE')
  await frames(page)
  expect(await page.evaluate(`window.__shed.look(${JSON.stringify(taken)})`)).toBe(true)
  await frames(page)
  await page.keyboard.press('KeyF')
  await page.waitForTimeout(150)
  await page.mouse.click(640, 360)
  await page.waitForTimeout(250)
  await page.keyboard.press('KeyF')
  // Ten alike, so that whichever was photographed has others just like it.
  await read(page, s => { for (const i of s.game.state.items) if (i.typeId === 'fan') i.condition = 'good' })
  await sit(page, 'jijiji')
  await page.getByRole('button', { name: 'Post an ad' }).click()
  const group = await page.locator('.jj [name=item] option').filter({ hasText: /pocket fan|personal wind/i }).first().getAttribute('value')
  await page.locator('.jj [name=item]').selectOption(group)
  await page.locator('.jj [name=price]').fill('12')
  await page.locator('.jj [name=again]').check()
  await page.getByRole('button', { name: 'Post ad', exact: true }).click()
  const ad = await read(page, s => { const l = s.game.state.listings.at(-1); return { id: l.id, itemId: l.itemId, photo: !!l.photo, again: l.again } })
  expect(ad).toMatchObject({ photo: true, again: true })
  await stand(page)
  await read(page, s => {
    const g = s.game.state, l = g.listings.at(-1)
    g.now = Math.floor(g.now / 1440) * 1440 + 780
    l.status = 'agreed'; g.items.find((i: any) => i.id === l.itemId).where = { at: 'pockets' }
    g.orders.push({ id: 'o1', listingId: l.id, itemId: l.itemId, typeId: 'fan', buyer: 'Winnie', price: 1200, postage: 400, lie: 0, shipBy: g.now + 900, payAt: null, refundAt: null, state: 'ordered' })
  })
  await page.evaluate('window.__shed.place({ x: 160, z: 25, yaw: 0, pitch: 0 })')
  await frames(page)
  await use(page, 'folk:post')
  await expect(page.locator('.speech')).toBeVisible()
  for (let i = 0; i < 6 && await page.locator('.speech').isVisible(); i++) { await page.keyboard.press('1'); await page.waitForTimeout(120) }
  expect(await read(page, s => s.game.state.orders.at(-1).state)).toBe('sent')
  const next = await read(page, s => { const l = s.game.state.listings.at(-1); return { id: l.id, itemId: l.itemId, status: l.status, typeId: s.game.state.items.find((i: any) => i.id === l.itemId).typeId } })
  expect(next).toMatchObject({ status: 'live', typeId: 'fan' }); expect(next.itemId).not.toBe(ad.itemId)

  // Open a store with a name that tries to be code
  await page.evaluate('window.__shed.place({ x: 0, z: 1, yaw: 0, pitch: 0 })')
  await sit(page, 'Shoplift-ify')
  await page.getByRole('button', { name: /^Open my store/ }).click()
  const nav = (name: string) => page.locator('.sf nav').getByRole('button', { name: new RegExp(`^${name}`) }).click()
  await nav('Product')
  await page.locator('.sf .pick').filter({ hasText: /pocket fan|personal wind/i }).first().click()
  await page.locator('.sf [name=price]').fill('12')
  await nav('Store page')
  await page.locator('.sf [name=name]').fill('"Fans" & <b>Sons</b>')
  await page.locator('.sf .claims input').first().check()
  await nav('Ads')
  await page.locator('.sf [name=amount]').fill('50')
  await page.getByRole('button', { name: 'Buy the ads' }).click()
  await expect(page.locator('.sf .live')).toContainText('$50')
  await nav('Home')
  await expect(page.locator('.sf h1, .sf h2').first()).toHaveText('"Fans" & <b>Sons</b>')
  expect(await read(page, s => { const { productId, price, name, ads } = s.game.state.store; return [productId, price, name, ads.length] })).toEqual(['fan', 1200, '"Fans" & <b>Sons</b>', 1])
  await stand(page)
  await reopen(page)

  // The money comes in overnight
  await skip(page, 240)
  const due = await read(page, s => s.game.state.sales.filter((x: any) => x.state === 'pending').reduce((sum: number, x: any) => sum + x.price - x.cost, 0))
  expect(due).toBeGreaterThan(0)
  const made = await read(page, s => s.game.state.store.made)
  await sleep(page)
  expect(await read(page, s => s.game.state.sales.some((x: any) => x.state === 'paid'))).toBe(true)
  expect(await read(page, s => s.game.state.store.made)).toBeGreaterThan(made)

  // Somebody is unhappy
  await read(page, s => { const g = s.game.state, x = g.sales.find((y: any) => y.state === 'paid'); g.sales.forEach((y: any) => { y.trouble = null }); x.trouble = { at: g.now, mood: 'mild', text: 'It looked at me.', until: g.now + 900, state: 'open', cost: 0 } })
  await sit(page, 'Shoplift-ify')
  await nav('Orders')
  await expect(page.locator('.sf')).toContainText('It looked at me.')
  const cash = await read(page, s => s.game.state.cash)
  await page.getByRole('button', { name: /^Give back/ }).click()
  expect(await read(page, s => s.game.state.cash)).toBe(cash - 1200)
  await expect(page.getByRole('button', { name: /^Give back/ })).toHaveCount(0)
  await stand(page)
  await reopen(page)
  expect(problems).toEqual([])
})
