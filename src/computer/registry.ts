import type { Game } from '../rules/game'
import type { GameState } from '../rules/types'

/**
 * Everything an app may touch. Apps read the game through `game.state`, change it only with `game.dispatch`,
 * and reach the desktop only through `os`. To add an app, write a definition and add it to `apps/index.ts`.
 */
export interface AppContext {
  game: Pick<Game, 'state' | 'dispatch' | 'on'>
  /** What the app was opened with. */
  params: Record<string, string>
  /** Called when something opens the app again while it is already running. */
  onParams(cb: (params: Record<string, string>) => void): void
  os: {
    open(appId: string, params?: Record<string, string>): void
    notify(n: Notice): void
    setTitle(title: string): void
    close(): void
  }
}

export interface AppDefinition {
  id: string
  name: string
  icon: string
  /** Behind the icon. */
  color: string
  size: { w: number; h: number }
  showIcon: boolean
  unlocked(state: Readonly<GameState>): boolean
  /** Fills the window. Returns what to do when it closes. */
  mount(root: HTMLElement, ctx: AppContext): () => void
  /** Runs once at start-up, window or no window, for things like message alerts. */
  background?(ctx: AppContext): void
  /** The number on the icon. */
  badge?(state: Readonly<GameState>): number
}

export interface Notice { title: string; text: string; appId?: string; params?: Record<string, string> }
