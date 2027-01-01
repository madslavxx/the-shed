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
  const typed = parsePrice(price)
  const each = (typed ?? 0) - cost
  const editing = store.price > 0 && typed !== store.price
  /** Ads keep running while you type, so nothing changes until you have finished. */
  const use = () => {
    if (!price.trim() && !store.price) { setProblem(''); return }
    const r = typed === null ? { ok: false as const, reason: 'That is not a price.' } : act({ type: 'editStore', change: { price: typed } })
    setProblem(r.ok ? '' : `${r.reason}${store.price ? ` Strangers still pay ${money(store.price)}.` : ''}`)
  }
  const pick = (productId: string) => {
    if (productId === store.productId) return
    if (act({ type: 'editStore', change: { productId } }).ok) { setPrice(''); setProblem('') }
  }
  const own = store.productId ? s.items.filter(i => i.typeId === store.productId && i.where.at !== 'curb').length : 0
  return (
    <div class="products">
      <h2>What you sell</h2>
      {store.productId && (
        <div class="chosen">
          <Shot deps={deps} id={store.productId} name={product(store.productId).listedAs} />
          <div>
            <b>{product(store.productId).listedAs}</b>
            <form class="price" noValidate onSubmit={e => { e.preventDefault(); use() }}>
              <label class="field">Your price <span>$<input name="price" inputMode="decimal" autocomplete="off" value={price} onInput={e => { setPrice(e.currentTarget.value); setProblem('') }} onChange={use} /></span></label>
              <button class="main">Use this price</button>
            </form>
            {problem ? <p class="problem" role="alert">{problem}</p>
              : typed !== null ? <p class={each < 0 ? 'bad' : ''}>The factory takes {money(cost)}. {each < 0 ? `You lose ${money(-each)} on each one.` : `You keep ${money(each)} from each one, before ads.`}{editing && ` Strangers still pay ${money(store.price)}.`}</p>
                : <p>Nobody can buy it until you set a price.</p>}
          </div>
        </div>
      )}
      <p>You do not need to have any. Somebody orders, and the factory sends it to them. {store.productId ? 'Changing product does not change orders you already have.' : 'Pick one.'}</p>
      {own > 0 && <p>You have {own} of these yourself. The store does not use {own === 1 ? 'it. Sell it' : 'them. Sell them'} on jijiji.</p>}
      <ul class="picks">
        {PRODUCTS.map(p => (
          <li key={p.id}>
            <button class="pick" aria-pressed={p.id === store.productId} onClick={() => pick(p.id)}>
              <Shot deps={deps} id={p.id} name={p.listedAs} />
              <span><b>{p.listedAs}</b><i class={`buzz ${buzz(s, p.id)}`}>{BUZZ[buzz(s, p.id)]}</i><small>Costs you {money(unitCost(p.id))}. {s.flags[`held:${p.id}`] ? 'You have held one.' : 'Never held one.'}</small></span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
