import { product } from '../../../content/products'
import { money } from '../../../rules/money'
import type { Store } from '../../../rules/types'
import { claimsOf, Shot, type StoreDeps, themeOf } from './parts'

const address = (name: string) => `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'store'}.shoplift-ify.biz`

/** What strangers see. Everything you typed goes in as plain text. */
export function Preview({ store, deps }: { store: Store; deps: StoreDeps }) {
  const p = store.productId ? product(store.productId) : null
  const claims = claimsOf(store)
  return (
    <div class={`preview t-${themeOf(store).id}`} aria-label="What strangers see">
      <div class="address">{address(store.name)}</div>
      <div class="site">
        <h1>{store.name}</h1>
        {store.headline && <p class="headline">{store.headline}</p>}
        {p ? <Shot deps={deps} id={p.id} name={p.listedAs} /> : <span class="shot none">Your product here</span>}
        <div class="sell"><b>{p?.listedAs ?? 'Something'}</b><span>{store.price ? money(store.price) : 'Ask us'}</span></div>
        <span class="bag">Add to my journey</span>
        {claims.length > 0 && <ul>{claims.map(c => <li key={c.id}>{c.text}</li>)}</ul>}
        {claims.length > 0 && <p class="small">{claims.map(c => c.smallPrint).join(' ')}</p>}
      </div>
    </div>
  )
}
