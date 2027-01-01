import { describe, expect, it } from 'vitest'
import { orderStatus } from '../../src/rules/shipping'
import type { Condition, Tone } from '../../src/rules/types'
import { bare, Game, give, post, shed } from './helpers'

interface Setup { seed?: number; tone?: Tone; condition?: Condition; price?: number; typeId?: string }
const listed = ({ seed = 1, tone = 'honest', condition = 'good', price = 1500, typeId = 'lamp' }: Setup = {}) => {
  const s = bare(seed); s.now = 600; const item = give(s, typeId, shed, condition); const g = new Game(s)
  const seen: string[] = []; g.on(e => { if (e.type.startsWith('order')) seen.push(e.type) })
  const r = g.dispatch(post(item.id, price, { tone, ships: true })); return { s, g, item, seen, r }
}
/** Runs until someone out of town orders it, whatever the locals say. */
const ordered = (o: Setup = {}) => {
  for (let seed = o.seed ?? 1; ; seed++) {
    const x = listed({ ...o, seed })
    for (let i = 0; i < 300 && !x.s.orders.length; i++) x.g.advance(10)
    if (x.s.orders.length) { x.s.now = Math.floor(x.s.now / 1440) * 1440 + 700; x.s.orders[0]!.shipBy = x.s.now + 2880; return { ...x, o: x.s.orders[0]! } }
  }
}
const send = (x: ReturnType<typeof ordered>) => { x.item.where = { at: 'hands' }; return x.g.dispatch({ type: 'ship', orderId: x.o.id }) }

it('orders at the asking price with no haggling, and only when it is no more than the thing seems worth', () => {
  const x = ordered(); expect(x.o).toMatchObject({ price: 1500, postage: 1400, state: 'ordered', itemId: x.item.id }); expect(x.seen).toEqual(['orderPlaced'])
  for (let seed = 0; seed < 30; seed++) { const y = listed({ seed, price: 9000 }); y.g.advance(1500); expect(y.s.orders).toHaveLength(0) }
})
it('is never offered for something bulky, or without asking', () => {
  expect(listed({ typeId: 'recliner' }).r).toMatchObject({ ok: false })
  for (let seed = 0; seed < 30; seed++) { const s = bare(seed); s.now = 600; const i = give(s, 'lamp', shed); const g = new Game(s); g.dispatch(post(i.id, 1500)); g.advance(1200); expect(s.orders).toHaveLength(0) }
})
it('closes the ad to local buyers when an order comes, and refuses an order once promised locally', () => {
  for (let seed = 1; seed < 30; seed++) {
    const x = ordered({ seed }); expect(x.s.listings[0]!.status).toBe('agreed'); expect(x.s.threads.every(t => t.state === 'dead')).toBe(true)
    x.g.advance(300); expect(x.s.orders).toHaveLength(1)
    const y = listed({ seed }); y.s.listings[0]!.status = 'agreed'; y.g.advance(1400); expect(y.s.orders).toHaveLength(0)
  }
})
describe('posting it', () => {
  it('needs the thing with you, an open post office, and postage in cash', () => {
    const x = ordered(); expect(x.g.dispatch({ type: 'ship', orderId: x.o.id })).toMatchObject({ ok: false, reason: 'Go and get it first.' })
    x.s.cash = 1399; expect(send(x)).toMatchObject({ ok: false, reason: expect.stringContaining('$14') }); x.s.cash = 1400
    const now = x.s.now; x.s.now = now - 400; expect(send(x).ok).toBe(false); x.s.now = now
    x.item.paid = 50; expect(send(x).ok).toBe(true); expect(x.s.listings[0]).toMatchObject({ got: 100, cost: 50 }); expect(x.s.cash).toBe(0); expect(x.s.items).not.toContain(x.item); expect(x.s.listings[0]!.status).toBe('sold')
    expect(send(x).ok).toBe(false)
  })
  it('pays two days after posting, awake or asleep, exactly once', () => {
    for (const asleep of [false, true]) {
      const x = ordered(); send(x); const cash = x.s.cash; const due = x.s.now + 2880
      if (asleep) { for (let i = 0; i < 3; i++) { x.s.now = Math.max(x.s.now, Math.floor(x.s.now / 1440) * 1440 + 1210); x.g.dispatch({ type: 'sleep', force: true }) } } else { x.g.advance(due - x.s.now - 1) }
      if (!asleep) { x.s.cash = cash }
      x.g.advance(3000); expect(x.seen.filter(e => e === 'orderPaid')).toHaveLength(1); expect(x.o.state).toBe('paid'); expect(x.s.stats).toEqual({ sold: 1, earned: 1500 })
    }
  })
  it('cancels with two stars if you do not post it within two days, and the ad goes back up', () => {
    const x = ordered(); x.s.now = x.o.shipBy - 1; x.g.advance(1)
    expect(x.o.state).toBe('cancelled'); expect(x.s.reviews.at(-1)!.stars).toBe(2); expect(x.s.listings[0]!.status).toBe('live'); expect(x.seen).toContain('orderCancelled'); expect(x.s.items).toContain(x.item)
  })
  it('refunds a caught lie a day after paying, so it can become debt', () => {
    let caught = 0
    for (let seed = 1; seed <= 60; seed++) {
      const x = ordered({ seed, tone: 'lying', condition: 'junk' }); expect(x.o.lie).toBe(3); send(x); x.s.rentsTaken = 99
      x.s.now = x.o.payAt! - 1; x.g.advance(1); expect(x.o.state).toBe('paid'); if (x.o.refundAt === null) continue
      caught++; x.s.cash = 500; x.s.owed = 0; x.s.now = x.o.refundAt - 1; x.g.advance(1)
      expect(x.o.state).toBe('refunded'); expect(x.s.listings.find(l => l.id === x.o.listingId)!.got).toBe(-x.o.postage); expect(x.s).toMatchObject({ cash: 0, owed: 1000 }); expect(x.s.reviews.at(-1)!.stars).toBe(1); expect(x.s.deeds.at(-1)!.kind).toBe('refunded')
      x.g.advance(100); expect(x.s.owed).toBe(1000)
    }
    expect(caught / 60).toBeGreaterThan(0.75)
    const honest = ordered(); send(honest); honest.s.now = honest.o.payAt! - 1; honest.g.advance(1); expect(honest.o.refundAt).toBeNull()
  })
  it('refuses to pawn, take down or walk off with something already ordered', () => {
    const x = ordered(); x.item.where = { at: 'hands' }
    expect(x.g.dispatch({ type: 'pawn', itemId: x.item.id }).ok).toBe(false); expect(x.g.dispatch({ type: 'removeListing', listingId: x.s.listings[0]!.id }).ok).toBe(false)
  })
  it('always says what an order is waiting for', () => {
    const x = ordered(); const at = () => orderStatus(x.s, x.o)
    expect(at()).toMatch(/^Take it to the post office by .+ (AM|PM)\. Postage is \$14\.$/)
    send(x); expect(at()).toMatch(/^Posted\. Your \$15 arrives .+ (AM|PM)\.$/)
    x.o.state = 'paid'; expect(at()).toBe('Paid.'); x.o.state = 'refunded'; expect(at()).toContain('back'); x.o.state = 'cancelled'; expect(at()).toContain('never posted')
  })
})
