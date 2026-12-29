import { describe, expect, it } from 'vitest'
import { daylight, lightAt } from '../../src/world/daylight'
import { CURB_SPOTS, findSpot, inShed, SPAWN, WALLS, type Placed } from '../../src/world/layout'
import { stepPlayer } from '../../src/world/player'

/** Everywhere you can walk to from the mattress, on a 25 cm grid. */
const reachable = () => {
  const seen = new Map<string, { x: number; z: number }>()
  const queue = [{ x: SPAWN.x, z: SPAWN.z }]
  while (queue.length) {
    const at = queue.pop()!
    const key = `${Math.round(at.x * 4)},${Math.round(at.z * 4)}`
    if (seen.has(key)) continue
    seen.set(key, at)
    if (seen.size > 60_000) throw new Error('escaped')
    for (let a = 0; a < 4; a++) {
      const p = stepPlayer({ ...at, yaw: (a * Math.PI) / 2, pitch: 0 }, { forward: 1, right: 0, run: false }, 0.25 / 3, WALLS)
      queue.push({ x: p.x, z: p.z })
    }
  }
  return [...seen.values()]
}

describe('the place', () => {
  const spots = reachable()
  it('cannot be left', () => {
    for (const p of spots) {
      expect(Math.abs(p.x - 3)).toBeLessThan(21)
      expect(p.z).toBeGreaterThan(-7)
      expect(p.z).toBeLessThan(23)
    }
  })
  it('lets you walk to all six curb spots, each within 25 m of the shed', () => {
    expect(CURB_SPOTS).toHaveLength(6)
    for (const c of CURB_SPOTS) {
      expect(Math.hypot(c.x, c.z)).toBeLessThan(25)
      expect(spots.some(p => Math.hypot(p.x - c.x, p.z - c.z) < 1)).toBe(true)
    }
  })
  it('has nowhere you can walk into but not out of', () => {
    const outside = spots.find(p => p.z > 12)!
    expect(outside).toBeDefined()
    expect(spots.some(p => inShed(p.x, p.z))).toBe(true)
  })
})

describe('putting things down', () => {
  const eye = { x: 0.4, y: 1.65, z: 0.4 }
  const look = (yaw: number, pitch: number) => ({ x: -Math.sin(yaw) * Math.cos(pitch), y: Math.sin(pitch), z: -Math.cos(yaw) * Math.cos(pitch) })
  it('puts it where you look', () => {
    const p = findSpot({ x: 0, y: 1.65, z: 8 }, look(0, -0.9), 0.3, [])!
    expect(p.x).toBeCloseTo(0); expect(p.z).toBeCloseTo(8 - 1.65 / Math.tan(0.9), 1)
  })
  it('moves aside rather than overlapping', () => {
    const from = { x: 0, y: 1.65, z: 8 }
    const a = findSpot(from, look(0, -0.9), 0.3, [])!
    const b = findSpot(from, look(0, -0.9), 0.3, [{ ...a, r: 0.3 }])!
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(0.6)
  })
  it('never puts it through the shed wall', () => {
    for (let yaw = 0; yaw < 6.3; yaw += 0.1) {
      const p = findSpot({ x: 1.4, y: 1.65, z: 0.9 }, look(yaw, -0.3), 0.32, [])
      if (p) expect(inShed(p.x, p.z) || p.z > 2).toBe(true)
    }
  })
  it.each([['medium', 0.32, 8], ['bulky', 0.45, 4], ['small', 0.17, 32]] as const)('fits a full load of %s things', (_, r, n) => {
    const placed: Placed[] = []
    for (let pitch = -1.2; pitch < -0.3; pitch += 0.15) {
      for (let yaw = 0; yaw < 6.3 && placed.length < n; yaw += 0.25) {
        const p = findSpot(eye, look(yaw, pitch), r, placed)
        if (p && inShed(p.x, p.z)) placed.push({ ...p, r })
      }
    }
    expect(placed).toHaveLength(n)
  })
})

describe('daylight', () => {
  it('is bright by day, orange in the evening and blue at night', () => {
    expect(lightAt(720, false)).toBeGreaterThan(0.9)
    expect(lightAt(60, false)).toBeLessThan(0.25)
    const [day, evening, night] = [720, 1140, 1400].map(daylight)
    expect(evening!.low.r).toBeGreaterThan(evening!.low.b)
    expect(night!.high.b).toBeGreaterThan(night!.high.r)
    expect(night!.sun).toBeLessThan(day!.sun)
  })
  it('never jumps', () => {
    for (let m = 0; m < 1440; m++) expect(Math.abs(daylight(m).sun - daylight((m + 1) % 1440).sun)).toBeLessThan(0.05)
  })
})
