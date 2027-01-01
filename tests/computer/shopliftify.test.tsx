import { afterEach, expect, it, vi } from 'vitest'
import { shopliftifyApp } from '../../src/computer/apps/shopliftify'
import { createDesktop } from '../../src/computer/desktop'
import { PRODUCTS } from '../../src/content/products'
import { CLAIMS, THEMES } from '../../src/content/storeLines'
import { clockOf } from '../../src/rules/clock'
import { money } from '../../src/rules/money'
import { storeStatus } from '../../src/rules/store'
import { popularity, unitCost } from '../../src/rules/supplier'
import type { GameState, Sale, Store } from '../../src/rules/types'
import { bare, Game } from '../rules/helpers'

const DAY = 1440
let root: HTMLElement
afterEach(() => root.remove())
const able = (seed = 1) => { const s = bare(seed); Object.assign(s, { cash: 50_000, now: 700, rentsTaken: 9 }); s.flags.openedBox = true; s.stats.earned = 15_000; return s }
const store = (over: Partial<Store> = {}): Store => ({ open: true, paidUntil: 1e6, name: 'Calm Frog', theme: 'calm', headline: 'Sit with it.', claims: [], productId: 'frog', price: 3000, ads: [], made: 0, days: [], reviews: [], ...over })
const start = (s: GameState = able(), view = 'home') => {
  root = document.body.appendChild(document.createElement('div'))
  const game = new Game(s); const os = createDesktop(root, [shopliftifyApp({ pictureOf: id => `pic:${id}` })], game)
  os.setVisible(true); os.open('shopliftify', { view }); return { s, game, os }
}
const flush = () => new Promise(r => setTimeout(r, 5))
const app = () => root.querySelector<HTMLElement>('.sf')!
const text = () => app().textContent!
const click = async (label: string | RegExp, within = '.sf') => {
  const b = [...root.querySelectorAll<HTMLButtonElement>(`${within} button`)].find(x => (typeof label === 'string' ? x.textContent!.trim() === label : label.test(x.textContent!)))
  if (!b) throw new Error(`no button ${label} in ${text()}`)
  b.click(); await flush()
}
const type = async (name: string, value: string) => { const f = root.querySelector<HTMLInputElement>(`.sf [name="${name}"]`)!; f.value = value; f.dispatchEvent(new Event('input', { bubbles: true })); await flush() }
/** Types a price and leaves the box, the way a browser reports it. */
const setPrice = async (value: string) => { await type('price', value); root.querySelector('.sf [name=price]')!.dispatchEvent(new Event('change', { bubbles: true })); await flush() }
const best = (s: GameState, id: string, top = true) => Array.from({ length: 13 }, (_, d) => d).reduce((a, b) => ((popularity(s, id, b * DAY) > popularity(s, id, a * DAY)) === top ? b : a)) * DAY + 700
const upset = (id: string, over: Partial<Sale> = {}, until = 700 + 300): Sale => ({ id, productId: 'frog', customer: 'Otto in Graz', price: 3000, cost: 840, at: 0, state: 'paid', trouble: { at: 1, mood: 'mild', text: 'It arrived. I have questions.', until, state: 'open', cost: 0 }, ...over })

it('appears on the desktop when it unlocks', async () => {
  const s = able(); s.stats.earned = 0; const { game, os } = start(s); expect(app()).toBeNull(); expect(root.querySelector('.icons')!.textContent).not.toContain('Shoplift')
  s.stats.earned = 15_000; game.dispatch({ type: 'flag', name: 'x' }); await flush(); expect(root.querySelector('.icons')!.textContent).toContain('Shoplift-ify'); os.open('shopliftify'); expect(app()).not.toBeNull()
})
it('walks a new owner through product, price, page and ads, and ticks each off', async () => {
  const { s } = start(); await click('Open my store for $29'); expect(s.store!.open).toBe(true)
  const done = () => [...root.querySelectorAll('.sf .steps li')].map(l => l.classList.contains('done')); expect(done()).toEqual([false, false, false, false])
  await click(/Pick something to sell/); await click(/Emotional Support Frog/); expect(s.store!.productId).toBe('frog'); await setPrice( '30'); expect(s.store!.price).toBe(3000)
  await click('Home'); expect(done()).toEqual([true, true, false, false]); await click('Store page'); await type('name', 'Frog Haus'); await click('Home'); expect(done()).toEqual([true, true, true, false])
  await click('Ads'); await click('$10'); await click(/^Buy/); expect(s.store!.ads).toHaveLength(1); await click('Home'); expect(root.querySelector('.sf .steps')).toBeNull()
})
it('says why it will not open', async () => { const s = able(); s.cash = 100; start(s); await click('Open my store for $29'); expect(root.querySelector('.sf [role=alert]')!.textContent).toContain('You have $1') })
it('shows each product with its buzz in words and what it costs you, and says if you have held one', () => {
  const s = able(); s.store = store(); s.flags['held:frog'] = true; s.now = best(s, 'frog'); start(s, 'product'); const cards = [...root.querySelectorAll('.sf .pick')]
  expect(cards).toHaveLength(20); const frog = cards[PRODUCTS.findIndex(p => p.id === 'frog')]!; expect(frog.textContent).toContain('It is everywhere'); expect(frog.textContent).toContain(`$${unitCost('frog') / 100}`); expect(frog.textContent).toContain('You have held one')
  expect(cards.filter(c => c.textContent!.includes('Never held one'))).toHaveLength(19); expect(text()).not.toMatch(/quality|likely/i)
})
it('updates the preview while you type, in all five themes, with the small print', async () => {
  const s = able(); s.store = store(); start(s, 'page'); const pre = () => root.querySelector<HTMLElement>('.sf .preview')!
  await type('name', 'Hush <b>Frog</b>'); await type('headline', 'Be held.'); expect(pre().textContent).toContain('Hush <b>Frog</b>'); expect(pre().querySelector('h1 b, h2 b')).toBeNull(); expect(pre().textContent).toContain('Be held.'); expect(pre().textContent).toContain('$30')
  for (const t of THEMES) { await click(t.name); expect(pre().classList.contains(`t-${t.id}`)).toBe(true) }
  root.querySelector<HTMLInputElement>(`.sf input[value="${CLAIMS[0]!.id}"]`)!.click(); await flush(); expect(s.store.claims).toEqual([CLAIMS[0]!.id]); expect(pre().textContent).toContain(CLAIMS[0]!.text); expect(pre().textContent).toContain(CLAIMS[0]!.smallPrint)
  root.querySelector<HTMLInputElement>(`.sf input[value="${CLAIMS[0]!.id}"]`)!.click(); await flush(); expect(s.store.claims).toEqual([])
})
it('keeps an empty name on screen but not in the store', async () => { const s = able(); s.store = store(); start(s, 'page'); await type('name', ''); expect(s.store.name).toBe('Calm Frog'); expect(root.querySelector<HTMLInputElement>('.sf [name=name]')!.value).toBe(''); expect(text()).toContain('It needs a name') })
it('says what you make on each sale, and warns when it is less than nothing', async () => {
  const s = able(); s.store = store(); start(s, 'product'); await setPrice( '30'); expect(text()).toContain(`You keep ${money(3000 - unitCost('frog'))} from each one, before ads.`)
  await setPrice( '1'); expect(root.querySelector('.sf .bad')!.textContent).toContain('You lose'); await setPrice( 'free'); expect(root.querySelector('.sf [role=alert]')!.textContent).toContain('not a price'); expect(s.store.price).toBe(100)
})
it('says when the ads you are buying end, and what you can still buy today', async () => {
  const s = able(); s.store = store(); start(s, 'ads'); expect(text()).toContain('until 9:40 PM'); expect(text()).toContain('$100 more today'); await click('$25'); await click(/^Buy/)
  expect(text()).toContain('$75 more today'); expect(text()).toContain('$25 of ads, running until 9:40 PM'); await type('amount', '80'); await click(/^Buy/); expect(root.querySelector('.sf [role=alert]')!.textContent).toContain('$75')
})
it('says why nothing is selling: no ads, ads finished, trend over, or price too high', () => {
  const s = able(); s.store = store({ productId: null, price: 0 }); start(s); expect(storeStatus(s)).toMatch(/nothing to sell/i); s.store = store(); s.now = best(s, 'frog'); expect(storeStatus(s)).toMatch(/Nobody knows/)
  const ads = [{ at: s.now - 10, spent: 500 }]; s.store = store({ ads, price: 2400 }); expect(storeStatus(s)).toMatch(/running until/); s.store = store({ ads, days: [{ day: clockOf(s.now).day, visitors: 100, orders: 0, ads: 500, made: -500 }] }); expect(storeStatus(s)).toMatch(/100 people came today and nobody bought.*price/); s.store = store({ ads, price: 0 }); expect(storeStatus(s)).toMatch(/set a price/i); s.store = store({ days: [{ day: 1, visitors: 9, orders: 0, ads: 500, made: -500 }] }); expect(storeStatus(s)).toMatch(/finished/)
  s.now = best(s, 'frog', false); s.store = store({ price: 2400, ads: [{ at: s.now - 10, spent: 500 }] }); expect(storeStatus(s)).toMatch(/moved on/); s.store.open = false; expect(storeStatus(s)).toMatch(/closed/)
})
it('shows the reason on the home page', () => { const s = able(); s.store = store(); start(s); expect(text()).toContain(storeStatus(s)) })
it('shows pending money with when it is paid', () => { const s = able(); s.store = store(); s.sales.push(upset('a', { state: 'pending', trouble: null })); start(s); expect(text()).toContain('$21.60'); expect(text()).toContain('tomorrow at 6:00 AM') })
it('answers a complaint and shows what it cost', async () => {
  const s = able(); s.store = store(); s.sales.push(upset('a')); const { game } = start(s, 'orders'); const sent = vi.spyOn(game, 'dispatch'); expect(root.querySelector('.os .count')!.textContent).toBe('1')
  await click(/^Give back \$30/); expect(sent).toHaveBeenCalledWith({ type: 'answerComplaint', saleId: 'a', move: 'refund' }); expect(root.querySelector('.sf .letter')).toBeNull(); expect(root.querySelector('.sf [role=status]')!.textContent).toContain('It cost you $30'); expect(text()).toContain('Money back, $30'); expect(root.querySelector('.os .count')).toBeNull()
})
it('says how long is left before each complaint refunds itself', () => {
  const s = able(); s.store = store({ open: false }); s.sales.push(upset('a'), upset('b', { customer: 'Rosa in Lima' }, 700 + 40)); start(s, 'orders'); const letters = [...root.querySelectorAll('.sf .letter')].map(l => l.textContent!)
  expect(letters[0]).toContain('Rosa'); expect(letters[0]).toContain('40 minutes'); expect(letters[1]).toContain('5 hours'); expect(letters[1]).toContain('$35')
})
it('keeps what you typed when the power goes off, and drops it when another game is loaded', async () => {
  const s = able(); s.store = store(); const { game, os } = start(s, 'ads'); await type('amount', '12.34'); os.setVisible(false); await flush(); os.setVisible(true); expect(root.querySelector<HTMLInputElement>('.sf [name=amount]')!.value).toBe('12.34')
  const n = able(2); n.store = store(); game.load(n); await flush(); os.open('shopliftify', { view: 'ads' }); await flush(); expect(root.querySelector<HTMLInputElement>('.sf [name=amount]')!.value).not.toBe('12.34')
})
it.each([[1, 1], [2, 2], [14, 14], [20, 14]])('draws the sales graph for %i days without stretching the dots', (days, dots) => {
  const s = able(); s.now = (days - 1) * DAY + 700; s.store = store({ days: [{ day: 1, visitors: 9, orders: 3, ads: 500, made: 0 }] }); if (days > 14) s.store.days.push({ day: 15, visitors: 1, orders: 1, ads: 0, made: 0 }); start(s)
  expect(root.querySelectorAll('.sf .graph .dot')).toHaveLength(dots); expect(root.querySelectorAll('.sf .graph svg circle')).toHaveLength(0)
})
it('asks before closing, and offers to open again', async () => {
  const s = able(); s.store = store(); start(s); await click('Close the store'); expect(s.store.open).toBe(true); expect(text()).toContain('not refunded'); await click('Yes, close it'); expect(s.store.open).toBe(false); await click('Open it again for $29'); expect(s.store.open).toBe(true)
})
it('survives a theme it does not know', () => { const s = able(); s.store = store({ theme: 'gone', claims: ['gone'] }); start(s, 'page'); expect(root.querySelector('.sf .t-calm')).not.toBeNull() })
it('sells at the old price until you have finished typing the new one', async () => {
  const s = able(); s.store = store(); start(s, 'product'); await type('price', '3'); expect(s.store.price).toBe(3000); expect(text()).toContain('You lose'); expect(text()).toContain('still pay $30')
  await type('price', '32'); await click('Use this price'); expect(s.store.price).toBe(3200); expect(text()).not.toContain('still pay')
  await setPrice(''); expect(s.store.price).toBe(3200); expect(root.querySelector('.sf [role=alert]')!.textContent).toContain('$32')
})
it('asks for a new price when you change the product, and sells nothing until then', async () => {
  const s = able(); s.store = store(); start(s, 'product'); await click(/Emotional Support Frog/); expect(s.store.price).toBe(3000)
  await click(/Personal Wind, Loud/); expect(s.store).toMatchObject({ productId: 'fan', price: 0 }); expect(root.querySelector<HTMLInputElement>('.sf [name=price]')!.value).toBe(''); expect(text()).toMatch(/nobody can buy/i)
})
it('never tells you the price is too high at a price that gives the value away', () => {
  const s = able(); s.now = best(s, 'frog'); const at = (price: number) => { s.store = store({ price, ads: [{ at: s.now - 10, spent: 500 }] }); return storeStatus(s) }
  expect(new Set([1000, 2000, 2999, 3000, 3001, 4500, 9000].map(at)).size).toBe(1)
})
it('explains how a store works the first time, and again when asked', async () => {
  const { s } = start(); expect(text()).toMatch(/no stock/i); await click('Open my store for $29'); const how = () => root.querySelector('.sf .how')
  expect(how()!.textContent).toMatch(/do not buy any stock/i); expect(how()!.textContent).toMatch(/factory sends it/i); expect(how()!.textContent).toMatch(/pay for ads even if nobody buys/i); expect(how()!.textContent).toMatch(/jijiji/)
  await click('Got it'); expect(how()).toBeNull(); expect(s.flags.storeTaught).toBe(true); await click('How does this work?'); expect(how()).not.toBeNull(); await click('Got it'); expect(how()).toBeNull()
})
it('says the ones in your shed are not for the store', () => {
  const s = able(); s.store = store(); start(s, 'product'); expect(text()).toMatch(/do not need to have any/i); expect(text()).not.toContain('in your shed'); root.remove()
  for (let n = 0; n < 3; n++) s.items.push({ id: `f${n}`, typeId: 'frog', condition: 'good', paid: 100, where: { at: 'pockets' }, since: 0, caught: 0 }); start(s, 'product'); expect(text()).toContain('You have 3 of these yourself. The store does not use them. Sell them on jijiji.')
})
it('says whether you are ahead, counting orders that have not been paid yet, and where it all went', () => {
  const s = able(); s.store = store({ made: -2900 - 1000, totals: { sales: 0, factory: 0, ads: 1000, fees: 2900, back: 0, before: 0 } })
  for (const id of ['a', 'b', 'c']) s.sales.push(upset(id, { state: 'pending', trouble: null })); start(s)
  expect(text()).toContain('You are $25.80 ahead'); const rows = [...root.querySelectorAll('.sf .went tr')].map(r => r.textContent); expect(rows).toEqual(['Strangers paid$90', 'The factory took-$25.20', 'Ads-$10', 'Weekly fees-$29', 'All in$25.80'])
})
it('says behind when it is, and adds up for a store from before the books were kept', () => {
  const s = able(); s.store = store({ made: -5000 }); start(s); expect(text()).toContain('You are $50 behind'); expect(root.querySelector('.sf .went')!.textContent).toContain('Before these books-$50')
})
it('says how many sales the ads need before they pay for themselves', async () => {
  const s = able(); s.store = store(); start(s, 'ads'); await type('amount', '50'); expect(text()).toContain(`You keep ${money(3000 - unitCost('frog'))} from each sale, so these ads need ${Math.ceil(5000 / (3000 - unitCost('frog')))} sales to pay for themselves.`)
  s.store.price = 100; await type('amount', '40'); expect(text()).toContain('You lose money on every sale'); await type('amount', 'x'); expect(text()).not.toMatch(/pay for themselves/)
})
it('warns that ads are wasted on something nobody is asking about', () => {
  const s = able(); s.store = store(); s.now = best(s, 'frog', false); start(s, 'ads'); expect(text()).toContain('mostly be wasted'); root.remove()
  s.now = best(s, 'frog'); start(s, 'ads'); expect(text()).not.toContain('wasted')
})
