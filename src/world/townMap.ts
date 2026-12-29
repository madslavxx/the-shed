import { DRIVEWAYS, type P2, PLACES, type PlaceId } from '../content/places'
import { isOpen } from '../rules/shops'
import type { Box2 } from './player'

/** The town's floor plan, in metres. Near buildings face +z, far ones face -z. */
export const TOWN = { left: 24, right: 232, near: 11.4, far: 22.6 }

export type ShopId = 'thrift' | 'pawn' | 'post'
export interface Shop { id: ShopId; x: number; w: number; front: number; depth: number; far: boolean; counter: number }
export const SHOPS: Shop[] = [
  { id: 'thrift', x: 98, w: 10, front: 22.6, depth: 8, far: true, counter: 5.9 },
  { id: 'pawn', x: 140, w: 8, front: 11.4, depth: 7, far: false, counter: 4.6 },
  { id: 'post', x: 160, w: 9, front: 22.6, depth: 7, far: true, counter: 4.4 },
]
export const shopById = (id: ShopId) => SHOPS.find(s => s.id === id)!
export const DOOR_HALF = 0.85
const THICK = 0.2

/** A spot in a shop: `u` metres to the right of the door as you look at the map, `v` metres in from it. */
export const inShop = (s: Shop, u: number, v: number): P2 => ({ x: s.x + u, z: s.far ? s.front + v : s.front - v })
/** A box in a shop, from its corners in the same terms. */
const boxIn = (s: Shop, u0: number, u1: number, v0: number, v1: number): Box2 => {
  const a = inShop(s, u0, v0)
  const b = inShop(s, u1, v1)
  return { minX: Math.min(a.x, b.x), maxX: Math.max(a.x, b.x), minZ: Math.min(a.z, b.z), maxZ: Math.max(a.z, b.z) }
}
/** Which way someone behind the counter looks. */
export const keeperAt = (s: Shop) => ({ ...inShop(s, 0, s.counter + 1.2), yaw: s.far ? Math.PI : 0 })

/** Where the six things for sale stand, and which way they face. */
export const THRIFT_SPOTS = [-1, 1].flatMap(side => [1.7, 3.05, 4.4].map(v => ({ ...inShop(shopById('thrift'), side * 4.45, v), yaw: (-side * Math.PI) / 2 })))
export const TABLE_Y = 0.7

export const LANDLORD = { x: 218, z: 21.9, yaw: Math.PI }
export const PUMPS: P2[] = [{ x: 109.5, z: 5.6 }, { x: 118.5, z: 5.6 }]
export const FORECOURT: Box2 = { minX: 104.5, maxX: 123.5, minZ: 2.4, maxZ: 11.4 }
export const LOT: Box2 = { minX: 174, maxX: 198, minZ: 1, maxZ: 11.5 }
export const APARTMENT: Box2 = { minX: 210, maxX: 226, minZ: 24, maxZ: 34 }

/** Shops that will never open, drawn with a front and a name. */
export interface Front { from: number; to: number; far: boolean; name: string }
const row = (far: boolean, ...list: [number, number, string][]): Front[] => list.map(([from, to, name]) => ({ from, to, far, name }))
export const FRONTS: Front[] = [
  ...row(false, [87, 95, 'Discount urns'], [95.2, 104, 'Soup'], [124, 135, 'Tires? Tires!'], [145, 154, 'Bait and crypto'], [154.2, 163, 'Bingo (serious)'],
    [163.2, 173, 'One sock laundry'], [199, 208, 'Hats, mostly'], [208.2, 219, 'Course on courses'], [219.2, 231.5, 'Carpet, allegedly']),
  ...row(true, [86, 92.6, 'Vape grandma'], [103.4, 112, 'The other soup'], [112.2, 122, 'Middling mattress'], [122.2, 131, 'Tax and nails'], [131.2, 142, 'Museum of parking'],
    [142.2, 155, 'Closed since open'], [165, 174, 'Lamps by Lou'], [174.2, 184, 'Dentist? Dentist'], [184.2, 196, 'Middling gym (no refunds)'], [196.2, 209, 'Town hall and tanning'], [227, 231.5, 'Keys']),
]

export const HOUSES: { x: number; far: boolean }[] = [
  ...[28, 40, 52, 64, 76].map(x => ({ x, far: false })), ...[47.5, 57, 71.5, 81].map(x => ({ x, far: true })),
]
export const PARKED: P2[] = [{ x: 53, z: 18.9 }, { x: 121, z: 18.9 }, { x: 180, z: 18.9 }]
export const DRIVE_HALF = 1.9

/** Hedges run along both sides wherever there is nothing else. */
const gapsIn = (from: number, to: number, holes: [number, number][]): [number, number][] => {
  const out: [number, number][] = []
  let at = from
  for (const [a, b] of [...holes].sort((x, y) => x[0] - y[0])) { if (a - at > 0.05) out.push([at, a]); at = Math.max(at, b) }
  if (to - at > 0.05) out.push([at, to])
  return out
}
const drives = (side: 'near' | 'far') => DRIVEWAYS.filter(d => d.side === side).map((d): [number, number] => [d.x - DRIVE_HALF, d.x + DRIVE_HALF])
export const HEDGES = {
  near: gapsIn(TOWN.left, 87, drives('near')),
  far: gapsIn(TOWN.left, 86, drives('far')),
}

const shopWalls = (s: Shop): Box2[] => {
  const h = s.w / 2
  return [
    boxIn(s, -h, -DOOR_HALF, 0, THICK), boxIn(s, DOOR_HALF, h, 0, THICK),
    boxIn(s, -h, -h + THICK, 0, s.depth), boxIn(s, h - THICK, h, 0, s.depth), boxIn(s, -h, h, s.depth - THICK, s.depth),
    boxIn(s, -h, h, s.counter, s.counter + 0.6),
  ]
}
const thrift = shopById('thrift')
const pawn = shopById('pawn')
const post = shopById('post')
export const FURNITURE = {
  tables: [boxIn(thrift, -4.8, -4.05, 0.9, 5.2), boxIn(thrift, 4.05, 4.8, 0.9, 5.2)],
  rack: boxIn(thrift, -1, 1, 2.4, 3),
  watches: boxIn(pawn, -3.8, -3.1, 0.9, 3.9),
  oddments: boxIn(pawn, 3.1, 3.8, 0.9, 3.9),
  parcels: boxIn(post, 3.5, 4.3, 0.7, 3.8),
}
const around = (p: P2, x: number, z: number): Box2 => ({ minX: p.x - x, maxX: p.x + x, minZ: p.z - z, maxZ: p.z + z })
const nearRun = ([a, b]: [number, number]): Box2 => ({ minX: a, maxX: b, minZ: 10.6, maxZ: TOWN.near + 0.2 })
const farRun = ([a, b]: [number, number]): Box2 => ({ minX: a, maxX: b, minZ: 22, maxZ: 23.2 })

export const TOWN_WALLS: Box2[] = [
  ...HEDGES.near.map(nearRun), ...HEDGES.far.map(farRun),
  ...DRIVEWAYS.flatMap(({ x, side }): Box2[] => {
    const [a, b] = side === 'near' ? [7.8, 11.4] : [22.2, 26.4]
    return [
      { minX: x - DRIVE_HALF - 0.3, maxX: x - DRIVE_HALF, minZ: a, maxZ: b }, { minX: x + DRIVE_HALF, maxX: x + DRIVE_HALF + 0.3, minZ: a, maxZ: b },
      side === 'near' ? { minX: x - 2.2, maxX: x + 2.2, minZ: 7.6, maxZ: 8 } : { minX: x - 2.2, maxX: x + 2.2, minZ: 26, maxZ: 26.4 },
    ]
  }),
  ...FRONTS.map((f): Box2 => (f.far ? { minX: f.from - 0.25, maxX: f.to + 0.25, minZ: TOWN.far, maxZ: 24 } : { minX: f.from - 0.25, maxX: f.to + 0.25, minZ: 10, maxZ: TOWN.near })),
  ...SHOPS.flatMap(shopWalls), ...Object.values(FURNITURE).flat(),
  // Gaps between a shop and its neighbours
  { minX: 92.4, maxX: 93.1, minZ: TOWN.far, maxZ: 24 }, { minX: 102.9, maxX: 103.6, minZ: TOWN.far, maxZ: 24 },
  { minX: 154.8, maxX: 155.6, minZ: TOWN.far, maxZ: 24 }, { minX: 164.4, maxX: 165.2, minZ: TOWN.far, maxZ: 24 },
  { minX: 134.8, maxX: 136.1, minZ: 10, maxZ: TOWN.near }, { minX: 143.9, maxX: 145.2, minZ: 10, maxZ: TOWN.near },
  // Forecourt: kiosk behind, fences beside
  { minX: FORECOURT.minX - 1, maxX: FORECOURT.maxX + 1, minZ: 1.6, maxZ: FORECOURT.minZ },
  { minX: FORECOURT.minX - 0.4, maxX: FORECOURT.minX, minZ: 1.6, maxZ: TOWN.near }, { minX: FORECOURT.maxX, maxX: FORECOURT.maxX + 0.4, minZ: 1.6, maxZ: TOWN.near },
  ...PUMPS.map(p => around(p, 1.1, 0.5)),
  // Car lot, apartments, and the end of the road
  { minX: 172.8, maxX: 199.2, minZ: 11.1, maxZ: 11.6 },
  { minX: 208.8, maxX: 227.2, minZ: 23, maxZ: 24.2 },
  { minX: 231.4, maxX: TOWN.right + 0.4, minZ: 9, maxZ: 25 },
  ...PARKED.map(p => around(p, 2, 0.95)),
]

/** Closed doors, solid only from outside: nobody gets locked in. */
export const doorsShut = (now: number, at: P2): Box2[] => (isOpen(now) ? [] : SHOPS
  .filter(s => (s.far ? at.z < s.front + 0.1 : at.z > s.front - 0.1)).map(s => boxIn(s, -DOOR_HALF, DOOR_HALF, 0, THICK)))

const NAMED: [PlaceId, number, number, string][] = [
  ['shed', -9, 15, 'Home'], ['thrift', 92, 104, 'Thrift store'], ['gas', 104, 124, 'Gas station'], ['pawn', 135, 145, 'Pawn shop'],
  ['post', 155, 165, 'Post office'], ['lot', 173, 199, 'Car lot'], ['apartment', 209, 227, 'The apartments'],
]
/** What to call where you are standing. Two places can share a stretch of street: the nearer one wins. */
export function placeAt(x: number, z: number): string | null {
  const here = NAMED.filter(([, a, b]) => x >= a && x <= b).sort((p, q) => Math.abs(PLACES[p[0]].z - z) - Math.abs(PLACES[q[0]].z - z))[0]
  return here && (here[0] !== 'shed' || z < 12) ? here[3] : null
}

/** Out in the open between the buildings, where you could use some directions. */
export const onStreet = (z: number) => z > TOWN.near && z < TOWN.far

/** Which way to turn, in degrees to the right, and how far it is. Null once you are there. */
export function wayTo(me: P2, yaw: number, to: P2): { turn: number; metres: number } | null {
  const dx = to.x - me.x
  const dz = to.z - me.z
  const metres = Math.hypot(dx, dz)
  if (metres < 5) return null
  const left = Math.atan2(-dx, -dz) - yaw
  // Rounded, so the screen is not redrawn for every twitch. `+ 0` turns -0 into 0.
  return { turn: Math.round((Math.atan2(Math.sin(-left), Math.cos(-left)) * 36) / Math.PI) * 5 + 0, metres: Math.round(metres) }
}
