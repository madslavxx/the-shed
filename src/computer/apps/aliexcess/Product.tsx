import { useState } from 'preact/hooks'
import { itemType } from '../../../content/itemTypes'
import { product } from '../../../content/products'
import { money } from '../../../rules/money'
import { packPrice, packsFor, reviewsFor, soldToday } from '../../../rules/supplier'
import type { PackSize } from '../../../rules/types'
import { Countdown, type PageProps, percentOff, Shot, wasPrice, WhatItIsFor } from './parts'

export function Product({ ctx, deps, cart, setCart, go, id }: PageProps & { id: string }) {
  const [count, setCount] = useState<PackSize>(1)
  const [added, setAdded] = useState(false)
  const s = ctx.game.state
  const p = product(id)
  const price = packPrice(id, count)
  return (
    <div class="product">
      <div class="top2">
        <Shot deps={deps} id={id} name={p.listedAs} />
        <div class="buy">
          <h2>{p.listedAs}</h2>
          <p class="cost"><strong>{money(price)}</strong> <s>{money(wasPrice(id, price))}</s> <i class="off">{percentOff(id)}% off</i></p>
          <p class="ends">Price goes up in <Countdown /></p>
          <div class="packs" role="group" aria-label="How many">
            {packsFor(id).map(n => (
              <button key={n} aria-pressed={n === count} onClick={() => { setCount(n); setAdded(false) }}>
                <b>{n === 1 ? '1, to try it' : n}</b><span>{money(packPrice(id, n))}</span>{n > 1 && <small>{money(Math.round(packPrice(id, n) / n))} each</small>}
              </button>
            ))}
          </div>
          <WhatItIsFor ctx={ctx} />
          <div class="row">
            <button class="main" onClick={() => { setCart([...cart, { productId: id, count }]); setAdded(true) }}>Add to cart</button>
            {added && <span role="status">It is in the cart. <button class="link" onClick={() => go('cart')}>Go to cart</button></span>}
          </div>
          <small>{soldToday(s, id).toLocaleString('en-US')} sold today. {itemType(id).size === 'small' ? 'Fits in a pocket.' : 'Needs two arms.'}</small>
        </div>
      </div>
      <h3>What our happy people say</h3>
      <ul class="reviews">
        {reviewsFor(s, id).map(r => <li key={r.name}><span class="stars" aria-label={`${r.stars} out of 5`}>{'★'.repeat(r.stars)}{'☆'.repeat(5 - r.stars)}</span> <b>{r.name}</b><p>{r.text}</p></li>)}
      </ul>
    </div>
  )
}
