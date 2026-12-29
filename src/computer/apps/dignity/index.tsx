import '../small.css'
import { mountApp } from '../../appRoot'
import type { AppDefinition } from '../../registry'

export const dignity: AppDefinition = {
  id: 'dignity', name: 'Dignity', icon: '🗑️', color: '#e8e8e8', size: { w: 360, h: 230 }, showIcon: true,
  unlocked: () => true,
  mount: (root, ctx) => mountApp(root, ctx, () => (
    <div class="sm empty"><p>This folder is empty.</p><small>Last item removed: {ctx.game.state.stats.sold ? 'when you sold that chair' : 'when you moved into a shed'}</small></div>
  )).stop,
}
