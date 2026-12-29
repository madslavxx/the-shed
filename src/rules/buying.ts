import { PEOPLE } from '../content/buyers'
import { ITEM_TYPES, nameOf } from '../content/itemTypes'
import { MARKET_SUFFIX } from '../content/lines'
import { DRIVEWAYS } from '../content/places'
import { SELL } from '../content/sellers'
import { T } from '../content/tuning'
import { DAY, whenLabel } from './clock'
import { spend, tooDear } from './debt'
import { roomFor } from './items'
import { fill, validPrice } from './listings'
import { money, wholeDollars } from './money'
import { Rng } from './rng'
import { type Action, type Cents, type Condition, type Ctx, type GameState, type Item, no, OK, type Purchase, type Result } from './types'

export interface SellerAd { key: string; typeId: string; title: string; price: Cents; claims: Condition; seller: string }

const STEPS: Condition[] = ['junk', 'worn', 'good', 'likeNew']
const CLAIMS: Condition[] = ['worn', 'good', 'good', 'likeNew']
const SOLD_HERE = ITEM_TYPES.filter(t => t.found.length)
const dayRng = (s: Readonly<GameState>, n: number) => new Rng({ rng: (s.seed * 31 + Math.floor(s.now / DAY) * 7919 + n * 104729) >>> 0 })

/** Today's ads with what each thing is really like. Only for the rules: nothing on screen may use `condition` before you see the thing. */
function todaysAds(s: Readonly<GameState>): (SellerAd & { condition: Condition })[] {
  const day = Math.floor(s.now / DAY)
  return SOLD_HERE.flatMap((t, n) => {
    const rng = dayRng(s, n)
    // One from each third of the range, so the three always differ.
    return [0.7, 0.95, 1.2].map((low, i) => {
      const claims = rng.pick(CLAIMS)
      const lie = rng.chance(T.SELLER_LIES) ? rng.int(1, 2) : 0
      return {
        key: `${day}:${t.id}:${i}`, typeId: t.id, title: `${t.name}, ${rng.pick(MARKET_SUFFIX)}`, claims,
        condition: STEPS[Math.max(0, STEPS.indexOf(claims) - lie)]!,
        price: wholeDollars(t.value * T.CONDITION_FACTOR[claims] * (low + rng.range(0, 0.2))), seller: rng.pick(PEOPLE).name,
      }
    })
  })
}

/** Other people's ads: stock to buy, and the honest way to learn what something goes for. */
export function sellerAds(s: Readonly<GameState>): SellerAd[] {
  const dealtWith = new Set(s.purchases.map(p => p.adKey))
  return todaysAds(s).filter(a => !dealtWith.has(a.key)).map(({ condition: _, ...ad }) => ad)
}

/** The kinds of thing on the front page today, so it is not a wall of ads. Searching finds the rest. */
export function typesToday(s: Readonly<GameState>): Set<string> {
  const rng = dayRng(s, 999)
  // Not the AliExcess things. Nobody puts those on the front page twice.
  const left = SOLD_HERE.filter(t => !t.found.includes('bulk')).map(t => t.id)
  return new Set(Array.from({ length: 12 }, () => left.splice(rng.int(0, left.length - 1), 1)[0]!))
}

const isOpenDeal = (p: Purchase) => p.state === 'open' || p.state === 'agreed'
const words = (s: GameState, p: Purchase, price: Cents) =>
  ({ item: nameOf(p.typeId), price: money(price), offer: money(price), when: whenLabel(s.now, s.now + DAY) })
const say = ({ s, rng }: Ctx, p: Purchase, lines: readonly string[], price: Cents) => { p.messages.push({ from: 'me', text: fill(rng.pick(lines), words(s, p, price)), at: s.now }) }
function hear({ s, rng, emit }: Ctx, p: Purchase, lines: readonly string[], price = 0): void {
  p.messages.push({ from: 'them', text: fill(rng.pick(lines), words(s, p, price)), at: s.now })
  p.unread = true
  emit({ type: 'sellerAnswered', purchaseId: p.id })
}
function agree(ctx: Ctx, p: Purchase, price: Cents): void {
  p.state = 'agreed'
  p.offer = price
  p.pending = null
  p.until = ctx.s.now + DAY
  hear(ctx, p, SELL.deal, price)
}
/** You named a price. At or above theirs settles it; below, they go away and think. */
function propose(ctx: Ctx, p: Purchase, offer: Cents): void {
  p.offer = Math.min(offer, p.asking)
  if (offer >= p.asking) agree(ctx, p, p.asking)
  else p.pending = { at: ctx.s.now + ctx.rng.int(10, 30), offer }
}

export function askSeller(ctx: Ctx, a: Extract<Action, { type: 'askSeller' }>): Result {
  const { s, rng, id } = ctx
  const ad = todaysAds(s).find(x => x.key === a.key)
  if (!ad || s.purchases.some(p => p.adKey === a.key)) return no('That one is gone.')
  if (!validPrice(a.offer)) return no('Enter a price like 40 or 39.99.')
  const busy = s.purchases.filter(isOpenDeal)
  if (busy.length >= T.DEALS_AT_ONCE) return no(`${T.DEALS_AT_ONCE} deals at once is plenty. Finish one first.`)
  const free = DRIVEWAYS.map((_, i) => i).filter(i => !busy.some(p => p.driveway === i))
  const p: Purchase = {
    id: id('p'), adKey: ad.key, typeId: ad.typeId, claims: ad.claims, condition: ad.condition, title: ad.title, seller: ad.seller,
    asking: ad.price, lowest: wholeDollars(ad.price * rng.range(0.7, 0.95)), offer: 0, patience: rng.int(2, 3), messages: [],
    driveway: rng.pick(free), until: null, pending: null, unread: false, state: 'open',
  }
  // Old finished deals are of no use to anybody.
  s.purchases = [...s.purchases.filter(x => isOpenDeal(x) || s.now - x.messages.at(-1)!.at < 3 * DAY), p]
  say(ctx, p, a.offer >= p.asking ? SELL.fullPrice : SELL.asked, Math.min(a.offer, p.asking))
  propose(ctx, p, a.offer)
  return OK
}

export function answerSeller(ctx: Ctx, a: Extract<Action, { type: 'answerSeller' }>): Result {
  const p = ctx.s.purchases.find(x => x.id === a.purchaseId)
  if (!p || p.state !== 'open') return no('This conversation is over.')
  p.unread = false
  if (a.move === 'drop') {
    say(ctx, p, SELL.dropped, 0)
    p.state = 'dead'
    p.pending = null
    return OK
  }
  if (p.pending) return no('They are still typing.')
  if (a.move === 'agree') {
    say(ctx, p, SELL.agreed, p.asking)
    agree(ctx, p, p.asking)
    return OK
  }
  if (a.offer === undefined || !validPrice(a.offer)) return no('Enter a price like 40 or 39.99.')
  say(ctx, p, SELL.raised, Math.min(a.offer, p.asking))
  propose(ctx, p, a.offer)
  return OK
}

export function readSeller({ s }: Ctx, a: Extract<Action, { type: 'readSeller' }>): Result {
  const p = s.purchases.find(x => x.id === a.purchaseId)
  if (p) p.unread = false
  return OK
}

/** Pays and takes it. Only ever sent from the driveway. */
export function collect(ctx: Ctx, a: Extract<Action, { type: 'collect' }>): Result {
  const { s, id, emit } = ctx
  const p = s.purchases.find(x => x.id === a.purchaseId)
  if (!p || p.state !== 'agreed') return no('It is gone.')
  const room = roomFor(s, p.typeId)
  if (!room.ok) return room
  if (!spend(s, p.offer)) return tooDear(s, p.offer)
  p.state = 'collected'
  const item: Item = { id: id('i'), typeId: p.typeId, condition: p.condition, paid: p.offer, where: room.where, since: s.now, caught: 0 }
  s.items.push(item)
  emit({ type: 'itemMoved', itemId: item.id })
  return OK
}

export function walkAway(ctx: Ctx, a: Extract<Action, { type: 'walkAway' }>): Result {
  const p = ctx.s.purchases.find(x => x.id === a.purchaseId)
  if (!p || p.state !== 'agreed') return no('It is gone.')
  p.state = 'walked'
  hear(ctx, p, SELL.walked)
  return OK
}

/** Runs every game minute: sellers answer, and give up on you. */
export function buyingMinute(ctx: Ctx): void {
  const { s } = ctx
  for (const p of s.purchases) {
    if (p.state === 'agreed' && p.until !== null && s.now >= p.until) { p.state = 'dead'; hear(ctx, p, SELL.tooLate); continue }
    if (p.state !== 'open') continue
    if (p.pending && s.now >= p.pending.at) {
      const { offer } = p.pending
      p.pending = null
      if (offer >= p.lowest) agree(ctx, p, offer)
      else if (p.patience <= 0) { p.state = 'dead'; hear(ctx, p, SELL.noDeal) }
      else {
        p.patience--
        p.asking = Math.max(p.lowest, Math.floor((p.asking + p.lowest) / 200) * 100)
        hear(ctx, p, SELL.counter, p.asking)
      }
    } else if (!p.pending && s.now - p.messages.at(-1)!.at > T.THREAD_LIFE) { p.state = 'dead'; hear(ctx, p, SELL.faded) }
  }
}
