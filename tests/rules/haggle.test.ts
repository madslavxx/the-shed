import { describe, expect, it } from 'vitest'
import { makeBuyer, openingOffer, placeFor, respond } from '../../src/rules/haggle'
import { Rng } from '../../src/rules/rng'
import type { Buyer, GameState, Listing } from '../../src/rules/types'
import { PEOPLE } from '../../src/content/buyers'
import { bare, ctxOf, Game, give, mean, post, shed } from './helpers'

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
      const buyer = makeBuyer(ctx, { name: 'Gary', kind, look: 1 }, 10_000)
      const offer = openingOffer(ctx, buyer, { price: 10_000 } as Listing, 3)
      expect(offer).toBeLessThanOrEqual(buyer.max)
      expect(offer).toBeLessThanOrEqual(high * 10_000)
      if (offer < buyer.max) expect(offer).toBeGreaterThanOrEqual(low * 10_000)
    }
  }
})

it('never opens with an offer above the asking price', () => {
  const ctx = ctxOf(bare())
  for (const p of PEOPLE) for (let i = 0; i < 40; i++) for (const price of [50, 3999, 1050]) {
    expect(openingOffer(ctx, makeBuyer(ctx, p, 20_000), { price } as Listing, 5)).toBeLessThanOrEqual(price)
  }
})
it('opens higher the better your rating', () => {
  const at = (stars: number) => mean(400, seed => { const ctx = ctxOf(bare(seed)); const b = makeBuyer(ctx, { name: 'Gary', kind: 'ordinary', look: 1 }, 40_000); return openingOffer(ctx, b, { price: 20_000 } as Listing, stars) })
  expect(at(5)).toBeGreaterThan(at(3) * 1.03); expect(at(1)).toBeLessThan(at(3) * 0.97)
})

/** A lamp listed at `price`, advanced until `n` people have written. */
const withThreads = (n: number, price = 2000, fresh = false) => {
  for (let seed = 1; seed < 500; seed++) {
    const s = bare(seed, fresh)
    const item = give(s, 'lamp', shed)
    const g = new Game(s)
    g.dispatch(post(item.id, price))
    for (let i = 0; i < 700 && s.threads.length < n; i++) g.advance(1)
    if (s.threads.length >= n && s.threads.every(t => t.state === 'open' && (t.buyer.kind === 'ordinary' || t.buyer.kind === 'lowballer'))) return { s, g, item, t: s.threads[0]! }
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
  it('never offers a gas station time less than 2 game hours away', () => {
    for (const now of [500, 700, 1000, 1250]) {
      const { s, g, t } = withThreads(1); s.now = now; t.messages.at(-1)!.at = now
      g.dispatch({ type: 'reply', threadId: t.id, move: 'accept' })
      for (const at of t.slots) expect(at - now).toBeGreaterThanOrEqual(120)
      g.dispatch({ type: 'chooseSlot', threadId: t.id, at: t.slots[0]! }); expect(s.meetups[0]!.place).toBe('gas')
    }
  })
  it('sends the first buyer and anyone buying something bulky to the shed, everyone else to the gas station', () => {
    const s = bare(1); const lamp = give(s, 'lamp', shed); const chair = give(s, 'recliner', shed)
    expect(placeFor(s, lamp)).toBe('gas'); expect(placeFor(s, chair)).toBe('shed')
    s.flags.firstSale = false; expect(placeFor(s, lamp)).toBe('shed')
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
