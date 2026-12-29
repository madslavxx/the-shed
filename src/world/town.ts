import {
  type BufferGeometry, CircleGeometry, type Mesh, Mesh as ThreeMesh, MeshBasicMaterial, type Object3D, PlaneGeometry, type Scene, SphereGeometry, type Vector3,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { CONDITION_NAMES, itemType } from '../content/itemTypes'
import { DRIVEWAYS, type P2 } from '../content/places'
import { DAY } from '../rules/clock'
import type { Game } from '../rules/game'
import { money } from '../rules/money'
import { isOpen } from '../rules/shops'
import { NO_INK } from './ink'
import type { Target } from './interact'
import { addApartment, addCarLot } from './models/apartment'
import { buildCar } from './models/car'
import { addGasStation } from './models/gasStation'
import { buildHouse } from './models/house'
import { buildItem } from './models/items'
import { addTree, addTuft } from './models/plants'
import { addDoor, addFront, addShop } from './models/shops'
import { buildSign, lettering } from './models/sign'
import { buildWaterTower } from './models/waterTower'
import { C } from './palette'
import type { Box2 } from './player'
import { Parts } from './toon'
import { doorsShut, DRIVE_HALF, FRONTS, HEDGES, HOUSES, PARKED, SHOPS, TABLE_Y, THRIFT_SPOTS, TOWN } from './townMap'

export interface TownUses { buy(index: number): void; inspect(purchaseId: string): void }

const CHUNK = 40
const LIGHTS_ON = 19 * 60
const LIGHTS_OFF = 6.5 * 60

/** Everything past your own street. Scenery is merged into stretches 40 m long, so what is out of view costs nothing. */
function buildScenery(scene: Scene): { lights: Object3D[] } {
  const chunks = new Map<number, Parts>()
  const at = (x: number): Parts => {
    const k = Math.floor(x / CHUNK)
    let p = chunks.get(k)
    if (!p) { p = new Parts(); chunks.set(k, p) }
    return p
  }
  const extra: Object3D[] = [buildWaterTower()]

  const hedge = (from: number, to: number, z: number) => {
    const n = Math.max(1, Math.round((to - from) / 2.2))
    const w = (to - from) / n
    for (let i = 0; i < n; i++) { const x = from + (i + 0.5) * w; at(x).box(w - 0.03, 1.35 + (i % 3) * 0.05, 0.75, i % 2 ? C.leaf : C.leaf2, [x, 0.68, z]) }
  }
  for (const [a, b] of HEDGES.near) hedge(a, b, 11.2)
  for (const [a, b] of HEDGES.far) hedge(a, b, 22.5)

  const walls = ['#ffd1e0', '#d8f5d0', '#cfe8ff', '#ffe0b8', C.house]
  const roofs = [C.roof, C.red, C.leaf, C.cyan, C.wood2]
  HOUSES.forEach(({ x, far }, i) => {
    const h = buildHouse(walls[(i * 2) % 5]!, roofs[(i * 3 + 1) % 5]!)
    h.position.set(x, 0, far ? 29.5 : 4.6)
    if (far) h.rotation.y = Math.PI
    extra.push(h)
  })
  DRIVEWAYS.forEach(({ x, side }, i) => {
    const p = at(x)
    const out = side === 'near' ? 1 : -1
    const back = side === 'near' ? 8 : 26
    const mid = (back + (side === 'near' ? 12 : 22)) / 2
    p.box(DRIVE_HALF * 2, 0.03, 4.2, '#c9c4dc', [x, 0.01, mid])
    // A garage you will never see open.
    p.box(4.4, 2.7, 3, walls[(i + 1) % 5]!, [x, 1.35, back - out * 1.6]).box(4.8, 0.3, 3.5, roofs[(i + 2) % 5]!, [x, 2.8, back - out * 1.6]).box(3.2, 2.2, 0.1, C.trim, [x, 1.1, back - out * 0.06])
    for (let k = 1; k < 4; k++) p.box(3.2, 0.05, 0.14, C.kerb, [x, k * 0.55, back - out * 0.06])
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) p.box(0.1, 0.8, 0.5, k % 2 ? C.fence : C.wood, [x + s * (DRIVE_HALF + 0.15), 0.42, back + out * (0.4 + k * 0.6)])
    p.box(0.09, 1, 0.09, C.trunk, [x + 2.5, 0.5, side === 'near' ? 12.1 : 21.9]).box(0.24, 0.24, 0.4, [C.red, C.cyan, C.yellow][i % 3]!, [x + 2.5, 1.08, side === 'near' ? 12.1 : 21.9])
    if (i === 2) p.box(0.09, 3.4, 0.09, C.metal, [x + 1.3, 1.7, back + 0.3]).box(1.1, 0.8, 0.06, C.trim, [x + 1.3, 3.2, back + 0.4]).cyl(0.24, 0.24, 0.04, C.red, [x + 1.3, 2.95, back + 0.7], undefined, 12)
  })
  FRONTS.forEach((f, i) => { extra.push(addFront(at((f.from + f.to) / 2), f, i)) })
  for (const s of SHOPS) extra.push(...addShop(at(s.x), s))
  extra.push(...addGasStation(at(114)), ...addApartment(at(218)), ...addCarLot(at(186)))
  PARKED.forEach((q, i) => { const car = buildCar([C.pink, C.leaf2, C.wood][i]!); car.position.set(q.x, 0.02, q.z); extra.push(car) })

  // Trees behind the houses and shops, and tufts of grass where nobody mows.
  for (let i = 0; i < 26; i++) { const x = 26 + i * 8.1; const z = i % 2 ? 37 + (i % 5) : -4 - (i % 4); addTree(at(x), x, z, 1.4 + (i % 3) * 0.3) }
  for (const [x, z] of [[34.2, 2], [46.2, 1], [58.2, 2], [70.2, 1], [85, 5], [36, 27], [77, 36], [85, 26], [170, -4], [202, 40]] as const) addTree(at(x), x, z, 1.3)
  for (let i = 0; i < 70; i++) { const x = 24 + (i * 7.3) % 62; if (!DRIVEWAYS.some(d => Math.abs(d.x - x) < 2.4)) addTuft(at(x), x, i % 2 ? 9.6 + (i % 4) * 0.25 : 24 + (i % 4) * 0.3, ((i * 5) % 9 - 4) / 9) }

  // Street lamps, a bench, bins and hydrants.
  const bulbs: BufferGeometry[] = []
  const pools: BufferGeometry[] = []
  for (let i = 0; i < 14; i++) {
    const far = i % 2 === 1
    const x = 27 + i * 15.2
    const z = far ? 20.35 : 13.65
    const out = far ? -1 : 1
    at(x).cyl(0.06, 0.09, 4.4, C.dark, [x, 2.2, z], undefined, 8).box(0.1, 0.1, 1.3, C.dark, [x, 4.4, z + out * 0.55]).cyl(0.12, 0.26, 0.2, C.dark, [x, 4.32, z + out * 1.15], undefined, 10)
    const bulb = new SphereGeometry(0.17, 10, 8); bulb.translate(x, 4.18, z + out * 1.15); bulbs.push(bulb)
    const pool = new CircleGeometry(3.1, 24); pool.rotateX(-Math.PI / 2); pool.translate(x, 0.05, z + out * 1.15); pools.push(pool)
  }
  for (const [x, z] of [[92, 12.2], [127, 12.3], [151, 21.8], [207, 12.2]] as const) at(x).cyl(0.13, 0.16, 0.55, C.red, [x, 0.28, z], undefined, 10).ball(0.14, C.red, [x, 0.58, z], 1).cyl(0.06, 0.06, 0.42, C.yellow, [x, 0.38, z], [0, 0, Math.PI / 2], 8)
  for (const f of FRONTS) {
    const w = (f.to - f.from) * 0.5
    const i = FRONTS.indexOf(f)
    if (i % 3 === 2) continue
    const g = new PlaneGeometry(w, 1.4)
    if (f.far) g.rotateY(Math.PI)
    g.translate((f.from + f.to) / 2 - (i % 2 ? -1 : 1) * (f.to - f.from) * 0.18, 1.45, f.far ? TOWN.far - 0.1 : TOWN.near + 0.1)
    bulbs.push(g)
  }
  for (const p of chunks.values()) extra.push(p.build())
  scene.add(...extra)

  const glow = (parts: BufferGeometry[], opacity: number) => {
    const m = new ThreeMesh(mergeGeometries(parts), new MeshBasicMaterial({ color: '#ffe98a', transparent: opacity < 1, opacity, depthWrite: opacity === 1 }))
    m.layers.set(NO_INK)
    m.visible = false
    scene.add(m)
    return m
  }
  return { lights: [glow(bulbs, 1), glow(pools, 0.28)] }
}

interface Shown { key: string; model: Mesh; tag: Mesh; target: Target }

/** Main street and everything on it that changes: doors, shelves, and what sellers have left out for you. */
export function createTown(scene: Scene, game: Game, uses: TownUses) {
  const { lights } = buildScenery(scene)
  const doors = SHOPS.map(s => { const p = new Parts(); const sign = addDoor(p, s); const door = p.build(); scene.add(door, sign); return [door, sign] })

  const shown = new Map<string, Shown>()
  const remove = (s: Shown) => {
    scene.remove(s.model, s.tag)
    s.model.geometry.dispose()
    s.tag.geometry.dispose()
    const m = s.tag.material as MeshBasicMaterial
    m.map?.dispose(); m.dispose()
    shown.delete(s.key)
  }
  const add = (key: string, typeId: string, price: number, spot: P2 & { yaw: number }, y: number, prompt: string, use: () => void) => {
    const model = buildItem(itemType(typeId).model)
    model.position.set(spot.x, y, spot.z)
    model.rotation.y = spot.yaw
    const tag = buildSign(0.34, 0.2, 128, lettering([money(price).replace('.00', '')], C.black, C.yellow))
    // Hung on the front of the table, or propped on the ground, facing you.
    const out = 0.44
    tag.position.set(spot.x + Math.sin(spot.yaw) * out, y ? y - 0.13 : 0.12, spot.z + Math.cos(spot.yaw) * out)
    tag.rotation.y = spot.yaw
    scene.add(model, tag)
    shown.set(key, { key, model, tag, target: { id: key.split('|')[0]!, object: model, prompt, use } })
  }
  const sync = () => {
    const s = game.state
    const want = new Map<string, () => void>()
    s.thrift.forEach((t, i) => {
      if (t.sold) return
      const key = `thrift:${i}|${t.typeId}|${t.condition}|${t.price}`
      want.set(key, () => add(key, t.typeId, t.price, THRIFT_SPOTS[i % THRIFT_SPOTS.length]!, TABLE_Y,
        `[E] Buy ${itemType(t.typeId).name} (${CONDITION_NAMES[t.condition]}), ${money(t.price)}`, () => uses.buy(i)))
    })
    for (const p of s.purchases) {
      if (p.state !== 'agreed') continue
      const d = DRIVEWAYS[p.driveway]!
      const key = `${p.id}|${p.typeId}|${p.offer}`
      want.set(key, () => add(key, p.typeId, p.offer, { x: d.x, z: d.z, yaw: d.side === 'near' ? 0 : Math.PI }, 0.03, `[E] Look over ${itemType(p.typeId).name}`, () => uses.inspect(p.id)))
    }
    for (const x of [...shown.values()]) if (!want.has(x.key)) remove(x)
    for (const [key, make] of want) if (!shown.has(key)) make()
  }
  const stop = game.on(e => { if (e.type === 'changed' || e.type === 'loaded' || e.type === 'dayStarted' || e.type === 'sellerAnswered') sync() })
  sync()

  let open: boolean | null = null
  let lit: boolean | null = null
  return {
    targets: (): Target[] => [...shown.values()].map(s => s.target),
    walls: (at: P2): Box2[] => doorsShut(game.state.now, at),
    update(_eye: Vector3) {
      const { now } = game.state
      if (open !== isOpen(now)) { open = isOpen(now); for (const d of doors.flat()) d.visible = !open }
      const m = now % DAY
      const dark = m >= LIGHTS_ON || m < LIGHTS_OFF
      if (lit !== dark) { lit = dark; for (const l of lights) l.visible = dark }
    },
    dispose() { stop(); for (const s of [...shown.values()]) remove(s) },
  }
}
export type Town = ReturnType<typeof createTown>
