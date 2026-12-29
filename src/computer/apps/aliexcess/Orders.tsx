import { product } from '../../../content/products'
import { whenLabel } from '../../../rules/clock'
import { tracking } from '../../../rules/supplier'
import { type PageProps, pieces, Shot } from './parts'

export function Orders({ ctx, deps, go }: PageProps) {
  const s = ctx.game.state
  if (!s.deliveries.length) return <div class="nothing"><h2>Nothing is on its way</h2><p>{s.flags.firstOrder ? 'You have opened everything. Somewhere, a warehouse is lonely.' : 'You have never ordered anything. We have noticed.'}</p><button class="main" onClick={() => go('shop')}>Look at everything</button></div>
  const orders = [...s.deliveries].sort((a, b) => (a.state === b.state ? a.arrivesAt - b.arrivesAt : a.state === 'outside' ? -1 : 1))
  return (
    <div class="orders">
      <h2>Your orders</h2>
      {orders.map(d => (
        <article class={`order ${d.state}`} key={d.id}>
          <Shot deps={deps} id={d.productId} name={product(d.productId).listedAs} />
          <div>
            <h3>{product(d.productId).listedAs}, {pieces(d.count)}</h3>
            {d.state === 'outside'
              ? <p class="there">It is outside your shed. Go and open it.</p>
              : <><p>Arrives {whenLabel(s.now, d.arrivesAt)}.</p>
                <ol class="steps">{tracking(s, d).reverse().map(t => <li key={t.at}><span>{t.text}</span></li>)}</ol></>}
          </div>
        </article>
      ))}
    </div>
  )
}
