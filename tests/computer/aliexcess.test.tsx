import { afterEach, expect, it, vi } from 'vitest'
import { aliExcessApp } from '../../src/computer/apps/aliexcess'
import { countdown } from '../../src/computer/apps/aliexcess/parts'
import { createDesktop } from '../../src/computer/desktop'
import { CONDITION_NAMES } from '../../src/content/itemTypes'
import { PRODUCTS } from '../../src/content/products'
import { newGame } from '../../src/rules/game'
import { money } from '../../src/rules/money'
import { packPrice, popularity, soldToday, tracking } from '../../src/rules/supplier'
import type { Delivery } from '../../src/rules/types'
import { bare, Game } from '../rules/helpers'

let root: HTMLElement
afterEach(() => { root.remove(); vi.useRealTimers() })
const start = ({ s = bare(), cash = 20_000, params = {} as Record<string, string> } = {}) => {
  root = document.body.appendChild(document.createElement('div'))
  s.cash = cash
  const game = new Game(s)
  const os = createDesktop(root, [aliExcessApp({ pictureOf: id => `pic:${id}` })], game)
  os.setVisible(true); os.open('aliexcess', params)
  return { s, game, os }
}
const flush = () => new Promise(r => setTimeout(r, 5))
const text = () => root.querySelector('.ax')!.textContent!
const click = async (label: string | RegExp, within = '.ax') => {
  const b = [...root.querySelectorAll<HTMLButtonElement>(`${within} button`)].find(x => (typeof label === 'string' ? x.textContent!.trim() === label : label.test(x.textContent!)))
  if (!b) throw new Error(`no button ${label} in ${text()}`)
  b.click(); await flush()
}
const add = async (name: string, pack: RegExp) => { await click('AliExcess'); await click(new RegExp(name)); await click(pack, '.ax .packs'); await click('Add to cart') }
const parcel = (over: Partial<Delivery> = {}): Delivery => ({ id: 'd1', productId: 'fan', count: 10, paid: 100, orderedAt: 0, arrivesAt: 4000, state: 'coming', ...over })

it('is not on the desktop before the first sale, and is after it', async () => {
  const s = newGame(1); const { game, os } = start({ s })
  expect(root.querySelector('.icons')!.textContent).not.toContain('AliExcess'); expect(root.querySelector('.ax')).toBeNull()
  game.dispatch({ type: 'flag', name: 'firstSale' }); await flush()
  expect(root.querySelector('.icons')!.textContent).toContain('AliExcess'); os.open('aliexcess'); expect(root.querySelector('.ax')).not.toBeNull()
})
it('shows all 20 with a countdown, a sale and a crossed-out price', () => {
  start(); const cards = [...root.querySelectorAll('.ax .card')]
  expect(cards).toHaveLength(20)
  for (const [i, c] of cards.entries()) {
    const price = packPrice(PRODUCTS[i]!.id, 1)
    expect(c.textContent).toContain(PRODUCTS[i]!.listedAs); expect(c.textContent).toMatch(/\d\d% off/); expect(c.textContent).toContain(money(price))
  }
  expect(root.querySelector('.ax [role=timer]')!.textContent).toMatch(/0[0-4]:[0-5]\d/)
})
it('starts the countdown again when it reaches zero', () => {
  expect(countdown(0)).toBe('04:59'); expect(countdown(299_000)).toBe('00:00'); expect(countdown(300_000)).toBe('04:59')
})
it('keeps the countdown moving, and stops it when the window closes', async () => {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] }); vi.setSystemTime(300_000)
  const { os } = start(); const shown = () => root.querySelector('.ax [role=timer]')!.textContent
  await flush(); await flush(); expect(shown()).toContain('04:59'); await new Promise(r => setTimeout(r, 40)); vi.advanceTimersByTime(2000); await flush(); expect(shown()).toContain('04:57')
  const ticks = vi.getTimerCount(); os.closeAll(); await new Promise(r => setTimeout(r, 40)); expect(vi.getTimerCount()).toBeLessThan(ticks)
})
it('sells more of what is popular today', () => {
  const s = bare(3); const by = [...PRODUCTS].sort((a, b) => popularity(s, a.id, s.now) - popularity(s, b.id, s.now)).map(p => soldToday(s, p.id))
  expect(by.at(-1)!).toBeGreaterThan(by[0]! * 3); const now = soldToday(s, 'fan'); s.now += 60; expect(soldToday(s, 'fan')).toBe(now)
})
it('shows pack sizes with the price each, and no 10 or 25 for medium things', async () => {
  start({ params: { product: 'fan' } }); const packs = () => [...root.querySelectorAll('.ax .packs button')].map(b => b.textContent!)
  expect(packs()).toHaveLength(4); expect(packs()[2]).toContain(money(packPrice('fan', 10))); expect(packs()[2]).toContain(`${money(Math.round(packPrice('fan', 10) / 10))} each`)
  await click('AliExcess'); await click(/Neck Cow/); expect(packs()).toHaveLength(2)
})
it('shows six reviews and never the condition, value or quality', async () => {
  const { s } = start(); const wrong = [...Object.values(CONDITION_NAMES).filter(n => n !== 'good'), 'quality', 'popular']
  for (const p of PRODUCTS) {
    await click('AliExcess'); await click(new RegExp(p.listedAs.replace(/[()]/g, '.'))); expect(root.querySelectorAll('.ax .reviews li')).toHaveLength(6)
    const own = [...root.querySelectorAll('.ax .reviews')].reduce((t, r) => t.replace(r.textContent!, ''), text()).toLowerCase()
    for (const w of wrong) expect(own, `${p.id} says ${w}`).not.toMatch(new RegExp(`\\b${w}\\b`))
  }
  expect(s.cash).toBe(20_000)
})
it('adds to the cart, changes the pack, removes, and shows the total and what you have', async () => {
  start({ cash: 4317 }); await add('Personal Wind', /^10/); await add('Neck Cow', /^1\b/); await click(/^Cart/)
  const both = packPrice('fan', 10) + packPrice('massager', 1)
  expect(text()).toContain(money(both)); expect(text()).toContain('You have $43.17')
  const pick = root.querySelector<HTMLSelectElement>('.ax .lines select')!; pick.value = '5'; pick.dispatchEvent(new Event('change', { bubbles: true })); await flush()
  expect(text()).toContain(money(packPrice('fan', 5) + packPrice('massager', 1)))
  await click('Remove'); expect(root.querySelectorAll('.ax .lines li')).toHaveLength(1); expect(text()).toContain(money(packPrice('massager', 1)))
  await click('Remove'); expect(text()).toContain('Your cart is empty')
})
it('says in the cart when each line arrives and how much shed space it needs', async () => {
  const { s, game } = start(); await add('Personal Wind', /^10/); await click(/^Cart/)
  expect(text()).toContain('tomorrow at 9:00 AM'); expect(text()).toContain('2.5 of your 8')
  s.flags.firstOrder = true; await add('Neck Cow', /^1\b/); await click(/^Cart/); game.dispatch({ type: 'flag', name: 'x' }); await flush()
  const lines = [...root.querySelectorAll('.ax .lines li')].map(l => l.textContent!)
  expect(lines[0]).toMatch(/2 or 3 days/); expect(lines[1]).toContain('tomorrow')
})
it('orders everything, empties the cart and goes to the tracking', async () => {
  const { s, game } = start(); const sent = vi.spyOn(game, 'dispatch'); await add('Personal Wind', /^10/); await click(/^Cart/); await click(/^Buy/)
  expect(sent).toHaveBeenCalledWith({ type: 'orderGoods', lines: [{ productId: 'fan', count: 10 }] })
  expect(s.deliveries).toHaveLength(1); expect(s.cash).toBe(20_000 - packPrice('fan', 10)); expect(text()).toContain('Personal Wind, Loud'); expect(text()).toContain('tomorrow at 9:00 AM')
  await click(/^Cart/); expect(text()).toContain('Your cart is empty')
})
it('keeps the cart when the order is refused, and shows the reason', async () => {
  const { s } = start({ cash: 10 }); await add('Personal Wind', /^10/); await click(/^Cart/); await click(/^Buy/)
  expect(root.querySelector('.ax [role=alert]')!.textContent).toContain('You have $0.10'); expect(root.querySelectorAll('.ax .lines li')).toHaveLength(1); expect(s.deliveries).toEqual([])
})
it('empties the cart when another game is loaded', async () => {
  const { game, os } = start(); await add('Personal Wind', /^10/); game.load(bare(2)); await flush(); os.open('aliexcess'); await flush(); await click(/^Cart/); expect(text()).toContain('Your cart is empty')
})
it('tracks each order, newest update first, and says when it is outside', async () => {
  const s = bare(); s.now = 2600; s.deliveries.push(parcel(), parcel({ id: 'd2', productId: 'frog', state: 'outside', arrivesAt: 2500 })); const { game } = start({ s, params: { view: 'orders' } })
  const said = [...root.querySelectorAll('.ax .order')].map(o => o); const fan = said.find(o => o.textContent!.includes('Wind'))!; const frog = said.find(o => o !== fan)!
  const news = tracking(s, s.deliveries[0]!).map(t => t.text).reverse()
  expect(news.length).toBeGreaterThan(2); expect([...fan.querySelectorAll('.steps li')].map(l => l.querySelector('span')!.textContent)).toEqual(news)
  expect(frog.textContent).toContain('outside your shed'); expect(fan.textContent).not.toContain('outside your shed')
  expect(root.querySelector('.os .count')!.textContent).toBe('1'); game.advance(1); await flush()
})
it('has a slightly different sale on each thing, the same on its own page, and the crossed-out price agrees', async () => {
  start(); const cents = (el: Element | null) => Number(el!.textContent!.replace(/[$,]/g, '')) * 100
  const off = [...root.querySelectorAll('.ax .card')].map(c => {
    const n = Number(/(\d+)% off/.exec(c.textContent!)![1]); expect(n).toBeGreaterThanOrEqual(84); expect(n).toBeLessThanOrEqual(96)
    expect(Math.round((1 - cents(c.querySelector('strong')) / cents(c.querySelector('s'))) * 100)).toBe(n)
    return n
  })
  expect(new Set(off).size).toBeGreaterThanOrEqual(10); off.slice(1).forEach((n, i) => expect(n).not.toBe(off[i]))
  await click(new RegExp(PRODUCTS[3]!.listedAs)); expect(root.querySelector('.ax .cost')!.textContent).toContain(`${off[3]}% off`)
})
it('says what a box is for, and that a store does not need one', async () => {
  const { s, game } = start(); await click(new RegExp(PRODUCTS[0]!.listedAs)); expect(text()).toContain('It comes to your shed. You sell it yourself, on jijiji.'); expect(text()).not.toContain('Shoplift-ify')
  s.flags.openedBox = true; s.stats.earned = 15_000; game.dispatch({ type: 'flag', name: 'x' }); await flush(); expect(text()).toContain('A Shoplift-ify store does not need any.')
  await click('Add to cart'); await click('Go to cart'); expect(text()).toContain('You sell it yourself, on jijiji.')
})
