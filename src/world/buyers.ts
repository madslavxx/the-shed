import { type Mesh, type Scene, Vector3 } from 'three'
import { itemType } from '../content/itemTypes'
import { type P2, PLACES as TOWN } from '../content/places'
import type { Game } from '../rules/game'
import { dealOf } from '../rules/meetups'
import { Rng } from '../rules/rng'
import type { Target } from './interact'
import { MEET } from './layout'
import { buildItem } from './models/items'
import { buildPerson, type Person, type PersonLook, posePerson } from './models/person'
import type { Box2 } from './player'

const SHIRTS = ['#ff5b96', '#39c6e8', '#ffde2e', '#7b3ff2', '#ff7a2e', '#4be36a', '#f4f0ff', '#ff4b5c'] as const
const PANTS = ['#3b4a8c', '#5b4636', '#2d2a3a', '#7a7f99', '#8a5a2b'] as const
const SKIN = ['#ffd3ad', '#f1b98a', '#c98a5b', '#94602f', '#6b4423'] as const
const HAIR = ['#2d1b12', '#6b3f1d', '#d9a441', '#c4482a', '#d8d4e0'] as const

/** The same person always turns up in the same clothes. */
export function lookFrom(seed: number): PersonLook {
  const r = new Rng({ rng: seed >>> 0 })
  return {
    shirt: r.pick(SHIRTS), pants: r.pick(PANTS), skin: r.pick(SKIN), hair: r.pick(HAIR),
    hat: r.pick(['none', 'none', 'cap', 'beanie'] as const), hatColor: r.pick(SHIRTS),
  }
}

/** Where they come from, what they walk through, and where they stand: side by side, for when several turn up at once. */
interface Way { from: P2; gate: P2; places: P2[] }
const spots = (x: number, z: number): P2[] => [{ x, z }, { x: x - 1.2, z: z + 0.5 }, { x: x + 1.2, z: z + 0.6 }, { x, z: z + 1.6 }]
const WAYS: Record<'shed' | 'gas', Way> = {
  shed: { from: { x: 11, z: 14.8 }, gate: { x: 0.4, z: 13.4 }, places: spots(MEET.x, MEET.z) },
  gas: { from: { x: TOWN.gas.x + 13, z: 15 }, gate: { x: TOWN.gas.x + 2, z: 12.8 }, places: spots(TOWN.gas.x, TOWN.gas.z) },
}
const WALK = 1.7
const STORM = 2.9
/** They stop this far from you rather than walk through you. */
const POLITE = 1.1

interface Walker {
  meetupId: string
  person: Person
  itemType: string | null
  way: Way
  place: number
  route: P2[]
  speed: number
  walked: number
  leaving: boolean
  /** Seconds left of waving, and of looking down at the thing. */
  wave: number
  inspect: number
  carried: Mesh | null
}

export const turnTo = (p: Person, dx: number, dz: number, dt: number) => {
  const want = Math.atan2(dx, dz)
  const gap = Math.atan2(Math.sin(want - p.rotation.y), Math.cos(want - p.rotation.y))
  p.rotation.y += gap * Math.min(1, dt * 7)
}

/** Everyone who is here to buy something. Who is here, and why, is decided by the rules. */
export function createBuyers(scene: Scene, game: Game, uses: { talk(meetupId: string): void }) {
  const walkers = new Map<string, Walker>()

  const add = (meetupId: string, arrived: boolean) => {
    if (walkers.has(meetupId)) return
    const d = dealOf(game.state, meetupId)
    if (!d) return
    const way = WAYS[d.m.place]
    const taken = new Set([...walkers.values()].filter(w => !w.leaving && w.way === way).map(w => w.place))
    const place = Math.max(0, way.places.findIndex((_, i) => !taken.has(i)))
    const person = buildPerson(lookFrom(d.t.buyer.look))
    const at = arrived ? way.places[place]! : way.from
    person.position.set(at.x, 0, at.z)
    person.rotation.y = arrived ? Math.PI : -Math.PI / 2
    scene.add(person)
    walkers.set(meetupId, {
      meetupId, person, itemType: d.item?.typeId ?? null, way, place, route: arrived ? [] : [way.gate, way.places[place]!],
      speed: WALK, walked: 0, leaving: false, wave: 0, inspect: 0, carried: null,
    })
  }
  const remove = (w: Walker) => {
    scene.remove(w.person)
    w.person.traverse(o => { (o as Partial<Mesh>).geometry?.dispose() })
    walkers.delete(w.meetupId)
  }
  const leave = (meetupId: string, mood: 'happy' | 'angry' | 'sad') => {
    const w = walkers.get(meetupId)
    if (!w || w.leaving) return
    w.leaving = true
    // Someone who never got past the gate just turns round.
    const { from, gate } = w.way
    w.route = w.person.position.z > gate.z - 0.5 ? [from] : [gate, from]
    w.speed = mood === 'angry' ? STORM : WALK
    w.wave = mood === 'happy' ? 1.6 : 0
    if (mood === 'happy' && w.itemType) {
      const { model, size } = itemType(w.itemType)
      w.carried = buildItem(model)
      w.carried.scale.setScalar(size === 'bulky' ? 0.6 : 0.75)
      w.carried.position.set(0, size === 'bulky' ? 0.75 : 0.95, 0.5)
      w.person.add(w.carried)
    }
  }
  /** Puts everyone where the rules say they are, with no walking. */
  const settle = () => {
    for (const w of [...walkers.values()]) remove(w)
    for (const m of game.state.meetups) if (m.state === 'waiting' || m.state === 'talking') add(m.id, true)
  }

  const stop = game.on(e => {
    if (e.type === 'buyerArrived') add(e.meetupId, false)
    else if (e.type === 'sold') leave(e.meetupId, 'happy')
    else if (e.type === 'meetupFailed') leave(e.meetupId, 'angry')
    else if (e.type === 'meetupMissed') leave(e.meetupId, 'sad')
    else if (e.type === 'loaded' || e.type === 'dayStarted') settle()
  })
  settle()

  return {
    targets(): Target[] {
      return [...walkers.values()].filter(w => !w.leaving).map(w => ({
        id: w.meetupId, object: w.person, reach: 2.8,
        prompt: `[E] Talk to ${dealOf(game.state, w.meetupId)?.t.buyer.name ?? 'them'}`,
        use: () => uses.talk(w.meetupId),
      }))
    },
    /** Where their head is, for looking them in the eye. */
    face(meetupId: string): Vector3 | null {
      const w = walkers.get(meetupId)
      return w ? w.person.position.clone().setY(1.72) : null
    },
    /** People you would bump into. Someone already on top of you does not count, or you would be stuck. */
    walls(): Box2[] {
      return [...walkers.values()].filter(w => !w.leaving).map(({ person: { position: p } }) =>
        ({ minX: p.x - 0.22, maxX: p.x + 0.22, minZ: p.z - 0.22, maxZ: p.z + 0.22 }))
    },
    /** `speaking`: nobody walks off while their last words are still on screen. */
    update(dt: number, eye: Vector3, speaking = false) {
      for (const w of [...walkers.values()]) {
        const { person } = w
        const { position: p } = person
        const { arms, head } = person.userData
        const talking = !w.leaving && game.state.meetups.some(m => m.id === w.meetupId && m.state === 'talking')
        if (talking && w.inspect === 0) w.inspect = 1.2
        const next = w.route[0]
        const blocked = !w.leaving && Math.hypot(eye.x - p.x, eye.z - p.z) < POLITE
        const moving = next && !talking && !blocked && !(speaking && w.leaving) && w.wave <= 0
        if (moving) {
          const dx = next.x - p.x
          const dz = next.z - p.z
          const left = Math.hypot(dx, dz)
          const step = Math.min(left, w.speed * dt)
          if (left > 0.001) { p.x += (dx / left) * step; p.z += (dz / left) * step }
          w.walked += step
          turnTo(person, dx, dz, dt)
          if (left - step < 0.05) w.route.shift()
          if (w.leaving && !w.route.length) { remove(w); continue }
        } else turnTo(person, eye.x - p.x, eye.z - p.z, dt)
        posePerson(person, w.walked, moving ? 1 : 0)
        p.y = moving ? Math.abs(Math.sin(w.walked * 4.2)) * 0.05 : 0
        if (w.carried) arms[0].rotation.x = arms[1].rotation.x = -1.15
        if (w.wave > 0) { w.wave -= dt; arms[1].rotation.x = 0; arms[1].rotation.z = 2.5 + Math.sin(w.wave * 14) * 0.35 } else arms[1].rotation.z = 0.16
        if (w.inspect > 0) w.inspect = Math.max(0.001, w.inspect - dt)
        head.rotation.x = w.inspect > 0.001 ? 0.4 : 0
      }
    },
    dispose() { stop(); for (const w of [...walkers.values()]) remove(w) },
  }
}
