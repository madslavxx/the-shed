import { readdirSync, readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { DAY, RENT_FIRST } from '../../src/rules/clock'
import { canRentApartment, charge, nextRent, powerOff, takeIn } from '../../src/rules/debt'
import { netWorth } from '../../src/rules/worth'
import { bare, ctxOf, Game, toFriday } from './helpers'

const quiet = (cash: number) => { const s = bare(); s.cash = cash; return s }

it('takes $25 on the first Friday at 6 PM and $50 on the second, once each', () => {
  const s = quiet(10_000); const g = new Game(s)
  s.now = RENT_FIRST - 2
  g.advance(1); expect(s.cash).toBe(10_000)
  g.advance(1); expect(s.cash).toBe(7500)
  s.now += 7 * DAY - 1; expect(s.cash).toBe(7500)
  g.advance(1); expect(s.cash).toBe(2500)
  expect(nextRent(s)).toEqual({ at: RENT_FIRST + 14 * DAY, amount: 7500 })
})
it('still takes it when you sleep or pass out through the week', () => {
  const s = quiet(10_000); s.now = RENT_FIRST + 200; s.rentsTaken = 0
  new Game(s).dispatch({ type: 'sleep', force: true })
  expect(s.cash).toBe(7500); expect(s.rentsTaken).toBe(1)
})
it('covers what it can and writes the rest on the fridge', () => {
  const s = quiet(1000); toFriday(s)
  expect(s.cash).toBe(0); expect(s.owed).toBe(1500); expect(s.owedSince).toBe(RENT_FIRST)
  expect(s.fridge.at(-1)).toMatchObject({ amount: 1500 })
})
it('leaves nothing owed when cash is exactly the rent', () => {
  const s = quiet(2500); toFriday(s)
  expect([s.cash, s.owed, s.owedSince, s.fridge]).toEqual([0, 0, null, []])
})
it('sends half of all income to the debt until it is gone, and no more', () => {
  const s = quiet(0); s.owed = 1500; s.owedSince = 1; const c = ctxOf(s)
  takeIn(c, 1001); expect([s.cash, s.owed]).toEqual([501, 1000])
  takeIn(c, 10_001); expect([s.cash, s.owed, s.owedSince]).toEqual([501 + 9001, 0, null])
  expect(c.seen.map(e => e.type)).toContain('debtCleared')
  takeIn(c, 100); expect(s.cash).toBe(9602)
})
it('refuses to pay more than you have or nonsense, and caps a payment at what you owe', () => {
  const s = quiet(5000); s.owed = 1500; s.owedSince = 1; const g = new Game(s)
  s.cash = 1000; expect(g.dispatch({ type: 'payDebt', amount: 1200 }).ok).toBe(false); s.cash = 5000
  for (const amount of [0, -5, 1.5, NaN]) expect(g.dispatch({ type: 'payDebt', amount }).ok).toBe(false)
  expect(g.dispatch({ type: 'payDebt', amount: 4000 }).ok).toBe(true)
  expect([s.cash, s.owed]).toEqual([3500, 0])
  expect(g.dispatch({ type: 'payDebt', amount: 100 }).ok).toBe(false)
})
it('unplugs 5 to 8 PM from the day after the debt began until it is cleared', () => {
  const s = quiet(0); toFriday(s)
  const at = (day: number, h: number, m = 0) => { s.now = (day - 1) * DAY + h * 60 + m; return powerOff(s) }
  expect([at(3, 18, 30), at(4, 16, 59), at(4, 17), at(4, 19, 59), at(4, 20), at(5, 18)]).toEqual([false, false, true, true, false, true])
  s.owed = 0; s.owedSince = null; expect(at(5, 18)).toBe(false)
})
it('blocks the apartment while anything is owed', () => {
  const s = quiet(300_000); expect(canRentApartment(s)).toBe(true)
  s.owed = 1; expect(canRentApartment(s)).toBe(false)
  s.owed = 0; s.cash--; expect(canRentApartment(s)).toBe(false)
})
it('counts debt against net worth', () => {
  const s = quiet(1000); s.owed = 2500; expect(netWorth(s).total).toBe(-1500)
})
it('adds to a debt without moving when it began', () => {
  const s = quiet(0); const c = ctxOf(s); charge(c, 500, 'a'); const since = s.owedSince
  s.now += 5000; charge(c, 700, 'b'); expect([s.owed, s.owedSince]).toEqual([1200, since])
})
it('changes cash in one place only, so debt can never be skipped', () => {
  const files = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter(f => /\.tsx?$/.test(f))
  const touching = files.filter(f => /\bcash\s*([+-]=|=[^=>])/.test(readFileSync(`src/${f}`, 'utf8'))).map(f => f.replaceAll('\\', '/'))
  expect(touching).toEqual(['rules/debt.ts'])
})
