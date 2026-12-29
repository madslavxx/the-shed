import { CatmullRomCurve3, ConeGeometry, CylinderGeometry, Group, PlaneGeometry, TorusGeometry, TubeGeometry, Vector3 } from 'three'
import { CURB_SPOTS, HOUSE, STREET, YARD } from '../layout'
import { C } from '../palette'
import { Parts, type V3 } from '../toon'
import { buildCar } from './car'
import { buildHouse } from './house'
import { addTree, addTuft } from './plants'
import { buildSign, lettering } from './sign'

const H = Math.PI / 2
const spread = (i: number, step: number, range: number) => ((i * step) % range)

function ground(): Parts {
  const p = new Parts()
  p.add(new PlaneGeometry(260, 260), C.grass, [0, -0.02, 0], [-H, 0, 0])
  const mid = (STREET.near + STREET.far) / 2
  p.box(120, 0.02, STREET.far - STREET.near, C.road, [3, 0, mid])
  p.box(120, 0.03, 2, C.kerb, [3, 0.005, STREET.near - 1]).box(120, 0.03, 2, C.kerb, [3, 0.005, STREET.far + 1])
  for (let x = -57; x < 63; x += 5) p.box(2.4, 0.012, 0.16, C.trim, [x, 0.012, mid])
  // Stepping stones from the shed to the street, and the house's own path.
  for (let i = 0; i < 10; i++) p.cyl(0.46 + spread(i, 7, 5) * 0.02, 0.5, 0.05, C.path, [Math.sin(i * 1.4) * 0.22, 0, 3 + i * 0.98], [0, i, 0], 7)
  return p.box(1.5, 0.03, 1.4, C.path, [HOUSE.x - 1.3, 0, 11.4])
}

function fences(): Parts {
  const p = new Parts()
  const colour = (i: number) => (spread(i, 7, 5) < 3 ? C.fence : C.wood)
  const lean = (i: number) => (i % 13 === 4 ? 0.13 : (spread(i, 5, 7) - 3) * 0.008)
  let i = 0
  for (let x = YARD.left + 0.3; x < YARD.right; x += 0.62) if (++i % 17) p.box(0.5, 1.5 + spread(i, 3, 5) * 0.03, 0.07, colour(i), [x, 0.77, YARD.back], [0, 0, lean(i)])
  for (const x of [YARD.left, YARD.right]) for (let z = YARD.back + 0.3; z < YARD.front - 0.6; z += 0.62) p.box(0.07, 1.5 + spread(++i, 3, 5) * 0.03, 0.5, colour(i), [x, 0.77, z], [lean(i) * 0.5, 0, 0])
  for (let x = YARD.left + 0.3; x < -3.7; x += 0.62) p.box(0.5, 1.0 + spread(++i, 3, 5) * 0.03, 0.07, colour(i), [x, 0.52, 11.1], [0, 0, lean(i)])
  // Clipped hedges for the neighbours, who take things seriously.
  const hedge = (from: number, to: number, z: number) => {
    const n = Math.round((to - from) / 2.2)
    for (let k = 0; k < n; k++) p.box((to - from) / n - 0.03, 1.35 + (k % 3) * 0.05, 0.75, k % 2 ? C.leaf : C.leaf2, [from + ((k + 0.5) * (to - from)) / n, 0.68, z])
  }
  hedge(STREET.left - 1, YARD.left, 11.2); hedge(YARD.right, STREET.right + 1, 11.2); hedge(STREET.left - 1, STREET.right + 1, 22.4)
  // Road closed.
  for (const x of [STREET.left - 0.2, STREET.right + 0.2]) {
    for (let z = 12.2; z < 22; z += 2.4) {
      for (let k = 0; k < 6; k++) p.box(0.08, 0.3, 0.37, k % 2 ? C.trim : '#ff8a1f', [x, 0.95, z - 0.92 + k * 0.37])
      for (const e of [-0.9, 0.9]) p.box(0.4, 0.06, 0.08, C.black, [x, 0.03, z + e]).box(0.07, 0.8, 0.07, C.metal, [x, 0.42, z + e])
      p.ball(0.09, C.yellow, [x, 1.2, z - 0.7], 1)
    }
  }
  return p
}

function bits(): Parts {
  const p = new Parts()
  addTree(p, -5.5, -3.35, 1.2); addTree(p, 3.45, -4.15, 1); addTree(p, -11, -9, 1.6); addTree(p, 6, -10, 1.5); addTree(p, 14, -12, 1.8); addTree(p, -2, -13, 1.5)
  addTree(p, -14, 8, 1.1); addTree(p, 19.5, 8.5, 1.2); addTree(p, -6, 25, 1.2); addTree(p, 12.5, 25.5, 1.4); addTree(p, 27, 18, 1.3); addTree(p, -22, 17, 1.3)
  for (let i = 0; i < 90; i++) {
    const x = -8.6 + spread(i, 5.37, 23)
    const z = -5.6 + spread(i, 3.91, 16)
    if ((Math.abs(x) < 2.9 && z > -2.5) || (x > 5 && z > 3.8)) continue
    addTuft(p, x, z, (spread(i, 5, 9) - 4) / 9)
  }
  // Boxes that will be useful one day.
  p.box(0.8, 0.55, 0.6, C.card, [3.9, 0.28, 2.4], [0, 0.35, 0]).box(0.6, 0.45, 0.5, C.card, [3.95, 0.78, 2.38], [0, -0.15, 0]).box(0.62, 0.5, 0.55, C.card, [4.65, 0.25, 2.5], [0, -0.5, 0])
    .box(0.1, 0.012, 0.61, C.trim, [3.9, 0.556, 2.4], [0, 0.35, 0]).box(0.1, 0.012, 0.51, C.trim, [3.95, 1.01, 2.38], [0, -0.15, 0])
  const bin = (x: number, z: number, s: number, tilt: number) => p.cyl(0.34 * s, 0.28 * s, 0.95 * s, C.metal, [x, 0.48 * s, z], [0, 0, tilt], 12)
    .cyl(0.38 * s, 0.38 * s, 0.07, C.metal, [x + 0.03, 1 * s, z], [0, 0, tilt + 0.14], 12).box(0.16, 0.05, 0.05, C.black, [x + 0.03, 1.06 * s, z], [0, 0, tilt + 0.14])
  bin(-3.7, 1.4, 1, 0.05); bin(2.85, 12.6, 0.85, -0.03); bin(3.3, 12.55, 0.78, 0.04)
  // The cord that makes all of this possible.
  const cord = ([[HOUSE.x - 3.5, 0.5, 5.2], [5, 0.05, 4.6], [3.6, 0.03, 3.6], [2.6, 0.03, 3.9], [1.6, 0.03, 2.9], [0.6, 0.03, 2.8], [0.5, 0.04, 1.8], [0.9, 0.05, 0.2], [1.75, 0.05, -1.2], [1.72, 0.4, -1.9]] as V3[]).map(v => new Vector3(...v))
  p.add(new TubeGeometry(new CatmullRomCurve3(cord), 110, 0.028, 6), C.cord, [0, 0, 0]).box(0.1, 0.22, 0.16, C.trim, [HOUSE.x - 3.54, 0.5, 5.2])
  // The mailbox.
  p.box(0.09, 1.05, 0.09, C.trunk, [-2.9, 0.52, 11.5]).box(0.26, 0.26, 0.46, C.cyan, [-2.9, 1.14, 11.55]).box(0.03, 0.2, 0.08, C.red, [-2.75, 1.3, 11.45])
  // Flattened boxes mark where people leave things.
  CURB_SPOTS.forEach((s, i) => p.box(1.05, 0.02, 0.8, C.card, [s.x, 0.026, s.z], [0, (spread(i, 5, 7) - 3) * 0.09, 0]))
  return p
}

function bike(): Group {
  const p = new Parts()
  for (const x of [-0.52, 0.52]) p.add(new TorusGeometry(0.33, 0.035, 7, 20), C.black, [x, 0.36, 0]).cyl(0.04, 0.04, 0.1, C.metal, [x, 0.36, 0], [H, 0, 0], 8)
  for (const [x, y, l, a] of [[-0.27, 0.17, 0.62, -0.98], [0.05, 0.22, 0.6, 0.6], [-0.08, 0.42, 0.75, 1.55], [0.42, 0.25, 0.56, 0.36], [-0.2, 0.25, 0.5, 0.25]] as const) {
    p.cyl(0.026, 0.026, l, C.red, [x, y + 0.36, 0], [0, 0, a], 8)
  }
  p.box(0.27, 0.07, 0.14, C.black, [-0.27, 0.88, 0]).box(0.05, 0.05, 0.52, C.metal, [0.32, 0.92, 0]).cyl(0.07, 0.07, 0.03, C.yellow, [-0.05, 0.35, 0], [H, 0, 0], 10)
  p.box(0.3, 0.2, 0.34, C.wood2, [0.62, 0.86, 0])
  const g = new Group()
  g.add(p.build())
  g.position.set(-3.02, 0, 0.1)
  g.rotation.set(0, H - 0.05, -0.0)
  g.children[0]!.rotation.x = 0.2
  return g
}

function waterTower(): Group {
  const p = new Parts()
  for (const [x, z] of [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]] as const) p.cyl(0.13, 0.17, 9.4, C.metal, [x, 4.7, z], undefined, 8)
  for (const y of [3, 6]) for (const s of [-1.7, 1.7]) p.box(3.4, 0.12, 0.12, C.metal, [0, y, s]).box(0.12, 0.12, 3.4, C.metal, [s, y, 0])
  p.cyl(2.8, 2.8, 3.2, C.trim, [0, 10.9, 0], undefined, 24).cyl(2.95, 2.95, 0.2, C.red, [0, 9.4, 0], undefined, 24).add(new ConeGeometry(3.1, 1.6, 24), C.red, [0, 13.3, 0]).ball(0.22, C.yellow, [0, 14.2, 0])
  const g = new Group()
  const name = buildSign(5.6, 1.5, 1024, lettering(['Middling'], C.red), new CylinderGeometry(2.83, 2.83, 1.5, 24, 1, true, -1, 2))
  name.position.y = 11
  g.add(p.build(), name)
  g.position.set(-7, 0, -40)
  g.scale.setScalar(1.5)
  return g
}

/** Everything outdoors that never changes. */
export function buildSurroundings(): Group {
  const g = new Group()
  g.add(ground().build(), fences().build(), bits().build(), bike(), waterTower())
  const house = (wall: string, roof: string, x: number, z: number, turn = 0) => {
    const h = buildHouse(wall, roof)
    h.position.set(x, 0, z)
    h.rotation.y = turn
    g.add(h)
  }
  house(C.house, C.red, HOUSE.x, HOUSE.z)
  house('#cfe8ff', C.roof, -14.5, 5); house('#d8f5d0', C.wood, 20.5, 5)
  house('#ffd1e0', C.cyan, -13, 29, Math.PI); house('#ffe0b8', C.leaf, 0, 29, Math.PI); house('#cfe8ff', C.red, 14, 29, Math.PI); house('#fff3c4', C.roof, 28, 29, Math.PI)
  const car = buildCar(C.cyan)
  car.position.set(-9, 0.02, 18.8)
  g.add(car)
  const closed = buildSign(2.2, 0.8, 512, lettering(['Road closed', 'budget also closed'], '#1a1420', C.yellow))
  closed.position.set(STREET.right + 0.1, 1.75, 17)
  closed.rotation.y = -H
  const other = closed.clone()
  other.position.x = STREET.left - 0.1
  other.rotation.y = H
  g.add(closed, other)
  return g
}
