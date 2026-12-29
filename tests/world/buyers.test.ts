import { Scene, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { createBuyers, lookFrom } from '../../src/world/buyers'
import { MEET } from '../../src/world/layout'
import { bare, Game, give, post, shed } from '../rules/helpers'

const start = (state: 'booked' | 'waiting' = 'booked') => {
  const s = bare(1, true); const item = give(s, 'lamp', shed); const game = new Game(s)
  game.dispatch(post(item.id, 2000)); s.listings[0]!.status = 'agreed'
  s.threads.push({ id: 't', listingId: s.listings[0]!.id, offer: 2000, agreed: 2000, slots: [], state: 'booked', unread: false, pending: null, trade: null, messages: [{ from: 'them', text: 'hi', at: 0 }], buyer: { id: 'b', name: 'Gary', kind: 'ordinary', max: 3000, patience: 2, look: 9 } })
  s.meetups.push({ id: 'm', threadId: 't', at: s.now + 1, price: 2000, finalOffer: null, state, warned: true, line: '', place: 'shed', comes: true, extra: 0, heard: 0 })
  const scene = new Scene(); const buyers = createBuyers(scene, game, { talk() {} })
  const me = new Vector3(0, 1.65, 0)
  const walk = (seconds: number) => { for (let t = 0; t < seconds; t += 0.05) buyers.update(0.05, me) }
  return { s, game, buyers, walk, scene }
}
it('dresses the same person the same way every time', () => {
  expect(lookFrom(123)).toEqual(lookFrom(123))
  expect(new Set(Array.from({ length: 40 }, (_, i) => JSON.stringify(lookFrom(i * 7919)))).size).toBeGreaterThan(25)
})
it('walks in when they arrive, can be talked to, and leaves with the item', () => {
  const { game, buyers, walk, scene } = start()
  expect(buyers.targets()).toHaveLength(0)
  game.advance(1)
  expect(buyers.targets()).toHaveLength(1)
  walk(15)
  const at = buyers.targets()[0]!.object.position
  expect(Math.hypot(at.x - MEET.x, at.z - MEET.z)).toBeLessThan(0.3)
  game.dispatch({ type: 'talk', meetupId: 'm' }); game.dispatch({ type: 'answer', meetupId: 'm', choice: 'accept' })
  expect(buyers.targets()).toHaveLength(0); expect(scene.children).toHaveLength(1)
  walk(25); expect(scene.children).toHaveLength(0)
})
it('is already standing there after a reload', () => {
  const { buyers } = start('waiting')
  const at = buyers.targets()[0]!.object.position
  expect(Math.hypot(at.x - MEET.x, at.z - MEET.z)).toBeLessThan(0.3)
})
it('goes home when you miss them, and nobody is left over in the morning', () => {
  const { s, game, buyers, walk, scene } = start(); game.advance(200)
  expect(s.meetups[0]!.state).toBe('missed'); expect(buyers.targets()).toHaveLength(0)
  walk(25); expect(scene.children).toHaveLength(0)
})
