import { type BufferAttribute, type Mesh, type Object3D, Vector3 } from 'three'

/** One flat triangle of one part, in world space. */
interface Tri { p: [Vector3, Vector3, Vector3]; n: Vector3; d: number }
interface Part { name: string; color: string; lift: number; tris: Tri[]; min: Vector3; max: Vector3 }
export interface Overlap { a: string; b: string; at: string; facing: string; area: number; gap: number }

const show = (v: Vector3) => [v.x, v.y, v.z].map(n => n.toFixed(2)).join(', ')

function partsOf(root: Object3D): Part[] {
  const all: Part[] = []
  root.updateMatrixWorld(true)
  root.traverse(o => {
    const m = o as Mesh
    // Layers 0 and 1 are drawn. Anything else is an invisible handle.
    if (!m.isMesh || !(m.layers.mask & 3)) return
    const pos = m.geometry.getAttribute('position') as BufferAttribute
    const ids = m.geometry.getAttribute('part') as BufferAttribute | undefined
    const col = m.geometry.getAttribute('color') as BufferAttribute | undefined
    const lifts = m.geometry.getAttribute('lift') as BufferAttribute | undefined
    const index = m.geometry.index
    const count = index ? index.count : pos.count
    const mine = new Map<number, Part>()
    for (let i = 0; i < count; i += 3) {
      const at = [0, 1, 2].map(k => (index ? index.getX(i + k) : i + k)) as [number, number, number]
      const p = at.map(k => new Vector3().fromBufferAttribute(pos, k).applyMatrix4(m.matrixWorld)) as Tri['p']
      const n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0]))
      if (n.length() < 1e-8) continue
      n.normalize()
      const id = ids ? ids.getX(at[0]) : -1
      let part = mine.get(id)
      if (!part) {
        const color = col ? [col.getX(at[0]), col.getY(at[0]), col.getZ(at[0])].map(c => c.toFixed(2)).join('/') : 'sign'
        part = { name: '', color, lift: lifts ? lifts.getX(at[0]) : 0, tris: [], min: new Vector3(Infinity, Infinity, Infinity), max: new Vector3(-Infinity, -Infinity, -Infinity) }
        mine.set(id, part); all.push(part)
      }
      for (const v of p) { part.min.min(v); part.max.max(v) }
      part.tris.push({ p, n, d: n.dot(p[0]) })
    }
  })
  for (const p of all) p.name = `${p.color} [${show(p.min)} to ${show(p.max)}]`
  return all
}

/** The piece of one triangle that lies over another in the same plane. */
function shared(a: Tri, b: Tri): Vector3[] {
  let poly: Vector3[] = [...a.p]
  for (let i = 0; i < 3 && poly.length; i++) {
    const from = b.p[i]!
    const inward = b.n.clone().cross(b.p[(i + 1) % 3]!.clone().sub(from))
    const side = poly.map(v => v.clone().sub(from).dot(inward))
    poly = poly.flatMap((v, k) => {
      const next = (k + 1) % poly.length
      const out = side[k]! >= 0 ? [v] : []
      if (side[k]! * side[next]! < 0) out.push(v.clone().lerp(poly[next]!, side[k]! / (side[k]! - side[next]!)))
      return out
    })
  }
  return poly
}
const areaOf = (poly: Vector3[]) => {
  const sum = new Vector3()
  for (let i = 2; i < poly.length; i++) sum.add(poly[i - 1]!.clone().sub(poly[0]!).cross(poly[i]!.clone().sub(poly[0]!)))
  return sum.length() / 2
}

/**
 * Pairs of faces that point the same way, lie within `gap` of the same plane and cover each other.
 * The graphics card cannot say which is in front, so they flicker as you move.
 * Parts on different layers are fine: the higher one always wins (see layers.ts).
 * Faces nobody can see are left out: those inside something solid, and undersides on the ground.
 */
export function findOverlaps(root: Object3D, gap = 0.002, minArea = 0.0008): Overlap[] {
  const parts = partsOf(root)
  const CELL = 4
  const cells = new Map<string, number[]>()
  parts.forEach((p, i) => {
    for (let x = Math.floor(p.min.x / CELL); x <= Math.floor(p.max.x / CELL); x++) for (let z = Math.floor(p.min.z / CELL); z <= Math.floor(p.max.z / CELL); z++) {
      const k = `${x},${z}`
      const c = cells.get(k); if (c) c.push(i); else cells.set(k, [i])
    }
  })
  const near = (v: Vector3) => cells.get(`${Math.floor(v.x / CELL)},${Math.floor(v.z / CELL)}`) ?? []
  const buried = (v: Vector3, a: number, b: number) => near(v).some(i => {
    const p = parts[i]!
    return i !== a && i !== b && p.color !== 'sign' && v.x > p.min.x && v.x < p.max.x && v.y > p.min.y && v.y < p.max.y && v.z > p.min.z && v.z < p.max.z
      && p.tris.every(t => t.n.dot(v) < t.d)
  })
  const found = new Map<string, Overlap>()
  const done = new Set<number>()
  for (const list of cells.values()) for (let x = 0; x < list.length; x++) for (let y = x + 1; y < list.length; y++) {
    const [i, j] = [list[x]!, list[y]!]
    const [a, b] = [parts[i]!, parts[j]!]
    if (a.lift !== b.lift) continue
    if (a.min.x > b.max.x + gap || b.min.x > a.max.x + gap || a.min.y > b.max.y + gap || b.min.y > a.max.y + gap || a.min.z > b.max.z + gap || b.min.z > a.max.z + gap) continue
    const pair = i * parts.length + j
    if (done.has(pair)) continue
    done.add(pair)
    for (const t of a.tris) for (const u of b.tris) {
      if (t.n.dot(u.n) < 0.99995 || Math.abs(t.d - u.d) > gap + 0.01) continue
      if (t.n.y < -0.9 && Math.max(t.p[0].y, u.p[0].y) < 0.1) continue
      const poly = shared(t, u)
      const area = poly.length > 2 ? areaOf(poly) : 0
      if (area < minArea) continue
      const mid = poly.reduce((s, v) => s.add(v), new Vector3()).divideScalar(poly.length)
      const apart = Math.abs(u.n.dot(mid) - u.d)
      if (apart > gap) continue
      const spots = [mid, ...poly.map(v => v.clone().lerp(mid, 0.25))].map(v => v.addScaledVector(t.n, gap + 0.001))
      if (spots.every(v => buried(v, i, j))) continue
      const key = `${i},${j},${show(t.n)}`
      const old = found.get(key)
      if (old) old.area += area
      else found.set(key, { a: a.name, b: b.name, at: show(mid), facing: show(t.n), area, gap: apart })
    }
  }
  return [...found.values()].sort((p, q) => q.area - p.area)
}
