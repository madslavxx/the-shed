import { expect, it } from 'vitest'
import { DOORSTEP, PLACES } from '../../src/content/places'
import { PRODUCTS } from '../../src/content/products'
import { withYou } from '../../src/rules/bike'
import { DAY } from '../../src/rules/clock'
import { inCrate, nextOut } from '../../src/rules/crates'
import { shedSpace } from '../../src/rules/items'
import { qualityOf } from '../../src/rules/supplier'
import type { GameState, PackSize } from '../../src/rules/types'
import { bare, Game, give, post, shed } from './helpers'

const box = (s: GameState, productId = 'fan', count: PackSize = 10, paid = 4199) => {
  const d = { id: `d${s.deliveries.length}`, productId, count, paid, orderedAt: 0, arrivesAt: 1, state: 'outside' as const }
  s.deliveries.push(d); return d.id
}
const open = (deliveryId: string) => ({ type: 'openBox' as const, deliveryId, x: 0.4, z: 0.4, yaw: 0 })

it('needs room for everything inside', () => {
  const s = bare(); const g = new Game(s); const id = box(s, 'fan', 25)
  give(s, 'tv', shed); give(s, 'tv', shed)
  const r = g.dispatch(open(id)); expect(r.ok).toBe(false); if (!r.ok) expect(r.reason).toContain('room')
  expect(s.deliveries).toHaveLength(1); expect(s.crates).toHaveLength(0)
  s.items.pop(); for (let i = 0; i < 3; i++) give(s, 'shoe', shed)
  expect(shedSpace(s).used).toBe(1.75); expect(g.dispatch(open(id)).ok).toBe(true)
  expect(s.deliveries).toHaveLength(0); expect(shedSpace(s).used).toBe(8); expect(s.flags.openedBox).toBe(true)
})
it('makes one item for each thing, and what you paid adds up to the cent', () => {
  const s = bare(); new Game(s).dispatch(open(box(s)))
  expect(s.items).toHaveLength(10); expect(new Set(s.items.map(i => i.id)).size).toBe(10)
  expect(s.items.reduce((n, i) => n + i.paid, 0)).toBe(4199); expect(Math.max(...s.items.map(i => i.paid)) - Math.min(...s.items.map(i => i.paid))).toBeLessThanOrEqual(1)
})
it('gives better things from better products', () => {
  const RANK = { junk: 0, worn: 1, good: 2, likeNew: 3 }
  const all = Array.from({ length: 200 }, (_, seed) => {
    const p = PRODUCTS[seed % 20]!.id; const s = bare(seed); const q = qualityOf(s, p); new Game(s).dispatch(open(box(s, p, 5)))
    return { q, avg: s.items.reduce((n, i) => n + RANK[i.condition], 0) / 5 }
  }).sort((a, b) => a.q - b.q)
  const avg = (l: typeof all) => l.reduce((n, x) => n + x.avg, 0) / l.length
  expect(avg(all.slice(0, 50))).toBeLessThan(1.4); expect(avg(all.slice(150))).toBeGreaterThan(2)
})
it('is still outside, unopened, ten days later', () => {
  const s = bare(); box(s); new Game(s).advance(10 * DAY); expect(s.deliveries[0]!.state).toBe('outside')
})
it('cannot be opened before it arrives, or twice', () => {
  const s = bare(); const g = new Game(s); const id = box(s); s.deliveries[0]!.state = 'coming' as never; s.deliveries[0]!.arrivesAt = 9 * DAY
  expect(g.dispatch(open(id)).ok).toBe(false); s.deliveries[0]!.state = 'outside'
  expect(g.dispatch(open(id)).ok).toBe(true); expect(g.dispatch(open(id)).ok).toBe(false); expect(s.items).toHaveLength(10)
})
it('takes one out into pockets, or hands if medium, and says so when they are full', () => {
  const s = bare(); const g = new Game(s); g.dispatch(open(box(s))); g.dispatch(open(box(s, 'frog', 5)))
  const [fans, frogs] = s.crates.map(c => c.id)
  for (let i = 0; i < 6; i++) expect(g.dispatch({ type: 'takeOut', crateId: fans! }).ok).toBe(true)
  expect(g.dispatch({ type: 'takeOut', crateId: fans! })).toMatchObject({ ok: false, reason: 'Your pockets are full.' })
  expect(g.dispatch({ type: 'takeOut', crateId: frogs! }).ok).toBe(true); expect(s.items.filter(i => i.where.at === 'hands')).toHaveLength(1)
  expect(g.dispatch({ type: 'takeOut', crateId: frogs! })).toMatchObject({ ok: false, reason: 'Your hands are full.' })
  expect(inCrate(s, fans!)).toHaveLength(4); expect(shedSpace(s).used).toBe(5)
})
it('takes out the one a buyer is coming for first, then one to post, then the best', () => {
  const s = bare(); const g = new Game(s); g.dispatch(open(box(s, 'fan', 5))); const c = s.crates[0]!.id
  const [a, b, d, e, f] = s.items; for (const [i, x] of [a, b, d, e, f].entries()) x!.condition = (['worn', 'junk', 'worn', 'likeNew', 'good'] as const)[i]!
  for (const x of [a, b, d]) g.dispatch(post(x!.id, 1000))
  s.listings.forEach(l => { l.status = 'agreed' })
  const m = (id: string, listing: number, at: number) => { s.threads.push({ id: `t${id}`, listingId: s.listings[listing]!.id } as never); s.meetups.push({ id, threadId: `t${id}`, at, state: 'booked' } as never) }
  m('late', 0, 900); m('soon', 1, 700)
  s.orders.push({ itemId: d!.id, state: 'ordered' } as never)
  const got = [b, a, d, e, f].map(want => { const n = nextOut(s, c)!; expect(n.id).toBe(want!.id); g.dispatch({ type: 'takeOut', crateId: c }); return n })
  expect(got).toHaveLength(5); expect(s.crates).toHaveLength(0); expect(nextOut(s, c)).toBeNull()
})
it('is with you at the shed and not at the gas station', () => {
  const s = bare(); new Game(s).dispatch(open(box(s))); const id = s.items[0]!.id
  expect(withYou(s, id, 'shed')).toBe(true); expect(withYou(s, id, 'gas')).toBe(false)
})
it('opens while a buyer is waiting, and what is in it can be handed to them', () => {
  const s = bare(3); const g = new Game(s); g.dispatch(open(box(s, 'fan', 1, 999)))
  const item = s.items[0]!; g.dispatch(post(item.id, 500))
  s.listings[0]!.status = 'agreed'
  s.threads.push({ id: 't', listingId: s.listings[0]!.id, buyer: { id: 'b', name: 'Gary', kind: 'ordinary', max: 900, patience: 2, look: 1 }, messages: [{ from: 'them', text: 'x', at: 1 }], offer: 500, agreed: 500, slots: [], state: 'booked', unread: false, pending: null, trade: null })
  s.meetups.push({ id: 'm', threadId: 't', at: s.now, price: 500, finalOffer: null, state: 'waiting', warned: true, line: '', place: 'shed', comes: true, extra: 0, heard: 0 })
  expect(g.dispatch(open(box(s, 'frog', 5))).ok).toBe(true)
  expect(g.dispatch({ type: 'talk', meetupId: 'm' }).ok).toBe(true); expect(g.dispatch({ type: 'answer', meetupId: 'm', choice: 'accept' }).ok).toBe(true)
  expect(s.crates.map(c => c.productId)).toEqual(['frog'])
})
it('has four places for boxes, near the shed', () => {
  expect(DOORSTEP).toHaveLength(4); for (const d of DOORSTEP) expect(Math.hypot(d.x - PLACES.shed.x, d.z - PLACES.shed.z)).toBeLessThan(4)
})
it('remembers which products you have held', () => {
  const s = bare(); s.deliveries.push({ id: 'd', productId: 'fan', count: 1, paid: 1, orderedAt: 0, arrivesAt: 1, state: 'outside' }); const g = new Game(s); g.dispatch({ type: 'openBox', deliveryId: 'd', x: 0, z: 0, yaw: 0 })
  expect(s.flags['held:fan']).toBeUndefined(); g.dispatch({ type: 'takeOut', crateId: s.crates[0]!.id }); expect(s.flags['held:fan']).toBe(true)
})
