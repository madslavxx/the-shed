import { decode, encode } from '../rules/save'
import type { GameState } from '../rules/types'

export const SAVE_KEY = 'the-shed/save'

export function browserStorage(): Storage | null {
  // Merely reading window.localStorage throws in some locked-down frames.
  try { return window.localStorage } catch { return null }
}

/** Saving that never throws. When the browser says no, `works` is false and the game carries on. */
export function createStorage(backend: Storage | null = browserStorage()) {
  let available = false
  let works = false
  let loadProblem: 'corrupt' | 'newer' | null = null
  try {
    backend!.setItem('the-shed/test', '1')
    backend!.removeItem('the-shed/test')
    available = works = true
  } catch { /* stays false */ }

  const put = (text: string) => { try { backend!.setItem(SAVE_KEY, text); return true } catch { return false } }

  return {
    /** Whether the last attempt to save worked. */
    get works() { return works },
    get loadProblem() { return loadProblem },
    save(s: Readonly<GameState>): boolean {
      if (!available) return false
      works = put(encode(s)) || put(encode({ ...s, listings: s.listings.map(l => ({ ...l, photo: null })) }))
      return works
    },
    load(): GameState | null {
      loadProblem = null
      let text: string | null = null
      try { text = backend!.getItem(SAVE_KEY) } catch { return null }
      if (text === null) return null
      const result = decode(text)
      if (result.ok) {
        // Keep what an older version wrote, in case going back is ever needed.
        const { version } = JSON.parse(text) as { version: number }
        if (version < result.state.version) try { backend!.setItem(`${SAVE_KEY}-v${version}`, text) } catch { /* no room for a spare */ }
        return result.state
      }
      loadProblem = result.reason
      try { backend!.setItem(`${SAVE_KEY}-broken`, text) } catch { /* nothing more we can do */ }
      return null
    },
    clear() { try { backend!.removeItem(SAVE_KEY) } catch { /* already gone */ } },
  }
}
export type SaveStorage = ReturnType<typeof createStorage>

export function exportFile(s: Readonly<GameState>): void {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([encode(s)], { type: 'application/json' }))
  a.download = `the-shed-day-${Math.floor(s.now / 1440) + 1}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
}

export async function importFile(file: File): Promise<GameState> {
  const result = decode(await file.text())
  if (result.ok) return result.state
  throw new Error(result.reason === 'newer' ? 'That save is from a newer version of the game.' : 'That file is not a save from this game.')
}
