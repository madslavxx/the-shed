import { useMemo, useState } from 'preact/hooks'
import { BACKGROUND_ADS } from '../../../content/backgroundAds'
import { CONDITION_NAMES, itemType } from '../../../content/itemTypes'
import { DAY } from '../../../rules/clock'
import { sellerAds, typesToday } from '../../../rules/buying'
import { money } from '../../../rules/money'
import { AdPage } from './AdPage'
import { type PageProps, Picture } from './parts'

export interface ShownAd {
  key: string; title: string; price: number; category: string; text: string; seller: string; stars: number | null
  image: string | null; icon?: string
  /** Only on things you can buy: what the seller says about it, and what it is. */
  claims?: string; typeId?: string
}

const TONES = ['honest', 'hyped', 'lying'] as const

export function Browse({ ctx, deps, go, search }: PageProps & { search: string }) {
  const [category, setCategory] = useState<string | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const { state } = ctx.game
  const day = Math.floor(state.now / DAY)
  const ads = useMemo<ShownAd[]>(() => {
    const similar = sellerAds(state).map((a, i): ShownAd => {
      const t = itemType(a.typeId)
      return {
        key: a.key, typeId: a.typeId, claims: CONDITION_NAMES[a.claims].toLowerCase(), title: a.title, price: a.price, category: t.category, image: deps.pictureOf(a.typeId),
        text: t.blurbs[TONES[(i + day) % 3]!], seller: a.seller, stars: 2.5 + ((i * 13 + day) % 25) / 10,
      }
    })
    const jokes = BACKGROUND_ADS.map((a, i): ShownAd => ({ ...a, key: `b${i}`, image: null, stars: a.stars || null }))
    // Shuffled the same way all day, so the page does not jump about.
    const order = (key: string) => [...`${key}/${day}/${state.seed}`].reduce((h, c) => (h * 33 + c.charCodeAt(0)) % 100_003, 7)
    return [...similar, ...jokes].sort((a, b) => order(a.key) - order(b.key))
  }, [day, state.seed, state.purchases.length])
  const today = useMemo(() => typesToday(state), [day, state.seed])

  const shown = ads.find(a => a.key === open)
  if (shown) return <AdPage ad={shown} ctx={ctx} go={go} onBack={() => setOpen(null)} />
  const words = search.toLowerCase().split(/\s+/).filter(Boolean)
  const list = ads.filter(a => (category || words.length || !a.typeId || today.has(a.typeId)) && (!category || a.category === category) && words.every(w => `${a.title} ${a.text} ${a.category}`.toLowerCase().includes(w)))
  return (
    <div class="browse">
      <nav class="cats" aria-label="Categories">
        <button class={category ? '' : 'on'} onClick={() => setCategory(null)}>Everything</button>
        {[...new Set(ads.map(a => a.category))].sort().map(c => <button key={c} class={category === c ? 'on' : ''} onClick={() => setCategory(c)}>{c}</button>)}
      </nav>
      {list.length ? (
        <div class="grid">
          {list.map(a => (
            <button class="ad" key={a.key} onClick={() => setOpen(a.key)}>
              <Picture image={a.image} icon={a.icon} title={a.title} />
              <strong>{a.price ? money(a.price) : 'FREE'}</strong><span>{a.title}</span><small>Middling, {a.seller}</small>
            </button>
          ))}
        </div>
      ) : <p class="empty">No ads for that. You could be the first, which is either an opportunity or a warning.</p>}
    </div>
  )
}
