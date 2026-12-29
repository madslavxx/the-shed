import { render, type VNode } from 'preact'
import type { AppContext } from './registry'

/**
 * Draws an app and redraws it whenever the game changes. Redraws wait for the current one to finish,
 * because an app may change the game while it is being drawn (marking a message as read, say).
 */
export function mountApp(root: HTMLElement, ctx: AppContext, view: () => VNode): { redraw(): void; stop(): void } {
  let waiting = false
  let stopped = false
  const redraw = () => {
    if (waiting || stopped) return
    waiting = true
    queueMicrotask(() => { waiting = false; if (!stopped) render(view(), root) })
  }
  const off = ctx.game.on(redraw)
  render(view(), root)
  return { redraw, stop() { stopped = true; off(); render(null, root) } }
}
