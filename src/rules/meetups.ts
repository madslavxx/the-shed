import { itemType, nameOf } from '../content/itemTypes'
import { MEET } from '../content/meetupLines'
import { T } from '../content/tuning'
import { TOWN } from '../content/townLines'
import { DROP } from '../content/places'
import { takeIn } from './debt'
import { roomFor } from './items'
import { fill, rating } from './listings'
import { haveReady, soldAd } from './market'
import { money, wholeDollars } from './money'
import { remember } from './people'
import { lieIn, noticed } from './shipping'
import {
  type Action, type Cents, type Ctx, type GameState, type Item, type Listing, type Meetup, no, OK, type Result,
  type Review, type Thread, type Where,
} from './types'

interface Deal { m: Meetup; t: Thread; listing: Listing; item: Item | undefined; name: string }

export function dealOf(s: Readonly<GameState>, meetupId: string): Deal | null {
  const m = s.meetups.find(x => x.id === meetupId)
  const t = m && s.threads.find(x => x.id === m.threadId)
  const listing = t && s.listings.find(x => x.id === t.listingId)
  if (!m || !t || !listing) return null
  const item = s.items.find(i => i.id === listing.itemId)
  return { m, t, listing, item, name: item ? nameOf(item.typeId) : 'thing' }
}

function speak(ctx: Ctx, d: Deal, lines: readonly string[], price: Cents): void {
  d.m.line = fill(ctx.rng.pick(lines), { item: d.name, price: money(price), offer: money(price), trade: d.t.trade ? nameOf(d.t.trade.typeId) : '' })
  ctx.emit({ type: 'buyerSaid', meetupId: d.m.id, text: d.m.line })
}

function review(ctx: Ctx, d: Deal, stars: number, lines: readonly string[]): void {
  ctx.s.reviews.push({ stars: stars as Review['stars'], text: fill(ctx.rng.pick(lines), { item: d.name }), at: ctx.s.now })
}

/** Somewhere for what a trader gives you: on you if there is room, else the bike, else they drop it at your shed. */
function anywhere(s: GameState, typeId: string): Where {
  const room = roomFor(s, typeId)
  if (room.ok) return room.where
  if (!s.items.some(i => i.where.at === 'hands')) return { at: 'hands' }
  if (itemType(typeId).size === 'medium' && !s.items.some(i => i.where.at === 'bike')) return { at: 'bike' }
  const beside = s.items.filter(i => i.where.at === 'placed' && i.where.z === DROP.z).length
  return { at: 'placed', zone: 'yard', x: DROP.x - (beside % 5) * 1.1, z: DROP.z, yaw: 0 }
}

function sell(ctx: Ctx, d: Deal, price: Cents): Result {
  const { s, rng, emit } = ctx
  if (!d.item) return no('Go and get it first.')
  s.stats.sold++
  s.items = s.items.filter(i => i !== d.item)
  let got: Item | null = null
  if (d.t.trade) {
    got = { ...d.t.trade, id: ctx.id('i'), paid: d.item.paid, where: anywhere(s, d.t.trade.typeId), since: s.now, caught: 0 }
    s.items.push(got)
  } else {
    takeIn(ctx, price)
    s.stats.earned += price
  }
  s.flags.firstSale = true
  d.m.state = 'sold'
  d.t.state = 'dead'
  soldAd(ctx, d.listing, d.item, 'town', d.t.trade ? null : price)
  const { good, fine, listened, cutOff } = MEET.reviews
  const chatty = d.t.buyer.kind === 'oversharer'
  const heard = chatty && d.m.heard >= STORY
  remember(ctx, { kind: heard ? 'listened' : 'sold', name: d.t.buyer.name, typeId: d.item.typeId })
  if (chatty) review(ctx, d, heard ? 5 : 3, heard ? listened : cutOff)
  else if (d.listing.tone === 'honest') review(ctx, d, rng.int(4, 5), good)
  else if (d.listing.tone === 'hyped') { const n = rng.int(3, 5); review(ctx, d, n, n > 3 ? good : fine) }
  else review(ctx, d, rng.int(2, 4), fine)
  emit({ type: 'sold', meetupId: d.m.id, itemId: d.item.id, price, got: got?.id ?? null })
  return OK
}

/** Ends a meetup without a sale. The ad goes back up. */
function fail(ctx: Ctx, d: Deal, state: 'refused' | 'missed' | 'noShow'): void {
  d.m.state = state
  d.t.state = 'dead'
  d.listing.status = 'live'
  if (state === 'missed') ctx.emit({ type: 'meetupMissed', meetupId: d.m.id })
}

export function talk(ctx: Ctx, a: Extract<Action, { type: 'talk' }>): Result {
  const { s, rng, emit } = ctx
  let d = dealOf(s, a.meetupId)
  if (!d || d.m.state !== 'waiting') return no('Nobody is waiting for you.')
  if (!d.item || !haveReady(s, d.item.id, d.m.place)) return no('Go and get it first.')
  d = dealOf(s, a.meetupId)
  if (!d?.item) return no('Go and get it first.')
  d.m.state = 'talking'

  if (noticed(ctx, lieIn(d.listing, d.item))) {
    d.item.caught++
    speak(ctx, d, MEET.caught, d.m.price)
    review(ctx, d, 1, MEET.reviews.bad)
    remember(ctx, { kind: 'lied', name: d.t.buyer.name, typeId: d.item.typeId })
    fail(ctx, d, 'refused')
    emit({ type: 'meetupFailed', meetupId: d.m.id, why: 'lie' })
    return OK
  }
  if (d.t.trade) { speak(ctx, d, MEET.trade, 0); return OK }
  if (d.t.buyer.kind === 'oversharer') { speak(ctx, d, MEET.chatty, d.m.price); return OK }
  const dropChance = T.PRICE_DROP_CHANCE - ((rating(s) ?? 3) - 3) * T.DROP_PER_STAR
  if (s.flags.firstSale && rng.chance(Math.max(0.3, Math.min(0.7, dropChance)))) {
    const lower = wholeDollars(d.m.price * (1 - rng.range(0.05, 0.2)))
    if (lower < d.m.price) d.m.finalOffer = lower
  }
  speak(ctx, d, d.m.finalOffer === null ? [...MEET.happy, ...MEET.at[d.m.place].happy] : MEET.drop, d.m.finalOffer ?? d.m.price)
  return OK
}

const STORY = TOWN.stories[0].length
/** True while they still have something to get off their chest. */
export const canListen = (d: Pick<Deal, 'm' | 't'>) => d.t.buyer.kind === 'oversharer' && d.m.heard < STORY

export function answer(ctx: Ctx, a: Extract<Action, { type: 'answer' }>): Result {
  const { s, rng, emit } = ctx
  const d = dealOf(s, a.meetupId)
  if (!d || d.m.state !== 'talking') return no('Nobody is waiting for you.')
  const { finalOffer, price } = d.m
  if (a.choice === 'listen') {
    if (!canListen(d)) return no('That was the whole story. You think.')
    const story = TOWN.stories[Number(d.m.id.replace(/\D/g, '')) % TOWN.stories.length]!
    speak(ctx, d, [story[d.m.heard]!], price)
    d.m.heard++
    return OK
  }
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
    speak(ctx, d, [...MEET.walks, ...MEET.at[d.m.place].walks], price)
  }
  fail(ctx, d, 'refused')
  emit({ type: 'meetupFailed', meetupId: d.m.id, why: 'price' })
  return OK
}

/** A quick text to someone who has agreed to meet. */
export function sendText(ctx: Ctx, a: Extract<Action, { type: 'text' }>): Result {
  const { s, rng, emit } = ctx
  const d = dealOf(s, a.meetupId)
  if (!d || (d.m.state !== 'booked' && d.m.state !== 'waiting')) return no('They are not expecting you.')
  if (a.move === 'late' && d.m.extra) return no('You already said that once.')
  const { mine, theirs } = MEET.texts[a.move]
  d.t.messages.push({ from: 'me', text: rng.pick(mine), at: s.now }, { from: 'them', text: fill(rng.pick(theirs), { item: d.name }), at: s.now })
  if (a.move === 'late') d.m.extra = T.LATE_WAITS
  if (a.move !== 'cancel') return OK
  review(ctx, d, 2, MEET.reviews.cancelled)
  fail(ctx, d, 'refused')
  emit({ type: 'meetupFailed', meetupId: d.m.id, why: 'cancelled' })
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
      if (!m.comes) {
        if (s.now < m.at + T.EXCUSE_AFTER) continue
        const d = dealOf(s, m.id)
        if (!d) { m.state = 'noShow'; continue }
        d.t.messages.push({ from: 'them', text: rng.pick(TOWN.excuses), at: s.now })
        d.t.unread = true
        fail(ctx, d, 'noShow')
        emit({ type: 'buyerNotComing', meetupId: m.id })
      } else if (s.now >= m.at) { m.state = 'waiting'; emit({ type: 'buyerArrived', meetupId: m.id }) }
    } else if (m.state === 'waiting' && s.now >= m.at + T.BUYER_WAITS + m.extra) {
      const d = dealOf(s, m.id)
      if (!d) { m.state = 'missed'; continue }
      review(ctx, d, 1, [...MEET.reviews.missed, ...MEET.at[m.place].missedReviews])
      if (d.item) remember(ctx, { kind: 'missed', name: d.t.buyer.name, typeId: d.item.typeId })
      d.t.messages.push({ from: 'them', text: fill(rng.pick([...MEET.missed, ...MEET.at[m.place].missed]), { item: d.name }), at: s.now })
      d.t.unread = true
      fail(ctx, d, 'missed')
    }
  }
}
