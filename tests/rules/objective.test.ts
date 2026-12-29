import { expect, it } from 'vitest'
import { notesFor } from '../../src/content/notes'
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
  expect(objective(s)).toBe('Meet G at your shed, 3:00 PM')
  s.meetups[0]!.place = 'gas'; expect(objective(s)).toBe('Meet G at the gas station, 3:00 PM')
  s.now = 910; expect(objective(s)).toBe('G is late. Wait at the gas station'); s.meetups[0]!.state = 'waiting'; expect(objective(s)).toBe('G is waiting at the gas station'); s.now = 480
  s.meetups[0]!.state = 'missed'; t.state = 'dead'; expect(objective(s)).toBe('Your ad is up. Check the curb while you wait')
  s.items = s.items.filter(i => i.where.at !== 'curb'); expect(objective(s)).toBe('Your ad is up. Wait for a reply')
  s.flags.firstSale = true; expect(objective(s)).toBe('Save $3,000 for an apartment')
})
it('does not send you back to the curb for a chair that has gone', () => {
  const s = newGame(1); s.items = s.items.filter(i => i.typeId !== 'chair3')
  expect(objective(s)).toBe('Find something to sell at the curb')
})
it('has a text from home every day until the first rent, one at a time', () => {
  const s = newGame(1); const seen: string[] = []
  for (; s.now < 3 * 1440; s.now++) { if (s.now === 2 * 1440 + 1080) s.rentsTaken = 1; const n = dueNote(s); if (n) { s.flags[n.flag] = true; seen.push(`${Math.floor(s.now / 1440) + 1}`) } }
  expect(new Set(seen)).toEqual(new Set(['1', '2', '3'])); expect(seen.length).toBeLessThanOrEqual(5)
})
it('skips old texts instead of sending them all at once', () => {
  const s = newGame(1); s.now = 1440 + 1000
  const n = dueNote(s)!; expect(n.text).toContain('Rent is tomorrow')
  s.flags[n.flag] = true; expect(dueNote(s)).toBeNull()
})
it('does not talk about rent for weeks before an old save had any', () => {
  const s = newGame(1); s.now = 20 * 1440; s.rentsTaken = 0
  expect(notesFor(s).filter(n => n.flag.startsWith('paid')).length).toBe(0)
})
it('warns you the day before rent, then says how it went', () => {
  const s = newGame(1); s.now = 1440 + 12 * 60
  expect(dueNote(s)!.text).toContain('$25')
  s.now = 2 * 1440 + 18 * 60 + 30; s.rentsTaken = 1
  expect(dueNote(s)!.text).toMatch(/received/i)
  s.owed = 1500; s.owedSince = 2 * 1440 + 1080; expect(dueNote(s)!.text).toMatch(/fridge/i)
})
it('nags harder every day you owe, and stops once you have paid', () => {
  const s = newGame(1); s.rentsTaken = 1; s.owed = 1500; s.owedSince = 2 * 1440 + 1080
  const said = new Set<string>()
  for (s.now = s.owedSince + 60; s.now < 8 * 1440; s.now++) { const n = dueNote(s); if (n) { s.flags[n.flag] = true; said.add(n.text) } }
  expect(said.size).toBeGreaterThanOrEqual(4)
  s.owed = 0; s.owedSince = null; s.now += 200; const after = dueNote(s); expect(after?.text ?? '').not.toMatch(/owe/i)
})
