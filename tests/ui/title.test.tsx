import { render } from 'preact'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createSettings } from '../../src/platform/settings'
import { newGame } from '../../src/rules/game'
import { Title } from '../../src/ui/title'

let root: HTMLElement
beforeEach(() => { root = document.body.appendChild(document.createElement('div')) })
afterEach(() => { render(null, root); root.remove() })
const settings = createSettings({ getItem: () => null, setItem() {} } as unknown as Storage)
const start = (over: Partial<Parameters<typeof Title>[0]> = {}) => {
  const onPlay = vi.fn(); const onContinue = vi.fn()
  render(<Title saved={null} saving problem={null} settings={settings} onPlay={onPlay} onContinue={onContinue} {...over} />, root)
  return { onPlay, onContinue }
}
const click = async (label: string) => { [...root.querySelectorAll('button')].find(b => b.textContent === label)!.click(); await new Promise(r => setTimeout(r, 5)) }

it('plays at once when there is no save, and offers no Continue', async () => {
  const { onPlay } = start()
  expect(root.textContent).not.toContain('Continue')
  await click('Play'); expect(onPlay).toHaveBeenCalledOnce()
})
it('continues a save, and asks before replacing it', async () => {
  const s = newGame(1); s.now = 3 * 1440; s.cash = 12000
  const { onPlay, onContinue } = start({ saved: s })
  expect(root.textContent).toContain('Day 4'); expect(root.textContent).toContain('$120')
  await click('Play'); expect(onPlay).not.toHaveBeenCalled()
  await click('Keep my game'); expect(onPlay).not.toHaveBeenCalled()
  await click('Continue'); expect(onContinue).toHaveBeenCalledOnce()
  await click('Play'); await click('Start over'); expect(onPlay).toHaveBeenCalledOnce()
})
it('says when saving is off or the old save was unreadable', () => {
  start({ saving: false }); expect(root.textContent).toContain('will not let the game save')
  start({ problem: 'corrupt' }); expect(root.textContent).toContain('could not be read')
  start({ problem: 'newer' }); expect(root.textContent).toContain('newer version')
})
it('opens settings and comes back', async () => {
  start(); await click('Settings'); expect(root.querySelector('input[name=mouseSpeed]')).not.toBeNull()
  await click('Done'); expect(root.querySelector('input[name=mouseSpeed]')).toBeNull()
})
