import { expect, it } from 'vitest'
import { driveway, type Talk, townTalk } from '../../src/ui/townTalk'
import { bare, Game, give, post, shed } from '../rules/helpers'

const NOON = 720
const set = () => { const s = bare(1, true); s.now = NOON; return { s, game: new Game(s) } }
const labels = (t: Talk) => t.options.map(o => o[0])
const pick = (t: Talk, text: string) => { const o = t.options.find(x => x[0].includes(text)); if (!o) throw new Error(`no "${text}" in ${labels(t)}`); return o[1]() }

it('never shows a choice you cannot take: no "Pay $20" with $5', () => {
  const { s, game } = set()
  s.owed = 4000; s.owedSince = 0; s.cash = 500
  expect(labels(townTalk(game, 'mom')).join()).not.toContain('$40'); expect(labels(townTalk(game, 'mom')).join()).not.toContain('$20')
  expect(labels(townTalk(game, 'mom'))[0]).toContain('$5')
  s.cash = 2500; expect(labels(townTalk(game, 'mom'))[0]).toContain('half, $20')
  s.cash = 4000; expect(labels(townTalk(game, 'mom'))[0]).toContain('$40')
  const lamp = give(s, 'lamp', { at: 'hands' }); s.flags.firstSale = true
  s.orders.push({ id: 'o', listingId: 'x', itemId: lamp.id, typeId: 'lamp', buyer: 'Mrs. Pike', price: 2000, postage: 700, lie: 0, shipBy: NOON + 900, payAt: null, refundAt: null, state: 'ordered' })
  s.cash = 600; expect(labels(townTalk(game, 'post')).join()).not.toContain('Post')
  s.cash = 700; pick(townTalk(game, 'post'), 'Post'); expect(s.orders[0]!.state).toBe('sent'); expect(s.cash).toBe(0)
})
it('pays off the fridge in person', () => {
  const { s, game } = set(); s.owed = 4000; s.owedSince = 0; s.fridge = [{ text: 'Shed rent, week 1', amount: 4000, at: 0 }]; s.cash = 5000
  expect(townTalk(game, 'mom').line).toContain('Shed rent, week 1')
  pick(townTalk(game, 'mom'), 'Pay'); expect(s.owed).toBe(0); expect(s.cash).toBe(1000)
})
it('says dinner is on while the outlet is busy', () => {
  const { s, game } = set(); s.owed = 4000; s.owedSince = 0; s.now = 1440 + 18 * 60
  expect(townTalk(game, 'mom').line).toContain('The outlet is busy')
})
it('has the pawn shop name a price for what you are holding, and not for what is promised', () => {
  const { s, game } = set(); const lamp = give(s, 'lamp', { at: 'hands' })
  expect(labels(townTalk(game, 'pawn')).join()).not.toContain('Take')
  const before = s.cash; pick(townTalk(game, 'pawn', lamp.id), 'Take'); expect(s.items).toHaveLength(0); expect(s.cash).toBeGreaterThan(before)
  const two = give(s, 'lamp', shed); game.dispatch(post(two.id, 2000)); s.listings.at(-1)!.status = 'agreed'; two.where = { at: 'hands' }
  expect(labels(townTalk(game, 'pawn', two.id)).join()).not.toContain('Take')
})
it('tells you what the landlord still needs', () => {
  const { s, game } = set(); s.cash = 100_000
  expect(townTalk(game, 'landlord').line).toContain('$2,000'); s.cash = 300_000; s.owed = 100; expect(townTalk(game, 'landlord').line).toContain('parents')
  s.owed = 0; expect(townTalk(game, 'landlord').line).toBe('The paint is drying. Come back next update.')
})
it('passes on gossip about you, or a joke when there is none', () => {
  const { s, game } = set()
  for (const who of ['thrift', 'pawn', 'post', 'mom', 'passer'] as const) expect(townTalk(game, who).line.length).toBeGreaterThan(10)
  s.deeds.push({ kind: 'sold', name: 'Brenda', typeId: 'lamp', at: 0 }); expect(townTalk(game, 'thrift').line).toContain('Brenda')
})
it('shows what a seller’s thing is really like before you pay, and lets you leave it', () => {
  const { s, game } = set()
  s.purchases.push({ id: 'p', adKey: 'k', typeId: 'lamp', claims: 'likeNew', condition: 'worn', title: 'Lamp', seller: 'Trish', asking: 900, lowest: 700, offer: 900, patience: 1, messages: [{ from: 'me', text: 'x', at: 0 }], driveway: 0, until: NOON + 99, pending: null, unread: false, state: 'agreed' })
  const t = driveway(game, 'p')!; expect(t.line).toMatch(/like new/i); expect(t.line).toMatch(/worn/i)
  s.cash = 100; expect(labels(driveway(game, 'p')!).join()).not.toContain('Pay')
  s.cash = 900; pick(driveway(game, 'p')!, 'Pay'); expect(s.items[0]!.condition).toBe('worn'); expect(driveway(game, 'p')).toBeNull()
})
it('does not have everybody on the street say the same thing', () => {
  const { s, game } = set()
  const all = () => new Set([1, 2, 3, 4, 5, 6, 7, 8].map(n => townTalk(game, 'passer', undefined, 0, `folk:passer${n}`).line)).size
  expect(all()).toBe(8)
  for (const [i, name] of ['Brenda', 'Walt', 'Mei'].entries()) s.deeds.push({ kind: 'sold', name, typeId: 'tv', at: i })
  expect(all()).toBeGreaterThan(3); expect(townTalk(game, 'passer').line).not.toContain(' tv')
})
it('has the thrift store and the post office notice the boxes', () => {
  const { s, game } = set(); const lines = (who: 'thrift' | 'post') => [0, 1, 2].map(t => townTalk(game, who, undefined, t).line).join(' ')
  for (const who of ['thrift', 'post'] as const) { s.flags.openedBox = false as never; const before = lines(who); s.flags.openedBox = true; expect(lines(who)).not.toBe(before); expect(lines(who)).toMatch(/box|parcel/i) }
})
it('posts a twin when the one they bought is still at home', () => {
  const { s, game } = set(); s.cash = 5000; s.flags.firstSale = true
  const home = give(s, 'fan', shed); const twin = give(s, 'fan', { at: 'pockets' }); twin.condition = home.condition
  s.orders.push({ id: 'o', listingId: 'x', itemId: home.id, typeId: 'fan', buyer: 'Mrs. Pike', price: 1200, postage: 600, lie: 0, shipBy: NOON + 900, payAt: null, refundAt: null, state: 'ordered' })
  pick(townTalk(game, 'post'), 'Post'); expect(s.orders[0]!.state).toBe('sent')
})
