import { useState } from 'preact/hooks'
import { itemType } from '../../../content/itemTypes'
import { product } from '../../../content/products'
import { T } from '../../../content/tuning'
import { whenLabel } from '../../../rules/clock'
import { shedSpace } from '../../../rules/items'
import { money } from '../../../rules/money'
import { cartTotal, isQuick, packPrice, packsFor, quickAt } from '../../../rules/supplier'
import type { PackSize } from '../../../rules/types'
import { type PageProps, pieces, Shot, WhatItIsFor } from './parts'

export function Cart({ ctx, deps, cart, setCart, go }: PageProps) {
  const [problem, setProblem] = useState('')
  const s = ctx.game.state
  if (!cart.length) return <div class="nothing"><h2>Your cart is empty</h2><p>It is not too late. It is never too late. The timer starts again.</p><button class="main" onClick={() => go('shop')}>Look at everything</button></div>
  const { used, max } = shedSpace(s)
  const change = (i: number, count: PackSize) => { setProblem(''); setCart(cart.map((l, n) => (n === i ? { ...l, count } : l))) }
  const buy = () => {
    const r = ctx.game.dispatch({ type: 'orderGoods', lines: cart })
    if (!r.ok) { setProblem(r.reason); return }
    setCart([])
    go('orders')
  }
  return (
    <div class="cart">
      <h2>Your cart</h2>
      <ul class="lines">
        {cart.map((l, i) => (
          <li key={i}>
            <Shot deps={deps} id={l.productId} name={product(l.productId).listedAs} />
            <div>
              <b>{product(l.productId).listedAs}</b>
              <small>Arrives {isQuick(s, l.count) ? whenLabel(s.now, quickAt(s)) : 'in 2 or 3 days'}. Needs {l.count * T.SPACE[itemType(l.productId).size]} of your {max} shed spaces.</small>
            </div>
            <select aria-label="How many" value={l.count} onChange={e => change(i, Number(e.currentTarget.value) as PackSize)}>
              {packsFor(l.productId).map(n => <option key={n} value={n}>{pieces(n)}</option>)}
            </select>
            <strong>{money(packPrice(l.productId, l.count))}</strong>
            <button class="link" onClick={() => { setProblem(''); setCart(cart.filter((_, n) => n !== i)) }}>Remove</button>
          </li>
        ))}
      </ul>
      <p>Each line is one box. {used ? `Your shed has ${max - used} of ${max} spaces free now.` : 'Your shed is empty now.'}</p>
      <WhatItIsFor ctx={ctx} />
      {problem && <p class="problem" role="alert">{problem}</p>}
      <div class="pay"><span>You have {money(s.cash)}</span><b>Total {money(cartTotal(cart))}</b><button class="main" onClick={buy}>Buy it all now</button></div>
    </div>
  )
}
