import type { ComponentChildren } from 'preact'
import type { AppContext } from '../../registry'

export type View = 'browse' | 'post' | 'messages' | 'mine' | 'orders'

/** What jijiji needs from the world outside the rules. */
export interface JijijiDeps {
  lastPhoto(itemId: string): { image: string; score: number } | null
  /** A picture of one of these things, for other people's ads. */
  pictureOf(typeId: string): string | null
}
export interface PageProps { ctx: AppContext; deps: JijijiDeps; go(view: View, id?: string): void }

export const Stars = ({ value, count }: { value: number | null; count?: number }) => (
  value === null ? <span class="stars none">No reviews yet</span>
    : <span class="stars" aria-label={`${value.toFixed(1)} out of 5`}><b><i style={{ width: `${value * 20}%` }}>★★★★★</i><u>★★★★★</u></b><em>{value.toFixed(1)}{count !== undefined && ` (${count})`}</em></span>
)

/** Real photos when there are some, a big icon when there are not. */
export const Picture = ({ image, icon, title }: { image: string | null; icon?: string; title: string }) => (
  <div class="pic">{image ? <img src={image} alt={title} draggable={false} /> : <span>{icon ?? 'No photo'}</span>}</div>
)

/** Under a conversation that has ended. */
export const Over = ({ ctx, go, id, children }: Pick<PageProps, 'ctx' | 'go'> & { id: string; children: ComponentChildren }) => (
  <div class="replies"><p class="tip">{children}</p><button onClick={() => { if (ctx.game.dispatch({ type: 'clearChats', id }).ok) go('messages') }}>Clear this conversation</button></div>
)
export const Problem = ({ children }: { children: ComponentChildren }) => <p class="problem" role="alert">{children}</p>
