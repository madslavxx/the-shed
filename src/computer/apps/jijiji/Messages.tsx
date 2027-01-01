import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import { itemType, nameOf } from '../../../content/itemTypes'
import { PLACES } from '../../../content/places'
import { clockOf, whenLabel } from '../../../rules/clock'
import { placeFor } from '../../../rules/haggle'
import { finished, inInbox } from '../../../rules/inbox'
import { parsePrice } from '../../../rules/listings'
import { money } from '../../../rules/money'
import type { GameState, Thread } from '../../../rules/types'
import { Over, type PageProps, Picture, Problem } from './parts'
import { SellerChat } from './SellerChat'

const listingOf = (s: Readonly<GameState>, t: Thread) => s.listings.find(l => l.id === t.listingId)

function Chat({ ctx, deps, go, t }: PageProps & { t: Thread }) {
  const [countering, setCountering] = useState(false)
  const [price, setPrice] = useState('')
  const [problem, setProblem] = useState('')
  const root = useRef<HTMLDivElement>(null)
  const log = useRef<HTMLDivElement>(null)
  const { state } = ctx.game
  const listing = listingOf(state, t)
  const item = state.items.find(i => i.id === listing?.itemId)

  // Only counts as read when someone is at the computer to read it.
  useLayoutEffect(() => { if (t.unread && !root.current!.closest('[inert]')) ctx.game.dispatch({ type: 'read', threadId: t.id }) })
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
  const place = item ? placeFor(state, item) : 'shed'
  const swap = t.trade && itemType(t.trade.typeId)
  return (
    <div class="chat" ref={root}>
      <header><Picture image={listing?.photo ?? null} title="" /><div><b>{t.buyer.name}</b><br />{listing?.title}, {money(listing?.price ?? 0)}</div>
        {t.trade && swap && <div class="swap"><Picture image={deps.pictureOf(swap.id)} title="" /><div>No money. They offer:<br /><b>{swap.name}</b></div></div>}
      </header>
      <div class="log" ref={log} aria-live="polite">
        {t.messages.map((m, i) => <p key={i} class={m.from}>{m.text}<small>{clockOf(m.at).label}</small></p>)}
        {t.pending && <p class="them typing">typing<i>.</i><i>.</i><i>.</i></p>}
      </div>
      <footer>
        {problem && <Problem>{problem}</Problem>}
        {t.state === 'open' && !t.pending && !countering && <div class="replies">
          <button class="go" onClick={() => send('accept')}>{t.trade ? `Swap for the ${nameOf(t.trade.typeId)}` : `Accept ${money(t.offer)}`}</button>
          {!t.trade && <button onClick={() => send('hold')}>Hold firm</button>}
          <button onClick={() => { setProblem(''); setCountering(true) }}>{t.trade ? 'Ask for money' : 'Counter'}</button>
          <button onClick={() => send('ignore')}>Ignore</button>
        </div>}
        {t.state === 'open' && !t.pending && countering && <form class="replies" onSubmit={counter} noValidate>
          <span class="money">$<input name="counter" aria-label="Your price" inputMode="decimal" autocomplete="off" value={price} onInput={e => setPrice(e.currentTarget.value)} ref={el => { if (el && !el.dataset.met) { el.dataset.met = '1'; el.focus() } }} /></span>
          <button class="go" type="submit">Send</button><button type="button" onClick={() => { setCountering(false); setProblem('') }}>Cancel</button>
        </form>}
        {t.state === 'scheduling' && <div class="replies"><span>{place === 'gas' ? 'Meet at the gas station:' : 'They can come to your shed:'}</span>
          {t.slots.map(at => <button key={at} class="go" disabled={at <= state.now} onClick={() => { const r = ctx.game.dispatch({ type: 'chooseSlot', threadId: t.id, at }); setProblem(r.ok ? '' : r.reason) }}>{whenLabel(state.now, at)}</button>)}
        </div>}
        {t.state === 'booked' && booked && <p class="tip">{booked.state === 'booked'
          ? `${booked.place === 'gas' ? `Meet ${t.buyer.name} at the gas station` : `${t.buyer.name} is coming to the shed`} ${whenLabel(state.now, booked.at)}. They will have ${t.trade ? `a ${nameOf(t.trade.typeId)}` : money(booked.price)} for the ${item ? nameOf(item.typeId) : 'thing'}.`
          : booked.place === 'gas' ? `${t.buyer.name} is waiting at ${PLACES.gas.name}. Go!` : `${t.buyer.name} is outside the shed. Go!`}</p>}
        {t.state === 'dead' && <Over ctx={ctx} go={go} id={t.id}>This conversation is over.</Over>}
      </footer>
    </div>
  )
}

export function Messages({ ctx, deps, go, id }: PageProps & { id: string | undefined }) {
  const { state } = ctx.game
  const threads = [
    ...state.threads.filter(inInbox).map(t => ({ id: t.id, name: t.buyer.name, unread: t.unread, dead: finished(t), last: t.messages.at(-1)! })),
    ...state.purchases.filter(inInbox).map(p => ({ id: p.id, name: `${p.seller}, selling`, unread: p.unread, dead: finished(p), last: p.messages.at(-1)! })),
  ].sort((a, b) => b.last.at - a.last.at)
  const open = state.threads.find(t => t.id === id)
  const buying = state.purchases.find(p => p.id === id)
  const old = threads.filter(t => t.dead)
  const clear = () => { if (ctx.game.dispatch({ type: 'clearChats' }).ok && old.some(t => t.id === id)) go('messages') }
  if (!threads.length) return <p class="empty">{state.threads.length + state.purchases.length ? 'Your inbox is empty. Enjoy it. They know where you are.' : 'No messages. Post an ad and strangers will come.'}</p>
  return (
    <div class="messages">
      <nav aria-label="Conversations">
        {old.length > 0 && <div class="clear"><button onClick={clear}>Clear {old.length} finished</button></div>}
        {threads.map(t => (
          <button key={t.id} class={`${t.id === id ? 'on' : ''}${t.unread ? ' unread' : ''}${t.dead ? ' dead' : ''}`} onClick={() => go('messages', t.id)}>
            <b>{t.name}</b> <small>{clockOf(t.last.at).label}</small><span>{t.last.text}</span>
          </button>
        ))}
      </nav>
      {open ? <Chat key={open.id} ctx={ctx} deps={deps} go={go} t={open} /> : buying ? <SellerChat key={buying.id} ctx={ctx} deps={deps} go={go} p={buying} /> : <p class="empty">Pick someone to disappoint.</p>}
    </div>
  )
}
