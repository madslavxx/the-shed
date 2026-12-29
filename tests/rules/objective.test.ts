import { expect, it } from 'vitest'
import { NOTES } from '../../src/content/notes'
import { Game, newGame } from '../../src/rules/game'
import { dueNote, objective } from '../../src/rules/objective'
import type { Thread } from '../../src/rules/types'
import { post, shed } from './helpers'

it('always names the next step to a first sale, then the apartment', () => {
  const s = newGame(1); const g = new Game(s)
  const chair = s.items.find(i => i.typeId === 'chair3')!
  expect(objective(s)).toBe('Get the free chair from the curb')
  chair.where = shed; expect(objective(s)).toBe('Take a photo of it (F)')
  g.dispatch({ type: 'flag', name: 'firstPhoto' }); expect(objective(s)).toBe('List it on jijiji')
  g.dispatch(post(chair.id, 2000)); expect(objective(s)).toBe('Your ad is up. Check the curb while you wait')
  const t: Thread = { id: 't', listingId: s.listings[0]!.id, offer: 1500, agreed: null, slots: [], state: 'open', unread: true, pending: null, trade: null, messages: [], buyer: { id: 'b', name: 'G', kind: 'ordinary', max: 2000, patience: 2, look: 1 } }
  s.threads.push(t); expect(objective(s)).toBe('Agree a price')
  t.state = 'scheduling'; expect(objective(s)).toBe('Agree a price')
  t.state = 'booked'; s.meetups.push({ id: 'm', threadId: 't', at: 900, price: 1500, finalOffer: null, state: 'booked', warned: false, line: '', place: 'shed', comes: true, extra: 0, heard: 0 })
  expect(objective(s)).toBe('Meet your buyer')
  s.meetups[0]!.state = 'missed'; t.state = 'dead'; expect(objective(s)).toBe('Your ad is up. Check the curb while you wait')
  s.items = s.items.filter(i => i.where.at !== 'curb'); expect(objective(s)).toBe('Your ad is up. Wait for a reply')
  s.flags.firstSale = true; expect(objective(s)).toBe('Save $3,000 for an apartment')
})
it('does not send you back to the curb for a chair that has gone', () => {
  const s = newGame(1); s.items = s.items.filter(i => i.typeId !== 'chair3')
  expect(objective(s)).toBe('Find something to sell at the curb')
})
it('has one text from home on each of the first three days, and lets you off rent on Friday', () => {
  const s = newGame(1); const seen: string[] = []
  for (; s.now < 4 * 1440; s.now++) { const n = dueNote(s); if (n) { s.flags[n.flag] = true; seen.push(`${Math.floor(s.now / 1440) + 1} ${n.text}`) } }
  expect(seen).toHaveLength(3); expect(seen.map(t => t[0])).toEqual(['1', '2', '3'])
  expect(seen[2]).toContain('Forget rent this week. Your mother feels bad.')
})
it('skips old texts instead of sending them all at once', () => {
  const s = newGame(1); s.now = 2 * 1440 + 1000
  expect(dueNote(s)!.text).toBe(NOTES.at(-1)!.text)
  s.flags[dueNote(s)!.flag] = true; expect(dueNote(s)).toBeNull()
})
