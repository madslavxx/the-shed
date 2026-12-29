import { type Known, PEOPLE } from '../content/buyers'
import { itemType } from '../content/itemTypes'
import { TOWN } from '../content/townLines'
import { fill } from './listings'
import type { Ctx, Deed, GameState } from './types'

/** Who writes to you next. The first is easy to deal with, and nobody awkward comes before your first sale. */
export function pickPerson({ s, rng }: Pick<Ctx, 's' | 'rng'>, first: boolean): Known {
  const busy = new Set(s.threads.filter(t => t.state !== 'dead').map(t => t.buyer.name))
  const fits = PEOPLE.filter(p => (first ? p.kind === 'ordinary' : s.flags.firstSale || p.kind === 'ordinary' || p.kind === 'lowballer'))
  const free = fits.filter(p => !busy.has(p.name))
  return rng.pick(free.length ? free : fits)
}

const KEPT = 30
export function remember({ s }: Pick<Ctx, 's'>, deed: Omit<Deed, 'at'>): void {
  s.deeds = [...s.deeds, { ...deed, at: s.now }].slice(-KEPT)
}

const hash = (text: string) => [...text].reduce((h, c) => (h * 33 + c.charCodeAt(0)) >>> 0, 5381)
const tell = (lines: readonly string[], d: Deed, by: string) =>
  fill(lines[hash(`${by}/${d.name}/${d.at}`) % lines.length]!, { name: d.name, item: itemType(d.typeId).name.toLowerCase() })

/** How someone brings up what you last did to them. Null if you have never dealt with them. */
export function greeting(s: Readonly<GameState>, name: string): string | null {
  const d = s.deeds.filter(x => x.name === name).at(-1)
  return d ? tell(TOWN.greetings[d.kind], d, name) : null
}

export type Gossip = 'thrift' | 'pawn' | 'post' | 'mom' | 'passer'
/** Something you really did, as told by somebody else. Changes from hour to hour. */
export function gossip(s: Readonly<GameState>, who: Gossip): string | null {
  const recent = s.deeds.slice(-6)
  if (!recent.length) return null
  const d = recent[hash(`${who}/${Math.floor(s.now / 60)}`) % recent.length]!
  return tell(TOWN.gossip[d.kind], d, who)
}
