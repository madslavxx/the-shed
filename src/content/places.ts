/** Where everything in Middling is, in metres. The shed is at the origin and the street runs east along x. */
export interface P2 { x: number; z: number }

export const PLACES = {
  shed: { x: 0, z: 2.6, name: 'your shed' },
  gas: { x: 114, z: 9, name: 'the gas station' },
  thrift: { x: 98, z: 21.8, name: 'the thrift store' },
  pawn: { x: 140, z: 12.2, name: 'the pawn shop' },
  post: { x: 160, z: 21.8, name: 'the post office' },
  lot: { x: 186, z: 12.4, name: 'the car lot' },
  apartment: { x: 218, z: 21.6, name: 'the apartments' },
} as const satisfies Record<string, P2 & { name: string }>
export type PlaceId = keyof typeof PLACES

/** Where sellers leave things out for you. */
export const DRIVEWAYS: (P2 & { side: 'near' | 'far' })[] = [
  { x: 34, z: 10.4, side: 'near' }, { x: 40, z: 23.6, side: 'far' }, { x: 46, z: 10.4, side: 'near' },
  { x: 58, z: 10.4, side: 'near' }, { x: 64, z: 23.6, side: 'far' }, { x: 70, z: 10.4, side: 'near' },
]

const ORDINALS = ['first', 'second', 'third', 'fourth']
/** How you would tell somebody walking into town. */
export function drivewayName(i: number): string {
  const { side } = DRIVEWAYS[i]!
  const n = DRIVEWAYS.slice(0, i).filter(d => d.side === side).length
  return `the ${ORDINALS[n]} driveway on the ${side === 'near' ? 'left' : 'right'}`
}

/** Free things turn up here. The first six are on your own street. */
export const CURBS: P2[] = [
  { x: 1.6, z: 13 }, { x: 5.2, z: 13 }, { x: -6, z: 13 }, { x: 13.4, z: 13 }, { x: -13, z: 13 }, { x: 7, z: 20.8 },
  { x: 90, z: 12.8 }, { x: 107, z: 21.1 }, { x: 128, z: 12.8 }, { x: 171, z: 21.1 },
]
export const HOME_CURBS = 6

/** Where the bike lives, leaning on the shed. */
export const BIKE_HOME = { x: -3, z: 0.6, yaw: Math.PI }

/** Mom answers the door here. */
export const FRONT_DOOR: P2 = { x: 7.7, z: 10.25 }

/** Where a trader leaves your new thing if you have nowhere to put it. */
export const DROP = { x: -1.8, z: 4.4 }

/** Where boxes are left: two stacks of two, to the right of the shed door. */
export const DOORSTEP = [{ x: 1.4, y: 0, z: 2.62 }, { x: 2.1, y: 0, z: 2.62 }, { x: 1.4, y: 0.42, z: 2.62 }, { x: 2.1, y: 0.42, z: 2.62 }]

export const near = (a: P2, b: P2, within: number) => Math.hypot(a.x - b.x, a.z - b.z) <= within
