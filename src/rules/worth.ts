import { GURU_ADS, ORDINARY_ADS } from '../content/guru'
import { T } from '../content/tuning'
import { clockOf } from './clock'
import { storeUnlocked } from './store'
import type { Cents, GameState } from './types'

/** `coming` is money on its way for parcels. Stock counts at what you paid. Its real value is never shown anywhere. */
export function netWorth(s: Readonly<GameState>): { cash: Cents; stock: Cents; coming: Cents; owed: Cents; total: Cents } {
  const stock = s.items.reduce((sum, i) => (i.where.at === 'curb' ? sum : sum + i.paid), 0) + s.deliveries.reduce((sum, d) => sum + d.paid, 0)
  const coming = s.orders.reduce((sum, o) => (o.state === 'sent' ? sum + o.price : sum), 0)
  return { cash: s.cash, stock, coming, owed: s.owed, total: s.cash + stock + coming - s.owed }
}

/** How close cash alone is to the apartment, 0 to 1. */
export const goalProgress = (s: Readonly<GameState>) => Math.max(0, Math.min(1, s.cash / T.APARTMENT))

export function recordWorth(s: GameState): void {
  s.worth.push({ day: clockOf(s.now).day, total: netWorth(s).total })
}

/** The advert due now, if any. Set its flag once it has been shown. */
export function nextPopup(s: Readonly<GameState>): { index: number; flag: string } | null {
  if (!s.stats.sold) return null
  const flag = `guru:${clockOf(s.now).day}`
  if (s.flags[flag]) return null
  const shown = Object.keys(s.flags).filter(k => k.startsWith('guru:')).length
  // Once you can have a store, every other one is about stores.
  const stores = GURU_ADS.length - ORDINARY_ADS
  return { index: storeUnlocked(s) && shown % 2 === 0 ? ORDINARY_ADS + ((shown / 2) % stores) : shown % ORDINARY_ADS, flag }
}
