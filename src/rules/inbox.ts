import { type Action, type Ctx, no, OK, type Purchase, type Result, type Thread } from './types'

type Chat = Pick<Thread | Purchase, 'state' | 'unread' | 'cleared'>

/** Nothing more will come of it. */
export const finished = (c: Chat) => c.state !== 'open' && c.state !== 'scheduling' && c.state !== 'booked' && c.state !== 'agreed'
/** Cleared ones come back if there is something new to read. */
export const inInbox = (c: Chat) => !c.cleared || c.unread || !finished(c)

/** Takes finished conversations out of the inbox: one, or all of them. They are only hidden, because the ads still go by them. */
export function clearChats({ s }: Ctx, a: Extract<Action, { type: 'clearChats' }>): Result {
  const old = [...s.threads, ...s.purchases].filter(c => finished(c) && inInbox(c) && (a.id === undefined || c.id === a.id))
  if (!old.length) return no(a.id === undefined ? 'There is nothing to clear.' : 'That one is not over yet.')
  for (const c of old) { c.cleared = true; c.unread = false }
  return OK
}
