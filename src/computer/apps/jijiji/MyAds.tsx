import { useState } from 'preact/hooks'
import { rating } from '../../../rules/listings'
import { money } from '../../../rules/money'
import type { Listing } from '../../../rules/types'
import { type PageProps, Picture, Problem, Stars } from './parts'

const STATUS: Record<Listing['status'], string> = { live: 'Live', agreed: 'Promised to someone', sold: 'Sold', removed: 'Taken down' }

export function MyAds({ ctx, go }: PageProps) {
  const [problem, setProblem] = useState('')
  const { state } = ctx.game
  const ads = [...state.listings].reverse()
  return (
    <div class="page">
      <h2>My ads</h2>
      {problem && <Problem>{problem}</Problem>}
      {!ads.length && <p class="empty">You are not selling anything. <button class="link" onClick={() => go('post')}>Post your first ad</button></p>}
      <ul class="mine">
        {ads.map(l => {
          const replies = state.threads.filter(t => t.listingId === l.id).length
          return (
            <li key={l.id} class={l.status}>
              <Picture image={l.photo} title={l.title} icon={l.status === 'sold' ? '💸' : undefined} />
              <div><strong>{money(l.price)}</strong> {l.title}<br /><small>{STATUS[l.status]}. {replies === 1 ? '1 reply' : `${replies} replies`}.</small></div>
              {l.status === 'live' && <button onClick={() => { const r = ctx.game.dispatch({ type: 'removeListing', listingId: l.id }); setProblem(r.ok ? '' : r.reason) }}>Take down</button>}
            </li>
          )
        })}
      </ul>
      <h2>What people say <Stars value={rating(state)} count={state.reviews.length} /></h2>
      <ul class="reviews">{[...state.reviews].reverse().slice(0, 20).map((r, i) => <li key={i}><Stars value={r.stars} /><span>{r.text}</span></li>)}</ul>
    </div>
  )
}
