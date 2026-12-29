import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { itemType } from '../../../content/itemTypes'
import { clockOf, whenLabel } from '../../../rules/clock'
import { parsePrice } from '../../../rules/listings'
import { money } from '../../../rules/money'
import type { GameState, Thread } from '../../../rules/types'
import { type PageProps, Picture, Problem } from './parts'

const listingOf = (s: Readonly<GameState>, t: Thread) => s.listings.find(l => l.id === t.listingId)

function Chat({ ctx, t }: Pick<PageProps, 'ctx'> & { t: Thread }) {
  const [countering, setCountering] = useState(false)
  const [price, setPrice] = useState('')
  const [problem, setProblem] = useState('')
  const root = useRef<HTMLDivElement>(null)
  const log = useRef<HTMLDivElement>(null)
  const { state } = ctx.game
  const listing = listingOf(state, t)
  const item = state.items.find(i => i.id === listing?.itemId)

  // Only counts as read when someone is at the computer to read it.
  useEffect(() => { if (t.unread && !root.current!.closest('[inert]')) ctx.game.dispatch({ type: 'read', threadId: t.id }) })
  useLayoutEffect(() => { log.current!.scrollTop = log.current!.scrollHeight }, [t.messages.length, t.pending, t.state])

  const send = (move: 'accept' | 'hold' | 'ignore' | 'counter', amount?: number) => {
    const r = ctx.game.dispatch({ type: 'reply', threadId: t.id, move, price: amount })
    setProblem(r.ok ? '' : r.reason)
    if (r.ok) { setCountering(false); setPrice('') }
  }
  const counter = (e: Event) => {
    e.preventDefault()
    const amount = parsePrice(price)
    if (amount === null) setProblem('Enter a price like 40 or 39.99.')
    else send('counter', amount)
  }
  const booked = state.meetups.find(m => m.threadId === t.id && (m.state === 'booked' || m.state === 'waiting' || m.state === 'talking'))
  return (
    <div class="chat" ref={root}>
      <header><Picture image={listing?.photo ?? null} title="" /><div><b>{t.buyer.name}</b><br />{listing?.title}, {money(listing?.price ?? 0)}</div></header>
      <div class="log" ref={log} aria-live="polite">
        {t.messages.map((m, i) => <p key={i} class={m.from}>{m.text}<small>{clockOf(m.at).label}</small></p>)}
        {t.pending && <p class="them typing">typing<i>.</i><i>.</i><i>.</i></p>}
      </div>
      <footer>
        {problem && <Problem>{problem}</Problem>}
        {t.state === 'open' && !t.pending && !countering && <div class="replies">
          <button class="go" onClick={() => send('accept')}>Accept {money(t.offer)}</button>
          <button onClick={() => send('hold')}>Hold firm</button>
          <button onClick={() => { setProblem(''); setCountering(true) }}>Counter</button>
          <button onClick={() => send('ignore')}>Ignore</button>
        </div>}
        {t.state === 'open' && !t.pending && countering && <form class="replies" onSubmit={counter} noValidate>
          <span class="money">$<input name="counter" aria-label="Your price" inputMode="decimal" autocomplete="off" value={price} onInput={e => setPrice(e.currentTarget.value)} ref={el => { if (el && !el.dataset.met) { el.dataset.met = '1'; el.focus() } }} /></span>
          <button class="go" type="submit">Send</button><button type="button" onClick={() => { setCountering(false); setProblem('') }}>Cancel</button>
        </form>}
        {t.state === 'scheduling' && <div class="replies"><span>They can come by:</span>
          {t.slots.map(at => <button key={at} class="go" disabled={at <= state.now} onClick={() => { const r = ctx.game.dispatch({ type: 'chooseSlot', threadId: t.id, at }); setProblem(r.ok ? '' : r.reason) }}>{whenLabel(state.now, at)}</button>)}
        </div>}
        {t.state === 'booked' && booked && <p class="tip">{booked.state === 'booked'
          ? `${t.buyer.name} is coming to the shed ${whenLabel(state.now, booked.at)} with ${money(booked.price)} for the ${item ? itemType(item.typeId).name : 'thing'}.`
          : `${t.buyer.name} is outside the shed. Go!`}</p>}
        {t.state === 'dead' && <p class="tip">This conversation is over.</p>}
      </footer>
    </div>
  )
}

export function Messages({ ctx, go, id }: PageProps & { id: string | undefined }) {
  const { state } = ctx.game
  const threads = [...state.threads].sort((a, b) => b.messages.at(-1)!.at - a.messages.at(-1)!.at)
  const open = threads.find(t => t.id === id)
  if (!threads.length) return <p class="empty">No messages. Post an ad and strangers will come.</p>
  return (
    <div class="messages">
      <nav aria-label="Conversations">
        {threads.map(t => (
          <button key={t.id} class={`${t.id === id ? 'on' : ''}${t.unread ? ' unread' : ''}${t.state === 'dead' ? ' dead' : ''}`} onClick={() => go('messages', t.id)}>
            <b>{t.buyer.name}</b> <small>{clockOf(t.messages.at(-1)!.at).label}</small><span>{t.messages.at(-1)!.text}</span>
          </button>
        ))}
      </nav>
      {open ? <Chat key={open.id} ctx={ctx} t={open} /> : <p class="empty">Pick someone to disappoint.</p>}
    </div>
  )
}
