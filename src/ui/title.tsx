import { useState } from 'preact/hooks'
import { Preferences } from '../computer/apps/settings'
import type { SettingsStore } from '../platform/settings'
import { clockOf } from '../rules/clock'
import { money } from '../rules/money'
import type { GameState } from '../rules/types'

export interface TitleProps {
  saved: Readonly<GameState> | null
  /** Whether this browser lets the game save. */
  saving: boolean
  problem: 'corrupt' | 'newer' | null
  settings: SettingsStore
  onPlay(): void
  onContinue(): void
}

/** The preferences in a box, for the title and pause screens. */
export const SettingsBox = ({ settings, onDone }: { settings: SettingsStore; onDone(): void }) => (
  <div class="box sm" role="dialog" aria-label="Settings"><Preferences settings={settings} /><div class="answers"><button class="btn" onClick={onDone}>Done</button></div></div>
)

export function Title({ saved, saving, problem, settings, onPlay, onContinue }: TitleProps) {
  const [page, setPage] = useState<'menu' | 'sure' | 'settings'>('menu')
  const where = saved && `Day ${clockOf(saved.now).day}, ${money(saved.cash)}`
  return (
    <div class="title">
      <h1 class="shout">The Shed</h1>
      {page === 'settings' ? <SettingsBox settings={settings} onDone={() => setPage('menu')} />
        : page === 'sure' ? <div class="box" role="alertdialog" aria-label="Start over?">
          Starting over erases your saved game ({where}).
          <div class="answers"><button class="btn" onClick={onPlay}>Start over</button><button class="btn plain" onClick={() => setPage('menu')}>Keep my game</button></div>
        </div>
        : <div class="menu">
          {saved && <div class="resume"><button class="btn" onClick={onContinue}>Continue</button><span class="label plain">{where}</span></div>}
          <button class={`btn${saved ? ' plain' : ''}`} onClick={() => (saved ? setPage('sure') : onPlay())}>Play</button>
          <button class="btn plain" onClick={() => setPage('settings')}>Settings</button>
        </div>}
      {!saving && <p class="label plain">This browser will not let the game save. You can still play, and export your game from Settings on the computer.</p>}
      {problem && <p class="label plain">{problem === 'corrupt' ? 'Your old save could not be read. A copy was kept in this browser.' : 'Your save is from a newer version of the game, so it cannot be opened here. A copy was kept.'}</p>}
    </div>
  )
}
