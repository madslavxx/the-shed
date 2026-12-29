import { ITEM_TYPES, itemType } from '../content/itemTypes'
import { LINES, MARKET_SUFFIX } from '../content/lines'
import { T } from '../content/tuning'
import { DAY } from './clock'
import { makeBuyer, openingOffer } from './haggle'
import { greeting, pickPerson } from './people'
import { trueValue } from './items'
import { money, wholeDollars } from './money'
import { Rng } from './rng'
import {
  type Action, type Cents, type Condition, type Ctx, type GameState, type Item, type Listing, no, OK, type Result, type Thread, type Tone,
} from './types'

/** Reads what someone typed as a price. Null means it is not one. */
export function parsePrice(text: string): Cents | null {
  const t = text.trim().replace(/^\$\s*/, '')
  if (!/^(\d+|\d{1,3}(,\d{3})+)?(\.\d{1,2})?$/.test(t) || !/\d/.test(t)) return null
  const cents = Math.round(Number(t.replaceAll(',', '')) * 100)
  return validPrice(cents) ? cents : null
}

export const validPrice = (c: Cents) => Number.isInteger(c) && c > 0 && c <= T.MAX_PRICE

/** What a stranger reading the ad would think it is worth. */
export function perceivedValue(item: Item, tone: Tone): Cents {
  if (tone === 'lying') return Math.round(itemType(item.typeId).value * T.CONDITION_FACTOR.likeNew)
  return Math.round(trueValue(item) * (tone === 'hyped' ? 1.1 : 1))
}

export function rating(s: Readonly<GameState>): number | null {
  const recent = s.reviews.slice(-20)
  return recent.length ? recent.reduce((sum, r) => sum + r.stars, 0) / recent.length : null
}

/** Puts words into a line. "a {item}" becomes "an" in front of a vowel. */
export const fill = (text: string, slots: Record<string, string>) => text
  .replace(/\b([Aa]) \{(\w+)\}/g, (all, a: string, k: string) => (/^[aeiou]/i.test(slots[k] ?? '') ? `${a}n {${k}}` : all))
  .replace(/\{(\w+)\}/g, (_, k: string) => slots[k] ?? '')

export const isActive = (l: Listing) => l.status === 'live' || l.status === 'agreed'

export function postListing({ s, id }: Ctx, a: Extract<Action, { type: 'postListing' }>): Result {
  const item = s.items.find(i => i.id === a.itemId)
  if (!item) return no('You do not have that any more.')
  if (item.where.at === 'curb') return no('Pick it up first.')
  if (s.listings.some(l => l.itemId === item.id && isActive(l))) return no('That is already listed.')
  if (!validPrice(a.price)) return no('Enter a price like 40 or 39.99.')
  s.listings.push({
    id: id('l'), itemId: item.id, photo: a.photo, photoScore: a.photo ? Math.max(0, Math.min(1, a.photoScore)) : 0,
    tone: a.tone, title: a.title.trim().slice(0, 60) || itemType(item.typeId).name, price: a.price, postedAt: s.now, status: 'live', ships: false,
  })
  return OK
}

/** Ends an ad and lets go of its photo. */
export function closeListing(listing: Listing, status: 'sold' | 'removed'): void {
  listing.status = status
  listing.photo = null
}

export function removeListing({ s }: Ctx, a: Extract<Action, { type: 'removeListing' }>): Result {
  const l = s.listings.find(x => x.id === a.listingId)
  if (!l || !isActive(l)) return no('That ad is already gone.')
  if (l.status === 'agreed') return no('You already promised this to someone.')
  dropAds(s, l.itemId)
  return OK
}

/** Takes down any live ad for something, and ends the conversations about it. */
export function dropAds(s: GameState, itemId: string): void {
  for (const l of s.listings) {
    if (l.itemId !== itemId || l.status !== 'live') continue
    closeListing(l, 'removed')
    for (const t of s.threads) if (t.listingId === l.id && t.state !== 'dead') { t.state = 'dead'; t.pending = null }
  }
}

const CONDITIONS = Object.keys(T.CONDITION_FACTOR) as Condition[]
/** What a trader has in the car: worth a fifth to two and a half times yours, more often the poor end, and sometimes a ham. */
function tradeFor({ rng }: Ctx, mine: Item): Thread['trade'] {
  const worth = trueValue(mine)
  const fits = ITEM_TYPES.filter(t => t.id !== mine.typeId).flatMap(t => CONDITIONS.map(condition => {
    const thing = { typeId: t.id, condition }
    return { thing, share: trueValue(thing) / worth }
  })).filter(x => x.share >= 0.2 && x.share <= 2.5)
  if (!fits.length) return null
  const ham = fits.filter(x => x.thing.typeId === 'ham')
  if (ham.length && rng.chance(0.35)) return rng.pick(ham).thing
  const aim = 0.2 + 2.3 * rng.next() ** 1.6
  return rng.pick(fits.sort((a, b) => Math.abs(a.share - aim) - Math.abs(b.share - aim)).slice(0, 5)).thing
}

function openThread(ctx: Ctx, l: Listing, item: Item, first: boolean): void {
  const { s, rng, id, emit } = ctx
  const buyer = makeBuyer(ctx, pickPerson(ctx, first), perceivedValue(item, l.tone))
  if (first) buyer.max = Math.max(500, buyer.max)
  const trade = buyer.kind === 'trader' ? tradeFor(ctx, item) : null
  const offer = trade ? 0 : openingOffer(ctx, buyer, l, rating(s) ?? 3)
  const lines = trade ? LINES.openTrade : buyer.kind === 'lowballer' ? LINES.openLowball : buyer.kind === 'noShow' ? LINES.openEager
    : buyer.kind === 'oversharer' ? LINES.openChatty : LINES.openOrdinary
  const opening = fill(rng.pick(lines), {
    offer: money(offer), item: itemType(item.typeId).name.toLowerCase(), trade: trade ? itemType(trade.typeId).name.toLowerCase() : '',
  })
  const text = [greeting(s, buyer.name), opening].filter(Boolean).join(' ')
  const t: Thread = {
    id: id('t'), listingId: l.id, buyer, messages: [{ from: 'them', text, at: s.now }], offer, agreed: null, slots: [],
    state: 'open', unread: true, pending: null, trade,
  }
  s.threads.push(t)
  emit({ type: 'threadOpened', threadId: t.id })
}

function mock(ctx: Ctx, l: Listing, item: Item): void {
  const { s, rng, id, emit } = ctx
  const t: Thread = {
    id: id('t'), listingId: l.id, buyer: makeBuyer(ctx, pickPerson(ctx, true), perceivedValue(item, l.tone)),
    messages: [{ from: 'them', text: rng.pick(LINES.mock), at: s.now }], offer: 0, agreed: null, slots: [],
    state: 'dead', unread: true, pending: null, trade: null,
  }
  s.threads.push(t)
  emit({ type: 'threadOpened', threadId: t.id })
}

/** Runs every game minute: decides who writes in about each live ad. */
export function listingsMinute(ctx: Ctx): void {
  const { s, rng } = ctx
  for (const l of s.listings) {
    if (l.status !== 'live') continue
    const item = s.items.find(i => i.id === l.itemId)
    if (!item) continue
    const age = s.now - l.postedAt
    if (!s.flags.firstReply) {
      if (age === T.FIRST_REPLY) { s.flags.firstReply = true; openThread(ctx, l, item, true) }
      continue
    }
    if (age % T.REPLY_CHECK !== 0 || s.now % DAY < T.REPLIES_FROM) continue
    const perceived = perceivedValue(item, l.tone)
    const mine = s.threads.filter(t => t.listingId === l.id)
    if (l.price > perceived * 2) {
      if (!mine.length && rng.chance(0.03)) mock(ctx, l, item)
      continue
    }
    if (mine.filter(t => t.state !== 'dead').length >= T.MAX_OPEN_THREADS) continue
    const perHour = T.REPLY_RATE
      * Math.max(0, Math.min(1.5, 2 - l.price / perceived))
      * (0.5 + l.photoScore)
      * (0.6 + (0.4 * (rating(s) ?? 3)) / 3)
      * (l.tone === 'lying' ? 0.5 ** item.caught : 1)
    if (rng.chance((perHour * T.REPLY_CHECK) / 60)) {
      openThread(ctx, l, item, false)
    }
  }
}

export interface MarketAd { typeId: string; title: string; price: Cents }

/** Other people's ads for the same kinds of thing: the honest way to learn what something goes for. */
export function marketAds(s: Readonly<GameState>): MarketAd[] {
  const day = Math.floor(s.now / DAY)
  return ITEM_TYPES.flatMap((t, n) => {
    const rng = new Rng({ rng: (s.seed * 31 + day * 7919 + n * 104729) >>> 0 })
    // One from each third of the range, so the three always differ.
    return [0.7, 0.95, 1.2].map(low => ({
      typeId: t.id, title: `${t.name}, ${rng.pick(MARKET_SUFFIX)}`, price: wholeDollars(t.value * (low + rng.range(0, 0.2))),
    }))
  })
}
