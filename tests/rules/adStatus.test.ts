import { expect, it } from 'vitest'
import { adNotes, adViews } from '../../src/rules/adStatus'
import { trueValue } from '../../src/rules/items'
import type { Thread } from '../../src/rules/types'
import { bare, Game, give, post, shed } from './helpers'

const FINE = 'Nobody has written yet. That is normal. Give it a minute or two.'
const PRICEY = 'People open it, see the price and leave.'
const listed = (ratio = 1, over: Parameters<typeof post>[2] = {}, now = 600) => {
  const s = bare(1); s.now = now
  const item = give(s, 'lamp', shed)
  const g = new Game(s)
  g.dispatch(post(item.id, Math.round(trueValue(item) * ratio), over))
  return { s, g, item, l: s.listings[0]! }
}
const thread = (listingId: string, state: Thread['state']): Thread =>
  ({ id: 't', listingId, offer: 0, agreed: null, slots: [], state, unread: true, pending: null, trade: null, messages: [], buyer: { id: 'b', name: 'G', kind: 'ordinary', max: 2000, patience: 2, look: 1 } })

it('counts views that start at once and never go down', () => {
  const { s, l } = listed()
  expect(adViews(s, l)).toBe(0)
  s.now += 3; expect(adViews(s, l)).toBeGreaterThan(0)
  let last = 0
  for (let i = 0; i < 3000; i++) { s.now++; const v = adViews(s, l); expect(v).toBeGreaterThanOrEqual(last); last = v }
  expect(last).toBeLessThan(400)
})
it('gets more views with a good photo than with none', () => {
  const a = listed(); const b = listed(1, { photo: null, photoScore: 0 })
  a.s.now += 300; b.s.now += 300
  expect(adViews(a.s, a.l)).toBeGreaterThan(adViews(b.s, b.l) * 1.5)
})
it('says waiting is normal when nothing is wrong with the ad', () => {
  const { s, l } = listed(); expect(adNotes(s, l)).toEqual([FINE])
})
it('blames the price only when the price is what keeps buyers away', () => {
  const ok = listed(1.4); expect(adNotes(ok.s, ok.l)).toEqual([FINE])
  for (const ratio of [1.6, 1.9, 5]) { const x = listed(ratio); expect(adNotes(x.s, x.l)).toEqual([PRICEY]) }
})
it('blames a missing or useless photo, along with the price if both are bad', () => {
  const none = listed(1, { photo: null, photoScore: 0 }); expect(adNotes(none.s, none.l)).toEqual(['No photo. People assume the worst.'])
  const blur = listed(1, { photoScore: 0.1 }); expect(adNotes(blur.s, blur.l)).toEqual(['Nobody can tell what is in the photo.'])
  const both = listed(3, { photo: null, photoScore: 0 }); expect(adNotes(both.s, both.l)).toEqual([PRICEY, 'No photo. People assume the worst.'])
})
it('says so when a lie about this item has already been caught', () => {
  const { s, l, item } = listed(1, { tone: 'lying' }); expect(adNotes(s, l)).toEqual([FINE])
  item.caught = 1; expect(adNotes(s, l)).toEqual(['Someone already caught this lie. Word gets around.'])
})
it('explains that nobody writes before 7 AM', () => {
  const { s, l } = listed(1, {}, 1440 + 60); expect(adNotes(s, l)).toEqual(['It is the middle of the night. Nobody writes before 7 AM.'])
})
it('goes quiet while someone is talking to you, and starts again when they leave', () => {
  const { s, l } = listed()
  s.threads.push(thread(l.id, 'open')); expect(adNotes(s, l)).toEqual([])
  s.threads[0]!.state = 'dead'; expect(adNotes(s, l)).toEqual(['Nobody new has written yet. That is normal. Give it a minute or two.'])
})
it('says nothing about ads that are over', () => {
  const { s, l } = listed(); l.status = 'agreed'; expect(adNotes(s, l)).toEqual([])
})
it('gives advice on days 1 and 2 only, then leaves you to work it out, but still counts views', () => {
  const lastMinute = 2 * 1440 - 1
  const { s, l } = listed(5, { photo: null, photoScore: 0 }, 1440 + 600)
  s.now = 1440 + 1300; expect(adNotes(s, l)).toHaveLength(2)
  s.now = lastMinute; expect(adNotes(s, l)).toHaveLength(2)
  s.now = lastMinute + 1; expect(adNotes(s, l)).toEqual([])
  s.now += 600; expect(adNotes(s, l)).toEqual([]); expect(adViews(s, l)).toBeGreaterThan(0)
  const fine = listed(1, {}, 2 * 1440 + 600); expect(adNotes(fine.s, fine.l)).toEqual([])
})
