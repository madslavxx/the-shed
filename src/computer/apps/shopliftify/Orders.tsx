import { useState } from 'preact/hooks'
import { product } from '../../../content/products'
import { T } from '../../../content/tuning'
import { whenLabel } from '../../../rules/clock'
import { openComplaints } from '../../../rules/complaints'
import { money } from '../../../rules/money'
import { pendingPay, storeStars } from '../../../rules/store'
import type { Sale, Trouble } from '../../../rules/types'
import type { PageProps } from './parts'

const leftFor = (minutes: number) => (minutes < 60 ? `${Math.max(1, Math.ceil(minutes))} minutes` : `${Math.floor(minutes / 60)} ${minutes < 120 ? 'hour' : 'hours'}`)
const cost = (n: number) => (n ? `It cost you ${money(n)}.` : 'It cost you nothing.')
const HOW: Record<Trouble['state'], (t: Trouble) => string> = {
  coming: () => '', open: () => 'They wrote to you.', refunded: t => `Money back, ${money(t.cost)}.`, discounted: t => `Took ${money(t.cost)} off.`, soothed: () => 'Accepted your apology.', ignored: t => `The bank refunded them, ${money(t.cost)}.`,
}
const stateOf = (x: Sale, pay: string) => (x.state === 'pending' ? `Paid ${pay}.` : x.trouble && HOW[x.trouble.state](x.trouble)) || 'Paid.'

export function Orders({ ctx, store, act }: PageProps) {
  const [said, setSaid] = useState('')
  const s = ctx.game.state
  const letters = openComplaints(s)
  const stars = storeStars(s)
  const pay = whenLabel(s.now, pendingPay(s).at)
  const answer = (x: Sale, move: 'refund' | 'discount' | 'apologise') => {
    const r = act({ type: 'answerComplaint', saleId: x.id, move })
    const t = x.trouble!
    if (!r.ok) { setSaid(r.reason); return }
    const worked = { refund: `${x.customer} got the money back.`, discount: t.state === 'discounted' ? `${x.customer} took the ten percent.` : `${x.customer} took the ten percent, then the rest.`, apologise: t.state === 'soothed' ? `${x.customer} was moved by your apology.` : `${x.customer} noticed that a script wrote it, and called the bank.` }[move]
    setSaid(`${worked} ${cost(t.cost)}`)
  }
  return (
    <div class="orderlist">
      <h2>Orders</h2>
      {said && <p class="said" role="status">{said}</p>}
      {letters.map(x => (
        <article class="letter" key={x.id}>
          <p class="says">“{x.trouble.text}”</p>
          <p><b>{x.customer}</b>, about the {product(x.productId).listedAs}. If you say nothing, the bank gives back {money(x.price + T.DISPUTE_FEE)} in {leftFor(x.trouble.until - s.now)}.</p>
          <div class="moves">
            <button onClick={() => answer(x, 'refund')}>Give back {money(x.price)}</button>
            <button onClick={() => answer(x, 'discount')}>Offer 10% off, {money(Math.round(x.price / 10))}</button>
            <button onClick={() => answer(x, 'apologise')}>Send the scripted apology</button>
          </div>
        </article>
      ))}
      {s.sales.length ? <ul class="sales">{[...s.sales].reverse().slice(0, 40).map(x => <li key={x.id}><span><b>{x.customer}</b> {product(x.productId).listedAs}</span><small>{stateOf(x, pay)}</small><strong>{money(x.price)}</strong></li>)}</ul>
        : <p>No orders in the last five days.</p>}
      <h3>What strangers say{stars !== null && <span> {stars.toFixed(1)} out of 5</span>}</h3>
      {store.reviews.length ? <ul class="reviews">{[...store.reviews].reverse().slice(0, 12).map((r, i) => <li key={i}><span aria-label={`${r.stars} out of 5`}>{'●'.repeat(r.stars)}{'○'.repeat(5 - r.stars)}</span> {r.text}</li>)}</ul> : <p>Nothing yet. Enjoy it.</p>}
    </div>
  )
}
