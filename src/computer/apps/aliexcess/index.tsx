import './aliexcess.css'
import { useState } from 'preact/hooks'
import type { CartLine } from '../../../rules/supplier'
import { mountApp } from '../../appRoot'
import type { AppContext, AppDefinition } from '../../registry'
import { Cart } from './Cart'
import { Orders } from './Orders'
import type { AliDeps, View } from './parts'
import { Product } from './Product'
import { Shop } from './Shop'

export type { AliDeps } from './parts'

function App({ ctx, deps, view, id, go }: { ctx: AppContext; deps: AliDeps; view: View; id: string; go(view: View, id?: string): void }) {
  const [cart, setCart] = useState<CartLine[]>([])
  const page = { ctx, deps, cart, setCart, go }
  const boxes = ctx.game.state.deliveries.length
  return (
    <div class="ax">
      <header>
        <button class="logo" onClick={() => go('shop')}>Ali<b>Excess</b></button>
        <span class="slogan">Everything. Always. Why.</span>
        <button class={view === 'orders' ? 'tab on' : 'tab'} onClick={() => go('orders')}>Orders{boxes > 0 && <em>{boxes}</em>}</button>
        <button class={view === 'cart' ? 'tab on' : 'tab'} onClick={() => go('cart')}>Cart{cart.length > 0 && <em>{cart.length}</em>}</button>
      </header>
      <main key={`${view}${id}`}>
        {view === 'shop' && <Shop {...page} />}
        {view === 'product' && <Product {...page} id={id} />}
        {view === 'cart' && <Cart {...page} />}
        {view === 'orders' && <Orders {...page} />}
      </main>
    </div>
  )
}

export const aliExcessApp = (deps: AliDeps): AppDefinition => ({
  id: 'aliexcess', name: 'AliExcess', icon: '📦', color: '#ffe600', size: { w: 880, h: 530 }, showIcon: true,
  unlocked: s => !!s.flags.firstSale,
  badge: s => s.deliveries.filter(d => d.state === 'outside').length,
  mount(root, ctx) {
    const from = (p: Record<string, string>): [View, string] => (p.product ? ['product', p.product] : [(p.view as View | undefined) ?? 'shop', ''])
    let [view, id] = from(ctx.params)
    const app = mountApp(root, ctx, () => <App ctx={ctx} deps={deps} view={view} id={id} go={go} />)
    function go(v: View, i = '') { view = v; id = i; app.redraw() }
    ctx.onParams(p => go(...from(p)))
    ctx.os.setTitle('AliExcess: more than you asked for')
    return app.stop
  },
})
