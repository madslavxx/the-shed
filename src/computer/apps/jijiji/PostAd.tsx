import { CONDITION_NAMES, itemType } from '../../../content/itemTypes'
import { sellerAds } from '../../../rules/buying'
import { postageFor } from '../../../rules/shipping'
import { isActive, parsePrice } from '../../../rules/listings'
import { money } from '../../../rules/money'
import { alike } from '../../../rules/market'
import type { Item, Tone } from '../../../rules/types'
import { type PageProps, Picture, Problem } from './parts'

export interface Draft { itemId: string | null; tone: Tone; title: string | null; price: string; ships: boolean; again: boolean; problem: string }
export const newDraft = (): Draft => ({ itemId: null, tone: 'honest', title: null, price: '', ships: false, again: true, problem: '' })

const TONES: [Tone, string][] = [['honest', 'Honest'], ['hyped', 'Hyped'], ['lying', 'A lie']]

export function PostAd({ ctx, deps, go, draft: written, setDraft }: PageProps & { draft: Draft; setDraft(d: Draft): void }) {
  const { state } = ctx.game
  // What you wrote was about one thing. If that is gone, so is the ad.
  const draft = written.itemId === null || state.items.some(i => i.id === written.itemId) ? written : newDraft()
  const mine = state.items.filter(i => i.id === draft.itemId || (i.where.at !== 'curb' && !state.listings.some(l => l.itemId === i.id && isActive(l))))
  const item = mine.find(i => i.id === draft.itemId) ?? mine[0]
  if (!item) {
    return <p class="empty">{state.items.some(i => i.where.at !== 'curb')
      ? 'Everything you own is already listed. That is either very organised or very sad.'
      : 'You have nothing to sell. People leave free things at the curb. Go and be a person who takes them.'}</p>
  }
  const type = itemType(item.typeId)
  // Ten of the same thing is one choice, not ten.
  const groups = mine.reduce<Item[][]>((all, i) => { const g = all.find(x => alike(x[0]!, i)); if (g) g.push(i); else all.push([i]); return all }, [])
  const group = groups.find(g => g.includes(item))!
  const nameFor = (g: Item[]) => {
    const { name, id } = itemType(g[0]!.typeId)
    const several = g.length > 1 || groups.some(x => x !== g && x[0]!.typeId === id)
    return `${name}${several ? `, ${CONDITION_NAMES[g[0]!.condition]}` : ''}${g.length > 1 ? ` (${g.length})` : ''}`
  }
  const postage = postageFor(type.id)
  const photo = deps.lastPhoto(item.id)
  const set = (change: Partial<Draft>) => setDraft({ ...draft, itemId: item.id, problem: '', ...change })
  const typed = parsePrice(draft.price)
  const gain = (typed ?? 0) - item.paid
  const submit = (e: Event) => {
    e.preventDefault()
    const price = parsePrice(draft.price)
    if (price === null) { set({ problem: 'Enter a price like 40 or 39.99.' }); return }
    const result = ctx.game.dispatch({
      type: 'postListing', itemId: item.id, tone: draft.tone, title: draft.title ?? type.name, price, photo: photo?.image ?? null, photoScore: photo?.score ?? 0, ...(draft.ships && postage ? { ships: true } : {}), ...(draft.again && group.length > 1 ? { again: true } : {}),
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
          {draft.problem && <Problem>{draft.problem}</Problem>}
          <button class="go" type="submit">Post ad</button>
          <p class="tip">{photo ? 'Not happy with it? Take another. The newest one is used.' : 'Put it down somewhere, look at it and press F. Ads without a photo get fewer replies.'}</p>
          <p class="tip">Condition: {CONDITION_NAMES[item.condition]}</p>
          <p class="tip">Other people are asking {sellerAds(state).filter(a => a.typeId === item.typeId).map(a => `${money(a.price)} (${CONDITION_NAMES[a.claims].toLowerCase()})`).join(', ') || 'nothing today'}.</p>
        </div>
        <div class="fields">
          <label>What are you selling?
            <select name="item" value={group[0]!.id} onChange={e => setDraft({ ...newDraft(), itemId: e.currentTarget.value, tone: draft.tone, ships: draft.ships, again: draft.again })}>
              {groups.map(g => <option key={g[0]!.id} value={g[0]!.id}>{nameFor(g)}</option>)}
            </select>
          </label>
          <div class="row">
          <label>Title<input name="title" maxLength={60} value={draft.title ?? type.name} onInput={e => set({ title: e.currentTarget.value })} /></label>
          <label class="price">Price<span>$<input name="price" inputMode="decimal" autocomplete="off" value={draft.price} onInput={e => set({ price: e.currentTarget.value })} /></span></label>
          </div>
          <p class="tip">{item.paid ? `You paid ${money(item.paid)} for this.` : 'You got this for nothing.'}{typed !== null && item.paid > 0 && ` At ${money(typed)} you ${gain < 0 ? 'lose' : 'make'} ${money(Math.abs(gain))}.`}</p>
          <fieldset>
            <legend>Description</legend>
            {TONES.map(([tone, label]) => (
              <label class={`tone${draft.tone === tone ? ' on' : ''}`} key={tone}>
                <input type="radio" name="tone" value={tone} checked={draft.tone === tone} onChange={() => set({ tone })} onClick={() => set({ tone })} />
                <span><b>{label}</b> {type.blurbs[tone]}</span>
              </label>
            ))}
          </fieldset>
          {group.length > 1 && <label class={`tone${draft.again ? ' on' : ''}`}>
            <input type="checkbox" name="again" checked={draft.again} onChange={e => set({ again: e.currentTarget.checked })} />
            <span><b>Keep selling these</b> When one sells, the same ad goes up for the next. You have {group.length}.</span>
          </label>}
          {postage !== null && <label class={`tone${draft.ships ? ' on' : ''}`}>
            <input type="checkbox" name="ships" checked={draft.ships} onChange={e => set({ ships: e.currentTarget.checked })} />
            <span><b>Also ship it</b> People further away can order it. You take it to the post office and pay {money(postage)} postage.</span>
          </label>}
        </div>
      </div>
    </form>
  )
}
