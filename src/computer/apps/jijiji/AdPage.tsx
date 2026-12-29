import { useState } from 'preact/hooks'
import { parsePrice } from '../../../rules/listings'
import { money } from '../../../rules/money'
import type { ShownAd } from './Browse'
import { type PageProps, Picture, Problem, Stars } from './parts'

export function AdPage({ ad, ctx, go, onBack }: Pick<PageProps, 'ctx' | 'go'> & { ad: ShownAd; onBack(): void }) {
  const [price, setPrice] = useState('')
  const [problem, setProblem] = useState('')
  const ask = (offer: number | null) => {
    if (offer === null) { setProblem('Enter a price like 40 or 39.99.'); return }
    const r = ctx.game.dispatch({ type: 'askSeller', key: ad.key, offer })
    if (r.ok) go('messages', ctx.game.state.purchases.at(-1)!.id)
    else setProblem(r.reason)
  }
  return (
    <article class="page">
      <button class="link" onClick={onBack}>Back to all ads</button>
      <div class="split">
        <Picture image={ad.image} icon={ad.icon} title={ad.title} />
        <div>
          <strong class="price">{ad.price ? money(ad.price) : 'FREE'}</strong>
          <h2>{ad.title}</h2>
          {ad.claims && <p class="tip">Condition, according to {ad.seller}: {ad.claims}</p>}
          <p>{ad.text}</p>
          <div class="seller"><b>{ad.seller[0]}</b><div>{ad.seller}<br /><Stars value={ad.stars} /></div></div>
          {problem && <Problem>{problem}</Problem>}
          {ad.claims ? <form class="replies" noValidate onSubmit={e => { e.preventDefault(); ask(parsePrice(price)) }}>
            <span class="money">$<input name="offer" aria-label="Your offer" inputMode="decimal" autocomplete="off" value={price} onInput={e => setPrice(e.currentTarget.value)} /></span>
            <button class="go" type="submit">Make an offer</button>
            <button type="button" onClick={() => ask(ad.price)}>Pay the asking price</button>
          </form> : <p class="tip">Somebody else is already on their way. You are happy for them.</p>}
        </div>
      </div>
    </article>
  )
}
