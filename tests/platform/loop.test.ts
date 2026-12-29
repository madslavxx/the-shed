import { afterEach, expect, it, vi } from 'vitest'
import { createLoop } from '../../src/platform/loop'

afterEach(() => vi.restoreAllMocks())

it('clamps long gaps so the clock cannot jump', () => {
  const dts: number[] = []
  const loop = createLoop(dt => dts.push(dt))
  loop.frame(0); loop.frame(16); loop.frame(3_600_016)
  expect(dts[0]).toBeCloseTo(0.016)
  expect(dts[1]).toBe(0.1)
})

it('does not tick on the first frame', () => {
  const tick = vi.fn()
  createLoop(tick).frame(5000)
  expect(tick).not.toHaveBeenCalled()
})

it('treats the first frame after the tab was hidden as a fresh start', () => {
  const dts: number[] = []
  const loop = createLoop(dt => dts.push(dt))
  vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(1)
  loop.start()
  loop.frame(0); loop.frame(16)
  const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
  document.dispatchEvent(new Event('visibilitychange'))
  hidden.mockReturnValue(false)
  document.dispatchEvent(new Event('visibilitychange'))
  loop.frame(9000); loop.frame(9016)
  loop.stop()
  expect(dts).toHaveLength(2)
  expect(dts[1]).toBeCloseTo(0.016)
})
