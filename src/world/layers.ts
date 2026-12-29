interface Face { shape: number; n: number[]; d: number; min: number[]; max: number[] }

const TOUCH = 0.0025
const STEP = 0.01
/** Balls and cords have more faces than this. They are never flush with anything, and skipping them saves most of the work. */
const ROUND = 40
const DIRS = 25
/** Direction and distance packed into one whole number: much faster to look up than text. */
const key = (x: number, y: number, z: number, slot: number) => (((x + 32) * 64 + y + 32) * 64 + z + 32) * 262144 + slot + 131072
/** The nearest whole number, or both when it is a close call: faces a fraction of a degree apart must still meet. */
const around = (v: number) => { const a = Math.round(v * DIRS - 0.36); const b = Math.round(v * DIRS + 0.36); return a === b ? [a] : [a, b] }

/** The flat faces of one shape, from its loose triangles. Neighbouring triangles in one plane count as one face. */
function facesOf(p: Float32Array, shape: number): Face[] {
  const faces: Face[] = []
  for (let i = 0; i < p.length && faces.length <= ROUND; i += 9) {
    const ux = p[i + 3]! - p[i]!, uy = p[i + 4]! - p[i + 1]!, uz = p[i + 5]! - p[i + 2]!
    const vx = p[i + 6]! - p[i]!, vy = p[i + 7]! - p[i + 1]!, vz = p[i + 8]! - p[i + 2]!
    let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx
    const long = Math.hypot(x, y, z)
    if (long < 1e-9) continue
    x /= long; y /= long; z /= long
    const d = x * p[i]! + y * p[i + 1]! + z * p[i + 2]!
    let f = faces[faces.length - 1]
    if (!f || f.n[0]! * x + f.n[1]! * y + f.n[2]! * z < 0.99999 || Math.abs(f.d - d) > 1e-4) {
      f = { shape, n: [x, y, z], d, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] }
      faces.push(f)
    }
    for (let k = 0; k < 9; k++) { const a = k % 3; const v = p[i + k]!; if (v < f.min[a]!) f.min[a] = v; if (v > f.max[a]!) f.max[a] = v }
  }
  return faces
}

/**
 * Gives every shape a layer number, so that no two shapes sharing a surface have the same one.
 * The shape added last gets the higher number: details are added after what they sit on.
 */
export function layersOf(shapes: Float32Array[]): number[] {
  const layers = shapes.map(() => 0)
  // Earlier faces, by the direction they look in and how far out they are.
  const seen = new Map<number, Face[]>()
  shapes.forEach((p, i) => {
    const faces = facesOf(p, i)
    if (faces.length > ROUND) return
    const taken = new Set<number>()
    for (const f of faces) {
      const slot = Math.round(f.d / STEP)
      for (const x of around(f.n[0]!)) for (const y of around(f.n[1]!)) for (const z of around(f.n[2]!)) for (let s = slot - 1; s <= slot + 1; s++) for (const g of seen.get(key(x, y, z, s)) ?? []) {
        if (g.n[0]! * f.n[0]! + g.n[1]! * f.n[1]! + g.n[2]! * f.n[2]! < 0.9999) continue
        // Bare touching does not count: the shared part must have some width in two directions.
        let wide = 0
        let apart = false
        for (let a = 0; a < 3; a++) { const over = Math.min(f.max[a]!, g.max[a]!) - Math.max(f.min[a]!, g.min[a]!); if (over < -TOUCH) apart = true; if (over > 0.001) wide++ }
        if (!apart && wide >= 2 && Math.abs(f.d - g.d) < TOUCH) taken.add(layers[g.shape]!)
      }
    }
    if (taken.size) layers[i] = Math.max(...taken) + 1
    for (const f of faces) {
      const k = key(Math.round(f.n[0]! * DIRS), Math.round(f.n[1]! * DIRS), Math.round(f.n[2]! * DIRS), Math.round(f.d / STEP))
      const list = seen.get(k)
      if (list) list.push(f); else seen.set(k, [f])
    }
  })
  return layers
}
