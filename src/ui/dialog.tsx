import type { ComponentChildren } from 'preact'
import { useEffect, useRef } from 'preact/hooks'

/** A small box in front of the world with one or two answers. */
export function Dialog(props: { children: ComponentChildren; yes: string; no?: string; paper?: boolean; onYes(): void; onNo?(): void }) {
  const first = useRef<HTMLButtonElement>(null)
  useEffect(() => first.current?.focus(), [])
  return (
    <div class="cover">
      <div class={`box${props.paper ? ' paper' : ''}`} role="dialog" aria-modal="true">
        <div>{props.children}</div>
        <div class="answers">
          <button ref={first} class="btn" onClick={props.onYes}>{props.yes}</button>
          {props.no && <button class="btn plain" onClick={props.onNo}>{props.no}</button>}
        </div>
      </div>
    </div>
  )
}
