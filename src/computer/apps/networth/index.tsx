import '../small.css'
import { T } from '../../../content/tuning'
import { clockOf } from '../../../rules/clock'
import { money } from '../../../rules/money'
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
  const done = Math.round(goalProgress(s) * 100)
  return (
    <div class="sm">
      <p>Everything you are, in dollars</p>
      <h1>{money(w.total)}</h1>
      <dl>
        <div><dt>Cash</dt><dd>{money(w.cash)}</dd></div>
        <div><dt>Stock, at what you paid</dt><dd>{money(w.stock)}</dd></div>
        <div><dt>Things sold</dt><dd>{s.stats.sold}</dd></div>
        <div><dt>Made from sales</dt><dd>{money(s.stats.earned)}</dd></div>
      </dl>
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
