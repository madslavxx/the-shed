import { expect, it } from 'vitest'
import { Game, newGame } from '../../src/rules/game'
import { decode, encode } from '../../src/rules/save'
import { post } from './helpers'

const midGame = () => {
  const s = newGame(5); const g = new Game(s)
  const chair = s.items.find(i => i.typeId === 'chair3')!
  g.dispatch({ type: 'pickUp', itemId: chair.id })
  g.dispatch(post(chair.id, 2000))
  for (let i = 0; i < 40; i++) {
    g.advance(100)
    for (const t of s.threads) {
      g.dispatch({ type: 'reply', threadId: t.id, move: 'accept' })
      if (t.slots[0]) g.dispatch({ type: 'chooseSlot', threadId: t.id, at: t.slots[0] })
    }
  }
  return s
}

it('round-trips a mid-game state and continues identically', () => {
  const a = midGame()
  expect(a.threads.length).toBeGreaterThan(0)
  const loaded = decode(encode(a))
  if (!loaded.ok) throw new Error(loaded.reason)
  expect(loaded.state).toEqual(a)
  new Game(a).advance(1440); new Game(loaded.state).advance(1440)
  expect(loaded.state).toEqual(a)
})

const broken = (change: (s: any) => void) => { const s = JSON.parse(encode(midGame())); change(s); return JSON.stringify(s) }
it.each([
  ['text that is not JSON', '{"version":1,'], ['empty text', ''], ['null', 'null'], ['a list', '[]'], ['another file', '{"name":"x"}'],
  ['no cash', broken(s => { s.cash = null })], ['text cash', broken(s => { s.cash = '4317' })], ['a negative clock', broken(s => { s.now = -1 })],
  ['items that are not a list', broken(s => { s.items = {} })], ['an unknown item type', broken(s => { s.items[0].typeId = 'yacht' })],
  ['an item nowhere', broken(s => { delete s.items[0].where })], ['a thread without messages', broken(s => { s.threads[0].messages = [] })],
  ['a buyer without a maximum', broken(s => { s.threads[0].buyer.max = null })],
])('reports %s as corrupt', (_, text) => {
  expect(decode(text)).toEqual({ ok: false, reason: 'corrupt' })
})

it('reports a higher version as newer', () => {
  expect(decode(broken(s => { s.version = 2 }))).toEqual({ ok: false, reason: 'newer' })
})
