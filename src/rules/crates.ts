import { itemType } from '../content/itemTypes'
import { T } from '../content/tuning'
import { roomFor, shedSpace } from './items'
import { qualityOf } from './supplier'
import { type Action, type Condition, type Ctx, type GameState, type Item, no, OK, type Result } from './types'

const RANK: Condition[] = ['junk', 'worn', 'good', 'likeNew']

export const inCrate = (s: Readonly<GameState>, crateId: string): Item[] => s.items.filter(i => i.where.at === 'crate' && i.where.crateId === crateId)

/** Opens a box from outside and puts it down in the shed, where the world found room for it. */
export function openBox({ s, rng, id, emit }: Ctx, a: Extract<Action, { type: 'openBox' }>): Result {
  const d = s.deliveries.find(x => x.id === a.deliveryId)
  if (!d || d.state !== 'outside') return no('There is no box.')
  if (![a.x, a.z, a.yaw].every(Number.isFinite)) return no('There is no floor left. Move something.')
  const { used, max } = shedSpace(s)
  const needs = d.count * T.SPACE[itemType(d.productId).size]
  if (used + needs > max) return no(`There is no room for ${d.count === 1 ? 'it' : `all ${d.count}`} in the shed. Clear some space first.`)
  const crateId = id('c')
  s.crates.push({ id: crateId, productId: d.productId, x: a.x, z: a.z, yaw: a.yaw })
  // This lot, a little better or worse than the last one.
  const quality = qualityOf(s, d.productId) + rng.range(-0.1, 0.1)
  let total = 0
  for (let n = 0; n < d.count; n++) {
    const luck = quality + rng.range(-0.25, 0.25)
    const rank = luck >= 0.75 ? 3 : luck >= 0.5 ? 2 : luck >= 0.25 ? 1 : 0
    total += rank
    s.items.push({
      id: id('i'), typeId: d.productId, condition: RANK[rank]!, paid: Math.floor(d.paid / d.count) + (n < d.paid % d.count ? 1 : 0),
      where: { at: 'crate', crateId }, since: s.now, caught: 0,
    })
  }
  s.deliveries = s.deliveries.filter(x => x !== d)
  s.flags.openedBox = true
  emit({ type: 'boxOpened', crateId, average: total / d.count / 3 })
  return OK
}

/** The one you would take out next: whatever somebody is coming for, then whatever has to be posted, then the best. */
export function nextOut(s: Readonly<GameState>, crateId: string): Item | null {
  const soonest = (i: Item): number => {
    const l = s.listings.find(x => x.itemId === i.id && x.status === 'agreed')
    if (!l) return Infinity
    const at = s.meetups.filter(m => (m.state === 'booked' || m.state === 'waiting') && s.threads.some(t => t.id === m.threadId && t.listingId === l.id)).map(m => m.at)
    return at.length ? Math.min(...at) : s.orders.some(o => o.itemId === i.id && o.state === 'ordered') ? 1e12 : 1e13
  }
  return inCrate(s, crateId).map(i => ({ i, at: soonest(i) }))
    .sort((a, b) => (a.at === b.at ? RANK.indexOf(b.i.condition) - RANK.indexOf(a.i.condition) : a.at - b.at))[0]?.i ?? null
}

export function takeOut({ s, emit }: Ctx, a: Extract<Action, { type: 'takeOut' }>): Result {
  const item = nextOut(s, a.crateId)
  if (!item) return no('It is empty.')
  const room = roomFor(s, item.typeId)
  if (!room.ok) return room
  item.where = room.where
  s.flags[`held:${item.typeId}`] = true
  emit({ type: 'itemMoved', itemId: item.id })
  return OK
}

/** Throws out cartons with nothing left in them. */
export function tidyCrates(s: GameState): void {
  if (s.crates.length) s.crates = s.crates.filter(c => s.items.some(i => i.where.at === 'crate' && i.where.crateId === c.id))
}
