import { expect, it } from 'vitest'
import { itemType } from '../../src/content/itemTypes'
import { CLAIMS, COMPLAINTS, PRODUCT_COMPLAINTS } from '../../src/content/storeLines'
import { PRODUCTS } from '../../src/content/products'
import { openComplaints, troubleChance } from '../../src/rules/complaints'
import { rating } from '../../src/rules/listings'
import { storeStars } from '../../src/rules/store'
import { popularity, qualityOf } from '../../src/rules/supplier'
import type { Action, Sale, Trouble } from '../../src/rules/types'
import { bare, Game, mean } from './helpers'

const DAY = 1440
const ready = (seed = 1, mood: Trouble['mood'] = 'mild', cash = 50_000, state: Trouble['state'] = 'open') => {
  const s = bare(seed); s.now = 3000; s.rentsTaken = 9; s.cash = cash; s.flags.openedBox = true; s.stats.earned = 15_000
  s.store = { open: true, paidUntil: 1e6, name: 'Calm Frog', theme: 'x', headline: '', claims: [], productId: 'frog', price: 3000, ads: [], made: 0, days: [], reviews: [] }
  const x: Sale = { id: 'a1', productId: 'frog', customer: 'Zed', price: 3000, cost: 1000, at: 1400, state: 'paid', trouble: { at: 2999, mood, text: 'It arrived.', until: 3000 + DAY, state, cost: 0 } }
  s.sales.push(x)
  return { s, g: new Game(s), x }
}
const answer = (move: Extract<Action, { type: 'answerComplaint' }>['move'], saleId = 'a1'): Action => ({ type: 'answerComplaint', saleId, move })

it('arrives 1 to 2 days after the sale, always after the money was paid', () => {
  let seen = 0
  for (let seed = 0; seed < 25; seed++) {
    const { s, g } = ready(seed); s.sales = []; s.store!.productId = 'drone'; s.store!.price = 5800; s.store!.claims = CLAIMS.map(c => c.id)
    g.dispatch({ type: 'buyAds', amount: 10_000 }); g.on(e => { if (e.type === 'complaint') { seen++; const x = s.sales.find(y => y.id === e.saleId)!; expect(x.state).toBe('paid'); expect(s.now - x.at).toBeGreaterThanOrEqual(DAY); expect(s.now - x.at).toBeLessThanOrEqual(2 * DAY); expect(x.trouble).toMatchObject({ state: 'open', until: s.now + DAY }) } })
    g.advance(3 * DAY)
  }
  expect(seen).toBeGreaterThan(20)
}, 20_000)
it('comes more often from bad quality, more claims and higher prices', () => {
  const s = bare(5); const q = qualityOf(s, 'drone'); const value = itemType('drone').value
  expect(troubleChance(s, 'drone', value, [])).toBeCloseTo(0.05 + 0.6 * (1 - q)); expect(troubleChance(s, 'drone', value / 2, [])).toBeCloseTo(0.05 + 0.6 * (1 - q))
  expect(troubleChance(s, 'drone', value * 1.5, [CLAIMS[0]!.id])).toBeCloseTo(0.05 + 0.6 * (1 - q) + 0.1 + 0.04 * CLAIMS[0]!.risk); expect(troubleChance(s, 'drone', value * 9, CLAIMS.map(c => c.id))).toBe(0.95)
  const share = (claims: string[]) => mean(60, seed => {
    const { s: t, g } = ready(seed); t.sales = []; t.store!.claims = claims; t.store!.price = 2000; let best = 0; for (let d = 0; d < 13; d++) if (popularity(t, 'frog', d * DAY) > popularity(t, 'frog', best * DAY)) best = d
    t.now = best * DAY + 600; g.dispatch({ type: 'buyAds', amount: 10_000 }); g.advance(600); return t.sales.length ? t.sales.filter(x => x.trouble).length / t.sales.length : 0
  })
  expect(share(CLAIMS.map(c => c.id))).toBeGreaterThan(share([]) + 0.15)
}, 20_000)
it.each([
  ['refund', 'mild', 1, 1, 3000, 3, 3000, 3], ['refund', 'angry', 1, 1, 3000, 3, 3000, 3],
  ['discount', 'mild', 0.8, 0.1, 300, 4, 3300, 2], ['discount', 'angry', 0.2, 0.1, 300, 4, 3300, 2],
  ['apologise', 'mild', 0.75, 0.1, 0, 2, 3500, 1], ['apologise', 'angry', 0.15, 0.1, 0, 2, 3500, 1],
] as const)('charges exactly what the table says: %s to someone %s', (move, mood, works, give, cost, stars, costIf, starsIf) => {
  let good = 0; const N = 300
  for (let seed = 0; seed < N; seed++) {
    const { s, g, x } = ready(seed, mood); expect(g.dispatch(answer(move)).ok).toBe(true); const paid = 50_000 - s.cash; const [r] = s.store!.reviews
    const ok = x.trouble!.state === (move === 'refund' ? 'refunded' : move === 'discount' ? 'discounted' : 'soothed'); if (ok) good++
    expect(paid).toBe(ok ? cost : costIf); expect(r!.stars).toBe(ok ? stars : starsIf); expect(x.trouble!.cost).toBe(paid); expect(s.store!.made).toBe(paid ? -paid : 0); if (!ok) expect(x.trouble!.state).toBe('refunded')
  }
  expect(Math.abs(good / N - works)).toBeLessThanOrEqual(give === 1 ? 0 : give)
})
it('refunds by itself after 24 hours, with the fee, even while you sleep', () => {
  const { s, g, x } = ready(); x.trouble!.until = 2 * DAY + 1440 + 100; s.now = 2 * DAY + 1300; g.dispatch({ type: 'sleep', force: true })
  expect(x.trouble).toMatchObject({ state: 'ignored', cost: 3500 }); expect(s.cash).toBe(50_000 - 3500); expect(s.store!.reviews.map(r => r.stars)).toEqual([1]); g.advance(300); expect(s.cash).toBe(50_000 - 3500)
})
it('puts what you cannot pay on the fridge, once', () => {
  const { s, g } = ready(1, 'mild', 400); g.dispatch(answer('refund')); expect(s.cash).toBe(0); expect(s.owed).toBe(2600); expect(s.fridge).toHaveLength(1); expect(s.fridge[0]).toMatchObject({ amount: 2600 }); expect(s.fridge[0]!.text).toContain('Calm Frog')
})
it('cannot be answered twice, or after it was refunded, or before it came', () => {
  const { s, g, x } = ready(); expect(g.dispatch(answer('refund')).ok).toBe(true); const { cash } = s; for (const m of ['refund', 'discount', 'apologise'] as const) expect(g.dispatch(answer(m)).ok).toBe(false); expect(s.cash).toBe(cash)
  x.trouble!.state = 'coming'; expect(g.dispatch(answer('refund')).ok).toBe(false); expect(g.dispatch(answer('refund', 'zz')).ok).toBe(false)
})
it('still arrives and can be answered after the store has closed', () => {
  const { s, g, x } = ready(1, 'mild', 50_000, 'coming'); x.trouble!.at = 3010; g.dispatch({ type: 'closeStore' }); g.advance(11); expect(openComplaints(s)).toEqual([x]); expect(g.dispatch(answer('refund')).ok).toBe(true); expect(openComplaints(s)).toEqual([])
})
it('lists the soonest deadline first', () => {
  const { s, x } = ready(); s.sales.push({ ...x, id: 'a2', trouble: { ...x.trouble!, until: 3100 } }, { ...x, id: 'a3', trouble: null }); expect(openComplaints(s).map(c => c.id)).toEqual(['a2', 'a1'])
})
it('changes the store\'s stars and never the jijiji rating', () => {
  const { s, g } = ready(); const before = rating(s); g.dispatch(answer('refund')); expect(storeStars(s)).toBe(3); expect(rating(s)).toBe(before); expect(s.reviews).toEqual([])
})
it('leaves a review from some happy customers too', () => {
  const share = mean(40, seed => {
    const { s, g } = ready(seed); s.sales = Array.from({ length: 20 }, (_, i) => ({ id: `b${i}`, productId: 'frog', customer: 'Q', price: 3000, cost: 1000, at: 2900, state: 'pending' as const, trouble: i < 10 ? null : { at: 9000, mood: 'mild' as const, text: '', until: 9999, state: 'coming' as const, cost: 0 } }))
    s.now = 3 * DAY + 359; g.advance(1); for (const r of s.store!.reviews) expect(r.stars).toBeGreaterThanOrEqual(4); return s.store!.reviews.length / 10
  })
  expect(share).toBeGreaterThan(0.22); expect(share).toBeLessThan(0.38)
})
it('has words for every product and mood that tell you which it is', () => {
  for (const mood of ['mild', 'angry'] as const) { expect(COMPLAINTS[mood]).toHaveLength(10); for (const p of PRODUCTS) expect(PRODUCT_COMPLAINTS[p.id]![mood].length).toBeGreaterThan(10) }
  for (const t of [...COMPLAINTS.angry, ...PRODUCTS.map(p => PRODUCT_COMPLAINTS[p.id]!.angry)]) expect(t, t).toMatch(/[A-Z]{3,}|!/); for (const t of [...COMPLAINTS.mild, ...PRODUCTS.map(p => PRODUCT_COMPLAINTS[p.id]!.mild)]) expect(t, t).not.toMatch(/[A-Z]{3,}|!/)
})
