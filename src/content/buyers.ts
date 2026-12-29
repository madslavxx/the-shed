import type { BuyerKind } from '../rules/types'

export interface Known { name: string; kind: BuyerKind; look: number }
const p = (kind: BuyerKind, ...names: string[]): Known[] => names.map(name => ({ name, kind, look: [...name].reduce((h, c) => (h * 131 + c.charCodeAt(0)) % 1_000_003, 17) }))

/** Everyone in Middling who buys things. The same people, with the same habits, every time. */
export const PEOPLE: Known[] = [
  ...p('ordinary', 'Gary', 'Brenda', 'Marge', 'Priya', 'Walt', 'Devon', 'Mei', 'Hank', 'Yusuf'),
  ...p('lowballer', 'Kyle', 'Big Tony', 'Small Tony', 'Uncle Rick', 'Randy', 'Trish'),
  ...p('noShow', 'Carl', 'Doug', 'Janelle', 'Morty'),
  ...p('trader', 'Lou', 'Oksana', 'Phil'),
  ...p('oversharer', 'Deb', 'Tammy', 'Cheryl', 'Bev'),
]
