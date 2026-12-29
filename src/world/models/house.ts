import { ExtrudeGeometry, type Mesh, Shape } from 'three'
import { C } from '../palette'
import { Parts } from '../toon'

/** Triangle prism for a gable roof: `w` wide, `h` tall, `d` deep, centred, base at y = 0. */
export function gable(w: number, h: number, d: number): ExtrudeGeometry {
  const s = new Shape()
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath()
  const g = new ExtrudeGeometry(s, { depth: d, bevelEnabled: false })
  g.translate(0, 0, -d / 2)
  return g
}

/** Two-storey family house, 7 x 5.4 m, front door facing +z. */
export function buildHouse(wall: string, roof: string): Mesh {
  const p = new Parts()
  p.box(7, 4.6, 5.4, wall, [0, 2.3, 0])
  p.add(gable(7.2, 2.1, 5.3), wall, [0, 4.6, 0])
  const slope = Math.atan2(2.1, 3.6)
  for (const side of [-1, 1]) p.box(4.55, 0.18, 6.2, roof, [side * 1.88, 5.75, 0], [0, 0, -side * slope])
  p.box(0.7, 1.5, 0.7, C.red, [2.2, 6.3, -1]).box(0.85, 0.18, 0.85, C.trim, [2.2, 7.08, -1])
  const window = (x: number, y: number, z: number, turn = 0) => {
    const along = turn ? [0.12, 1.2, 1.4] : [1.4, 1.2, 0.12]
    const inner = turn ? [0.16, 0.92, 1.12] : [1.12, 0.92, 0.16]
    p.box(along[0]!, along[1]!, along[2]!, C.trim, [x, y, z])
    p.box(inner[0]!, inner[1]!, inner[2]!, C.window, [x, y, z])
    p.box(turn ? 0.2 : 0.07, 0.92, turn ? 0.07 : 0.2, C.trim, [x, y, z])
    p.box(turn ? 0.2 : 1.12, 0.07, turn ? 1.12 : 0.2, C.trim, [x, y, z])
    p.box(turn ? 0.3 : 1.6, 0.1, turn ? 1.6 : 0.3, C.trim, [x, y - 0.65, z])
  }
  window(-2.1, 3.4, 2.7); window(0, 3.4, 2.7); window(2.1, 3.4, 2.7); window(1.9, 1.45, 2.7)
  window(-3.5, 3.4, 0, 1); window(-3.5, 1.45, 0, 1); window(3.5, 3.4, 0, 1); window(3.5, 1.45, 0, 1)
  window(-1.6, 3.4, -2.7); window(1.6, 3.4, -2.7); window(1.6, 1.45, -2.7)
  p.box(1.35, 2.35, 0.1, C.trim, [-1.3, 1.17, 2.72]).box(1.1, 2.15, 0.14, roof, [-1.3, 1.08, 2.74])
  p.ball(0.06, C.yellow, [-0.9, 1.1, 2.85], 1)
  p.box(1.9, 0.18, 1.1, C.kerb, [-1.3, 0.09, 3.2]).box(1.9, 0.12, 1.2, roof, [-1.3, 2.62, 3.2], [0.12, 0, 0])
  for (const x of [-2.15, -0.45]) p.cyl(0.05, 0.05, 2.5, C.trim, [x, 1.35, 3.65], undefined, 8)
  return p.build()
}
