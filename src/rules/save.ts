import { ITEM_TYPES } from '../content/itemTypes'
import { PRODUCTS } from '../content/products'
import { BIKE_HOME, CURBS, DRIVEWAYS } from '../content/places'
import { rentsDueBy } from './clock'
import type { GameState } from './types'

const VERSION = 3

export type Decoded = { ok: true; state: GameState } | { ok: false; reason: 'corrupt' | 'newer' }

export const encode = (s: Readonly<GameState>): string => JSON.stringify(s)

type Check = (v: unknown) => boolean
const num: Check = v => typeof v === 'number' && Number.isFinite(v)
const whole: Check = v => Number.isInteger(v)
/** Times, money and tallies. A fraction in any of these could stop the clock for good. */
const count: Check = v => whole(v) && (v as number) >= 0
const share: Check = v => num(v) && (v as number) >= 0
const text: Check = v => typeof v === 'string'
const flag: Check = v => typeof v === 'boolean'
const oneOf = (...options: unknown[]): Check => v => options.includes(v)
const maybe = (c: Check): Check => v => v === undefined || c(v)
const orNull = (c: Check): Check => v => v === null || c(v)
const below = (n: number): Check => v => count(v) && (v as number) < n
const list = (c: Check, min = 0): Check => v => Array.isArray(v) && v.length >= min && v.every(c)
const shape = (fields: Record<string, Check>): Check => v =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
  && Object.entries(fields).every(([k, c]) => c((v as Record<string, unknown>)[k]))
const map = (c: Check): Check => v => typeof v === 'object' && v !== null && !Array.isArray(v) && Object.values(v).every(c)

const typeId: Check = v => ITEM_TYPES.some(t => t.id === v)
const productId: Check = v => PRODUCTS.some(p => p.id === v)
const reviews = list(shape({ stars: oneOf(1, 2, 3, 4, 5), text, at: count }))
const condition = oneOf('junk', 'worn', 'good', 'likeNew')
const messages = list(shape({ from: oneOf('me', 'them'), text, at: count }), 1)

const where: Check = v =>
  shape({ at: oneOf('hands', 'pockets', 'bike') })(v)
  || shape({ at: oneOf('crate'), crateId: text })(v)
  || shape({ at: oneOf('curb'), spot: below(CURBS.length) })(v)
  || shape({ at: oneOf('placed'), zone: oneOf('shed', 'yard'), x: num, z: num, yaw: num })(v)

const state = shape({
  seed: num, rng: count, nextId: count, now: count, cash: count,
  items: list(shape({ id: text, typeId, condition, paid: count, where, since: whole, caught: count })),
  listings: list(shape({
    id: text, itemId: text, photo: orNull(text), photoScore: share, tone: oneOf('honest', 'hyped', 'lying'), title: text,
    price: count, postedAt: count, status: oneOf('live', 'agreed', 'sold', 'removed'), ships: flag, again: flag, got: maybe(whole), cost: maybe(count),
  })),
  threads: list(shape({
    id: text, listingId: text, offer: count, agreed: orNull(count), slots: list(count), unread: flag, cleared: maybe(flag),
    state: oneOf('open', 'scheduling', 'booked', 'dead'), pending: orNull(shape({ at: count, ask: count })), messages,
    buyer: shape({
      id: text, name: text, kind: oneOf('ordinary', 'lowballer', 'noShow', 'trader', 'oversharer'), max: count, patience: whole, look: count,
    }),
    trade: orNull(shape({ typeId, condition })),
  })),
  meetups: list(shape({
    id: text, threadId: text, at: count, price: count, finalOffer: orNull(count), warned: flag, line: text,
    state: oneOf('booked', 'waiting', 'talking', 'sold', 'refused', 'missed', 'noShow'),
    place: oneOf('shed', 'gas'), comes: flag, extra: count, heard: count,
  })),
  reviews,
  stats: shape({ sold: count, earned: count }),
  worth: list(shape({ day: count, total: whole })),
  flags: map(flag),
  owed: count, owedSince: orNull(count), rentsTaken: count,
  fridge: list(shape({ text, amount: whole, at: count })),
  bike: shape({ x: num, z: num, yaw: num }),
  thrift: list(shape({ typeId, condition, price: count, sold: flag })),
  pawned: list(shape({ typeId, at: count })),
  purchases: list(shape({
    id: text, adKey: text, typeId, claims: condition, condition, title: text, seller: text, asking: count, lowest: count, offer: count,
    patience: whole, messages, driveway: below(DRIVEWAYS.length), until: orNull(count), pending: orNull(shape({ at: count, offer: count })),
    unread: flag, cleared: maybe(flag), state: oneOf('open', 'agreed', 'collected', 'walked', 'dead'),
  })),
  orders: list(shape({
    id: text, listingId: text, itemId: text, typeId, buyer: text, price: count, postage: count, lie: count, shipBy: count,
    payAt: orNull(count), refundAt: orNull(count), state: oneOf('ordered', 'sent', 'paid', 'refunded', 'cancelled'),
  })),
  deeds: list(shape({ kind: oneOf('sold', 'lied', 'missed', 'listened', 'refunded'), name: text, typeId, at: count })),
  texts: list(shape({ from: text, text, at: count })),
  deliveries: list(shape({ id: text, productId, count: oneOf(1, 5, 10, 25), paid: count, orderedAt: count, arrivesAt: count, state: oneOf('coming', 'outside') })),
  crates: list(shape({ id: text, productId, x: num, z: num, yaw: num })),
  soldLately: list(shape({ typeId, at: count })),
  store: orNull(shape({
    open: flag, paidUntil: count, name: text, theme: text, headline: text, claims: list(text), productId: orNull(productId), price: count,
    ads: list(shape({ at: count, spent: count })), made: whole,
    totals: maybe(shape({ sales: count, factory: count, ads: count, fees: count, back: count, before: whole })),
    days: list(shape({ day: count, visitors: count, orders: count, ads: count, made: whole })), reviews,
  })),
  sales: list(shape({
    id: text, productId, customer: text, price: count, cost: count, at: count, state: oneOf('pending', 'paid'),
    trouble: orNull(shape({
      at: count, mood: oneOf('mild', 'angry'), text, until: count, state: oneOf('coming', 'open', 'refunded', 'discounted', 'soothed', 'ignored'), cost: count,
    })),
  })),
})

/** Everything still going on must point at something that exists. */
function joinsUp(s: GameState): boolean {
  const items = new Set(s.items.map(i => i.id))
  const listings = new Set(s.listings.map(l => l.id))
  const threads = new Set(s.threads.map(t => t.id))
  const crates = new Set(s.crates.map(c => c.id))
  const active = ['booked', 'waiting', 'talking']
  return s.listings.every(l => (l.status !== 'live' && l.status !== 'agreed') || items.has(l.itemId))
    && s.items.every(i => i.where.at !== 'crate' || crates.has(i.where.crateId))
    && s.threads.every(t => t.state === 'dead' || listings.has(t.listingId))
    && s.meetups.every(m => !active.includes(m.state) || threads.has(m.threadId))
    && s.orders.every(o => o.state !== 'ordered' || items.has(o.itemId))
}

type Loose = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any
/** Marks the weeks before there was rent, so nobody writes about them. */
const quietWeeks = (flags: unknown, weeks: number) =>
  (typeof flags === 'object' && flags && !Array.isArray(flags) ? { ...flags, ...Object.fromEntries(Array.from({ length: weeks }, (_, i) => [`noRent:${i}`, true])) } : flags)
const each = (v: unknown, extra: Loose) => (Array.isArray(v) ? v.map(x => ({ ...extra, ...x })) : v)

/** One step for each version, from the oldest on. A step only fills in what that version did not have. */
const UPGRADES: ((s: Loose) => Loose)[] = [
  s => {
    // A broken clock is refused later. Here it must not turn into an endless list of weeks.
    const weeks = count(s.now) && s.now < 1e7 ? rentsDueBy(s.now) : 0
    return {
      ...s, version: 2, flags: quietWeeks(s.flags, weeks),
      listings: each(s.listings, { ships: false }),
      threads: each(s.threads, { trade: null }),
      meetups: each(s.meetups, { place: 'shed', comes: true, extra: 0, heard: 0 }),
      // No back rent for weeks when there was no rent.
      owed: 0, owedSince: null, fridge: [], rentsTaken: count(s.now) ? rentsDueBy(s.now) : 0,
      bike: { ...BIKE_HOME }, thrift: [], pawned: [], purchases: [], orders: [], deeds: [], texts: [],
    }
  },
  s => ({ ...s, version: 3, listings: each(s.listings, { again: false }), deliveries: [], crates: [], soldLately: [], store: null, sales: [] }),
]

/** Reads a save, refusing anything that could put impossible values into a running game. */
export function decode(source: string): Decoded {
  let v: unknown
  try { v = JSON.parse(source) } catch { return { ok: false, reason: 'corrupt' } }
  if (!shape({ version: num })(v)) return { ok: false, reason: 'corrupt' }
  if ((v as { version: number }).version > VERSION) return { ok: false, reason: 'newer' }
  const { version } = v as { version: number }
  if (!Number.isInteger(version) || version < 1) return { ok: false, reason: 'corrupt' }
  let s = v as Loose
  for (const upgrade of UPGRADES.slice(version - 1)) s = upgrade(s)
  // Games saved while the town was being built had no texts yet.
  s.texts ??= []
  return state(s) && joinsUp(s as GameState) ? { ok: true, state: s as GameState } : { ok: false, reason: 'corrupt' }
}
