import type { Box2 } from './player'
import { TOWN, TOWN_WALLS } from './townMap'

/** The map, in metres. The shed is at the origin, its door faces the street (+z). */
export const SHED = { w: 2.5, d: 2.1, door: 0.7 }
export const HOUSE = { x: 9, z: 7 }
export const STREET = { near: 14, far: 20, left: -17, right: TOWN.right }
export const YARD = { left: -9, right: 15, back: -6, front: 11.6 }
export const DESK = { x: 0.9, z: -1.72, w: 1.4, d: 0.6 }
export const BED: Box2 = { minX: -2.4, maxX: -1.35, minZ: -2, maxZ: 0 }
/** The one raised place to put things. */
export const SHELF = { minX: 1.9, maxX: 2.4, minZ: -0.7, maxZ: 1.5, y: 0.74 }

export const SPAWN = { x: -0.7, z: 0.3, yaw: -0.68, pitch: -0.12 }
/** Where a buyer stands to talk, and the way they walk in. */
export const MEET = { x: 1.9, z: 5 }

const { w, d, door } = SHED
export const WALLS: Box2[] = [
  // Shed
  { minX: -w, maxX: -w + 0.1, minZ: -d, maxZ: d }, { minX: w - 0.1, maxX: w, minZ: -d, maxZ: d },
  { minX: -w, maxX: w, minZ: -d, maxZ: -d + 0.1 },
  { minX: -w, maxX: -door, minZ: d - 0.1, maxZ: d + 0.12 }, { minX: door, maxX: w, minZ: d - 0.1, maxZ: d + 0.05 },
  BED, SHELF,
  { minX: DESK.x - DESK.w / 2, maxX: DESK.x + DESK.w / 2, minZ: -2, maxZ: DESK.z + DESK.d / 2 },
  // House and porch
  { minX: HOUSE.x - 3.6, maxX: HOUSE.x + 3.6, minZ: HOUSE.z - 2.8, maxZ: HOUSE.z + 2.8 },
  { minX: HOUSE.x - 2.3, maxX: HOUSE.x - 0.3, minZ: HOUSE.z, maxZ: HOUSE.z + 3.75 },
  // Fences and hedges
  { minX: YARD.left - 0.1, maxX: YARD.right + 0.1, minZ: YARD.back - 0.1, maxZ: YARD.back + 0.1 },
  { minX: YARD.left - 0.1, maxX: YARD.left + 0.1, minZ: YARD.back, maxZ: YARD.front },
  { minX: YARD.right - 0.1, maxX: YARD.right + 0.1, minZ: YARD.back, maxZ: YARD.front },
  { minX: YARD.left, maxX: -3.6, minZ: 11, maxZ: 11.2 },
  { minX: STREET.left - 1, maxX: YARD.left, minZ: 10.8, maxZ: YARD.front },
  { minX: YARD.right, maxX: TOWN.left, minZ: 10.8, maxZ: YARD.front },
  { minX: STREET.left - 1, maxX: TOWN.left, minZ: 22, maxZ: 22.8 },
  // The road is closed at both ends
  { minX: STREET.left - 0.4, maxX: STREET.left, minZ: 11, maxZ: 22.5 },
  { minX: STREET.right, maxX: STREET.right + 0.4, minZ: 11, maxZ: 22.5 },
  ...TOWN_WALLS,
  // Things standing about
  { minX: -5.75, maxX: -5.25, minZ: -3.6, maxZ: -3.1 },   // tree
  { minX: 3.2, maxX: 3.7, minZ: -4.4, maxZ: -3.9 },       // tree
  { minX: 3.4, maxX: 5, minZ: 1.9, maxZ: 2.9 },           // cardboard boxes
  { minX: -5.1, maxX: -4.3, minZ: 1, maxZ: 1.8 },         // bin
  { minX: 2.6, maxX: 3.5, minZ: 12.3, maxZ: 12.9 },       // kerb bins
  { minX: -11.2, maxX: -6.8, minZ: 17.8, maxZ: 19.8 },    // parked car
]

export const inShed = (x: number, z: number) => Math.abs(x) < w && Math.abs(z) < d

export interface Placed { x: number; z: number; r: number }
interface P3 { x: number; y: number; z: number }

const within = (x: number, z: number, b: Box2, grow = 0) =>
  x > b.minX - grow && x < b.maxX + grow && z > b.minZ - grow && z < b.maxZ + grow
export const onShelf = (x: number, z: number) => within(x, z, SHELF)

/** Half the width of a carton, near enough. */
export const CARTON = 0.3
/** Clear floor in the shed for one more carton, corners first. Null when there is none. */
export function cartonSpot(others: Placed[]): { x: number; z: number } | null {
  const spots: { x: number; z: number }[] = []
  for (let x = 0.4 - w; x <= w - 0.4; x += 0.1) {
    for (let z = 0.35 - d; z <= d - 0.4; z += 0.1) {
      // Not where you walk in, and not under the stool.
      if ((Math.abs(x) < 1.05 && z > 0.75) || Math.hypot(x, z + 1.2) < 0.55) continue
      if (WALLS.some(b => x + CARTON > b.minX && x - CARTON < b.maxX && z + 0.24 > b.minZ && z - 0.24 < b.maxZ)) continue
      if (others.every(o => Math.hypot(o.x - x, o.z - z) >= o.r + CARTON)) spots.push({ x, z })
    }
  }
  const far = (p: P2D) => -Math.hypot(p.x, p.z - 0.4)
  return spots.sort((a, b) => far(a) - far(b))[0] ?? null
}
type P2D = { x: number; z: number }

/** Where to set something down, given your eye and the way you look. Null when there is no room there. */
export function findSpot(eye: P3, look: P3, r: number, others: Placed[]): { x: number; z: number } | null {
  const free = (x: number, z: number) => others.every(o => Math.hypot(o.x - x, o.z - z) >= o.r + r - 1e-9)

  const down = look.y < -0.01 ? (SHELF.y - eye.y) / look.y : Infinity
  const sx = eye.x + look.x * down
  const sz = eye.z + look.z * down
  if (r <= 0.4 && down < 2.8 && within(sx, sz, SHELF, 0.1) && inShed(eye.x, eye.z)) {
    let best: { x: number; z: number } | null = null
    const x = r < 0.2 ? [SHELF.minX + 0.13, SHELF.maxX - 0.13] : [(SHELF.minX + SHELF.maxX) / 2]
    for (const cx of x) {
      for (let cz = SHELF.minZ + r; cz <= SHELF.maxZ - r; cz += 0.05) {
        if (free(cx, cz) && (!best || Math.hypot(cx - sx, cz - sz) < Math.hypot(best.x - sx, best.z - sz))) best = { x: cx, z: cz }
      }
    }
    return best
  }

  const flat = Math.hypot(look.x, look.z) || 1
  const wanted = look.y < -0.01 ? (-eye.y / look.y) * flat : Infinity
  const reach = Math.max(0.7, Math.min(2.2, wanted))
  const cx = eye.x + (look.x / flat) * reach
  const cz = eye.z + (look.z / flat) * reach
  for (let out = 0; out <= 1.2; out += 0.1) {
    const n = out ? 16 : 1
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2
      const x = cx + Math.cos(a) * out
      const z = cz + Math.sin(a) * out
      if (!free(x, z) || WALLS.some(b => within(x, z, b, r * 0.7))) continue
      const far = Math.hypot(x - eye.x, z - eye.z)
      let clear = far < 2.6
      for (let t = 0.1; t < far && clear; t += 0.08) {
        const px = eye.x + ((x - eye.x) * t) / far
        const pz = eye.z + ((z - eye.z) * t) / far
        clear = !WALLS.some(b => within(px, pz, b))
      }
      if (clear) return { x, z }
    }
  }
  return null
}
