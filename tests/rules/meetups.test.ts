import { describe, expect, it } from 'vitest'
import type { Condition, GameEvent, Tone, Where } from '../../src/rules/types'
import { bare, Game, give, post, shed } from './helpers'

interface Setup { seed?: number; fresh?: boolean; tone?: Tone; condition?: Condition; where?: Where; inMinutes?: number }

/** A booked sale of a lamp for $20, due `inMinutes` from now. */
const booked = ({ seed = 1, fresh = false, tone = 'honest', condition = 'good', where = shed, inMinutes = 200 }: Setup = {}) => {
  const s = bare(seed, fresh)
  const item = give(s, 'lamp', where, condition)
  const g = new Game(s)
  g.dispatch(post(item.id, 2000, { tone }))
  const listing = s.listings[0]!
  listing.status = 'agreed'
  s.threads.push({
    id: 't', listingId: listing.id, offer: 2000, agreed: 2000, slots: [], state: 'booked', unread: false, pending: null, trade: null,
    messages: [{ from: 'them', text: 'hi', at: s.now }],
    buyer: { id: 'b', name: 'Gary', kind: 'ordinary', max: 3000, patience: 2, look: 1 },
  })
  s.meetups.push({ id: 'm', threadId: 't', at: s.now + inMinutes, price: 2000, finalOffer: null, state: 'booked', warned: false, line: '', place: 'shed', comes: true, extra: 0, heard: 0 })
  const seen: GameEvent[] = []
  g.on(e => { if (e.type !== 'minutePassed') seen.push(e) })
  return { s, g, item, listing, m: s.meetups[0]!, seen, types: () => seen.map(e => e.type) }
}
const talk = { type: 'talk', meetupId: 'm' } as const
const answer = (choice: 'accept' | 'refuse' | 'explain') => ({ type: 'answer', meetupId: 'm', choice }) as const
const share = (n: number, test: (seed: number) => boolean | null) => {
  let yes = 0; let all = 0
  for (let seed = 0; seed < n; seed++) { const r = test(seed); if (r !== null) { all++; if (r) yes++ } }
  return yes / all
}

describe('waiting for the buyer', () => {
  it('warns 180 minutes ahead, once, then arrives on time', () => {
    const { g, types, m } = booked()
    g.advance(19); expect(types()).not.toContain('buyerArriving')
    g.advance(1); expect(types().filter(t => t === 'buyerArriving')).toHaveLength(1)
    g.advance(179); expect(m.state).toBe('booked')
    g.advance(1); expect(m.state).toBe('waiting')
    expect(types().filter(t => t === 'buyerArriving' || t === 'buyerArrived')).toEqual(['buyerArriving', 'buyerArrived'])
  })
  it('warns straight away when booked at short notice', () => {
    const { g, types } = booked({ inMinutes: 60 })
    g.advance(1); expect(types()).toContain('buyerArriving')
  })
  it('waits 180 minutes, then leaves a one-star review and the item can be sold again', () => {
    const { s, g, m, listing, types } = booked({ inMinutes: 10 })
    g.advance(10 + 179); expect(m.state).toBe('waiting')
    g.advance(1); expect(m.state).toBe('missed')
    expect(s.reviews.at(-1)!.stars).toBe(1)
    expect(listing.status).toBe('live')
    expect(types()).toContain('meetupMissed')
  })
})

describe('the sale', () => {
  it('pays the agreed price, removes the item, closes the ad and drops its photo', () => {
    const { s, g, listing, m, seen } = booked({ inMinutes: 1, fresh: true })
    s.items[0]!.paid = 700; g.advance(1); g.dispatch(talk)
    expect(g.dispatch(answer('accept'))).toEqual({ ok: true })
    expect(listing).toMatchObject({ got: 2000, cost: 700 })
    expect(s.cash).toBe(4317 + 2000)
    expect(s.items).toHaveLength(0)
    expect(listing).toMatchObject({ status: 'sold', photo: null })
    expect(m.state).toBe('sold')
    expect(s.stats).toEqual({ sold: 1, earned: 2000 })
    expect(seen).toContainEqual({ type: 'sold', meetupId: 'm', itemId: 'x0', price: 2000, got: null })
  })
  it('counts a sale once however many times accept is sent', () => {
    const { s, g } = booked({ inMinutes: 1, fresh: true })
    g.advance(1); g.dispatch(talk)
    g.dispatch(answer('accept'))
    expect(g.dispatch(answer('accept')).ok).toBe(false)
    expect(g.dispatch(talk).ok).toBe(false)
    expect(s.cash).toBe(6317)
  })
  it('makes the first ever buyer pay in full, without a price drop', () => {
    for (let seed = 0; seed < 60; seed++) {
      const { g, m } = booked({ seed, inMinutes: 1, fresh: true })
      g.advance(1); g.dispatch(talk)
      expect(m.finalOffer).toBeNull()
    }
  })
  it('leaves a four or five-star review for an honest sale', () => {
    for (let seed = 0; seed < 30; seed++) {
      const { s, g } = booked({ seed, inMinutes: 1 })
      g.advance(1); g.dispatch(talk); g.dispatch(answer('accept'))
      expect(s.reviews.at(-1)!.stars).toBeGreaterThanOrEqual(4)
    }
  })
})

describe('the last-minute price drop', () => {
  const drop = (seed: number) => { const x = booked({ seed, inMinutes: 1 }); x.g.advance(1); x.g.dispatch(talk); return x }
  it('happens half the time, for 5 to 20% off', () => {
    expect(share(500, n => drop(n).m.finalOffer !== null)).toBeCloseTo(0.5, 1)
    for (let n = 0; n < 100; n++) {
      const { finalOffer } = drop(n).m
      if (finalOffer !== null) { expect(finalOffer).toBeGreaterThanOrEqual(1600); expect(finalOffer).toBeLessThanOrEqual(1900) }
    }
  })
  it('pays the lower price if you accept it', () => {
    for (let n = 0; n < 20; n++) {
      const { s, g, m } = drop(n); const offer = m.finalOffer ?? 2000
      g.dispatch(answer('accept')); expect(s.cash).toBe(4317 + offer)
    }
  })
  it('keeps the agreed price 70% of the time if you refuse, and otherwise they leave', () => {
    const kept = share(1000, n => {
      const { s, g, m } = drop(n)
      if (m.finalOffer === null) return null
      g.dispatch(answer('refuse'))
      expect([4317, 6317]).toContain(s.cash)
      expect(m.state).toBe(s.cash === 6317 ? 'sold' : 'refused')
      return s.cash === 6317
    })
    expect(Math.abs(kept - 0.7)).toBeLessThan(0.06)
  })
  it('keeps the agreed price 85% of the time if you explain an honest ad', () => {
    const kept = share(1000, n => {
      const { s, g, m } = drop(n)
      if (m.finalOffer === null) return null
      g.dispatch(answer('explain')); return s.cash === 6317
    })
    expect(Math.abs(kept - 0.85)).toBeLessThan(0.06)
  })
  it('lets you call the sale off when there is no drop, keeping the item', () => {
    const { s, g, m, listing } = booked({ inMinutes: 1, fresh: true })
    g.advance(1); g.dispatch(talk); g.dispatch(answer('refuse'))
    expect(m.state).toBe('refused'); expect(s.items).toHaveLength(1); expect(s.cash).toBe(4317); expect(listing.status).toBe('live')
  })
})

describe('your rating at the door', () => {
  const drops = (stars: 1 | 3 | 5) => share(600, seed => {
    const { s, g, m } = booked({ seed, inMinutes: 1 }); s.reviews = Array.from({ length: 20 }, () => ({ stars, text: '', at: 0 })); g.advance(1); g.dispatch(talk)
    return m.finalOffer !== null
  })
  it('means fewer last-minute price drops when high and more when low, between 30% and 70%', () => {
    expect(Math.abs(drops(5) - 0.3)).toBeLessThan(0.06); expect(Math.abs(drops(3) - 0.5)).toBeLessThan(0.06); expect(Math.abs(drops(1) - 0.7)).toBeLessThan(0.06)
  })
})

describe('what they remember', () => {
  it('is a sale, a lie or being stood up', () => {
    const last = (x: ReturnType<typeof booked>) => x.s.deeds.at(-1)
    const a = booked({ inMinutes: 1, fresh: true }); a.g.advance(1); a.g.dispatch(talk); a.g.dispatch(answer('accept')); expect(last(a)).toMatchObject({ kind: 'sold', name: 'Gary', typeId: 'lamp' })
    const b = booked({ inMinutes: 1 }); b.g.advance(200); expect(last(b)!.kind).toBe('missed')
    for (let seed = 0; ; seed++) { const c = booked({ seed, inMinutes: 1, tone: 'lying', condition: 'junk' }); c.g.advance(1); c.g.dispatch(talk); if (c.m.state === 'refused') { expect(last(c)!.kind).toBe('lied'); break } }
  })
})

describe('lies', () => {
  const caught = (condition: Condition) => (seed: number) => {
    const { g, m } = booked({ seed, inMinutes: 1, tone: 'lying', condition }); g.advance(1); g.dispatch(talk)
    return m.state === 'refused'
  }
  it('are caught half the time when small and 90% when big', () => {
    expect(Math.abs(share(500, caught('good')) - 0.5)).toBeLessThan(0.06)
    expect(Math.abs(share(500, caught('worn')) - 0.9)).toBeLessThan(0.06)
    expect(Math.abs(share(500, caught('junk')) - 0.9)).toBeLessThan(0.06)
    expect(share(100, caught('likeNew'))).toBe(0)
  })
  it('cost you the sale and a one-star review when caught, but not the item', () => {
    for (let seed = 0; ; seed++) {
      const { s, g, m, item, listing, seen } = booked({ seed, inMinutes: 1, tone: 'lying', condition: 'junk' })
      g.advance(1); g.dispatch(talk)
      if (m.state !== 'refused') continue
      expect(s).toMatchObject({ cash: 4317, items: [{ id: item.id, caught: 1 }] })
      expect(s.reviews.at(-1)!.stars).toBe(1)
      expect(listing.status).toBe('live')
      expect(seen).toContainEqual({ type: 'meetupFailed', meetupId: 'm', why: 'lie' })
      break
    }
  })
  it('bring fewer replies each time the same lie is caught', () => {
    const replies = (times: number) => {
      let n = 0
      for (let seed = 0; seed < 400; seed++) {
        const s = bare(seed); const i = give(s, 'lamp', shed, 'junk'); i.caught = times
        const g = new Game(s); g.dispatch(post(i.id, 3000, { tone: 'lying' })); g.advance(240); n += s.threads.length
      }
      return n
    }
    expect(replies(1)).toBeLessThan(0.7 * replies(0))
  })
})

describe('getting it right', () => {
  it('says to go and get it when it is at home or on a bike left elsewhere, and they keep waiting', () => {
    for (const where of [shed, { at: 'bike' }] as Where[]) {
      const { g, m } = booked({ inMinutes: 1, where }); m.place = 'gas'; g.advance(1)
      expect(g.dispatch(talk)).toEqual({ ok: false, reason: 'Go and get it first.' }); expect(m.state).toBe('waiting')
    }
  })
  it('sells straight from hands, pockets or a bike parked beside you', () => {
    for (const where of [{ at: 'hands' }, { at: 'pockets' }, { at: 'bike' }] as Where[]) {
      const { s, g, m } = booked({ inMinutes: 1, where, fresh: true }); m.place = 'gas'; s.bike = { x: 116, z: 10, yaw: 0 }; g.advance(1)
      expect(g.dispatch(talk).ok).toBe(true); g.dispatch(answer('accept')); expect(m.state).toBe('sold'); expect(s.items).toHaveLength(0)
    }
  })
  it('refuses to talk without the item', () => {
    const { s, g, m } = booked({ inMinutes: 1 }); g.advance(1); s.items = []
    expect(g.dispatch(talk)).toEqual({ ok: false, reason: 'Go and get it first.' })
    expect(m.state).toBe('waiting')
  })
  it('refuses to talk before they arrive', () => {
    expect(booked().g.dispatch(talk).ok).toBe(false)
  })
  it('stops the clock while talking', () => {
    const { s, g } = booked({ inMinutes: 1, fresh: true }); g.advance(1); g.dispatch(talk)
    const { now } = s; g.advance(500); expect(s.now).toBe(now)
    g.dispatch(answer('accept')); g.advance(5); expect(s.now).toBe(now + 5)
  })
  it('asks before you sleep through a meetup', () => {
    const { s, g, m } = booked({ inMinutes: 760 }); g.advance(725)
    expect(g.dispatch({ type: 'sleep' })).toEqual({ ok: false, reason: 'Someone is coming to buy something. Sleep anyway?' })
    expect(g.dispatch({ type: 'sleep', force: true }).ok).toBe(true)
    expect(m.state).toBe('missed'); expect(s.now % 1440).toBe(480)
  })
  it('does not ask about a meetup later tomorrow', () => {
    const { g } = booked({ inMinutes: 1440 + 120 }); g.advance(725)
    expect(g.dispatch({ type: 'sleep' }).ok).toBe(true)
  })
})
