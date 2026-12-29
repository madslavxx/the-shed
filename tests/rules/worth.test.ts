import { expect, it } from 'vitest'
import { GURU_ADS } from '../../src/content/guru'
import { Game, newGame } from '../../src/rules/game'
import { goalProgress, netWorth, nextPopup } from '../../src/rules/worth'
import { bare, give, shed } from './helpers'

it('counts stock at what you paid, so free finds are worth $0', () => {
  const s = bare()
  give(s, 'bench', shed)
  expect(netWorth(s)).toEqual({ cash: 4317, stock: 0, coming: 0, owed: 0, total: 4317 })
  give(s, 'lamp', { at: 'pockets' }).paid = 1500
  give(s, 'lamp', { at: 'curb', spot: 0 }).paid = 900
  expect(netWorth(s)).toEqual({ cash: 4317, stock: 1500, coming: 0, owed: 0, total: 5817 })
})
it('adds one graph point per day, however the night goes', () => {
  const g = new Game(newGame(1))
  expect(g.state.worth).toEqual([{ day: 1, total: 4317 }])
  g.advance(725); g.dispatch({ type: 'sleep', force: true })
  g.advance(18 * 60 + 10)
  expect(g.state.worth.map(w => w.day)).toEqual([1, 2, 3])
})
it('shows progress to the $3,000 apartment, capped at 100%', () => {
  const s = bare()
  s.cash = 150_000; expect(goalProgress(s)).toBe(0.5)
  s.cash = 900_000; expect(goalProgress(s)).toBe(1)
})
it('shows the first guru pop-up after the first sale, then at most one per game day', () => {
  const s = newGame(1); const g = new Game(s)
  expect(nextPopup(s)).toBeNull()
  s.stats.sold = 1
  const first = nextPopup(s)!
  expect(GURU_ADS[first.index]!.title).toBe('I made $9,412 while you read this')
  g.dispatch({ type: 'flag', name: first.flag })
  expect(nextPopup(s)).toBeNull()
  s.now += 1440
  const second = nextPopup(s)!
  expect(second.index).toBe(1)
  for (let day = 0; day < 20; day++) { const p = nextPopup(s)!; expect(GURU_ADS[p.index]).toBeDefined(); g.dispatch({ type: 'flag', name: p.flag }); s.now += 1440 }
})
it('has twelve different adverts', () => { expect(new Set(GURU_ADS.map(a => a.title)).size).toBe(12) })

it('can swap in another game while everything keeps listening', () => {
  const g = new Game(newGame(1)); const seen: string[] = []
  g.on(e => seen.push(e.type))
  const other = newGame(2); other.cash = 99
  g.load(other)
  expect(seen).toEqual(['loaded']); expect(g.state.cash).toBe(99)
  g.advance(3); expect(other.now).toBe(483)
})
it('has Chad sell you dropshipping only once you can do it', () => {
  const s = newGame(1); s.stats.sold = 1; const seen = (n: number) => { const all: number[] = []; for (let i = 0; i < n; i++) { const p = nextPopup(s)!; all.push(p.index); s.flags[p.flag] = true; s.now += 1440 } return all }
  expect(Math.max(...seen(9))).toBeLessThan(8); s.flags.openedBox = true; s.stats.earned = 15_000; const after = seen(10)
  expect(new Set(after.filter(i => i >= 8))).toEqual(new Set([8, 9, 10, 11])); expect(after.some(i => i < 8)).toBe(true); expect(GURU_ADS).toHaveLength(12)
})
