import { describe, expect, it } from 'vitest'
import { makeBuyer, openingOffer, respond } from '../../src/rules/haggle'
import { Rng } from '../../src/rules/rng'
import type { Buyer, GameState, Listing } from '../../src/rules/types'
import { bare, Game, give, post, shed } from './helpers'

const b = (over: Partial<Buyer> = {}): Buyer => ({ id: 'b', name: 'Gary', kind: 'ordinary', max: 3000, patience: 2, look: 0, ...over })

describe('respond', () => {
  it('accepts any ask at or under the hidden maximum', () => {
    expect(respond(b(), 2000, 3000)).toEqual({ kind: 'accept' })
  })
  it('moves halfway to the maximum when asked for more', () => {
    expect(respond(b(), 2000, 5000)).toEqual({ kind: 'offer', offer: 2500 })
  })
  it('leaves when patience has run out', () => {
    expect(respond(b({ patience: 0 }), 2000, 5000)).toEqual({ kind: 'leave' })
  })
  it('never offers less than before or more than the maximum', () => {
    for (let offer = 100; offer <= 3000; offer += 100) {
      const r = respond(b(), offer, 9000)
      if (r.kind !== 'offer') throw new Error('expected an offer')
      expect(r.offer).toBeGreaterThanOrEqual(offer)
      expect(r.offer).toBeLessThanOrEqual(3000)
      expect(r.offer % 100).toBe(0)
    }
  })
})

it('opens at 75 to 100% of the price for ordinary buyers and 30 to 50% for lowballers, never above their maximum', () => {
  for (let seed = 0; seed < 200; seed++) {
    let n = 0
    const ctx = { rng: new Rng({ rng: seed }), id: (p: string) => p + n++ }
    for (const [kind, low, high] of [['ordinary', 0.75, 1], ['lowballer', 0.3, 0.5]] as const) {
      const buyer = makeBuyer(ctx, kind, 10_000)
      const offer = openingOffer(ctx, buyer, { price: 10_000 } as Listing)
      expect(offer).toBeLessThanOrEqual(buyer.max)
      expect(offer).toBeLessThanOrEqual(high * 10_000)
      if (offer < buyer.max) expect(offer).toBeGreaterThanOrEqual(low * 10_000)
    }
  }
})

/** A lamp listed at `price`, advanced until `n` people have written. */
const withThreads = (n: number, price = 2000, fresh = false) => {
  for (let seed = 1; seed < 500; seed++) {
    const s = bare(seed, fresh)
    const item = give(s, 'lamp', shed)
    const g = new Game(s)
    g.dispatch(post(item.id, price))
    for (let i = 0; i < 700 && s.threads.length < n; i++) g.advance(1)
    if (s.threads.length >= n && s.threads.every(t => t.state === 'open')) return { s, g, item, t: s.threads[0]! }
  }
  throw new Error('no seed worked')
}
const events = (g: Game) => { const out: string[] = []; g.on(e => out.push(e.type)); return out }
const live = (s: GameState) => s.listings[0]!

describe('messages', () => {
  it('answers a counter-offer 10 to 30 minutes later', () => {
    const { g, t } = withThreads(1)
    const seen = events(g)
    expect(g.dispatch({ type: 'reply', threadId: t.id, move: 'counter', price: 9_000_00 })).toEqual({ ok: true })
    expect(t.messages.at(-1)!.from).toBe('me')
    g.advance(9); expect(t.messages.at(-1)!.from).toBe('me')
    g.advance(21); expect(t.messages.at(-1)!.from).toBe('them')
    expect(seen).toContain('messageReceived')
    expect(t.unread).toBe(true)
  })
  it('goes to picking a time when the asked price suits them', () => {
    const { g, t } = withThreads(1)
    t.buyer.max = 5000
    g.dispatch({ type: 'reply', threadId: t.id, move: 'hold' }); g.advance(30)
    expect(t).toMatchObject({ state: 'scheduling', agreed: 2000 })
  })
  it('gives up for good once patience is gone', () => {
    const { g, t } = withThreads(1)
    t.buyer.max = t.offer; t.buyer.patience = 1
    for (let i = 0; i < 2; i++) { g.dispatch({ type: 'reply', threadId: t.id, move: 'counter', price: 500_000 }); g.advance(30) }
    expect(t.state).toBe('dead')
    expect(g.dispatch({ type: 'reply', threadId: t.id, move: 'accept' }).ok).toBe(false)
  })
  it('will not take a second message before the first is answered', () => {
    const { g, t } = withThreads(1)
    g.dispatch({ type: 'reply', threadId: t.id, move: 'counter', price: 500_000 })
    expect(g.dispatch({ type: 'reply', threadId: t.id, move: 'accept' })).toEqual({ ok: false, reason: 'They are still typing.' })
  })
  it.each([undefined, 0, -5, NaN])('refuses a counter-offer of %s', price => {
    const { g, t } = withThreads(1)
    expect(g.dispatch({ type: 'reply', threadId: t.id, move: 'counter', price }).ok).toBe(false)
  })
  it('lets a conversation you ignore for a day die', () => {
    const { g, t } = withThreads(1)
    g.advance(1441)
    expect(t.state).toBe('dead')
  })
})

describe('booking', () => {
  it('offers two or three meetup times once a price is agreed', () => {
    const { s, g, t } = withThreads(1)
    g.dispatch({ type: 'reply', threadId: t.id, move: 'accept' })
    expect(t).toMatchObject({ state: 'scheduling', agreed: t.offer })
    expect(t.slots.length).toBeGreaterThanOrEqual(2)
    expect(t.slots.length).toBeLessThanOrEqual(3)
    for (const at of t.slots) {
      expect(at % 30).toBe(0)
      expect(at - s.now).toBeGreaterThanOrEqual(90)
      expect(at % 1440).toBeGreaterThanOrEqual(540)
      expect(at % 1440).toBeLessThanOrEqual(1260)
    }
  })
  it('offers daytime slots tomorrow when it is late', () => {
    const { s, g, t } = withThreads(1)
    s.now = 1439
    g.dispatch({ type: 'reply', threadId: t.id, move: 'accept' })
    for (const at of t.slots) expect(at).toBeGreaterThanOrEqual(1440 + 540)
  })
  it('books the chosen time and tells the other buyers it is sold', () => {
    const { s, g, t } = withThreads(2)
    const seen = events(g)
    g.dispatch({ type: 'reply', threadId: t.id, move: 'accept' })
    expect(g.dispatch({ type: 'chooseSlot', threadId: t.id, at: t.slots[1]! })).toEqual({ ok: true })
    expect(s.meetups).toMatchObject([{ threadId: t.id, at: t.slots[1], price: t.agreed, state: 'booked' }])
    expect(live(s).status).toBe('agreed')
    expect(seen).toContain('meetupBooked')
    for (const other of s.threads.slice(1)) {
      expect(other.state).toBe('dead')
      expect(other.messages.some(m => m.from === 'me' && /sold/.test(m.text))).toBe(true)
    }
  })
  it('refuses a time that was not offered', () => {
    const { s, g, t } = withThreads(1)
    g.dispatch({ type: 'reply', threadId: t.id, move: 'accept' })
    expect(g.dispatch({ type: 'chooseSlot', threadId: t.id, at: t.slots[0]! + 1 }).ok).toBe(false)
    expect(s.meetups).toHaveLength(0)
  })
  it('refuses to accept a second buyer for a promised item', () => {
    const { g, s } = withThreads(2)
    g.dispatch({ type: 'reply', threadId: s.threads[0]!.id, move: 'accept' })
    expect(g.dispatch({ type: 'reply', threadId: s.threads[1]!.id, move: 'accept' }))
      .toEqual({ ok: false, reason: 'You already promised this to someone.' })
  })
  it('never offers a time within an hour of another meetup', () => {
    const { s, g, t } = withThreads(1)
    for (let at = 0; at < 1440 * 2; at += 240) s.meetups.push({ id: 'm' + at, threadId: 'x', at, price: 1, finalOffer: null, state: 'booked', warned: false, line: '', place: 'shed', comes: true, extra: 0, heard: 0 })
    g.dispatch({ type: 'reply', threadId: t.id, move: 'accept' })
    for (const slot of t.slots) for (const m of s.meetups) expect(Math.abs(slot - m.at)).toBeGreaterThanOrEqual(60)
  })
  it('frees the item for others if the chosen buyer is left waiting for a time all day', () => {
    const { s, g, t } = withThreads(1)
    g.dispatch({ type: 'reply', threadId: t.id, move: 'accept' })
    g.advance(1441)
    expect(t.state).toBe('dead')
    expect(live(s).status).toBe('live')
  })
})

it('makes the first buyer ordinary, with a maximum of at least $5 and a first slot at the next half hour 60 or more minutes away', () => {
  for (let seed = 0; seed < 50; seed++) {
    const s = bare(seed, true); const item = give(s, 'chair3', shed, 'junk'); const g = new Game(s)
    g.dispatch(post(item.id, 2000)); g.advance(60)
    const t = s.threads[0]!
    expect(t.buyer.kind).toBe('ordinary')
    expect(t.buyer.max).toBeGreaterThanOrEqual(500)
    g.dispatch({ type: 'reply', threadId: t.id, move: 'accept' })
    expect(t.slots[0]).toBe(Math.ceil((s.now + 60) / 30) * 30)
  }
})
