import { T } from '../content/tuning'
import { clockOf, DAY } from './clock'
import { Rng } from './rng'
import { type Action, type Ctx, type GameEvent, type GameState, no, OK, type Result } from './types'

export function newGame(seed: number): GameState {
  return {
    version: 1, seed, rng: seed >>> 0, nextId: 1, now: T.WAKE, cash: T.START_CASH,
    items: [], listings: [], threads: [], meetups: [], reviews: [],
    stats: { sold: 0, earned: 0 }, worth: [], flags: {},
  }
}

/** Owns all game state. The world and the computer send actions here and listen for what happened. */
export class Game {
  private readonly ctx: Ctx
  private readonly listeners = new Set<(e: GameEvent) => void>()
  private fraction = 0
  private asleep = false

  constructor(state: GameState) {
    this.ctx = {
      s: state,
      rng: new Rng(state),
      emit: e => { for (const cb of [...this.listeners]) cb(e) },
      id: prefix => `${prefix}${state.nextId++}`,
    }
  }

  get state(): Readonly<GameState> { return this.ctx.s }

  on(cb: (e: GameEvent) => void): () => void {
    this.listeners.add(cb)
    return () => { this.listeners.delete(cb) }
  }

  dispatch(a: Action): Result {
    switch (a.type) {
      case 'sleep': return this.sleep()
      default: return no('Not yet.')
    }
  }

  /** Lets time pass. Whole minutes are handled one by one, so slicing never changes the outcome. */
  advance(minutes: number): void {
    this.fraction += minutes
    while (this.fraction >= 1) {
      this.fraction -= 1
      this.minute()
    }
  }

  private minute(): void {
    const { s, emit } = this.ctx
    s.now++
    emit({ type: 'minutePassed' })
    if (!this.asleep && s.now % DAY === T.PASS_OUT) this.sleepUntil(T.LATE_WAKE, true)
  }

  private sleep(): Result {
    const m = this.ctx.s.now % DAY
    if (m >= T.PASS_OUT && m < T.SLEEP_FROM) return no('You are not tired. Just sad.')
    this.sleepUntil(T.WAKE, false)
    return OK
  }

  private sleepUntil(minuteOfDay: number, passedOut: boolean): void {
    const { s, emit } = this.ctx
    this.asleep = true
    do this.minute(); while (s.now % DAY !== minuteOfDay)
    this.asleep = false
    emit({ type: 'dayStarted', day: clockOf(s.now).day, passedOut })
  }
}
