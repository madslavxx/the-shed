import type { Known } from '../content/buyers'
import { itemType } from '../content/itemTypes'
import { LINES } from '../content/lines'
import { T } from '../content/tuning'
import { DAY, whenLabel } from './clock'
import { fill, validPrice } from './listings'
import { money, wholeDollars } from './money'
import { type Action, type Buyer, type Cents, type Ctx, type GameState, type Item, type Listing, no, OK, type Result, type Thread } from './types'

/** A new interested person. `perceived` is what they believe the thing is worth. */
export function makeBuyer(ctx: Pick<Ctx, 'rng' | 'id'>, { name, kind, look }: Known, perceived: Cents): Buyer {
  const { rng, id } = ctx
  return {
    id: id('b'), name, kind, look,
    max: wholeDollars(perceived * rng.range(0.8, 1.15)),
    patience: kind === 'lowballer' ? rng.int(3, 4) : rng.int(2, 3),
  }
}

export function openingOffer({ rng }: Pick<Ctx, 'rng'>, buyer: Buyer, listing: Listing, stars: number): Cents {
  const [low, high] = buyer.kind === 'noShow' ? [1, 1] : buyer.kind === 'oversharer' ? [0.9, 1] : buyer.kind === 'lowballer' ? [0.3, 0.5] : [0.75, 1]
  const share = rng.range(low, high) + (buyer.kind === 'noShow' ? 0 : (stars - 3) * T.OFFER_PER_STAR)
  const offer = share >= 1 ? listing.price : Math.max(100, Math.round((listing.price * share) / 100) * 100)
  return Math.min(buyer.max, listing.price, offer)
}

/** Big things are collected. So is your first sale, to keep it simple. */
export const placeFor = (s: Readonly<GameState>, item: Pick<Item, 'typeId'>): 'shed' | 'gas' =>
  (!s.flags.firstSale || itemType(item.typeId).size === 'bulky' ? 'shed' : 'gas')
const placeOf = (s: GameState, listing: Listing) => { const item = s.items.find(i => i.id === listing.itemId); return item ? placeFor(s, item) : 'shed' }

export type Answer = { kind: 'accept' } | { kind: 'offer'; offer: Cents } | { kind: 'leave' }

/** What a buyer says when you ask for `ask` after they offered `currentOffer`. */
export function respond(buyer: Buyer, currentOffer: Cents, ask: Cents): Answer {
  if (ask <= buyer.max) return { kind: 'accept' }
  if (buyer.patience <= 0) return { kind: 'leave' }
  const halfway = Math.floor((currentOffer + buyer.max) / 200) * 100
  return { kind: 'offer', offer: Math.max(currentOffer, Math.min(buyer.max, halfway)) }
}

const listingOf = (s: GameState, t: Thread) => s.listings.find(l => l.id === t.listingId)
const isWaitingMeetup = (state: string) => state === 'booked' || state === 'waiting' || state === 'talking'

function hear(ctx: Ctx, t: Thread, text: string): void {
  t.messages.push({ from: 'them', text, at: ctx.s.now })
  t.unread = true
  ctx.emit({ type: 'messageReceived', threadId: t.id })
}
const say = (s: GameState, t: Thread, text: string) => { t.messages.push({ from: 'me', text, at: s.now }) }

function freeSlot(s: GameState, from: number, taken: number[]): number {
  for (let at = Math.ceil(from / 30) * 30; ; at += 30) {
    const m = at % DAY
    if (m < T.MEET_FROM || m > T.MEET_UNTIL) continue
    if (taken.some(x => Math.abs(x - at) < 60)) continue
    if (s.meetups.some(x => isWaitingMeetup(x.state) && Math.abs(x.at - at) < 60)) continue
    return at
  }
}

function agree(ctx: Ctx, t: Thread, listing: Listing, price: Cents): void {
  const { s, rng } = ctx
  t.state = 'scheduling'
  t.agreed = price
  listing.status = 'agreed'
  const notice = placeOf(s, listing) === 'gas' ? T.GAS_NOTICE : s.flags.firstMeetup ? 90 : 60
  const slots = [freeSlot(s, s.now + notice, [])]
  slots.push(freeSlot(s, slots[0]! + rng.int(3, 6) * 30, slots))
  if (rng.chance(0.6)) slots.push(freeSlot(s, slots[1]! + rng.int(4, 8) * 30, slots))
  t.slots = slots
}

export function reply(ctx: Ctx, a: Extract<Action, { type: 'reply' }>): Result {
  const { s, rng } = ctx
  const t = s.threads.find(x => x.id === a.threadId)
  const listing = t && listingOf(s, t)
  if (!t || !listing || t.state !== 'open') return no('This conversation is over.')
  t.unread = false
  if (a.move === 'ignore') {
    t.state = 'dead'
    t.pending = null
    t.messages.push({ from: 'them', text: rng.pick(LINES.ignored), at: s.now })
    return OK
  }
  if (t.pending) return no('They are still typing.')
  if (a.move === 'accept') {
    if (listing.status !== 'live') return no('You already promised this to someone.')
    say(s, t, t.trade ? fill(rng.pick(LINES.me.swap), { trade: itemType(t.trade.typeId).name.toLowerCase() }) : fill(rng.pick(LINES.me.accept), { offer: money(t.offer) }))
    agree(ctx, t, listing, t.trade ? 0 : t.offer)
    return OK
  }
  const ask = a.move === 'hold' ? listing.price : a.price
  if (ask === undefined || !validPrice(ask)) return no('Enter a price like 40 or 39.99.')
  say(s, t, fill(rng.pick(a.move === 'hold' ? LINES.me.hold : LINES.me.counter), { price: money(ask) }))
  t.pending = { at: s.now + rng.int(10, 30), ask }
  return OK
}

/** Lets everyone else asking about an ad down. */
export function sorryItIsSold({ s, rng }: Pick<Ctx, 's' | 'rng'>, listingId: string, except?: Thread): void {
  for (const t of s.threads) {
    if (t === except || t.listingId !== listingId || t.state === 'dead') continue
    t.state = 'dead'
    t.pending = null
    say(s, t, rng.pick(LINES.soldToOther))
    t.messages.push({ from: 'them', text: rng.pick(LINES.soldReply), at: s.now })
  }
}

export function chooseSlot(ctx: Ctx, a: Extract<Action, { type: 'chooseSlot' }>): Result {
  const { s, rng, id, emit } = ctx
  const t = s.threads.find(x => x.id === a.threadId)
  const listing = t && listingOf(s, t)
  if (!t || !listing || t.state !== 'scheduling' || t.agreed === null) return no('There is nothing to arrange.')
  if (!t.slots.includes(a.at)) return no('They cannot make that time.')
  if (a.at <= s.now) return no('That time has already gone.')
  const when = whenLabel(s.now, a.at)
  const place = placeOf(s, listing)
  say(s, t, fill(rng.pick(place === 'gas' ? LINES.me.gasSlot : LINES.me.slot), { when }))
  t.messages.push({ from: 'them', text: fill(rng.pick(LINES.booked), { when }), at: s.now })
  t.state = 'booked'
  s.flags.firstMeetup = true
  const comes = t.buyer.kind !== 'noShow' || !rng.chance(T.NO_SHOW)
  const m = { id: id('m'), threadId: t.id, at: a.at, price: t.agreed, finalOffer: null, state: 'booked' as const, warned: false, line: '', place, comes, extra: 0, heard: 0 }
  s.meetups.push(m)
  sorryItIsSold(ctx, listing.id, t)
  emit({ type: 'meetupBooked', meetupId: m.id })
  return OK
}

export function readThread({ s }: Ctx, a: Extract<Action, { type: 'read' }>): Result {
  const t = s.threads.find(x => x.id === a.threadId)
  if (t) t.unread = false
  return OK
}

/** Runs every game minute: buyers answer, and conversations left alone fade out. */
export function threadsMinute(ctx: Ctx): void {
  const { s, rng } = ctx
  for (const t of s.threads) {
    if (t.state !== 'open' && t.state !== 'scheduling') continue
    const listing = listingOf(s, t)
    if (!listing) continue
    if (t.pending && s.now >= t.pending.at) {
      const { ask } = t.pending
      t.pending = null
      const answer = respond(t.buyer, t.offer, ask)
      const traded = t.trade !== null
      t.trade = null
      if (traded && answer.kind !== 'accept') {
        // They always had money. It is everything they have.
        t.offer = t.buyer.max
        t.buyer.patience = 0
        hear(ctx, t, fill(rng.pick(LINES.cash), { offer: money(t.offer) }))
      } else if (answer.kind === 'leave') {
        t.state = 'dead'
        hear(ctx, t, rng.pick(LINES.leave))
      } else if (answer.kind === 'offer') {
        t.buyer.patience--
        t.offer = answer.offer
        hear(ctx, t, fill(rng.pick(LINES.counterOffer), { offer: money(t.offer) }))
      } else {
        t.offer = ask
        // If you promised it to someone else meanwhile, the offer simply stands.
        if (listing.status === 'live') agree(ctx, t, listing, ask)
        hear(ctx, t, fill(rng.pick(LINES.accept), { price: money(ask) }))
      }
      continue
    }
    if (s.now - t.messages.at(-1)!.at > T.THREAD_LIFE || (t.state === 'scheduling' && t.slots.every(x => x <= s.now))) {
      if (t.state === 'scheduling') listing.status = 'live'
      t.state = 'dead'
      hear(ctx, t, rng.pick(LINES.ignored))
    }
  }
}
