import { expect, it, vi } from 'vitest'
import { Game, newGame } from '../../src/rules/game'
import { Rng } from '../../src/rules/rng'

it('gives the same result however the time is sliced', () => {
  const a = new Game(newGame(7))
  const b = new Game(newGame(7))
  a.advance(700)
  for (let i = 0; i < 1400; i++) b.advance(0.5)
  expect(b.state).toEqual(a.state)
})

it('stops telling a listener that unsubscribed', () => {
  const g = new Game(newGame(1))
  const cb = vi.fn()
  const off = g.on(cb)
  g.advance(1); off(); g.advance(1)
  expect(cb).toHaveBeenCalledTimes(1)
})

it('continues the same random sequence from the saved number', () => {
  const s = newGame(9)
  const first = new Rng(s)
  first.next()
  const copy = structuredClone(s)
  expect(new Rng(copy).next()).toBe(first.next())
})

it('keeps random whole numbers inside both ends', () => {
  const r = new Rng(newGame(2))
  const seen = new Set(Array.from({ length: 500 }, () => r.int(1, 3)))
  expect([...seen].sort()).toEqual([1, 2, 3])
})

it('says when an action changed something, and not when it was refused', () => {
  const g = new Game(newGame(1))
  const seen: string[] = []
  g.on(e => seen.push(e.type))
  g.dispatch({ type: 'sleep' }); expect(seen).toEqual([])
  g.dispatch({ type: 'flag', name: 'x' }); expect(seen).toEqual(['changed'])
})
