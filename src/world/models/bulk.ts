import { Box3, CatmullRomCurve3, ExtrudeGeometry, Group, Mesh, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector3 } from 'three'
import { C } from '../palette'
import { Parts, type V3 } from '../toon'

const H = Math.PI / 2
const blob = (r: number, sx: number, sy: number, sz: number) => { const g = new SphereGeometry(r, 12, 8); g.scale(sx, sy, sz); return g }
const ring = (r: number, tube: number, sides = 20, arc = Math.PI * 2) => new TorusGeometry(r, tube, 6, sides, arc)
const tube = (r: number, ...pts: V3[]) => new TubeGeometry(new CatmullRomCurve3(pts.map(v => new Vector3(...v))), pts.length * 6, r, 6)
const flat = (depth: number, ...pts: [number, number][]) => {
  const s = new Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)))
  const g = new ExtrudeGeometry(s, { depth, bevelEnabled: false }); g.translate(0, 0, -depth / 2)
  return g
}
const LILAC = '#c9b3ff'
const JADE = '#4fc78a'
const SHARK = '#7d95b8'

/** What AliExcess sends. Every model stands on y = 0 and faces +z. */
export const BULK: Record<string, (p: Parts) => Parts> = {
  fan: p => {
    p.cyl(0.026, 0.034, 0.17, C.pink, [0, 0.085, 0], undefined, 12).cyl(0.04, 0.04, 0.05, C.pink, [0, 0.24, -0.02], [H, 0, 0], 12)
    p.add(ring(0.082, 0.011), C.trim, [0, 0.24, 0.02]).add(ring(0.045, 0.005), C.trim, [0, 0.24, 0.036])
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4; p.box(0.062, 0.036, 0.008, C.cyan, [Math.cos(a) * 0.04, 0.24 + Math.sin(a) * 0.04, 0.012], [0.35, 0, a]) }
    return p.ball(0.016, C.yellow, [0, 0.24, 0.022], 1).box(0.018, 0.026, 0.014, C.trim, [0, 0.12, 0.03])
  },
  phoneCase: p => {
    p.box(0.13, 0.25, 0.014, C.purple, [0, 0.13, 0], [-0.16, 0, 0])
    for (const x of [-0.064, 0.064]) p.box(0.012, 0.262, 0.032, '#9a68ff', [x, 0.13, 0.008], [-0.16, 0, 0])
    for (const [x, y] of [[-0.03, 0.2], [0.03, 0.17], [-0.02, 0.1], [0.035, 0.06], [0, 0.135]] as const) p.cyl(0.013, 0.013, 0.01, C.black, [x, y, 0.012 - (y - 0.13) * 0.16], [H - 0.16, 0, 0], 12)
    return p.box(0.05, 0.05, 0.05, C.dark, [0, 0.03, -0.045], [0.5, 0, 0])
  },
  stickerWatch: p => {
    p.cyl(0.05, 0.06, 0.05, '#efe6f8', [0, 0.025, 0], undefined, 16).add(ring(0.062, 0.017), C.black, [0, 0.13, -0.03], [0, H, 0])
    p.box(0.1, 0.12, 0.03, C.metal, [0, 0.14, 0.045]).box(0.084, 0.104, 0.012, C.black, [0, 0.14, 0.061]).cyl(0.01, 0.01, 0.02, C.metal, [0.058, 0.15, 0.045], [0, 0, H], 8)
    // The time, peeling at one corner.
    return p.box(0.07, 0.07, 0.004, C.trim, [-0.004, 0.142, 0.071], [0, 0, 0.09]).box(0.05, 0.014, 0.004, C.red, [-0.004, 0.152, 0.076], [0, 0, 0.09]).box(0.034, 0.01, 0.004, C.black, [-0.004, 0.128, 0.076], [0, 0, 0.09])
      .box(0.022, 0.022, 0.004, '#ddd3ea', [0.034, 0.108, 0.082], [0.5, -0.5, 0.09])
  },
  earbuds: p => {
    p.add(blob(0.1, 1, 0.42, 0.75), C.trim, [0, 0.042, 0]).box(0.13, 0.012, 0.09, C.dark, [0, 0.082, 0]).box(0.17, 0.11, 0.02, C.trim, [0, 0.13, -0.066], [-0.25, 0, 0])
    for (const x of [-0.034, 0.034]) p.ball(0.027, C.cyan, [x, 0.106, 0.005]).cyl(0.009, 0.011, 0.06, C.cyan, [x - 0.012, 0.085, 0.034], [0.5, 0, 0.12], 8).cyl(0.009, 0.013, 0.016, C.black, [x + 0.022, 0.112, 0.016], [0, 0, -H], 8)
    return p.ball(0.008, C.leaf2, [0, 0.045, 0.076], 1)
  },
  postureStrap: p => {
    p.box(0.1, 0.17, 0.025, C.black, [0, 0.19, -0.05]).box(0.06, 0.09, 0.012, C.yellow, [0, 0.2, -0.066])
    for (const x of [-1, 1]) p.add(tube(0.018, [x * 0.035, 0.27, -0.05], [x * 0.11, 0.29, 0.03], [x * 0.14, 0.18, 0.06], [x * 0.11, 0.08, 0.02], [x * 0.035, 0.11, -0.05]), C.red, [0, 0, 0])
    p.box(0.045, 0.035, 0.03, C.metal, [-0.142, 0.18, 0.063]).box(0.045, 0.035, 0.03, C.metal, [0.142, 0.18, 0.063])
    return p.cyl(0.03, 0.055, 0.14, C.wood, [0, 0.07, -0.05], undefined, 10)
  },
  sunsetLamp: p => {
    p.cyl(0.075, 0.085, 0.025, C.black, [0, 0.013, 0], undefined, 16).cyl(0.011, 0.011, 0.28, C.black, [0, 0.15, -0.03], undefined, 8)
    p.cyl(0.042, 0.048, 0.11, C.black, [0, 0.31, 0], [H - 0.2, 0, 0], 14).add(blob(0.042, 1, 1, 0.55), '#ff8a1f', [0, 0.321, 0.055], [-0.2, 0, 0])
    return p.add(ring(0.046, 0.007), C.metal, [0, 0.321, 0.053], [-0.2, 0, 0]).add(tube(0.007, [0, 0.02, -0.08], [0.08, 0.01, -0.13], [0.16, 0.01, -0.06], [0.2, 0.01, 0.03]), C.cord, [0, 0, 0])
  },
  ledStrip: p => {
    p.add(ring(0.09, 0.016, 24), C.trim, [0, 0.016, 0], [H, 0, 0]).add(ring(0.055, 0.014, 20), C.trim, [0, 0.03, 0], [H, 0, 0])
    p.add(tube(0.013, [0.09, 0.016, 0], [0.13, 0.03, 0.06], [0.1, 0.08, 0.12], [0.16, 0.13, 0.12]), C.trim, [0, 0, 0])
    for (let i = 0; i < 9; i++) { const a = i * 0.698; p.ball(0.013, C.red, [Math.cos(a) * 0.09, 0.034, Math.sin(a) * 0.09], 1) }
    return p.box(0.055, 0.03, 0.04, C.black, [-0.13, 0.016, 0.07], [0, 0.5, 0]).box(0.02, 0.012, 0.014, C.red, [-0.13, 0.034, 0.07], [0, 0.5, 0])
  },
  massager: p => {
    p.add(ring(0.23, 0.095, 22, 4.4), LILAC, [0, 0.1, 0], [-H, 0, -0.63])
    for (const x of [-1, 1]) p.ball(0.098, LILAC, [x * 0.187, 0.1, 0.136]).ball(0.05, C.pink, [x * 0.1, 0.17, -0.14]).ball(0.05, C.pink, [x * 0.16, 0.15, -0.02])
    // It is cross.
    for (const x of [-1, 1]) p.box(0.055, 0.014, 0.016, C.black, [x * 0.187, 0.15, 0.222], [0, 0, x * 0.5]).ball(0.016, C.black, [x * 0.187, 0.115, 0.228], 1)
    return p.box(0.1, 0.03, 0.06, C.black, [0, 0.2, -0.23], [0.1, 0, 0]).ball(0.014, C.red, [0.025, 0.222, -0.225], 1).ball(0.014, C.red, [-0.025, 0.222, -0.225], 1)
  },
  bottleBlender: p => {
    p.cyl(0.055, 0.062, 0.12, C.pink, [0, 0.06, 0], undefined, 16).cyl(0.056, 0.05, 0.18, '#ffd3e4', [0, 0.215, 0], undefined, 16).cyl(0.058, 0.058, 0.035, C.trim, [0, 0.322, 0], undefined, 16)
    p.add(ring(0.032, 0.008, 14), C.trim, [0, 0.36, 0]).cyl(0.018, 0.018, 0.012, C.trim, [0, 0.07, 0.06], [H, 0, 0], 12)
    for (const y of [0.18, 0.225, 0.27]) p.box(0.028, 0.006, 0.008, C.red, [0.02, y, 0.053])
    return p.box(0.05, 0.012, 0.012, C.metal, [0, 0.13, 0.054], [0, 0, 0.5]).box(0.05, 0.012, 0.012, C.metal, [0, 0.13, 0.058], [0, 0, -0.5])
  },
  catBed: p => {
    p.add(blob(0.4, 1, 0.62, 1.05), SHARK, [0, 0.24, -0.06]).add(blob(0.27, 1, 0.58, 0.5), C.red, [0, 0.25, 0.24]).add(ring(0.24, 0.035, 22), C.trim, [0, 0.25, 0.33])
    for (let i = 0; i < 7; i++) { const a = 0.35 + i * 0.41; p.cyl(0, 0.032, 0.075, C.trim, [Math.cos(a) * 0.205, 0.25 + Math.sin(a) * 0.205, 0.36], [0, 0, a + H], 4) }
    p.add(flat(0.05, [-0.14, 0], [0.12, 0], [-0.1, 0.24]), SHARK, [0, 0.44, -0.12], [0, H, 0])
    for (const x of [-1, 1]) p.ball(0.042, C.trim, [x * 0.22, 0.4, 0.17]).ball(0.022, C.black, [x * 0.23, 0.405, 0.205], 1).add(flat(0.05, [0, 0], [0.2, -0.08], [0.02, 0.14]), SHARK, [x * 0.36, 0.16, -0.05], [0, x > 0 ? 0 : Math.PI, 0])
    return p
  },
  timeBottle: p => {
    p.cyl(0.058, 0.062, 0.25, C.cyan, [0, 0.125, 0], undefined, 16).cyl(0.03, 0.058, 0.04, C.cyan, [0, 0.27, 0], undefined, 16).cyl(0.034, 0.034, 0.045, C.black, [0, 0.312, 0], undefined, 12)
    p.add(ring(0.03, 0.007, 14), C.black, [0, 0.35, 0])
    for (let i = 0; i < 5; i++) p.box(0.05 - i * 0.006, 0.01, 0.008, i < 3 ? C.trim : C.red, [0, 0.21 - i * 0.04, 0.0605])
    // Not angry.
    return p.add(ring(0.016, 0.004, 10, Math.PI), C.black, [0, 0.015, 0.063])
  },
  projector: p => {
    p.box(0.44, 0.19, 0.34, C.trim, [0, 0.13, 0]).box(0.46, 0.035, 0.36, '#d8d0ea', [0, 0.225, 0]).cyl(0.075, 0.075, 0.06, C.black, [-0.1, 0.13, 0.18], [H, 0, 0], 18).add(blob(0.052, 1, 1, 0.4), '#7a6a3a', [-0.1, 0.13, 0.212])
    for (let i = 0; i < 4; i++) p.box(0.11, 0.012, 0.014, C.dark, [0.12, 0.08 + i * 0.03, 0.17])
    for (const x of [-0.17, 0.17]) for (const z of [-0.12, 0.12]) p.cyl(0.02, 0.02, 0.045, C.black, [x, 0.0225, z], undefined, 8)
    return p.cyl(0.03, 0.03, 0.02, C.purple, [0.1, 0.247, 0.03], undefined, 14).box(0.05, 0.012, 0.02, C.red, [-0.08, 0.246, 0.08]).add(tube(0.012, [0.2, 0.1, -0.16], [0.28, 0.02, -0.2], [0.34, 0.015, -0.06]), C.black, [0, 0, 0])
  },
  faceRoller: p => {
    p.add(blob(0.055, 0.62, 1.05, 0.62), JADE, [0, 0.055, 0], [0, 0, H]).cyl(0.012, 0.015, 0.17, JADE, [0, 0.16, -0.05], [-0.3, 0, 0], 10).cyl(0.024, 0.024, 0.045, '#7fe0b0', [0, 0.255, -0.08], [0, 0, H], 12)
    for (const x of [-1, 1]) p.add(tube(0.006, [x * 0.062, 0.055, 0], [x * 0.064, 0.09, -0.015], [0, 0.1, -0.028]), C.yellow, [0, 0, 0])
    return p.box(0.02, 0.1, 0.014, C.wood2, [0, 0.05, -0.09], [0.35, 0, 0]).add(ring(0.018, 0.005, 10), C.yellow, [0, 0.235, -0.075], [H - 0.3, 0, 0])
  },
  frog: p => {
    p.add(blob(0.3, 1, 0.86, 0.92), C.leaf2, [0, 0.25, 0]).add(blob(0.22, 1, 0.92, 0.5), '#c9f5a8', [0, 0.21, 0.175])
    for (const x of [-1, 1]) {
      p.ball(0.1, C.leaf2, [x * 0.15, 0.5, 0.05]).ball(0.066, C.trim, [x * 0.155, 0.515, 0.103]).ball(0.032, C.black, [x * 0.15, 0.51, 0.155], 1)
      p.add(blob(0.1, 1.25, 0.6, 1.5), C.leaf, [x * 0.25, 0.07, 0.16]).add(blob(0.05, 0.9, 2, 0.9), C.leaf, [x * 0.27, 0.22, 0.13], [0.3, 0, x * 0.3]).add(blob(0.03, 1.4, 0.8, 0.5), C.pink, [x * 0.19, 0.35, 0.215])
    }
    return p.add(ring(0.12, 0.011, 16, Math.PI), C.black, [0, 0.4, 0.232], [0.35, 0, Math.PI])
  },
  drone: p => {
    p.add(blob(0.07, 1, 0.55, 1.3), C.black, [0, 0.075, 0]).ball(0.026, C.glass, [0, 0.062, 0.082]).box(0.03, 0.012, 0.05, C.red, [0, 0.112, -0.01])
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      p.box(0.15, 0.014, 0.022, '#5b5170', [x * 0.085, 0.085, z * 0.085], [0, -x * z * 0.785, 0]).cyl(0.018, 0.018, 0.034, C.metal, [x * 0.14, 0.098, z * 0.14], undefined, 10)
      p.box(0.14, 0.006, 0.016, C.cyan, [x * 0.14, 0.12, z * 0.14], [0, 0.6 * x + 0.3 * z, 0]).ball(0.009, C.yellow, [x * 0.14, 0.126, z * 0.14], 1)
    }
    for (const x of [-0.055, 0.055]) p.box(0.012, 0.012, 0.16, C.black, [x, 0.006, 0]).box(0.01, 0.055, 0.01, C.black, [x, 0.035, 0])
    return p
  },
  chopper: p => {
    p.cyl(0.095, 0.085, 0.12, '#d6f7ff', [0, 0.06, 0], undefined, 18).cyl(0.1, 0.1, 0.035, C.leaf2, [0, 0.135, 0], undefined, 18).cyl(0.045, 0.055, 0.05, C.leaf2, [0, 0.176, 0], undefined, 14)
    p.box(0.11, 0.022, 0.03, C.trim, [0.03, 0.212, 0], [0, 0.4, 0])
    for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.3; p.box(0.026, 0.026, 0.026, i % 2 ? '#ff9a1f' : C.red, [Math.cos(a) * 0.083, 0.03 + (i % 3) * 0.022, Math.sin(a) * 0.083], [a, a, 0]) }
    return p.cyl(0.014, 0.014, 0.012, C.yellow, [0.02, 0.227, 0], undefined, 10)
  },
  orangeGlasses: p => {
    for (const x of [-1, 1]) {
      p.add(ring(0.045, 0.009, 18), C.black, [x * 0.06, 0.055, 0.06]).cyl(0.043, 0.043, 0.006, '#ff9a1f', [x * 0.06, 0.055, 0.06], [H, 0, 0], 18)
      p.box(0.009, 0.012, 0.15, C.black, [x * 0.11, 0.07, -0.012], [0.12, 0, 0]).box(0.01, 0.035, 0.012, C.black, [x * 0.11, 0.046, -0.09], [-0.5, 0, 0])
    }
    return p.box(0.032, 0.012, 0.012, C.black, [0, 0.068, 0.06]).box(0.02, 0.008, 0.007, C.trim, [-0.072, 0.075, 0.0665], [0, 0, 0.7])
  },
  deskVacuum: p => {
    p.add(blob(0.1, 1, 0.8, 1.05), C.red, [0, 0.082, -0.01]).cyl(0.09, 0.098, 0.03, C.black, [0, 0.015, -0.01], undefined, 18).ball(0.045, C.black, [0, 0.075, 0.095])
    p.box(0.008, 0.012, 0.17, C.black, [0, 0.161, -0.02]).ball(0.013, C.trim, [-0.02, 0.092, 0.131], 1).ball(0.013, C.trim, [0.02, 0.092, 0.131], 1)
    for (const [x, y, z] of [[-0.055, 0.137, 0.02], [0.055, 0.137, 0.02], [-0.06, 0.128, -0.05], [0.06, 0.128, -0.05]] as const) p.add(blob(0.018, 1, 0.5, 1), C.black, [x, y, z])
    for (const x of [-1, 1]) p.add(tube(0.004, [x * 0.015, 0.11, 0.11], [x * 0.03, 0.15, 0.13], [x * 0.045, 0.16, 0.15]), C.black, [0, 0, 0])
    return p
  },
  metalWallet: p => {
    p.box(0.2, 0.13, 0.022, C.metal, [0, 0.07, 0], [-0.22, 0, 0]).box(0.17, 0.07, 0.006, C.cyan, [0.01, 0.13, -0.022], [-0.22, 0, 0.06]).box(0.06, 0.012, 0.004, C.trim, [-0.03, 0.148, -0.021], [-0.22, 0, 0.06])
    for (const [x, y] of [[-0.085, 0.022], [0.085, 0.022], [-0.085, 0.118], [0.085, 0.118]] as const) p.cyl(0.007, 0.007, 0.008, C.black, [x, y, 0.012 - (y - 0.07) * 0.22], [H - 0.22, 0, 0], 8)
    return p.box(0.026, 0.09, 0.01, '#d9e6ef', [0.03, 0.07, 0.013], [-0.22, 0, 0]).box(0.07, 0.03, 0.06, C.dark, [0, 0.02, -0.035])
  },
  ringLight: p => {
    const oval = ring(0.21, 0.032, 26); oval.scale(0.78, 1.12, 1)
    const glow = ring(0.21, 0.016, 26); glow.scale(0.78, 1.12, 1)
    p.add(oval, C.trim, [0.02, 0.8, 0], [0, 0, -0.12]).add(glow, C.window, [0.02, 0.8, 0.024], [0, 0, -0.12]).cyl(0.012, 0.012, 0.5, C.black, [0, 0.35, 0], undefined, 8)
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.52; p.cyl(0.01, 0.01, 0.3, C.black, [Math.cos(a) * 0.09, 0.115, Math.sin(a) * 0.09], [Math.sin(a) * -0.75, 0, Math.cos(a) * 0.75], 6).ball(0.018, C.black, [Math.cos(a) * 0.19, 0.016, Math.sin(a) * 0.19], 1) }
    return p.box(0.05, 0.03, 0.03, C.black, [0, 0.595, 0]).box(0.075, 0.13, 0.014, C.black, [0.02, 0.8, 0]).box(0.02, 0.12, 0.012, C.black, [0, 0.67, 0])
  },
}

/** A box as it is left by the door, with a smile that has been through a lot. */
export function buildBox(): Mesh {
  const p = new Parts().box(0.6, 0.42, 0.46, C.card, [0, 0.21, 0]).box(0.602, 0.008, 0.08, '#ffe9b8', [0, 0.422, 0]).box(0.1, 0.12, 0.008, '#ffe9b8', [0, 0.365, 0.2305]).box(0.1, 0.12, 0.008, '#ffe9b8', [0, 0.365, -0.2305])
  p.add(ring(0.1, 0.012, 14, 2.5), C.red, [-0.1, 0.19, 0.231], [0, 0, 3.55]).ball(0.016, C.red, [-0.155, 0.23, 0.232], 1).ball(0.016, C.red, [-0.05, 0.215, 0.232], 1)
  p.box(0.15, 0.1, 0.006, C.trim, [0.18, 0.13, 0.231], [0, 0, -0.08]).box(0.1, 0.012, 0.004, C.black, [0.18, 0.15, 0.2355], [0, 0, -0.08]).box(0.07, 0.012, 0.004, C.black, [0.17, 0.12, 0.2355], [0, 0, -0.08])
  return p.build()
}

/** An open carton, with up to six of what is in it showing. */
export function buildCarton(thing: Mesh, left: number): Group {
  const g = new Group()
  const p = new Parts().box(0.6, 0.03, 0.44, C.card, [0, 0.015, 0])
  for (const z of [-0.21, 0.21]) p.box(0.6, 0.3, 0.02, C.card, [0, 0.17, z]).box(0.58, 0.015, 0.16, '#ffd08a', [0, 0.33, z * 1.32], [z > 0 ? 0.5 : -0.5, 0, 0])
  for (const x of [-0.29, 0.29]) p.box(0.02, 0.3, 0.398, '#e59f48', [x, 0.17, 0]).box(0.13, 0.015, 0.38, '#ffd08a', [x * 1.21, 0.325, 0], [0, 0, x > 0 ? -0.6 : 0.6])
  g.add(p.build())
  const size = new Box3().setFromObject(thing).getSize(new Vector3())
  const n = Math.min(6, left)
  const across = Math.min(3, n)
  const deep = n > 3 ? 2 : 1
  const scale = Math.min(1, 0.52 / across / size.x, 0.36 / deep / size.z, 0.46 / size.y)
  // Small things sit on the ones underneath, so there is always something to see from above.
  const floor = Math.max(0.034, 0.3 - size.y * scale)
  for (let i = 0; i < n; i++) {
    const m = new Mesh(thing.geometry, thing.material)
    m.scale.setScalar(scale)
    m.position.set((i % 3 - (across - 1) / 2) * (0.54 / across), floor + (i % 2) * 0.03, deep === 1 ? 0 : i < 3 ? 0.095 : -0.095)
    m.rotation.y = ((i * 1.7) % 0.5) - 0.25
    m.layers.mask = thing.layers.mask
    g.add(m)
  }
  return g
}
