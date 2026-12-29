import { describe, expect, it } from 'vitest'
import { itemType } from '../../src/content/itemTypes'
import { marketAds, parsePrice, perceivedValue, rating } from '../../src/rules/listings'
import type { Tone } from '../../src/rules/types'
import { bare, Game, give, mean, post, shed } from './helpers'

it.each([['40', 4000], ['$40', 4000], [' 39.99 ', 3999], ['1,200.50', 120050], ['12.5', 1250], ['12.345', null], ['', null],
  ['0', null], ['0.00', null], ['-5', null], ['1e9', null], ['1000000', null], ['free', null], ['4 0', null], ['.', null]])(
  'parses %j as %s', (text, cents) => { expect(parsePrice(text)).toBe(cents) })

describe('posting', () => {
  it('refuses a second live ad for the same item', () => {
    const s = bare(); const i = give(s, 'lamp', shed); const g = new Game(s)
    expect(g.dispatch(post(i.id, 2000))).toEqual({ ok: true })
    expect(g.dispatch(post(i.id, 1000))).toEqual({ ok: false, reason: 'That is already listed.' })
    expect(s.listings).toHaveLength(1)
  })
  it('allows listing again after the ad is taken down', () => {
    const s = bare(); const i = give(s, 'lamp', shed); const g = new Game(s)
    g.dispatch(post(i.id, 2000)); g.dispatch({ type: 'removeListing', listingId: s.listings[0]!.id })
    expect(g.dispatch(post(i.id, 1000)).ok).toBe(true)
  })
  it('refuses to list something still on the curb', () => {
    const s = bare(); const i = give(s, 'lamp', { at: 'curb', spot: 0 })
    expect(new Game(s).dispatch(post(i.id, 2000))).toEqual({ ok: false, reason: 'Pick it up first.' })
  })
  it.each([0, -100, NaN, 1.5, 100_000_000])('refuses the price %s', price => {
    const s = bare(); const i = give(s, 'lamp', shed)
    expect(new Game(s).dispatch(post(i.id, price)).ok).toBe(false)
    expect(s.listings).toHaveLength(0)
  })
  it('gives an empty title the name of the thing', () => {
    const s = bare(); const i = give(s, 'lamp', shed)
    new Game(s).dispatch(post(i.id, 2000, { title: '   ' }))
    expect(s.listings[0]!.title).toBe('Goose lamp')
  })
})

describe('what buyers think it is worth', () => {
  it('goes up a little with hype and, with a lie, to like-new value', () => {
    const s = bare(); const i = give(s, 'lamp', shed, 'worn')
    const v = (t: Tone) => perceivedValue(i, t)
    expect(v('honest')).toBe(2450)
    expect(v('hyped')).toBe(2695)
    expect(v('lying')).toBe(4375)
  })
})

describe('replies', () => {
  const count = (seed: number, factor: number, photoScore = 1, minutes = 240) => {
    const s = bare(seed); const i = give(s, 'lamp', shed); const g = new Game(s)
    g.dispatch(post(i.id, Math.round(3500 * factor), { photoScore }))
    g.advance(minutes)
    return s.threads.filter(t => t.state !== 'dead').length
  }
  it('gets a first reply exactly 60 game minutes after the first ever ad, at any price', () => {
    for (let seed = 0; seed < 50; seed++) {
      const s = bare(seed, true); const i = give(s, 'chair3', shed); const g = new Game(s)
      g.dispatch(post(i.id, seed % 2 ? 100 : 5_000_000, { photoScore: 0 }))
      g.advance(59); expect(s.threads).toHaveLength(0)
      g.advance(1); expect(s.threads).toHaveLength(1)
      expect(s.threads[0]!.unread).toBe(true)
    }
  })
  it('gets at least twice as many when cheap than dear', () => {
    expect(mean(600, n => count(n, 0.6))).toBeGreaterThan(2 * mean(600, n => count(n, 1.4)))
  })
  it('gets no real offers at three times the value', () => {
    for (let n = 0; n < 200; n++) expect(count(n, 3, 1, 900)).toBe(0)
  })
  it('gets mocked at most once for a silly price, with nothing to answer', () => {
    const counts = Array.from({ length: 100 }, (_, n) => {
      const s = bare(n); const i = give(s, 'lamp', shed); const g = new Game(s)
      g.dispatch(post(i.id, 20_000)); g.advance(900)
      expect(s.threads.every(t => t.state === 'dead')).toBe(true)
      return s.threads.length
    })
    expect(Math.max(...counts)).toBe(1)
    expect(counts.filter(Boolean).length).toBeGreaterThan(50)
  })
  it('gets more with a good photo than a bad one', () => {
    expect(mean(600, n => count(n, 1, 1))).toBeGreaterThan(1.5 * mean(600, n => count(n, 1, 0)))
  })
  it('never holds more than five open conversations about one ad', () => {
    expect(Math.max(...Array.from({ length: 100 }, (_, n) => count(n, 0.1, 1, 900)))).toBeLessThanOrEqual(5)
  })
  it('opens no new ones once the ad is removed', () => {
    const s = bare(4); const i = give(s, 'lamp', shed); const g = new Game(s)
    g.dispatch(post(i.id, 1000)); g.dispatch({ type: 'removeListing', listingId: s.listings[0]!.id })
    g.advance(900)
    expect(s.threads).toHaveLength(0)
  })
  it('fills in every slot in the opening line', () => {
    for (let n = 0; n < 60; n++) {
      const s = bare(n); const i = give(s, 'lamp', shed); const g = new Game(s)
      g.dispatch(post(i.id, 1500)); g.advance(900)
      for (const t of s.threads) expect(t.messages.map(m => m.text).join(' ')).not.toMatch(/[{}]|undefined|NaN/)
    }
  })
})

describe('other people’s ads', () => {
  it('shows three per type, near but not exactly the value, and the same all day', () => {
    const s = bare(3); const g = new Game(s)
    const ads = marketAds(s)
    for (const id of new Set(ads.map(a => a.typeId))) {
      const mine = ads.filter(a => a.typeId === id)
      const value = itemType(id).value
      expect(mine).toHaveLength(3)
      for (const a of mine) {
        expect(a.price).toBeGreaterThanOrEqual(0.7 * value - 100)
        expect(a.price).toBeLessThanOrEqual(1.4 * value + 100)
      }
      expect(new Set(mine.map(a => a.price)).size).toBeGreaterThan(1)
    }
    g.advance(300)
    expect(marketAds(s)).toEqual(ads)
  })
})

it('averages the last twenty reviews and has no rating before the first', () => {
  const s = bare()
  expect(rating(s)).toBeNull()
  for (let i = 0; i < 30; i++) s.reviews.push({ stars: i < 10 ? 1 : 5, text: '', at: 0 })
  expect(rating(s)).toBe(5)
})
