import { render } from 'preact'
import { useState } from 'preact/hooks'
import { clockOf, whenLabel } from '../rules/clock'
import type { Game } from '../rules/game'
import { phoneScreen } from '../rules/phone'

const TABS = ['Today', 'Waiting', 'Texts'] as const
const cap = (t: string) => t[0]!.toUpperCase() + t.slice(1)

function Phone({ game, tab, go, close }: { game: Game; tab: number; go(tab: number): void; close(): void }) {
  const s = game.state
  const { today, waitingOn, texts, rent } = phoneScreen(s)
  const [sure, setSure] = useState<string | null>(null)
  const [said, setSaid] = useState('')
  const send = (id: string, move: 'onMyWay' | 'late' | 'cancel', then: string) => {
    if (move === 'cancel' && sure !== id) { setSure(id); return }
    const r = game.dispatch({ type: 'text', meetupId: id, move })
    setSure(null)
    setSaid(r.ok ? then : r.reason)
  }
  return (
    <div class="phone" role="dialog" aria-label="Phone">
      <div class="lid">
        <div class="lcd">
          <header><span>{clockOf(s.now).weekday.slice(0, 3)} {clockOf(s.now).label}</span><span aria-hidden="true">▂▄▆</span></header>
          <nav>{TABS.map((t, i) => <button key={t} tabIndex={-1} class={i === tab ? 'on' : ''} onClick={() => go(i)}>{t}</button>)}</nav>
          <div class="page">
            {said && <p class="said" role="status">{said}</p>}
            {tab === 0 && (today.length ? today.map(m => (
              <section key={m.id}>
                <b>{m.waiting ? `${m.who} is waiting` : `${m.who}, ${clockOf(m.at).label}`}</b>
                <p>{cap(m.what)}, at {m.place}</p>
                <button data-pick onClick={() => send(m.id, 'onMyWay', `${m.who}: ok`)}>On my way</button>
                {m.canBeLate && <button data-pick onClick={() => send(m.id, 'late', `${m.who} will wait an hour longer.`)}>I will be late</button>}
                <button data-pick onClick={() => send(m.id, 'cancel', `You called it off with ${m.who}.`)}>{sure === m.id ? 'Sure? They will give you two stars' : 'Cancel it'}</button>
              </section>
            )) : <p class="none">No messages. Freedom, or failure.</p>)}
            {tab === 1 && <>{waitingOn.map(w => <p key={w}>{w}</p>)}{!waitingOn.length && <p>Nobody owes you anything today.</p>}<p>{rent}</p></>}
            {tab === 2 && (texts.length ? texts.map(t => <section key={`${t.at}${t.text}`}><b>{t.from}, {whenLabel(s.now, t.at)}</b><p>{t.text}</p></section>) : <p class="none">No texts. They can see you from the kitchen anyway.</p>)}
          </div>
        </div>
      </div>
      <div class="hinge" />
      <div class="pad" aria-hidden="true">{[...'123456789*0#'].map(k => <i key={k}>{k}</i>)}</div>
      <button class="shut" tabIndex={-1} onClick={close}>Arrows and Enter. Tab puts it away</button>
    </div>
  )
}

/** An old flip phone: today's meetups, what you are waiting for, and texts from forty feet away. */
export function createPhone(root: HTMLElement, game: Game, on: { closed(): void }) {
  const el = root.appendChild(document.createElement('div'))
  let open = false
  let tab = 0
  const draw = () => { if (open) render(<Phone game={game} tab={tab} go={go} close={close} />, el) }
  const go = (n: number) => { tab = (n + TABS.length) % TABS.length; draw() }
  const close = () => { if (!open) return; open = false; render(null, el); on.closed() }

  const key = (e: KeyboardEvent) => {
    if (!open || e.ctrlKey || e.altKey || e.metaKey) return
    const picks = [...el.querySelectorAll<HTMLElement>('[data-pick]')]
    const at = picks.indexOf(document.activeElement as HTMLElement)
    const act: Record<string, () => void> = {
      Tab: () => { if (!e.repeat) close() },
      Escape: close,
      ArrowLeft: () => go(tab - 1),
      ArrowRight: () => go(tab + 1),
      ArrowDown: () => { if (picks.length) picks[Math.min(picks.length - 1, at + 1)]!.focus(); else el.querySelector('.page')?.scrollBy(0, 60) },
      ArrowUp: () => { if (picks.length) picks[Math.max(0, at - 1)]!.focus(); else el.querySelector('.page')?.scrollBy(0, -60) },
      Enter: () => { if (!e.repeat) (picks[at] ?? picks[0])?.click() },
    }
    const doIt = act[e.code]
    if (!doIt) return
    // The game's own Tab and Esc must not hear this one.
    e.preventDefault()
    e.stopImmediatePropagation()
    doIt()
  }
  window.addEventListener('keydown', key, true)
  const stop = game.on(e => {
    if (e.type === 'loaded' || (e.type === 'dayStarted' && e.passedOut)) close()
    else if (e.type === 'changed' || e.type === 'minutePassed') draw()
  })
  return {
    open() { if (open) return; open = true; tab = 0; draw(); queueMicrotask(() => el.querySelector<HTMLElement>('[data-pick]')?.focus()) },
    close,
    dispose() { window.removeEventListener('keydown', key, true); stop(); close(); el.remove() },
  }
}
