import { describe, expect, it } from 'vitest'
import { daylight, lightAt } from '../../src/world/daylight'
import { CURBS, DRIVEWAYS, HOME_CURBS, PLACES } from '../../src/content/places'
import { findSpot, inShed, SPAWN, WALLS, type Placed } from '../../src/world/layout'
import { type Box2, stepPlayer } from '../../src/world/player'
import { doorsShut, inShop, LANDLORD, placeAt, SHOPS, THRIFT_SPOTS } from '../../src/world/townMap'

/** Everywhere you can walk to from the mattress, on a 25 cm grid. */
const reachable = (from: { x: number; z: number } = SPAWN, walls: Box2[] = WALLS) => {
  // Only the walls nearby, or this would take all day.
  const by = new Map<number, Box2[]>()
  for (let k = -4; k < 50; k++) by.set(k, walls.filter(w => w.maxX > k * 5 - 1 && w.minX < k * 5 + 6))
  const seen = new Map<string, { x: number; z: number }>()
  const queue = [{ x: from.x, z: from.z }]
  while (queue.length) {
    const at = queue.pop()!
    const key = `${Math.round(at.x * 4)},${Math.round(at.z * 4)}`
    if (seen.has(key)) continue
    seen.set(key, at)
    if (seen.size > 90_000) throw new Error('escaped')
    for (let a = 0; a < 4; a++) {
      const p = stepPlayer({ ...at, yaw: (a * Math.PI) / 2, pitch: 0 }, { forward: 1, right: 0, run: false }, 0.25 / 3, by.get(Math.floor(at.x / 5)) ?? walls)
      queue.push({ x: p.x, z: p.z })
    }
  }
  return [...seen.values()]
}

describe('the place', () => {
  const spots = reachable()
  it('cannot be left', () => {
    for (const p of spots) {
      if (p.x < -18 || p.x > 233 || p.z < -7 || p.z > 31 || (p.x > 24 && p.z < 1)) throw new Error(`out at ${p.x}, ${p.z}`)
    }
  })
  const near = (c: { x: number; z: number }, d: number) => spots.some(p => Math.hypot(p.x - c.x, p.z - c.z) < d)
  it('lets you walk from the bed to every shop counter, curb, driveway, the gas station and the landlord', () => {
    CURBS.forEach((c, i) => { expect(near(c, 1), `curb ${i}`).toBe(true); if (i < HOME_CURBS) expect(Math.hypot(c.x, c.z)).toBeLessThan(25) })
    DRIVEWAYS.forEach((d, i) => expect(near(d, 0.7), `driveway ${i}`).toBe(true))
    for (const s of SHOPS) { expect(near(inShop(s, 0, s.counter - 0.4), 0.5), s.id).toBe(true); expect(near(inShop(s, 0, s.counter + 1.2), 0.5), `behind ${s.id}`).toBe(false) }
    THRIFT_SPOTS.forEach((t, i) => expect(near(t, 1), `thing ${i}`).toBe(true))
    for (const [id, p] of Object.entries(PLACES)) expect(near(p, 1.2), id).toBe(true)
    expect(near(LANDLORD, 1.5)).toBe(true)
  })
  it('has nowhere you can walk into but not out of', () => {
    expect(spots.some(p => inShed(p.x, p.z))).toBe(true)
    for (const s of SHOPS) { const back = reachable(inShop(s, 1.5, 1.5)); expect(back.length).toBeGreaterThan(spots.length * 0.98); expect(back.some(p => inShed(p.x, p.z))).toBe(true) }
  }, 20_000)
  it('takes 38 to 42 seconds to walk to the gas station and 72 to 78 to the apartments', () => {
    const steps = (to: { x: number; z: number }) => (Math.hypot(0.4, 12.6 - PLACES.shed.z) + Math.hypot(to.x - 0.4, to.z - 12.6)) / 3
    expect(steps(PLACES.gas)).toBeGreaterThan(38); expect(steps(PLACES.gas)).toBeLessThan(42)
    expect(steps(PLACES.apartment)).toBeGreaterThan(72); expect(steps(PLACES.apartment)).toBeLessThan(78)
  })
  it('keeps you out of a closed shop but lets you out if it closes around you', () => {
    for (const s of SHOPS) {
      const out = s.far ? -1 : 1
      const go = (from: number, way: number) => { let p = { ...inShop(s, 0, from), yaw: way > 0 ? Math.PI : 0, pitch: 0 }; for (let i = 0; i < 90; i++) p = stepPlayer(p, { forward: 1, right: 0, run: false }, 1 / 30, [...WALLS, ...doorsShut(1230, p)]); return s.far ? p.z - s.front : s.front - p.z }
      expect(go(-2, -out), s.id).toBeLessThan(0); expect(go(2, out), s.id).toBeLessThan(-0.5); expect(go(0.1, out), s.id).toBeLessThan(-0.5)
    }
    expect(doorsShut(720, { x: 98, z: 20 })).toEqual([])
  })
  it('has room for the bike everywhere on the street', () => {
    for (let x = -15; x < 230; x += 0.5) expect(WALLS.some(w => x > w.minX - 0.8 && x < w.maxX + 0.8 && 16 > w.minZ - 0.8 && 16 < w.maxZ + 0.8), String(x)).toBe(false)
  })
  it('knows what each place is called', () => {
    for (const [p, name] of [[PLACES.thrift, 'Thrift store'], [PLACES.gas, 'Gas station'], [PLACES.pawn, 'Pawn shop'], [PLACES.post, 'Post office'], [PLACES.apartment, 'The apartments'], [{ x: 0, z: 0 }, 'Home'], [{ x: 50, z: 16 }, null]] as const) expect(placeAt(p.x, p.z)).toBe(name)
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
