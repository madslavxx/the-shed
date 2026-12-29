import { DAY, RENT_FIRST } from '../rules/clock'
import { money } from '../rules/money'
import type { GameState } from '../rules/types'
import { T } from './tuning'

/** Taped to the monitor. */
export const DAD_NOTE = 'Free chair at the curb. Rent is due Friday.\n\nLove, Dad'

/** A text from the house, forty feet away. `at` is minutes since day 1, 00:00. */
export interface Note { at: number; flag: string; from: 'Mom' | 'Dad'; text: string }

const FIRST: Note[] = [
  { at: 14 * 60, flag: 'note:0', from: 'Mom', text: 'I can see you from the kitchen. Are you eating? Blink the light if you are eating.' },
  { at: 18 * 60, flag: 'note:town', from: 'Dad', text: 'There is a whole town past the end of the street. People there have money. Some of them.' },
]
const WARN = [
  'Rent is tomorrow. It is {rent}. This is a business relationship.',
  'Rent is tomorrow. It is {rent} this week. Inflation.',
  'Rent is tomorrow, {rent}. The shed has appreciated. I have not.',
]
const PAID = ['Rent received. Pleasure doing business. Your mother made soup.', 'Rent received. I am putting it in the jar.']
const SHORT = 'You were short on the rent. It is on the fridge now. Your mother laminated the list.'
/** One a day while you owe them. */
const NAG: [Note['from'], string][] = [
  ['Mom', 'No rush on the money. I just walk past the list. Eleven times today.'],
  ['Dad', 'I unplugged your cord for dinner. The outlet and I are taking some time. Until 8.'],
  ['Mom', 'Your aunt asked how business is. I said ask the fridge.'],
  ['Dad', 'I have spoken to the landlord on main street. He knows about the fridge.'],
  ['Mom', 'I am not upset. I am laminating.'],
  ['Dad', 'You still owe us. I have started charging the bin rent too. It pays on time.'],
]
/** One from each of them about the boxes, and one about the store. */
const NEWS: Record<'box' | 'store', [Note['from'], number, string][]> = {
  box: [
    ['Mom', 60, 'A man left a box by your shed. He took a photo of it and then a photo of me. Is this your job now?'],
    ['Dad', 26 * 60, 'Another day, another box. I have measured one. It would make a good shed for the shed.'],
  ],
  store: [
    ['Mom', 90, 'I looked at your store. It is very calm. I could not tell what it was for. I am proud of you.'],
    ['Dad', 27 * 60, 'Explain the store to me again. They pay you, you do not have it, and it still arrives? In my day that was called weather.'],
  ],
}
const once = <X>(list: X[], i: number): X => list[i % list.length]!

/** Every text there could be by now. */
export function notesFor(s: Readonly<GameState>): Note[] {
  const notes = [...FIRST]
  for (let week = 0; RENT_FIRST + week * 7 * DAY - 30 * 60 <= s.now; week++) {
    const due = RENT_FIRST + week * 7 * DAY
    if (week > s.rentsTaken) break
    // Games from before there was rent never had these weeks.
    if (s.flags[`noRent:${week}`]) continue
    notes.push({ at: due - 30 * 60, flag: `rent:${week}`, from: 'Dad', text: once(WARN, week).replace('{rent}', money((week + 1) * T.RENT_STEP)) })
    if (week < s.rentsTaken) notes.push({ at: due + 20, flag: `paid:${week}`, from: 'Dad', text: s.flags[`short:${week}`] ? SHORT : once(PAID, week) })
  }
  for (const f of Object.keys(s.flags)) {
    const news = /^first(box|store):(\d+)$/.exec(f)
    if (news) NEWS[news[1] as 'box' | 'store'].forEach(([from, after, text], i) => notes.push({ at: Number(news[2]) + after, flag: `${news[1]}Said:${i}`, from, text }))
    if (!f.startsWith('bikeBack:')) continue
    const at = Number(f.slice(9)) + 120
    notes.push({ at, flag: `bikeSaid:${at}`, from: 'Dad', text: 'I put your bike back. We do not need to talk about where it was.' })
  }
  if (s.owedSince !== null) {
    const day = Math.floor(s.owedSince / DAY)
    NAG.forEach(([from, text], i) => notes.push({ at: (day + 1 + i) * DAY + (from === 'Dad' ? 17 : 11) * 60, flag: `nag:${s.owedSince}:${i}`, from, text }))
  }
  return notes
}
