import { itemType } from '../../../content/itemTypes'
import { money } from '../../../rules/money'
import { orderStatus } from '../../../rules/shipping'
import { type PageProps, Picture } from './parts'

/** Things sold to people you will never meet. */
export function Orders({ ctx, deps }: PageProps) {
  const { state } = ctx.game
  return (
    <div class="page">
      <h2>Orders</h2>
      {!state.orders.length && <p class="empty">No orders. Tick “Also ship it” on an ad and strangers further away can ignore it too.</p>}
      <ul class="mine">
        {[...state.orders].reverse().map(o => (
          <li key={o.id} class={o.state}>
            <Picture image={deps.pictureOf(o.typeId)} title={itemType(o.typeId).name} />
            <div><strong>{money(o.price)}</strong> {itemType(o.typeId).name}, for {o.buyer}<br /><small>{orderStatus(state, o)}</small></div>
          </li>
        ))}
      </ul>
    </div>
  )
}
