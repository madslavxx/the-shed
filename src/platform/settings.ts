import type { Quality } from '../world/renderer'
import { browserStorage } from './storage'

export interface Settings { music: number; effects: number; mouseSpeed: number; quality: Quality }

const KEY = 'the-shed/settings'
const DEFAULTS: Settings = { music: 0.5, effects: 0.7, mouseSpeed: 1, quality: 'high' }

function clean(v: unknown): Settings {
  const o = (typeof v === 'object' && v !== null ? v : {}) as Record<string, unknown>
  const number = (k: 'music' | 'effects' | 'mouseSpeed', low: number, high: number) => {
    const n = o[k]
    return typeof n === 'number' && Number.isFinite(n) ? Math.max(low, Math.min(high, n)) : DEFAULTS[k]
  }
  return {
    music: number('music', 0, 1), effects: number('effects', 0, 1), mouseSpeed: number('mouseSpeed', 0.2, 3),
    quality: o.quality === 'low' || o.quality === 'medium' || o.quality === 'high' ? o.quality : DEFAULTS.quality,
  }
}

/** Preferences belong to the player, not to a game, so they are kept apart from the save. */
export function createSettings(backend: Storage | null = browserStorage()) {
  let value = DEFAULTS
  try { value = clean(JSON.parse(backend!.getItem(KEY) ?? 'null')) } catch { /* defaults will do */ }
  const listeners = new Set<(s: Settings) => void>()
  return {
    get: (): Readonly<Settings> => value,
    set(change: Partial<Settings>) {
      value = clean({ ...value, ...change })
      try { backend!.setItem(KEY, JSON.stringify(value)) } catch { /* lasts until the tab closes */ }
      for (const cb of [...listeners]) cb(value)
    },
    on(cb: (s: Settings) => void) { listeners.add(cb); return () => { listeners.delete(cb) } },
  }
}
export type SettingsStore = ReturnType<typeof createSettings>
