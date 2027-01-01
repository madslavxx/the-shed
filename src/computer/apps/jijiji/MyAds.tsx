import { useState } from 'preact/hooks'
import { adNotes, adViews } from '../../../rules/adStatus'
import { alike } from '../../../rules/market'
import { isActive, rating } from '../../../rules/listings'
import { money } from '../../../rules/money'
import type { Listing } from '../../../rules/types'
import { type PageProps, Picture, Problem, Stars } from './parts'

const STATUS: Record<Listing['status'], string> = { live: 'Live', agreed: 'Promised to someone', sold: 'Sold', removed: 'Taken down' }

const looked = (n: number) => (n === 0 ? 'Nobody has looked yet.' : n === 1 ? '1 person looked.' : `${n} people looked.`)

/** What was left of it in the end. Nothing for trades, or for things sold before this was written down. */
function outcome({ got, cost }: Listing): string | null {
  if (got === undefined || cost === undefined) return null
  const made = got - cost
  if (got <= 0) return `They got their money back, so you lost ${money(-made)}.`
  return `You got ${money(got)} and it cost you ${cost ? money(cost) : 'nothing'}, so you ${made < 0 ? 'lost' : 'made'} ${money(Math.abs(made))}.`
}

/** `posted` is the ad that has just gone up, if you came here from posting it. */
export function MyAds({ ctx, go, posted }: PageProps & { posted: string | undefined }) {
  const [problem, setProblem] = useState('')
  const { state } = ctx.game
  const ads = [...state.listings].reverse()
  return (
    <div class="page">
      <h2>My ads</h2>
      {problem && <Problem>{problem}</Problem>}
      {ads.some(l => l.id === posted && l.status === 'live') && <p class="good" role="status">Your ad is up. Strangers can see it now.</p>}
      {!ads.length && <p class="empty">You are not selling anything. <button class="link" onClick={() => go('post')}>Post your first ad</button></p>}
      <ul class="mine">
        {ads.map(l => {
          const replies = state.threads.filter(t => t.listingId === l.id).length
          const item = state.items.find(i => i.id === l.itemId)
          const more = l.again && isActive(l) && item ? state.items.filter(i => i !== item && i.where.at !== 'curb' && alike(i, item) && !state.listings.some(x => x.itemId === i.id && isActive(x))).length : 0
          return (
            <li key={l.id} class={l.status}>
              <Picture image={l.photo} title={l.title} icon={l.status === 'sold' ? '💸' : undefined} />
              <div><strong>{money(l.price)}</strong> {l.title}<br /><small>{STATUS[l.status]}. {replies === 1 ? '1 reply' : `${replies} replies`}.{l.status === 'live' && ` ${looked(adViews(state, l))}`}{more > 0 && ` ${more} more to go after this one.`}</small>
                {outcome(l) && <p class="note">{outcome(l)}</p>}
                {adNotes(state, l).map(n => <p class="note" key={n}>{n}</p>)}</div>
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
