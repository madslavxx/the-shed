import type { Object3D } from 'three'
import { C } from '../palette'
import type { Parts } from '../toon'
import { FORECOURT, PUMPS } from '../townMap'
import { buildSign, lettering } from './sign'

const X = 114

/** Two pumps, a roof, a kiosk nobody has seen inside, and a bench for waiting on. */
export function addGasStation(p: Parts): Object3D[] {
  const { minX, maxX, minZ } = FORECOURT
  p.box(maxX - minX, 0.03, 13.98 - minZ, '#9aa0c4', [X, 0.012, (minZ + 13.98) / 2])
  for (let i = 0; i < 4; i++) p.box(2.2, 0.012, 0.12, C.yellow, [107 + i * 4.6, 0.032, 10.6])
  // Kiosk
  p.box(17, 3.2, 5, C.trim, [X, 1.6, -0.8]).box(17.4, 0.6, 5.4, C.red, [X, 3.4, -0.8]).box(17.2, 0.4, 0.06, C.cyan, [X, 0.4, 1.74])
  p.box(1.3, 2.3, 0.1, C.red, [X - 5, 1.15, 1.74]).box(0.95, 1.3, 0.14, C.glass, [X - 5, 1.45, 1.75])
  for (const x of [X - 1, X + 3.2]) p.box(3.4, 1.5, 0.1, C.red, [x, 1.55, 1.74]).box(3.2, 1.3, 0.14, C.glass, [x, 1.55, 1.75])
  p.box(1.5, 1.7, 0.7, C.cyan, [X + 7, 0.85, 2]).box(1.3, 0.7, 0.1, C.trim, [X + 7, 1.2, 2.33]).box(1.3, 0.5, 0.1, C.window, [X + 7, 0.5, 2.33])
  // Canopy
  for (const x of [108, 120]) for (const z of [4.2, 7.2]) p.cyl(0.13, 0.13, 4.3, C.trim, [x, 2.15, z], undefined, 10)
  p.box(16, 0.7, 6, C.red, [X, 4.6, 5.7]).box(16.2, 0.18, 6.2, C.yellow, [X, 4.35, 5.7]).box(15, 0.04, 5, C.trim, [X, 4.24, 5.7])
  for (const { x, z } of PUMPS) {
    p.box(2.2, 0.16, 1, C.kerb, [x, 0.08, z]).box(0.85, 1.5, 0.55, C.yellow, [x, 0.9, z]).box(0.65, 0.45, 0.6, C.black, [x, 1.35, z]).box(0.9, 0.3, 0.6, C.red, [x, 1.78, z])
    p.box(0.1, 0.3, 0.2, C.black, [x + 0.48, 1, z + 0.08]).cyl(0.025, 0.025, 0.9, C.black, [x + 0.55, 0.65, z + 0.1], [0, 0, 0.15], 6)
  }
  // Somewhere to wait: a bench, a bin, an air hose and an ice box.
  p.box(1.9, 0.08, 0.45, C.wood, [120.8, 0.48, 9.7]).box(1.9, 0.5, 0.07, C.wood, [120.8, 0.82, 9.48], [-0.12, 0, 0])
  for (const x of [120, 121.6]) p.box(0.08, 0.46, 0.4, C.metal, [x, 0.23, 9.7])
  p.cyl(0.26, 0.22, 0.8, C.leaf, [122.6, 0.4, 10], undefined, 12).cyl(0.29, 0.29, 0.06, C.metal, [122.6, 0.83, 10], undefined, 12)
  // The tall sign by the road
  p.box(0.22, 5.2, 0.22, C.metal, [105.3, 2.6, 11]).box(2.2, 2.3, 0.3, C.red, [105.3, 5.6, 11])

  const sign = (text: string[], w: number, h: number, pos: [number, number, number], color: string, back?: string, turn = 0) => {
    const s = buildSign(w, h, 512, lettering(text, color, back))
    s.position.set(...pos)
    s.rotation.y = turn
    return s
  }
  return [
    sign(['Gas', '$ yes'], 2, 2.1, [105.3, 5.6, 11.17], C.yellow), sign(['Gas', '$ yes'], 2, 2.1, [105.3, 5.6, 10.83], C.yellow, undefined, Math.PI),
    sign(['Gas and nearly gas'], 9, 0.56, [X, 4.62, 8.72], C.trim), sign(['Safe trade spot', 'as seen on the news'], 2.6, 0.8, [X + 3.2, 2.72, 1.8], C.black, C.yellow),
    sign(['Ice', 'probably'], 1.1, 0.6, [X + 7, 1.2, 2.4], C.roof),
  ]
}
