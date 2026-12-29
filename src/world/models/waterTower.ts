import { ConeGeometry, CylinderGeometry, Group } from 'three'
import { C } from '../palette'
import { Parts } from '../toon'
import { buildSign, lettering } from './sign'

/** Stands behind main street, so you can see where town is from your own gate. */
export function buildWaterTower(): Group {
  const p = new Parts()
  for (const [x, z] of [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]] as const) p.cyl(0.13, 0.17, 9.4, C.metal, [x, 4.7, z], undefined, 8)
  for (const y of [3, 6]) for (const s of [-1.7, 1.7]) p.box(3.4, 0.12, 0.12, C.metal, [0, y, s]).box(0.12, 0.12, 3.4, C.metal, [s, y, 0])
  p.cyl(2.8, 2.8, 3.2, C.trim, [0, 10.9, 0], undefined, 24).cyl(2.95, 2.95, 0.2, C.red, [0, 9.4, 0], undefined, 24).add(new ConeGeometry(3.1, 1.6, 24), C.red, [0, 13.3, 0]).ball(0.22, C.yellow, [0, 14.2, 0])
  const g = new Group()
  // The name is on both the side facing your yard and the side facing the street.
  const name = buildSign(4.25, 1.4, 1024, lettering(['Middling'], C.red), new CylinderGeometry(2.83, 2.83, 1.4, 24, 1, true, -0.75, 1.5))
  name.position.y = 11
  // One towards the shops, one towards your street, far enough apart not to run together.
  name.rotation.y = 2.5
  const west = name.clone()
  west.rotation.y = -2
  g.add(p.build(), name, west)
  g.position.set(130, 0, 60)
  g.scale.setScalar(2.4)
  return g
}
