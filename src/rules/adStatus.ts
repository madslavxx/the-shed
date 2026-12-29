import { T } from '../content/tuning'
import { DAY } from './clock'
import { localValue, perceivedValue } from './listings'
import { localDemand } from './market'
import type { GameState, Listing } from './types'

/** How many people have looked at an ad. Quick at first, then slower. Only for show: it changes nothing. */
export function adViews(s: Readonly<GameState>, l: Listing): number {
  const luck = [...l.id].reduce((h, c) => (h * 33 + c.charCodeAt(0)) % 101, 7) / 100
  return Math.floor(2.2 * Math.sqrt(Math.max(0, s.now - l.postedAt)) * (0.5 + l.photoScore) * (0.8 + luck * 0.4))
}

/**
 * Why nobody is writing about a live ad: what is wrong with it, or that nothing is. Empty while a buyer is talking,
 * and after the first days, when players are left to work it out.
 */
export function adNotes(s: Readonly<GameState>, l: Listing): string[] {
  const item = s.items.find(i => i.id === l.itemId)
  // Told once, for as long as the other advice: it only starts to happen much later.
  const learnt = Object.keys(s.flags).find(f => f.startsWith('flooded:'))
  if (item && l.status === 'live' && learnt && Math.floor(s.now / DAY) < Number(learnt.slice(8)) + T.AD_ADVICE_DAYS && localDemand(s, item.typeId) < T.FLOOD_NOTICED) {
    return ['Everyone in Middling who wanted one has one. Give it a few days, sell something else, or post it to people who have not heard.']
  }
  if (s.now >= T.AD_ADVICE_DAYS * DAY) return []
  const replies = s.threads.filter(t => t.listingId === l.id)
  if (l.status !== 'live' || !item || replies.some(t => t.state !== 'dead')) return []
  // The very first reply comes at any hour.
  if (s.now % DAY < T.REPLIES_FROM && s.flags.firstReply) return ['It is the middle of the night. Nobody writes before 7 AM.']
  const wrong: string[] = []
  if (l.price > localValue(s, item, l.tone) * T.PRICE_PUTS_OFF) wrong.push('People open it, see the price and leave.')
  if (l.ships && l.price > perceivedValue(item, l.tone)) wrong.push('Too dear for anyone to order by post without seeing it.')
  if (!l.photo) wrong.push('No photo. People assume the worst.')
  else if (l.photoScore < T.PHOTO_USELESS) wrong.push('Nobody can tell what is in the photo.')
  if (l.tone === 'lying' && item.caught) wrong.push('Someone already caught this lie. Word gets around.')
  return wrong.length ? wrong : [`Nobody ${replies.length ? 'new ' : ''}has written yet. That is normal. Give it a minute or two.`]
}
