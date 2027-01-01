import './shopliftify.css'
import { useState } from 'preact/hooks'
import { T } from '../../../content/tuning'
import { openComplaints } from '../../../rules/complaints'
import { money } from '../../../rules/money'
import { storeUnlocked } from '../../../rules/store'
import type { Action } from '../../../rules/types'
import { mountApp } from '../../appRoot'
import type { AppContext, AppDefinition } from '../../registry'
import { Ads } from './Ads'
import { Home } from './Home'
import { Orders } from './Orders'
import type { StoreDeps, View } from './parts'
import { PickProduct } from './PickProduct'
import { StorePage } from './StorePage'

export type { StoreDeps } from './parts'

const NAV: [View, string][] = [['home', 'Home'], ['product', 'Product'], ['page', 'Store page'], ['ads', 'Ads'], ['orders', 'Orders']]

function Welcome({ ctx }: { ctx: AppContext }) {
  const [problem, setProblem] = useState('')
  return (
    <div class="sf welcome">
      <h1>Sell things you have never seen to people you will never meet.</h1>
      <p>No stock, no boxes, no shed. You pick a product and write a page. The factory sends it, or something like it. {money(T.STORE_FEE_WEEK)} a week, starting now. Close it whenever you like.</p>
      <button class="main" onClick={() => { const r = ctx.game.dispatch({ type: 'openStore' }); setProblem(r.ok ? '' : r.reason) }}>Open my store for {money(T.STORE_FEE_WEEK)}</button>
      {problem && <p class="problem" role="alert">{problem}</p>}
    </div>
  )
}

function App({ ctx, deps, view, go }: { ctx: AppContext; deps: StoreDeps; view: View; go(view: View): void }) {
  const { store } = ctx.game.state
  if (!store) return <Welcome ctx={ctx} />
  const upset = openComplaints(ctx.game.state).length
  const page = { ctx, deps, store, go, act: (a: Action) => ctx.game.dispatch(a) }
  const Page = { home: Home, product: PickProduct, page: StorePage, ads: Ads, orders: Orders }[view]
  return (
    <div class="sf">
      <nav aria-label="Store">
        <span class="logo">shoplift<i>ify</i></span>
        {NAV.map(([id, label]) => <button key={id} aria-current={id === view ? 'page' : undefined} onClick={() => go(id)}>{label}{id === 'orders' && upset > 0 && <em>{upset}</em>}</button>)}
      </nav>
      <main key={view}><Page {...page} /></main>
    </div>
  )
}

export const shopliftifyApp = (deps: StoreDeps): AppDefinition => ({
  id: 'shopliftify', name: 'Shoplift-ify', icon: '🛍️', color: '#e4ebf5', size: { w: 900, h: 530 }, showIcon: true,
  unlocked: storeUnlocked,
  badge: s => openComplaints(s).length,
  mount(root, ctx) {
    let view = (ctx.params.view as View | undefined) ?? 'home'
    const app = mountApp(root, ctx, () => <App ctx={ctx} deps={deps} view={view} go={go} />)
    function go(v: View) { view = v; app.redraw() }
    ctx.onParams(p => go((p.view as View | undefined) ?? view))
    ctx.os.setTitle('Shoplift-ify')
    if (!ctx.game.state.flags.sawStore) ctx.game.dispatch({ type: 'flag', name: 'sawStore' })
    return app.stop
  },
})
