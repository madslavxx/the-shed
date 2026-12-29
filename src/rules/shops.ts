import { ITEM_TYPES, itemType } from '../content/itemTypes'
import { T } from '../content/tuning'
import { DAY } from './clock'
import { spend, takeIn, tooDear } from './debt'
import { isPromised, roomFor, trueValue } from './items'
import { dropAds } from './listings'
import { isBulk } from './market'
import { wholeDollars } from './money'
import { Rng } from './rng'
import { type Action, type Cents, type Condition, type Ctx, type GameState, type Item, no, OK, type Result } from './types'

export const isOpen = (now: number) => now % DAY >= T.OPEN_FROM && now % DAY < T.OPEN_UNTIL
/** When there is someone to answer your parents' door. */
export const momIsUp = (now: number) => now % DAY >= 7 * 60 && now % DAY < 22 * 60
const CLOSED = no('Closed. Open 9 to 8, like a normal place.')

const STOCK = ITEM_TYPES.filter(t => t.found.includes('thrift'))
const CONDITIONS: Condition[] = ['worn', 'worn', 'good', 'good', 'good', 'likeNew']

/** New things on the shelves. The prices are guesses, and some of the guesses are wrong in your favour. */
export function refreshThrift({ s, rng }: Ctx): void {
  const left = [...STOCK]
  s.thrift = []
  while (s.thrift.length < T.THRIFT_ITEMS) {
    const [t] = left.splice(rng.int(0, left.length - 1), 1)
    if (t!.size === 'bulky' && s.thrift.some(x => itemType(x.typeId).size === 'bulky')) continue
    const condition = rng.pick(CONDITIONS)
    const price = wholeDollars(t!.value * T.CONDITION_FACTOR[condition] * rng.range(0.2, 0.8))
    s.thrift.push({ typeId: t!.id, condition, price, sold: false })
  }
  // A shelf of nothing but bargains would be a mistake even for them.
  const dearest = s.thrift.at(-1)!
  dearest.price = Math.max(dearest.price, wholeDollars(trueValue(dearest) * 0.5))
}

export function buyThrift({ s, id, emit }: Ctx, a: Extract<Action, { type: 'buyThrift' }>): Result {
  const t = s.thrift[a.index]
  if (!t || t.sold) return no('It is gone.')
  if (!isOpen(s.now)) return CLOSED
  const room = roomFor(s, t.typeId)
  if (!room.ok) return room
  if (!spend(s, t.price)) return tooDear(s, t.price)
  t.sold = true
  const item: Item = { id: id('i'), typeId: t.typeId, condition: t.condition, paid: t.price, where: room.where, since: s.now, caught: 0 }
  s.items.push(item)
  emit({ type: 'itemMoved', itemId: item.id })
  return OK
}

/** What the pawn shop would give you. Fixed for the day, so asking again changes nothing. Null if he will not touch it. */
export function pawnOffer(s: Readonly<GameState>, itemId: string): Cents | null {
  const item = s.items.find(i => i.id === itemId)
  if (!item || isBulk(item.typeId)) return null
  const mix = [...item.id].reduce((h, c) => (h * 33 + c.charCodeAt(0)) >>> 0, (s.seed + Math.floor(s.now / DAY) * 7919) >>> 0)
  const share = new Rng({ rng: mix }).range(0.25, 0.45)
  const lately = s.pawned.filter(p => p.typeId === item.typeId && s.now - p.at < 7 * DAY).length
  return wholeDollars(trueValue(item) * share * 0.8 ** lately)
}

export function pawn(ctx: Ctx, a: Extract<Action, { type: 'pawn' }>): Result {
  const { s, emit } = ctx
  const item = s.items.find(i => i.id === a.itemId)
  const offer = pawnOffer(s, a.itemId)
  if (item && isBulk(item.typeId)) return no('I know what that is. I know where it is from. No.')
  if (!item || offer === null || (item.where.at !== 'hands' && item.where.at !== 'pockets')) return no('Show it to him first.')
  if (!isOpen(s.now)) return CLOSED
  if (isPromised(s, item.id)) return no('You promised this to somebody.')
  dropAds(s, item.id)
  s.items = s.items.filter(i => i !== item)
  s.pawned = [...s.pawned.filter(p => s.now - p.at < 7 * DAY), { typeId: item.typeId, at: s.now }]
  takeIn(ctx, offer)
  emit({ type: 'itemMoved', itemId: item.id })
  return OK
}
