import { ExtrudeGeometry, type Mesh, Shape, SphereGeometry, TorusGeometry, TubeGeometry, CatmullRomCurve3, Vector3 } from 'three'
import { C } from '../palette'
import { Parts, type V3 } from '../toon'
import { BULK } from './bulk'
import { MODELS2 } from './items2'

const H = Math.PI / 2

const egg = (r: number, sx: number, sy: number, sz: number) => {
  const g = new SphereGeometry(r, 14, 10)
  g.scale(sx, sy, sz)
  return g
}

/** Every model stands on y = 0 and faces +z. */
const MODELS: Record<string, (p: Parts) => Parts> = {
  chair3: p => {
    p.box(0.52, 0.07, 0.5, C.wood, [0, 0.46, 0], [0.05, 0, 0.09])
    p.box(0.52, 0.12, 0.05, C.wood2, [-0.03, 0.98, -0.23], [0.05, 0, 0.09]).box(0.5, 0.09, 0.05, C.wood2, [-0.015, 0.76, -0.23], [0.05, 0, 0.09])
    for (const [x, z] of [[-0.21, 0.2], [0.21, -0.2], [-0.21, -0.2]] as const) p.cyl(0.03, 0.025, 0.46, C.wood2, [x, 0.23, z], undefined, 7)
    for (const x of [-0.24, 0.21]) p.cyl(0.026, 0.026, 0.58, C.wood2, [x, 0.77, -0.23], [0.05, 0, 0.09], 7)
    return p.cyl(0.031, 0.02, 0.09, C.trim, [0.215, 0.42, 0.19], [0.1, 0, 0.2], 6)
  },
  shoe: p => {
    const s = new Shape()
    ;([[-0.15, 0], [0.17, 0], [0.18, 0.05], [0.09, 0.085], [0.0, 0.15], [-0.04, 0.16], [-0.14, 0.17], [-0.155, 0.06]] as const)
      .forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)))
    const g = new ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.015, bevelSegments: 1 })
    g.translate(0, 0.03, -0.045)
    p.add(g, C.red, [0, 0, 0]).box(0.35, 0.045, 0.135, C.trim, [0.01, 0.0225, 0]).box(0.07, 0.03, 0.09, C.trim, [0.125, 0.105, 0], [0, 0, -0.5])
    for (let i = 0; i < 3; i++) p.box(0.018, 0.012, 0.09, C.trim, [0.07 - i * 0.032, 0.137 + i * 0.022, 0], [0, 0, -0.65])
    return p.box(0.11, 0.03, 0.128, C.cyan, [-0.06, 0.11, 0], [0, 0, 0.5])
  },
  tv: p => {
    p.box(0.72, 0.52, 0.42, C.wood2, [0, 0.33, -0.02]).box(0.5, 0.4, 0.06, C.black, [-0.08, 0.34, 0.19]).box(0.44, 0.34, 0.03, '#59637a', [-0.08, 0.34, 0.215])
    p.cyl(0.035, 0.035, 0.05, C.yellow, [0.265, 0.46, 0.2], [H, 0, 0], 10).cyl(0.035, 0.035, 0.05, C.metal, [0.265, 0.36, 0.2], [H, 0, 0], 10)
    for (let i = 0; i < 4; i++) p.box(0.1, 0.012, 0.02, C.black, [0.265, 0.27 - i * 0.03, 0.195])
    for (const x of [-0.27, 0.27]) p.cyl(0.02, 0.03, 0.08, C.black, [x, 0.04, 0.05], undefined, 6)
    return p.cyl(0.008, 0.008, 0.42, C.metal, [-0.11, 0.76, -0.05], [0, 0, 0.5], 5).cyl(0.008, 0.008, 0.42, C.metal, [0.11, 0.76, -0.05], [0, 0, -0.5], 5)
      .ball(0.05, C.black, [0, 0.6, -0.05], 1)
  },
  bike: p => {
    const tube = (a: V3, b: V3, r: number, color: string) => {
      const from = new Vector3(...a); const to = new Vector3(...b)
      p.add(new TubeGeometry(new CatmullRomCurve3([from, to]), 1, r, 7), color, [0, 0, 0])
    }
    for (const x of [-0.34, 0.34]) p.add(new TorusGeometry(0.19, 0.032, 7, 18), C.black, [x, 0.222, 0]).cyl(0.03, 0.03, 0.09, C.metal, [x, 0.222, 0], [H, 0, 0], 8)
    tube([-0.34, 0.22, 0], [-0.1, 0.5, 0], 0.022, C.pink); tube([-0.1, 0.5, 0], [0.24, 0.52, 0], 0.024, C.pink)
    tube([-0.34, 0.22, 0], [-0.02, 0.24, 0], 0.02, C.pink); tube([-0.02, 0.24, 0], [0.24, 0.5, 0], 0.024, C.pink)
    tube([-0.02, 0.24, 0], [-0.13, 0.6, 0], 0.022, C.pink); tube([0.34, 0.22, 0], [0.22, 0.68, 0], 0.022, C.metal)
    tube([0.22, 0.68, -0.21], [0.22, 0.68, 0.21], 0.018, C.metal)
    for (const z of [-0.2, 0.2]) p.cyl(0.028, 0.028, 0.1, C.yellow, [0.22, 0.68, z], [H, 0, 0], 8).cyl(0, 0.018, 0.16, C.purple, [0.2, 0.61, z * 1.3], [Math.PI, 0, 0], 4)
    return p.box(0.22, 0.05, 0.12, C.yellow, [-0.14, 0.62, 0], [0, 0, 0.08]).cyl(0.06, 0.06, 0.03, C.yellow, [-0.02, 0.24, 0], [H, 0, 0], 9)
  },
  tote: p => p.box(0.62, 0.38, 0.42, '#5a6fd0', [0, 0.2, 0]).box(0.68, 0.07, 0.48, C.yellow, [0, 0.42, 0])
    .box(0.09, 0.46, 0.44, C.metal, [0.14, 0.23, 0.006], [0, 0, 0.02]).box(0.26, 0.17, 0.02, C.trim, [-0.13, 0.22, 0.215], [0, 0, -0.06])
    .box(0.05, 0.07, 0.025, C.red, [-0.13, 0.235, 0.22]).box(0.05, 0.022, 0.025, C.red, [-0.13, 0.175, 0.22]),
  bench: p => {
    p.box(0.32, 0.1, 1.1, C.red, [0, 0.47, 0.1]).box(0.1, 0.08, 1.2, C.metal, [0, 0.39, 0.05])
    for (const z of [-0.45, 0.55]) p.box(0.5, 0.06, 0.07, C.black, [0, 0.03, z]).box(0.08, 0.36, 0.08, C.metal, [0, 0.22, z])
    for (const x of [-0.36, 0.36]) p.box(0.06, 1.0, 0.06, C.metal, [x, 0.5, -0.5]).box(0.06, 0.05, 0.14, C.black, [x, 1.0, -0.46])
    p.box(0.76, 0.06, 0.06, C.metal, [0, 0.3, -0.5]).cyl(0.018, 0.018, 1.5, C.metal, [0, 1.05, -0.44], [0, 0, H], 8)
    for (const x of [-0.62, 0.62]) p.cyl(0.19, 0.19, 0.07, C.purple, [x, 1.05, -0.44], [0, 0, H], 14)
    return p.cyl(0.02, 0.02, 0.12, C.yellow, [0.09, 0.42, 0.55], [0, 0, H], 6)
  },
  console: p => p.box(0.36, 0.09, 0.26, '#7d86a8', [0, 0.05, 0]).box(0.3, 0.02, 0.1, C.black, [0, 0.1, 0.05])
    .box(0.05, 0.02, 0.03, C.red, [-0.12, 0.06, 0.133]).box(0.05, 0.02, 0.03, C.red, [-0.05, 0.06, 0.133])
    .box(0.24, 0.05, 0.17, C.leaf, [0.01, 0.135, -0.02], [0, 0.25, 0]).box(0.225, 0.034, 0.155, C.trim, [0.02, 0.135, -0.016], [0, 0.25, 0])
    .box(0.14, 0.035, 0.07, C.metal, [0.08, 0.02, 0.2], [0, 0.3, 0]).ball(0.014, C.red, [0.12, 0.045, 0.19], 1),
  lamp: p => {
    p.cyl(0.15, 0.17, 0.04, C.wood2, [0, 0.02, 0], undefined, 14)
    p.add(egg(0.17, 0.85, 0.8, 1.15), C.trim, [0, 0.21, -0.02]).add(egg(0.07, 0.6, 0.5, 1.3), C.trim, [0, 0.26, -0.2], [0.5, 0, 0])
    for (const x of [-0.14, 0.14]) p.add(egg(0.11, 0.25, 0.6, 1.1), '#e8ecf5', [x, 0.22, -0.04])
    p.cyl(0.036, 0.055, 0.34, C.trim, [0, 0.42, 0.1], [0.12, 0, 0], 10).ball(0.062, C.trim, [0, 0.61, 0.135])
    p.cyl(0, 0.032, 0.11, '#ff9a1f', [0, 0.6, 0.23], [H, 0, 0], 8)
    for (const x of [-0.045, 0.045]) p.ball(0.012, C.black, [x, 0.63, 0.175], 1)
    return p.cyl(0.1, 0.17, 0.17, C.window, [0, 0.77, 0.12], [0.08, 0, 0], 14)
  },
  cables: p => {
    p.box(0.34, 0.19, 0.26, C.card, [0, 0.095, 0]).box(0.3, 0.02, 0.22, C.dark, [0, 0.185, 0])
    p.box(0.34, 0.015, 0.1, C.card, [0, 0.2, 0.17], [0.6, 0, 0]).box(0.34, 0.015, 0.1, C.card, [0, 0.2, -0.17], [-0.6, 0, 0])
    const loop = (color: string, pts: V3[]) => p.add(new TubeGeometry(new CatmullRomCurve3(pts.map(v => new Vector3(...v))), 24, 0.013, 6), color, [0, 0, 0])
    loop(C.black, [[-0.1, 0.18, 0], [-0.05, 0.29, 0.05], [0.06, 0.24, -0.04], [0.02, 0.2, 0.06], [-0.08, 0.26, 0.02]])
    loop(C.cyan, [[0.11, 0.18, 0.04], [0.04, 0.27, 0.02], [0.0, 0.22, -0.08], [0.1, 0.28, -0.05], [0.19, 0.14, 0.03], [0.21, 0.02, 0.06]])
    loop(C.red, [[0, 0.18, 0.05], [0.09, 0.25, 0.08], [0.02, 0.29, 0], [-0.1, 0.22, -0.06]])
    return p.box(0.035, 0.025, 0.05, C.trim, [0.21, 0.02, 0.07])
  },
  breadmaker: p => p.box(0.36, 0.32, 0.28, C.trim, [0, 0.18, 0]).box(0.38, 0.05, 0.3, '#d8d0f0', [0, 0.365, 0]).box(0.18, 0.015, 0.14, C.glass, [0.03, 0.395, 0])
    .add(egg(0.07, 1.3, 0.45, 0.9), C.wood, [0.03, 0.4, 0]).box(0.14, 0.05, 0.02, '#8fd9a8', [-0.06, 0.27, 0.145]).cyl(0.022, 0.022, 0.03, C.red, [0.1, 0.27, 0.145], [H, 0, 0], 10)
    .box(0.05, 0.02, 0.03, C.black, [-0.17, 0.01, 0.11]).box(0.05, 0.02, 0.03, C.black, [0.15, 0.01, 0.11]).box(0.16, 0.03, 0.015, C.wood2, [0, 0.11, 0.142]),
}

export function buildItem(model: string): Mesh {
  const make = MODELS[model] ?? MODELS2[model] ?? BULK[model]
  if (!make) throw new Error(`Unknown item model: ${model}`)
  return make(new Parts()).build()
}
