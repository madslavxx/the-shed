import { ITEM_TYPES, itemType } from '../content/itemTypes'
import { T } from '../content/tuning'
import { DAY } from './clock'
import { type Action, type Cents, type Condition, type Ctx, type GameState, type Item, no, OK, type Result } from './types'

export function trueValue(item: Item): Cents {
  return Math.round(itemType(item.typeId).value * T.CONDITION_FACTOR[item.condition])
}

export function shedSpace(s: Readonly<GameState>): { used: number; max: number } {
  let used = 0
  for (const i of s.items) {
    if (i.where.at === 'placed' && i.where.zone === 'shed') used += T.SPACE[itemType(i.typeId).size]
  }
  return { used, max: T.SHED_SPACE }
}

export function pickUp({ s, emit }: Ctx, a: Extract<Action, { type: 'pickUp' }>): Result {
  const item = s.items.find(i => i.id === a.itemId)
  if (!item) return no('It is gone.')
  if (item.where.at === 'hands' || item.where.at === 'pockets') return no('You already have it.')
  if (itemType(item.typeId).size === 'small') {
    if (s.items.filter(i => i.where.at === 'pockets').length >= T.POCKETS) return no('Your pockets are full.')
    item.where = { at: 'pockets' }
  } else {
    if (s.items.some(i => i.where.at === 'hands')) return no('Your hands are full.')
    item.where = { at: 'hands' }
  }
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
  const free = Array.from({ length: T.CURB_SPOTS }, (_, i) => i).filter(i => !taken.has(i))
  for (let n = rng.int(1, 3); n > 0 && free.length; n--) {
    const spot = free.splice(rng.int(0, free.length - 1), 1)[0]!
    const item: Item = {
      id: id('i'), typeId: rng.pick(ITEM_TYPES).id, condition: rollCondition(ctx), paid: 0,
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
