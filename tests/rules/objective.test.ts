import { expect, it } from 'vitest'
import { notesFor } from '../../src/content/notes'
import { Game, newGame } from '../../src/rules/game'
import { DRIVEWAYS, FRONT_DOOR, PLACES } from '../../src/content/places'
import { dueNote, goal, objective } from '../../src/rules/objective'
import type { Order, Purchase, Thread } from '../../src/rules/types'
import { bare, give, post, shed } from './helpers'

it('always names the next step to a first sale, then the apartment', () => {
  const s = newGame(1); const g = new Game(s)
  const chair = s.items.find(i => i.typeId === 'chair3')!
  expect(objective(s)).toBe('Get the free chair from the curb')
  chair.where = shed; expect(objective(s)).toBe('Take a photo of it (F)')
  g.dispatch({ type: 'flag', name: 'firstPhoto' }); expect(objective(s)).toBe('List it on jijiji')
  g.dispatch(post(chair.id, 2000)); expect(objective(s)).toBe('Your ad is up. Check the curb while you wait')
  const t: Thread = { id: 't', listingId: s.listings[0]!.id, offer: 1500, agreed: null, slots: [], state: 'open', unread: true, pending: null, trade: null, messages: [], buyer: { id: 'b', name: 'G', kind: 'ordinary', max: 2000, patience: 2, look: 1 } }
  s.threads.push(t); expect(objective(s)).toBe('Agree a price')
  t.state = 'scheduling'; expect(objective(s)).toBe('Agree a price')
  t.state = 'booked'; s.meetups.push({ id: 'm', threadId: 't', at: 900, price: 1500, finalOffer: null, state: 'booked', warned: false, line: '', place: 'shed', comes: true, extra: 0, heard: 0 })
  expect(objective(s)).toBe('Meet G at your shed, 3:00 PM')
  s.meetups[0]!.place = 'gas'; expect(objective(s)).toBe('Meet G at the gas station, 3:00 PM')
  s.now = 910; expect(objective(s)).toBe('G is late. Wait at the gas station'); s.meetups[0]!.state = 'waiting'; expect(objective(s)).toBe('G is waiting at the gas station'); s.now = 480
  s.meetups[0]!.state = 'missed'; t.state = 'dead'; expect(objective(s)).toBe('Your ad is up. Check the curb while you wait')
  s.items = s.items.filter(i => i.where.at !== 'curb'); expect(objective(s)).toBe('Your ad is up. Wait for a reply')
  s.flags.firstSale = s.flags.sawThrift = true; expect(objective(s)).toBe('Save $3,000 for an apartment')
})
it('does not send you back to the curb for a chair that has gone', () => {
  const s = newGame(1); s.items = s.items.filter(i => i.typeId !== 'chair3')
  expect(objective(s)).toBe('Find something to sell at the curb')
})
it('has a text from home every day until the first rent, one at a time', () => {
  const s = newGame(1); const seen: string[] = []
  for (; s.now < 3 * 1440; s.now++) { if (s.now === 2 * 1440 + 1080) s.rentsTaken = 1; const n = dueNote(s); if (n) { s.flags[n.flag] = true; seen.push(`${Math.floor(s.now / 1440) + 1}`) } }
  expect(new Set(seen)).toEqual(new Set(['1', '2', '3'])); expect(seen.length).toBeLessThanOrEqual(5)
})
it('skips old texts instead of sending them all at once', () => {
  const s = newGame(1); s.now = 1440 + 1000
  const n = dueNote(s)!; expect(n.text).toContain('Rent is tomorrow')
  s.flags[n.flag] = true; expect(dueNote(s)).toBeNull()
})
it('does not talk about rent for weeks before an old save had any', () => {
  const s = newGame(1); s.now = 20 * 1440; s.rentsTaken = 0
  expect(notesFor(s).filter(n => n.flag.startsWith('paid')).length).toBe(0)
})
it('warns you the day before rent, then says how it went', () => {
  const s = newGame(1); s.now = 1440 + 12 * 60
  expect(dueNote(s)!.text).toContain('$25')
})
it.each([
  ['enough', 4000, 0, /received/i], ['too little', 1000, 0, /short/i], ['enough, while owing for something else', 4000, 9000, /received/i],
])('says how the rent went with %s', (_, cash, owed, said) => {
  const s = bare(); Object.assign(s, { cash, owed, owedSince: owed ? 1500 : null, now: 2 * 1440 + 1079 })
  new Game(s).advance(30); expect(s.rentsTaken).toBe(1); expect(dueNote(s)!.text).toMatch(said)
})
it('only sends you to someone who is there', () => {
  const s = bare(); s.flags.sawThrift = true; s.owed = 1500; s.owedSince = 720; s.cash = 400_000
  for (const [hour, home] of [[6, false], [7, true], [21, true], [22, false], [25, false]] as const) { s.now = 1440 + hour * 60; expect(objective(s).startsWith('Pay your parents'), `${hour}`).toBe(home) }
  s.owed = 0; s.owedSince = null
  s.now = 1440 + 12 * 60; expect(goal(s)).toMatchObject({ text: 'You have $3,000. Tell the landlord', at: PLACES.apartment })
  s.now = 1440 + 21 * 60; expect(goal(s)).toEqual({ text: 'You have $3,000. The landlord is in from 9', at: null })
})
it('nags harder every day you owe, and stops once you have paid', () => {
  const s = newGame(1); s.rentsTaken = 1; s.owed = 1500; s.owedSince = 2 * 1440 + 1080
  const said = new Set<string>()
  for (s.now = s.owedSince + 60; s.now < 8 * 1440; s.now++) { const n = dueNote(s); if (n) { s.flags[n.flag] = true; said.add(n.text) } }
  expect(said.size).toBeGreaterThanOrEqual(4)
  s.owed = 0; s.owedSince = null; s.now += 200; const after = dueNote(s); expect(after?.text ?? '').not.toMatch(/owe/i)
})

/** After the first sale, with everything going on at once. Each test takes the top thing away. */
const busy = () => {
  const s = bare(); s.now = 1440 + 720; s.owed = 1500; s.owedSince = 720
  const item = give(s, 'lamp', shed)
  s.listings.push({ id: 'l', itemId: item.id, photo: null, photoScore: 0, tone: 'honest', title: 'L', price: 2000, postedAt: 0, status: 'agreed', ships: false, again: false })
  for (const n of ['1', '2']) s.threads.push({ id: `t${n}`, listingId: 'l', offer: 1500, agreed: 1500, slots: [], state: 'booked', unread: false, pending: null, trade: null, messages: [], buyer: { id: `b${n}`, name: `G${n}`, kind: 'ordinary', max: 2000, patience: 2, look: 1 } })
  const m = { price: 1500, finalOffer: null, warned: false, line: '', comes: true, extra: 0, heard: 0 }
  s.meetups.push({ ...m, id: 'm1', threadId: 't1', at: s.now - 5, state: 'waiting', place: 'shed' }, { ...m, id: 'm2', threadId: 't2', at: s.now + 120, state: 'booked', place: 'gas' })
  s.orders.push({ id: 'o', listingId: 'l', itemId: item.id, typeId: 'lamp', buyer: 'Winnie', price: 2000, postage: 1400, lie: 0, shipBy: s.now + 300, payAt: null, refundAt: null, state: 'ordered' } as Order)
  s.purchases.push({ id: 'p', key: 'k', typeId: 'tv', title: 'TV', seller: 'Devon', driveway: 2, state: 'agreed', offer: 3000, until: s.now + 200, messages: [] } as unknown as Purchase)
  return s
}
it('after the first sale, puts what cannot wait first, and says where it is', () => {
  const s = busy()
  expect(goal(s)).toMatchObject({ text: 'G1 is waiting at your shed', at: PLACES.shed })
  s.meetups[0]!.state = 'missed'; expect(goal(s)).toMatchObject({ text: 'Meet G2 at the gas station, 2:00 PM', at: PLACES.gas })
  s.meetups[1]!.at = s.now + 400; expect(goal(s)).toMatchObject({ text: 'Post the goose lamp to Winnie by 5:00 PM', at: PLACES.post })
  s.orders[0]!.shipBy = s.now + 2800; expect(goal(s)).toMatchObject({ text: 'Pick up the TV from Devon by 3:20 PM', at: DRIVEWAYS[2] })
  s.purchases[0]!.until = s.now + 1440; expect(goal(s)).toMatchObject({ text: 'See what the thrift store has', at: PLACES.thrift })
  s.flags.sawThrift = true; expect(goal(s).text).toBe('Pay your parents $15'); expect(goal(s).at).toEqual(FRONT_DOOR)
  s.owed = 0; s.owedSince = null; expect(goal(s)).toEqual({ text: 'Save $3,000 for an apartment', at: null })
  s.cash = 300_000; expect(goal(s)).toMatchObject({ text: 'You have $3,000. Tell the landlord', at: PLACES.apartment })
})
it('does not send you to a shop that has shut, or to the house with empty pockets', () => {
  const s = busy(); s.meetups = []; s.purchases = []; s.cash = 0; s.now = 1440 + 1210; s.orders[0]!.shipBy = s.now + 60
  expect(goal(s).text).toBe('Save $3,000 for an apartment')
})
it('points at the free chair on the first day', () => { expect(goal(newGame(1)).at).toEqual({ x: 1.6, z: 13 }) })
it('sends you to the first box, and only the first', () => {
  const s = bare(); s.flags.sawThrift = true; s.deliveries.push({ id: 'd', productId: 'fan', count: 5, paid: 1, orderedAt: 0, arrivesAt: 1, state: 'coming' })
  expect(objective(s)).toBe('Save $3,000 for an apartment'); s.deliveries[0]!.state = 'outside'
  expect(goal(s)).toEqual({ text: 'Open the box outside the shed', at: { x: 1.4, z: 2.62 } }); s.flags.openedBox = true; expect(objective(s)).toBe('Save $3,000 for an apartment')
})

const sold = (id: string, until: number) => ({ id, productId: 'frog', customer: 'Otto in Graz', price: 3000, cost: 800, at: 0, state: 'paid' as const, trouble: { at: 1, mood: 'mild' as const, text: 'x', until, state: 'open' as const, cost: 0 } })
it('tells you about the store once, and about a complaint that runs out today, below anything with a deadline', () => {
  const s = bare(); s.flags.sawThrift = s.flags.openedBox = true; s.now = 700; s.stats.earned = 15_000
  expect(objective(s)).toBe('Look at Shoplift-ify on the computer'); s.flags.sawStore = true; expect(objective(s)).toBe('Save $3,000 for an apartment')
  s.sales.push(sold('a', 700 + 1440)); expect(objective(s)).toBe('Save $3,000 for an apartment'); s.sales[0]!.trouble!.until = 1300; expect(objective(s)).toBe('Answer Otto in Graz by 9:40 PM')
  s.orders.push({ id: 'o', listingId: 'x', itemId: give(s, 'lamp', shed).id, typeId: 'lamp', buyer: 'Winnie', price: 2000, postage: 700, lie: 0, shipBy: 1500, payAt: null, refundAt: null, state: 'ordered' }); expect(objective(s)).toMatch(/^Post the/)
})
it('has Mom and Dad each mention the boxes and the store once', () => {
  const s = bare(); const g = new Game(s); s.rentsTaken = 9; s.now = 600; s.cash = 90_000; s.stats.earned = 15_000; s.flags.openedBox = true
  for (const id of ['a', 'b']) s.deliveries.push({ id, productId: 'fan', count: 1, paid: 1, orderedAt: 0, arrivesAt: id === 'a' ? 610 : 900, state: 'coming' })
  g.advance(400); g.dispatch({ type: 'openStore' }); s.now += 3 * 1440; g.dispatch({ type: 'closeStore' }); g.dispatch({ type: 'openStore' }); const said = notesFor(s)
  for (const from of ['Mom', 'Dad']) for (const about of [/box|parcel/i, /store/i]) expect(said.filter(n => n.from === from && /^(box|store)/.test(n.flag) && about.test(n.text)), `${from} ${about}`).toHaveLength(1)
})
it('sends you to jijiji with your first box of several, until one is listed', () => {
  const s = bare(); s.flags.sawThrift = s.flags.openedBox = s.flags.sawStore = true
  const fan = give(s, 'fan', shed); expect(objective(s)).toMatch(/^Save/)
  give(s, 'fan', shed); expect(objective(s)).toBe('Sell what came in the box on jijiji'); new Game(s).dispatch(post(fan.id, 1000)); expect(objective(s)).toMatch(/^Save/)
})
