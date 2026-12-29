import { expect, it } from 'vitest'
import { BIKE_HOME, PLACES } from '../../src/content/places'
import { WALLS } from '../../src/world/layout'
import type { Box2, MoveInput } from '../../src/world/player'
import { BIKE_RADIUS, type Bike, NO_BIKES, stepBike, stepOff } from '../../src/world/riding'
import { SHOPS } from '../../src/world/townMap'

const walls = [...WALLS, ...NO_BIKES]
const go: MoveInput = { forward: 1, right: 0, run: false }
const still = (x: number, z: number, yaw: number): Bike => ({ x, z, yaw, speed: 0 })
const inside = (b: { x: number; z: number }, list: Box2[], r = BIKE_RADIUS) =>
  list.some(w => b.x > w.minX - r + 1e-6 && b.x < w.maxX + r - 1e-6 && b.z > w.minZ - r + 1e-6 && b.z < w.maxZ + r - 1e-6)
const steer = (b: Bike, to: { x: number; z: number }): MoveInput => {
  const gap = Math.atan2(-(to.x - b.x), -(to.z - b.z)) - b.yaw
  const turn = Math.atan2(Math.sin(gap), Math.cos(gap))
  return { forward: Math.abs(turn) > 1 ? 0.4 : 1, right: Math.abs(turn) < 0.03 ? 0 : turn > 0 ? -1 : 1, run: false }
}

it('reaches the apartments in 33 to 37 seconds', () => {
  let b = still(BIKE_HOME.x, BIKE_HOME.z, Math.PI)
  let t = 0
  for (const to of [{ x: -3.1, z: 3.6 }, { x: -0.5, z: 8 }, { x: 2, z: 13.8 }, { x: 20, z: 16.5 }, { x: 200, z: 16.5 }, { x: PLACES.apartment.x, z: 20.8 }]) {
    while (Math.hypot(b.x - to.x, b.z - to.z) > 1 && t < 90) { b = stepBike(b, steer(b, to), 1 / 60, walls); t += 1 / 60 }
  }
  expect(t).toBeGreaterThan(33)
  expect(t).toBeLessThan(37)
})

it('gives the same path at 30 and 144 frames a second, within 0.3 m', () => {
  const ride = (fps: number) => {
    let b = still(30, 17, -Math.PI / 2)
    for (let i = 0; i < fps * 8; i++) { const s = i / fps; b = stepBike(b, { forward: s < 6 ? 1 : 0, right: s > 2 && s < 2.5 ? 1 : s > 3 && s < 3.5 ? -1 : 0, run: false }, 1 / fps, []) }
    return b
  }
  const a = ride(30)
  const b = ride(144)
  expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.3)
  expect(a.x).toBeGreaterThan(55)
})

it('gets up to 6.4 metres a second in 1.2 seconds, and rolls to a stop', () => {
  let b = still(0, 0, 0)
  for (let i = 0; i < 36; i++) b = stepBike(b, go, 1 / 30, [])
  expect(b.speed).toBeCloseTo(6.4, 1)
  for (let i = 0; i < 120; i++) b = stepBike(b, { ...go, forward: 0 }, 1 / 30, [])
  expect(b.speed).toBe(0)
})

it('stops at walls and never ends inside one', () => {
  for (const [x, z] of [[-3, 5], [30, 17], [98, 18], [114, 13], [218, 17], [180, 15]] as const) {
    for (let a = 0; a < 16; a++) {
      let b = still(x, z, (a * Math.PI) / 8)
      for (let i = 0; i < 90; i++) { b = stepBike(b, { ...go, right: i % 40 < 8 ? 1 : 0 }, 1 / 20, walls); if (inside(b, walls)) throw new Error(`inside a wall at ${b.x}, ${b.z}`) }
    }
  }
  const wall = { minX: -9, maxX: 9, minZ: -4, maxZ: -3 }
  let b = still(0, 0, 0)
  for (let i = 0; i < 90; i++) b = stepBike(b, go, 1 / 30, [wall])
  expect(b.speed).toBeLessThan(0.5)
})

it('will not go into the shed or a shop', () => {
  for (const [x, z, yaw] of [[0, 5, 0], ...SHOPS.map(s => [s.x, s.far ? 18 : 16, s.far ? Math.PI : 0] as const)] as const) {
    let b = still(x, z, yaw)
    for (let i = 0; i < 90; i++) b = stepBike(b, go, 1 / 30, walls)
    if (x === 0) expect(b.z).toBeGreaterThan(2.1)
    else { const s = SHOPS.find(q => q.x === x)!; expect(s.far ? b.z < s.front : b.z > s.front).toBe(true) }
  }
})

it('puts you down beside it, never in a wall', () => {
  for (const [x, z] of [[-3, 0.6], [30, 17], [98, 21.9], [114, 6.3], [31, 9], [-4, 10.4]] as const) for (let a = 0; a < 8; a++) {
    const p = stepOff({ x, z, yaw: (a * Math.PI) / 4 }, walls)
    expect(inside(p, WALLS, 0.3)).toBe(false)
    expect(Math.hypot(p.x - x, p.z - z)).toBeLessThan(1.2)
  }
})

it('can turn away from a wall it has run into, without reversing', () => {
  let b = still(0, 0, 0)
  const wall = [{ minX: -20, maxX: 20, minZ: -4, maxZ: -3 }]
  for (let i = 0; i < 60; i++) b = stepBike(b, go, 1 / 30, wall)
  for (let i = 0; i < 75; i++) b = stepBike(b, { ...go, right: 1 }, 1 / 30, wall)
  expect(b.x).toBeGreaterThan(2)
})

it('leans slowly towards where you look', () => {
  let b = still(0, 0, 0)
  for (let i = 0; i < 30; i++) b = stepBike(b, go, 1 / 30, [], 1)
  expect(b.yaw).toBeGreaterThan(0.1)
  expect(b.yaw).toBeLessThan(1)
  expect(stepBike(still(0, 0, 0), { ...go, forward: 0 }, 1, [], 1).yaw).toBe(0)
})
