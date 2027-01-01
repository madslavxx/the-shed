import { expect, it } from 'vitest'
import { itemType } from '../../src/content/itemTypes'
import { CLAIMS, CUSTOMERS, STORE_NAMES, THEMES } from '../../src/content/storeLines'
import { PRODUCTS } from '../../src/content/products'
import { openComplaints } from '../../src/rules/complaints'
import { decode, encode } from '../../src/rules/save'
import { adsLeftToday, adsRunning, conversion, pendingPay, storeStars, storeUnlocked, totalsOf } from '../../src/rules/store'
import { popularity, unitCost } from '../../src/rules/supplier'
import type { GameState, Sale, Store } from '../../src/rules/types'
import { netWorth } from '../../src/rules/worth'
import { bare, Game, mean } from './helpers'

const DAY = 1440
const ready = (seed = 1, over: Partial<Store> = {}, cash = 100_000) => {
  const s = bare(seed); s.cash = cash; s.now = 700; s.flags.openedBox = true; s.stats.earned = 15_000
  const g = new Game(s); expect(g.dispatch({ type: 'openStore' }).ok).toBe(true)
  Object.assign(s.store!, { productId: 'catBed', price: 3000 }, over)
  return { s, g }
}
const sale = (over: Partial<Sale> = {}): Sale => ({ id: 'a1', productId: 'catBed', customer: 'Zed', price: 3000, cost: 1100, at: 700, state: 'pending', trouble: null, ...over })
const reason = (g: Game, a: Parameters<Game['dispatch']>[0]) => { const r = g.dispatch(a); return r.ok ? 'ok' : r.reason }
/** Day the product is at its most or least popular. */
const dayOf = (s: GameState, id: string, best: boolean) => Array.from({ length: 13 }, (_, d) => d).reduce((a, b) => ((popularity(s, id, b * DAY) > popularity(s, id, a * DAY)) === best ? b : a))

it('unlocks after opening a box and earning $150, needs both, and needs $29 in hand', () => {
  const s = bare(); s.cash = 5000; const g = new Game(s)
  expect(storeUnlocked(s)).toBe(false); s.flags.openedBox = true; expect(storeUnlocked(s)).toBe(false); s.stats.earned = 14_999; expect(storeUnlocked(s)).toBe(false)
  expect(g.dispatch({ type: 'openStore' }).ok).toBe(false); s.stats.earned = 15_000; expect(storeUnlocked(s)).toBe(true)
  s.cash = 2899; expect(reason(g, { type: 'openStore' })).toBe('That is $29. You have $28.99.'); expect(s.store).toBeNull()
  s.cash = 2900; expect(reason(g, { type: 'openStore' })).toBe('ok'); expect(s.cash).toBe(0); expect(s.store).toMatchObject({ open: true, made: -2900, price: 0, productId: null, paidUntil: s.now + 7 * DAY })
  expect(STORE_NAMES).toContain(s.store!.name); expect(g.dispatch({ type: 'openStore' }).ok).toBe(false)
})
it('takes $29 again after 7 days, once, awake or asleep, and as debt if you are short', () => {
  const { s, g } = ready(1, {}, 2900 + 1000); s.rentsTaken = 5; const due = s.store!.paidUntil
  s.now = due - 1; g.advance(1); expect(s.cash).toBe(0); expect(s.owed).toBe(1900); expect(s.fridge.filter(f => f.text.includes(s.store!.name))).toHaveLength(1)
  expect(s.store!.paidUntil).toBe(due + 7 * DAY); expect(s.store!.made).toBe(-5800); g.advance(60); expect(s.owed).toBe(1900)
  const b = ready(2); b.s.rentsTaken = 5; b.s.now = 7 * DAY + 1300; b.s.store!.paidUntil = 8 * DAY + 100; const { cash } = b.s; b.g.dispatch({ type: 'sleep', force: true }); expect(b.s.cash).toBe(cash - 2900)
})
it('refuses ads under $5, over $100 in a day, more than you have, or with no product or price', () => {
  const { s, g } = ready(); const buy = (amount: number) => reason(g, { type: 'buyAds', amount })
  for (const bad of [499, 0, -500, 10_001, 550.5, NaN]) expect(buy(bad), `${bad}`).not.toBe('ok')
  expect(buy(6000)).toBe('ok'); expect(adsLeftToday(s)).toBe(4000); expect(buy(4001)).toContain('$40'); expect(buy(4000)).toBe('ok'); expect(adsLeftToday(s)).toBe(0)
  s.now = DAY + 100; expect(adsLeftToday(s)).toBe(0); s.now = DAY + 700; expect(adsLeftToday(s)).toBe(10_000)
  s.cash = 600; expect(buy(700)).toContain('You have $6'); s.cash = 5000; s.store!.price = 0; expect(buy(500)).toMatch(/price/); s.store!.price = 100; s.store!.productId = null; expect(buy(500)).toMatch(/sell/)
})
it('has no visitors without ads, and none after they run out', () => {
  const { s, g } = ready(); const seen = () => s.store!.days.reduce((n, d) => n + d.visitors, 0)
  g.advance(300); expect(seen()).toBe(0); s.now = 700; g.dispatch({ type: 'buyAds', amount: 10_000 }); expect(adsRunning(s)).toBe(700 + 600)
  g.advance(600); const all = seen(); expect(all).toBeGreaterThan(20); expect(adsRunning(s)).toBeNull(); g.advance(200); expect(seen()).toBe(all)
})
it('keeps selling while you sleep on ads bought just before bed', () => {
  const { s, g } = ready(3); const d = dayOf(s, 'catBed', true); s.rentsTaken = 9; s.store!.paidUntil = 1e6; s.now = d * DAY + 1400; g.dispatch({ type: 'buyAds', amount: 10_000 })
  g.dispatch({ type: 'sleep', force: true }); expect(s.store!.days.reduce((n, x) => n + x.visitors, 0)).toBeGreaterThan(200)
})
it('holds the money as pending, out of net worth, and pays price minus cost at 6 AM', () => {
  const { s, g } = ready(); s.sales.push(sale()); const before = netWorth(s).total; const { cash } = s
  expect(pendingPay(s)).toEqual({ amount: 1900, at: DAY + 360 }); s.now = DAY + 358; g.advance(1); expect(s.cash).toBe(cash); expect(netWorth(s).total).toBe(before)
  g.advance(1); expect(s.cash).toBe(cash + 1900); expect(s.sales[0]!.state).toBe('paid'); expect(pendingPay(s)).toEqual({ amount: 0, at: 2 * DAY + 360 })
  const back = decode(encode(s)); if (!back.ok) throw new Error(back.reason); back.state.now = 2 * DAY + 359; new Game(back.state).advance(1); expect(back.state.cash).toBe(cash + 1900)
})
it('charges you when the price is below cost', () => {
  const { s, g } = ready(1, {}, 2900 + 500); s.sales.push(sale({ price: 100 })); s.now = DAY + 359; g.advance(1); expect(s.cash).toBe(0); expect(s.owed).toBe(500); expect(s.store!.made).toBe(-3900)
})
it('sends half of the payout to your parents while you owe them', () => {
  const { s, g } = ready(); s.cash = 0; s.owed = 5000; s.owedSince = 600; s.sales.push(sale()); s.now = DAY + 359; g.advance(1); expect(s.cash).toBe(950); expect(s.owed).toBe(4050)
})
it('sells most at the peak of a trend, more with claims, less when dearer', () => {
  const orders = (over: Partial<Store>, best = true) => mean(200, seed => {
    const { s, g } = ready(seed, over); s.rentsTaken = 9; s.store!.paidUntil = 1e6; s.now = dayOf(s, 'catBed', best) * DAY + 600; g.dispatch({ type: 'buyAds', amount: 5000 }); g.advance(600)
    return s.sales.length
  })
  const plain = orders({}); expect(orders({}, false)).toBeLessThan(plain * 0.4)
  expect(orders({ claims: [CLAIMS[0]!.id, CLAIMS[1]!.id] })).toBeGreaterThan(plain * 1.1); expect(orders({ price: 4000 })).toBeLessThan(plain * 0.6); expect(plain).toBeGreaterThan(5)
}, 30_000)
it('works out the chance of a sale from the price, the claims and the stars', () => {
  const { s } = ready(); const value = itemType('catBed').value
  s.store!.price = value; const fair = 0.036 * (2500 / value) ** 0.7; expect(conversion(s)).toBeCloseTo(fair)
  s.store!.price = value * 2; expect(conversion(s)).toBe(0); s.store!.price = 1; expect(conversion(s)).toBe(0.25); s.store!.price = value
  s.store!.claims = [CLAIMS[0]!.id]; expect(conversion(s)).toBeCloseTo(fair * (1 + 0.15 * CLAIMS[0]!.pull)); s.store!.claims = CLAIMS.map(c => c.id); const every = conversion(s) / fair; s.store!.claims = CLAIMS.slice(0, 2).map(c => c.id); expect(every).toBeLessThan((conversion(s) / fair) * 1.15); s.store!.claims = []
  s.store!.reviews = [{ stars: 1, text: '', at: 0 } as never]; expect(storeStars(s)).toBe(1); expect(conversion(s)).toBeCloseTo(fair * 0.8); s.store!.reviews = []; expect(storeStars(s)).toBeNull()
})
it('keeps the old price on orders already placed when the price or product changes', () => {
  const { s, g } = ready(); s.sales.push(sale()); g.dispatch({ type: 'editStore', change: { productId: 'fan', price: 900 } })
  expect(s.sales[0]).toMatchObject({ productId: 'catBed', price: 3000, cost: 1100 }); expect(s.store).toMatchObject({ productId: 'fan', price: 900 })
})
it('charges each order what the product costs that day, with a customer and somewhere to be', () => {
  const { s, g } = ready(4); s.now = dayOf(s, 'catBed', true) * DAY + 600; s.rentsTaken = 9; s.store!.paidUntil = 1e6; g.dispatch({ type: 'buyAds', amount: 10_000 }); g.advance(600)
  expect(s.sales.length).toBeGreaterThan(5); for (const x of s.sales) { expect(x).toMatchObject({ productId: 'catBed', price: 3000, cost: unitCost('catBed') }); expect(CUSTOMERS).toContain(x.customer) }
  expect(s.store!.days.reduce((n, d) => n + d.orders, 0)).toBe(s.sales.length)
})
it('closing stops the fee and ads, still pays pending money, and opening again costs $29', () => {
  const { s, g } = ready(); s.sales.push(sale()); g.dispatch({ type: 'buyAds', amount: 5000 }); expect(g.dispatch({ type: 'closeStore' }).ok).toBe(true); const { cash } = s; const n = s.sales.length
  expect(adsRunning(s)).toBeNull(); expect(reason(g, { type: 'buyAds', amount: 500 })).not.toBe('ok'); g.advance(500); expect(s.sales).toHaveLength(n); s.rentsTaken = 9
  s.now = DAY + 359; g.advance(1); expect(s.cash).toBe(cash + 1900); s.now = 8 * DAY; g.advance(5); expect(s.cash).toBe(cash + 1900); expect(g.dispatch({ type: 'closeStore' }).ok).toBe(false)
  const { name, made } = s.store!; g.dispatch({ type: 'openStore' }); expect(s.cash).toBe(cash + 1900 - 2900); expect(s.store).toMatchObject({ open: true, name, made: made - 2900, paidUntil: s.now + 7 * DAY })
})
it('refuses a price of 0, 10.5 cents, or a ninth claim, and trims a name to 30 letters and a headline to 60', () => {
  const { s, g } = ready(); const edit = (change: object) => g.dispatch({ type: 'editStore', change } as never).ok
  for (const price of [0, 10.5, -1, NaN, 1e12]) expect(edit({ price }), `${price}`).toBe(false)
  expect(edit({ claims: [...CLAIMS.map(c => c.id), CLAIMS[0]!.id] })).toBe(false); expect(edit({ claims: ['nope'] })).toBe(false); expect(edit({ theme: 'nope' })).toBe(false); expect(edit({ productId: 'lamp' })).toBe(false); expect(edit({ name: '   ' })).toBe(false)
  expect(edit({ name: ` ${'x'.repeat(40)}`, headline: 'y'.repeat(90) })).toBe(true); expect(s.store!.name).toHaveLength(30); expect(s.store!.headline).toHaveLength(60)
  expect(edit({ claims: CLAIMS.map(c => c.id), theme: THEMES[4]!.id, headline: '' })).toBe(true); const before = structuredClone(s.store); expect(edit({ name: 'Good', price: 0 })).toBe(false); expect(s.store).toEqual(before)
})
it('forgets finished sales after five days and keeps two weeks of days', () => {
  const { s, g } = ready(); s.rentsTaken = 9; s.store!.paidUntil = 1e6; s.sales.push(sale({ state: 'paid' })); s.store!.days = Array.from({ length: 14 }, (_, i) => ({ day: i, visitors: 1, orders: 0, ads: 0, made: 0 }))
  s.now = 5 * DAY + 359; g.advance(1); expect(s.sales).toHaveLength(1); s.now = 6 * DAY + 359; g.advance(1); expect(s.sales).toHaveLength(0)
  s.now = 20 * DAY + 700; g.dispatch({ type: 'buyAds', amount: 500 }); expect(s.store!.days.length).toBeLessThanOrEqual(14); expect(s.store!.days.at(-1)!.ads).toBe(500)
})
it('has 5 themes, 8 claims with small print, 60 customers and lines that fit', () => {
  expect(THEMES).toHaveLength(5); expect(CLAIMS).toHaveLength(8); expect(new Set(CUSTOMERS).size).toBe(60); for (const n of STORE_NAMES) expect(n.length).toBeLessThanOrEqual(30)
  for (const c of CLAIMS) { expect(c.text.endsWith('*')).toBe(true); expect(c.smallPrint.startsWith('*')).toBe(true); for (const v of [c.pull, c.risk]) { expect(v).toBeGreaterThanOrEqual(0.5); expect(v).toBeLessThanOrEqual(1.5) } }
  expect(PRODUCTS).toHaveLength(20)
})
it('keeps books that always add up to what it made', () => {
  const { s, g } = ready(3, { ads: [] }, 40_000); s.rentsTaken = 99; const check = () => { const t = totalsOf(s.store!); expect(t.sales - t.factory - t.ads - t.fees - t.back + t.before).toBe(s.store!.made) }
  s.store!.totals = undefined; s.store!.made = -1234; check(); let n = 0
  for (let d = 0; d < 9; d++) { s.now = Math.floor(s.now / DAY) * DAY + 700; g.dispatch({ type: 'buyAds', amount: 2000 }); g.advance(DAY); for (const x of openComplaints(s)) g.dispatch({ type: 'answerComplaint', saleId: x.id, move: (['refund', 'discount', 'apologise'] as const)[n++ % 3]! }); check() }
  const t = totalsOf(s.store!); for (const k of ['sales', 'factory', 'ads', 'fees', 'back'] as const) expect(t[k], k).toBeGreaterThan(0); expect(t.before).toBe(-1234)
  const back = decode(encode(s)); expect(back.ok && back.state.store).toEqual(s.store)
})
it('refuses books that are not numbers', () => { const { s } = ready(); (s.store as unknown as { totals: unknown }).totals = { sales: 'lots' }; expect(decode(encode(s)).ok).toBe(false) })
