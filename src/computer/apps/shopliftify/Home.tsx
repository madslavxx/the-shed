import { useState } from 'preact/hooks'
import { T } from '../../../content/tuning'
import { clockOf, DAY, whenLabel } from '../../../rules/clock'
import { openComplaints } from '../../../rules/complaints'
import { money } from '../../../rules/money'
import { pendingPay, storeStatus } from '../../../rules/store'
import type { GameState, Store } from '../../../rules/types'
import type { PageProps, View } from './parts'

/** Orders for each of the last two weeks, with the quiet days filled in. */
function Graph({ s, store }: { s: Readonly<GameState>; store: Store }) {
  const today = clockOf(s.now).day
  const first = Math.max(today - 13, Math.min(today, store.days[0]?.day ?? today))
  const points = Array.from({ length: today - first + 1 }, (_, i) => store.days.find(d => d.day === first + i)?.orders ?? 0)
  const high = Math.max(1, ...points)
  const at = points.map((n, i) => ({ x: points.length === 1 ? 50 : 3 + (i / (points.length - 1)) * 94, y: 90 - (n / high) * 78 }))
  return (
    <figure>
      <figcaption>Orders each day. {points.at(-1)} today, {high === 1 && !points.includes(1) ? 'none before' : `${high} on the best day`}.</figcaption>
      <div class="graph" role="img" aria-label={`Orders each day: ${points.join(', ')}`}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points={at.map(p => `${p.x},${p.y}`).join(' ')} fill="none" stroke="currentColor" stroke-width="2.5" vector-effect="non-scaling-stroke" /></svg>
        {at.map((p, i) => <i key={i} class="dot" style={{ left: `${p.x}%`, top: `${p.y}%` }} />)}
      </div>
    </figure>
  )
}

export function Home({ ctx, store, go, act }: PageProps) {
  const [sure, setSure] = useState(false)
  const [problem, setProblem] = useState('')
  const s = ctx.game.state
  const pay = pendingPay(s)
  const upset = openComplaints(s).length
  const steps: [boolean, View, string][] = [
    [!!store.productId, 'product', 'Pick something to sell'], [store.price > 0, 'product', 'Set a price'], [!!s.flags.storePage, 'page', 'Make the page yours'], [store.ads.length > 0 || store.days.some(d => d.ads > 0), 'ads', 'Buy your first ads'],
  ]
  return (
    <div class="home">
      <h2>{store.name}</h2>
      <p class="status">{storeStatus(s)}</p>
      {upset > 0 && <p><button class="main" onClick={() => go('orders')}>{upset === 1 ? '1 person is unhappy' : `${upset} people are unhappy`}</button></p>}
      {steps.some(([done]) => !done) && <ol class="steps">{steps.map(([done, view, what]) => <li key={what} class={done ? 'done' : ''}><button onClick={() => go(view)}>{what}</button></li>)}</ol>}
      <dl>
        <div><dt>Waiting to be paid</dt><dd>{money(pay.amount)}</dd>{pay.amount !== 0 && <small>{pay.amount > 0 ? 'Yours' : 'Taken from you'} {whenLabel(s.now, pay.at)}</small>}</div>
        <div><dt>{store.made < 0 ? 'Lost since you opened' : 'Made since you opened'}</dt><dd>{money(Math.abs(store.made))}</dd><small>After ads, fees and refunds</small></div>
      </dl>
      <Graph s={s} store={store} />
      {problem && <p class="problem" role="alert">{problem}</p>}
      {!store.open ? <button class="main" onClick={() => { const r = act({ type: 'openStore' }); setSure(false); setProblem(r.ok ? '' : r.reason) }}>Open it again for {money(T.STORE_FEE_WEEK)}</button>
        : sure ? <p>Ads you have bought are not refunded. Orders are still paid, and unhappy people can still write. <button class="link" onClick={() => { act({ type: 'closeStore' }); setSure(false) }}>Yes, close it</button> <button class="link" onClick={() => setSure(false)}>Keep it</button></p>
          : <p class="fee">The next {money(T.STORE_FEE_WEEK)} is due {store.paidUntil - s.now > 2 * DAY ? `in ${Math.floor((store.paidUntil - s.now) / DAY)} days` : whenLabel(s.now, store.paidUntil)}. <button class="link" onClick={() => setSure(true)}>Close the store</button></p>}
    </div>
  )
}
