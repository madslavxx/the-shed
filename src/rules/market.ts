import { itemType } from '../content/itemTypes'
import type { PlaceId } from '../content/places'
import { T } from '../content/tuning'
import { withYou } from './bike'
import { DAY } from './clock'
import { closeListing, isActive } from './listings'
import type { Cents, Ctx, GameState, Item, Listing } from './types'

/** Middling is small. Each one you sell here makes the next buyer a little less excited, for a few days. */
export function localDemand(s: Readonly<GameState>, typeId: string): number {
  const lately = s.soldLately.filter(x => x.typeId === typeId && s.now - x.at < T.FLOOD_DAYS * DAY).length
  return Math.max(T.FLOOD_LOWEST, T.FLOOD_EACH ** lately)
}

/** Nobody could tell these two apart. */
export const alike = (a: Pick<Item, 'typeId' | 'condition'>, b: Pick<Item, 'typeId' | 'condition'>) => a.typeId === b.typeId && a.condition === b.condition

/** Something exactly like what you promised, that you do have with you and nobody else is waiting for. */
export function standIn(s: Readonly<GameState>, itemId: string, place: PlaceId): string | null {
  const wanted = s.items.find(i => i.id === itemId)
  if (!wanted) return null
  return s.items.find(i => i.id !== itemId && alike(i, wanted) && withYou(s, i.id, place) && !s.listings.some(l => l.itemId === i.id && l.status === 'agreed'))?.id ?? null
}

/** Brings the promised thing, or swaps in its twin. False if you have neither. */
export function haveReady(s: GameState, itemId: string, place: PlaceId): boolean {
  if (withYou(s, itemId, place)) return true
  const twin = standIn(s, itemId, place)
  if (!twin) return false
  const swap = (x: { itemId: string }) => { x.itemId = x.itemId === itemId ? twin : x.itemId === twin ? itemId : x.itemId }
  s.listings.filter(isActive).forEach(swap)
  s.orders.filter(o => o.state === 'ordered').forEach(swap)
  return true
}

/** Closes an ad for something you have just handed over, notes what you were left with unless it was a trade, and puts it up again for the next one if you asked for that. */
export function soldAd({ s, id }: Ctx, l: Listing, item: Item, where: 'town' | 'post', got: Cents | null): void {
  if (where === 'town') {
    s.soldLately = [...s.soldLately.filter(x => s.now - x.at < T.FLOOD_DAYS * DAY), { typeId: item.typeId, at: s.now }]
    if (localDemand(s, item.typeId) < T.FLOOD_NOTICED && !Object.keys(s.flags).some(f => f.startsWith('flooded:'))) s.flags[`flooded:${Math.floor(s.now / DAY)}`] = true
  }
  const next = l.again && s.items.find(i => i !== item && i.where.at !== 'curb' && alike(i, item) && !s.listings.some(x => x.itemId === i.id && isActive(x)))
  if (next) s.listings.push({ ...l, id: id('l'), itemId: next.id, postedAt: s.now, status: 'live' })
  closeListing(l, 'sold')
  if (got !== null) Object.assign(l, { got, cost: item.paid })
}

/** AliExcess goods. The pawn shop knows them when it sees them. */
export const isBulk = (typeId: string) => itemType(typeId).found.includes('bulk')
