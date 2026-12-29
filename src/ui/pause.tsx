import { useEffect, useRef, useState } from 'preact/hooks'
import type { SettingsStore } from '../platform/settings'
import { SettingsBox } from './title'

export function Pause(props: { onResume(): void; onQuit?(): void; settings?: SettingsStore }) {
  const first = useRef<HTMLButtonElement>(null)
  useEffect(() => first.current?.focus(), [])
  const [settings, setSettings] = useState(false)
  if (settings) return <div class="cover pause"><SettingsBox settings={props.settings!} onDone={() => setSettings(false)} /></div>
  return (
    <div class="cover pause">
      <h1 class="shout">Paused</h1>
      <button ref={first} class="btn" onClick={props.onResume}>Resume</button>
      {props.settings && <button class="btn plain" onClick={() => setSettings(true)}>Settings</button>}
      {props.onQuit && <button class="btn plain" onClick={props.onQuit}>Save and quit to title</button>}
      <p class="hint">WASD to walk, Shift to run, mouse to look, E to use, F for a photo</p>
    </div>
  )
}
