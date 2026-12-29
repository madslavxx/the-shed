import './desktop.css'
import { render } from 'preact'
import { useLayoutEffect, useRef } from 'preact/hooks'
import { clockOf } from '../rules/clock'
import type { Game } from '../rules/game'
import type { AppContext, AppDefinition, Notice } from './registry'
import { closeWin, focusWin, moveWin, openWin, resizeWin, toggleMax, toggleMin, type Win } from './windows'

export interface DesktopHooks {
  shutDown?(): void
  /** A notice arrived while nobody was at the computer. */
  away?(n: Notice): void
}

type Posted = Notice & { id: number }

/** Room kept clear for the dock. */
const DOCK = 76
const NOTICE_SECONDS = 9
const MENUS: Record<string, [string, string][]> = {
  File: [['New side hustle', 'You already have one. It has three legs.'], ['Open mind', 'File not found.']],
  Edit: [['Undo last decision', 'There are too many. Please start somewhere.'], ['Paste confidence', 'Clipboard is empty.']],
  Grind: [['Rise', 'You are already sitting. Close enough.'], ['Also grind', 'Grinding. This has no effect.']],
}

/** Hosts one app. Mounts once, and stays put whatever the window does. */
function AppHost({ app, ctx }: { app: AppDefinition; ctx: AppContext }) {
  const el = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const root = el.current!
    let stop = () => {}
    try { stop = app.mount(root, ctx) } catch (e) {
      console.error(e)
      root.innerHTML = ''
      root.append(Object.assign(document.createElement('p'), { className: 'crashed', textContent: `${app.name} stopped working. It would like some time alone.` }))
    }
    return () => { try { stop() } catch (e) { console.error(e) } }
  }, [])
  return <div class="app" ref={el} />
}

export function createDesktop(root: HTMLElement, apps: AppDefinition[], game: Game, hooks: DesktopHooks = {}) {
  let wins: Win[] = []
  let notices: Posted[] = []
  let menu: string | null = null
  let visible = false
  let nextNotice = 1
  let deskEl: HTMLElement | null = null
  const titles = new Map<string, string>()
  const listeners = new Map<string, (p: Record<string, string>) => void>()
  const contexts = new Map<string, AppContext>()

  const find = (id: string) => apps.find(a => a.id === id)
  const desk = () => ({ w: deskEl?.clientWidth || 1160, h: (deskEl?.clientHeight || 636) - DOCK })
  const update = (next: Win[]) => { wins = next; draw() }

  const dismiss = (id: number) => { notices = notices.filter(n => n.id !== id); draw() }
  const expire = (n: Posted) => setTimeout(() => dismiss(n.id), NOTICE_SECONDS * 1000)
  const notify = (n: Notice) => {
    const posted = { ...n, id: nextNotice++ }
    notices = [...notices.slice(-2), posted]
    if (visible) expire(posted)
    else hooks.away?.(n)
    draw()
  }

  const contextFor = (app: AppDefinition, params: Record<string, string>): AppContext => ({
    game, params,
    onParams(cb) { listeners.set(app.id, cb) },
    os: {
      open, notify,
      setTitle(t) { titles.set(app.id, t); draw() },
      close() { close(app.id) },
    },
  })
  function open(id: string, params: Record<string, string> = {}) {
    const app = find(id)
    if (!app || !app.unlocked(game.state)) return
    if (wins.some(w => w.id === id)) { update(focusWin(wins, id)); if (Object.keys(params).length) listeners.get(id)?.(params); return }
    contexts.set(id, contextFor(app, params))
    update(openWin(wins, { id, ...app.size }, desk()))
  }
  function close(id: string) {
    listeners.delete(id); titles.delete(id)
    update(closeWin(wins, id))
  }

  /** Follows the pointer from here until it is let go. */
  const drag = (e: PointerEvent, onMove: (dx: number, dy: number) => void) => {
    if (e.button !== 0) return
    const el = e.currentTarget as HTMLElement
    el.setPointerCapture?.(e.pointerId)
    const move = (m: PointerEvent) => onMove(m.clientX - e.clientX, m.clientY - e.clientY)
    const end = () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', end); el.removeEventListener('pointercancel', end) }
    el.addEventListener('pointermove', move); el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end)
  }
  const nudge = (w: Win) => (e: KeyboardEvent) => {
    const by = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key]
    if (!by || w.max || e.target !== e.currentTarget) return
    e.preventDefault()
    update(e.shiftKey ? resizeWin(wins, w.id, w.w + by[0] * 24, w.h + by[1] * 24, desk()) : moveWin(wins, w.id, w.x + by[0] * 24, w.y + by[1] * 24, desk()))
  }

  const Window = ({ w, front }: { w: Win; front: boolean }) => {
    const app = find(w.id)!
    const place = w.max ? { left: 0, top: 0, width: '100%', height: `calc(100% - ${DOCK}px)` } : { left: `${w.x}px`, top: `${w.y}px`, width: `${w.w}px`, height: `${w.h}px` }
    return (
      <section class={`win${w.max ? ' max' : ''}${front ? ' front' : ''}`} aria-label={app.name}
        style={{ ...place, zIndex: w.z, display: w.min ? 'none' : undefined }}
        onPointerDownCapture={() => { if (!front) update(focusWin(wins, w.id)) }}>
        <header class="bar" tabIndex={0} onKeyDown={nudge(w)} onDblClick={() => update(toggleMax(wins, w.id))}
          onPointerDown={e => { if (!w.max && !(e.target as HTMLElement).closest('button')) drag(e, (dx, dy) => update(moveWin(wins, w.id, w.x + dx, w.y + dy, desk()))) }}>
          <button class="x" aria-label={`Close ${app.name}`} onClick={() => close(w.id)} />
          <button class="m" aria-label={`Minimise ${app.name}`} onClick={() => update(toggleMin(wins, w.id))} />
          <button class="z" aria-label={`${w.max ? 'Restore' : 'Maximise'} ${app.name}`} onClick={() => update(toggleMax(wins, w.id))} />
          <span>{titles.get(w.id) ?? app.name}</span>
        </header>
        <AppHost app={app} ctx={contexts.get(w.id)!} />
        {!w.max && <div class="grip" onPointerDown={e => drag(e, (dx, dy) => update(resizeWin(wins, w.id, w.w + dx, w.h + dy, desk())))} />}
      </section>
    )
  }

  const Badge = ({ app }: { app: AppDefinition }) => {
    const n = app.badge?.(game.state) ?? 0
    return n ? <em class="count">{n}</em> : null
  }

  function Desktop() {
    const clock = clockOf(game.state.now)
    const ready = apps.filter(a => a.showIcon && a.unlocked(game.state))
    const shown = wins.filter(w => !w.min)
    const front = shown.reduce<Win | null>((a, b) => (a && a.z > b.z ? a : b), null)
    const running = apps.filter(a => !a.showIcon && wins.some(w => w.id === a.id))
    return (
      <div class="os" onClick={() => { if (menu) { menu = null; draw() } }}>
        <nav class="menubar">
          {['HustleOS', ...Object.keys(MENUS)].map(name => (
            <div class="menu" key={name}>
              <button aria-expanded={menu === name} onClick={e => { e.stopPropagation(); menu = menu === name ? null : name; draw() }}
                onPointerEnter={() => { if (menu && menu !== name) { menu = name; draw() } }}>{name}</button>
              {menu === name && (
                <div class="drop">
                  {name === 'HustleOS' ? <>
                    <button onClick={() => notify({ title: 'HustleOS 3.0', text: 'The first two versions were a podcast.' })}>About this computer</button>
                    <button onClick={() => hooks.shutDown?.()}>Shut down</button>
                  </> : MENUS[name]!.map(([label, joke]) => <button key={label} onClick={() => notify({ title: label, text: joke })}>{label}</button>)}
                </div>
              )}
            </div>
          ))}
          <span class="clock">{clock.weekday.slice(0, 3)} {clock.label}</span>
        </nav>
        <main class="desk" ref={el => { deskEl = el }}>
          <div class="icons">
            {ready.map(a => <button key={a.id} onClick={() => open(a.id)}><b style={{ background: a.color }}>{a.icon}<Badge app={a} /></b>{a.name}</button>)}
          </div>
          {wins.map(w => <Window key={w.id} w={w} front={w === front} />)}
          <div class="notices" role="status">
            {notices.map(n => (
              <div class="notice" key={n.id}>
                <button class="go" onClick={() => { dismiss(n.id); if (n.appId) open(n.appId, n.params) }}><strong>{n.title}</strong>{n.text}</button>
                <button class="x" aria-label="Dismiss" onClick={() => dismiss(n.id)} />
              </div>
            ))}
          </div>
        </main>
        <div class="dock">
          {[...ready, ...running].map(a => {
            const w = wins.find(x => x.id === a.id)
            return (
              <button key={a.id} class={w ? 'open' : ''} aria-label={`${a.name} in dock`} title={a.name}
                onClick={() => { if (w && w === front) update(toggleMin(wins, a.id)); else open(a.id) }}>
                <b style={{ background: a.color }}>{a.icon}<Badge app={a} /></b>
              </button>
            )
          })}
        </div>
      </div>
    )
  }
  let drawing = false
  let again = false
  /** Apps may ask for a redraw while being drawn. That one waits its turn, or they would be opened twice. */
  function draw() {
    if (drawing) { again = true; return }
    drawing = true
    try {
      do { again = false; render(<Desktop />, root) } while (again)
    } finally { drawing = false }
  }

  // Another game's windows and half-written ads are not yours.
  game.on(e => { if (e.type === 'loaded') closeAll(); else draw() })
  // A smaller window must not leave anything out of reach.
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(() => {
      if (!deskEl?.clientWidth) return
      const d = desk()
      update(wins.reduce((all, w) => moveWin(resizeWin(all, w.id, Math.min(w.w, d.w), Math.min(w.h, d.h), d), w.id, w.x, w.y, d), wins))
    }).observe(root)
  }
  function closeAll() { for (const w of [...wins]) close(w.id); notices = []; draw() }
  for (const a of apps) a.background?.(contextFor(a, {}))
  draw()

  return {
    open, close, notify,
    closeAll,
    /** Notices nobody has looked at yet. */
    badge: () => notices.length,
    setVisible(v: boolean) {
      if (v && !visible) notices.forEach(expire)
      visible = v
      menu = null
      draw()
    },
  }
}
export type Desktop = ReturnType<typeof createDesktop>
