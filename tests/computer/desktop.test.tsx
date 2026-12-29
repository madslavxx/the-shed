import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createDesktop } from '../../src/computer/desktop'
import type { AppContext, AppDefinition } from '../../src/computer/registry'
import { Game, newGame } from '../../src/rules/game'

const app = (id: string, over: Partial<AppDefinition> = {}): AppDefinition => ({
  id, name: `App ${id}`, icon: '?', color: '#fff', size: { w: 400, h: 300 }, showIcon: true, unlocked: () => true,
  mount: root => { root.innerHTML = `<input class="in-${id}">`; return () => {} }, ...over,
})
let root: HTMLElement
beforeEach(() => { root = document.body.appendChild(document.createElement('div')) })
afterEach(() => { root.remove(); vi.useRealTimers() })
const start = (apps: AppDefinition[], hooks = {}) => { const game = new Game(newGame(1)); return { game, os: createDesktop(root, apps, game, hooks) } }
const $ = <T extends HTMLElement>(q: string) => root.querySelector<T>(q)
const byName = (name: string) => [...root.querySelectorAll('button')].find(b => b.getAttribute('aria-label') === name || b.textContent!.trim() === name)

it('runs an app the desktop has never heard of', () => {
  const unmount = vi.fn()
  const mount = vi.fn((el: HTMLElement) => { el.textContent = 'hello from dummy'; return unmount })
  start([app('dummy', { mount })])
  $<HTMLButtonElement>('.icons button')!.click()
  expect(root.textContent).toContain('hello from dummy')
  expect(mount).toHaveBeenCalledOnce()
  byName('Close App dummy')!.click()
  expect(unmount).toHaveBeenCalledOnce()
  expect(root.textContent).not.toContain('hello from dummy')
})
it('keeps window contents alive while minimised and while other windows come and go', () => {
  const { os } = start([app('a'), app('b')])
  os.open('a')
  const field = $<HTMLInputElement>('.in-a')!
  field.value = 'half a thought'
  byName('Minimise App a')!.click(); os.open('b'); byName('Close App b')!.click(); os.open('a')
  expect($('.in-a')).toBe(field)
  expect(field.value).toBe('half a thought')
})
it('mounts an app once even if it sets its title while opening', () => {
  let mounts = 0
  const { os } = start([app('a', { mount: (_, ctx) => { if (++mounts < 5) ctx.os.setTitle('A better title'); return () => {} } })])
  os.open('a')
  expect(mounts).toBe(1)
  expect($('.bar')!.textContent).toContain('A better title')
})
it('hides locked apps until unlocked() turns true', () => {
  const { game } = start([app('a'), app('late', { unlocked: s => !!s.flags.ready })])
  expect(root.querySelectorAll('.icons button')).toHaveLength(1)
  game.dispatch({ type: 'flag', name: 'ready' }); game.advance(1)
  expect(root.querySelectorAll('.icons button')).toHaveLength(2)
})
it('shows an app that throws on mount as "stopped working" and leaves the others running', () => {
  const quiet = vi.spyOn(console, 'error').mockImplementation(() => {})
  const { os } = start([app('bad', { mount: () => { throw new Error('boom') } }), app('good')])
  os.open('good'); os.open('bad')
  expect(root.textContent).toContain('App bad stopped working')
  expect($('.in-good')).not.toBeNull()
  byName('Close App bad')!.click()
  expect(root.textContent).not.toContain('stopped working')
  quiet.mockRestore()
})
it('hands new parameters to an app that is already open', () => {
  const seen: string[] = []
  const { os } = start([app('a', { mount: (_, ctx) => { seen.push(ctx.params.view ?? '-'); ctx.onParams(p => seen.push(p.view!)); return () => {} } })])
  os.open('a', { view: 'one' }); os.open('a', { view: 'two' })
  expect(seen).toEqual(['one', 'two'])
})
it('shows a notice, opens its app when clicked, and counts it until then', () => {
  let ctx!: AppContext
  const { os } = start([app('a', { background: c => { ctx = c } })])
  os.setVisible(true)
  ctx.os.notify({ title: 'Psst', text: 'A message', appId: 'a' })
  expect(os.badge()).toBe(1)
  $<HTMLButtonElement>('.notice .go')!.click()
  expect(os.badge()).toBe(0)
  expect($('.in-a')).not.toBeNull()
})
it('passes notices on while nobody is at the computer', () => {
  const away = vi.fn()
  const { os } = start([app('a')], { away })
  os.notify({ title: 'x', text: 'y' })
  expect(away).toHaveBeenCalledOnce()
  os.setVisible(true); os.notify({ title: 'x', text: 'z' })
  expect(away).toHaveBeenCalledOnce()
})
it('shuts down from the menu', () => {
  const shutDown = vi.fn()
  start([], { shutDown })
  byName('HustleOS')!.click(); byName('Shut down')!.click()
  expect(shutDown).toHaveBeenCalledOnce()
})
it('shows the time and keeps it current', () => {
  const { game } = start([])
  expect($('.menubar')!.textContent).toContain('Wed 8:00 AM')
  game.advance(5)
  expect($('.menubar')!.textContent).toContain('Wed 8:05 AM')
})
