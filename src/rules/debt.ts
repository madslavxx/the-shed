import { T } from '../content/tuning'
import { DAY, RENT_FIRST, rentsDueBy } from './clock'
import { money } from './money'
import { type Action, type Cents, type Ctx, type GameState, no, OK, type Result } from './types'

/** Every change to cash goes through this file, so a debt can never be dodged. */

const note = (s: GameState, text: string, amount: Cents) => { s.fridge = [...s.fridge, { text, amount, at: s.now }].slice(-20) }

function reduce({ s, emit }: Pick<Ctx, 's' | 'emit'>, amount: Cents, why: string): void {
  s.owed -= amount
  if (s.owed > 0) { note(s, why, -amount); return }
  s.owedSince = null
  s.fridge = []
  emit({ type: 'debtCleared' })
}

/** Takes money you have to pay. What you cannot cover, your parents do, and it goes on the fridge. */
export function charge({ s, emit }: Pick<Ctx, 's' | 'emit'>, amount: Cents, why: string, store = false): void {
  const paid = Math.min(s.cash, amount)
  const short = amount - paid
  s.cash -= paid
  if (short > 0) {
    s.owedSince ??= s.now
    s.owed += short
    note(s, why, short)
  }
  emit({ type: 'charged', amount, short, why, store })
}

/** Money coming in. Half goes to your parents while you owe them. */
export function takeIn(ctx: Pick<Ctx, 's' | 'emit'>, amount: Cents): void {
  const { s } = ctx
  const share = Math.min(s.owed, Math.floor(amount / 2))
  s.cash += amount - share
  if (share > 0) reduce(ctx, share, 'Half of what you made')
}

/** Buys something, with money you have. False, and nothing changes, if you have not. */
export function spend(s: GameState, amount: Cents): boolean {
  if (amount > s.cash) return false
  s.cash -= amount
  return true
}
export const tooDear = (s: Readonly<GameState>, price: Cents) => no(`That is ${money(price)}. You have ${money(s.cash)}.`)

export function payDebt(ctx: Ctx, a: Extract<Action, { type: 'payDebt' }>): Result {
  const { s } = ctx
  if (!s.owed) return no('You do not owe them anything.')
  if (!Number.isInteger(a.amount) || a.amount <= 0) return no('That is not an amount.')
  const amount = Math.min(a.amount, s.owed)
  if (!spend(s, amount)) return no('You do not have that much.')
  reduce(ctx, amount, 'Paid in person')
  return OK
}

export const nextRent = (s: Readonly<GameState>): { at: number; amount: Cents } =>
  ({ at: RENT_FIRST + s.rentsTaken * 7 * DAY, amount: (s.rentsTaken + 1) * T.RENT_STEP })

export function rentMinute(ctx: Ctx): void {
  const { s } = ctx
  while (s.rentsTaken < rentsDueBy(s.now)) {
    const { amount } = nextRent(s)
    if (s.cash < amount) s.flags[`short:${s.rentsTaken}`] = true
    s.rentsTaken++
    charge(ctx, amount, `Shed rent, week ${s.rentsTaken}`)
  }
}

/** Dinner time in the house, starting the day after you first owed them. */
export function powerOff(s: Readonly<GameState>): boolean {
  if (s.owedSince === null || Math.floor(s.now / DAY) <= Math.floor(s.owedSince / DAY)) return false
  const m = s.now % DAY
  return m >= T.UNPLUG_FROM && m < T.UNPLUG_UNTIL
}

export const canRentApartment = (s: Readonly<GameState>) => s.cash >= T.APARTMENT && s.owed === 0
