import { expect, it } from 'vitest'
import { stepPlayer } from '../../src/world/player'

const start = { x: 0, z: 0, yaw: 0, pitch: 0 }

it('walks forward at 3 m/s', () => {
  expect(stepPlayer(start, { forward: 1, right: 0, run: false }, 1, []).z).toBeCloseTo(-3)
})

it('runs at 5 m/s', () => {
  expect(stepPlayer(start, { forward: 1, right: 0, run: true }, 1, []).z).toBeCloseTo(-5)
})

it('is no faster diagonally', () => {
  const p = stepPlayer(start, { forward: 1, right: 1, run: false }, 1, [])
  expect(Math.hypot(p.x, p.z)).toBeCloseTo(3)
})

it('walks where it faces', () => {
  const p = stepPlayer({ ...start, yaw: Math.PI / 2 }, { forward: 1, right: 0, run: false }, 1, [])
  expect(p.x).toBeCloseTo(-3)
})

it('stops at a wall but slides along it', () => {
  const wall = { minX: -10, maxX: 10, minZ: -2, maxZ: -1 }
  let p = start
  for (let i = 0; i < 60; i++) p = stepPlayer(p, { forward: 1, right: 1, run: false }, 1 / 60, [wall])
  expect(p.z).toBeGreaterThanOrEqual(-0.701)
  expect(p.x).toBeGreaterThan(1)
})

it('cannot pass through a thin wall in one slow frame', () => {
  const wall = { minX: -10, maxX: 10, minZ: -0.6, maxZ: -0.5 }
  const p = stepPlayer(start, { forward: 1, right: 0, run: true }, 0.3, [wall])
  expect(p.z).toBeGreaterThan(-0.3)
})
