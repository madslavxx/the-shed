import { ITEM_TYPES } from '../content/itemTypes'
import type { GameState } from './types'

const VERSION = 1

export type Decoded = { ok: true; state: GameState } | { ok: false; reason: 'corrupt' | 'newer' }

export const encode = (s: Readonly<GameState>): string => JSON.stringify(s)

type Check = (v: unknown) => boolean
const num: Check = v => typeof v === 'number' && Number.isFinite(v)
const count: Check = v => num(v) && (v as number) >= 0
const text: Check = v => typeof v === 'string'
const flag: Check = v => typeof v === 'boolean'
const oneOf = (...options: unknown[]): Check => v => options.includes(v)
const orNull = (c: Check): Check => v => v === null || c(v)
const list = (c: Check, min = 0): Check => v => Array.isArray(v) && v.length >= min && v.every(c)
const shape = (fields: Record<string, Check>): Check => v =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
  && Object.entries(fields).every(([k, c]) => c((v as Record<string, unknown>)[k]))
const map = (c: Check): Check => v => typeof v === 'object' && v !== null && !Array.isArray(v) && Object.values(v).every(c)

const where: Check = v =>
  shape({ at: oneOf('hands', 'pockets') })(v)
  || shape({ at: oneOf('curb'), spot: count })(v)
  || shape({ at: oneOf('placed'), zone: oneOf('shed', 'yard'), x: num, z: num, yaw: num })(v)

const state = shape({
  seed: num, rng: count, nextId: count, now: count, cash: count,
  items: list(shape({
    id: text, typeId: oneOf(...ITEM_TYPES.map(t => t.id)), condition: oneOf('junk', 'worn', 'good', 'likeNew'),
    paid: count, where, since: num, caught: count,
  })),
  listings: list(shape({
    id: text, itemId: text, photo: orNull(text), photoScore: count, tone: oneOf('honest', 'hyped', 'lying'), title: text,
    price: count, postedAt: count, status: oneOf('live', 'agreed', 'sold', 'removed'),
  })),
  threads: list(shape({
    id: text, listingId: text, offer: count, agreed: orNull(count), slots: list(count), unread: flag,
    state: oneOf('open', 'scheduling', 'booked', 'dead'), pending: orNull(shape({ at: count, ask: count })),
    messages: list(shape({ from: oneOf('me', 'them'), text, at: count }), 1),
    buyer: shape({ id: text, name: text, kind: oneOf('ordinary', 'lowballer'), max: count, patience: num, look: count }),
  })),
  meetups: list(shape({
    id: text, threadId: text, at: count, price: count, finalOffer: orNull(count), warned: flag, line: text,
    state: oneOf('booked', 'waiting', 'talking', 'sold', 'refused', 'missed'),
  })),
  reviews: list(shape({ stars: oneOf(1, 2, 3, 4, 5), text, at: count })),
  stats: shape({ sold: count, earned: count }),
  worth: list(shape({ day: count, total: num })),
  flags: map(flag),
})

/** Reads a save, refusing anything that could put impossible values into a running game. */
export function decode(source: string): Decoded {
  let v: unknown
  try { v = JSON.parse(source) } catch { return { ok: false, reason: 'corrupt' } }
  if (!shape({ version: num })(v)) return { ok: false, reason: 'corrupt' }
  if ((v as { version: number }).version > VERSION) return { ok: false, reason: 'newer' }
  return state(v) ? { ok: true, state: v as GameState } : { ok: false, reason: 'corrupt' }
}
