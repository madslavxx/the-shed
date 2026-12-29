import { Box3, Scene, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { BIKE_HOME, DOORSTEP } from '../../src/content/places'
import { newGame } from '../../src/rules/game'
import type { GameState, PackSize } from '../../src/rules/types'
import { BED, cartonSpot, DESK, inShed, SHELF } from '../../src/world/layout'
import { itemType } from '../../src/content/itemTypes'
import { PRODUCTS } from '../../src/content/products'
import { buildBox, buildCarton } from '../../src/world/models/bulk'
import { buildItem } from '../../src/world/models/items'
import { createYard } from '../../src/world/yard'
import { bare, Game } from '../rules/helpers'
import { findOverlaps } from './overlaps'

const nothing = () => {}
const start = (s: GameState = bare()) => {
  const scene = new Scene(); const game = new Game(s)
  return { s, game, scene, yard: createYard(scene, game, { computer: nothing, bed: nothing, note: nothing, item: nothing, box: nothing, crate: nothing }) }
}
const outside = (s: GameState, id: string, productId = 'fan', count: PackSize = 10) => { s.deliveries.push({ id, productId, count, paid: 100, orderedAt: 0, arrivesAt: 1, state: 'outside' }) }
const ids = (y: ReturnType<typeof start>['yard'], kind: string) => y.targets().filter(t => t.id.startsWith(kind)).map(t => t.id)

it('finds floor for cartons clear of the bed, desk, shelf, doorway and each other', () => {
  const others: { x: number; z: number; r: number }[] = []
  for (let i = 0; i < 6; i++) {
    const c = cartonSpot(others); if (!c) throw new Error(`only ${i} fit`)
    expect(inShed(c.x, c.z)).toBe(true)
    for (const b of [BED, SHELF, { minX: DESK.x - DESK.w / 2, maxX: DESK.x + DESK.w / 2, minZ: -2.1, maxZ: DESK.z + DESK.d / 2 }]) {
      expect(c.x + 0.3 > b.minX && c.x - 0.3 < b.maxX && c.z + 0.22 > b.minZ && c.z - 0.22 < b.maxZ).toBe(false)
    }
    expect(Math.abs(c.x) < 0.7 && c.z > 1).toBe(false)
    for (const o of others) expect(Math.hypot(o.x - c.x, o.z - c.z)).toBeGreaterThanOrEqual(0.6)
    others.push({ ...c, r: 0.3 })
  }
  const full = Array.from({ length: 200 }, (_, i) => ({ x: -2.4 + (i % 20) * 0.25, z: -2 + Math.floor(i / 20) * 0.42, r: 0.3 }))
  expect(cartonSpot(full)).toBeNull()
})
it('stacks four boxes by the door without touching each other, the door or the bike', () => {
  const at = DOORSTEP.map(d => { const b = buildBox(); b.position.set(d.x, d.y, d.z); return new Box3().setFromObject(b) })
  at.forEach((a, i) => at.slice(i + 1).forEach(b => { const o = a.clone().intersect(b).getSize(new Vector3()); expect(Math.min(o.x, o.y, o.z)).toBeLessThan(0.02) }))
  for (const a of at) { expect(a.min.x).toBeGreaterThan(0.75); expect(a.min.z).toBeGreaterThan(2.2); expect(a.max.x).toBeLessThan(3.4); expect(a.max.y).toBeLessThan(1.1); expect(a.distanceToPoint(new Vector3(BIKE_HOME.x, 0.5, BIKE_HOME.z))).toBeGreaterThan(1) }
})
it('shows a box when it arrives and a carton when it is opened', () => {
  const { s, game, yard, scene } = start(); const empty = scene.children.length
  s.deliveries.push({ id: 'd1', productId: 'fan', count: 5, paid: 100, orderedAt: 0, arrivesAt: s.now + 5, state: 'coming' })
  game.advance(4); expect(ids(yard, 'box:')).toEqual([]); game.advance(1); expect(ids(yard, 'box:')).toEqual(['box:d1'])
  expect(yard.targets().find(t => t.id === 'box:d1')!.prompt).toBe('[E] Open the box (5 × Personal Wind, Loud)')
  expect(yard.placed().length).toBe(1)
  game.dispatch({ type: 'openBox', deliveryId: 'd1', ...cartonSpot([])!, yaw: 0 }); expect(ids(yard, 'box:')).toEqual([])
  const [id] = ids(yard, 'crate:'); expect(yard.targets().find(t => t.id === id)!.prompt).toBe('[E] Take one out: pocket fan (5 left)')
  const inside = () => yard.targets().find(t => t.id === id)!.object.children.length - 1
  expect(inside()).toBe(5); const crateId = id!.slice(6)
  for (let left = 4; left > 0; left--) { game.dispatch({ type: 'takeOut', crateId }); expect(inside()).toBe(left) }
  game.dispatch({ type: 'takeOut', crateId }); expect(ids(yard, 'crate:')).toEqual([]); expect(scene.children.length).toBe(empty)
})
it('shows six at most, however many there are, and clears everything for another game', () => {
  const s = bare(); outside(s, 'd1', 'fan', 25); outside(s, 'd2'); const { game, yard, scene } = start(s)
  game.dispatch({ type: 'openBox', deliveryId: 'd1', x: -1.8, z: 1.4, yaw: 0 })
  expect(yard.targets().find(t => t.id.startsWith('crate:'))!.object.children).toHaveLength(7)
  const before = scene.children.length; game.load(newGame(2))
  expect([...ids(yard, 'box:'), ...ids(yard, 'crate:')]).toEqual([]); expect(scene.children.length).toBeLessThan(before + 5)
})
it('has no flickering surfaces with four boxes outside and cartons inside', () => {
  const s = bare(); for (let i = 0; i < 4; i++) outside(s, `d${i}`); const { game, scene } = start(s)
  game.dispatch({ type: 'openBox', deliveryId: 'd0', ...cartonSpot([])!, yaw: 0.1 }); outside(s, 'd9'); game.dispatch({ type: 'flag', name: 'x' })
  expect(findOverlaps(scene).map(o => `${o.a} and ${o.b} at ${o.at}`)).toEqual([])
}, 30_000)
it('keeps the last one where you can see it, whatever its size', () => {
  for (const p of PRODUCTS) for (const left of [1, 2, 6]) {
    const g = buildCarton(buildItem(itemType(p.id).model), left); g.updateMatrixWorld(true)
    const things = g.children.slice(1); expect(things).toHaveLength(left)
    for (const m of things) { const b = new Box3().setFromObject(m); expect(b.max.y, p.id).toBeGreaterThan(0.27); expect(b.max.y, p.id).toBeLessThan(0.62); expect(Math.max(-b.min.x, b.max.x), p.id).toBeLessThan(0.36) }
  }
})
