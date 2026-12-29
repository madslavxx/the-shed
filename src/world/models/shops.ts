import { type Object3D } from 'three'
import { C } from '../palette'
import type { Parts } from '../toon'
import { DOOR_HALF, type Front, FURNITURE, inShop, type Shop, TABLE_Y, TOWN } from '../townMap'
import type { Box2 } from '../player'
import { buildSign, lettering } from './sign'

const WALLS = ['#ffd1e0', '#cfe8ff', '#ffe0b8', '#d8f5d0', '#e6d3ff', '#fff3c4', '#ffc9a3'] as const
const ACCENTS = [C.red, C.roof, C.cyan, C.leaf, C.pink, C.wood2, C.purple] as const
const H = 3.3

/** Fills a floor-plan box up to a height. */
export const fillBox = (p: Parts, b: Box2, y0: number, y1: number, color: string, shrink = 0) =>
  p.box(b.maxX - b.minX - shrink, y1 - y0, b.maxZ - b.minZ - shrink, color, [(b.minX + b.maxX) / 2, (y0 + y1) / 2, (b.minZ + b.maxZ) / 2])

/** A striped awning from x0 to x1, sticking out of a wall at z. `out` is 1 towards the near kerb, -1 towards the far one. */
function awning(p: Parts, x0: number, x1: number, y: number, z: number, out: number, color: string) {
  const n = Math.max(2, Math.round((x1 - x0) / 0.55))
  const step = (x1 - x0) / n
  for (let i = 0; i < n; i++) p.box(step - 0.01, 0.06, 1.05, i % 2 ? C.trim : color, [x0 + step * (i + 0.5), y, z + out * 0.48], [out * 0.42, 0, 0])
}

const nameplate = (name: string, w: number, h: number, x: number, y: number, z: number, out: number, color: string, back: string) => {
  const s = buildSign(w, h, 512, lettering([name], color, back))
  s.position.set(x, y, z)
  if (out < 0) s.rotation.y = Math.PI
  return s
}

/** A shop with nothing behind it. This town has several. */
export function addFront(p: Parts, f: Front, i: number): Object3D {
  const w = f.to - f.from
  const x = (f.from + f.to) / 2
  const out = f.far ? -1 : 1
  const z = f.far ? TOWN.far : TOWN.near
  const wall = WALLS[(i * 3) % WALLS.length]!
  const accent = ACCENTS[(i * 5 + 1) % ACCENTS.length]!
  const top = 4.6 + ((i * 7) % 5) * 0.42
  p.box(w - 0.1, 3.5, 7, wall, [x, 1.75, z - out * 3.6]).box(w, top, 0.3, wall, [x, top / 2, z - out * 0.15])
  if (i % 3 === 0) p.box(w * 0.55, 0.7, 0.3, wall, [x, top + 0.35, z - out * 0.15]).box(w * 0.6, 0.14, 0.42, accent, [x, top + 0.76, z - out * 0.15])
  p.box(w + 0.15, 0.18, 0.45, accent, [x, top, z - out * 0.13]).box(w, 0.35, 0.06, accent, [x, 0.17, z + out * 0.02])
  const door = x + (i % 2 ? -1 : 1) * w * 0.3
  p.box(1.15, 2.25, 0.08, C.trim, [door, 1.12, z + out * 0.02]).box(0.95, 2.1, 0.1, accent, [door, 1.05, z + out * 0.04]).box(0.6, 0.8, 0.12, C.dark, [door, 1.5, z + out * 0.05]).ball(0.05, C.yellow, [door + 0.36, 1, z + out * 0.12], 1)
  const wide = w * 0.52
  const mid = x - (i % 2 ? -1 : 1) * w * 0.18
  p.box(wide + 0.2, 1.65, 0.08, C.trim, [mid, 1.45, z + out * 0.02]).box(wide, 1.45, 0.1, C.dark, [mid, 1.45, z + out * 0.04])
  for (let k = 1; k < 3; k++) p.box(0.07, 1.45, 0.12, C.trim, [mid - wide / 2 + (wide * k) / 3, 1.45, z + out * 0.05])
  p.box(wide * 0.5, 0.05, 0.02, C.glass, [mid - wide * 0.1, 1.75, z + out * 0.1], [0, 0, 0.6])
  awning(p, mid - wide / 2 - 0.2, mid + wide / 2 + 0.2, 2.62, z, out, accent)
  return nameplate(f.name, Math.min(w * 0.88, 7), 0.95, x, 3.55, z + out * 0.03, out, i % 2 ? C.trim : C.black, i % 2 ? accent : C.yellow)
}

const LOOKS = {
  thrift: { wall: '#ffd1e0', accent: C.purple, floor: '#c9a27a', name: 'Second chances', small: 'thrift store' },
  pawn: { wall: '#ffe0b8', accent: C.red, floor: '#8a7fa8', name: 'Pawn and gone', small: 'we ask nothing' },
  post: { wall: '#cfe8ff', accent: C.roof, floor: '#b9c6d6', name: 'Post office', small: 'it will get there' },
} as const

/** One of the three shops you can walk into. */
export function addShop(p: Parts, s: Shop): Object3D[] {
  const look = LOOKS[s.id]
  const out = s.far ? -1 : 1
  const half = s.w / 2
  const at = (u: number, v: number) => inShop(s, u, v)
  const block = (u: number, v: number, w: number, d: number, y0: number, y1: number, color: string) => { const c = at(u, v); p.box(w, y1 - y0, d, color, [c.x, (y0 + y1) / 2, c.z]) }

  block(0, s.depth / 2, s.w, s.depth, 0, 0.03, look.floor)
  for (let k = 1; k < 5; k++) block(0, (s.depth * k) / 5, s.w - 0.3, 0.04, 0.03, 0.034, C.dark)
  for (const side of [-1, 1]) block(side * (half - 0.1), s.depth / 2, 0.2, s.depth, 0, H, look.wall)
  block(0, s.depth - 0.1, s.w, 0.2, 0, H, look.wall)
  block(0, s.depth / 2, s.w + 0.2, s.depth + 0.2, H, H + 0.18, C.trim)
  // The front: two shop windows with a door between them.
  for (const side of [-1, 1]) {
    const mid = side * (DOOR_HALF + half) / 2
    const w = half - DOOR_HALF
    block(mid, 0.1, w, 0.2, 0, 0.8, look.accent)
    block(side * (DOOR_HALF + 0.09), 0.1, 0.18, 0.22, 0.8, 2.4, C.trim); block(side * (half - 0.1), 0.1, 0.22, 0.22, 0.8, 2.4, C.trim)
    block(mid, 0.1, w, 0.26, 0.8, 0.88, C.trim)
    awning(p, s.x + mid - w / 2, s.x + mid + w / 2, 2.75, s.front, out, look.accent)
  }
  block(0, 0.1, s.w, 0.2, 2.4, H, look.wall)
  block(0, 0.05, s.w + 0.2, 0.3, H, 5.1, look.wall); block(0, 0.05, s.w * 0.5, 0.3, 5.1, 5.7, look.wall)
  block(0, 0.05, s.w + 0.35, 0.44, 5.05, 5.2, look.accent); block(0, 0.05, s.w * 0.55, 0.44, 5.7, 5.84, look.accent)
  // The counter
  block(0, s.counter + 0.3, s.w - 0.4, 0.5, 0, 0.95, look.accent); block(0, s.counter + 0.3, s.w - 0.4, 0.64, 0.95, 1.03, C.wood)
  const till = at(1.4, s.counter + 0.32)
  p.box(0.42, 0.24, 0.36, C.metal, [till.x, 1.15, till.z]).box(0.34, 0.2, 0.05, C.black, [till.x, 1.36, till.z + out * 0.08]).box(0.3, 0.05, 0.12, C.yellow, [till.x, 1.29, till.z - out * 0.1])

  if (s.id === 'thrift') {
    for (const t of FURNITURE.tables) {
      fillBox(p, t, TABLE_Y - 0.07, TABLE_Y, C.wood); fillBox(p, t, 0.14, 0.2, C.wood2)
      for (const x of [t.minX + 0.06, t.maxX - 0.06]) for (const z of [t.minZ + 0.1, (t.minZ + t.maxZ) / 2, t.maxZ - 0.1]) p.box(0.08, TABLE_Y - 0.07, 0.08, C.wood2, [x, (TABLE_Y - 0.07) / 2, z])
    }
    const r = FURNITURE.rack
    const z = (r.minZ + r.maxZ) / 2
    for (const x of [r.minX + 0.08, r.maxX - 0.08]) p.cyl(0.03, 0.03, 1.5, C.metal, [x, 0.75, z], undefined, 7).box(0.08, 0.05, 0.6, C.black, [x, 0.03, z])
    p.cyl(0.025, 0.025, 1.9, C.metal, [s.x, 1.48, z], [0, 0, Math.PI / 2], 7)
    for (let i = 0; i < 9; i++) p.box(0.09, 0.62 + ((i * 5) % 4) * 0.12, 0.42, [C.pink, C.cyan, C.yellow, C.trim, C.leaf2, C.purple, C.red][(i * 4) % 7]!, [r.minX + 0.25 + i * 0.19, 1.1, z], [0, ((i % 3) - 1) * 0.12, 0])
    for (let i = 0; i < 6; i++) { const b = at(-3.6 + i * 1.35, s.depth - 0.45); p.box(0.6, 0.5 + (i % 2) * 0.2, 0.4, [C.card, C.wood2, C.cyan][i % 3]!, [b.x, 1.9, b.z]) }
    block(0, s.depth - 0.42, s.w - 1, 0.5, 1.55, 1.62, C.wood2)
  } else if (s.id === 'pawn') {
    const w = FURNITURE.watches
    const x = (w.minX + w.maxX) / 2
    fillBox(p, w, 0, 0.7, C.wood2); fillBox(p, w, 0.7, 0.74, C.dark); fillBox(p, w, 0.98, 1.02, C.glass)
    for (const cx of [w.minX + 0.03, w.maxX - 0.03]) for (const z of [w.minZ + 0.03, w.maxZ - 0.03]) p.box(0.05, 0.28, 0.05, C.metal, [cx, 0.86, z])
    for (let i = 0; i < 4; i++) { const z = w.minZ + 0.45 + i * 0.7; p.box(0.24, 0.12, 0.2, C.purple, [x, 0.8, z]).cyl(0.07, 0.07, 0.03, [C.yellow, C.metal, C.yellow, C.cyan][i]!, [x + 0.05, 0.89, z], undefined, 12) }
    p.box(0.12, 0.14, 0.05, C.yellow, [w.maxX + 0.02, 0.85, (w.minZ + w.maxZ) / 2])
    const o = FURNITURE.oddments
    fillBox(p, o, 0, 0.8, C.wood); fillBox(p, o, 0.8, 0.86, C.wood2)
    const ox = (o.minX + o.maxX) / 2
    p.box(0.4, 0.3, 0.5, C.dark, [ox, 1.01, o.minZ + 0.5]).cyl(0.02, 0.16, 0.3, C.yellow, [ox, 1.01, o.minZ + 1.2], undefined, 12).box(0.35, 0.22, 0.6, C.red, [ox, 0.97, o.minZ + 2]).ball(0.17, C.metal, [ox, 1.03, o.minZ + 2.65], 1)
    // Guitars: a law of nature.
    for (let i = 0; i < 4; i++) { const g = at(-2.4 + i * 1.6, s.depth - 0.28); const c = [C.red, C.wood, C.cyan, C.yellow][i]!; p.cyl(0.2, 0.2, 0.08, c, [g.x, 1.8, g.z], [Math.PI / 2, 0, 0], 12).cyl(0.15, 0.15, 0.08, c, [g.x, 2.06, g.z], [Math.PI / 2, 0, 0], 12).box(0.06, 0.7, 0.05, C.wood2, [g.x, 2.5, g.z]).cyl(0.05, 0.05, 0.1, C.black, [g.x, 1.94, g.z], [Math.PI / 2, 0, 0], 8) }
  } else {
    const b = FURNITURE.parcels
    for (const y of [0.05, 0.75, 1.45]) fillBox(p, b, y, y + 0.05, C.metal)
    for (const x of [b.minX + 0.03, b.maxX - 0.03]) for (const z of [b.minZ + 0.03, b.maxZ - 0.03]) p.box(0.06, 2, 0.06, C.metal, [x, 1, z])
    for (let i = 0; i < 12; i++) { const z = b.minZ + 0.4 + (i % 4) * 0.74; const y = 0.1 + Math.floor(i / 4) * 0.7; const h = 0.28 + ((i * 7) % 4) * 0.08; p.box(0.5, h, 0.5, C.card, [(b.minX + b.maxX) / 2, y + h / 2, z], [0, ((i * 5) % 7 - 3) * 0.06, 0]).box(0.08, h + 0.01, 0.51, C.trim, [(b.minX + b.maxX) / 2, y + h / 2, z], [0, ((i * 5) % 7 - 3) * 0.06, 0]) }
    // Pigeonholes. One has a pigeon.
    block(-1.2, s.depth - 0.35, 3.8, 0.35, 1.2, 2.7, C.wood)
    for (let i = 0; i < 18; i++) { const h = at(-2.75 + (i % 6) * 0.62, s.depth - 0.54); p.box(0.5, 0.38, 0.05, C.dark, [h.x, 1.46 + Math.floor(i / 6) * 0.48, h.z]) }
    const pigeon = at(-1.51, s.depth - 0.6)
    p.ball(0.13, C.metal, [pigeon.x, 1.94, pigeon.z], 1).ball(0.08, '#7f86b8', [pigeon.x, 2.08, pigeon.z + out * 0.05], 1).box(0.03, 0.03, 0.08, C.yellow, [pigeon.x, 2.07, pigeon.z + out * 0.14])
    const scale = at(-1.2, s.counter + 0.3); p.box(0.45, 0.1, 0.4, C.metal, [scale.x, 1.08, scale.z]).box(0.4, 0.03, 0.36, C.trim, [scale.x, 1.15, scale.z])
  }

  const signs = [nameplate(look.name, s.w * 0.85, 1.25, s.x, 4.25, s.front + out * 0.12, out, C.trim, look.accent), nameplate(look.small, s.w * 0.42, 0.42, s.x, 5.42, s.front + out * 0.12, out, C.black, C.yellow)]
  const inside = (text: string[], u: number, y: number, w: number, h: number) => {
    const c = at(u, s.depth - 0.22)
    const sign = buildSign(w, h, 512, lettering(text, C.black, C.trim))
    sign.position.set(c.x, y, c.z)
    if (out < 0) sign.rotation.y = Math.PI
    signs.push(sign)
  }
  if (s.id === 'thrift') inside(['All sales final', 'all smells original'], 0, 2.7, 3.6, 0.9)
  if (s.id === 'pawn') {
    inside(['No questions', 'no, really, none'], 0, 1.25, 1.9, 0.5)
    const w = FURNITURE.watches
    const lock = buildSign(1.6, 0.4, 512, lettering(['Watches: serious people only'], C.trim, C.red))
    lock.position.set(w.maxX + 0.02, 0.4, (w.minZ + w.maxZ) / 2)
    lock.rotation.y = Math.PI / 2
    signs.push(lock)
  }
  if (s.id === 'post') inside(['Do not ask', 'about the pigeon'], 2.1, 2.1, 1.7, 0.7)
  return signs
}

/** The closed door, with the hours on it. */
export function addDoor(p: Parts, s: Shop): Object3D {
  const out = s.far ? -1 : 1
  const z = s.front - out * 0.1
  p.box(DOOR_HALF * 2 - 0.04, 2.36, 0.1, LOOKS[s.id].accent, [s.x, 1.18, z]).box(1.1, 0.95, 0.13, C.glass, [s.x, 1.62, z]).ball(0.06, C.yellow, [s.x + 0.62, 1.05, z + out * 0.1], 1)
  return nameplate('Closed. 9 to 8', 1, 0.42, s.x, 1.62, z + out * 0.08, out, C.red, C.trim)
}
