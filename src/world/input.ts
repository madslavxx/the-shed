import type { MoveInput } from './player'

export type Mode = 'title' | 'walk' | 'computer' | 'talk' | 'photo' | 'phone' | 'paused'

const holdsMouse = (m: Mode) => m === 'walk' || m === 'photo'
const RETRY_MS = 1500   // browsers refuse to recapture the mouse for about 1.25 s after Esc

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.matches('input, textarea, select') || t.isContentEditable)

export function createInput(el: HTMLElement) {
  let mode: Mode = 'title'
  let dragLook = false
  let locked = false
  let request = 0
  let retry: ReturnType<typeof setTimeout> | undefined
  let look = { dx: 0, dy: 0 }
  let dragging = false
  const held = new Set<string>()
  const modeListeners = new Set<(m: Mode) => void>()
  const pressListeners = new Map<string, Set<() => void>>()
  const cleanup: (() => void)[] = []

  const listen = (target: EventTarget, type: string, cb: (e: never) => void, opts?: AddEventListenerOptions) => {
    target.addEventListener(type, cb as EventListener, opts)
    cleanup.push(() => target.removeEventListener(type, cb as EventListener, opts))
  }

  const refused = () => {
    if (locked || !holdsMouse(mode)) return
    dragLook = true
  }
  const capture = (isRetry = false) => {
    const mine = ++request
    clearTimeout(retry)
    const failed = () => {
      if (mine !== request || locked) return
      if (isRetry) refused()
      else retry = setTimeout(() => { if (holdsMouse(mode) && !locked) capture(true) }, RETRY_MS)
    }
    try {
      const result = el.requestPointerLock?.() as unknown as Promise<void> | undefined
      if (result && typeof result.then === 'function') result.then(undefined, failed)
      else if (!el.requestPointerLock) { dragLook = true }
    } catch { failed() }
  }

  const setMode = (next: Mode) => {
    if (next === mode) return
    mode = next
    held.clear()
    look = { dx: 0, dy: 0 }
    dragging = false
    if (holdsMouse(next)) { if (!locked) capture() } else {
      request++
      clearTimeout(retry)
      if (locked) { locked = false; document.exitPointerLock?.() }
    }
    for (const cb of [...modeListeners]) cb(next)
  }

  listen(document, 'pointerlockchange', () => {
    const now = document.pointerLockElement === el
    if (now) {
      locked = true
      dragLook = false
      if (!holdsMouse(mode)) { locked = false; document.exitPointerLock?.() }
      return
    }
    const lost = locked
    locked = false
    if (lost && holdsMouse(mode)) setMode('paused')
  })
  listen(document, 'pointerlockerror', () => {
    // Older browsers report refusal only through this event.
    if (!holdsMouse(mode) || locked) return
    clearTimeout(retry)
    retry = setTimeout(() => {
      if (!holdsMouse(mode) || locked || dragLook) return
      capture(true)
    }, RETRY_MS)
  })
  listen(window, 'keydown', (e: KeyboardEvent) => {
    if (isTyping(e.target) || e.ctrlKey || e.metaKey) return
    if (holdsMouse(mode) && ['Tab', 'Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault()
    if (e.repeat) return
    held.add(e.code)
    if (e.code === 'Escape' && holdsMouse(mode) && !locked) { setMode('paused'); return }
    for (const cb of [...(pressListeners.get(e.code) ?? [])]) cb()
  })
  listen(window, 'keyup', (e: KeyboardEvent) => { held.delete(e.code) })
  listen(window, 'blur', () => { held.clear(); dragging = false })
  listen(document, 'mousemove', (e: MouseEvent) => {
    if (!holdsMouse(mode) || !(locked || dragging)) return
    // Some browsers report one huge jump right after capture.
    if (Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return
    look.dx += e.movementX
    look.dy += e.movementY
  })
  listen(el, 'mousedown', () => {
    if (!holdsMouse(mode) || locked) return
    dragging = true
    capture(true)
  })
  listen(window, 'mouseup', () => { dragging = false })

  return {
    get mode() { return mode },
    get dragLook() { return dragLook },
    get locked() { return locked },
    setMode,
    onMode(cb: (m: Mode) => void) { modeListeners.add(cb); return () => { modeListeners.delete(cb) } },
    move(): MoveInput {
      if (!holdsMouse(mode)) return { forward: 0, right: 0, run: false }
      const on = (...codes: string[]) => (codes.some(c => held.has(c)) ? 1 : 0)
      return {
        forward: on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown'),
        right: on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'),
        run: !!on('ShiftLeft', 'ShiftRight'),
      }
    },
    takeLook() { const l = look; look = { dx: 0, dy: 0 }; return l },
    onPress(code: string, cb: () => void) {
      const set = pressListeners.get(code) ?? new Set()
      pressListeners.set(code, set.add(cb))
      return () => { set.delete(cb) }
    },
    dispose() { clearTimeout(retry); for (const c of cleanup) c() },
  }
}
export type Input = ReturnType<typeof createInput>
