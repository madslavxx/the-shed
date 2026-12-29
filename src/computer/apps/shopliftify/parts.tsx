import { CLAIMS, THEMES } from '../../../content/storeLines'
import type { Buzz } from '../../../rules/supplier'
import type { Action, Result, Store } from '../../../rules/types'
import type { AppContext } from '../../registry'

export type View = 'home' | 'product' | 'page' | 'ads' | 'orders'
export interface StoreDeps { pictureOf(typeId: string): string | null }
export interface PageProps { ctx: AppContext; deps: StoreDeps; store: Store; go(view: View): void; act(a: Action): Result }

export const BUZZ: Record<Buzz, string> = { quiet: 'Nobody is talking about it', rising: 'People are starting to ask', everywhere: 'It is everywhere', fading: 'People are getting bored of it' }
export const themeOf = (store: Store) => THEMES.find(t => t.id === store.theme) ?? THEMES[0]
export const claimsOf = (store: Store) => CLAIMS.filter(c => store.claims.includes(c.id))
export const Shot = ({ deps, id, name }: { deps: StoreDeps; id: string; name: string }) => {
  const image = deps.pictureOf(id)
  return <span class="shot">{image && <img src={image} alt={name} draggable={false} />}</span>
}
