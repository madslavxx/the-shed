import { Group, type Mesh, type Scene } from 'three'
import { itemType } from '../content/itemTypes'
import type { P2 } from '../content/places'
import type { Game } from '../rules/game'
import type { Target } from './interact'
import { SHED, WALLS } from './layout'
import { buildBicycle, RACK } from './models/bicycle'
import { buildItem } from './models/items'
import type { Box2, MoveInput } from './player'
import { DOOR_HALF, SHOPS } from './townMap'

export interface Bike { x: number; z: number; yaw: number; speed: number }

const TOP = 6.4
const PUSH = TOP / 1.2
const BRAKE = 9
const ROLL = 2.4
const BACK = 1.2
const TURN = 1.7
const LEAN = 0.9
export const BIKE_RADIUS = 0.4
const STEP = 1 / 120

/** Indoors. There are standards, even here. */
export const NO_BIKES: Box2[] = [
  { minX: -SHED.w, maxX: SHED.w, minZ: -SHED.d, maxZ: SHED.d + 0.1 },
  ...SHOPS.map(s => ({ minX: s.x - s.w / 2, maxX: s.x + s.w / 2, minZ: s.far ? s.front : s.front - s.depth, maxZ: s.far ? s.front + s.depth : s.front })),
]
const touching = (x: number, z: number, w: Box2, r: number) => x > w.minX - r && x < w.maxX + r && z > w.minZ - r && z < w.maxZ + r
const round = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

/** One step of riding, in slices short enough that every frame rate gives the same path. `look`: which way your head points. */
export function stepBike(b: Bike, i: MoveInput, dt: number, walls: Box2[], look = b.yaw): Bike {
  let { x, z, yaw, speed } = b
  const n = Math.max(1, Math.ceil(dt / STEP - 1e-6))
  const t = dt / n
  for (let k = 0; k < n; k++) {
    const { forward } = i
    if (forward > 0) speed = Math.min(TOP, speed + PUSH * forward * t)
    else if (forward < 0) speed = speed > 0 ? Math.max(0, speed - BRAKE * t) : Math.max(-BACK, speed - PUSH * t)
    else speed = speed > 0 ? Math.max(0, speed - ROLL * t) : Math.min(0, speed + BRAKE * t)
    if (!speed) continue
    // Pedalling against a wall still turns the handlebars, or you would be stuck there.
    const grip = Math.max(forward > 0 ? 0.6 : 0, Math.min(1, Math.abs(speed) / 1.5)) * Math.sign(speed)
    yaw += (-i.right * TURN + Math.max(-1, Math.min(1, round(look - yaw))) * (i.right ? 0 : LEAN)) * grip * t
    const dx = -Math.sin(yaw) * speed * t
    const dz = -Math.cos(yaw) * speed * t
    const stop = (nx: number, nz: number) => walls.some(w => touching(nx, nz, w, BIKE_RADIUS) && !touching(x, z, w, BIKE_RADIUS))
    const wantX = x + dx
    const okX = !stop(wantX, z)
    if (okX) x = wantX
    const okZ = !stop(x, z + dz)
    if (okZ) z += dz
    // Scraping along costs speed: all of it, head on.
    if (!okX || !okZ) speed = Math.sign(speed) * Math.min(Math.abs(speed), Math.hypot(okX ? dx : 0, okZ ? dz : 0) / t)
  }
  return { x, z, yaw, speed }
}

/** Where your feet land: beside it if there is room, else in front or behind, else where the saddle was. Never indoors. */
export function stepOff(b: { x: number; z: number; yaw: number }, walls: Box2[]): P2 {
  for (const away of [0.8, 1.1]) for (const a of [-Math.PI / 2, Math.PI / 2, Math.PI, 0]) {
    const p = { x: b.x - Math.sin(b.yaw + a) * away, z: b.z - Math.cos(b.yaw + a) * away }
    if (![...walls, ...NO_BIKES].some(w => touching(p.x, p.z, w, 0.3))) return p
  }
  return { x: b.x, z: b.z }
}

/** In front of a door. A bike left here blocks nobody, so it can never shut you in or out. */
const DOORWAYS: Box2[] = [
  { minX: -SHED.door, maxX: SHED.door, minZ: SHED.d, maxZ: SHED.d + 1.2 },
  ...SHOPS.map(s => ({ minX: s.x - DOOR_HALF, maxX: s.x + DOOR_HALF, minZ: s.far ? s.front - 1.2 : s.front, maxZ: s.far ? s.front : s.front + 1.2 })),
]
const overlap = (a: Box2, b: Box2) => a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ

/** What a parked bike blocks. */
export function parkedBox({ x, z, yaw }: { x: number; z: number; yaw: number }): Box2[] {
  const along = Math.abs(Math.sin(yaw)) * 0.7 + 0.2
  const deep = Math.abs(Math.cos(yaw)) * 0.7 + 0.2
  const box = { minX: x - along, maxX: x + along, minZ: z - deep, maxZ: z + deep }
  return DOORWAYS.some(d => overlap(box, d)) ? [] : [box]
}

/** Your bike: where it stands, what is strapped to it, and riding it. */
export function createBike(scene: Scene, game: Game, uses: { ride(): void; strap(): void; take(): void }) {
  const group = new Group()
  const model = buildBicycle()
  group.add(model)
  scene.add(group)
  let riding: Bike | null = null
  let load: { id: string; model: Mesh } | null = null

  const pose = () => {
    const b = riding ?? game.state.bike
    group.position.set(b.x, 0, b.z)
    group.rotation.set(0, b.yaw + Math.PI / 2, 0)
    // Parked, it leans.
    model.rotation.x = riding ? 0 : 0.16
    if (load) load.model.rotation.x = model.rotation.x
  }
  const sync = () => {
    const item = game.state.items.find(i => i.where.at === 'bike')
    if (item?.id !== load?.id) {
      if (load) { group.remove(load.model); load.model.geometry.dispose(); load = null }
      if (item) {
        const m = buildItem(itemType(item.typeId).model)
        m.scale.setScalar(0.72)
        m.position.set(RACK.x, RACK.y, 0)
        m.rotation.y = Math.PI / 2
        group.add(m)
        load = { id: item.id, model: m }
      }
    }
    pose()
  }
  const stop = game.on(e => {
    if (e.type === 'loaded' && load) { group.remove(load.model); load.model.geometry.dispose(); load = null }
    if (e.type === 'loaded' || e.type === 'dayStarted') riding = null
    if (e.type === 'loaded' || e.type === 'dayStarted' || e.type === 'itemMoved' || e.type === 'sold' || e.type === 'changed') sync()
  })
  sync()

  const park = () => { if (riding) game.dispatch({ type: 'parkBike', x: riding.x, z: riding.z, yaw: riding.yaw }) }
  return {
    get riding(): Bike | null { return riding },
    mount() { riding = { ...game.state.bike, speed: 0 }; pose() },
    step(i: MoveInput, dt: number, walls: Box2[], look: number) { if (riding) { riding = stepBike(riding, i, dt, [...walls, ...NO_BIKES], look); pose() } },
    /** So a save made mid-ride leaves the bike where you are. */
    park,
    /** Gets off. Returns where you now stand. */
    dismount(): P2 {
      const at = riding ?? game.state.bike
      park()
      riding = null
      pose()
      return stepOff(at, WALLS)
    },
    walls(): Box2[] {
      return riding ? [] : parkedBox(game.state.bike)
    },
    targets(): Target[] {
      if (riding) return []
      const { items } = game.state
      const inHands = items.find(i => i.where.at === 'hands')
      const strapped = items.find(i => i.where.at === 'bike')
      const fits = inHands && itemType(inHands.typeId).size === 'medium' && !strapped
      const list: Target[] = [{
        id: 'bike', object: model, prompt: fits ? `[E] Strap ${itemType(inHands.typeId).name} to the bike` : '[E] Ride the bike', use: inHands ? uses.strap : uses.ride,
      }]
      if (load && strapped && !inHands) list.push({ id: strapped.id, object: load.model, prompt: `[E] Take ${itemType(strapped.typeId).name} off the bike`, use: uses.take })
      return list
    },
    dispose() { stop() },
  }
}
