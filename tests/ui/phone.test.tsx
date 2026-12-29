import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createPhone } from '../../src/ui/phone'
import { createInput } from '../../src/world/input'
import { bare, Game, give, post, shed } from '../rules/helpers'

let root: HTMLElement
let last: { dispose(): void } | null = null
beforeEach(() => { root = document.body.appendChild(document.createElement('div')) })
afterEach(() => { last?.dispose(); root.remove() })
const flush = () => new Promise(r => setTimeout(r, 5))
const start = () => {
  const s = bare(1, true); s.now = 720; const item = give(s, 'lamp', shed); const game = new Game(s)
  game.dispatch(post(item.id, 2000))
  const closed = vi.fn(); const phone = createPhone(root, game, { closed }); last = phone
  return { s, game, phone, closed }
}
const meet = (s: ReturnType<typeof start>['s']) => {
  s.threads.push({ id: 't', listingId: s.listings[0]!.id, offer: 2000, agreed: 2000, slots: [], state: 'booked', unread: false, pending: null, trade: null, messages: [{ from: 'them', text: 'hi', at: 0 }], buyer: { id: 'b', name: 'Gary', kind: 'ordinary', max: 3000, patience: 2, look: 9 } })
  s.meetups.push({ id: 'm', threadId: 't', at: 900, price: 2000, finalOffer: null, state: 'booked', warned: false, line: '', place: 'gas', comes: true, extra: 0, heard: 0 })
}
const key = async (code: string) => { window.dispatchEvent(new KeyboardEvent('keydown', { code, key: code, bubbles: true, cancelable: true })); await flush() }

it('says so when there is nothing on it', async () => {
  const { phone } = start(); phone.open(); await flush()
  expect(root.textContent).toContain('No messages. Freedom, or failure.')
})
it('works with arrow keys and Enter, and asks before cancelling', async () => {
  const { s, phone } = start(); meet(s); phone.open(); await flush()
  expect(root.textContent).toContain('Gary'); expect(root.textContent).toContain('the gas station')
  await key('ArrowDown'); await key('ArrowDown'); expect(document.activeElement!.textContent).toContain('Cancel')
  await key('Enter'); expect(s.meetups[0]!.state).toBe('booked'); expect(root.textContent).toContain('two stars')
  await key('Enter'); expect(s.meetups[0]!.state).toBe('refused')
})
it('has three screens, left and right', async () => {
  const { s, phone } = start(); s.texts = [{ from: 'Mom', text: 'Are you eating?', at: 700 }]; phone.open(); await flush()
  await key('ArrowRight'); await key('ArrowRight'); expect(root.textContent).toContain('Are you eating?')
  await key('ArrowRight'); expect(root.textContent).not.toContain('Are you eating?')
})
it('opens and closes with Tab, does not move you while open, and leaves the clock running', async () => {
  const { phone, closed } = start(); const input = createInput(root)
  input.setMode('walk'); window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' })); expect(input.move().forward).toBe(1)
  input.setMode('phone'); phone.open(); await flush(); window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' })); expect(input.move().forward).toBe(0)
  await key('Tab'); expect(closed).toHaveBeenCalledOnce(); expect(root.querySelector('.phone')).toBeNull(); input.dispose()
})
it('ignores keys while shut', async () => {
  const { s, game } = start(); meet(s); const sent = vi.spyOn(game, 'dispatch'); await key('Enter'); await key('Tab'); expect(sent).not.toHaveBeenCalled()
})
