import '../small.css'
import { useState } from 'preact/hooks'
import type { SettingsStore } from '../../../platform/settings'
import { exportFile, importFile } from '../../../platform/storage'
import type { GameState } from '../../../rules/types'
import { mountApp } from '../../appRoot'
import type { AppContext, AppDefinition } from '../../registry'

export interface SettingsDeps {
  settings: SettingsStore
  /** Whether the game is managing to save. */
  saving(): boolean
  newGame(): void
  loaded(s: GameState): void
}

/** The controls for sound, mouse and picture. Also shown on the title and pause screens. */
export function Preferences({ settings }: { settings: SettingsStore }) {
  const [v, setV] = useState(settings.get())
  const set = (change: Partial<typeof v>) => { settings.set(change); setV(settings.get()) }
  return (
    <>
      <label>Sound effects<input type="range" name="effects" min="0" max="1" step="0.05" value={v.effects} onInput={e => set({ effects: Number(e.currentTarget.value) })} /><span>{Math.round(v.effects * 100)}%</span></label>
      <label>Mouse speed<input type="range" name="mouseSpeed" min="0.2" max="3" step="0.1" value={v.mouseSpeed} onInput={e => set({ mouseSpeed: Number(e.currentTarget.value) })} /><span>{v.mouseSpeed.toFixed(1)}</span></label>
      <div class="choices" role="radiogroup" aria-label="Picture quality"><span>Picture</span>
        {([['low', 'Fast'], ['medium', 'Medium'], ['high', 'Sharp']] as const).map(([q, label]) => (
          <label key={q}><input type="radio" name="quality" value={q} checked={v.quality === q} onClick={() => set({ quality: q })} />{label}</label>
        ))}
      </div>
    </>
  )
}

function View({ ctx, deps }: { ctx: AppContext; deps: SettingsDeps }) {
  const [sure, setSure] = useState(false)
  const [said, setSaid] = useState('')
  const load = async (input: HTMLInputElement) => {
    const file = input.files?.[0]
    if (!file) return
    try {
      const s = await importFile(file)
      deps.loaded(s)
      // This window belonged to the last game, so it is gone by now.
      ctx.os.notify({ title: 'Loaded', text: 'You are now that person.' })
    } catch (e) { setSaid((e as Error).message) }
    try { input.value = '' } catch { /* some browsers refuse */ }
  }
  return (
    <div class="sm">
      <Preferences settings={deps.settings} />
      <h2>Your game</h2>
      <p>{deps.saving() ? 'Saved in this browser by itself. Keep a file too if you would be sad to lose it.' : 'This browser will not let the game save. Export a file before you close the tab.'}</p>
      <div class="row">
        <button onClick={() => { exportFile(ctx.game.state); setSaid('Saved to a file.') }}>Export to a file</button>
        <span class="file">Import a file<input type="file" accept=".json,application/json" aria-label="Import a file" onChange={e => void load(e.currentTarget)} /></span>
        {!sure && <button onClick={() => setSure(true)}>New game</button>}
      </div>
      {sure && <div class="said" role="alert"><p>This erases the game you are playing.</p><div class="row">
        <button class="danger" onClick={() => { setSure(false); deps.newGame() }}>Erase it and start over</button><button onClick={() => setSure(false)}>Cancel</button></div></div>}
      {said && <div class="said" role="status">{said}</div>}
    </div>
  )
}

export const createSettingsApp = (deps: SettingsDeps): AppDefinition => ({
  id: 'settings', name: 'Settings', icon: '⚙️', color: '#d9d3ee', size: { w: 520, h: 420 }, showIcon: true,
  unlocked: () => true,
  mount: (root, ctx) => mountApp(root, ctx, () => <View ctx={ctx} deps={deps} />).stop,
})
