import { describe, expect, it } from 'vitest'
import { closeWin, focusWin, moveWin, openWin, resizeWin, toggleMax, toggleMin, type Win } from '../../src/computer/windows'

const desk = { w: 1000, h: 600 }
const open = (...ids: string[]) => ids.reduce<Win[]>((w, id) => openWin(w, { id, w: 400, h: 300 }, desk), [])
const get = (w: Win[], id: string) => w.find(x => x.id === id)!
const top = (w: Win[]) => w.reduce((a, b) => (b.z > a.z ? b : a)).id

it('opens each window on top, a little apart', () => {
  const w = open('a', 'b')
  expect(top(w)).toBe('b')
  expect([get(w, 'a').x, get(w, 'a').y]).not.toEqual([get(w, 'b').x, get(w, 'b').y])
})
it('brings a clicked window to the front', () => {
  expect(top(focusWin(open('a', 'b', 'c'), 'a'))).toBe('a')
})
it('opens an already open app by focusing it, not twice', () => {
  const w = openWin(toggleMin(open('a', 'b'), 'a'), { id: 'a', w: 400, h: 300 }, desk)
  expect(w).toHaveLength(2); expect(top(w)).toBe('a'); expect(get(w, 'a').min).toBe(false)
})
it('never lets a title bar be dragged off the desk', () => {
  for (const [x, y] of [[-5000, -5000], [5000, 5000], [NaN, 10]] as const) {
    const a = get(moveWin(open('a'), 'a', x, y, desk), 'a')
    expect(a.x + a.w).toBeGreaterThanOrEqual(80); expect(a.x).toBeLessThanOrEqual(desk.w - 80)
    expect(a.y).toBeGreaterThanOrEqual(0); expect(a.y).toBeLessThanOrEqual(desk.h - 34)
  }
})
it('restores size and place after maximise then restore', () => {
  const before = moveWin(open('a'), 'a', 123, 45, desk)
  const big = toggleMax(before, 'a')
  expect(get(big, 'a').max).toBe(true)
  expect(get(toggleMax(big, 'a'), 'a')).toMatchObject({ x: 123, y: 45, w: 400, h: 300, max: false })
})
it('will not resize below 260 x 180', () => {
  expect(get(resizeWin(open('a'), 'a', 10, 10, desk), 'a')).toMatchObject({ w: 260, h: 180 })
})
it('fits new windows on a small desk', () => {
  const a = openWin([], { id: 'a', w: 900, h: 900 }, { w: 700, h: 400 })[0]!
  expect(a.w).toBeLessThanOrEqual(700); expect(a.h).toBeLessThanOrEqual(400)
})
describe('closing', () => {
  it('removes only that window', () => { expect(closeWin(open('a', 'b'), 'a').map(w => w.id)).toEqual(['b']) })
})
