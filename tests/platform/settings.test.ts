import { expect, it, vi } from 'vitest'
import { createSettings } from '../../src/platform/settings'

const store = (text: string | null) => { let v = text; return { getItem: () => v, setItem: (_: string, t: string) => { v = t } } as unknown as Storage }
it('remembers changes and tells listeners', () => {
  const s = store(null); const a = createSettings(s); const heard = vi.fn(); a.on(heard)
  a.set({ mouseSpeed: 1.5, quality: 'low' })
  expect(heard).toHaveBeenCalledOnce()
  expect(createSettings(s).get()).toMatchObject({ mouseSpeed: 1.5, quality: 'low', effects: 0.7 })
})
it.each(['{', 'null', '{"mouseSpeed":"fast","quality":"ultra","effects":99}', null])('falls back to sane values for %s', text => {
  const v = createSettings(store(text)).get()
  expect(v.mouseSpeed).toBe(1); expect(v.quality).toBe('high'); expect(v.effects).toBeLessThanOrEqual(1)
})
it('works when storage is blocked', () => {
  const boom = () => { throw new Error('no') }
  const s = createSettings({ getItem: boom, setItem: boom } as unknown as Storage)
  s.set({ effects: 0 }); expect(s.get().effects).toBe(0)
})
