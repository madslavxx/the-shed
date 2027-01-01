import { BIKE_HOME } from '../content/places'
import { T } from '../content/tuning'
import { clockOf, DAY } from './clock'
import { payDebt, rentMinute } from './debt'
import { buyThrift, pawn, refreshThrift } from './shops'
import { parkBike, returnBike, strap, unstrap } from './bike'
import { answerSeller, askSeller, buyingMinute, collect, readSeller, walkAway } from './buying'
import { ship, shippingMinute } from './shipping'
import { chooseSlot, readThread, reply, threadsMinute } from './haggle'
import { clearChats } from './inbox'
import { firstCurb, pickUp, putDown, refreshCurb } from './items'
import { listingsMinute, postListing, removeListing } from './listings'
import { answer, isExpectingSomeone, isTalking, meetupsMinute, sendText, talk } from './meetups'
import { dueNote } from './objective'
import { openBox, takeOut, tidyCrates } from './crates'
import { deliveriesMinute, orderGoods } from './supplier'
import { answerComplaint, complaintsMinute } from './complaints'
import { buyAds, closeStore, editStore, openStore, storeMinute } from './store'
import { Rng } from './rng'
import { recordWorth } from './worth'
import { type Action, type Ctx, type GameEvent, type GameState, no, OK, type Result } from './types'

export function newGame(seed: number): GameState {
  const s: GameState = {
    version: 3, seed, rng: seed >>> 0, nextId: 1, now: T.WAKE, cash: T.START_CASH,
    items: [], listings: [], threads: [], meetups: [], reviews: [],
    stats: { sold: 0, earned: 0 }, worth: [], flags: {},
    owed: 0, owedSince: null, fridge: [], rentsTaken: 0, bike: { ...BIKE_HOME }, thrift: [], pawned: [], purchases: [], orders: [], deeds: [], texts: [],
    deliveries: [], crates: [], soldLately: [], store: null, sales: [],
  }
  firstCurb(makeCtx(s, () => {}))
  refreshThrift(makeCtx(s, () => {}))
  recordWorth(s)
  return s
}

const makeCtx = (s: GameState, emit: Ctx['emit']): Ctx => ({ s, rng: new Rng(s), emit, id: prefix => `${prefix}${s.nextId++}` })

/** Owns all game state. The world and the computer send actions here and listen for what happened. */
export class Game {
  private ctx: Ctx
  private readonly listeners = new Set<(e: GameEvent) => void>()
  private readonly emit = (e: GameEvent) => { for (const cb of [...this.listeners]) cb(e) }
  private fraction = 0
  private asleep = false

  constructor(state: GameState) {
    this.ctx = makeCtx(state, this.emit)
  }

  /** Puts another game in place of this one. Listeners stay. */
  load(state: GameState): void {
    this.ctx = makeCtx(state, this.emit)
    this.fraction = 0
    this.emit({ type: 'loaded' })
  }

  /** True while the night is being played out. */
  get sleeping(): boolean { return this.asleep }

  get state(): Readonly<GameState> { return this.ctx.s }

  on(cb: (e: GameEvent) => void): () => void {
    this.listeners.add(cb)
    return () => { this.listeners.delete(cb) }
  }

  dispatch(a: Action): Result {
    const result = this.act(a)
    if (result.ok) { tidyCrates(this.ctx.s); this.ctx.emit({ type: 'changed' }) }
    return result
  }

  private act(a: Action): Result {
    switch (a.type) {
      case 'sleep': return this.sleep(a.force ?? false)
      case 'pickUp': return pickUp(this.ctx, a)
      case 'putDown': return putDown(this.ctx, a)
      case 'postListing': return postListing(this.ctx, a)
      case 'removeListing': return removeListing(this.ctx, a)
      case 'reply': return reply(this.ctx, a)
      case 'chooseSlot': return chooseSlot(this.ctx, a)
      case 'read': return readThread(this.ctx, a)
      case 'clearChats': return clearChats(this.ctx, a)
      case 'flag': {
        const { s } = this.ctx
        const note = dueNote(s)
        // A text you have now had goes on your phone.
        if (note?.flag === a.name) s.texts = [{ from: note.from, text: note.text, at: s.now }, ...s.texts].slice(0, 20)
        s.flags[a.name] = true
        return OK
      }
      case 'text': return sendText(this.ctx, a)
      case 'buyThrift': return buyThrift(this.ctx, a)
      case 'pawn': return pawn(this.ctx, a)
      case 'askSeller': return askSeller(this.ctx, a)
      case 'answerSeller': return answerSeller(this.ctx, a)
      case 'readSeller': return readSeller(this.ctx, a)
      case 'collect': return collect(this.ctx, a)
      case 'walkAway': return walkAway(this.ctx, a)
      case 'ship': return ship(this.ctx, a)
      case 'orderGoods': return orderGoods(this.ctx, a)
      case 'openBox': return openBox(this.ctx, a)
      case 'takeOut': return takeOut(this.ctx, a)
      case 'openStore': return openStore(this.ctx)
      case 'closeStore': return closeStore(this.ctx)
      case 'editStore': return editStore(this.ctx, a)
      case 'buyAds': return buyAds(this.ctx, a)
      case 'answerComplaint': return answerComplaint(this.ctx, a)
      case 'strap': return strap(this.ctx)
      case 'unstrap': return unstrap(this.ctx)
      case 'parkBike': return parkBike(this.ctx, a)
      case 'payDebt': return payDebt(this.ctx, a)
      case 'talk': return talk(this.ctx, a)
      case 'answer': return answer(this.ctx, a)
    }
  }

  /** Lets time pass. Whole minutes are handled one by one, so slicing never changes the outcome. */
  advance(minutes: number): void {
    if (isTalking(this.ctx.s)) return
    this.fraction += minutes
    while (this.fraction >= 1) {
      this.fraction -= 1
      this.minute()
    }
  }

  private minute(): void {
    const { s, emit } = this.ctx
    s.now++
    if (s.now % DAY === T.MORNING_CHORES) { refreshCurb(this.ctx); refreshThrift(this.ctx); returnBike(this.ctx) }
    // Games from before there was a town have never had the shelves filled.
    if (!s.thrift.length) refreshThrift(this.ctx)
    rentMinute(this.ctx)
    listingsMinute(this.ctx)
    threadsMinute(this.ctx)
    meetupsMinute(this.ctx)
    buyingMinute(this.ctx)
    shippingMinute(this.ctx)
    deliveriesMinute(this.ctx)
    storeMinute(this.ctx)
    complaintsMinute(this.ctx)
    emit({ type: 'minutePassed' })
    if (!this.asleep && s.now % DAY === T.PASS_OUT) this.sleepUntil(T.LATE_WAKE, true)
  }

  private sleep(force: boolean): Result {
    const { s } = this.ctx
    const m = s.now % DAY
    if (m >= T.PASS_OUT && m < T.SLEEP_FROM) return no('You are not tired. Just sad.')
    if (isTalking(s)) return no('Finish your conversation first.')
    const wake = s.now - m + T.WAKE + (m < T.WAKE ? 0 : DAY)
    if (!force && isExpectingSomeone(s, wake)) return no('Someone is coming to buy something. Sleep anyway?')
    this.sleepUntil(T.WAKE, false)
    return OK
  }

  private sleepUntil(minuteOfDay: number, passedOut: boolean): void {
    const { s, emit } = this.ctx
    this.asleep = true
    do this.minute(); while (s.now % DAY !== minuteOfDay)
    this.asleep = false
    recordWorth(s)
    emit({ type: 'dayStarted', day: clockOf(s.now).day, passedOut })
  }
}
