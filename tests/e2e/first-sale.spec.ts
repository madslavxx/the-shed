import { expect, type Page, test } from '@playwright/test'

/* eslint-disable @typescript-eslint/no-explicit-any */
type Shed = { game: any; input: any; look(id: string): boolean; skip(minutes: number): void }
const read = <X>(page: Page, f: (s: Shed) => X): Promise<X> => page.evaluate(`(${f.toString()})(window.__shed)`)
const skip = (page: Page, minutes: number) => page.evaluate(`window.__shed.skip(${minutes})`)
const look = async (page: Page, id: string) => {
  expect(await page.evaluate(`window.__shed.look(${JSON.stringify(id)})`), `can stand in front of ${id}`).toBe(true)
  await page.waitForTimeout(120)
}
const mode = (page: Page) => read(page, s => s.input.mode)
const meetup = (page: Page) => read(page, s => s.game.state.meetups.at(-1)?.state)
const goal = (page: Page, text: string | RegExp) => expect(page.locator('.objective')).toHaveText(text)
const reopen = async (page: Page) => { await page.reload(); await page.getByRole('button', { name: 'Continue' }).click(); await page.waitForTimeout(500) }

test('wake up, sell the chair face to face, sleep, and carry on tomorrow', async ({ page }) => {
  const problems: string[] = []
  page.on('pageerror', e => problems.push(e.message))
  page.on('console', m => { if (m.type() === 'error') problems.push(m.text()) })

  await page.goto('/')
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await goal(page, 'Get the free chair from the curb')
  const chair = await read(page, s => s.game.state.items.find((i: any) => i.typeId === 'chair3').id)

  await look(page, chair)
  await page.keyboard.press('KeyE')
  await goal(page, 'Take a photo of it (F)')
  await page.evaluate('window.__shed.place({ x: 0, z: 6, yaw: 0, pitch: -0.5 })')
  await page.waitForTimeout(120)
  await page.keyboard.press('KeyE')
  await look(page, chair)
  await page.keyboard.press('KeyF')
  await page.waitForTimeout(150)
  await page.mouse.click(640, 360)
  await page.waitForTimeout(250)
  await page.keyboard.press('KeyF')
  await goal(page, 'List it on jijiji')

  await look(page, 'computer')
  await page.keyboard.press('KeyE')
  await page.locator('.icons').getByText('jijiji').click()
  await page.getByRole('button', { name: 'Post an ad' }).click()
  await page.locator('.jj [name=price]').fill('20')
  await page.getByRole('button', { name: 'Post ad', exact: true }).click()

  // Strangers come and go. Say yes to whoever is writing until someone books.
  for (let tries = 0; tries < 60 && await meetup(page) !== 'booked'; tries++) {
    const accept = page.getByRole('button', { name: /^Accept/ })
    const slot = page.locator('.jj .replies .go:not([disabled])')
    if (await accept.isVisible()) await accept.click()
    else if (await slot.first().isVisible()) await slot.first().click()
    else {
      await skip(page, 5)
      const id = await read(page, s => s.game.state.threads.find((t: any) => (t.state === 'open' && !t.pending) || t.state === 'scheduling')?.buyer.name)
      if (id) { await page.locator('.jj').getByRole('button', { name: /^Messages/ }).click(); await page.locator('.jj .messages nav button:not(.dead)').filter({ hasText: id }).first().click() }
    }
    await page.waitForTimeout(40)
  }
  expect(await meetup(page)).toBe('booked')
  const price = await read(page, s => s.game.state.meetups.at(-1).price)

  await page.getByText('HustleOS', { exact: true }).click()
  await page.getByText('Shut down').click()
  await expect.poll(() => mode(page)).toBe('walk')
  await goal(page, /^Meet .+ at your shed/)
  await skip(page, await read(page, s => s.game.state.meetups.at(-1).at - s.game.state.now + 1))
  expect(await meetup(page)).toBe('waiting')

  // Closing the tab at the worst moments must neither lose the buyer nor pay twice.
  await reopen(page)
  const who = await read(page, s => s.game.state.meetups.at(-1).id)
  const before = await read(page, s => s.game.state.cash)
  await look(page, who)
  await page.keyboard.press('KeyE')
  await expect(page.locator('.speech')).toBeVisible()
  await reopen(page)
  await expect(page.locator('.speech')).toBeVisible()
  await page.keyboard.press('1')
  await expect(page.locator('.burst')).toHaveText('KA-CHING!')
  await expect.poll(() => read(page, s => s.game.state.cash)).toBe(before + price)
  await goal(page, 'See what the thrift store has')
  await reopen(page)
  expect(await read(page, s => s.game.state.cash)).toBe(before + price)

  await skip(page, await read(page, s => Math.max(0, 1290 - s.game.state.now % 1440)))
  await look(page, 'bed')
  await page.keyboard.press('KeyE')
  await page.waitForTimeout(300)
  const stay = page.getByRole('button', { name: 'Sleep', exact: true })
  if (await stay.isVisible()) await stay.click()
  await expect(page.locator('.fade')).toHaveText('Day 2')
  await page.waitForTimeout(1800)
  await page.reload()
  await expect(page.locator('.title')).toContainText('Day 2')
  await page.getByRole('button', { name: 'Continue' }).click()
  expect(await read(page, s => [s.game.state.cash, Math.floor(s.game.state.now / 1440)])).toEqual([before + price, 1])
  expect(problems).toEqual([])
})
