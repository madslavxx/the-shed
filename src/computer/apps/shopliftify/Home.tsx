import { useState } from 'preact/hooks'
import { T } from '../../../content/tuning'
import { clockOf, DAY, whenLabel } from '../../../rules/clock'
import { openComplaints } from '../../../rules/complaints'
import { money } from '../../../rules/money'
import { pendingPay, soFar, storeStatus, totalsOf } from '../../../rules/store'
import type { GameState, Store } from '../../../rules/types'
import { HowItWorks } from './HowItWorks'
import type { PageProps, View } from './parts'

/** Where the money went, in the order it went. Adds up to what the top of the page says. */
function Books({ s, store }: { s: Readonly<GameState>; store: Store }) {
  const t = totalsOf(store)
  const waiting = s.sales.filter(x => x.state === 'pending')
  const rows: [string, number][] = [
    ['Strangers paid', t.sales + waiting.reduce((sum, x) => sum + x.price, 0)], ['The factory took', -t.factory - waiting.reduce((sum, x) => sum + x.cost, 0)],
    ['Ads', -t.ads], ['Weekly fees', -t.fees], ['Money back to unhappy people', -t.back], ['Before these books', t.before],
  ]
  return (
    <table class="went">
      <caption>Where the money went</caption>
      <tbody>
        {rows.filter(([, n]) => n).map(([what, n]) => <tr key={what}><th scope="row">{what}</th><td>{money(n)}</td></tr>)}
        <tr class="all"><th scope="row">All in</th><td>{money(soFar(s))}</td></tr>
      </tbody>
    </table>
  )
}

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
  const [asked, setAsked] = useState(false)
  const s = ctx.game.state
  const total = soFar(s)
  const pay = pendingPay(s)
  const upset = openComplaints(s).length
  const steps: [boolean, View, string][] = [
    [!!store.productId, 'product', 'Pick something to sell'], [store.price > 0, 'product', 'Set a price'], [!!s.flags.storePage, 'page', 'Make the page yours'], [store.ads.length > 0 || store.days.some(d => d.ads > 0), 'ads', 'Buy your first ads'],
  ]
  return (
    <div class="home">
      <h2>{store.name}</h2>
      {asked || !s.flags.storeTaught ? <HowItWorks done={() => { setAsked(false); act({ type: 'flag', name: 'storeTaught' }) }} /> : <p><button class="link" onClick={() => setAsked(true)}>How does this work?</button></p>}
      <p class="status">{storeStatus(s)}</p>
      {upset > 0 && <p><button class="main" onClick={() => go('orders')}>{upset === 1 ? '1 person is unhappy' : `${upset} people are unhappy`}</button></p>}
      {steps.some(([done]) => !done) && <ol class="steps">{steps.map(([done, view, what]) => <li key={what} class={done ? 'done' : ''}><button onClick={() => go(view)}>{what}</button></li>)}</ol>}
      <dl>
        <div><dt>Waiting to be paid</dt><dd>{money(pay.amount)}</dd>{pay.amount !== 0 && <small>{pay.amount > 0 ? 'Yours' : 'Taken from you'} {whenLabel(s.now, pay.at)}</small>}</div>
        <div class={total < 0 ? 'behind' : ''}><dt>Since you opened</dt><dd>{total === 0 ? 'You are even' : `You are ${money(Math.abs(total))} ${total < 0 ? 'behind' : 'ahead'}`}</dd><small>After everything{pay.amount !== 0 && ', with the money on its way'}</small></div>
      </dl>
      <Books s={s} store={store} />
      <Graph s={s} store={store} />
      {problem && <p class="problem" role="alert">{problem}</p>}
      {!store.open ? <button class="main" onClick={() => { const r = act({ type: 'openStore' }); setSure(false); setProblem(r.ok ? '' : r.reason) }}>Open it again for {money(T.STORE_FEE_WEEK)}</button>
        : sure ? <p>Ads you have bought are not refunded. Orders are still paid, and unhappy people can still write. <button class="link" onClick={() => { act({ type: 'closeStore' }); setSure(false) }}>Yes, close it</button> <button class="link" onClick={() => setSure(false)}>Keep it</button></p>
          : <p class="fee">The next {money(T.STORE_FEE_WEEK)} is due {store.paidUntil - s.now > 2 * DAY ? `in ${Math.floor((store.paidUntil - s.now) / DAY)} days` : whenLabel(s.now, store.paidUntil)}. <button class="link" onClick={() => setSure(true)}>Close the store</button></p>}
    </div>
  )
}
