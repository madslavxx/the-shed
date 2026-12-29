import { describe, expect, it } from 'vitest'
import { itemType } from '../../src/content/itemTypes'
import { T } from '../../src/content/tuning'
import { sellerAds, typesToday } from '../../src/rules/buying'
import type { Condition, GameState } from '../../src/rules/types'
import { bare, Game, give } from './helpers'

const STEPS: Condition[] = ['junk', 'worn', 'good', 'likeNew']
const start = (seed = 1) => { const s = bare(seed); s.now = 600; s.cash = 100_000; const g = new Game(s); const said: string[] = []; g.on(e => { if (e.type === 'sellerAnswered') said.push(e.purchaseId) }); return { s, g, said } }
const ask = (x: ReturnType<typeof start>, offer?: number, n = 0) => { const ad = sellerAds(x.s)[n]!; const r = x.g.dispatch({ type: 'askSeller', key: ad.key, offer: offer ?? ad.price }); return { ad, r, p: x.s.purchases.at(-1)! } }
const last = (s: GameState) => s.purchases.at(-1)!

describe('other people\'s ads', () => {
  it('has three for every kind of thing, the same all day, at 70 to 140% of value for the condition claimed', () => {
    const { s } = start(); const ads = sellerAds(s)
    expect(ads).toHaveLength(150); expect(new Set(ads.map(a => a.key)).size).toBe(150); expect(ads.some(a => a.typeId === 'ham')).toBe(false)
    for (const a of ads) { const share = a.price / (itemType(a.typeId).value * T.CONDITION_FACTOR[a.claims]); expect(share).toBeGreaterThan(0.65); expect(share).toBeLessThan(1.45); expect(a).not.toHaveProperty('condition') }
    s.now += 500; expect(sellerAds(s)).toEqual(ads); s.now += 1440; expect(sellerAds(s)).not.toEqual(ads)
    expect(typesToday(s).size).toBe(12)
  })
  it('lies about condition in about one ad in seven, by one step or two', () => {
    let lies = 0; let all = 0
    for (let seed = 0; seed < 60; seed++) for (let n = 0; n < 9; n += 4) {
      const x = start(seed); const { p } = ask(x, undefined, n); const gap = STEPS.indexOf(p.claims) - STEPS.indexOf(p.condition)
      expect(gap).toBeGreaterThanOrEqual(0); expect(gap).toBeLessThanOrEqual(2); all++; if (gap) lies++
    }
    expect(Math.abs(lies / all - 0.15)).toBeLessThan(0.1)
  })
})
describe('agreeing a price', () => {
  it('agrees at once to the asking price', () => {
    const x = start(); const { ad, r, p } = ask(x); expect(r.ok).toBe(true)
    expect(p).toMatchObject({ state: 'agreed', offer: ad.price, until: x.s.now + 1440, pending: null }); expect(sellerAds(x.s).some(a => a.key === ad.key)).toBe(false)
    expect(x.g.dispatch({ type: 'askSeller', key: ad.key, offer: ad.price }).ok).toBe(false); expect(x.s.cash).toBe(100_000)
    ask(x, 9_999_900, 3); expect(last(x.s).offer).toBe(last(x.s).asking)
  })
  it('answers an offer within 10 to 30 game minutes', () => {
    for (let seed = 0; seed < 20; seed++) { const x = start(seed); ask(x, 100); x.g.advance(9); expect(x.said).toHaveLength(0); x.g.advance(21); expect(x.said).toEqual([last(x.s).id]); expect(last(x.s)).toMatchObject({ unread: true, pending: null }) }
  })
  it('comes down to a hidden lowest of 70 to 95% of asking, then loses patience', () => {
    for (let seed = 0; seed < 40; seed++) {
      const x = start(seed); const { ad, p } = ask(x, 100)
      expect(p.lowest).toBeGreaterThanOrEqual(ad.price * 0.7 - 100); expect(p.lowest).toBeLessThanOrEqual(ad.price * 0.95 + 100)
      let was = p.asking; x.g.advance(30); let tries = 0
      while (p.state === 'open' && tries++ < 9) { expect(p.asking).toBeLessThanOrEqual(was); expect(p.asking).toBeGreaterThanOrEqual(p.lowest); was = p.asking; expect(x.g.dispatch({ type: 'answerSeller', purchaseId: p.id, move: 'raise', offer: 100 }).ok).toBe(true); x.g.advance(30) }
      expect(p.state).toBe('dead'); expect(tries).toBeGreaterThanOrEqual(2); expect(tries).toBeLessThanOrEqual(4)
      const y = start(seed); const q = ask(y, 100).p; y.g.advance(30); y.g.dispatch({ type: 'answerSeller', purchaseId: q.id, move: 'raise', offer: q.lowest }); y.g.advance(30); expect(q).toMatchObject({ state: 'agreed', offer: q.lowest })
      const z = start(seed); const w = ask(z, 100).p; z.g.advance(30); const theirs = w.asking; z.g.dispatch({ type: 'answerSeller', purchaseId: w.id, move: 'agree' }); expect(w).toMatchObject({ state: 'agreed', offer: theirs })
    }
  })
  it('refuses silly offers, answering twice at once, and strangers', () => {
    const x = start(); for (const offer of [0, -5, 1.5, NaN]) expect(ask(x, offer).r.ok).toBe(false); expect(x.s.purchases).toHaveLength(0)
    const { p } = ask(x, 100); expect(x.g.dispatch({ type: 'answerSeller', purchaseId: p.id, move: 'agree' })).toMatchObject({ ok: false, reason: 'They are still typing.' })
    x.g.dispatch({ type: 'answerSeller', purchaseId: p.id, move: 'drop' }); expect(p.state).toBe('dead'); expect(x.g.dispatch({ type: 'answerSeller', purchaseId: 'zz', move: 'agree' }).ok).toBe(false)
  })
  it('allows 3 deals at once, each on its own driveway', () => {
    const x = start(); for (let i = 0; i < 3; i++) expect(ask(x).r.ok).toBe(true)
    expect(new Set(x.s.purchases.map(p => p.driveway)).size).toBe(3); expect(ask(x).r.ok).toBe(false)
    x.g.dispatch({ type: 'walkAway', purchaseId: x.s.purchases[1]!.id }); expect(ask(x).r.ok).toBe(true)
  })
  it('lets a conversation you leave for a day die', () => { const x = start(); const { p } = ask(x, 100); x.g.advance(1500); expect(p.state).toBe('dead') })
})
describe('collecting', () => {
  it('takes the money and hands it over in its real condition, once', () => {
    const x = start(); const { p } = ask(x); p.condition = 'junk'
    expect(x.g.dispatch({ type: 'collect', purchaseId: p.id }).ok).toBe(true)
    expect(x.s.cash).toBe(100_000 - p.offer); expect(x.s.items.at(-1)).toMatchObject({ typeId: p.typeId, condition: 'junk', paid: p.offer }); expect(p.state).toBe('collected')
    expect(x.g.dispatch({ type: 'collect', purchaseId: p.id }).ok).toBe(false); expect(x.s.items).toHaveLength(1)
  })
  it('refuses if you are short or your hands are full, and changes nothing', () => {
    const x = start(); const n = sellerAds(x.s).findIndex(a => itemType(a.typeId).size === 'medium'); const { p } = ask(x, undefined, n)
    x.s.cash = p.offer - 1; expect(x.g.dispatch({ type: 'collect', purchaseId: p.id })).toMatchObject({ ok: false, reason: expect.stringContaining('$') })
    x.s.cash = p.offer; give(x.s, 'lamp', { at: 'hands' }); expect(x.g.dispatch({ type: 'collect', purchaseId: p.id })).toMatchObject({ ok: false, reason: 'Your hands are full.' })
    expect(x.s).toMatchObject({ cash: p.offer }); expect(p.state).toBe('agreed')
  })
  it('gives you until the same time tomorrow, then sells it to someone else', () => {
    const x = start(); const { p } = ask(x); x.s.now = p.until! - 2; x.g.advance(1); expect(p.state).toBe('agreed'); x.g.advance(1); expect(p).toMatchObject({ state: 'dead', unread: true })
    expect(x.g.dispatch({ type: 'collect', purchaseId: p.id }).ok).toBe(false)
  })
  it('lets you walk away for free', () => { const x = start(); const { p } = ask(x); expect(x.g.dispatch({ type: 'walkAway', purchaseId: p.id }).ok).toBe(true); expect(p.state).toBe('walked'); expect(x.s.cash).toBe(100_000); expect(x.s.reviews).toHaveLength(0) })
})
