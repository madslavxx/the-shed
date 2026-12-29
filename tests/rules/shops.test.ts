import { describe, expect, it } from 'vitest'
import { itemType } from '../../src/content/itemTypes'
import { HOME_CURBS } from '../../src/content/places'
import { newGame } from '../../src/rules/game'
import { trueValue } from '../../src/rules/items'
import { isOpen, pawnOffer, refreshThrift } from '../../src/rules/shops'
import type { Item } from '../../src/rules/types'
import { bare, ctxOf, Game, give, post, shed } from './helpers'

const NOON = 720
const open = (seed = 1) => { const s = bare(seed); s.now = NOON; s.cash = 50_000; refreshThrift(ctxOf(s)); return { s, g: new Game(s) } }
const worth = (t: { typeId: string; condition: Item['condition'] }) => trueValue({ ...t } as Item)

it('opens 9 AM to 8 PM', () => {
  expect([539, 540, 1199, 1200, 1440 + 539, 1440 + 600].map(isOpen)).toEqual([false, true, true, false, false, true])
})

describe('thrift store', () => {
  it('stocks 6 different things a day at 20 to 80% of true value in whole dollars, one bulky at most', () => {
    let bargains = 0
    for (let seed = 0; seed < 200; seed++) {
      const { s } = open(seed)
      expect(s.thrift).toHaveLength(6); expect(new Set(s.thrift.map(t => t.typeId)).size).toBe(6)
      expect(s.thrift.filter(t => itemType(t.typeId).size === 'bulky').length).toBeLessThanOrEqual(1)
      const shares = s.thrift.map(t => { expect(t.price % 100).toBe(0); expect(t.price).toBeGreaterThanOrEqual(worth(t) * 0.2 - 51); expect(t.price).toBeLessThanOrEqual(worth(t) * 0.8 + 51); return t.price / worth(t) })
      if (shares.some(x => x < 0.35)) bargains++
      expect(shares.every(x => x < 0.35)).toBe(false)
    }
    expect(bargains / 200).toBeGreaterThan(0.6)
  })
  it('is stocked from the first day and changes every morning', () => {
    const s = newGame(3); expect(s.thrift).toHaveLength(6)
    const before = JSON.stringify(s.thrift); s.now = 1300; new Game(s).dispatch({ type: 'sleep' }); expect(JSON.stringify(s.thrift)).not.toBe(before)
  })
  it('sells you a thing, remembers what you paid, and never sells it twice', () => {
    const { s, g } = open(); const t = s.thrift[0]!; const cash = s.cash
    expect(g.dispatch({ type: 'buyThrift', index: 0 }).ok).toBe(true)
    expect(s.cash).toBe(cash - t.price)
    expect(s.items[0]).toMatchObject({ typeId: t.typeId, condition: t.condition, paid: t.price })
    expect(['hands', 'pockets']).toContain(s.items[0]!.where.at)
    expect(g.dispatch({ type: 'buyThrift', index: 0 }).ok).toBe(false); expect(s.cash).toBe(cash - t.price)
  })
  it.each(['closed', 'poor', 'full', 'nothing there'])('refuses and changes nothing when %s', why => {
    const { s, g } = open(); const i = s.thrift.findIndex(t => itemType(t.typeId).size !== 'small')
    if (why === 'closed') s.now = 1250
    if (why === 'poor') s.cash = 10
    if (why === 'full') give(s, 'lamp', { at: 'hands' })
    const before = JSON.stringify(s)
    expect(g.dispatch({ type: 'buyThrift', index: why === 'nothing there' ? 44 : i }).ok).toBe(false)
    expect(JSON.stringify(s)).toBe(before)
  })
})

describe('pawn shop', () => {
  it('offers 25 to 45% of true value, the same all day however often you ask', () => {
    for (let seed = 0; seed < 100; seed++) {
      const { s } = open(seed); const i = give(s, 'golf', { at: 'hands' }); const rng = s.rng
      const offer = pawnOffer(s, i.id)!
      expect(offer).toBeGreaterThanOrEqual(18_000 * 0.25 - 51); expect(offer).toBeLessThanOrEqual(18_000 * 0.45 + 51)
      s.now += 100; expect(pawnOffer(s, i.id)).toBe(offer); expect(s.rng).toBe(rng)
    }
  })
  it('offers a fifth less for each of the same thing pawned in the last 7 days', () => {
    const { s } = open(); const i = give(s, 'golf', { at: 'hands' }); const full = pawnOffer(s, i.id)!
    s.pawned = [{ typeId: 'golf', at: s.now - 100 }, { typeId: 'golf', at: s.now - 200 }, { typeId: 'golf', at: s.now - 8 * 1440 }, { typeId: 'ham', at: s.now }]
    expect(Math.abs(pawnOffer(s, i.id)! - full * 0.64)).toBeLessThanOrEqual(100)
  })
  it('pays you, takes it, and takes down its ad', () => {
    const { s, g } = open(); const i = give(s, 'bear', { at: 'pockets' }); g.dispatch(post(i.id, 1000)); const offer = pawnOffer(s, i.id)!
    expect(g.dispatch({ type: 'pawn', itemId: i.id }).ok).toBe(true)
    expect(s.cash).toBe(50_000 + offer); expect(s.items).toHaveLength(0); expect(s.listings[0]!.status).toBe('removed'); expect(s.pawned).toHaveLength(1)
    g.advance(60)
  })
  it('will not take something promised to somebody, something at home, or anything when closed', () => {
    const { s, g } = open(); const i = give(s, 'bear', { at: 'pockets' }); g.dispatch(post(i.id, 1000)); s.listings[0]!.status = 'agreed'
    expect(g.dispatch({ type: 'pawn', itemId: i.id })).toMatchObject({ ok: false, reason: expect.stringContaining('promised') })
    const home = give(s, 'lamp', shed); expect(g.dispatch({ type: 'pawn', itemId: home.id }).ok).toBe(false)
    s.listings[0]!.status = 'removed'; s.now = 1250; expect(g.dispatch({ type: 'pawn', itemId: i.id }).ok).toBe(false)
    expect(s.items).toHaveLength(2)
  })
})
it('puts something on your own street every morning', () => {
  for (let seed = 0; seed < 60; seed++) {
    const s = bare(seed); s.now = 1300; new Game(s).dispatch({ type: 'sleep' })
    const spots = s.items.map(i => (i.where.at === 'curb' ? i.where.spot : 99))
    expect(spots.some(x => x < HOME_CURBS)).toBe(true); expect(Math.max(...spots)).toBeLessThan(10)
  }
})
