export interface Loop {
  /** Advance to a timestamp. Called by the browser, or directly by tests. */
  frame(nowMs: number): void
  start(): void
  stop(): void
}

/** Calls `tick` once per frame with the seconds since the last one, never more than `maxDt`. */
export function createLoop(tick: (dtSeconds: number) => void, opts: { maxDt?: number } = {}): Loop {
  const maxDt = opts.maxDt ?? 0.1
  let last: number | null = null
  let handle = 0
  let running = false

  const frame = (nowMs: number) => {
    if (last !== null) tick(Math.min(maxDt, Math.max(0, (nowMs - last) / 1000)))
    last = nowMs
  }
  const step = (nowMs: number) => {
    if (!running) return
    handle = requestAnimationFrame(step)
    frame(nowMs)
  }
  const onVisibility = () => { last = null }

  return {
    frame,
    start() {
      if (running) return
      running = true
      last = null
      document.addEventListener('visibilitychange', onVisibility)
      handle = requestAnimationFrame(step)
    },
    stop() {
      running = false
      cancelAnimationFrame(handle)
      document.removeEventListener('visibilitychange', onVisibility)
    },
  }
}
