import { type Note, notesFor } from '../content/notes'
import type { GameState } from './types'

/** The one thing to do next. */
export function objective(s: Readonly<GameState>): string {
  if (s.flags.firstSale) return 'Save $3,000 for an apartment'
  if (s.meetups.some(m => m.state === 'booked' || m.state === 'waiting' || m.state === 'talking')) return 'Meet your buyer'
  if (s.threads.some(t => t.state === 'open' || t.state === 'scheduling')) return 'Agree a price'
  if (s.listings.some(l => l.status === 'live' || l.status === 'agreed')) {
    return s.items.some(i => i.where.at === 'curb') ? 'Your ad is up. Check the curb while you wait' : 'Your ad is up. Wait for a reply'
  }
  if (s.items.every(i => i.where.at === 'curb')) {
    return s.items.some(i => i.typeId === 'chair3') ? 'Get the free chair from the curb' : 'Find something to sell at the curb'
  }
  return s.flags.firstPhoto ? 'List it on jijiji' : 'Take a photo of it (F)'
}

/** The newest text you have not had. Older ones you slept through never arrive. Set its flag once shown. */
export function dueNote(s: Readonly<GameState>): Note | null {
  const newest = notesFor(s).filter(n => n.at <= s.now).reduce<Note | null>((a, b) => (a && a.at > b.at ? a : b), null)
  return newest && !s.flags[newest.flag] ? newest : null
}
