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
