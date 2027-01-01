import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import { nameOf } from '../../../content/itemTypes'
import { drivewayName } from '../../../content/places'
import { clockOf, whenLabel } from '../../../rules/clock'
import { parsePrice } from '../../../rules/listings'
import { money } from '../../../rules/money'
import type { Purchase } from '../../../rules/types'
import { Over, type PageProps, Picture, Problem } from './parts'

/** Haggling the other way round: you are the stranger. */
export function SellerChat({ ctx, deps, go, p }: PageProps & { p: Purchase }) {
  const [price, setPrice] = useState('')
  const [problem, setProblem] = useState('')
  const root = useRef<HTMLDivElement>(null)
  const log = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => { if (p.unread && !root.current!.closest('[inert]')) ctx.game.dispatch({ type: 'readSeller', purchaseId: p.id }) })
  useLayoutEffect(() => { log.current!.scrollTop = log.current!.scrollHeight }, [p.messages.length, p.pending, p.state])
  const send = (move: 'raise' | 'agree' | 'drop', offer?: number) => {
    const r = ctx.game.dispatch({ type: 'answerSeller', purchaseId: p.id, move, offer })
    setProblem(r.ok ? '' : r.reason)
    if (r.ok) setPrice('')
  }
  const { now } = ctx.game.state
  return (
    <div class="chat" ref={root}>
      <header><Picture image={deps.pictureOf(p.typeId)} title="" /><div><b>{p.seller}</b> is selling<br />{p.title}{p.state === 'open' && `, ${money(p.asking)}`}</div></header>
      <div class="log" ref={log} aria-live="polite">
        {p.messages.map((m, i) => <p key={i} class={m.from}>{m.text}<small>{clockOf(m.at).label}</small></p>)}
        {p.pending && <p class="them typing">typing<i>.</i><i>.</i><i>.</i></p>}
      </div>
      <footer>
        {problem && <Problem>{problem}</Problem>}
        {p.state === 'open' && !p.pending && <form class="replies" noValidate onSubmit={e => { e.preventDefault(); const n = parsePrice(price); if (n === null) setProblem('Enter a price like 40 or 39.99.'); else send('raise', n) }}>
          <button class="go" type="button" onClick={() => send('agree')}>Agree to {money(p.asking)}</button>
          <span class="money">$<input name="offer" aria-label="Your offer" inputMode="decimal" autocomplete="off" value={price} onInput={e => setPrice(e.currentTarget.value)} /></span>
          <button type="submit">Offer</button>
          <button type="button" onClick={() => send('drop')}>Never mind</button>
        </form>}
        {p.state === 'agreed' && <p class="tip">The {nameOf(p.typeId)} is in {drivewayName(p.driveway)} as you walk to town. Bring {money(p.offer)}, before {whenLabel(now, p.until ?? now)}.</p>}
        {p.state === 'collected' && <Over ctx={ctx} go={go} id={p.id}>You bought it. No refunds. There is no one to ask.</Over>}
        {(p.state === 'dead' || p.state === 'walked') && <Over ctx={ctx} go={go} id={p.id}>This conversation is over.</Over>}
      </footer>
    </div>
  )
}
