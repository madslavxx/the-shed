import '../small.css'
import { T } from '../../../content/tuning'
import { nextRent } from '../../../rules/debt'
import { clockOf, whenLabel } from '../../../rules/clock'
import { money } from '../../../rules/money'
import { pendingPay } from '../../../rules/store'
import type { GameState } from '../../../rules/types'
import { goalProgress, netWorth } from '../../../rules/worth'
import { mountApp } from '../../appRoot'
import type { AppDefinition } from '../../registry'

function Graph({ s }: { s: Readonly<GameState> }) {
  // Finished days, plus where you are right now.
  const today = clockOf(s.now).day
  const points = [...s.worth.filter(w => w.day < today), { day: today, total: netWorth(s).total }].slice(-30)
  const low = Math.min(...points.map(p => p.total))
  const high = Math.max(...points.map(p => p.total))
  const at = points.map((p, i) => ({
    x: points.length === 1 ? 200 : 14 + (i / (points.length - 1)) * 372,
    y: high === low ? 60 : 106 - ((p.total - low) / (high - low)) * 92,
  }))
  return (
    <div class="graph" role="img" aria-label={`Net worth by day, now ${money(points.at(-1)!.total)}`}>
      {/* The line stretches with the window. The dots sit on top so they stay round. */}
      <svg viewBox="0 0 400 120" preserveAspectRatio="none">
        <polyline points={at.map(p => `${p.x},${p.y}`).join(' ')} fill="none" stroke="#7b3ff2" stroke-width="4" vector-effect="non-scaling-stroke" />
      </svg>
      {at.map((p, i) => <i key={i} class="dot" style={{ left: `${p.x / 4}%`, top: `${p.y / 1.2}%` }} />)}
    </div>
  )
}

function View({ s }: { s: Readonly<GameState> }) {
  const w = netWorth(s)
  const rent = nextRent(s)
  const pay = pendingPay(s)
  const done = Math.round(goalProgress(s) * 100)
  return (
    <div class="sm">
      <p>Everything you are, in dollars</p>
      <h1>{money(w.total)}</h1>
      <dl>
        <div><dt>Cash</dt><dd>{money(w.cash)}</dd></div>
        <div><dt>Stock, at what you paid</dt><dd>{money(w.stock)}</dd></div>
        {w.coming > 0 && <div><dt>On its way</dt><dd>{money(w.coming)}</dd></div>}
        {w.owed > 0 && <div class="owed"><dt>Owed to your parents</dt><dd>{money(-w.owed)}</dd></div>}
        {s.store && <div class={s.store.made < 0 ? 'owed' : ''}><dt>The store, all in</dt><dd>{money(s.store.made)}</dd></div>}
        <div><dt>Things sold</dt><dd>{s.stats.sold}</dd></div>
        <div><dt>Made from sales</dt><dd>{money(s.stats.earned)}</dd></div>
      </dl>
      {pay.amount !== 0 && <p class="rent">Your store {pay.amount > 0 ? `has ${money(pay.amount)} more` : `takes ${money(-pay.amount)}`} {whenLabel(s.now, pay.at)}. It counts when it arrives.</p>}
      <p class="rent">Rent is {money(rent.amount)}, {whenLabel(s.now, rent.at)}.</p>
      {w.owed > 0 && <>
        <h2>On the fridge</h2>
        <ul class="fridge">{s.fridge.slice(-6).map((f, i) => <li key={i}><span>{f.text}</span><b>{money(f.amount)}</b></li>)}</ul>
        <p>Half of everything you make goes to them until it is paid. Mom takes cash at the door.</p>
      </>}
      <h2>Next: rent an apartment</h2>
      <div class="meter" role="progressbar" aria-label="Rent an apartment" aria-valuemin={0} aria-valuemax={100} aria-valuenow={done}><i style={{ width: `${done}%` }} /></div>
      <p>{money(s.cash)} of {money(T.APARTMENT)} in cash</p>
      <h2>Your rise</h2>
      <Graph s={s} />
    </div>
  )
}

export const netWorthApp: AppDefinition = {
  id: 'networth', name: 'Net Worth', icon: '📈', color: '#cfe6ff', size: { w: 540, h: 470 }, showIcon: true,
  unlocked: () => true,
  mount: (root, ctx) => mountApp(root, ctx, () => <View s={ctx.game.state} />).stop,
}
