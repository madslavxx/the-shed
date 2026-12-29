import { useEffect, useRef } from 'preact/hooks'

export function Pause(props: { onResume(): void; onQuit?(): void }) {
  const first = useRef<HTMLButtonElement>(null)
  useEffect(() => first.current?.focus(), [])
  return (
    <div class="cover pause">
      <h1 class="shout">Paused</h1>
      <button ref={first} class="btn" onClick={props.onResume}>Resume</button>
      {props.onQuit && <button class="btn plain" onClick={props.onQuit}>Save and quit to title</button>}
      <p class="hint">WASD to walk, Shift to run, mouse to look, E to use, F for a photo</p>
    </div>
  )
}
