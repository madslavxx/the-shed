import { type Scene, Vector3 } from 'three'
import type { Who } from '../content/folkLines'
import { DAY } from '../rules/clock'
import type { Game } from '../rules/game'
import { isOpen } from '../rules/shops'
import { lookFrom, turnTo } from './buyers'
import type { Target } from './interact'
import { HOUSE } from './layout'
import { buildPerson, type Person, type PersonLook, posePerson } from './models/person'
import type { Box2 } from './player'
import { keeperAt, LANDLORD, shopById } from './townMap'

export interface Folk {
  id: string
  who: Who
  name: string
  look: number
  wears?: Partial<PersonLook>
  x: number
  z: number
  yaw: number
  y?: number
  /** Passers-by wander between here and there. */
  to?: number
}
const NEAR = 12.6
const FAR = 21.35
const passer = (n: number, name: string, x: number, to: number, z: number): Folk => ({ id: `folk:passer${n}`, who: 'passer', name, look: n * 7919 + 11, x, z, to, yaw: 0 })

/** Everyone in town who is not here to buy something. */
export const FOLK: Folk[] = [
  { id: 'folk:thrift', who: 'thrift', name: 'Dot', look: 5, wears: { hat: 'none', hair: '#d8d4e0', shirt: '#4be36a' }, ...keeperAt(shopById('thrift')) },
  { id: 'folk:pawn', who: 'pawn', name: 'Vince', look: 21, ...keeperAt(shopById('pawn')) },
  { id: 'folk:post', who: 'post', name: 'Mr. Lund', look: 34, wears: { hat: 'cap', hatColor: '#3b4a8c', shirt: '#39c6e8' }, ...keeperAt(shopById('post')) },
  { id: 'folk:mom', who: 'mom', name: 'Mom', look: 8, wears: { hat: 'none', hair: '#c4482a', shirt: '#ff5b96' }, x: HOUSE.x - 1.3, z: HOUSE.z + 3.25, y: 0.18, yaw: 0 },
  { id: 'folk:landlord', who: 'landlord', name: 'The landlord', look: 55, ...LANDLORD },
  passer(1, 'Someone with a soup', 88, 102, NEAR), passer(2, 'A man with keys', 130, 152, NEAR), passer(3, 'A jogger, resting', 156, 172, NEAR), passer(4, 'Someone in a hurry', 200, 226, NEAR),
  passer(5, 'A woman with a clipboard', 87, 105, FAR), passer(6, 'Somebody’s uncle', 110, 150, FAR), passer(7, 'A tall teenager', 175, 208, FAR), passer(8, 'The neighbor', 30, 66, NEAR),
]

const PACE = 1.2
const POLITE = 1.3
const HOP = 0.45

interface Body { f: Folk; person: Person; forward: boolean; walked: number; pause: number; hop: number; aside: number }

export function createFolk(scene: Scene, game: Game, uses: { talk(f: Folk): void }) {
  const bodies: Body[] = FOLK.map((f, i) => {
    const person = buildPerson({ ...lookFrom(f.look), ...f.wears })
    person.position.set(f.to === undefined ? f.x : f.x + (f.to - f.x) * ((i * 0.37) % 1), f.y ?? 0, f.z)
    person.rotation.y = f.yaw
    scene.add(person)
    return { f, person, forward: i % 2 === 0, walked: i, pause: 0, hop: 0, aside: 0 }
  })
  const isOut = ({ who }: Folk, i: number) => {
    const m = game.state.now % DAY
    if (who === 'mom') return m >= 7 * 60 && m < 22 * 60
    // Two of them never seem to go home.
    if (who === 'passer') return i % 4 === 0 || (m >= 8 * 60 && m < 21 * 60)
    return isOpen(game.state.now)
  }

  return {
    targets(): Target[] {
      return bodies.filter(b => b.person.visible).map(b => ({ id: b.f.id, object: b.person, reach: 2.8, prompt: `[E] Talk to ${b.f.name}`, use: () => uses.talk(b.f) }))
    },
    face(id: string): Vector3 | null {
      const b = bodies.find(x => x.f.id === id)
      return b ? b.person.position.clone().setY(1.72 + (b.f.y ?? 0)) : null
    },
    walls(): Box2[] {
      return bodies.filter(b => b.person.visible && b.f.to !== undefined).map(({ person: { position: p } }) => ({ minX: p.x - 0.22, maxX: p.x + 0.22, minZ: p.z - 0.22, maxZ: p.z + 0.22 }))
    },
    update(dt: number, eye: Vector3, now: { bike?: { x: number; z: number; speed: number } | null; talkingTo?: string | null } = {}) {
      bodies.forEach((b, i) => {
        const { f, person } = b
        const p = person.position
        person.visible = isOut(f, i)
        if (!person.visible) return
        const away = Math.hypot(eye.x - p.x, eye.z - p.z)
        // Out of sight, only their walk goes on.
        const seen = away < 90
        const listening = now.talkingTo === f.id
        if (f.to === undefined) {
          if (!seen) return
          if (away < 5) turnTo(person, eye.x - p.x, eye.z - p.z, dt)
          else turnTo(person, Math.sin(f.yaw), Math.cos(f.yaw), dt)
          posePerson(person, 0, 0)
          return
        }
        const { bike } = now
        if (bike && Math.abs(bike.speed) > 1.5 && Math.hypot(bike.x - p.x, bike.z - p.z) < 2.6 && b.hop <= 0) b.hop = HOP
        // Away from the road, against the shops.
        const side = f.z > 17 ? 1 : -1
        b.aside += ((b.hop > 0 ? 0.5 : 0) - b.aside) * Math.min(1, dt * (b.hop > 0 ? 9 : 1.2))
        b.hop = Math.max(0, b.hop - dt)
        b.pause = Math.max(0, b.pause - dt)
        const walking = !listening && away > POLITE && b.pause <= 0 && b.hop <= 0
        if (walking) {
          const goal = b.forward ? f.to : f.x
          const left = goal - p.x
          const step = Math.min(Math.abs(left), PACE * dt)
          p.x += Math.sign(left) * step
          b.walked += step
          turnTo(person, left, 0, dt)
          if (Math.abs(left) - step < 0.05) { b.forward = !b.forward; b.pause = 2 + (i % 3) }
        } else if (away < 4) turnTo(person, eye.x - p.x, eye.z - p.z, dt)
        p.z = f.z + side * b.aside
        p.y = b.hop > 0 ? Math.sin((b.hop / HOP) * Math.PI) * 0.35 : walking ? Math.abs(Math.sin(b.walked * 4.2)) * 0.05 : 0
        if (seen) posePerson(person, b.walked, walking ? 1 : 0)
      })
    },
  }
}
