import { ITEM_TYPES, itemType } from '../content/itemTypes'
import { CURBS, HOME_CURBS } from '../content/places'
import { T } from '../content/tuning'
import { DAY } from './clock'
import { type Action, type Cents, type Condition, type Ctx, type GameState, type Item, no, OK, type Result, type Where } from './types'

const ON_CURBS = ITEM_TYPES.filter(t => t.found.includes('curb'))

export function trueValue(item: Pick<Item, 'typeId' | 'condition'>): Cents {
  return Math.round(itemType(item.typeId).value * T.CONDITION_FACTOR[item.condition])
}

export function shedSpace(s: Readonly<GameState>): { used: number; max: number } {
  let used = 0
  for (const i of s.items) {
    if (i.where.at === 'crate' || (i.where.at === 'placed' && i.where.zone === 'shed')) used += T.SPACE[itemType(i.typeId).size]
  }
  return { used, max: T.SHED_SPACE }
}

/** Where a thing like this would go if you took it now. */
export function roomFor(s: Readonly<GameState>, typeId: string): { ok: true; where: Where } | { ok: false; reason: string } {
  if (itemType(typeId).size === 'small') {
    if (s.items.filter(i => i.where.at === 'pockets').length >= T.POCKETS) return { ok: false, reason: 'Your pockets are full.' }
    return { ok: true, where: { at: 'pockets' } }
  }
  if (s.items.some(i => i.where.at === 'hands')) return { ok: false, reason: 'Your hands are full.' }
  return { ok: true, where: { at: 'hands' } }
}

/** True once somebody has agreed to buy it. */
export const isPromised = (s: Readonly<GameState>, itemId: string) => s.listings.some(l => l.itemId === itemId && l.status === 'agreed')

export function pickUp({ s, emit }: Ctx, a: Extract<Action, { type: 'pickUp' }>): Result {
  const item = s.items.find(i => i.id === a.itemId)
  if (!item) return no('It is gone.')
  if (item.where.at === 'hands' || item.where.at === 'pockets') return no('You already have it.')
  const room = roomFor(s, item.typeId)
  if (!room.ok) return room
  item.where = room.where
  emit({ type: 'itemMoved', itemId: item.id })
  return OK
}

export function putDown({ s, emit }: Ctx, a: Extract<Action, { type: 'putDown' }>): Result {
  const item = s.items.find(i => i.id === a.itemId)
  if (!item || (item.where.at !== 'hands' && item.where.at !== 'pockets')) return no('You are not holding that.')
  if (a.zone === 'shed') {
    const { used, max } = shedSpace(s)
    if (used + T.SPACE[itemType(item.typeId).size] > max) return no('The shed is full.')
  }
  item.where = { at: 'placed', zone: a.zone, x: a.x, z: a.z, yaw: a.yaw }
  emit({ type: 'itemMoved', itemId: item.id })
  return OK
}

/** Finds are dated from 6 AM so each day's lot expires together and always leaves room for new ones. */
const morningOf = (now: number) => Math.floor(now / DAY) * DAY + T.MORNING_CHORES

function rollCondition({ rng }: Ctx): Condition {
  let roll = rng.next()
  for (const [condition, share] of Object.entries(T.CURB_CONDITIONS) as [Condition, number][]) {
    if ((roll -= share) < 0) return condition
  }
  return 'worn'
}

/** Clears finds nobody took and puts out one to three new ones. */
export function refreshCurb(ctx: Ctx): void {
  const { s, rng, id, emit } = ctx
  s.items = s.items.filter(i => i.where.at !== 'curb' || s.now - i.since < T.CURB_KEEP)
  const taken = new Set(s.items.flatMap(i => (i.where.at === 'curb' ? [i.where.spot] : [])))
  const free = CURBS.map((_, i) => i).filter(i => !taken.has(i))
  const wanted = rng.int(1, 3)
  for (let n = 0; n < wanted && free.length; n++) {
    // The first is always on your own street.
    const choice = n === 0 && free.some(i => i < HOME_CURBS) ? free.filter(i => i < HOME_CURBS) : free
    const spot = rng.pick(choice)
    free.splice(free.indexOf(spot), 1)
    const item: Item = {
      id: id('i'), typeId: rng.pick(ON_CURBS).id, condition: rollCondition(ctx), paid: 0,
      where: { at: 'curb', spot }, since: morningOf(s.now), caught: 0,
    }
    s.items.push(item)
    emit({ type: 'itemMoved', itemId: item.id })
  }
}

export function firstCurb(ctx: Ctx): void {
  const { s, id } = ctx
  s.items.push({
    id: id('i'), typeId: 'chair3', condition: 'good', paid: 0, where: { at: 'curb', spot: 0 }, since: morningOf(s.now), caught: 0,
  })
  refreshCurb(ctx)
}
