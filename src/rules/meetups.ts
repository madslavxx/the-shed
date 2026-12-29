import { itemType } from '../content/itemTypes'
import { MEET } from '../content/meetupLines'
import { T } from '../content/tuning'
import { takeIn } from './debt'
import { closeListing, fill } from './listings'
import { money, wholeDollars } from './money'
import {
  type Action, type Cents, type Condition, type Ctx, type GameState, type Item, type Listing, type Meetup, no, OK, type Result,
  type Review, type Thread,
} from './types'

const STEPS: Condition[] = ['junk', 'worn', 'good', 'likeNew']

/** Whether the thing being sold is somewhere you can hand it over from. */
export function itemIsHere(s: Readonly<GameState>, itemId: string): boolean {
  return s.items.some(i => i.id === itemId && i.where.at !== 'curb')
}

interface Deal { m: Meetup; t: Thread; listing: Listing; item: Item | undefined; name: string }

export function dealOf(s: Readonly<GameState>, meetupId: string): Deal | null {
  const m = s.meetups.find(x => x.id === meetupId)
  const t = m && s.threads.find(x => x.id === m.threadId)
  const listing = t && s.listings.find(x => x.id === t.listingId)
  if (!m || !t || !listing) return null
  const item = s.items.find(i => i.id === listing.itemId)
  return { m, t, listing, item, name: item ? itemType(item.typeId).name.toLowerCase() : 'thing' }
}

function speak(ctx: Ctx, d: Deal, lines: readonly string[], price: Cents): void {
  d.m.line = fill(ctx.rng.pick(lines), { item: d.name, price: money(price), offer: money(price) })
  ctx.emit({ type: 'buyerSaid', meetupId: d.m.id, text: d.m.line })
}

function review(ctx: Ctx, d: Deal, stars: number, lines: readonly string[]): void {
  ctx.s.reviews.push({ stars: stars as Review['stars'], text: fill(ctx.rng.pick(lines), { item: d.name }), at: ctx.s.now })
}

function sell(ctx: Ctx, d: Deal, price: Cents): Result {
  const { s, rng, emit } = ctx
  if (!d.item) return no('Go and get it first.')
  takeIn(ctx, price)
  s.stats.sold++
  s.stats.earned += price
  s.items = s.items.filter(i => i !== d.item)
  s.flags.firstSale = true
  d.m.state = 'sold'
  d.t.state = 'dead'
  closeListing(d.listing, 'sold')
  const { good, fine } = MEET.reviews
  if (d.listing.tone === 'honest') review(ctx, d, rng.int(4, 5), good)
  else if (d.listing.tone === 'hyped') { const n = rng.int(3, 5); review(ctx, d, n, n > 3 ? good : fine) }
  else review(ctx, d, rng.int(2, 4), fine)
  emit({ type: 'sold', meetupId: d.m.id, itemId: d.item.id, price })
  return OK
}

/** Ends a meetup without a sale. The ad goes back up. */
function fail(ctx: Ctx, d: Deal, state: 'refused' | 'missed'): void {
  d.m.state = state
  d.t.state = 'dead'
  d.listing.status = 'live'
  if (state === 'missed') ctx.emit({ type: 'meetupMissed', meetupId: d.m.id })
}

export function talk(ctx: Ctx, a: Extract<Action, { type: 'talk' }>): Result {
  const { s, rng, emit } = ctx
  const d = dealOf(s, a.meetupId)
  if (!d || d.m.state !== 'waiting') return no('Nobody is waiting for you.')
  if (!d.item || !itemIsHere(s, d.item.id)) return no('Go and get it first.')
  d.m.state = 'talking'

  const gap = d.listing.tone === 'lying' ? STEPS.length - 1 - STEPS.indexOf(d.item.condition) : 0
  if (gap > 0 && rng.chance(gap === 1 ? T.CATCH_SMALL_LIE : T.CATCH_BIG_LIE)) {
    d.item.caught++
    speak(ctx, d, MEET.caught, d.m.price)
    review(ctx, d, 1, MEET.reviews.bad)
    fail(ctx, d, 'refused')
    emit({ type: 'meetupFailed', meetupId: d.m.id, why: 'lie' })
    return OK
  }
  if (s.flags.firstSale && rng.chance(T.PRICE_DROP_CHANCE)) {
    const lower = wholeDollars(d.m.price * (1 - rng.range(0.05, 0.2)))
    if (lower < d.m.price) d.m.finalOffer = lower
  }
  speak(ctx, d, d.m.finalOffer === null ? MEET.happy : MEET.drop, d.m.finalOffer ?? d.m.price)
  return OK
}

export function answer(ctx: Ctx, a: Extract<Action, { type: 'answer' }>): Result {
  const { s, rng, emit } = ctx
  const d = dealOf(s, a.meetupId)
  if (!d || d.m.state !== 'talking') return no('Nobody is waiting for you.')
  const { finalOffer, price } = d.m
  if (finalOffer === null) {
    if (a.choice !== 'refuse') return sell(ctx, d, price)
    speak(ctx, d, MEET.calledOff, price)
  } else {
    if (a.choice === 'accept') return sell(ctx, d, finalOffer)
    const keeps = a.choice === 'refuse' ? T.REFUSE_KEEPS
      : d.listing.tone === 'honest' ? T.EXPLAIN_KEEPS_HONEST : T.EXPLAIN_KEEPS_OTHER
    if (rng.chance(keeps)) {
      speak(ctx, d, a.choice === 'refuse' ? MEET.keeps : MEET.charmed, price)
      return sell(ctx, d, price)
    }
    speak(ctx, d, MEET.walks, price)
  }
  fail(ctx, d, 'refused')
  emit({ type: 'meetupFailed', meetupId: d.m.id, why: 'price' })
  return OK
}

export const isTalking = (s: Readonly<GameState>) => s.meetups.some(m => m.state === 'talking')

/** True if someone is waiting now, or will turn up before `until`. */
export const isExpectingSomeone = (s: Readonly<GameState>, until: number) =>
  s.meetups.some(m => m.state === 'waiting' || (m.state === 'booked' && m.at < until))

/** Runs every game minute: buyers set off, arrive, and give up waiting. */
export function meetupsMinute(ctx: Ctx): void {
  const { s, rng, emit } = ctx
  for (const m of s.meetups) {
    if (m.state === 'booked') {
      if (!m.warned && s.now >= m.at - T.WARN_BEFORE) { m.warned = true; emit({ type: 'buyerArriving', meetupId: m.id }) }
      if (s.now >= m.at) { m.state = 'waiting'; emit({ type: 'buyerArrived', meetupId: m.id }) }
    } else if (m.state === 'waiting' && s.now >= m.at + T.BUYER_WAITS) {
      const d = dealOf(s, m.id)
      if (!d) { m.state = 'missed'; continue }
      review(ctx, d, 1, MEET.reviews.missed)
      d.t.messages.push({ from: 'them', text: fill(rng.pick(MEET.missed), { item: d.name }), at: s.now })
      d.t.unread = true
      fail(ctx, d, 'missed')
    }
  }
}
