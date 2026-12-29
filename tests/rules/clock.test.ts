import { expect, it } from 'vitest'
import { clockOf } from '../../src/rules/clock'
import { Game, newGame } from '../../src/rules/game'

it('starts at 8:00 AM on Wednesday, day 1, with $43.17', () => {
  const s = newGame(1)
  expect(clockOf(s.now)).toMatchObject({ day: 1, weekday: 'Wednesday', label: '8:00 AM' })
  expect(s.cash).toBe(4317)
})

it.each([[0, '12:00 AM'], [720, '12:00 PM'], [785, '1:05 PM'], [1439, '11:59 PM']])('labels minute %i as %s', (m, label) => {
  expect(clockOf(m).label).toBe(label)
})

it('refuses sleep before 8 PM', () => {
  expect(new Game(newGame(1)).dispatch({ type: 'sleep' })).toEqual({ ok: false, reason: 'You are not tired. Just sad.' })
})

it('sleeps from 8 PM to 8 AM', () => {
  const g = new Game(newGame(1)); g.advance(720)
  expect(g.dispatch({ type: 'sleep' }).ok).toBe(true)
  expect(clockOf(g.state.now)).toMatchObject({ day: 2, label: '8:00 AM' })
})

it('passes out at 2 AM and wakes at 10 AM the same calendar day', () => {
  const g = new Game(newGame(1))
  const woke: unknown[] = []
  g.on(e => { if (e.type === 'dayStarted') woke.push(e) })
  g.advance(1080)
  expect(clockOf(g.state.now)).toMatchObject({ day: 2, label: '10:00 AM' })
  expect(woke).toEqual([{ type: 'dayStarted', day: 2, passedOut: true }])
})

it('sleeping after midnight wakes that morning, not the next', () => {
  const g = new Game(newGame(1)); g.advance(1020); g.dispatch({ type: 'sleep' })
  expect(clockOf(g.state.now)).toMatchObject({ day: 2, label: '8:00 AM' })
})
