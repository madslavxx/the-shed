import { itemType } from '../content/itemTypes'
import { PRODUCTS } from '../content/products'
import { CLAIMS, CUSTOMERS, HEADLINES, STORE_NAMES, STORE_REVIEWS, THEMES } from '../content/storeLines'
import { T } from '../content/tuning'
import { clockOf, DAY, waking, whenLabel } from './clock'
import { troubleFor } from './complaints'
import { charge, spend, takeIn, tooDear } from './debt'
import { money } from './money'
import { buzz, popularity, unitCost } from './supplier'
import { type Action, type Cents, type Ctx, type GameState, no, OK, type Result, type Review, type Store, type Totals } from './types'

const WEEK = 7 * DAY

// ---- What there is to know
export const storeUnlocked = (s: Readonly<GameState>) => !!s.store || (!!s.flags.openedBox && s.stats.earned >= T.STORE_EARNED)

/** Out of five, from strangers. Nobody in Middling reads these. */
export function storeStars(s: Readonly<GameState>): number | null {
  const recent = s.store?.reviews.slice(-20) ?? []
  return recent.length ? recent.reduce((sum, r) => sum + r.stars, 0) / recent.length : null
}

/** How likely one visitor is to buy. */
export function conversion(s: Readonly<GameState>): number {
  const { store } = s
  if (!store?.productId || !store.price) return 0
  const price = Math.max(0, Math.min(1.5, 2 - store.price / itemType(store.productId).value)) * (2500 / store.price) ** 0.7
  // The best one does most of the work. After a few, nobody is reading.
  const pulls = CLAIMS.filter(c => store.claims.includes(c.id)).map(c => c.pull).sort((a, b) => b - a)
  const claims = 1 + T.CLAIM_PULL * pulls.reduce((sum, pull, i) => sum + pull * T.CLAIM_FADES ** i, 0)
  return Math.min(T.CONVERT_MOST, T.CONVERT * price * claims * (0.7 + 0.1 * (storeStars(s) ?? 3)))
}

/** A day of adverts goes from 6 AM to 6 AM, like you do. */
export function adsLeftToday(s: Readonly<GameState>): Cents {
  const spent = s.store?.ads.reduce((sum, a) => (waking(a.at) === waking(s.now) ? sum + a.spent : sum), 0) ?? 0
  return Math.max(0, T.ADS_MAX - spent)
}
/** When the last of your adverts ends, or null if none are running. */
export function adsRunning(s: Readonly<GameState>): number | null {
  const last = s.store?.open ? Math.max(0, ...s.store.ads.map(a => a.at + T.ADS_RUN)) : 0
  return last > s.now ? last : null
}
/** What the next payout comes to. It can be less than nothing. */
export function pendingPay(s: Readonly<GameState>): { amount: Cents; at: number } {
  const today = Math.floor(s.now / DAY) * DAY + T.MORNING_CHORES
  return { amount: s.sales.reduce((sum, x) => (x.state === 'pending' ? sum + x.price - x.cost : sum), 0), at: today > s.now ? today : today + DAY }
}

/** Why it is, or is not, selling. */
export function storeStatus(s: Readonly<GameState>): string {
  const { store } = s
  if (!store?.open) return 'The store is closed.'
  if (!store.productId) return 'There is nothing to sell yet.'
  if (!store.price) return 'Nobody can buy it until you set a price.'
  const until = adsRunning(s)
  if (!until) return store.ads.length || store.days.some(d => d.ads > 0) ? 'Your ads have finished, so nobody is coming.' : 'Nobody knows you exist. Ads fix that.'
  if (buzz(s, store.productId) === 'quiet') return 'Nobody is thinking about this product this week. They have moved on. So could you: pick something people are asking about.'
  // Only what anybody could see for themselves. Going by the true value would give it away.
  const books = store.days.at(-1)
  if (books?.day === clockOf(s.now).day && books.visitors >= 80 && !books.orders) return `${books.visitors} people came today and nobody bought. It could be the price.`
  if ((storeStars(s) ?? 3) < 2) return 'People read what strangers say about you, and leave.'
  return `Your ads are running until ${whenLabel(s.now, until)}.`
}

// ---- Keeping the books
type Books = Store['days'][number]
/** Today's line in the books. Two weeks are kept. */
function today(s: GameState, store: Store): Books {
  const { day } = clockOf(s.now)
  const last = store.days.at(-1)
  if (last?.day === day) return last
  const fresh: Books = { day, visitors: 0, orders: 0, ads: 0, made: 0 }
  store.days = [...store.days, fresh].slice(-14)
  return fresh
}
export const totalsOf = (store: Readonly<Store>): Totals => store.totals ?? { sales: 0, factory: 0, ads: 0, fees: 0, back: 0, before: store.made }
/** What the store has made, with the orders that are paid in the morning. Ads are paid for first, so without those a good day looks like a bad one. */
export const soFar = (s: Readonly<GameState>): Cents => (s.store?.made ?? 0) + pendingPay(s).amount
/** Notes what the store took in or paid out. The money itself moves through debt.ts. */
export function book(s: GameState, amount: Cents, what: Exclude<keyof Totals, 'before'>): void {
  if (!s.store || !amount) return
  const totals = totalsOf(s.store)
  s.store.totals = { ...totals, [what]: totals[what] + amount }
  const change = what === 'sales' ? amount : -amount
  s.store.made += change
  today(s, s.store).made += change
}
export function leaveReview({ s, rng }: Pick<Ctx, 's' | 'rng'>, stars: Review['stars'], lines: readonly string[]): void {
  if (s.store) s.store.reviews = [...s.store.reviews, { stars, text: rng.pick(lines), at: s.now }].slice(-50)
}

// ---- What you can do
export function openStore({ s, rng }: Ctx): Result {
  if (!storeUnlocked(s)) return no('You are not ready for this. Nobody is, but you especially.')
  if (s.store?.open) return no('It is already open.')
  if (!spend(s, T.STORE_FEE_WEEK)) return tooDear(s, T.STORE_FEE_WEEK)
  if (s.store) Object.assign(s.store, { open: true, paidUntil: s.now + WEEK })
  else {
    s.flags[`firststore:${s.now}`] = true
    s.store = {
      open: true, paidUntil: s.now + WEEK, name: rng.pick(STORE_NAMES), theme: THEMES[0].id, headline: rng.pick(HEADLINES), claims: [],
      productId: null, price: 0, ads: [], made: 0, days: [], reviews: [],
    }
  }
  book(s, T.STORE_FEE_WEEK, 'fees')
  return OK
}

export function closeStore({ s }: Ctx): Result {
  if (!s.store?.open) return no('It is not open.')
  s.store.open = false
  return OK
}

export function editStore({ s }: Ctx, { change }: Extract<Action, { type: 'editStore' }>): Result {
  if (!s.store) return no('You do not have a store.')
  const next = { ...change }
  if (next.name !== undefined) {
    next.name = next.name.trim().slice(0, 30).trim()
    if (!next.name) return no('It needs a name. Any two nice words will do.')
  }
  if (next.headline !== undefined) next.headline = next.headline.trimStart().slice(0, 60)
  if (next.theme !== undefined && !THEMES.some(t => t.id === next.theme)) return no('There is no such look.')
  if (next.claims !== undefined) {
    if (new Set(next.claims).size !== next.claims.length || !next.claims.every(id => CLAIMS.some(c => c.id === id))) return no('You cannot say that. Not even here.')
    next.claims = [...next.claims]
  }
  if (next.productId !== undefined && !PRODUCTS.some(p => p.id === next.productId)) return no('Nobody makes that.')
  if (next.price !== undefined && (!Number.isInteger(next.price) || next.price <= 0 || next.price > T.MAX_PRICE)) return no('That is not a price.')
  // A price belongs to a product. Nothing sells at the last one's.
  if (next.productId !== undefined && next.productId !== s.store.productId) next.price ??= 0
  Object.assign(s.store, next)
  return OK
}

export function buyAds({ s }: Ctx, { amount }: Extract<Action, { type: 'buyAds' }>): Result {
  const { store } = s
  if (!store?.open) return no('Open the store first.')
  if (!store.productId) return no('Pick something to sell first.')
  if (!store.price) return no('Set a price first.')
  if (!Number.isInteger(amount) || amount < T.ADS_MIN) return no(`Ads start at ${money(T.ADS_MIN)}.`)
  const left = adsLeftToday(s)
  if (amount > left) return no(left ? `You can buy ${money(left)} more today.` : 'That is all the ads you can buy today. More after 6 AM.')
  if (!spend(s, amount)) return tooDear(s, amount)
  store.ads = [...store.ads, { at: s.now, spent: amount }]
  today(s, store).ads += amount
  book(s, amount, 'ads')
  return OK
}

// ---- What happens by itself
function visitors(ctx: Ctx, store: Store): void {
  const { s, rng, emit, id } = ctx
  const dollars = store.ads.reduce((sum, a) => (s.now > a.at && s.now <= a.at + T.ADS_RUN ? sum + a.spent / 100 : sum), 0)
  if (!dollars || !store.productId || !store.price) return
  const expected = (dollars * T.VISITORS_PER_DOLLAR * popularity(s, store.productId, s.now) * 10) / T.ADS_RUN
  const came = Math.floor(expected) + (rng.chance(expected % 1) ? 1 : 0)
  if (!came) return
  today(s, store).visitors += came
  const chance = conversion(s)
  for (let n = 0; n < came; n++) {
    if (!rng.chance(chance)) continue
    const saleId = id('a')
    s.sales.push({
      id: saleId, productId: store.productId, customer: rng.pick(CUSTOMERS), price: store.price, cost: unitCost(store.productId),
      at: s.now, state: 'pending', trouble: troubleFor(ctx, store.productId, store.price, store.claims),
    })
    today(s, store).orders++
    emit({ type: 'storeSale', saleId })
  }
}

function payOut(ctx: Ctx): void {
  const { s, rng, emit } = ctx
  const due = s.sales.filter(x => x.state === 'pending')
  if (due.length) {
    const { amount } = due.reduce((sum, x) => ({ amount: sum.amount + x.price - x.cost }), { amount: 0 })
    for (const x of due) {
      x.state = 'paid'
      if (!x.trouble && rng.chance(T.HAPPY_REVIEW)) leaveReview(ctx, rng.chance(0.5) ? 5 : 4, STORE_REVIEWS.happy)
    }
    if (amount > 0) takeIn(ctx, amount)
    else if (amount < 0) charge(ctx, -amount, `${s.store?.name ?? 'The store'}, sold for less than it cost`, true)
    book(s, due.reduce((sum, x) => sum + x.price, 0), 'sales')
    book(s, due.reduce((sum, x) => sum + x.cost, 0), 'factory')
    emit({ type: 'storePaid', amount })
  }
  const old = s.now - 5 * DAY
  s.sales = s.sales.filter(x => x.at >= old || x.state === 'pending' || x.trouble?.state === 'coming' || x.trouble?.state === 'open')
}

export function storeMinute(ctx: Ctx): void {
  const { s } = ctx
  if (s.now % DAY === T.MORNING_CHORES) payOut(ctx)
  const { store } = s
  if (!store?.open) return
  while (s.now >= store.paidUntil) {
    store.paidUntil += WEEK
    charge(ctx, T.STORE_FEE_WEEK, `${store.name}, weekly fee`, true)
    book(s, T.STORE_FEE_WEEK, 'fees')
  }
  if (s.now % 10 === 0) visitors(ctx, store)
  if (store.ads.length) store.ads = store.ads.filter(a => a.at + T.ADS_RUN > s.now || waking(a.at) === waking(s.now))
}
