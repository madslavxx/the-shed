import { BUYER_NAMES } from '../content/buyers'
import { LINES } from '../content/lines'
import { T } from '../content/tuning'
import { DAY, whenLabel } from './clock'
import { fill, validPrice } from './listings'
import { money, wholeDollars } from './money'
import { type Action, type Buyer, type BuyerKind, type Cents, type Ctx, type GameState, type Listing, no, OK, type Result, type Thread } from './types'

/** A new interested person. `perceived` is what they believe the thing is worth. */
export function makeBuyer(ctx: Pick<Ctx, 'rng' | 'id'>, kind: BuyerKind, perceived: Cents): Buyer {
  const { rng, id } = ctx
  return {
    id: id('b'), name: rng.pick(BUYER_NAMES), kind,
    max: wholeDollars(perceived * rng.range(0.8, 1.15)),
    patience: kind === 'ordinary' ? rng.int(2, 3) : rng.int(3, 4),
    look: rng.int(0, 1_000_000),
  }
}

export function openingOffer({ rng }: Pick<Ctx, 'rng'>, buyer: Buyer, listing: Listing): Cents {
  const share = buyer.kind === 'ordinary' ? rng.range(0.75, 1) : rng.range(0.3, 0.5)
  return Math.min(buyer.max, Math.max(100, Math.round((listing.price * share) / 100) * 100))
}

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
  const slots = [freeSlot(s, s.now + (s.flags.firstMeetup ? 90 : 60), [])]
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
    say(s, t, fill(rng.pick(LINES.me.accept), { offer: money(t.offer) }))
    agree(ctx, t, listing, t.offer)
    return OK
  }
  const ask = a.move === 'hold' ? listing.price : a.price
  if (ask === undefined || !validPrice(ask)) return no('Enter a price like 40 or 39.99.')
  say(s, t, fill(rng.pick(a.move === 'hold' ? LINES.me.hold : LINES.me.counter), { price: money(ask) }))
  t.pending = { at: s.now + rng.int(10, 30), ask }
  return OK
}

export function chooseSlot(ctx: Ctx, a: Extract<Action, { type: 'chooseSlot' }>): Result {
  const { s, rng, id, emit } = ctx
  const t = s.threads.find(x => x.id === a.threadId)
  const listing = t && listingOf(s, t)
  if (!t || !listing || t.state !== 'scheduling' || t.agreed === null) return no('There is nothing to arrange.')
  if (!t.slots.includes(a.at)) return no('They cannot make that time.')
  if (a.at <= s.now) return no('That time has already gone.')
  const when = whenLabel(s.now, a.at)
  say(s, t, fill(rng.pick(LINES.me.slot), { when }))
  t.messages.push({ from: 'them', text: fill(rng.pick(LINES.booked), { when }), at: s.now })
  t.state = 'booked'
  s.flags.firstMeetup = true
  const m = { id: id('m'), threadId: t.id, at: a.at, price: t.agreed, finalOffer: null, state: 'booked' as const, warned: false, line: '', place: 'shed' as const, comes: true, extra: 0, heard: 0 }
  s.meetups.push(m)
  for (const other of s.threads) {
    if (other === t || other.listingId !== listing.id || other.state === 'dead') continue
    other.state = 'dead'
    other.pending = null
    say(s, other, rng.pick(LINES.soldToOther))
    other.messages.push({ from: 'them', text: rng.pick(LINES.soldReply), at: s.now })
  }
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
      if (answer.kind === 'leave') {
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
