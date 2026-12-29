import { Scene, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { PLACES } from '../../src/content/places'
import { createBuyers, lookFrom } from '../../src/world/buyers'
import { MEET } from '../../src/world/layout'
import { bare, Game, give, post, shed } from '../rules/helpers'

const start = (state: 'booked' | 'waiting' = 'booked', place: 'shed' | 'gas' = 'shed') => {
  const s = bare(1, true); const item = give(s, 'lamp', shed); const game = new Game(s)
  game.dispatch(post(item.id, 2000)); s.listings[0]!.status = 'agreed'
  s.threads.push({ id: 't', listingId: s.listings[0]!.id, offer: 2000, agreed: 2000, slots: [], state: 'booked', unread: false, pending: null, trade: null, messages: [{ from: 'them', text: 'hi', at: 0 }], buyer: { id: 'b', name: 'Gary', kind: 'ordinary', max: 3000, patience: 2, look: 9 } })
  s.meetups.push({ id: 'm', threadId: 't', at: s.now + 1, price: 2000, finalOffer: null, state, warned: true, line: '', place, comes: true, extra: 0, heard: 0 })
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

const spread = (buyers: ReturnType<typeof start>['buyers']) => buyers.targets().map(t => t.object.position)
it('walks gas station buyers in from the street and shed buyers in through the gate', () => {
  for (const place of ['shed', 'gas'] as const) {
    const { game, buyers, walk } = start('booked', place)
    game.advance(1)
    const [at] = spread(buyers)
    expect(at!.z).toBeGreaterThan(12)
    expect(Math.abs(at!.x - PLACES[place].x)).toBeLessThan(25)
    walk(20)
    expect(Math.hypot(at!.x - PLACES[place].x, at!.z - PLACES[place].z)).toBeLessThan(3.5)
  }
})
it('fits four waiting buyers at the gas station without overlapping', () => {
  const { s, game, buyers } = start('waiting', 'gas')
  for (let i = 0; i < 3; i++) { s.threads.push({ ...structuredClone(s.threads[0]!), id: `t${i}` }); s.meetups.push({ ...s.meetups[0]!, id: `m${i}`, threadId: `t${i}` }) }
  game.load(s)
  const at = spread(buyers)
  expect(at).toHaveLength(4)
  for (const a of at) { expect(Math.hypot(a.x - PLACES.gas.x, a.z - PLACES.gas.z)).toBeLessThan(3); for (const b of at) if (a !== b) expect(a.distanceTo(b)).toBeGreaterThan(0.9) }
})
it('puts everyone in the right place after loading, at both places', () => {
  const { s, game, buyers } = start('waiting', 'gas')
  s.threads.push({ ...structuredClone(s.threads[0]!), id: 't2' }); s.meetups.push({ ...s.meetups[0]!, id: 'm2', threadId: 't2', place: 'shed' })
  game.load(s)
  const x = spread(buyers).map(p => p.x).sort((a, b) => a - b)
  expect(x[0]).toBeCloseTo(MEET.x); expect(x[1]).toBeCloseTo(PLACES.gas.x)
})
