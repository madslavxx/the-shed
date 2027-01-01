import { OUT_OF_TOWN } from '../content/buyers'
import { itemType, nameOf } from '../content/itemTypes'
import { MEET } from '../content/meetupLines'
import { T } from '../content/tuning'
import { DAY, whenLabel } from './clock'
import { charge, spend, takeIn, tooDear } from './debt'
import { sorryItIsSold } from './haggle'
import { fill, perceivedValue } from './listings'
import { haveReady, soldAd } from './market'
import { money } from './money'
import { remember } from './people'
import { isOpen } from './shops'
import { type Action, type Cents, type Condition, type Ctx, type GameState, type Item, type Listing, no, OK, type Order, type Result, type Review } from './types'

const STEPS: Condition[] = ['junk', 'worn', 'good', 'likeNew']
/** How far a lying ad is from the truth, in condition steps. */
export const lieIn = (listing: Pick<Listing, 'tone'>, item: Pick<Item, 'condition'>) => (listing.tone === 'lying' ? STEPS.length - 1 - STEPS.indexOf(item.condition) : 0)
/** Whether somebody notices a lie that size. */
export const noticed = ({ rng }: Pick<Ctx, 'rng'>, lie: number) => lie > 0 && rng.chance(lie === 1 ? T.CATCH_SMALL_LIE : T.CATCH_BIG_LIE)

/** What it costs to post one of these. Null if it is too big. */
export const postageFor = (typeId: string): Cents | null => {
  const { size } = itemType(typeId)
  return size === 'bulky' ? null : T.POSTAGE[size]
}

const review = ({ s, rng }: Ctx, o: Order, stars: Review['stars'], lines: readonly string[]) => {
  s.reviews.push({ stars, text: fill(rng.pick(lines), { item: nameOf(o.typeId) }), at: s.now })
}

function newOrders(ctx: Ctx): void {
  const { s, rng, id, emit } = ctx
  if (!s.flags.firstSale || s.now % DAY < T.REPLIES_FROM) return
  for (const l of s.listings) {
    if (l.status !== 'live' || !l.ships || (s.now - l.postedAt) % T.REPLY_CHECK !== 0) continue
    const item = s.items.find(i => i.id === l.itemId)
    const postage = item && postageFor(item.typeId)
    if (!item || !postage || l.price > perceivedValue(item, l.tone)) continue
    const perHour = T.SHIP_RATE * (0.5 + l.photoScore) * (l.tone === 'lying' ? 0.5 ** item.caught : 1)
    if (!rng.chance((perHour * T.REPLY_CHECK) / 60)) continue
    const o: Order = {
      id: id('o'), listingId: l.id, itemId: item.id, typeId: item.typeId, buyer: rng.pick(OUT_OF_TOWN), price: l.price, postage,
      lie: lieIn(l, item), shipBy: s.now + T.SHIP_WITHIN, payAt: null, refundAt: null, state: 'ordered',
    }
    l.status = 'agreed'
    sorryItIsSold(ctx, l.id)
    s.orders.push(o)
    emit({ type: 'orderPlaced', orderId: o.id })
  }
}

/** Hands a parcel over the counter. Only ever sent from the post office. */
export function ship(ctx: Ctx, a: Extract<Action, { type: 'ship' }>): Result {
  const { s, emit } = ctx
  const o = s.orders.find(x => x.id === a.orderId)
  if (!o || o.state !== 'ordered') return no('There is nothing to post.')
  if (!isOpen(s.now)) return no('Closed. Open 9 to 8, like a normal place.')
  if (o.postage > s.cash) return tooDear(s, o.postage)
  if (!haveReady(s, o.itemId, 'post')) return no('Go and get it first.')
  spend(s, o.postage)
  o.state = 'sent'
  o.payAt = s.now + T.PAY_AFTER
  const item = s.items.find(i => i.id === o.itemId)
  s.items = s.items.filter(i => i !== item)
  const l = s.listings.find(x => x.id === o.listingId)
  if (l && item) soldAd(ctx, l, item, 'post', o.price - o.postage)
  emit({ type: 'itemMoved', itemId: o.itemId })
  return OK
}

/** Runs every game minute: orders come in, run out, pay up and bounce. */
export function shippingMinute(ctx: Ctx): void {
  const { s, rng, emit } = ctx
  newOrders(ctx)
  for (const o of s.orders) {
    if (o.state === 'ordered' && s.now >= o.shipBy) {
      o.state = 'cancelled'
      const l = s.listings.find(x => x.id === o.listingId)
      if (l?.status === 'agreed') l.status = 'live'
      review(ctx, o, 2, MEET.reviews.neverPosted)
      emit({ type: 'orderCancelled', orderId: o.id })
    } else if (o.state === 'sent' && o.payAt !== null && s.now >= o.payAt) {
      o.state = 'paid'
      s.stats.sold++
      s.stats.earned += o.price
      takeIn(ctx, o.price)
      if (noticed(ctx, o.lie)) o.refundAt = s.now + DAY
      else review(ctx, o, o.lie ? 3 : rng.int(4, 5) as 4 | 5, o.lie ? MEET.reviews.fine : MEET.reviews.posted)
      emit({ type: 'orderPaid', orderId: o.id })
    } else if (o.state === 'paid' && o.refundAt !== null && s.now >= o.refundAt) {
      o.state = 'refunded'
      const l = s.listings.find(x => x.id === o.listingId)
      if (l?.got !== undefined) l.got -= o.price
      charge(ctx, o.price, `Refund to ${o.buyer}`)
      review(ctx, o, 1, MEET.reviews.bad)
      remember(ctx, { kind: 'refunded', name: o.buyer, typeId: o.typeId })
      emit({ type: 'orderRefunded', orderId: o.id })
    }
  }
}

/** What an order is waiting for, in full. */
export function orderStatus(s: Readonly<GameState>, o: Order): string {
  switch (o.state) {
    case 'ordered': return `Take it to the post office by ${whenLabel(s.now, o.shipBy)}. Postage is ${money(o.postage)}.`
    case 'sent': return `Posted. Your ${money(o.price)} arrives ${whenLabel(s.now, o.payAt ?? s.now)}.`
    case 'paid': return 'Paid.'
    case 'refunded': return 'They noticed. They got their money back.'
    case 'cancelled': return 'You never posted it, so they gave up.'
  }
}
