import { T } from '../content/tuning'

export const DAY = 1440
const NAMES = ['Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Monday', 'Tuesday'] as const

export interface Clock { day: number; weekday: string; minuteOfDay: number; label: string }

export function clockOf(now: number): Clock {
  const day = Math.floor(now / DAY) + 1
  const minuteOfDay = Math.floor(now) % DAY
  const h = Math.floor(minuteOfDay / 60)
  const label = `${h % 12 || 12}:${String(minuteOfDay % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
  return { day, weekday: NAMES[(day - 1) % 7]!, minuteOfDay, label }
}

/** "3:30 PM", "tomorrow at 9:00 AM" or "Friday at 9:00 AM", seen from `now`. */
export function whenLabel(now: number, at: number): string {
  const days = Math.floor(at / DAY) - Math.floor(now / DAY)
  const { label, weekday } = clockOf(at)
  return days <= 0 ? label : days === 1 ? `tomorrow at ${label}` : `${weekday} at ${label}`
}

/** Which waking day this is. After midnight it is still last night until 6 AM. */
export const waking = (now: number) => Math.floor((now - T.MORNING_CHORES) / DAY)

/** Rent falls due on Fridays at 6 PM. Day 3 is the first Friday. */
export const RENT_FIRST = 2 * DAY + 18 * 60
export const rentsDueBy = (now: number) => Math.max(0, Math.floor((now - RENT_FIRST) / (7 * DAY)) + 1)
