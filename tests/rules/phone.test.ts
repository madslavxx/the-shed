import { expect, it } from 'vitest'
import { phoneScreen } from '../../src/rules/phone'
import { decode, encode } from '../../src/rules/save'
import { bare, Game, give, post, shed } from './helpers'

const booked = (at = 900, place: 'shed' | 'gas' = 'shed') => {
  const s = bare(1, true); s.now = 720
  const item = give(s, 'lamp', shed); const game = new Game(s)
  game.dispatch(post(item.id, 2000)); s.listings[0]!.status = 'agreed'
  s.threads.push({ id: 't', listingId: s.listings[0]!.id, offer: 2000, agreed: 2000, slots: [], state: 'booked', unread: false, pending: null, trade: null, messages: [{ from: 'them', text: 'hi', at: 0 }], buyer: { id: 'b', name: 'Gary', kind: 'ordinary', max: 3000, patience: 2, look: 9 } })
  s.meetups.push({ id: 'm', threadId: 't', at, price: 2000, finalOffer: null, state: 'booked', warned: false, line: '', place, comes: true, extra: 0, heard: 0 })
  return { s, game }
}
const text = (move: 'onMyWay' | 'late' | 'cancel') => ({ type: 'text', meetupId: 'm', move }) as const

it("lists today's meetups by time, with the place", () => {
  const { s } = booked(1000, 'gas')
  s.threads.push({ ...structuredClone(s.threads[0]!), id: 't2', buyer: { ...s.threads[0]!.buyer, name: 'Mei' } })
  s.meetups.push({ ...s.meetups[0]!, id: 'm2', threadId: 't2', at: 800, place: 'shed' }, { ...s.meetups[0]!, id: 'm3', at: 1440 + 700 })
  expect(phoneScreen(s).today).toMatchObject([{ who: 'Mei', place: 'your shed', at: 800, canReply: true }, { who: 'Gary', place: 'the gas station', at: 1000 }])
})
it('lists everything you are waiting for: sellers, collections, parcels, money', () => {
  const { s } = booked(); s.meetups = []
  const buy = { id: 'p', adKey: 'k', typeId: 'ham', claims: 'good' as const, condition: 'good' as const, title: '', seller: 'Trish', asking: 900, lowest: 700, offer: 800, patience: 1, messages: [{ from: 'me' as const, text: 'x', at: 0 }], driveway: 1, until: 2000, pending: { at: 740, offer: 800 }, unread: false, state: 'open' as const }
  const order = { id: 'o', listingId: 'x', itemId: 'i', typeId: 'lamp', buyer: 'Winnie', price: 2000, postage: 700, lie: 0, shipBy: 1500, payAt: null, refundAt: null, state: 'ordered' as const }
  s.purchases.push(buy, { ...buy, id: 'p2', state: 'agreed', pending: null }); s.orders.push(order, { ...order, id: 'o2', state: 'sent', payAt: 3000 })
  const w = phoneScreen(s).waitingOn
  expect(w).toHaveLength(4); expect(w[0]).toContain('Trish'); expect(w[1]).toMatch(/ham.*\$8/); expect(w[2]).toContain('Winnie'); expect(w[3]).toContain('$20')
})
it('late: they wait one more game hour, once', () => {
  const { s, game } = booked(); expect(game.dispatch(text('late')).ok).toBe(true); expect(game.dispatch(text('late')).ok).toBe(false)
  s.now = 900 + 180; game.advance(1); expect(s.meetups[0]!.state).toBe('waiting'); game.advance(30); expect(s.meetups[0]!.state).toBe('waiting')
  game.advance(31); expect(s.meetups[0]!.state).toBe('missed')
})
it('cancel: frees the ad and costs two stars', () => {
  const { s, game } = booked(); game.dispatch(text('cancel'))
  expect(s.listings[0]!.status).toBe('live'); expect(s.reviews.at(-1)!.stars).toBe(2); expect(s.meetups[0]!.state).toBe('refused'); expect(s.threads[0]!.state).toBe('dead')
  expect(phoneScreen(s).today).toEqual([]); expect(game.dispatch(text('cancel')).ok).toBe(false)
})
it('on my way: they answer, and nothing else changes', () => {
  const { s, game } = booked(); const n = s.threads[0]!.messages.length
  expect(game.dispatch(text('onMyWay')).ok).toBe(true); expect(s.threads[0]!.messages).toHaveLength(n + 2); expect(s.meetups[0]!.state).toBe('booked'); expect(s.reviews).toHaveLength(0)
})
it('keeps texts from home, newest first, up to 20', () => {
  const { s, game } = booked(); s.now = 14 * 60
  game.dispatch({ type: 'flag', name: 'note:0' }); expect(phoneScreen(s).texts[0]).toMatchObject({ from: 'Mom', at: 840 })
  s.now = 18 * 60; game.dispatch({ type: 'flag', name: 'note:town' }); expect(phoneScreen(s).texts.map(t => t.from)).toEqual(['Dad', 'Mom'])
  s.texts = Array.from({ length: 20 }, (_, i) => ({ from: 'Mom', text: `${i}`, at: i })); s.now = 30 * 60; s.flags = {}; game.dispatch({ type: 'flag', name: 'note:town' }); expect(s.texts).toHaveLength(20); expect(s.texts[0]!.from).toBe('Dad')
})
it('opens saves made before texts were kept', () => {
  const { s } = booked(); const old = JSON.parse(encode(s)); delete old.texts
  const d = decode(JSON.stringify(old)); expect(d.ok && d.state.texts).toEqual([])
})
it('lists boxes on their way and boxes at the door', () => {
  const s = bare(); s.now = 700; const d = { id: 'd', productId: 'fan', count: 10 as const, paid: 1, orderedAt: 0, arrivesAt: 1440 + 540, state: 'coming' as const }
  s.deliveries.push(d, { ...d, id: 'e', productId: 'frog', count: 1, arrivesAt: 600, state: 'outside' })
  expect(phoneScreen(s).waitingOn).toEqual(['A box is outside your shed: 1 × plush frog.', 'A box arrives tomorrow at 9:00 AM: 10 × pocket fan.'])
})
it('lists store money and complaints, each with a time', () => {
  const s = bare(); s.now = 700; const x = { id: 'a', productId: 'frog', customer: 'Otto in Graz', price: 3000, cost: 800, at: 0, state: 'pending' as const, trouble: null }
  s.sales.push(x, { ...x, id: 'b', state: 'paid', trouble: { at: 1, mood: 'mild', text: '', until: 1300, state: 'open', cost: 0 } })
  expect(phoneScreen(s).waitingOn).toEqual(['Otto in Graz wants an answer from your store by 9:40 PM. It is on the computer.', 'Your store pays you $22 tomorrow at 6:00 AM.'])
  s.sales[0]!.price = 300; expect(phoneScreen(s).waitingOn[1]).toBe('Your store takes $5 from you tomorrow at 6:00 AM.')
})
