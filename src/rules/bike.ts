import { itemType } from '../content/itemTypes'
import { BIKE_HOME, near, PLACES, type PlaceId } from '../content/places'
import { T } from '../content/tuning'
import { roomFor } from './items'
import { type Action, type Ctx, type GameState, no, OK, type Result } from './types'

const onBike = (s: Readonly<GameState>) => s.items.find(i => i.where.at === 'bike')

export function strap({ s, emit }: Ctx): Result {
  const item = s.items.find(i => i.where.at === 'hands')
  if (!item) return no('You are not carrying anything.')
  if (onBike(s)) return no('There is already something on the bike.')
  if (itemType(item.typeId).size !== 'medium') return no('That will not fit on a bike. You tried. People saw.')
  item.where = { at: 'bike' }
  emit({ type: 'itemMoved', itemId: item.id })
  return OK
}

export function unstrap({ s, emit }: Ctx): Result {
  const item = onBike(s)
  if (!item) return no('There is nothing on the bike.')
  const room = roomFor(s, item.typeId)
  if (!room.ok) return room
  item.where = room.where
  emit({ type: 'itemMoved', itemId: item.id })
  return OK
}

export function parkBike({ s }: Ctx, { x, z, yaw }: Extract<Action, { type: 'parkBike' }>): Result {
  if (![x, z, yaw].every(Number.isFinite)) return no('You cannot leave it there.')
  s.bike = { x, z, yaw }
  return OK
}

/** Dad does not sleep well. He walks. */
export function returnBike({ s }: Ctx): void {
  if (!near(s.bike, BIKE_HOME, T.BIKE_NEAR)) {
    for (const f of Object.keys(s.flags)) if (f.startsWith('bike')) delete s.flags[f]
    s.flags[`bikeBack:${s.now}`] = true
  }
  s.bike = { ...BIKE_HOME }
}

/** Whether you could hand this over if you were standing at `place`. At home, anything at home counts. */
export function withYou(s: Readonly<GameState>, itemId: string, place: PlaceId): boolean {
  const where = s.items.find(i => i.id === itemId)?.where.at
  if (!where || where === 'curb') return false
  if (where === 'bike') return near(s.bike, PLACES[place], T.BIKE_NEAR)
  return where !== 'placed' || place === 'shed'
}
