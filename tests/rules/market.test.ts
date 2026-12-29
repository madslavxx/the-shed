import { expect, it } from 'vitest'
import { withYou } from '../../src/rules/bike'
import { DAY } from '../../src/rules/clock'
import { adNotes } from '../../src/rules/adStatus'
import { localValue, perceivedValue } from '../../src/rules/listings'
import { alike, localDemand, standIn } from '../../src/rules/market'
import { pawnOffer } from '../../src/rules/shops'
import type { GameState, Item } from '../../src/rules/types'
import { bare, Game, give, post, shed } from './helpers'

const fans = (s: GameState, n: number, condition: Item['condition'] = 'good') => Array.from({ length: n }, () => give(s, 'fan', { ...shed }, condition))
/** A buyer standing at `place` for whatever listing `l` is about. */
const waiting = (s: GameState, l: number, id = 'm', place: 'shed' | 'gas' = 'shed') => {
  const listing = s.listings[l]!; listing.status = 'agreed'
  s.threads.push({ id: `t${id}`, listingId: listing.id, buyer: { id: 'b', name: 'Gary', kind: 'ordinary', max: 9000, patience: 2, look: 1 }, messages: [{ from: 'them', text: 'x', at: 1 }], offer: 1000, agreed: 1000, slots: [], state: 'booked', unread: false, pending: null, trade: null })
  s.meetups.push({ id, threadId: `t${id}`, at: s.now, price: 1000, finalOffer: null, state: 'waiting', warned: true, line: '', place, comes: true, extra: 0, heard: 0 })
}
const deal = (g: Game, id = 'm') => { expect(g.dispatch({ type: 'talk', meetupId: id }).ok).toBe(true); expect(g.dispatch({ type: 'answer', meetupId: id, choice: 'accept' }).ok).toBe(true) }

it('lowers what the next buyer will pay for each one sold in town, down to half, for four days', () => {
  const s = bare(); const [f] = fans(s, 1); const tv = give(s, 'tv', shed)
  expect(localDemand(s, 'fan')).toBe(1)
  s.soldLately = [1, 2, 3].map(() => ({ typeId: 'fan', at: s.now })); expect(localDemand(s, 'fan')).toBeCloseTo(0.93 ** 3)
  expect(localValue(s, f!, 'honest')).toBeCloseTo(1200 * 0.93 ** 3, -1); expect(perceivedValue(f!, 'honest')).toBe(1200)
  expect(localValue(s, tv, 'honest')).toBe(perceivedValue(tv, 'honest'))
  s.soldLately = Array.from({ length: 40 }, () => ({ typeId: 'fan', at: s.now })); expect(localDemand(s, 'fan')).toBe(0.5)
  s.now += 4 * DAY; expect(localDemand(s, 'fan')).toBe(1)
})
it('counts a sale in town and not one by post', () => {
  const s = bare(); const g = new Game(s); const [a, b] = fans(s, 2)
  g.dispatch(post(a!.id, 1000)); g.dispatch(post(b!.id, 1000)); waiting(s, 0); deal(g)
  expect(s.soldLately).toHaveLength(1)
  s.listings[1]!.status = 'agreed'; b!.where = { at: 'pockets' }; s.now = DAY + 700
  s.orders.push({ id: 'o', listingId: s.listings[1]!.id, itemId: b!.id, typeId: 'fan', buyer: 'X', price: 1000, postage: 600, lie: 0, shipBy: 9 * DAY, payAt: null, refundAt: null, state: 'ordered' })
  expect(g.dispatch({ type: 'ship', orderId: 'o' }).ok).toBe(true); expect(s.soldLately).toHaveLength(1)
})
it('takes an identical one when the promised one is at home', () => {
  const s = bare(); const g = new Game(s); const [a, b] = fans(s, 2)
  g.dispatch(post(a!.id, 1000)); g.dispatch(post(b!.id, 1200)); waiting(s, 0, 'm', 'gas'); b!.where = { at: 'pockets' }
  expect(withYou(s, a!.id, 'gas')).toBe(false); expect(standIn(s, a!.id, 'gas')).toBe(b!.id)
  deal(g); expect(s.items.map(i => i.id)).toEqual([a!.id])
  // The ad for the one you handed over is now about the one you still have.
  expect(s.listings[1]).toMatchObject({ itemId: a!.id, status: 'live' })
})
it('will not use one promised to somebody else, or one in another condition', () => {
  const s = bare(); const g = new Game(s); const [a, b] = fans(s, 2); const [worn] = fans(s, 1, 'worn')
  g.dispatch(post(a!.id, 1000)); g.dispatch(post(b!.id, 1200)); waiting(s, 0, 'm', 'gas'); waiting(s, 1, 'n', 'gas')
  b!.where = { at: 'pockets' }; worn!.where = { at: 'pockets' }
  expect(standIn(s, a!.id, 'gas')).toBeNull(); expect(alike(a!, worn!)).toBe(false)
  expect(g.dispatch({ type: 'talk', meetupId: 'm' })).toMatchObject({ ok: false, reason: 'Go and get it first.' }); deal(g, 'n'); expect(s.items).toContain(a)
})
it('gives two buyers for two fans one each', () => {
  for (const first of ['m', 'n']) {
    const s = bare(); const g = new Game(s); const [a, b] = fans(s, 2); g.dispatch(post(a!.id, 1000)); g.dispatch(post(b!.id, 1000)); waiting(s, 0, 'm'); waiting(s, 1, 'n')
    deal(g, first); deal(g, first === 'm' ? 'n' : 'm'); expect(s.items).toHaveLength(0); expect(s.stats.sold).toBe(2)
  }
})
it('puts the same ad up for the next one, until there are none', () => {
  const s = bare(); const g = new Game(s); const [a] = fans(s, 3); fans(s, 1, 'worn')
  g.dispatch(post(a!.id, 1000, { again: true, title: 'Breeze', ships: true }))
  for (const left of [2, 1]) {
    waiting(s, s.listings.length - 1, `m${left}`); deal(g, `m${left}`)
    const live = s.listings.filter(l => l.status === 'live'); expect(live).toHaveLength(1)
    expect(live[0]).toMatchObject({ title: 'Breeze', price: 1000, photo: 'data:x', photoScore: 1, again: true, ships: true, postedAt: s.now })
    expect(s.items.find(i => i.id === live[0]!.itemId)!.condition).toBe('good')
  }
  waiting(s, s.listings.length - 1, 'end'); deal(g, 'end')
  expect(s.listings.filter(l => l.status === 'live')).toHaveLength(0); expect(s.items.map(i => i.condition)).toEqual(['worn'])
})
it('skips ones that already have an ad, and does nothing when the ad is taken down', () => {
  const s = bare(); const g = new Game(s); const [a, b] = fans(s, 2)
  g.dispatch(post(a!.id, 1000, { again: true })); g.dispatch(post(b!.id, 1100)); waiting(s, 0); deal(g); expect(s.listings).toHaveLength(2)
  fans(s, 1); g.dispatch({ type: 'removeListing', listingId: s.listings[1]!.id }); expect(s.listings).toHaveLength(2)
})
it('is refused by the pawn shop', () => {
  const s = bare(); const g = new Game(s); const [a] = fans(s, 1); a!.where = { at: 'pockets' }; s.now = 700
  expect(pawnOffer(s, a!.id)).toBeNull(); expect(g.dispatch({ type: 'pawn', itemId: a!.id }).ok).toBe(false); expect(s.items).toHaveLength(1)
})
it('explains a flooded town for two days the first time it happens', () => {
  const s = bare(); const g = new Game(s); fans(s, 6); s.now = 9 * DAY + 600
  for (let i = 0; i < 4; i++) { g.dispatch(post(s.items[0]!.id, 900)); waiting(s, i, `m${i}`); deal(g, `m${i}`) }
  g.dispatch(post(s.items[0]!.id, 800)); const l = s.listings.at(-1)!
  expect(adNotes(s, l).join(' ')).toContain('Everyone in Middling'); s.now += 2 * DAY
  s.soldLately.forEach(x => { x.at = s.now }); expect(adNotes(s, l)).toEqual([])
})
