import { afterEach, expect, it, vi } from 'vitest'
import { createJijiji } from '../../src/computer/apps/jijiji'
import { createDesktop } from '../../src/computer/desktop'
import type { Photo } from '../../src/world/photo'
import { BACKGROUND_ADS } from '../../src/content/backgroundAds'
import type { Condition } from '../../src/rules/types'
import { bare, Game, give, post, shed } from '../rules/helpers'

let root: HTMLElement
afterEach(() => root.remove())
const PHOTO: Photo = { image: 'data:image/jpeg;base64,AAAA', score: 0.8 }
const start = ({ photo = PHOTO as Photo | null, seed = 1, fresh = false, items = ['lamp'], view = 'browse' as string, condition = 'good' as Condition } = {}) => {
  root = document.body.appendChild(document.createElement('div'))
  const s = bare(seed, fresh)
  const things = items.map(t => give(s, t, shed, condition))
  const game = new Game(s)
  const os = createDesktop(root, [createJijiji({ lastPhoto: () => photo, pictureOf: () => 'data:pic' })], game)
  os.setVisible(true)
  os.open('jijiji', { view })
  return { s, game, os, things }
}
const flush = () => new Promise(r => setTimeout(r, 5))
const text = () => root.querySelector('.jj')!.textContent!
const button = (label: string | RegExp) => [...root.querySelectorAll<HTMLButtonElement>('.jj button')].find(b => (typeof label === 'string' ? b.textContent!.trim() === label : label.test(b.textContent!)))!
const click = async (label: string | RegExp) => { const b = button(label); if (!b) throw new Error(`no button ${label} in ${text()}`); b.click(); await flush() }
const type = async (name: string, value: string) => {
  const f = root.querySelector<HTMLInputElement>(`.jj [name="${name}"]`)!
  f.value = value; f.dispatchEvent(new Event('input', { bubbles: true })); await flush()
}

it('posts an ad with the photo, tone, title and price', async () => {
  const { game, things } = start({ view: 'post' })
  const sent = vi.spyOn(game, 'dispatch')
  root.querySelector<HTMLInputElement>('.jj input[value="hyped"]')!.click(); await flush()
  await type('title', 'Majestic goose'); await type('price', '$39.99')
  await click('Post ad')
  expect(sent).toHaveBeenCalledWith({ type: 'postListing', itemId: things[0]!.id, tone: 'hyped', title: 'Majestic goose', price: 3999, photo: PHOTO.image, photoScore: 0.8 })
  expect(text()).toContain('Majestic goose')
})
it('says the ad is up, then shows people looking at it while you wait', async () => {
  const { game, s } = start({ view: 'post' })
  await type('price', '10'); await click('Post ad')
  expect(text()).toContain('Your ad is up. Strangers can see it now.')
  expect(text()).toContain('Nobody has looked yet.')
  s.now += 30; game.dispatch({ type: 'flag', name: 'x' }); await flush()
  expect(text()).toMatch(/\d+ people looked\./)
  expect(text()).toContain('Nobody has written yet. That is normal.')
  await click('Messages'); await click('My ads')
  expect(text()).not.toContain('Your ad is up.')
})
it('tells you when it is the ad and not the wait', async () => {
  const { game, things } = start({ view: 'mine' })
  game.dispatch(post(things[0]!.id, 999_900, { photo: null, photoScore: 0 })); await flush()
  expect(text()).toContain('People open it, see the price and leave.')
  expect(text()).toContain('No photo. People assume the worst.')
})
it.each(['', 'forty', '0', '-3', '12.345', '1e9'])('refuses the price %j and does not post', async price => {
  const { s } = start({ view: 'post' })
  await type('price', price); await click('Post ad')
  expect(text()).toContain('Enter a price like 40 or 39.99')
  expect(s.listings).toHaveLength(0)
})
it('says how to take a photo when the item has none, and still lets you post', async () => {
  const { s } = start({ view: 'post', photo: null })
  expect(text()).toContain('Put it down somewhere, look at it and press F.')
  await type('price', '10'); await click('Post ad')
  expect(s.listings[0]).toMatchObject({ photo: null, photoScore: 0 })
})
it('says what to do when there is nothing to sell', () => {
  start({ view: 'post', items: [] })
  expect(text()).toMatch(/nothing to sell/i)
})
it('shows the refusal reason from the rules', async () => {
  const { s, things } = start({ view: 'post' })
  await type('price', '10')
  // Someone walked off with it while the form was open.
  things[0]!.where = { at: 'curb', spot: 0 }
  await click('Post ad')
  expect(text()).toContain('Pick it up first.')
  expect(s.listings).toHaveLength(0)
})
it('keeps what you typed while the clock ticks', async () => {
  const { game } = start({ view: 'post' })
  await type('title', 'Half written'); game.advance(30); await flush()
  expect(root.querySelector<HTMLInputElement>('.jj [name=title]')!.value).toBe('Half written')
})

const withReply = async () => {
  const x = start({ fresh: true })
  x.game.dispatch(post(x.things[0]!.id, 2000)); x.game.advance(60)
  await flush()
  return { ...x, t: x.s.threads[0]! }
}
it('shows an unread count until the thread is opened', async () => {
  const { t } = await withReply()
  expect(root.querySelector('.icons .count')!.textContent).toBe('1')
  expect(button(/^Messages/).textContent).toContain('1')
  await click(/^Messages/); await click(new RegExp(t.buyer.name))
  expect(t.unread).toBe(false)
  expect(root.querySelector('.icons .count')).toBeNull()
})
it('leaves new messages unread while you are away from the computer', async () => {
  const { os, game, t } = await withReply()
  await click(/^Messages/); await click(new RegExp(t.buyer.name))
  os.setVisible(false); root.setAttribute('inert', '')
  t.buyer.max = 900_000; game.dispatch({ type: 'reply', threadId: t.id, move: 'counter', price: 990_000_00 }); game.advance(30); await flush()
  expect(t.unread).toBe(true)
  root.removeAttribute('inert'); game.advance(1); await flush()
  expect(t.unread).toBe(false)
})
it('sends a counter-offer and shows the reply when it comes', async () => {
  const { game, t } = await withReply()
  t.buyer.max = 1500; t.offer = 1000
  await click(/^Messages/); await click(new RegExp(t.buyer.name)); await click('Counter')
  await type('counter', '18'); await click('Send')
  expect(t.messages.at(-1)).toMatchObject({ from: 'me' })
  expect(text()).toContain('$18'); expect(text()).toContain('typing')
  game.advance(30); await flush()
  expect(text()).not.toContain('typing'); expect(text()).toContain('$12')
})
it('refuses a nonsense counter-offer with a message', async () => {
  const { t } = await withReply()
  await click(/^Messages/); await click(new RegExp(t.buyer.name)); await click('Counter')
  await type('counter', 'banana'); await click('Send')
  expect(text()).toContain('Enter a price like 40 or 39.99')
  expect(t.pending).toBeNull()
})
it('books a time after a deal', async () => {
  const { s, t } = await withReply()
  await click(/^Messages/); await click(new RegExp(t.buyer.name)); await click(/^Accept/)
  expect(t.state).toBe('scheduling')
  await click(/9:30|10:|[AP]M$/)
  expect(s.meetups).toHaveLength(1)
  expect(text()).toMatch(/coming to the shed/i)
})
it('escapes HTML typed into a title', async () => {
  start({ view: 'post' })
  await type('title', '<img src=x onerror=alert(1)>'); await type('price', '10'); await click('Post ad')
  expect(text()).toContain('<img src=x onerror=alert(1)>')
  expect(root.querySelector('.jj img[src="x"]')).toBeNull()
})
it('filters browse by search text and category', async () => {
  start()
  const count = () => root.querySelectorAll('.jj .ad').length
  const all = count()
  expect(all).toBeGreaterThan(25)
  await type('search', 'goose')
  expect(count()).toBeGreaterThan(0); expect(count()).toBeLessThan(all)
  await type('search', 'zzzz'); expect(count()).toBe(0); expect(text()).toMatch(/no ads/i)
  await type('search', ''); await click('Kitchen')
  expect(count()).toBeGreaterThan(0); expect(count()).toBeLessThan(all)
})
it('takes an ad down', async () => {
  const { s, game, things } = start()
  game.dispatch(post(things[0]!.id, 2000)); await flush()
  await click(/^My ads/); await click('Take down')
  expect(s.listings[0]!.status).toBe('removed')
})
it('has at least 25 background ads with everything filled in', () => {
  root = document.createElement('div')
  expect(BACKGROUND_ADS.length).toBeGreaterThanOrEqual(25)
  for (const a of BACKGROUND_ADS) expect(a.title && a.text && a.icon && a.category && a.price >= 0).toBeTruthy()
  expect(new Set(BACKGROUND_ADS.map(a => a.title)).size).toBe(BACKGROUND_ADS.length)
})

it.each([['junk', 'Condition: junk'], ['worn', 'Condition: worn'], ['good', 'Condition: good'], ['likeNew', 'Condition: like new']] as const)('shows that a %s thing is in that condition, but not what it is worth', async (condition, words) => {
  start({ view: 'post', condition })
  expect(text()).toContain(words)
})
