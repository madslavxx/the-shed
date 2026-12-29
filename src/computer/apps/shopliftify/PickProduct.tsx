import { useState } from 'preact/hooks'
import { PRODUCTS, product } from '../../../content/products'
import { parsePrice } from '../../../rules/listings'
import { money } from '../../../rules/money'
import { buzz, unitCost } from '../../../rules/supplier'
import { BUZZ, type PageProps, Shot } from './parts'

export function PickProduct({ ctx, deps, store, act }: PageProps) {
  const s = ctx.game.state
  const [price, setPrice] = useState(store.price ? money(store.price).slice(1) : '')
  const [problem, setProblem] = useState('')
  const cost = store.productId ? unitCost(store.productId) : 0
  const each = store.price - cost
  const write = (text: string) => {
    setPrice(text)
    if (!text.trim()) { setProblem(''); return }
    const cents = parsePrice(text)
    const r = cents === null ? { ok: false as const, reason: 'That is not a price.' } : act({ type: 'editStore', change: { price: cents } })
    setProblem(r.ok ? '' : r.reason)
  }
  return (
    <div class="products">
      <h2>What you sell</h2>
      {store.productId && (
        <div class="chosen">
          <Shot deps={deps} id={store.productId} name={product(store.productId).listedAs} />
          <div>
            <b>{product(store.productId).listedAs}</b>
            <label class="field">Your price <span>$<input name="price" inputMode="decimal" autocomplete="off" value={price} onInput={e => write(e.currentTarget.value)} /></span></label>
            {problem ? <p class="problem" role="alert">{problem}</p>
              : store.price > 0 && (each >= 0 ? <p>The factory takes {money(cost)}. You make {money(each)} on each one.</p> : <p class="bad">The factory takes {money(cost)}. You lose {money(-each)} on each one.</p>)}
          </div>
        </div>
      )}
      <p>You never touch it. It goes from the factory to a stranger. {store.productId ? 'Changing product does not change orders you already have.' : 'Pick one.'}</p>
      <ul class="picks">
        {PRODUCTS.map(p => (
          <li key={p.id}>
            <button class="pick" aria-pressed={p.id === store.productId} onClick={() => act({ type: 'editStore', change: { productId: p.id } })}>
              <Shot deps={deps} id={p.id} name={p.listedAs} />
              <span><b>{p.listedAs}</b><i class={`buzz ${buzz(s, p.id)}`}>{BUZZ[buzz(s, p.id)]}</i><small>Costs you {money(unitCost(p.id))}. {s.flags[`held:${p.id}`] ? 'You have held one.' : 'Never held one.'}</small></span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
