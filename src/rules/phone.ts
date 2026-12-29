import { nameOf } from '../content/itemTypes'
import { drivewayName, PLACES } from '../content/places'
import { DAY, whenLabel } from './clock'
import { nextRent } from './debt'
import { dealOf } from './meetups'
import { openComplaints } from './complaints'
import { money } from './money'
import { pendingPay } from './store'
import type { GameState } from './types'

export interface PhoneScreen {
  today: { id: string; who: string; what: string; place: string; at: number; waiting: boolean; canReply: boolean; canBeLate: boolean }[]
  waitingOn: string[]
  texts: { from: string; text: string; at: number }[]
  rent: string
}

/** Everything worth knowing while you are out. */
export function phoneScreen(s: Readonly<GameState>): PhoneScreen {
  const today = s.meetups
    .filter(m => m.state === 'waiting' || (m.state === 'booked' && Math.floor(m.at / DAY) <= Math.floor(s.now / DAY)))
    .sort((a, b) => a.at - b.at)
    .flatMap(m => {
      const d = dealOf(s, m.id)
      return d ? [{ id: m.id, who: d.t.buyer.name, what: d.name, place: PLACES[m.place].name, at: m.at, waiting: m.state === 'waiting', canReply: true, canBeLate: m.extra === 0 }] : []
    })
  const waitingOn: string[] = []
  for (const p of s.purchases) if (p.state === 'open' && p.pending) waitingOn.push(`${p.seller} is thinking about your ${money(p.pending.offer)} for the ${nameOf(p.typeId)}.`)
  for (const p of s.purchases) if (p.state === 'open' && !p.pending) waitingOn.push(`${p.seller} answered you about the ${nameOf(p.typeId)}. It is on the computer.`)
  for (const p of s.purchases) if (p.state === 'agreed') waitingOn.push(`Pick up the ${nameOf(p.typeId)} for ${money(p.offer)} by ${whenLabel(s.now, p.until ?? s.now)}. It is in ${drivewayName(p.driveway)} on the way to town.`)
  for (const o of s.orders) if (o.state === 'ordered') waitingOn.push(`Post the ${nameOf(o.typeId)} to ${o.buyer} by ${whenLabel(s.now, o.shipBy)}.`)
  for (const o of s.orders) if (o.state === 'sent') waitingOn.push(`${money(o.price)} for the ${nameOf(o.typeId)} arrives ${whenLabel(s.now, o.payAt ?? s.now)}.`)
  for (const d of s.deliveries) if (d.state === 'outside') waitingOn.push(`A box is outside your shed: ${d.count} × ${nameOf(d.productId)}.`)
  for (const d of s.deliveries) if (d.state === 'coming') waitingOn.push(`A box arrives ${whenLabel(s.now, d.arrivesAt)}: ${d.count} × ${nameOf(d.productId)}.`)
  for (const x of openComplaints(s)) waitingOn.push(`${x.customer} wants an answer from your store by ${whenLabel(s.now, x.trouble.until)}. It is on the computer.`)
  const pay = pendingPay(s)
  if (pay.amount) waitingOn.push(`Your store ${pay.amount > 0 ? `pays you ${money(pay.amount)}` : `takes ${money(-pay.amount)} from you`} ${whenLabel(s.now, pay.at)}.`)
  const rent = nextRent(s)
  return { today, waitingOn, texts: s.texts, rent: `${s.owed ? `You owe your parents ${money(s.owed)}. ` : ''}Rent is ${money(rent.amount)}, ${whenLabel(s.now, rent.at)}.` }
}
