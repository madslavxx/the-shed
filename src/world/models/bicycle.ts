import { type Mesh, TorusGeometry } from 'three'
import { C } from '../palette'
import { Parts } from '../toon'

const H = Math.PI / 2

/** Yours since you were eleven. Points along +x, wheels on y = 0. */
export function buildBicycle(): Mesh {
  const p = new Parts()
  for (const x of [-0.52, 0.52]) p.add(new TorusGeometry(0.33, 0.035, 7, 20), C.black, [x, 0.36, 0]).cyl(0.04, 0.04, 0.1, C.metal, [x, 0.36, 0], [H, 0, 0], 8)
  for (const [x, y, l, a] of [[-0.27, 0.17, 0.62, -0.98], [0.05, 0.22, 0.6, 0.6], [-0.08, 0.42, 0.75, 1.55], [0.42, 0.25, 0.56, 0.36], [-0.2, 0.25, 0.5, 0.25]] as const) {
    p.cyl(0.026, 0.026, l, C.red, [x, y + 0.36, 0], [0, 0, a], 8)
  }
  p.box(0.27, 0.07, 0.14, C.black, [-0.27, 0.88, 0]).box(0.05, 0.05, 0.52, C.metal, [0.32, 0.92, 0]).cyl(0.07, 0.07, 0.03, C.yellow, [-0.05, 0.35, 0], [H, 0, 0], 10)
  for (const z of [-0.25, 0.25]) p.box(0.13, 0.055, 0.055, C.black, [0.27, 0.93, z])
  p.box(0.3, 0.2, 0.34, C.wood2, [0.62, 0.86, 0])
  // The bell, and a rack for whatever you are about to regret buying.
  p.cyl(0.03, 0.04, 0.04, C.yellow, [0.3, 0.965, 0.13], undefined, 10).box(0.5, 0.03, 0.26, C.metal, [-0.62, 0.8, 0]).box(0.03, 0.42, 0.03, C.metal, [-0.7, 0.58, 0.1]).box(0.03, 0.42, 0.03, C.metal, [-0.7, 0.58, -0.1])
  return p.build()
}
/** Where strapped things sit, in the bike's own terms. */
export const RACK = { x: -0.66, y: 0.82 }
