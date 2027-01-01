import { itemType } from '../content/itemTypes'
import { CLAIMS, COMPLAINTS, PRODUCT_COMPLAINTS, STORE_REVIEWS } from '../content/storeLines'
import { T } from '../content/tuning'
import { DAY } from './clock'
import { charge } from './debt'
import { book, leaveReview } from './store'
import { qualityOf } from './supplier'
import { type Action, type Cents, type Ctx, type GameState, no, OK, type Result, type Sale, type Trouble } from './types'

/** How likely an order is to come back as a letter. Never shown: it would give away how good the thing is. */
export function troubleChance(s: Readonly<GameState>, productId: string, price: Cents, claims: readonly string[]): number {
  const risk = CLAIMS.reduce((sum, c) => sum + (claims.includes(c.id) ? c.risk : 0), 0)
  const over = Math.max(0, price / itemType(productId).value - 1)
  return Math.min(0.95, 0.05 + 0.6 * (1 - qualityOf(s, productId)) + 0.04 * risk + 0.2 * over)
}

/** Decided the moment they buy. They find out a day or two later. */
export function troubleFor({ s, rng }: Ctx, productId: string, price: Cents, claims: readonly string[]): Trouble | null {
  if (!rng.chance(troubleChance(s, productId, price, claims))) return null
  const mood = rng.chance(T.MILD) ? 'mild' : 'angry'
  const at = s.now + rng.int(DAY, 2 * DAY)
  const text = rng.chance(0.4) ? PRODUCT_COMPLAINTS[productId]![mood] : rng.pick(COMPLAINTS[mood])
  return { at, mood, text, until: at + T.COMPLAINT_LIFE, state: 'coming', cost: 0 }
}

type Upset = Sale & { trouble: Trouble }
const isOpen = (x: Sale): x is Upset => x.trouble?.state === 'open'
/** Everyone waiting for an answer, soonest deadline first. */
export const openComplaints = (s: Readonly<GameState>): Upset[] => s.sales.filter(isOpen).sort((a, b) => a.trouble.until - b.trouble.until)

function settle(ctx: Ctx, x: Upset, state: Trouble['state'], cost: Cents, why = 'money back'): void {
  const { s } = ctx
  x.trouble.state = state
  x.trouble.cost = cost
  if (!cost) return
  charge(ctx, cost, `${s.store?.name ?? 'The store'}, ${why}`, true)
  book(s, cost, 'back')
}

export function answerComplaint(ctx: Ctx, { saleId, move }: Extract<Action, { type: 'answerComplaint' }>): Result {
  const { s, rng } = ctx
  const x = s.sales.find(y => y.id === saleId)
  if (!x || !isOpen(x)) return no('That one is settled.')
  const { mood } = x.trouble
  if (move === 'refund') {
    settle(ctx, x, 'refunded', x.price)
    leaveReview(ctx, 3, STORE_REVIEWS.refund)
  } else if (move === 'discount') {
    const off = Math.round(x.price / 10)
    const works = rng.chance(T.DISCOUNT_WORKS[mood])
    settle(ctx, x, works ? 'discounted' : 'refunded', works ? off : off + x.price)
    leaveReview(ctx, works ? 4 : 2, works ? STORE_REVIEWS.discount : STORE_REVIEWS.discountFailed)
  } else {
    const works = rng.chance(T.SORRY_WORKS[mood])
    settle(ctx, x, works ? 'soothed' : 'refunded', works ? 0 : x.price + T.DISPUTE_FEE)
    leaveReview(ctx, works ? 2 : 1, works ? STORE_REVIEWS.soothed : STORE_REVIEWS.soothedFailed)
  }
  return OK
}

export function complaintsMinute(ctx: Ctx): void {
  const { s, emit } = ctx
  for (const x of s.sales) {
    const t = x.trouble
    if (t?.state === 'coming' && s.now >= t.at) {
      t.state = 'open'
      emit({ type: 'complaint', saleId: x.id })
    } else if (isOpen(x) && s.now >= x.trouble.until) {
      settle(ctx, x, 'ignored', x.price + T.DISPUTE_FEE, 'refunded by the bank')
      leaveReview(ctx, 1, STORE_REVIEWS.ignored)
    }
  }
}
