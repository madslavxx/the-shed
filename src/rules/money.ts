import type { Cents } from './types'

/** "$1,200" or "$39.99". Whole dollars drop the cents. */
export function money(c: Cents): string {
  const abs = Math.abs(c)
  const cents = abs % 100
  return `${c < 0 ? '-' : ''}$${Math.floor(abs / 100).toLocaleString('en-US')}${cents ? `.${String(cents).padStart(2, '0')}` : ''}`
}

export const wholeDollars = (c: Cents): Cents => Math.max(100, Math.round(c / 100) * 100)
