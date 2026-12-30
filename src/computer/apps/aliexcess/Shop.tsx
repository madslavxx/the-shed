import { BANNERS } from '../../../content/aliLines'
import { PRODUCTS } from '../../../content/products'
import { money } from '../../../rules/money'
import { packPrice, soldToday } from '../../../rules/supplier'
import { Countdown, type PageProps, percentOff, Shot, wasPrice } from './parts'

export function Shop({ ctx, deps, go }: PageProps) {
  const s = ctx.game.state
  return (
    <div class="shop">
      <div class="banner">
        <div class="ends"><span>{BANNERS[0]}</span><Countdown /></div>
        <ul>{BANNERS.slice(1).map(b => <li key={b}>{b}</li>)}</ul>
      </div>
      <div class="grid">
        {PRODUCTS.map(p => {
          const price = packPrice(p.id, 1)
          return (
            <button class="card" key={p.id} onClick={() => go('product', p.id)}>
              <Shot deps={deps} id={p.id} name={p.listedAs} />
              <i class="off">{percentOff(p.id)}% off</i>
              <strong>{money(price)}</strong> <s>{money(wasPrice(p.id, price))}</s>
              <span class="name">{p.listedAs}</span>
              <small>{soldToday(s, p.id).toLocaleString('en-US')} sold today</small>
            </button>
          )
        })}
      </div>
    </div>
  )
}
