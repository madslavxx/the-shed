import { money } from '../../../rules/money'
import type { ShownAd } from './Browse'
import { Picture, Stars } from './parts'

export function AdPage({ ad, onBack }: { ad: ShownAd; onBack(): void }) {
  return (
    <article class="page">
      <button class="link" onClick={onBack}>Back to all ads</button>
      <div class="split">
        <Picture image={ad.image} icon={ad.icon} title={ad.title} />
        <div>
          <strong class="price">{ad.price ? money(ad.price) : 'FREE'}</strong>
          <h2>{ad.title}</h2>
          <p>{ad.text}</p>
          <div class="seller"><b>{ad.seller[0]}</b><div>{ad.seller}<br /><Stars value={ad.stars} /></div></div>
          <button class="go" disabled>Pickup coming soon</button>
        </div>
      </div>
    </article>
  )
}
