import { Fog, type Mesh, type Object3D, type Scene, Vector3 } from 'three'
import { CONDITION_NAMES, itemType } from '../content/itemTypes'
import type { Game } from '../rules/game'
import type { Item } from '../rules/types'
import { clockOf } from '../rules/clock'
import { powerOff } from '../rules/debt'
import { daylight } from './daylight'
import type { Target } from './interact'
import { CURBS } from '../content/places'
import { inShed, onShelf, type Placed, SHELF, WALLS } from './layout'
import { createLights } from './lights'
import { buildItem } from './models/items'
import { buildShed } from './models/shed'
import { buildSurroundings } from './models/yardBits'
import { createSky } from './sky'

export interface YardUses { computer(): void; bed(): void; note(): void; item(item: Item): void }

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
  const stop = game.on(e => {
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
      return game.state.items.flatMap(i => (i.where.at === 'placed' ? [{ x: i.where.x, z: i.where.z, r: radiusOf(i) }]
        : i.where.at === 'curb' ? [{ ...CURBS[i.where.spot]!, r: radiusOf(i) }] : []))
    },
    targets(): Target[] {
      fixed[0]!.prompt = powerOff(game.state) ? '[E] It is unplugged. Dinner is until 8.' : '[E] Use the computer'
      return [...fixed, ...game.state.items.flatMap(item => {
        const object = models.get(item.id)
        return object ? [{ id: item.id, object, prompt: `[E] Pick up ${itemType(item.typeId).name} (${CONDITION_NAMES[item.condition]})`, use: () => uses.item(item) }] : []
      })]
    },
    update(eye: Vector3) {
      sky.mesh.position.copy(eye)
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
