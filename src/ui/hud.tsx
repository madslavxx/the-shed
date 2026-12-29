import { render } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { money } from '../rules/money'

export interface HudState {
  show: boolean
  cash: number
  time: string
  objective: string
  /** Which way the objective is, in degrees to the right. Null hides the arrow. */
  turn: number | null
  metres: number
  /** The name of the place you have just walked up to. */
  arrived: string
  prompt: string
  hint: string
  pockets: string
  dot: boolean
  toasts: { id: number; text: string }[]
}

/** Counts up to a new amount instead of jumping, so being paid feels like something. */
function Cash({ amount }: { amount: number }) {
  const [shown, setShown] = useState(amount)
  const from = useRef(amount)
  useEffect(() => {
    if (from.current === amount) return
    const start = from.current
    const begin = performance.now()
    let frame = requestAnimationFrame(function step(t) {
      const k = Math.max(0, Math.min(1, (t - begin) / 900))
      const now = Math.round(start + (amount - start) * (1 - (1 - k) ** 3))
      from.current = now
      setShown(now)
      if (k < 1) frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [amount])
  return <div class={`label cash${shown === amount ? '' : ' counting'}`}>{money(shown)}</div>
}

function Hud(s: HudState) {
  if (!s.show) return <Toasts toasts={s.toasts} />
  return (
    <div class="hud">
      <div class="corner"><Cash amount={s.cash} /><div class="label plain">{s.time}</div></div>
      {s.objective && <div class="label objective">{s.objective}</div>}
      {s.turn !== null && <div class="way"><svg viewBox="-12 -12 24 24" style={{ transform: `rotate(${s.turn}deg)` }}><path d="M0-9 8 7 0 3-8 7Z" /></svg>{s.metres} m</div>}
      {s.arrived && <div class="shout arrived" key={s.arrived} role="status">{s.arrived}</div>}
      {s.dot && <div class="dot" />}
      {s.prompt && <div class="label prompt">{s.prompt}</div>}
      {(s.pockets || s.hint) && <div class="low">{s.pockets && <div class="label plain">{s.pockets}</div>}{s.hint && <div class="label plain">{s.hint}</div>}</div>}
      <Toasts toasts={s.toasts} />
    </div>
  )
}

const Toasts = ({ toasts }: Pick<HudState, 'toasts'>) => (
  <div class="toasts" role="status">{toasts.map(t => <div key={t.id} class="label toast">{t.text}</div>)}</div>
)

export function createHud(root: HTMLElement) {
  const el = root.appendChild(document.createElement('div'))
  el.className = 'hud-layer'
  let state: HudState = { show: false, cash: 0, time: '', objective: '', turn: null, metres: 0, arrived: '', prompt: '', hint: '', pockets: '', dot: true, toasts: [] }
  let next = 1
  const set = (change: Partial<HudState>) => {
    const keys = Object.keys(change) as (keyof HudState)[]
    if (keys.every(k => state[k] === change[k])) return
    state = { ...state, ...change }
    render(<Hud {...state} />, el)
  }
  return {
    set,
    toast(text: string, seconds = 4) {
      if (state.toasts.some(t => t.text === text)) return
      const id = next++
      set({ toasts: [...state.toasts.slice(-2), { id, text }] })
      setTimeout(() => set({ toasts: state.toasts.filter(t => t.id !== id) }), seconds * 1000)
    },
  }
}
export type HudLayer = ReturnType<typeof createHud>
