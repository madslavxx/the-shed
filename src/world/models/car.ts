import { ExtrudeGeometry, type Mesh, Shape } from 'three'
import { C } from '../palette'
import { Parts } from '../toon'

const slab = (points: [number, number][], width: number, bevel = 0.05) => {
  const s = new Shape()
  points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)))
  const g = new ExtrudeGeometry(s, { depth: width - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1 })
  g.translate(0, 0, -(width - bevel * 2) / 2)
  return g
}

/** A small hatchback, 3.8 m long, pointing along +x, wheels on y = 0. */
export function buildCar(color: string): Mesh {
  const p = new Parts()
  p.add(slab([[-1.85, 0.38], [1.85, 0.38], [1.88, 0.72], [1.7, 0.88], [0.85, 0.98], [-1.82, 1.0], [-1.9, 0.7]], 1.62), color, [0, 0, 0])
  p.add(slab([[-1.62, 1.0], [0.9, 0.98], [0.28, 1.5], [-1.25, 1.52]], 1.4), color, [0, 0, 0])
  for (const z of [-0.715, 0.715]) {
    p.add(slab([[-1.38, 1.06], [-0.55, 1.06], [-0.55, 1.42], [-1.14, 1.43]], 0.05, 0.01), C.glass, [0, 0, z])
    p.add(slab([[-0.45, 1.06], [0.62, 1.05], [0.2, 1.41], [-0.45, 1.42]], 0.05, 0.01), C.glass, [0, 0, z])
    p.box(0.2, 0.05, 0.05, C.black, [-0.55, 0.86, z * 1.16])
    p.box(0.03, 0.52, 0.04, color, [0.62, 0.7, z * 1.15])
    p.box(0.14, 0.12, 0.16, color, [0.72, 1.06, z * 1.2])
  }
  p.box(0.06, 0.52, 1.18, C.glass, [0.64, 1.25, 0], [0, 0, 0.87])
  p.box(0.06, 0.42, 1.18, C.glass, [-1.5, 1.27, 0], [0, 0, -0.6])
  for (const z of [-0.55, 0.55]) {
    p.cyl(0.13, 0.13, 0.08, C.window, [1.86, 0.7, z], [0, 0, Math.PI / 2], 12)
    p.box(0.06, 0.2, 0.26, C.red, [-1.9, 0.76, z])
  }
  p.box(0.14, 0.16, 1.66, C.metal, [1.9, 0.44, 0])
  p.box(0.14, 0.16, 1.66, C.metal, [-1.9, 0.44, 0])
  p.box(0.05, 0.13, 0.42, C.trim, [-1.98, 0.47, 0])
  for (const x of [-1.18, 1.18]) {
    for (const z of [-0.74, 0.74]) {
      p.cyl(0.34, 0.34, 0.22, C.black, [x, 0.34, z], [Math.PI / 2, 0, 0], 16)
      p.cyl(0.18, 0.18, 0.24, C.metal, [x, 0.34, z], [Math.PI / 2, 0, 0], 8)
    }
  }
  return p.build()
}
