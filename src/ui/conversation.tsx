import { render } from 'preact'
import { itemType, nameOf } from '../content/itemTypes'
import type { Game } from '../rules/game'
import { canListen, dealOf } from '../rules/meetups'
import { money } from '../rules/money'
import type { Action } from '../rules/types'

type Choice = Extract<Action, { type: 'answer' }>['choice']
interface Option { label: string; pick(): void }

function Talk({ name, line, options }: { name: string; line: string; options: Option[] }) {
  return (
    <div class="talk">
      <div class="speech" role="status"><b>{name}</b><p>{line}</p></div>
      <div class="replies">
        {options.map((o, i) => <button key={o.label} class="btn" onClick={o.pick}><kbd>{i + 1}</kbd>{o.label}</button>)}
      </div>
    </div>
  )
}

/** Haggling to someone's face. The rules decide what they say; this shows it and passes on your answer. */
export function createConversation(root: HTMLElement, game: Game, on: { ended(): void; refused(reason: string): void }) {
  const el = root.appendChild(document.createElement('div'))
  let options: Option[] = []

  const close = () => { options = []; render(null, el) }
  const show = (name: string, line: string, list: [string, () => void][]) => {
    // Whatever is on screen can be answered once.
    let answered = false
    options = list.map(([label, act]) => ({ label, pick() { if (answered) return; answered = true; act() } }))
    render(<Talk name={name} line={line} options={options} />, el)
  }
  const end = () => { close(); on.ended() }

  const present = (meetupId: string) => {
    const d = dealOf(game.state, meetupId)
    if (!d) { end(); return }
    const { m, t: { buyer } } = d
    if (m.state !== 'talking') { show(buyer.name, m.line, [[m.state === 'sold' ? 'Nice doing business' : 'Bye, then', end]]); return }
    const answer = (choice: Choice) => () => {
      const before = m.line
      game.dispatch({ type: 'answer', meetupId, choice })
      // They only get a last word if they had something new to say.
      if (m.line === before) end()
      else present(meetupId)
    }
    if (m.finalOffer === null) show(buyer.name, m.line, [
      [d.t.trade ? `Swap for the ${nameOf(d.t.trade.typeId)}` : `Take the ${money(m.price)}`, answer('accept')],
      ...(canListen(d) ? [['“Go on...”', answer('listen')] as [string, () => void]] : []),
      ['Keep it. Call it off', answer('refuse')],
    ])
    else show(buyer.name, m.line, [
      [`Fine, ${money(m.finalOffer)}`, answer('accept')],
      [`No. We agreed on ${money(m.price)}`, answer('refuse')],
      [`“${d.item ? itemType(d.item.typeId).flaw : 'It has a story.'}”`, answer('explain')],
    ])
  }

  const key = (e: KeyboardEvent) => {
    if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || !options.length) return
    options[Number(e.key) - 1]?.pick()
  }
  window.addEventListener('keydown', key)
  const stop = game.on(e => { if (e.type === 'loaded') close() })

  return {
    /** Starts talking, or carries on after a reload. False if there is nobody to talk to. */
    open(meetupId: string): boolean {
      if (dealOf(game.state, meetupId)?.m.state !== 'talking') {
        const result = game.dispatch({ type: 'talk', meetupId })
        if (!result.ok) { on.refused(result.reason); return false }
      }
      present(meetupId)
      return true
    },
    /** For everyone who is not a buyer. An answer that says nothing new ends the conversation. */
    say(name: string, line: string, list: [label: string, act: () => void][]): void {
      show(name, line, list.map(([label, act]) => [label, () => { const mine = options; act(); if (options === mine) end() }]))
    },
    dispose() { window.removeEventListener('keydown', key); stop(); close(); el.remove() },
  }
}
