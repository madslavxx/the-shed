import { expect, it } from 'vitest'
import { sellerAds } from '../../src/rules/buying'
import { finished, inInbox } from '../../src/rules/inbox'
import { decode, encode } from '../../src/rules/save'
import type { Purchase, Thread } from '../../src/rules/types'
import { bare, Game, give, post, shed } from './helpers'

const chat = (id: string, state: Thread['state'], unread = false): Thread => ({ id, listingId: '', offer: 1500, agreed: null, slots: [], state, unread, pending: null, trade: null, messages: [{ from: 'them', text: 'Hi', at: 1 }], buyer: { id: `b${id}`, name: `G${id}`, kind: 'ordinary', max: 2000, patience: 2, look: 1 } })
const buying = (id: string, state: Purchase['state'], adKey = id): Purchase => ({ id, adKey, typeId: 'lamp', claims: 'good', condition: 'good', title: 'L', seller: 'Devon', asking: 2000, lowest: 1500, offer: 1800, patience: 2, messages: [{ from: 'them', text: 'Hi', at: 1 }], driveway: 1, until: null, pending: null, unread: false, state })
const full = () => {
  const s = bare(); const g = new Game(s); g.dispatch(post(give(s, 'lamp', shed).id, 2000))
  s.threads = [chat('1', 'open', true), chat('2', 'scheduling'), chat('3', 'booked'), chat('4', 'dead', true), chat('5', 'dead')].map(t => ({ ...t, listingId: s.listings[0]!.id }))
  s.purchases = [buying('p1', 'open'), buying('p2', 'agreed'), buying('p3', 'collected', sellerAds(s)[0]!.key), buying('p4', 'walked'), buying('p5', 'dead')]
  return { s, g }
}
const shown = (s: ReturnType<typeof full>['s']) => [...s.threads, ...s.purchases].filter(inInbox).map(c => c.id)

it('clears every finished conversation and none that is still going', () => {
  const { s, g } = full(); expect(g.dispatch({ type: 'clearChats' }).ok).toBe(true); expect(shown(s)).toEqual(['1', '2', '3', 'p1', 'p2'])
  expect(s.threads[3]!.unread).toBe(false); expect(s.threads[0]!.unread).toBe(true); expect(g.dispatch({ type: 'clearChats' })).toMatchObject({ ok: false })
})
it('clears just one, and refuses one that is still going or does not exist', () => {
  const { s, g } = full(); expect(g.dispatch({ type: 'clearChats', id: 'p4' }).ok).toBe(true); expect(shown(s)).not.toContain('p4'); expect(shown(s)).toHaveLength(9)
  for (const id of ['1', '2', '3', 'p1', 'p2', 'p4', 'nope']) expect(g.dispatch({ type: 'clearChats', id }).ok, id).toBe(false)
  expect(shown(s)).toHaveLength(9)
})
it('changes nothing but the inbox: reply counts stay, and what you bought stays bought', () => {
  const { s, g } = full(); const ads = sellerAds(s).map(a => a.key); g.dispatch({ type: 'clearChats' }); expect(sellerAds(s).map(a => a.key)).toEqual(ads); expect(s.threads).toHaveLength(5); expect(s.purchases).toHaveLength(5)
})
it('brings one back if they write again', () => { const { s, g } = full(); g.dispatch({ type: 'clearChats' }); s.threads[4]!.unread = true; expect(shown(s)).toContain('5'); expect(finished(s.threads[4]!)).toBe(true) })
it('stays cleared after saving', () => { const { s, g } = full(); g.dispatch({ type: 'clearChats' }); const r = decode(encode(s)); expect(r.ok && shown(r.state)).toEqual(['1', '2', '3', 'p1', 'p2']) })
