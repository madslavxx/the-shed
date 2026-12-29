import { readFileSync } from 'node:fs'
import { expect, type Page, test } from '@playwright/test'

/* eslint-disable @typescript-eslint/no-explicit-any */
type Shed = { game: any; input: any; bike: any; camera: any }
const read = <X>(page: Page, f: (s: Shed) => X): Promise<X> => page.evaluate(`(${f.toString()})(window.__shed)`)
const place = async (page: Page, x: number, z: number, yaw = 0) => { await page.evaluate(`window.__shed.place({ x: ${x}, z: ${z}, yaw: ${yaw}, pitch: 0 })`); await frames(page) }
/** Lets the game draw, however slow this computer is. */
const frames = (page: Page) => page.evaluate('new Promise(done => { let n = 0; const f = () => (++n > 4 ? done(1) : requestAnimationFrame(f)); f() })')
const use = async (page: Page, id: string) => {
  expect(await page.evaluate(`window.__shed.look(${JSON.stringify(id)})`), `can stand in front of ${id}`).toBe(true)
  await frames(page)
  await expect(page.locator('.prompt')).toBeVisible()
  await page.keyboard.press('KeyE')
  await frames(page)
}
const cash = (page: Page) => read(page, s => s.game.state.cash)
const prompt = (page: Page, text: string | RegExp) => expect(page.locator('.prompt')).toHaveText(text)
/** Everything that must survive closing the tab. */
const books = (page: Page) => read(page, s => { const { cash, owed, items, orders, purchases, stats } = s.game.state; return JSON.stringify({ cash, owed, stats, items: items.filter((i: any) => i.where.at !== 'curb').map((i: any) => [i.id, i.typeId, i.where.at]), orders: orders.map((o: any) => o.state), purchases: purchases.map((p: any) => p.state) }) })
const reopen = async (page: Page) => {
  const before = await books(page)
  await page.reload()
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.waitForTimeout(300)
  expect(await books(page)).toBe(before)
}
/** Answers with 1 until they have nothing left to say. */
const agree = async (page: Page) => {
  await expect(page.locator('.speech')).toBeVisible()
  for (let i = 0; i < 6 && await page.locator('.speech').isVisible(); i++) { await page.keyboard.press('1'); await page.waitForTimeout(120) }
  await expect(page.locator('.speech')).toBeHidden()
}

test('a trip into town: thrift, bike, gas station, driveway, post, pawn, rent and dinner time', async ({ page }) => {
  const problems: string[] = []
  page.on('pageerror', e => problems.push(e.message))
  page.on('console', m => { if (m.type() === 'error') problems.push(m.text()) })

  // The guru's advert may pop up over the computer at any time. Do what everyone does.
  const advert = page.locator('.win[aria-label=Sponsored]')
  await page.addLocatorHandler(advert, async () => { await advert.locator('[aria-label^=Close]').click() })

  // Someone who last played before there was a town.
  await page.goto('/')
  await page.evaluate(text => localStorage.setItem('the-shed/save', text), readFileSync('tests/fixtures/save-v1-booked.json', 'utf8'))
  await page.reload()
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.locator('.objective')).toHaveText(/^Meet .+ at your shed/)
  await read(page, s => {
    const g = s.game.state
    g.cash = 60_000; g.now = 600; g.flags.firstSale = true; g.thrift[0] = { typeId: 'lamp', condition: 'good', price: 2000, sold: false }
    // Say the buyer now wants what is on the shelf, at the gas station.
    Object.assign(g.meetups[0], { state: 'missed' }); g.bike = { x: 97, z: 20, yaw: -Math.PI / 2 }
  })

  // Thrift store
  await place(page, 98, 25)
  await use(page, 'thrift:0')
  expect(await cash(page)).toBe(58_000)
  const lamp = await read(page, s => s.game.state.items.find((i: any) => i.typeId === 'lamp').id)
  expect(await read(page, s => s.game.state.items.find((i: any) => i.typeId === 'lamp').where.at)).toBe('hands')
  await reopen(page)

  // Bike, with the lamp on the back, along to the gas station
  await use(page, 'bike')
  expect(await read(page, s => s.game.state.items.find((i: any) => i.typeId === 'lamp').where.at)).toBe('bike')
  await use(page, 'bike')
  await prompt(page, '[E] Get off')
  await page.keyboard.down('KeyW')
  await expect.poll(() => read(page, s => s.bike.riding.x), { intervals: [50] }).toBeGreaterThan(112)
  await page.keyboard.up('KeyW')
  await page.keyboard.press('KeyE')
  await expect.poll(() => read(page, s => s.bike.riding)).toBeNull()
  await page.evaluate(`(() => { const g = window.__shed.game.state, m = g.meetups[0]; g.listings[0].itemId = ${JSON.stringify(lamp)}; g.listings[0].status = 'agreed'; g.threads.find(t => t.id === m.threadId).state = 'booked'; Object.assign(m, { state: 'booked', place: 'gas', at: g.now + 1, comes: true }) })()`)
  await page.evaluate('window.__shed.skip(2)')
  const buyer = await read(page, s => s.game.state.meetups[0].id)
  const before = await cash(page)
  await expect(page.locator('.objective')).toHaveText(/is waiting at the gas station$/)
  // They walk in from the street. Talk to them once they have stopped, or they may be gone before the key is pressed.
  const spot = () => page.evaluate(`JSON.stringify(window.__shed.buyers.face(${JSON.stringify(buyer)}))`)
  await expect.poll(async () => { const was = await spot(); await page.waitForTimeout(250); return was === await spot() }, { timeout: 20_000 }).toBe(true)
  await use(page, buyer)
  await agree(page)
  await expect.poll(() => cash(page)).toBeGreaterThan(before)
  expect(await read(page, s => s.game.state.items.some((i: any) => i.typeId === 'lamp'))).toBe(false)

  // Buy from a stranger, on the computer
  await place(page, 0, 1)
  await use(page, 'computer')
  await page.waitForTimeout(700)
  if (await page.locator('.win:has(.graph)').isVisible()) await page.locator('.win:has(.graph) [aria-label^=Close]').click()
  await page.locator('.icons').getByText('jijiji').click()
  await page.locator('.jj [name=search]').fill('drill')
  await page.locator('.jj .ad').first().click()
  await page.getByRole('button', { name: 'Pay the asking price' }).click()
  await expect(page.locator('.jj .chat')).toContainText(/driveway on the (left|right)/)
  await page.getByText('HustleOS', { exact: true }).click()
  await page.getByText('Shut down').click()
  await expect.poll(() => read(page, s => s.input.mode)).toBe('walk')

  // Collect it
  const deal = await read(page, s => ({ id: s.game.state.purchases[0].id, offer: s.game.state.purchases[0].offer }))
  const had = await cash(page)
  await use(page, deal.id)
  await agree(page)
  expect(await cash(page)).toBe(had - deal.offer)
  expect(await read(page, s => s.game.state.items.filter((i: any) => i.typeId === 'drill').length)).toBe(1)
  await reopen(page)

  // Post a parcel
  await read(page, s => {
    const g = s.game.state
    g.now = 780
    g.items.push({ id: 'vase1', typeId: 'vase', condition: 'good', paid: 0, where: { at: 'pockets' }, since: 0, caught: 0 })
    g.orders.push({ id: 'o1', listingId: 'none', itemId: 'vase1', typeId: 'vase', buyer: 'Winnie', price: 4000, postage: 600, lie: 0, shipBy: 2000, payAt: null, refundAt: null, state: 'ordered' })
  })
  await place(page, 160, 25)
  const stamp = await cash(page)
  await use(page, 'folk:post')
  await agree(page)
  expect(await cash(page)).toBe(stamp - 600)
  expect(await read(page, s => s.game.state.orders[0].state)).toBe('sent')

  // Pawn the drill
  await place(page, 140, 9)
  await page.keyboard.press('KeyQ')
  await use(page, 'folk:pawn')
  await agree(page)
  expect(await cash(page)).toBeGreaterThan(stamp - 600)
  expect(await read(page, s => s.game.state.items.some((i: any) => i.typeId === 'drill'))).toBe(false)
  await reopen(page)

  // Rent, short of cash, and the next day's dinner
  await place(page, 0, 3)
  await read(page, s => { Object.assign(s.game.state, { cash: 500, now: 2 * 1440 + 1080 - 1, orders: [] }) })
  await page.evaluate('window.__shed.skip(2)')
  expect(await read(page, s => [s.game.state.cash, s.game.state.owed])).toEqual([0, 2000])
  await read(page, s => { s.game.state.now = 3 * 1440 + 1021 })
  await place(page, 0, 1)
  await page.evaluate("window.__shed.look('computer')")
  await prompt(page, '[E] It is unplugged. Dinner is until 8.')
  await page.keyboard.press('KeyE')
  await page.waitForTimeout(150)
  expect(await read(page, s => s.input.mode)).toBe('walk')

  // Pay at the door
  await read(page, s => { s.game.state.cash = 5000 })
  await use(page, 'folk:mom')
  await agree(page)
  expect(await read(page, s => [s.game.state.cash, s.game.state.owed])).toEqual([3000, 0])
  await place(page, 0, 1)
  await page.evaluate("window.__shed.look('computer')")
  await prompt(page, '[E] Use the computer')
  expect(problems).toEqual([])
})
