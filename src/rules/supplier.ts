import { REVIEWERS, TRACKING } from '../content/aliLines'
import { itemType } from '../content/itemTypes'
import { PRODUCTS, product } from '../content/products'
import { T } from '../content/tuning'
import { DAY, waking } from './clock'
import { spend, tooDear } from './debt'
import { Rng } from './rng'
import { type Action, type Cents, type Ctx, type Delivery, type GameState, no, OK, type PackSize, type Result } from './types'

const known = (id: string) => PRODUCTS.some(p => p.id === id)
/** The same luck all game for each product, whatever else happens. `use` keeps separate questions apart. */
const luck = (s: Readonly<GameState>, use: number, id = '') =>
  new Rng({ rng: (s.seed * 31 + use * 104729 + [...id].reduce((h, c) => (h * 33 + c.charCodeAt(0)) >>> 0, 5381)) >>> 0 })

// ---- What it costs
export const packsFor = (id: string): PackSize[] => (itemType(id).size === 'small' ? [1, 5, 10, 25] : [1, 5])
/** For the whole pack. Always a cent under something. */
export const packPrice = (id: string, count: PackSize): Cents => Math.round((itemType(id).value * T.PACK_SHARE[count] * count) / 100) * 100 - 1
/** What a store pays for each one it sells. */
export const unitCost = (id: string): Cents => Math.round(itemType(id).value * T.DROP_COST)

// ---- What it is like
/** 0 to 1, different in every game. Only for the rules: nothing on screen may use it. */
export function qualityOf(s: Readonly<GameState>, id: string): number {
  const [low, high] = product(id).quality
  return luck(s, 1, id).range(low, high)
}

export interface AliReview { stars: number; text: string; name: string }
/** Six of the eight reviews. The words are the only honest thing on the site. */
export function reviewsFor(s: Readonly<GameState>, id: string): AliReview[] {
  const rng = luck(s, 2, id)
  const { good, bad } = product(id).reviews
  const wrong = Math.max(2, Math.min(4, Math.round(5 - 4 * qualityOf(s, id))))
  const some = (list: string[], n: number) => { const left = [...list]; return Array.from({ length: n }, () => left.splice(rng.int(0, left.length - 1), 1)[0]!) }
  const names = some([...REVIEWERS], 6)
  const four = rng.int(0, 11)
  return some([...some(bad, wrong), ...some(good, 6 - wrong)], 6).map((text, i) => ({ text, name: names[i]!, stars: i === four ? 4 : 5 }))
}

// ---- How popular it is
const CYCLE = 13
/** Everything takes turns: up for 5 to 7 days, then forgotten. Spread out so something is always up. */
function waveOf(s: Readonly<GameState>, id: string): { start: number; length: number } {
  const rng = luck(s, 3)
  const left = PRODUCTS.map(p => p.id)
  for (let n = 0; ; n++) if (left.splice(rng.int(0, left.length - 1), 1)[0] === id) return { start: Math.floor((n * CYCLE) / PRODUCTS.length), length: luck(s, 4, id).int(5, 7) }
}
const QUIET = 0.12
/** 0.12 when nobody cares, 1 when everybody does. */
export function popularity(s: Readonly<GameState>, id: string, now: number): number {
  const { start, length } = waveOf(s, id)
  const x = (Math.floor(now / DAY) + CYCLE - start) % CYCLE
  return x < length ? QUIET + (1 - QUIET) * Math.sin((Math.PI * (x + 0.5)) / length) : QUIET
}
/** What the shop says it has sold since midnight. The one true number on the page. */
export const soldToday = (s: Readonly<GameState>, id: string): number =>
  Math.round(popularity(s, id, s.now) * 7600 + luck(s, 6 + Math.floor(s.now / DAY), id).int(0, 300))
export type Buzz = 'quiet' | 'rising' | 'everywhere' | 'fading'
export function buzz(s: Readonly<GameState>, id: string): Buzz {
  const today = popularity(s, id, s.now)
  return today < 0.3 ? 'quiet' : today >= 0.8 ? 'everywhere' : popularity(s, id, s.now + DAY) > today ? 'rising' : 'fading'
}

// ---- Ordering
/** How many more boxes you may have on the way. Ones outside the shed count until you open them. */
export const boxRoom = (s: Readonly<GameState>) => T.DOORSTEP_BOXES - s.deliveries.length
export type CartLine = { productId: string; count: PackSize }
export const cartTotal = (lines: readonly CartLine[]): Cents => lines.reduce((sum, l) => sum + packPrice(l.productId, l.count), 0)

/** Always the next day for samples and for your first order. They want you to come back. */
export const isQuick = (s: Readonly<GameState>, count: number) => !s.flags.firstOrder || count === 1

/** Nine in the morning after you next wake up. */
export const quickAt = (s: Readonly<GameState>) => (waking(s.now) + 1) * DAY + T.QUICK_AT

export function orderGoods(ctx: Ctx, a: Extract<Action, { type: 'orderGoods' }>): Result {
  const { s, rng, id } = ctx
  if (!a.lines.length) return no('Your cart is empty. It is the emptiest cart we have seen!')
  if (!a.lines.every(l => known(l.productId) && packsFor(l.productId).includes(l.count))) return no('We do not have that. We have everything else.')
  if (a.lines.length > boxRoom(s)) return no('The driver only leaves four boxes. He has a system. Open some first.')
  const total = cartTotal(a.lines)
  if (!spend(s, total)) return tooDear(s, total)
  for (const { productId, count } of a.lines) {
    const arrivesAt = isQuick(s, count) ? quickAt(s) : (waking(s.now) + rng.int(2, 3)) * DAY + rng.int(9, 17) * 60
    s.deliveries.push({ id: id('d'), productId, count, paid: packPrice(productId, count), orderedAt: s.now, arrivesAt, state: 'coming' })
  }
  s.flags.firstOrder = true
  return OK
}

export function deliveriesMinute({ s, emit }: Ctx): void {
  for (const d of s.deliveries) {
    if (d.state !== 'coming' || s.now < d.arrivesAt) continue
    d.state = 'outside'
    if (!s.flags.boxCame) { s.flags.boxCame = true; s.flags[`firstbox:${s.now}`] = true }
    emit({ type: 'boxArrived', deliveryId: d.id })
  }
}

/** Everything the tracking page has said so far, oldest first. None of it helps. */
export function tracking(s: Readonly<GameState>, d: Delivery): { at: number; text: string }[] {
  const rng = luck(s, 5, d.id)
  const left = { leaving: [...TRACKING.leaving], travelling: [...TRACKING.travelling], near: [...TRACKING.near] } as Record<keyof typeof TRACKING, string[]>
  const steps = Math.ceil((d.arrivesAt - d.orderedAt) / 600)
  return Array.from({ length: steps }, (_, i) => {
    const stage = i === 0 ? 'leaving' : i >= steps - 1 ? 'near' : 'travelling'
    return { at: d.orderedAt + i * 600, text: left[stage].splice(rng.int(0, left[stage].length - 1), 1)[0]! }
  }).filter(x => x.at <= s.now)
}
