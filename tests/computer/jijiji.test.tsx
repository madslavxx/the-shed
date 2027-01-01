import { afterEach, expect, it, vi } from 'vitest'
import { createJijiji } from '../../src/computer/apps/jijiji'
import { createDesktop } from '../../src/computer/desktop'
import type { Photo } from '../../src/world/photo'
import { BACKGROUND_ADS } from '../../src/content/backgroundAds'
import type { Condition } from '../../src/rules/types'
import { sellerAds } from '../../src/rules/buying'
import { orderStatus } from '../../src/rules/shipping'
import type { Order } from '../../src/rules/types'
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

const pictures = () => [...root.querySelectorAll<HTMLButtonElement>('.jj .ad')]
const openAd = async (state: Parameters<typeof sellerAds>[0]) => {
  const ad = sellerAds(state).find(a => pictures().some(b => b.textContent!.includes(a.title) && b.textContent!.includes(a.seller)))!
  pictures().find(b => b.textContent!.includes(ad.title) && b.textContent!.includes(ad.seller))!.click(); await flush()
  return ad
}
it('makes an offer from an ad page, shows the seller typing, then the answer', async () => {
  const { s, game } = start(); s.now = 720; game.dispatch({ type: 'flag', name: 'x' }); await flush()
  const ad = await openAd(s)
  await type('offer', 'banana'); await click('Make an offer'); expect(text()).toContain('Enter a price like 40 or 39.99')
  await type('offer', String(ad.price / 100 - 1)); await click('Make an offer')
  expect(s.purchases).toHaveLength(1); expect(text()).toContain(ad.seller); expect(text()).toContain('typing')
  game.advance(31); await flush(); expect(text()).not.toContain('typing'); expect(s.purchases[0]!.unread).toBe(false)
})
it('says where and by when to collect once agreed', async () => {
  const { s } = start(); const ad = await openAd(s)
  await click(/^Pay the asking price/)
  expect(s.purchases[0]).toMatchObject({ state: 'agreed', offer: ad.price })
  expect(text()).toMatch(/driveway on the (left|right)/); expect(text()).toMatch(/before tomorrow|by tomorrow/i)
  expect(text()).not.toContain('Condition')
})
it('haggles with a seller from Messages', async () => {
  const { s, game } = start(); s.now = 720; const ad = sellerAds(s)[0]!; game.dispatch({ type: 'askSeller', key: ad.key, offer: 100 })
  s.purchases[0]!.patience = 3; game.advance(31); await flush()
  await click(/^Messages/); await click(new RegExp(ad.seller)); const p = s.purchases[0]!
  await type('offer', '2'); await click('Offer'); expect(p.pending!.offer).toBe(200); game.advance(31); await flush()
  await click(/^Agree/); expect(p.state).toBe('agreed')
})
it('offers "Also ship it" with the postage when posting, and not for bulky things', async () => {
  const { s, game } = start({ view: 'post' }); expect(text()).toContain('Also ship it'); expect(text()).toContain('$14 postage')
  root.querySelector<HTMLInputElement>('.jj [name=ships]')!.click(); await flush()
  await type('price', '10'); await click('Post ad'); expect(s.listings[0]!.ships).toBe(true); expect(game.state.listings).toHaveLength(1)
  root.remove(); start({ view: 'post', items: ['chair3'] }); expect(text()).not.toContain('Also ship it')
})
it('shows each order with orderStatus()', async () => {
  const { s, game } = start({ view: 'mine' }); expect(button(/^Orders/)).toBeUndefined()
  const o: Order = { id: 'o', listingId: 'x', itemId: 'i', typeId: 'lamp', buyer: 'Winnie', price: 2000, postage: 700, lie: 0, shipBy: s.now + 500, payAt: null, refundAt: null, state: 'ordered' }
  s.orders.push(o, { ...o, id: 'o2', buyer: 'Mrs. Pike', state: 'sent', payAt: s.now + 900 }); game.dispatch({ type: 'flag', name: 'x' }); await flush()
  await click(/^Orders/)
  for (const x of s.orders) { expect(text()).toContain(x.buyer); expect(text()).toContain(orderStatus(s, x)) }
})
it('shows a trade as a picture and a name in Messages, with no price', async () => {
  const { t, game } = await withReply(); Object.assign(t, { trade: { typeId: 'ham', condition: 'good' }, offer: 0 }); game.dispatch({ type: 'flag', name: 'x' })
  await click(/^Messages/); await click(new RegExp(t.buyer.name))
  expect(root.querySelector('.jj .swap img')).not.toBeNull(); expect(root.querySelector('.jj .swap')!.textContent).toContain('Whole ham')
  expect(text()).not.toContain('$0'); expect(text()).not.toContain('Accept'); await click(/^Swap/); expect(t.state).toBe('scheduling')
})
it('shows where each buyer wants to meet beside the times', async () => {
  const { s, t, game } = await withReply(); s.flags.firstSale = true; game.dispatch({ type: 'reply', threadId: t.id, move: 'accept' })
  await click(/^Messages/); await click(new RegExp(t.buyer.name)); expect(text()).toContain('the gas station')
  await click(/[AP]M$/); expect(s.meetups[0]!.place).toBe('gas'); expect(text()).toMatch(/at the gas station/)
})
it('keeps the draft and windows of one game out of another after importing', async () => {
  const { game, os, s } = start({ view: 'post' }); await type('title', 'Secret goose')
  game.load(structuredClone(s)); await flush(); expect(root.querySelector('.jj')).toBeNull()
  os.open('jijiji', { view: 'post' }); await flush(); expect(root.querySelector<HTMLInputElement>('.jj [name=title]')!.value).not.toBe('Secret goose')
})

it('forgets a half-written ad once the thing is gone, instead of putting it on something else', async () => {
  const { game, s, things } = start({ view: 'post', items: ['lamp', 'bear'] })
  await type('title', 'Majestic goose'); await type('price', '150')
  s.items = s.items.filter(i => i !== things[0]); game.dispatch({ type: 'flag', name: 'x' }); await flush()
  const field = (name: string) => root.querySelector<HTMLInputElement>(`.jj [name="${name}"]`)!.value
  expect(field('item')).toBe(things[1]!.id); expect(field('price')).toBe(''); expect(field('title')).not.toBe('Majestic goose')
})

it('groups identical things in the ad form and offers to keep selling them', async () => {
  const { game, s } = start({ view: 'post', items: ['fan', 'fan', 'fan', 'lamp'] })
  const options = () => [...root.querySelectorAll('.jj select[name="item"] option')].map(o => o.textContent)
  expect(options()).toEqual(['Pocket fan, good (3)', 'Goose lamp'])
  const sent = vi.spyOn(game, 'dispatch'); await type('price', '10'); expect(text()).toContain('Keep selling these'); await click('Post ad')
  expect(sent.mock.calls[0]![0]).toMatchObject({ type: 'postListing', again: true }); expect(text()).toContain('2 more to go after this one.')
  await click(/^Post an? ad|^Sell|^Post ad/); expect(options()).toEqual(['Pocket fan, good (2)', 'Goose lamp'])
  root.querySelector<HTMLInputElement>('.jj input[name="again"]')!.click(); await flush(); await type('price', '9'); await click('Post ad')
  expect(s.listings.at(-1)!.again).toBe(false)
})
it('tells two conditions of the same thing apart', () => {
  const { s } = start({ view: 'post', items: ['fan'] }); give(s, 'fan', shed, 'worn'); root.remove()
  root = document.body.appendChild(document.createElement('div')); const os = createDesktop(root, [createJijiji({ lastPhoto: () => null, pictureOf: () => '' })], new Game(s)); os.setVisible(true); os.open('jijiji', { view: 'post' })
  expect([...root.querySelectorAll('.jj select option')].map(o => o.textContent)).toEqual(['Pocket fan, good', 'Pocket fan, worn'])
})
it('says what a thing cost you and what you would make while you price it', async () => {
  const { things } = start({ view: 'post' }); expect(text()).toContain('You got this for nothing.'); root.remove()
  const two = start({ view: 'post' }); two.things[0]!.paid = 420; two.game.dispatch({ type: 'flag', name: 'x' }); await flush(); expect(things).toHaveLength(1); expect(text()).toContain('You paid $4.20 for this.')
  await type('price', '12'); expect(text()).toContain('You paid $4.20 for this. At $12 you make $7.80.'); await type('price', '3'); expect(text()).toContain('At $3 you lose $1.20.')
})
it('says what you made on things you have sold', () => {
  const { s, game } = start({ view: 'mine', items: ['lamp', 'lamp', 'lamp'] }); const ad = (n: number, over: object) => { game.dispatch(post(s.items[n]!.id, 1200)); Object.assign(s.listings.at(-1)!, { status: 'sold', ...over }) }
  ad(0, { got: 1000, cost: 420 }); ad(1, { got: 300, cost: 420 }); ad(2, {}); game.dispatch({ type: 'flag', name: 'x' })
  return flush().then(() => { expect(text()).toContain('You got $10 and it cost you $4.20, so you made $5.80.'); expect(text()).toContain('You got $3 and it cost you $4.20, so you lost $1.20.'); expect(text().match(/You got/g)).toHaveLength(2) })
})
it('clears finished conversations from Messages, all at once or one at a time', async () => {
  const { s, game } = start({ view: 'messages' }); game.dispatch(post(s.items[0]!.id, 2000))
  const chat = (n: number, state: 'open' | 'dead') => ({ id: `t${n}`, listingId: s.listings[0]!.id, offer: 1500, agreed: null, slots: [], state, unread: false, pending: null, trade: null, messages: [{ from: 'them' as const, text: 'Hi', at: n }], buyer: { id: `b${n}`, name: `Person${n}`, kind: 'ordinary' as const, max: 2000, patience: 2, look: 1 } })
  s.threads.push(chat(1, 'open')); game.dispatch({ type: 'flag', name: 'x' }); await flush(); const names = () => [...root.querySelectorAll('.jj nav b')].map(b => b.textContent)
  expect(button(/^Clear/)).toBeUndefined(); await click(/Person1/); expect(button('Clear this conversation')).toBeUndefined()
  s.threads.push(chat(2, 'dead'), chat(3, 'dead'), chat(4, 'dead')); game.dispatch({ type: 'flag', name: 'y' }); await flush(); expect(button('Clear 3 finished')).toBeDefined()
  await click(/Person3/); await click('Clear this conversation'); expect(names()).toEqual(['Person4', 'Person2', 'Person1']); expect(root.querySelector('.jj .chat')).toBeNull()
  await click(/Person1/); await click('Clear 2 finished'); expect(names()).toEqual(['Person1']); expect(root.querySelector('.jj .chat')!.textContent).toContain('Person1'); expect(button(/^Clear/)).toBeUndefined()
  s.threads[0]!.state = 'dead'; game.dispatch({ type: 'flag', name: 'z' }); await flush(); await click('Clear 1 finished'); expect(text()).toContain('Your inbox is empty')
})
