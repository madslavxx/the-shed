import { describe, expect, it } from 'vitest'
import { PEOPLE } from '../../src/content/buyers'
import { itemType, nameOf } from '../../src/content/itemTypes'
import { MEET } from '../../src/content/meetupLines'
import { TOWN } from '../../src/content/townLines'
import { trueValue } from '../../src/rules/items'
import { gossip, greeting, pickPerson, remember } from '../../src/rules/people'
import type { BuyerKind, Deed, Item, Where } from '../../src/rules/types'
import { bare, ctxOf, Game, give, post, shed } from './helpers'

const KINDS: Record<BuyerKind, number> = { ordinary: 9, lowballer: 6, noShow: 4, trader: 3, oversharer: 4 }
const deed = (kind: Deed['kind'], name = 'Gary', at = 100): Deed => ({ kind, name, typeId: 'lamp', at })

describe('who turns up', () => {
  it('has the same 26 people, each with their own face and habits', () => {
    expect(PEOPLE).toHaveLength(26); expect(new Set(PEOPLE.map(p => p.name)).size).toBe(26); expect(new Set(PEOPLE.map(p => p.look)).size).toBe(26)
    for (const [k, n] of Object.entries(KINDS)) expect(PEOPLE.filter(p => p.kind === k).length, k).toBe(n)
  })
  it('mixes kinds in those shares, within 3 points over 5,000 buyers', () => {
    const ctx = ctxOf(bare()); const seen: Record<string, number> = {}
    for (let i = 0; i < 5000; i++) { const p = pickPerson(ctx, false); seen[p.kind] = (seen[p.kind] ?? 0) + 1 }
    for (const [k, n] of Object.entries(KINDS)) expect(Math.abs(seen[k]! / 5000 - n / 26), k).toBeLessThan(0.03)
  })
  it('never has the same person writing to you twice at once', () => {
    const s = bare(); const ctx = ctxOf(s)
    s.threads.push({ id: 't', listingId: 'l', offer: 1, agreed: null, slots: [], state: 'open', unread: false, pending: null, trade: null, messages: [], buyer: { id: 'b', name: 'Gary', kind: 'ordinary', max: 1, patience: 1, look: 1 } })
    for (let i = 0; i < 400; i++) expect(pickPerson(ctx, false).name).not.toBe('Gary')
  })
})

/** Finds a game where someone of this kind has just written about a lamp at $20. */
const written = (kind: BuyerKind, n = 0, where: Where = shed, typeId = 'lamp', price = 2000) => {
  for (let seed = 1; seed < 3000; seed++) {
    const s = bare(seed); s.now = 540; const item = give(s, typeId, where); const g = new Game(s); g.dispatch(post(item.id, price))
    for (let i = 0; i < 40 && !s.threads.length; i++) g.advance(10)
    if (s.threads[0]?.buyer.kind === kind && s.threads[0].state === 'open' && n-- === 0) return { s, g, item, t: s.threads[0] }
  }
  throw new Error('nobody wrote')
}
const book = (x: ReturnType<typeof written>) => {
  x.g.dispatch({ type: 'reply', threadId: x.t.id, move: 'accept' })
  expect(x.g.dispatch({ type: 'chooseSlot', threadId: x.t.id, at: x.t.slots[0]! }).ok).toBe(true)
  return x.s.meetups[0]!
}
const arrive = (x: ReturnType<typeof written>) => { const m = book(x); x.item.where = { at: 'hands' }; x.g.advance(m.at - x.s.now); return m }

describe('no-shows', () => {
  it('agree at once to your price', () => {
    for (let i = 0; i < 10; i++) { const { t } = written('noShow', i); expect(t.offer).toBe(Math.min(2000, t.buyer.max)) }
  })
  it('60% never come, send an excuse an hour in, free the ad, and cost you no stars', () => {
    let gone = 0
    for (let i = 0; i < 60; i++) {
      const x = written('noShow', i); const m = book(x); const before = x.s.reviews.length
      const seen: string[] = []; x.g.on(e => seen.push(e.type))
      x.g.advance(m.at - x.s.now + 59)
      if (m.state === 'waiting') continue
      gone++; expect(m.state).toBe('booked')
      x.g.advance(1); expect(m.state).toBe('noShow'); expect(seen).toContain('buyerNotComing'); expect(seen).not.toContain('buyerArrived')
      expect(x.t).toMatchObject({ state: 'dead', unread: true }); expect(x.t.messages.at(-1)!.from).toBe('them')
      expect(x.s.listings[0]!.status).toBe('live'); expect(x.s.reviews).toHaveLength(before)
    }
    expect(gone / 60).toBeGreaterThan(0.4); expect(gone / 60).toBeLessThan(0.8)
  })
  it('have enough excuses', () => { expect(new Set(TOWN.excuses).size).toBe(12) })
})

describe('traders', () => {
  it('offer a thing worth 20 to 250% of yours, sometimes a ham', () => {
    let hams = 0
    for (let i = 0; i < 40; i++) {
      const { t, item } = written('trader', i)
      expect(t.trade).not.toBeNull(); const share = trueValue(t.trade as Pick<Item, 'typeId' | 'condition'>) / trueValue(item)
      expect(share).toBeGreaterThanOrEqual(0.2); expect(share).toBeLessThanOrEqual(2.5); expect(t.trade!.typeId).not.toBe('lamp')
      expect(t.messages[0]!.text.toLowerCase()).toContain(nameOf(t.trade!.typeId).toLowerCase()); expect(t.messages[0]!.text).not.toContain('$')
      if (t.trade!.typeId === 'ham') hams++
    }
    expect(hams).toBeLessThan(40)
    const cheap = Array.from({ length: 30 }, (_, i) => written('trader', i, shed, 'bear', 1500).t.trade!.typeId)
    expect(cheap.filter(x => x === 'ham').length).toBeGreaterThan(2)
  })
  it('swap things, always find room for theirs, and leave you a review', () => {
    for (let i = 0; i < 25; i++) {
      const x = written('trader', i); const { s, g, item, t } = x; const m = arrive(x); const cash = s.cash
      expect(m.price).toBe(0)
      // Full hands, full bike: worst case.
      item.where = { at: 'pockets' }; give(s, 'dress', { at: 'hands' }); give(s, 'dress', { at: 'bike' }); s.bike = { x: 114, z: 9, yaw: 0 }
      for (let p = 0; p < 6; p++) give(s, 'bear', { at: 'pockets' })
      const seen: unknown[] = []; g.on(e => { if (e.type === 'sold') seen.push(e) })
      expect(g.dispatch({ type: 'talk', meetupId: m.id }).ok).toBe(true); expect(m.finalOffer).toBeNull()
      expect(g.dispatch({ type: 'answer', meetupId: m.id, choice: 'accept' }).ok).toBe(true)
      expect(s.items.some(o => o.id === item.id)).toBe(false); expect(s.cash).toBe(cash)
      const got = s.items.at(-1)!; expect(got).toMatchObject({ ...t.trade!, paid: item.paid }); expect(got.where.at).toBe('placed')
      expect(seen).toEqual([{ type: 'sold', meetupId: m.id, itemId: item.id, price: 0, got: got.id }]); expect(s.reviews).toHaveLength(1)
    }
  })
  it('put theirs in your hands or pockets when there is room', () => {
    for (let i = 0; i < 12; i++) {
      const x = written('trader', i); const m = arrive(x)
      x.g.dispatch({ type: 'talk', meetupId: m.id }); x.g.dispatch({ type: 'answer', meetupId: m.id, choice: 'accept' })
      expect(x.s.items.at(-1)!.where.at).toBe(itemType(x.t.trade!.typeId).size === 'small' ? 'pockets' : 'hands')
    }
  })
  it('pay cash instead, at their maximum, if you counter with a price', () => {
    for (let i = 0; i < 10; i++) {
      const { g, t } = written('trader', i)
      g.dispatch({ type: 'reply', threadId: t.id, move: 'counter', price: 900_000 }); g.advance(30)
      expect(t.trade).toBeNull(); expect(t.offer).toBe(t.buyer.max); expect(t.state).toBe('open'); expect(t.messages.at(-1)!.text).toContain('$')
      expect(g.dispatch({ type: 'reply', threadId: t.id, move: 'accept' }).ok).toBe(true); expect(t.agreed).toBe(t.buyer.max)
    }
    const { g, t } = written('trader'); g.dispatch({ type: 'reply', threadId: t.id, move: 'counter', price: 100 }); g.advance(30)
    expect(t).toMatchObject({ trade: null, agreed: 100, state: 'scheduling' })
  })
})

describe('oversharers', () => {
  const listen = (i: number, times: number) => {
    const x = written('oversharer', i); const m = arrive(x); const { g, s } = x
    g.dispatch({ type: 'talk', meetupId: m.id }); const lines = [m.line]; const price = m.price; const cash = s.cash
    for (let n = 0; n < times; n++) { expect(g.dispatch({ type: 'answer', meetupId: m.id, choice: 'listen' }).ok).toBe(true); lines.push(m.line) }
    const extra = g.dispatch({ type: 'answer', meetupId: m.id, choice: 'listen' }); if (times === 3) expect(extra.ok).toBe(false)
    expect(m.finalOffer).toBeNull(); g.dispatch({ type: 'answer', meetupId: m.id, choice: 'accept' })
    expect(s.cash).toBe(cash + price); return { s, lines }
  }
  it('give five stars for three listens, three for cutting them off, and the same money either way', () => {
    for (let i = 0; i < 12; i++) {
      const { s, lines } = listen(i, 3); expect(s.reviews.at(-1)!.stars).toBe(5); expect(new Set(lines).size).toBe(4); expect(s.deeds.at(-1)!.kind).toBe('listened')
      expect(listen(i, 0).s.reviews.at(-1)!.stars).toBe(3); expect(listen(i, 1).s.reviews.at(-1)!.stars).toBe(3)
    }
    expect(TOWN.stories).toHaveLength(6); for (const story of TOWN.stories) expect(story).toHaveLength(3)
  })
  it('nobody else has a story', () => {
    const x = written('ordinary'); const m = arrive(x); x.g.dispatch({ type: 'talk', meetupId: m.id })
    expect(x.g.dispatch({ type: 'answer', meetupId: m.id, choice: 'listen' }).ok).toBe(false); expect(m.state).toBe('talking')
  })
})

describe('memory', () => {
  it('keeps the last 30 things you did', () => {
    const s = bare(); const ctx = ctxOf(s); for (let i = 0; i < 40; i++) remember(ctx, { kind: 'sold', name: `n${i}`, typeId: 'lamp' })
    expect(s.deeds).toHaveLength(30); expect(s.deeds.at(-1)!.name).toBe('n39')
  })
  it('greets you by what you last did to them', () => {
    const s = bare(); expect(greeting(s, 'Gary')).toBeNull()
    for (const kind of ['sold', 'lied', 'missed', 'listened', 'refunded'] as const) {
      expect(new Set(TOWN.greetings[kind]).size).toBe(4); expect(new Set(TOWN.gossip[kind]).size).toBe(5)
      s.deeds = [deed('sold', 'Gary', 50), deed(kind, 'Gary', 90), deed('sold', 'Bev', 95)]
      const said = greeting(s, 'Gary')!; expect(TOWN.greetings[kind].some(l => l.replace('{item}', 'goose lamp') === said), said).toBe(true)
      expect(greeting(s, 'Deb')).toBeNull()
    }
  })
  it('gossips about something that really happened, or says nothing', () => {
    const s = bare(); expect(gossip(s, 'thrift')).toBeNull()
    s.deeds = [deed('lied', 'Brenda')]
    for (const who of ['thrift', 'pawn', 'post', 'mom', 'passer'] as const) { const said = gossip(s, who)!; expect(said).toContain('Brenda'); expect(said).not.toMatch(/[{}]/); expect(gossip(s, who)).toBe(said) }
    expect(new Set((['thrift', 'pawn', 'post', 'mom', 'passer'] as const).map(w => gossip(s, w))).size).toBeGreaterThan(2)
  })
  it('someone you have dealt with brings it up when they write again', () => {
    let met = 0
    for (let seed = 1; seed < 40; seed++) {
      const s = bare(seed); s.now = 540; const item = give(s, 'lamp', shed); s.deeds = PEOPLE.map(p => deed('sold', p.name)); const g = new Game(s); g.dispatch(post(item.id, 2000))
      g.advance(300); for (const t of s.threads) { met++; expect(TOWN.greetings.sold.some(l => t.messages[0]!.text.startsWith(l.replace('{item}', 'goose lamp')))).toBe(true) }
    }
    expect(met).toBeGreaterThan(20)
  })
})

it('nobody at the gas station talks as if they were at your shed', () => {
  const { happy, walks, missed } = MEET.at.gas
  const elsewhere = [...happy, ...walks, ...missed, ...MEET.at.gas.missedReviews]
  for (const line of elsewhere) expect(line).not.toMatch(/your shed|better sheds|own shed|your (mom|dad)/i)
  const said = new Set<string>()
  for (let i = 0; i < 80; i++) {
    const s = bare(i); const item = give(s, 'vase', { at: 'pockets' }); const g = new Game(s)
    g.dispatch(post(item.id, 500)); s.listings[0]!.status = 'agreed'
    s.threads.push({ id: 't', listingId: s.listings[0]!.id, offer: 500, agreed: 500, slots: [], state: 'booked', unread: false, pending: null, trade: null, messages: [], buyer: { id: 'b', name: 'Gary', kind: 'ordinary', max: 900, patience: 2, look: 1 } })
    s.meetups.push({ id: 'm', threadId: 't', at: s.now, price: 500, finalOffer: null, state: 'waiting', place: 'gas', warned: true, line: '', comes: true, extra: 0, heard: 0 })
    g.advance(200); said.add(s.threads.find(t => t.id === 't')!.messages.at(-1)!.text); said.add(s.reviews.at(-1)!.text)
  }
  expect(said.size).toBeGreaterThan(4)
  for (const line of said) expect(line).not.toMatch(/your shed|own shed|your (mom|dad)/i)
})
