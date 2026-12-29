import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { rentsDueBy } from '../../src/rules/clock'
import { Game, newGame } from '../../src/rules/game'
import { dueNote } from '../../src/rules/objective'
import { decode, encode } from '../../src/rules/save'
import { post } from './helpers'

const midGame = () => {
  const s = newGame(5); const g = new Game(s)
  const chair = s.items.find(i => i.typeId === 'chair3')!
  g.dispatch({ type: 'pickUp', itemId: chair.id })
  g.dispatch(post(chair.id, 2000))
  for (let i = 0; i < 40; i++) {
    g.advance(100)
    for (const t of s.threads) {
      g.dispatch({ type: 'reply', threadId: t.id, move: 'accept' })
      if (t.slots[0]) g.dispatch({ type: 'chooseSlot', threadId: t.id, at: t.slots[0] })
    }
  }
  return s
}

it('round-trips a mid-game state and continues identically', () => {
  const a = midGame()
  expect(a.threads.length).toBeGreaterThan(0)
  const loaded = decode(encode(a))
  if (!loaded.ok) throw new Error(loaded.reason)
  expect(loaded.state).toEqual(a)
  new Game(a).advance(1440); new Game(loaded.state).advance(1440)
  expect(loaded.state).toEqual(a)
})

const broken = (change: (s: any) => void) => { const s = JSON.parse(encode(midGame())); change(s); return JSON.stringify(s) }
it.each([
  ['text that is not JSON', '{"version":1,'], ['empty text', ''], ['null', 'null'], ['a list', '[]'], ['another file', '{"name":"x"}'],
  ['no cash', broken(s => { s.cash = null })], ['text cash', broken(s => { s.cash = '4317' })], ['a negative clock', broken(s => { s.now = -1 })],
  ['items that are not a list', broken(s => { s.items = {} })], ['an unknown item type', broken(s => { s.items[0].typeId = 'yacht' })],
  ['an item nowhere', broken(s => { delete s.items[0].where })], ['a thread without messages', broken(s => { s.threads[0].messages = [] })],
  ['a buyer without a maximum', broken(s => { s.threads[0].buyer.max = null })],
])('reports %s as corrupt', (_, text) => {
  expect(decode(text)).toEqual({ ok: false, reason: 'corrupt' })
})

it('reports a higher version as newer', () => {
  expect(decode(broken(s => { s.version = 4 }))).toEqual({ ok: false, reason: 'newer' })
})

const fixture = (name: string) => readFileSync(`tests/fixtures/save-v1-${name}.json`, 'utf8')
it.each(['fresh', 'booked', 'waiting', 'talking'])('upgrades a version 1 save: %s', name => {
  const old = JSON.parse(fixture(name))
  const r = decode(fixture(name)); if (!r.ok) throw new Error(r.reason)
  expect(r.state).toMatchObject({ version: 3, cash: old.cash, now: old.now, owed: 0, owedSince: null, rentsTaken: rentsDueBy(old.now) })
  expect(r.state.items).toEqual(old.items)
  expect(r.state.meetups.every(m => m.place === 'shed' && m.comes)).toBe(true)
  const g = new Game(r.state)
  for (const m of g.state.meetups) if (m.state === 'talking') g.dispatch({ type: 'answer', meetupId: m.id, choice: 'accept' })
  g.advance(3 * 1440)
  expect(g.state.now).toBeGreaterThan(old.now + 1440)
  expect(decode(encode(g.state)).ok).toBe(true)
})
it('says nothing about rent an old save never paid, and still mentions the town', () => {
  for (const now of [2 * 1440 + 1100, 4 * 1440 + 600, 9 * 1440 + 1200]) {
    const r = decode(JSON.stringify({ ...JSON.parse(fixture('fresh')), now })); if (!r.ok) throw new Error(r.reason)
    expect(dueNote(r.state)!.text).toContain('There is a whole town')
    r.state.now = 16 * 1440 + 1080 - 60; expect(dueNote(r.state)!.text).toContain('Rent is tomorrow')
  }
})
it('knows which Fridays have passed', () => {
  expect([0, 2 * 1440 + 1079, 2 * 1440 + 1080, 9 * 1440 + 1079, 9 * 1440 + 1080].map(rentsDueBy)).toEqual([0, 0, 1, 1, 2])
})
it.each([['now', 480.5], ['nextId', 1.5], ['cash', 10.5], ['owed', -1], ['version', 1.5]])('refuses %s = %d', (k, v) => {
  expect(decode(JSON.stringify({ ...newGame(1), [k]: v }))).toEqual({ ok: false, reason: 'corrupt' })
})
it.each([
  ['a curb that does not exist', broken(s => { s.items[0].where = { at: 'curb', spot: 99 } })],
  ['a meetup without its conversation', broken(s => { s.meetups = [{ ...s.meetups[0], state: 'booked', threadId: 'nobody' }] })],
  ['an open ad for something that is gone', broken(s => { s.listings[0].status = 'live'; s.listings[0].itemId = 'nothing' })],
])('refuses %s', (_, text) => { expect(decode(text)).toEqual({ ok: false, reason: 'corrupt' }) })

const town = (name: string) => readFileSync(`tests/fixtures/save-v2-${name}.json`, 'utf8')
it.each(['parcel', 'owing', 'waiting'])('upgrades a version 2 save: %s', name => {
  const old = JSON.parse(town(name))
  const r = decode(town(name)); if (!r.ok) throw new Error(r.reason)
  expect(r.state).toMatchObject({ version: 3, cash: old.cash, owed: old.owed, now: old.now, deliveries: [], crates: [], soldLately: [], store: null, sales: [] })
  for (const k of ['items', 'orders', 'meetups', 'threads', 'bike', 'fridge'] as const) expect(r.state[k], k).toEqual(old[k])
  expect(r.state.listings.length).toBeGreaterThan(0)
  expect(r.state.listings.every(l => l.again === false)).toBe(true)
  const g = new Game(r.state); g.advance(3 * 1440)
  if (name === 'parcel') expect(g.state.orders[0]!.state).not.toBe('sent')
  expect(decode(encode(g.state)).ok).toBe(true)
})
const crate = { id: 'c1', productId: 'fan', x: 0, z: 0, yaw: 0 }
const sale = { id: 's1', productId: 'fan', customer: 'A', price: 3000, cost: 500, at: 10, state: 'paid', trouble: null }
it.each([
  ['something in a carton that is not there', broken(s => { s.items[0].where = { at: 'crate', crateId: 'c9' } })],
  ['an unknown product', broken(s => { s.crates = [{ ...crate, productId: 'yacht' }] })],
  ['a sale price of 10.5', broken(s => { s.sales = [{ ...sale, price: 10.5 }] })],
  ['a box of seven', broken(s => { s.deliveries = [{ id: 'd', productId: 'fan', count: 7, paid: 1, orderedAt: 1, arrivesAt: 2, state: 'coming' }] })],
])('refuses %s', (_, text) => { expect(decode(text)).toEqual({ ok: false, reason: 'corrupt' }) })
it('accepts cartons and sales that make sense', () => {
  expect(decode(broken(s => { s.crates = [crate]; s.sales = [sale]; s.items[0].where = { at: 'crate', crateId: 'c1' } })).ok).toBe(true)
})
