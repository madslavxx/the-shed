import { Game, newGame } from '../../src/rules/game'
import { RENT_FIRST } from '../../src/rules/clock'
import { Rng } from '../../src/rules/rng'
import type { Action, Ctx, GameEvent, GameState, Item, Where } from '../../src/rules/types'

export const give = (s: GameState, typeId: string, where: Where, condition: Item['condition'] = 'good') => {
  const item: Item = { id: `x${s.items.length}`, typeId, condition, paid: 0, where, since: s.now, caught: 0 }
  s.items.push(item)
  return item
}
export const shed: Where = { at: 'placed', zone: 'shed', x: 0, z: 0, yaw: 0 }

/** A game with nothing in it but what the test adds. The first sale has already happened unless `fresh`. */
export const bare = (seed = 1, fresh = false): GameState => {
  const s = newGame(seed)
  s.items = []
  if (!fresh) s.flags.firstReply = true
  if (!fresh) s.flags.firstMeetup = s.flags.firstSale = true
  return s
}

export const post = (itemId: string, price: number, over: Partial<Extract<Action, { type: 'postListing' }>> = {}): Action =>
  ({ type: 'postListing', itemId, tone: 'honest', title: 'Thing', price, photo: 'data:x', photoScore: 1, ...over })

export const mean = (seeds: number, run: (seed: number) => number) => {
  let sum = 0
  for (let i = 0; i < seeds; i++) sum += run(i)
  return sum / seeds
}
export { Game }

/** What a rules module is given, with a note of everything it announced. */
export const ctxOf = (s: GameState): Ctx & { seen: GameEvent[] } => {
  const seen: GameEvent[] = []
  return { s, seen, rng: new Rng(s), emit: e => { seen.push(e) }, id: prefix => `${prefix}${s.nextId++}` }
}
/** Runs the clock to the first Friday, 6 PM. */
export const toFriday = (s: GameState) => { s.now = RENT_FIRST - 1; new Game(s).advance(1) }
