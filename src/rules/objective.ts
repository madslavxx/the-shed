import { type Note, notesFor } from '../content/notes'
import { nameOf } from '../content/itemTypes'
import { CURBS, DOORSTEP, DRIVEWAYS, FRONT_DOOR, HOME_CURBS, type P2, PLACES } from '../content/places'
import { T } from '../content/tuning'
import { DAY, whenLabel } from './clock'
import { canRentApartment } from './debt'
import { dealOf } from './meetups'
import { openComplaints } from './complaints'
import { isBulk } from './market'
import { money } from './money'
import { storeUnlocked } from './store'
import { isOpen, momIsUp } from './shops'
import type { GameState } from './types'

/** The one thing to do next, and where. */
export interface Goal { text: string; at: P2 | null }

/** The meetup that matters most now: whoever is waiting, then the next one. */
function nextMeetup(s: Readonly<GameState>): Goal | null {
  const here = s.meetups.find(m => m.state === 'talking' || m.state === 'waiting')
  const soon = s.meetups.filter(m => m.state === 'booked' && (!s.flags.firstSale || m.at - s.now <= T.WARN_BEFORE)).sort((a, b) => a.at - b.at)[0]
  const d = dealOf(s, (here ?? soon)?.id ?? '')
  if (!d) return null
  const { name } = d.t.buyer
  const at = PLACES[d.m.place]
  const text = d.m.state !== 'booked' ? `${name} is waiting at ${at.name}`
    : s.now >= d.m.at ? `${name} is late. Wait at ${at.name}` : `Meet ${name} at ${at.name}, ${whenLabel(s.now, d.m.at)}`
  return { text, at }
}

/** Once you have sold something: whatever cannot wait, then whatever is new, then the dream. */
function nextErrand(s: Readonly<GameState>): Goal {
  const minute = s.now % DAY
  // Nothing in town is worth walking to once it has shut.
  const shops = minute >= T.OPEN_FROM - 120 && minute < T.OPEN_UNTIL
  const today = s.now - minute + DAY + T.OPEN_FROM
  const parcel = s.orders.filter(o => o.state === 'ordered' && o.shipBy <= today).sort((a, b) => a.shipBy - b.shipBy)[0]
  if (parcel && shops) return { text: `Post the ${nameOf(parcel.typeId)} to ${parcel.buyer} by ${whenLabel(s.now, parcel.shipBy)}`, at: PLACES.post }
  const bought = s.purchases.filter(p => p.state === 'agreed' && p.until !== null && p.until <= today).sort((a, b) => a.until! - b.until!)[0]
  if (bought) return { text: `Pick up the ${nameOf(bought.typeId)} from ${bought.seller} by ${whenLabel(s.now, bought.until!)}`, at: DRIVEWAYS[bought.driveway]! }
  const upset = openComplaints(s)[0]
  if (upset && upset.trouble.until <= today) return { text: `Answer ${upset.customer} by ${whenLabel(s.now, upset.trouble.until)}`, at: null }
  if (!s.flags.openedBox && s.deliveries.some(d => d.state === 'outside')) return { text: 'Open the box outside the shed', at: { x: DOORSTEP[0]!.x, z: DOORSTEP[0]!.z } }
  // One is a sample. Several are for selling, and nothing else says where.
  if (!s.flags.listedBox && s.items.some((a, i) => a.where.at !== 'curb' && isBulk(a.typeId) && s.items.some((b, j) => j > i && b.typeId === a.typeId))) return { text: 'Sell what came in the box on jijiji', at: null }
  if (!s.flags.sawThrift && shops) return { text: 'See what the thrift store has', at: PLACES.thrift }
  if (s.owed && s.cash && momIsUp(s.now)) return { text: `Pay your parents ${money(s.owed)}`, at: FRONT_DOOR }
  if (!s.flags.sawStore && storeUnlocked(s)) return { text: 'Look at Shoplift-ify on the computer', at: null }
  if (canRentApartment(s)) {
    const have = `You have ${money(T.APARTMENT)}.`
    return isOpen(s.now) ? { text: `${have} Tell the landlord`, at: PLACES.apartment } : { text: `${have} The landlord is in from 9`, at: null }
  }
  return { text: `Save ${money(T.APARTMENT)} for an apartment`, at: null }
}

export function goal(s: Readonly<GameState>): Goal {
  const meet = nextMeetup(s)
  if (meet) return meet
  if (s.flags.firstSale) return nextErrand(s)
  const curb = (typeId?: string): P2 | null => {
    const i = s.items.find(x => x.where.at === 'curb' && x.where.spot < HOME_CURBS && (!typeId || x.typeId === typeId))
    return i?.where.at === 'curb' ? CURBS[i.where.spot]! : null
  }
  if (s.threads.some(t => t.state === 'open' || t.state === 'scheduling')) return { text: 'Agree a price', at: null }
  if (s.listings.some(l => l.status === 'live' || l.status === 'agreed')) {
    return s.items.some(i => i.where.at === 'curb') ? { text: 'Your ad is up. Check the curb while you wait', at: curb() } : { text: 'Your ad is up. Wait for a reply', at: null }
  }
  if (s.items.every(i => i.where.at === 'curb')) {
    return s.items.some(i => i.typeId === 'chair3') ? { text: 'Get the free chair from the curb', at: curb('chair3') } : { text: 'Find something to sell at the curb', at: curb() }
  }
  return { text: s.flags.firstPhoto ? 'List it on jijiji' : 'Take a photo of it (F)', at: null }
}
export const objective = (s: Readonly<GameState>): string => goal(s).text

/** The newest text you have not had. Older ones you slept through never arrive. Set its flag once shown. */
export function dueNote(s: Readonly<GameState>): Note | null {
  const newest = notesFor(s).filter(n => n.at <= s.now).reduce<Note | null>((a, b) => (a && a.at > b.at ? a : b), null)
  return newest && !s.flags[newest.flag] ? newest : null
}
