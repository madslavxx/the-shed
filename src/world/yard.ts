import { Fog, type Group, type Mesh, type Object3D, type Scene, Vector3 } from 'three'
import { CONDITION_NAMES, itemType, nameOf } from '../content/itemTypes'
import type { Game } from '../rules/game'
import type { Item } from '../rules/types'
import { clockOf } from '../rules/clock'
import { powerOff } from '../rules/debt'
import { daylight } from './daylight'
import type { Target } from './interact'
import { CURBS, DOORSTEP } from '../content/places'
import { product } from '../content/products'
import { inCrate } from '../rules/crates'
import { CARTON, inShed, onShelf, type Placed, SHELF, WALLS } from './layout'
import { createLights } from './lights'
import { buildBox, buildCarton } from './models/bulk'
import { buildItem } from './models/items'
import { buildShed } from './models/shed'
import { buildSurroundings } from './models/yardBits'
import { createSky } from './sky'

export interface YardUses { computer(): void; bed(): void; note(): void; item(item: Item): void; box(deliveryId: string): void; crate(crateId: string): void }

const RADIUS = { small: 0.17, medium: 0.32, bulky: 0.45 } as const
export const radiusOf = (i: Item) => RADIUS[itemType(i.typeId).size]

/** Builds the place and keeps the things in it matching the game. */
export function createYard(scene: Scene, game: Game, uses: YardUses) {
  const sky = createSky()
  const { sun, fill } = createLights()
  const shed = buildShed()
  const fog = new Fog('#bdf0fb', 60, 300)
  scene.fog = fog
  scene.add(sky.mesh, sun, sun.target, fill, buildSurroundings(), shed.group)

  const models = new Map<string, Mesh>()
  const curbSpots = CURBS.map(s => new Vector3(s.x, 0.035, s.z))

  const sync = () => {
    const seen = new Set<string>()
    for (const item of game.state.items) {
      const { where } = item
      if (where.at !== 'curb' && where.at !== 'placed') continue
      seen.add(item.id)
      let m = models.get(item.id)
      if (!m) { m = buildItem(itemType(item.typeId).model); models.set(item.id, m); scene.add(m) }
      if (where.at === 'curb') {
        m.position.copy(curbSpots[where.spot]!)
        m.rotation.y = where.spot * 0.7 - 0.6 + (CURBS[where.spot]!.z > 17 ? Math.PI : 0)
      } else {
        m.position.set(where.x, onShelf(where.x, where.z) ? SHELF.y : where.zone === 'shed' ? 0.025 : 0.01, where.z)
        m.rotation.y = where.yaw
      }
    }
    for (const [id, m] of models) {
      if (seen.has(id)) continue
      scene.remove(m)
      m.geometry.dispose()
      models.delete(id)
    }
  }
  // ---- Boxes at the door and cartons on the floor
  const boxes = new Map<string, Mesh>()
  const cartons = new Map<string, { group: Group; left: number; born: number }>()
  /** One of each product, shared by every carton with it in. */
  const samples = new Map<string, Mesh>()
  const sampleOf = (id: string) => { let m = samples.get(id); if (!m) { m = buildItem(itemType(id).model); samples.set(id, m) } return m }
  const throwOut = (g: Group) => { scene.remove(g); (g.children[0] as Mesh).geometry.dispose() }
  const outside = () => game.state.deliveries.filter(d => d.state === 'outside')
  const syncBoxes = () => {
    const here = outside().slice(0, DOORSTEP.length)
    here.forEach((d, i) => {
      let m = boxes.get(d.id)
      if (!m) { m = buildBox(); boxes.set(d.id, m); scene.add(m) }
      m.position.set(DOORSTEP[i]!.x, DOORSTEP[i]!.y, DOORSTEP[i]!.z)
      m.rotation.y = i % 2 ? 0.05 : -0.04
    })
    for (const [id, m] of boxes) if (!here.some(d => d.id === id)) { scene.remove(m); m.geometry.dispose(); boxes.delete(id) }
    for (const c of game.state.crates) {
      const left = inCrate(game.state, c.id).length
      const have = cartons.get(c.id)
      if (have?.left === left) continue
      if (have) throwOut(have.group)
      const group = buildCarton(sampleOf(c.productId), left)
      group.position.set(c.x, 0.026, c.z)
      group.rotation.y = c.yaw
      scene.add(group)
      cartons.set(c.id, { group, left, born: have ? have.born : performance.now() })
    }
    for (const [id, c] of cartons) if (!game.state.crates.some(x => x.id === id)) { throwOut(c.group); cartons.delete(id) }
  }
  syncBoxes()

  const stop = game.on(e => {
    if (e.type === 'loaded') {
      for (const c of cartons.values()) throwOut(c.group)
      cartons.clear()
    }
    if (e.type === 'loaded' || e.type === 'changed' || e.type === 'boxArrived' || e.type === 'dayStarted') syncBoxes()
    if (e.type === 'loaded') {
      // Another game may use the same ids for different things.
      for (const m of models.values()) { scene.remove(m); m.geometry.dispose() }
      models.clear()
      sync()
    }
    if (e.type === 'itemMoved' || e.type === 'sold' || e.type === 'dayStarted') sync()
  })
  sync()

  const fixed: Target[] = [
    { id: 'computer', object: shed.monitor, prompt: '[E] Use the computer', use: uses.computer },
    { id: 'note', object: shed.note, prompt: '[E] Read Dad’s note', use: uses.note },
    { id: 'bed', object: shed.bed, prompt: '[E] Sleep', use: uses.bed },
  ]
  let litFor = -1

  return {
    walls: WALLS,
    monitor: shed.monitor as Object3D,
    note: shed.note as Object3D,
    curbSpots,
    inShed,
    model: (itemId: string) => models.get(itemId),
    /** What already takes up room on the ground. */
    placed(): Placed[] {
      return game.state.items.flatMap((i): Placed[] => (i.where.at === 'placed' ? [{ x: i.where.x, z: i.where.z, r: radiusOf(i) }]
        : i.where.at === 'curb' ? [{ ...CURBS[i.where.spot]!, r: radiusOf(i) }] : []))
        .concat(game.state.crates.map(c => ({ x: c.x, z: c.z, r: CARTON })), outside().slice(0, 2).map((_, i) => ({ x: DOORSTEP[i]!.x, z: DOORSTEP[i]!.z, r: CARTON })))
    },
    targets(): Target[] {
      fixed[0]!.prompt = powerOff(game.state) ? '[E] It is unplugged. Dinner is until 8.' : '[E] Use the computer'
      return [...fixed, ...game.state.items.flatMap(item => {
        const object = models.get(item.id)
        return object ? [{ id: item.id, object, prompt: `[E] Pick up ${itemType(item.typeId).name} (${CONDITION_NAMES[item.condition]})`, use: () => uses.item(item) }] : []
      }), ...outside().flatMap(d => {
        const object = boxes.get(d.id)
        return object ? [{ id: `box:${d.id}`, object, prompt: `[E] Open the box (${d.count} × ${product(d.productId).listedAs})`, use: () => uses.box(d.id) }] : []
      }), ...game.state.crates.flatMap(c => {
        const have = cartons.get(c.id)
        return have ? [{ id: `crate:${c.id}`, object: have.group, prompt: `[E] Take one out: ${nameOf(c.productId)} (${have.left} left)`, use: () => uses.crate(c.id) }] : []
      })]
    },
    update(eye: Vector3) {
      sky.mesh.position.copy(eye)
      for (const { group, born } of cartons.values()) {
        const t = (performance.now() - born) / 450
        group.scale.setScalar(t >= 1 ? 1 : 1 + Math.sin(t * Math.PI * 2.5) * 0.22 * (1 - t))
      }
      shed.power(!powerOff(game.state))
      const { minuteOfDay } = clockOf(game.state.now)
      if (minuteOfDay === litFor) return
      litFor = minuteOfDay
      const l = daylight(minuteOfDay)
      sun.intensity = l.sun; sun.color.copy(l.sunColor)
      fill.intensity = l.fill; fill.color.copy(l.fillColor)
      sky.setColors(l.high, l.low, l.dots)
      fog.color.copy(l.low)
    },
    dispose() { stop() },
  }
}
export type Yard = ReturnType<typeof createYard>
