import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createInput, type Input } from '../../src/world/input'

let input: Input
let el: HTMLElement
let captured: Element | null
beforeEach(() => {
  captured = null
  el = document.body.appendChild(document.createElement('div'))
  el.requestPointerLock = vi.fn(async () => { captured = el; document.dispatchEvent(new Event('pointerlockchange')) }) as never
  document.exitPointerLock = vi.fn(() => { captured = null; document.dispatchEvent(new Event('pointerlockchange')) })
  Object.defineProperty(document, 'pointerLockElement', { configurable: true, get: () => captured })
  input = createInput(el)
})
afterEach(() => { input.dispose(); document.body.innerHTML = ''; vi.useRealTimers() })
const key = (code: string, target: EventTarget = window, type = 'keydown') =>
  target.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true }))

it('reads WASD and shift', () => {
  input.setMode('walk'); key('KeyW'); key('KeyD'); key('ShiftLeft')
  expect(input.move()).toEqual({ forward: 1, right: 1, run: true })
  key('KeyW', window, 'keyup')
  expect(input.move().forward).toBe(0)
})

it('ignores movement keys while typing in a field', () => {
  input.setMode('walk')
  const field = document.body.appendChild(document.createElement('input'))
  field.focus(); key('KeyW', field)
  expect(input.move().forward).toBe(0)
})

it('does not move outside walking and photo modes', () => {
  input.setMode('computer'); key('KeyW')
  expect(input.move().forward).toBe(0)
})

it('drops held keys when the window loses focus', () => {
  input.setMode('walk'); key('KeyW')
  window.dispatchEvent(new Event('blur'))
  expect(input.move().forward).toBe(0)
})

it('pauses when mouse capture is lost while walking', async () => {
  input.setMode('walk'); await Promise.resolve()
  captured = null; document.dispatchEvent(new Event('pointerlockchange'))
  expect(input.mode).toBe('paused')
})

it('does not pause when the game itself lets go of the mouse', async () => {
  input.setMode('walk'); await Promise.resolve()
  input.setMode('computer')
  expect(document.exitPointerLock).toHaveBeenCalled()
  expect(input.mode).toBe('computer')
})

it('falls back to drag-look when capture is refused, after one retry', async () => {
  vi.useFakeTimers()
  const ask = vi.fn(async () => { throw new Error('no') })
  el.requestPointerLock = ask as never
  input.setMode('walk')
  await vi.advanceTimersByTimeAsync(2000)
  expect(ask).toHaveBeenCalledTimes(2)
  expect(input.dragLook).toBe(true)
  expect(input.mode).toBe('walk')
})

it('pauses with Esc in drag-look mode, where the browser will not do it', async () => {
  vi.useFakeTimers()
  el.requestPointerLock = vi.fn(async () => { throw new Error('no') }) as never
  input.setMode('walk'); await vi.advanceTimersByTimeAsync(2000)
  key('Escape')
  expect(input.mode).toBe('paused')
})

it('calls press handlers once per press, not while held or typing', () => {
  input.setMode('walk')
  const cb = vi.fn(); input.onPress('KeyE', cb)
  key('KeyE'); window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE', repeat: true }))
  const field = document.body.appendChild(document.createElement('textarea'))
  field.focus(); key('KeyE', field)
  expect(cb).toHaveBeenCalledTimes(1)
})
