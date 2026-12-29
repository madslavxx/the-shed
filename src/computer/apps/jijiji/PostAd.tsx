import { CONDITION_NAMES, itemType } from '../../../content/itemTypes'
import { sellerAds } from '../../../rules/buying'
import { isActive, parsePrice } from '../../../rules/listings'
import { money } from '../../../rules/money'
import type { Tone } from '../../../rules/types'
import { type PageProps, Picture, Problem } from './parts'

export interface Draft { itemId: string | null; tone: Tone; title: string | null; price: string; problem: string }
export const newDraft = (): Draft => ({ itemId: null, tone: 'honest', title: null, price: '', problem: '' })

const TONES: [Tone, string][] = [['honest', 'Honest'], ['hyped', 'Hyped'], ['lying', 'A lie']]

export function PostAd({ ctx, deps, go, draft, setDraft }: PageProps & { draft: Draft; setDraft(d: Draft): void }) {
  const { state } = ctx.game
  const mine = state.items.filter(i => i.id === draft.itemId || (i.where.at !== 'curb' && !state.listings.some(l => l.itemId === i.id && isActive(l))))
  const item = mine.find(i => i.id === draft.itemId) ?? mine[0]
  if (!item) {
    return <p class="empty">{state.items.some(i => i.where.at !== 'curb')
      ? 'Everything you own is already listed. That is either very organised or very sad.'
      : 'You have nothing to sell. People leave free things at the curb. Go and be a person who takes them.'}</p>
  }
  const type = itemType(item.typeId)
  const photo = deps.lastPhoto(item.id)
  const set = (change: Partial<Draft>) => setDraft({ ...draft, itemId: item.id, problem: '', ...change })
  const submit = (e: Event) => {
    e.preventDefault()
    const price = parsePrice(draft.price)
    if (price === null) { set({ problem: 'Enter a price like 40 or 39.99.' }); return }
    const result = ctx.game.dispatch({
      type: 'postListing', itemId: item.id, tone: draft.tone, title: draft.title ?? type.name, price, photo: photo?.image ?? null, photoScore: photo?.score ?? 0,
    })
    if (!result.ok) { set({ problem: result.reason }); return }
    setDraft(newDraft())
    go('mine', state.listings.at(-1)!.id)
  }
  return (
    <form class="page post" onSubmit={submit} noValidate>
      <div class="split">
        <div>
          <Picture image={photo?.image ?? null} title={type.name} />
          <p class="tip">{photo ? 'Not happy with it? Take another. The newest one is used.' : 'Put it down somewhere, look at it and press F. Ads without a photo get fewer replies.'}</p>
          <p class="tip">Condition: {CONDITION_NAMES[item.condition]}</p>
          <p class="tip">Other people are asking {sellerAds(state).filter(a => a.typeId === item.typeId).map(a => `${money(a.price)} (${CONDITION_NAMES[a.claims].toLowerCase()})`).join(', ') || 'nothing today'}.</p>
          {draft.problem && <Problem>{draft.problem}</Problem>}
          <button class="go" type="submit">Post ad</button>
        </div>
        <div class="fields">
          <label>What are you selling?
            <select name="item" value={item.id} onChange={e => setDraft({ ...newDraft(), itemId: e.currentTarget.value, tone: draft.tone })}>
              {mine.map(i => <option key={i.id} value={i.id}>{itemType(i.typeId).name}</option>)}
            </select>
          </label>
          <div class="row">
          <label>Title<input name="title" maxLength={60} value={draft.title ?? type.name} onInput={e => set({ title: e.currentTarget.value })} /></label>
          <label class="price">Price<span>$<input name="price" inputMode="decimal" autocomplete="off" value={draft.price} onInput={e => set({ price: e.currentTarget.value })} /></span></label>
          </div>
          <fieldset>
            <legend>Description</legend>
            {TONES.map(([tone, label]) => (
              <label class={`tone${draft.tone === tone ? ' on' : ''}`} key={tone}>
                <input type="radio" name="tone" value={tone} checked={draft.tone === tone} onChange={() => set({ tone })} onClick={() => set({ tone })} />
                <span><b>{label}</b> {type.blurbs[tone]}</span>
              </label>
            ))}
          </fieldset>
        </div>
      </div>
    </form>
  )
}
