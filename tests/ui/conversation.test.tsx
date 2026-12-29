import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createConversation } from '../../src/ui/conversation'
import type { Tone } from '../../src/rules/types'
import { bare, Game, give, post, shed } from '../rules/helpers'

let root: HTMLElement
beforeEach(() => { root = document.body.appendChild(document.createElement('div')) })
afterEach(() => { root.remove(); vi.useRealTimers() })
const start = ({ drop = false, tone = 'honest' as Tone, seed = 1 } = {}) => {
  const s = bare(seed, true)
  const item = give(s, 'lamp', shed, 'junk')
  const game = new Game(s)
  game.dispatch(post(item.id, 2000, { tone })); s.listings[0]!.status = 'agreed'
  s.threads.push({ id: 't', listingId: s.listings[0]!.id, offer: 2000, agreed: 2000, slots: [], state: 'booked', unread: false, pending: null, trade: null, messages: [{ from: 'them', text: 'hi', at: 0 }], buyer: { id: 'b', name: 'Gary', kind: 'ordinary', max: 3000, patience: 2, look: 1 } })
  s.meetups.push({ id: 'm', threadId: 't', at: s.now, price: 2000, finalOffer: drop ? 1700 : null, state: drop ? 'talking' : 'waiting', warned: true, line: drop ? 'It is smaller in person. $17?' : '', place: 'shed', comes: true, extra: 0, heard: 0 })
  const ended = vi.fn(); const refused = vi.fn()
  const talk = createConversation(root, game, { ended, refused })
  return { s, game, talk, ended, refused, m: s.meetups[0]! }
}
const flush = () => new Promise(r => setTimeout(r, 5))
const buttons = () => [...root.querySelectorAll('button')]
const press = async (key: string) => { window.dispatchEvent(new KeyboardEvent('keydown', { key, code: `Digit${key}`, bubbles: true })); await flush() }

it('lets you listen to an oversharer until the story runs out', async () => {
  const { talk, s } = start(); s.threads[0]!.buyer.kind = 'oversharer'
  talk.open('m'); await flush()
  for (let i = 0; i < 3; i++) { expect(buttons()[1]!.textContent).toContain('Go on'); await press('2') }
  expect(root.textContent).not.toContain('Go on'); await press('1'); expect(s.reviews.at(-1)!.stars).toBe(5)
})
it('offers a trader a swap, not money', async () => {
  const { talk, s } = start(); s.threads[0]!.trade = { typeId: 'ham', condition: 'good' }; s.meetups[0]!.price = 0
  talk.open('m'); await flush()
  expect(buttons()[0]!.textContent).toContain('Swap for the whole ham'); expect(root.textContent).not.toContain('$'); await press('1')
  expect(s.items.map(i => i.typeId)).toEqual(['ham'])
})
it('shows the line and two choices when they are happy, usable with keys', async () => {
  const { talk, m, s, ended } = start()
  talk.open('m'); await flush()
  expect(root.textContent).toContain(m.line); expect(root.textContent).toContain('Gary')
  expect(buttons()).toHaveLength(2)
  await press('1')
  expect(s.cash).toBe(6317); expect(ended).toHaveBeenCalledOnce(); expect(root.textContent).toBe('')
})
it('shows three choices for a price drop, one of them explaining the flaw', async () => {
  const { talk } = start({ drop: true })
  talk.open('m'); await flush()
  expect(buttons()).toHaveLength(3)
  expect(root.textContent).toContain('$17'); expect(root.textContent).toContain('honks')
})
it.each([['2', 'refuse'], ['3', 'explain']])('key %s sends %s', async (key, choice) => {
  const { talk, game } = start({ drop: true }); const sent = vi.spyOn(game, 'dispatch')
  talk.open('m'); await flush(); await press(key)
  expect(sent).toHaveBeenCalledWith({ type: 'answer', meetupId: 'm', choice })
})
it('sends one answer per line even when clicked twice', async () => {
  const { talk, game, s } = start(); const sent = vi.spyOn(game, 'dispatch')
  talk.open('m'); await flush()
  const b = buttons()[0]!; b.click(); b.click(); await flush()
  expect(sent.mock.calls.filter(c => c[0].type === 'answer')).toHaveLength(1); expect(s.cash).toBe(6317)
})
it('shows their last words before ending when they walk off', async () => {
  for (let seed = 1; ; seed++) {
    const { talk, m, ended } = start({ tone: 'lying', seed })
    talk.open('m'); await flush()
    if (m.state !== 'refused') { root.replaceChildren(); root.remove(); root = document.body.appendChild(document.createElement('div')); continue }
    expect(root.textContent).toContain(m.line); expect(ended).not.toHaveBeenCalled()
    await press('1'); expect(ended).toHaveBeenCalledOnce(); expect(root.textContent).toBe('')
    break
  }
})
it('says why when there is nobody to talk to, and does not open', async () => {
  const { talk, s, refused } = start(); s.items = []
  expect(talk.open('m')).toBe(false); await flush()
  expect(refused).toHaveBeenCalledWith('Go and get it first.'); expect(root.textContent).toBe('')
})
it('ignores number keys when nobody is talking', async () => {
  const { game } = start(); const sent = vi.spyOn(game, 'dispatch')
  await press('1'); expect(sent).not.toHaveBeenCalled()
})

it('ignores number keys held with Ctrl, Alt or Cmd', async () => {
  const { talk, s } = start()
  talk.open('m'); await flush()
  for (const mod of ['ctrlKey', 'altKey', 'metaKey']) window.dispatchEvent(new KeyboardEvent('keydown', { key: '1', [mod]: true }))
  await flush(); expect(s.cash).toBe(4317)
})
it('says anything to anyone, and ends when an answer leads nowhere', async () => {
  const { talk, ended } = start()
  talk.say('Mom', 'Hello.', [['More', () => talk.say('Mom', 'Goodbye.', [['Bye', () => {}]])]]); await flush()
  await press('1'); expect(root.textContent).toContain('Goodbye.'); expect(ended).not.toHaveBeenCalled()
  await press('1'); expect(ended).toHaveBeenCalledOnce(); expect(root.textContent).toBe('')
})
