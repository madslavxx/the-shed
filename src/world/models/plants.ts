import { IcosahedronGeometry } from 'three'
import { C } from '../palette'
import type { Parts } from '../toon'

export function addTree(p: Parts, x: number, z: number, s = 1) {
  p.cyl(0.15 * s, 0.24 * s, 2.4 * s, C.trunk, [x, 1.2 * s, z], undefined, 7)
  const blobs = [[0, 3.1, 0, 1.3], [0.8, 2.6, 0.3, 0.95], [-0.8, 2.7, -0.2, 1]] as const
  blobs.forEach(([a, b, c, r], i) =>
    p.add(new IcosahedronGeometry(r * s, 2), i ? C.leaf : C.leaf2, [x + a * s, b * s, z + c * s]))
}

export function addTuft(p: Parts, x: number, z: number, lean = 0) {
  p.cyl(0, 0.05, 0.3, C.leaf, [x, 0.13, z], [lean, 0, lean * 0.7], 3)
  p.cyl(0, 0.04, 0.2, C.leaf, [x + 0.08, 0.09, z + 0.03], [-lean, 0, -0.35], 3)
}
