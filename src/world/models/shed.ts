import { ExtrudeGeometry, Group, PointLight, Shape, Vector2 } from 'three'
import { DESK, SHED, SHELF } from '../layout'
import { C } from '../palette'
import { Parts } from '../toon'
import { buildSign, lettering } from './sign'

const TALL = 2.4
const RISE = 1.15

/** The crooked shed you live in, with its furniture. */
export function buildShed() {
  const g = new Group()
  const { w, d, door } = SHED
  const shell = new Parts()
  // Boards around a dark lining, all a little wrong.
  const wobble = (i: number) => ((i * 37) % 11 - 5) / 5
  const board = (i: number) => (i % 2 ? C.wood : C.wood2)
  const planks = (from: number, to: number, z: number, height = TALL) => {
    const n = Math.round((to - from) / 0.3)
    const wide = (to - from) / n
    for (let i = 0; i < n; i++) shell.box(wide - 0.012, height + wobble(i) * 0.03, 0.08, board(i), [from + wide * (i + 0.5), height / 2, z], [0, 0, wobble(i + 3) * 0.012])
  }
  planks(-w, -door, d - 0.04); planks(door, w, d - 0.04); planks(-w, w, -d + 0.04)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 14; i++) shell.box(0.08, TALL + wobble(i) * 0.03, 0.288, board(i + 1), [side * (w - 0.04), TALL / 2, -d + 0.15 + i * 0.3], [wobble(i) * 0.012, 0, 0])
  }
  shell.box(door * 2 + 0.1, 0.3, 0.1, C.wood, [0, TALL - 0.13, d - 0.04], [0, 0, -0.02])
  const end = new Shape([new Vector2(-w, 0), new Vector2(w, 0), new Vector2(0, RISE)])
  for (const z of [d - 0.09, -d]) shell.add(new ExtrudeGeometry(end, { depth: 0.09, bevelEnabled: false }), C.wood, [0, TALL, z])
  const slope = Math.atan2(RISE, w)
  const length = Math.hypot(RISE, w) + 0.28
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const along = (i + 0.5) / 4 * length
      shell.box(length / 4 + 0.07, 0.07, 2 * d + 0.6, C.roof,
        [side * along * Math.cos(slope), TALL + RISE + 0.09 - along * Math.sin(slope) + i % 2 * 0.015, 0], [wobble(i) * 0.006, 0, -side * (slope + 0.03)])
    }
  }
  shell.box(0.9, 0.05, 0.8, C.metal, [1.35, TALL + 0.67, 0.8], [0.02, 0.2, -slope])
  // The door hangs open against the front wall.
  shell.box(1.3, 2, 0.06, C.wood, [-1.42, 1.02, d + 0.07], [0, -0.04, 0.035]).box(1.45, 0.13, 0.05, C.wood2, [-1.42, 1.02, d + 0.12], [0, -0.04, 0.93])
    .box(1.25, 0.13, 0.05, C.wood2, [-1.42, 1.86, d + 0.12], [0, -0.04, 0.035]).box(1.25, 0.13, 0.05, C.wood2, [-1.42, 0.2, d + 0.12], [0, -0.04, 0.035])
    .ball(0.05, C.yellow, [-1.95, 0.95, d + 0.16], 1)
  // A window somebody has given up on.
  shell.box(0.84, 0.64, 0.05, C.trim, [1.6, 1.5, d + 0.02], [0, 0, 0.05]).box(0.68, 0.48, 0.06, C.window, [1.6, 1.5, d + 0.03], [0, 0, 0.05])
    .box(0.95, 0.09, 0.04, C.wood2, [1.6, 1.52, d + 0.08], [0, 0, 0.5])
  const shellMesh = shell.build()
  shellMesh.rotation.z = 0.02
  const sign = buildSign(1.5, 0.36, 512, lettering(['World headquarters'], '#1a1420'))
  sign.position.set(-0.03, TALL + 0.33, d + 0.006)
  sign.rotation.z = -0.03
  shellMesh.add(sign)

  const inside = new Parts()
  inside.box(2 * w - 0.1, 0.02, 2 * d - 0.1, C.dark, [0, 0.005, 0])
  for (let i = 0; i < 8; i++) inside.box(0.57, 0.02, 2 * d - 0.14, i % 2 ? '#b98352' : '#a87345', [-2.1 + i * 0.6, 0.015, 0])
  // Mattress, blanket, one heroic pillow.
  inside.box(1.0, 0.16, 1.92, '#e8ecf5', [-1.87, 0.11, -1.02]).box(1.06, 0.09, 1.2, C.cyan, [-1.87, 0.2, -0.68], [0.01, 0.03, 0])
    .box(0.62, 0.12, 0.36, C.trim, [-1.9, 0.25, -1.72], [0.12, 0.1, 0])
  // Desk made of a door and two decisions.
  inside.box(DESK.w, 0.06, DESK.d, C.wood, [DESK.x, 0.77, DESK.z], [0, 0, 0.012]).box(0.4, 0.74, 0.46, C.card, [DESK.x - 0.44, 0.37, DESK.z], [0, 0.06, 0])
    .box(0.07, 0.74, 0.07, C.wood2, [DESK.x + 0.6, 0.37, DESK.z + 0.2]).box(0.07, 0.74, 0.07, C.wood2, [DESK.x + 0.6, 0.37, DESK.z - 0.2])
    .box(0.5, 0.025, 0.17, '#efe6cf', [DESK.x + 0.02, 0.82, DESK.z + 0.18]).box(0.46, 0.012, 0.12, '#cbbf9f', [DESK.x + 0.02, 0.838, DESK.z + 0.18])
    .box(0.08, 0.03, 0.11, '#efe6cf', [DESK.x + 0.4, 0.82, DESK.z + 0.18])
    .cyl(0.045, 0.04, 0.1, C.red, [DESK.x - 0.52, 0.85, DESK.z + 0.1]).box(0.1, 0.46, 0.4, '#efe6cf', [DESK.x + 0.58, 1.03, DESK.z - 0.05])
  inside.cyl(0.17, 0.17, 0.06, C.red, [0.05, 0.47, -1.2], undefined, 14).cyl(0.03, 0.03, 0.45, C.metal, [0.05, 0.23, -1.2]).cyl(0.16, 0.18, 0.03, C.metal, [0.05, 0.03, -1.2], undefined, 12)
  // The shelf.
  const long = SHELF.maxZ - SHELF.minZ
  const mid = (SHELF.maxZ + SHELF.minZ) / 2
  inside.box(0.5, 0.05, long, C.wood, [2.15, SHELF.y - 0.025, mid])
  for (const z of [SHELF.minZ + 0.1, mid, SHELF.maxZ - 0.1]) inside.box(0.42, SHELF.y - 0.05, 0.16, '#9a9fb5', [2.17, (SHELF.y - 0.05) / 2, z])
  inside.cyl(0.006, 0.006, 0.75, C.black, [0.1, 3.02, 0.2], undefined, 5).ball(0.075, C.window, [0.1, 2.62, 0.2])
  // Motivation.
  inside.box(0.02, 0.72, 0.54, C.trim, [-2.4, 1.55, 0.75], [0, 0, 0])

  const poster = buildSign(0.5, 0.68, 384, (c, pw, ph) => {
    c.fillStyle = C.yellow; c.fillRect(0, 0, pw, ph)
    c.fillStyle = C.red; c.beginPath(); c.moveTo(pw * 0.1, ph * 0.62); c.lineTo(pw * 0.5, ph * 0.12); c.lineTo(pw * 0.9, ph * 0.62); c.fill()
    c.save(); c.translate(0, ph * 0.64); lettering(['Sleep is', 'for people', 'with walls'], '#1a1420')(c, pw, ph * 0.34); c.restore()
  })
  poster.position.set(-2.385, 1.55, 0.75)
  poster.rotation.y = Math.PI / 2

  const monitor = new Parts().box(0.66, 0.52, 0.1, '#efe6cf', [0, 0.35, 0]).box(0.4, 0.34, 0.24, '#d8cda9', [0, 0.35, -0.16])
    .box(0.56, 0.4, 0.006, C.dark, [0, 0.36, 0.05]).box(0.12, 0.1, 0.12, '#d8cda9', [0, 0.06, -0.04]).box(0.32, 0.03, 0.24, '#efe6cf', [0, 0.015, -0.04]).build()
  monitor.position.set(DESK.x, 0.8, DESK.z - 0.05)
  const screen = buildSign(0.56, 0.4, 448, (c, sw, sh) => {
    c.fillStyle = C.pink; c.fillRect(0, 0, sw, sh)
    c.fillStyle = '#ff7fae'
    for (let y = 0; y < sh; y += 14) for (let x = (y / 14) % 2 * 7; x < sw; x += 14) { c.beginPath(); c.arc(x, y, 3.6, 0, 7); c.fill() }
    c.strokeStyle = '#000'; c.lineWidth = 5
    c.fillStyle = '#fff'; c.fillRect(0, 0, sw, 26); c.strokeRect(-5, -5, sw + 10, 31)
    c.fillRect(50, 62, 250, 180); c.strokeRect(50, 62, 250, 180)
    c.fillStyle = C.cyan; c.fillRect(50, 62, 250, 30); c.strokeRect(50, 62, 250, 30)
    ;[C.yellow, '#b9e6ff', '#d8f5d0', '#ffd1e0', C.card, C.purple].forEach((col, i) => { c.fillStyle = col; const x = 66 + (i % 3) * 76; const y = 108 + (i >> 2 ? 1 : i / 3 | 0) * 64; c.fillRect(x, y, 62, 50); c.strokeRect(x, y, 62, 50) })
    ;[C.yellow, C.cyan, C.purple, C.trim].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(390, 72 + i * 62, 22, 0, 7); c.fill(); c.stroke() })
  })
  screen.position.set(0, 0.36, 0.054)
  monitor.add(screen)

  const note = new Parts().box(0.13, 0.13, 0.006, C.yellow, [0, 0, 0]).build()
  note.position.set(DESK.x + 0.3, 1.33, DESK.z + 0.012)
  note.rotation.z = -0.12
  const scrawl = buildSign(0.12, 0.12, 128, (c, sw) => {
    c.strokeStyle = '#2b3a8f'; c.lineWidth = 6
    for (let i = 0; i < 4; i++) { c.beginPath(); for (let x = 12; x < sw - 12 - i * 9; x += 5) c.lineTo(x, 26 + i * 25 + Math.sin(x * 0.9 + i) * 5); c.stroke() }
  })
  scrawl.position.z = 0.005
  note.add(scrawl)

  // Invisible handle for sleeping, so any part of the mattress will do.
  const bed = new Parts().box(1.0, 0.3, 1.9, C.trim, [-1.87, 0.16, -1.02]).build()
  bed.layers.set(31)

  const bulb = new PointLight('#ffe2b0', 2.8, 6, 1.6)
  bulb.position.set(0.1, 2.35, 0.2)
  const glow = new PointLight('#7fdcff', 0.8, 2.6, 1.6)
  glow.position.set(DESK.x, 1.2, DESK.z + 0.5)

  g.add(shellMesh, inside.build(), poster, monitor, note, bed, bulb, glow)
  return { group: g, monitor, note, bed, /** Whether the cord is in. */ power(on: boolean) { screen.visible = on; glow.visible = on } }
}
