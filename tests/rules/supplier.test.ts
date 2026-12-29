import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { itemType } from '../../src/content/itemTypes'
import { PRODUCTS } from '../../src/content/products'
import { sellerAds, typesToday } from '../../src/rules/buying'
import { DAY } from '../../src/rules/clock'
import { newGame } from '../../src/rules/game'
import { boxRoom, buzz, packPrice, packsFor, popularity, qualityOf, reviewsFor, tracking, unitCost } from '../../src/rules/supplier'
import type { PackSize } from '../../src/rules/types'
import { netWorth } from '../../src/rules/worth'
import { bare, Game, post } from './helpers'

const order = (...lines: [string, number][]) => ({ type: 'orderGoods' as const, lines: lines.map(([productId, count]) => ({ productId, count: count as PackSize })) })

it('sells medium things singly or in fives only', () => {
  expect(packsFor('frog')).toEqual([1, 5]); expect(packsFor('fan')).toEqual([1, 5, 10, 25])
})
it('costs less each in a bigger pack, for every product', () => {
  for (const p of PRODUCTS) {
    const each = packsFor(p.id).map(n => packPrice(p.id, n) / n)
    each.slice(1).forEach((e, i) => expect(e, p.id).toBeLessThan(each[i]!))
    expect(Number.isInteger(packPrice(p.id, 5))).toBe(true)
    expect(unitCost(p.id)).toBeLessThan(itemType(p.id).value / 2)
  }
})
it('keeps quality in range, the same all game, and different in another', () => {
  for (const p of PRODUCTS) {
    const a = newGame(3); const q = qualityOf(a, p.id)
    expect(q).toBeGreaterThanOrEqual(p.quality[0]); expect(q).toBeLessThanOrEqual(p.quality[1])
    a.now += 9 * DAY; a.rng = 5; expect(qualityOf(a, p.id)).toBe(q)
    expect(qualityOf(newGame(4), p.id)).not.toBe(q)
  }
})
it('gives worse reviews to worse things, nearly all with five stars', () => {
  const seen: { q: number; bad: number }[] = []
  for (let seed = 0; seed < 200; seed++) {
    const s = bare(seed); const p = PRODUCTS[seed % 20]!
    const r = reviewsFor(s, p.id)
    expect(r).toHaveLength(6); expect(new Set(r.map(x => x.text)).size).toBe(6)
    expect(r.filter(x => x.stars === 5).length).toBeGreaterThanOrEqual(5)
    expect(reviewsFor(s, p.id)).toEqual(r)
    seen.push({ q: qualityOf(s, p.id), bad: r.filter(x => p.reviews.bad.includes(x.text)).length })
  }
  seen.sort((a, b) => a.q - b.q)
  const avg = (l: typeof seen) => l.reduce((n, x) => n + x.bad, 0) / l.length
  expect(avg(seen.slice(0, 50))).toBeGreaterThanOrEqual(avg(seen.slice(150)) + 1)
})
it('rises, peaks and fades within 5 to 7 days, then stays quiet at least 5', () => {
  for (let seed = 0; seed < 10; seed++) for (const p of PRODUCTS) {
    const s = bare(seed)
    const days = Array.from({ length: 60 }, (_, d) => popularity(s, p.id, d * DAY + 700))
    expect(Math.max(...days)).toBeGreaterThan(0.95); expect(Math.min(...days)).toBeCloseTo(0.12)
    const runs = days.map(x => (x > 0.121 ? 'u' : '-')).join('').match(/u+|-+/g)!.slice(1, -1)
    expect(runs.length).toBeGreaterThan(4)
    for (const r of runs) { expect(r.length).toBeGreaterThanOrEqual(5); expect(r.length).toBeLessThanOrEqual(r[0] === 'u' ? 7 : 8) }
  }
})
it('calls it quiet under 0.3, everywhere from 0.8, and rising or fading in between', () => {
  const s = bare(2)
  for (let d = 0; d < 40; d++) {
    s.now = d * DAY + 600
    for (const p of PRODUCTS) {
      const now = popularity(s, p.id, s.now); const next = popularity(s, p.id, s.now + DAY)
      expect(buzz(s, p.id)).toBe(now < 0.3 ? 'quiet' : now >= 0.8 ? 'everywhere' : next > now ? 'rising' : 'fading')
    }
  }
})
it('always has at least three products worth advertising', () => {
  for (let seed = 0; seed < 40; seed++) for (let d = 0; d < 40; d++) {
    const s = bare(seed); s.now = d * DAY + 600
    expect(PRODUCTS.filter(p => ['rising', 'everywhere'].includes(buzz(s, p.id))).length).toBeGreaterThanOrEqual(3)
  }
})
it('leaves curbs, shelves, the front page and traders exactly as they were', () => {
  const before = JSON.parse(readFileSync('tests/fixtures/stock-before.json', 'utf8')) as Record<string, unknown>[]
  before.forEach((old, i) => {
    const s = newGame(i + 1); s.flags.firstReply = s.flags.firstSale = true; const g = new Game(s)
    const c = s.items.find(x => x.typeId === 'chair3')!; g.dispatch({ type: 'pickUp', itemId: c.id }); g.dispatch(post(c.id, 2500))
    g.advance(4 * DAY + 100)
    expect({
      rng: s.rng, items: s.items.map(x => x.typeId + x.condition), thrift: s.thrift.map(x => x.typeId + x.price), front: [...typesToday(s)],
      ads: sellerAds(s).filter(a => !itemType(a.typeId).found.includes('bulk')).map(a => `${a.key} ${a.price} ${a.seller}`), trades: s.threads.map(t => t.trade?.typeId ?? '-'),
    }).toEqual(old)
  })
})
it('has other people selling fans, but not on the front page', () => {
  const s = bare(); expect(sellerAds(s).some(a => a.typeId === 'fan')).toBe(true)
  for (let d = 0; d < 20; d++) { s.now = d * DAY + 600; expect([...typesToday(s)].some(t => itemType(t).found.includes('bulk'))).toBe(false) }
})

// ---- Ordering
it('takes the exact total, one box for each line, and nothing if you are a cent short', () => {
  const s = bare(); const g = new Game(s)
  s.cash = packPrice('fan', 10) + packPrice('frog', 1) - 1
  expect(g.dispatch(order(['fan', 10], ['frog', 1])).ok).toBe(false)
  expect(s.deliveries).toHaveLength(0); s.cash++
  expect(g.dispatch(order(['fan', 10], ['frog', 1])).ok).toBe(true)
  expect(s.cash).toBe(0); expect(s.deliveries.map(d => [d.productId, d.count, d.paid])).toEqual([['fan', 10, packPrice('fan', 10)], ['frog', 1, packPrice('frog', 1)]])
})
it('delivers the first order the next day, then takes 2 or 3 days, except samples', () => {
  const days = new Set<number>()
  for (let seed = 0; seed < 30; seed++) {
    const s = bare(seed); s.cash = 1e6; const g = new Game(s)
    g.dispatch(order(['fan', 25])); expect(s.deliveries[0]!.arrivesAt).toBe(DAY + 540)
    g.dispatch(order(['fan', 5], ['frog', 1]))
    const [, pack, sample] = s.deliveries
    const at = pack!.arrivesAt; days.add(Math.floor(at / DAY))
    expect(at % 60).toBe(0); expect(at % DAY).toBeGreaterThanOrEqual(540); expect(at % DAY).toBeLessThanOrEqual(1020)
    expect(sample!.arrivesAt).toBe(DAY + 540)
  }
  expect([...days].sort()).toEqual([2, 3])
})
it('means the day you wake up to when you order at 1 AM', () => {
  const s = bare(); s.now = 2 * DAY + 60
  new Game(s).dispatch(order(['fan', 1]))
  expect(s.deliveries[0]!.arrivesAt).toBe(2 * DAY + 540)
})
it('refuses a fifth box, counting ones on the way and ones outside', () => {
  const s = bare(); s.cash = 1e6; const g = new Game(s)
  g.dispatch(order(['fan', 1], ['frog', 1], ['drone', 1])); g.advance(DAY + 60)
  expect(s.deliveries.every(d => d.state === 'outside')).toBe(true); expect(boxRoom(s)).toBe(1)
  const r = g.dispatch(order(['fan', 1], ['fan', 1])); expect(r).toMatchObject({ ok: false }); if (!r.ok) expect(r.reason).toContain('four')
  expect(g.dispatch(order(['fan', 1])).ok).toBe(true); expect(boxRoom(s)).toBe(0)
})
it.each([['an empty cart', order()], ['an unknown product', order(['yacht', 1])], ['seven of something', order(['fan', 7])], ['ten frogs', order(['frog', 10])]])('refuses %s', (_, a) => {
  const s = bare(); s.cash = 1e6; expect(new Game(s).dispatch(a).ok).toBe(false); expect(s.cash).toBe(1e6)
})
it('delivers while you sleep, and announces it once', () => {
  const s = bare(); s.cash = 1e6; s.now = 1300; const g = new Game(s); let heard = 0
  g.on(e => { if (e.type === 'boxArrived') heard++ })
  g.dispatch(order(['fan', 1])); s.deliveries[0]!.arrivesAt = DAY + 400
  g.dispatch({ type: 'sleep', force: true }); expect(s.deliveries[0]!.state).toBe('outside'); expect(heard).toBe(1)
})
it('counts a paid box as stock, so ordering does not look like losing money', () => {
  const s = bare(); s.cash = 50_000; const before = netWorth(s).total
  new Game(s).dispatch(order(['fan', 25])); expect(netWorth(s).total).toBe(before)
})
it('has news about a box at least every 12 hours', () => {
  const s = bare(); s.cash = 1e6; s.flags.firstOrder = true; const g = new Game(s)
  g.dispatch(order(['fan', 25])); const d = s.deliveries[0]!; s.now = d.arrivesAt
  const t = tracking(s, d)
  const times = [...t.map(x => x.at), d.arrivesAt]
  expect(t[0]!.at).toBe(d.orderedAt); times.slice(1).forEach((x, i) => { expect(x).toBeGreaterThan(times[i]!); expect(x - times[i]!).toBeLessThanOrEqual(720) })
  expect(new Set(t.map(x => x.text)).size).toBe(t.length)
  s.now = d.orderedAt + 30; expect(tracking(s, d)).toHaveLength(1)
})
