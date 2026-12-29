import '../small.css'
import { useState } from 'preact/hooks'
import { DECLINED, GURU_ADS } from '../../../content/guru'
import { mountApp } from '../../appRoot'
import type { AppDefinition } from '../../registry'

function Ad({ index }: { index: number }) {
  const [tried, setTried] = useState(false)
  const ad = GURU_ADS[index] ?? GURU_ADS[0]!
  return (
    <div class="guru">
      <h2>{ad.title}</h2>
      <p>{ad.text}</p>
      {tried ? <div class="no" role="alert">{DECLINED}</div> : <button onClick={() => setTried(true)}>Enrol for $997</button>}
    </div>
  )
}

export const guru: AppDefinition = {
  id: 'guru', name: 'Sponsored', icon: '💰', color: '#7b3ff2', size: { w: 350, h: 262 }, showIcon: false,
  unlocked: () => true,
  mount(root, ctx) {
    const index = Number(ctx.params.ad ?? 0)
    ctx.os.setTitle(GURU_ADS[index]?.window ?? 'Hot tip!')
    return mountApp(root, ctx, () => <Ad index={index} />).stop
  },
}
