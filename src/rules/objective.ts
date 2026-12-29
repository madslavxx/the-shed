import { type Note, notesFor } from '../content/notes'
import { PLACES } from '../content/places'
import { T } from '../content/tuning'
import { whenLabel } from './clock'
import { dealOf } from './meetups'
import type { GameState } from './types'

/** The meetup that matters most now: whoever is waiting, then the next one. */
function nextMeetup(s: Readonly<GameState>): string | null {
  const here = s.meetups.find(m => m.state === 'talking' || m.state === 'waiting')
  const soon = s.meetups.filter(m => m.state === 'booked' && (!s.flags.firstSale || m.at - s.now <= T.WARN_BEFORE)).sort((a, b) => a.at - b.at)[0]
  const d = dealOf(s, (here ?? soon)?.id ?? '')
  if (!d) return null
  const { name } = d.t.buyer
  const place = PLACES[d.m.place].name
  if (d.m.state !== 'booked') return `${name} is waiting at ${place}`
  return s.now >= d.m.at ? `${name} is late. Wait at ${place}` : `Meet ${name} at ${place}, ${whenLabel(s.now, d.m.at)}`
}

/** The one thing to do next. */
export function objective(s: Readonly<GameState>): string {
  const meet = nextMeetup(s)
  if (meet) return meet
  if (s.flags.firstSale) return 'Save $3,000 for an apartment'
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
