import { afterEach, expect, it, vi } from 'vitest'
import { dignity } from '../../src/computer/apps/dignity'
import { guru } from '../../src/computer/apps/guru'
import { netWorthApp } from '../../src/computer/apps/networth'
import { createSettingsApp } from '../../src/computer/apps/settings'
import { createDesktop } from '../../src/computer/desktop'
import type { AppDefinition } from '../../src/computer/registry'
import { createSettings } from '../../src/platform/settings'
import { Game, newGame } from '../../src/rules/game'
import { encode } from '../../src/rules/save'

let root: HTMLElement
afterEach(() => root.remove())
const start = (app: AppDefinition, game = new Game(newGame(1)), params = {}) => {
  root = document.body.appendChild(document.createElement('div'))
  const os = createDesktop(root, [app], game)
  os.open(app.id, params)
  return { game, os }
}
const flush = () => new Promise(r => setTimeout(r, 5))
const text = () => root.querySelector('.app')!.textContent!
const click = async (label: string) => { [...root.querySelectorAll<HTMLButtonElement>('.app button')].find(b => b.textContent!.trim() === label)!.click(); await flush() }

it('Net Worth shows cash, the goal and a graph', async () => {
  const { game } = start(netWorthApp)
  expect(text()).toContain('$43.17'); expect(text()).toContain('$3,000')
  expect(root.querySelector('[role=progressbar]')!.getAttribute('aria-valuenow')).toBe('1')
  game.advance(725); game.dispatch({ type: 'sleep', force: true }); await flush()
  expect(root.querySelectorAll('.graph circle')).toHaveLength(2)
})
it('Dignity is empty', () => { start(dignity); expect(text()).toContain('This folder is empty.') })
it('the guru declines your card', async () => {
  const { game } = start(guru, undefined, { ad: '0' })
  expect(text()).toContain('$9,412')
  await click('Enrol for $997')
  expect(text()).toContain('Your card was declined. That is lesson one.')
  expect(game.state.cash).toBe(4317)
})

const settingsStart = (saving = () => true) => {
  const game = new Game(newGame(1))
  const settings = createSettings({ getItem: () => null, setItem() {} } as unknown as Storage)
  const newGameAsked = vi.fn()
  start(createSettingsApp({ settings, saving, newGame: newGameAsked, loaded: s => game.load(s) }), game)
  return { game, settings, newGameAsked }
}
it('asks before New game and does nothing on Cancel', async () => {
  const { newGameAsked } = settingsStart()
  await click('New game'); expect(newGameAsked).not.toHaveBeenCalled()
  await click('Cancel'); expect(newGameAsked).not.toHaveBeenCalled()
  await click('New game'); await click('Erase it and start over'); expect(newGameAsked).toHaveBeenCalledOnce()
})
const choose = async (file: File) => {
  const input = root.querySelector<HTMLInputElement>('input[type=file]')!
  Object.defineProperty(input, 'files', { value: [file], configurable: true })
  input.dispatchEvent(new Event('change', { bubbles: true })); await flush(); await flush()
}
it('imports a valid file and rejects a broken one with a message, keeping the current game', async () => {
  const { game } = settingsStart()
  await choose(new File(['{"nope":1}'], 'x.json'))
  expect(text()).toContain('That file is not a save from this game.'); expect(game.state.cash).toBe(4317)
  const other = newGame(2); other.cash = 123456
  await choose(new File([encode(other)], 'y.json'))
  expect(game.state.cash).toBe(123456); expect(text()).toContain('Loaded')
})
it('changes quality, mouse speed and effects', async () => {
  const { settings } = settingsStart()
  root.querySelector<HTMLInputElement>('input[value=low]')!.click()
  for (const [name, v] of [['mouseSpeed', '1.5'], ['effects', '0.2']] as const) { const el = root.querySelector<HTMLInputElement>(`input[name=${name}]`)!; el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })) }
  expect(settings.get()).toMatchObject({ quality: 'low', mouseSpeed: 1.5, effects: 0.2 })
})
it('stops claiming the game is saved once saving fails', async () => {
  let works = true
  const { game } = settingsStart(() => works)
  expect(text()).toContain('Saved in this browser')
  works = false; game.dispatch({ type: 'flag', name: 'x' }); await flush()
  expect(text()).toContain('will not let the game save')
})
