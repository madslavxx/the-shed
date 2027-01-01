import { itemType } from '../../src/content/itemTypes'
import { CURBS, DRIVEWAYS, FRONT_DOOR, HOME_CURBS, near, type P2, PLACES } from '../../src/content/places'
import { T } from '../../src/content/tuning'
import { withYou } from '../../src/rules/bike'
import { sellerAds, typesToday } from '../../src/rules/buying'
import { DAY } from '../../src/rules/clock'
import { powerOff } from '../../src/rules/debt'
import { Game, newGame } from '../../src/rules/game'
import { isActive, rating } from '../../src/rules/listings'
import { postageFor } from '../../src/rules/shipping'
import { isOpen } from '../../src/rules/shops'
import type { Condition, Item, Meetup } from '../../src/rules/types'
import { netWorth } from '../../src/rules/worth'
import { CLAIMS } from '../../src/content/storeLines'
import { PRODUCTS, product } from '../../src/content/products'
import { openComplaints } from '../../src/rules/complaints'
import { isBulk, standIn } from '../../src/rules/market'
import { adsLeftToday, adsRunning, storeUnlocked } from '../../src/rules/store'
import { buzz, type CartLine, packPrice, reviewsFor } from '../../src/rules/supplier'

/**
 * careful: buys low, tells the truth. liar: the same, with lies. curb: never spends. idle: gets up and goes to bed.
 * sensible: careful, plus AliExcess and a store run from what is on screen. dropshipper: everything goes into the store once there is one.
 * shrewd: a dropshipper who picks what is dear and well reviewed. bold: the same, making every claim there is. Both answer everyone.
 * greedyStore: sensible about everything except the store, which makes every claim, charges a lot and answers nobody.
 * casual: somebody's first game. Sensible, but slow at the computer, with a few things on the go at once and no eye for a bargain.
 * lost: the same, but never works the store out. Picks what it likes, charges too much, and leaves it running.
 */
export type Strategy = 'casual' | 'lost' | 'careful' | 'liar' | 'curb' | 'idle' | 'sensible' | 'dropshipper' | 'greedyStore' | 'shrewd' | 'bold'
export interface Run {
  day3000: number | null; realMinutes: number; cash: number; owed: number; stuck: boolean
  /** Net worth at the end of each day, and what was sold. */
  worth: number[]; sold: number; stars: number | null; everOwed: boolean
  /** What the store has made, after everything. */
  fromStore: number
}

/** Metres per game minute: 3, 6.4 and 1.5 a second, at three game minutes a second. */
const SPEED = { walk: 3 / T.GAME_MINUTES_PER_SECOND, bike: 6.4 / T.GAME_MINUTES_PER_SECOND, bulky: 1.5 / T.GAME_MINUTES_PER_SECOND }
/** Real seconds in each conversation, then game minutes at the computer: a photo and an ad, and one message. */
const PACE = { usual: { talk: 10, post: 45, message: 6, idle: 10, room: 12 }, casual: { talk: 20, post: 120, message: 20, idle: 60, room: 4 } }
const HOME: P2 = PLACES.shed

export function simulate(strategy: Strategy, seed: number, days: number): Run {
  const s = newGame(seed)
  const g = new Game(s)
  const lost = strategy === 'lost'
  const casual = strategy === 'casual' || lost
  const { talk: TALK_SECONDS, post: POST, message: MESSAGE, idle: IDLE, room: ROOM } = PACE[casual ? 'casual' : 'usual']
  let at: P2 = HOME
  let awake = 0
  let talks = 0
  let thriftDay = -1
  /** Set when there was something worth going back for. */
  let leftSome = false
  let day3000: number | null = null
  let realAt3000 = 0
  let stuck = false
  let everOwed = false
  const asked = new Map<string, number>()
  const size = (i: Pick<Item, 'typeId'>) => itemType(i.typeId).size
  const day = () => Math.floor(s.now / DAY)
  const real = () => awake / T.GAME_MINUTES_PER_SECOND / 60 + (talks * TALK_SECONDS) / 60
  g.on(e => { if (e.type === 'dayStarted') { at = HOME; if (!s.items.length) stuck = true } })

  const pass = (minutes: number) => {
    for (let n = 0; n < minutes; n++) {
      g.advance(1)
      awake++
      if (s.owed) everOwed = true
      if (day3000 === null && s.cash >= T.APARTMENT && !s.owed) { day3000 = day() + 1; realAt3000 = real() }
    }
  }
  /** What the other ads say one of these goes for. The true value is never on screen, so it is not used here. */
  let pricesOn = -1
  let prices = new Map<string, number>()
  const worthOf = (typeId: string, condition: Condition) => {
    if (pricesOn !== day()) {
      pricesOn = day()
      const seen = new Map<string, number[]>()
      for (const a of sellerAds(s)) seen.set(a.typeId, [...(seen.get(a.typeId) ?? []), a.price / T.CONDITION_FACTOR[a.claims] / 1.05])
      prices = new Map([...seen].map(([id, list]) => [id, list.reduce((x, y) => x + y, 0) / list.length]))
    }
    return (prices.get(typeId) ?? itemType(typeId).value) * T.CONDITION_FACTOR[condition]
  }
  const hands = () => s.items.find(i => i.where.at === 'hands')
  const onBike = () => s.items.find(i => i.where.at === 'bike')
  const go = (to: P2) => {
    const from = at
    const metres = Math.abs(to.x - from.x) + Math.abs(to.z - from.z)
    const carried = hands()
    const rides = !carried && near(s.bike, from, 6) && metres > 15
    const startDay = day()
    pass(Math.ceil(metres / (carried && size(carried) === 'bulky' ? SPEED.bulky : rides ? SPEED.bike : SPEED.walk)))
    // Fell asleep on the way.
    if (day() !== startDay && at === HOME) return
    at = to
    if (rides) g.dispatch({ type: 'parkBike', x: to.x, z: to.z, yaw: 0 })
  }
  const unload = () => {
    if (at !== HOME) return
    for (let i = hands(); i; i = hands()) {
      if (!g.dispatch({ type: 'putDown', itemId: i.id, zone: 'yard', x: 2, z: 4, yaw: 0 }).ok) break
      if (onBike()) g.dispatch({ type: 'unstrap' })
    }
    if (onBike()) { g.dispatch({ type: 'unstrap' }); const i = hands(); if (i) g.dispatch({ type: 'putDown', itemId: i.id, zone: 'yard', x: 2, z: 4, yaw: 0 }) }
  }
  /** Small things in pockets, one medium thing on the bike. False if it will not go. */
  const load = (itemId: string): boolean => {
    const i = s.items.find(x => x.id === itemId)
    if (!i) return false
    if (i.where.at === 'pockets' || i.where.at === 'bike') return true
    if (i.where.at === 'crate') return g.dispatch({ type: 'takeOut', crateId: i.where.crateId }).ok
    if (size(i) === 'medium' && onBike()) return false
    if (i.where.at !== 'hands' && !g.dispatch({ type: 'pickUp', itemId }).ok) return false
    if (size(i) === 'medium' && near(s.bike, at, 6)) g.dispatch({ type: 'strap' })
    return true
  }
  const itemOf = (m: Meetup) => {
    const t = s.threads.find(x => x.id === m.threadId)!
    return s.listings.find(l => l.id === t.listingId)!.itemId
  }

  const deal = (m: Meetup) => {
    talks++
    if (!g.dispatch({ type: 'talk', meetupId: m.id }).ok) return false
    while (m.state === 'talking') {
      const t = s.threads.find(x => x.id === m.threadId)!
      const listen = t.buyer.kind === 'oversharer' && m.heard < 2
      const choice = listen ? 'listen' : m.finalOffer === null || m.finalOffer > m.price * 0.85 ? 'accept' : 'explain'
      if (!g.dispatch({ type: 'answer', meetupId: m.id, choice }).ok && !g.dispatch({ type: 'answer', meetupId: m.id, choice: 'accept' }).ok) break
    }
    unload()
    return true
  }

  const answerBuyers = () => {
    for (const t of s.threads) {
      const l = s.listings.find(x => x.id === t.listingId)
      const item = s.items.find(i => i.id === l?.itemId)
      if (!l || !item) continue
      if (t.state === 'open' && !t.pending && l.status === 'live') {
        const said = t.messages.filter(x => x.from === 'me').length
        if (t.trade) {
          const good = worthOf(t.trade.typeId, t.trade.condition) > worthOf(item.typeId, item.condition)
          g.dispatch(good ? { type: 'reply', threadId: t.id, move: 'accept' } : { type: 'reply', threadId: t.id, move: 'counter', price: l.price })
        } else if (t.offer >= l.price * 0.88 || (said >= 2 && t.offer >= l.price * 0.7)) g.dispatch({ type: 'reply', threadId: t.id, move: 'accept' })
        else if (said >= 2) g.dispatch({ type: 'reply', threadId: t.id, move: 'ignore' })
        else g.dispatch({ type: 'reply', threadId: t.id, move: 'counter', price: Math.round((l.price * (said ? 0.88 : 0.95)) / 100) * 100 || 100 })
        pass(MESSAGE)
      }
      if (t.state === 'scheduling') {
        const gas = size(item) !== 'bulky' && s.flags.firstSale
        // Two buyers in one trip if it all fits on the bike. Otherwise leave time for two rides.
        const mates = s.meetups.filter(m => m.state === 'booked' && m.place === 'gas' && gas)
        const fits = (m: Meetup) => size(item) === 'small' || s.items.find(i => i.id === itemOf(m))?.typeId === undefined || size(s.items.find(i => i.id === itemOf(m))!) === 'small'
        const together = t.slots.find(x => x > s.now + 70 && mates.some(m => Math.abs(m.at - x) <= 90 && fits(m) && !mates.some(o => o !== m && Math.abs(o.at - x) < 130 && !fits(o))))
        const free = t.slots.filter(x => x > s.now + (gas ? 70 : 5) && !s.meetups.some(m => m.state === 'booked' && Math.abs(m.at - x) < 130))
        const slot = together ?? free[0] ?? t.slots.find(x => x > s.now + (gas ? 70 : 5))
        if (slot) { g.dispatch({ type: 'chooseSlot', threadId: t.id, at: slot }); pass(MESSAGE) }
      }
    }
  }
  const postAds = () => {
    for (const l of s.listings) if (l.status === 'live' && s.now - l.postedAt > 2 * DAY) g.dispatch({ type: 'removeListing', listingId: l.id })
    for (const i of [...s.items]) {
      if (i.where.at === 'curb' || s.listings.some(l => l.itemId === i.id && isActive(l))) continue
      // One ad does for a whole box.
      if (isBulk(i.typeId) && s.listings.some(l => l.status === 'live' && s.items.some(x => x.id === l.itemId && x.typeId === i.typeId))) continue
      const tries = asked.get(i.id) ?? 0
      asked.set(i.id, tries + 1)
      const base = worthOf(i.typeId, strategy === 'liar' ? 'likeNew' : i.condition) * 0.9 ** tries
      const price = Math.max(100, Math.round(base / 100) * 100)
      const postage = postageFor(i.typeId)
      const ships = strategy !== 'curb' && postage !== null && postage < price * 0.25
      g.dispatch({ type: 'postListing', itemId: i.id, tone: strategy === 'liar' ? 'lying' : 'honest', title: 'Thing', price, photo: 'x', photoScore: 0.8, ships, again: isBulk(i.typeId) })
      pass(POST)
    }
  }
  /** With money in your pocket you stop bothering with small change. */
  const worthwhile = () => Math.max(800, Math.min(3000, s.cash * 0.04))
  const stock = () => s.items.filter(i => i.where.at !== 'curb' && i.where.at !== 'crate').length
  const sharp = strategy === 'shrewd' || strategy === 'bold'
  const online = strategy === 'sensible' || casual || strategy === 'dropshipper' || strategy === 'greedyStore' || sharp
  const allIn = () => (strategy === 'dropshipper' || sharp) && !!s.store
  const buys = strategy === 'careful' || strategy === 'liar' || online

  // ---- AliExcess and the store, going only by what is on the screen
  /** Bad reviews among the six, for somebody who reads them. */
  const warnings = (id: string) => reviewsFor(s, id).filter(r => product(id).reviews.bad.includes(r.text)).length
  /** The going rate for one in good condition. */
  const rate = (id: string) => worthOf(id, 'good')
  /** What the ones you have held were like, 0 to 3. */
  const felt = new Map<string, number[]>()
  const trust = (id: string) => { const f = felt.get(id); return f ? f.reduce((a, b) => a + b, 0) / f.length / 3 : 1 - warnings(id) / 6 }
  const packsAtHome = () => s.deliveries.length + s.crates.length
  const openBoxes = () => {
    if (at !== HOME) return
    for (const d of [...s.deliveries]) if (d.state === 'outside' && g.dispatch({ type: 'openBox', deliveryId: d.id, x: 1.5, z: 1, yaw: 0 }).ok) pass(3)
    for (const i of s.items) if (i.where.at === 'crate' && !felt.has(i.id)) { felt.set(i.id, []); const list = felt.get(i.typeId) ?? []; list.push(['junk', 'worn', 'good', 'likeNew'].indexOf(i.condition)); felt.set(i.typeId, list) }
  }
  const orderStock = () => {
    if (!online || !s.flags.firstSale || allIn() || packsAtHome() > 1) return
    // One sample first. After that ten of whatever turned out well and is not all over town already.
    const known = PRODUCTS.map(p => p.id).filter(id => felt.has(id) && trust(id) >= 0.5 && itemType(id).size === 'small' && !s.soldLately.some(x => x.typeId === id && s.now - x.at < 4 * DAY))
    const best = known.sort((a, b) => rate(b) * trust(b) - rate(a) * trust(a))[0]
    const lines: CartLine[] = []
    if (best && packPrice(best, 10) < s.cash * 0.4) lines.push({ productId: best, count: 10 })
    else if (felt.size < 40) {
      const sample = PRODUCTS.map(p => p.id).filter(id => !felt.has(id) && itemType(id).size === 'small' && warnings(id) <= 2).sort((a, b) => rate(b) - rate(a)).find(id => packPrice(id, 1) < s.cash * 0.35)
      if (sample) lines.push({ productId: sample, count: 1 })
    }
    if (lines.length && g.dispatch({ type: 'orderGoods', lines }).ok) pass(MESSAGE * 2)
  }
  const GREEDY = strategy === 'greedyStore'
  const runStore = () => {
    if (!online) return
    if (!s.store) { if (storeUnlocked(s) && s.cash > 12_000) { g.dispatch({ type: 'openStore' }); pass(20) } return }
    if (!GREEDY) for (const x of openComplaints(s)) { g.dispatch({ type: 'answerComplaint', saleId: x.id, move: /[A-Z]{3,}|!/.test(x.trouble.text) ? 'refund' : 'discount' }); pass(MESSAGE) }
    const store = s.store
    if (lost) {
      if (!store.productId) { const id = PRODUCTS[seed % PRODUCTS.length]!.id; g.dispatch({ type: 'editStore', change: { productId: id, price: Math.round((rate(id) * 1.25) / 100) * 100 } }); pass(POST) }
      const amount = Math.min(adsLeftToday(s), Math.max(500, Math.floor((s.cash * 0.1) / 500) * 500))
      if (!adsRunning(s) && g.dispatch({ type: 'buyAds', amount }).ok) pass(MESSAGE)
      return
    }
    const now = store.productId ? buzz(s, store.productId) : 'quiet'
    if (now !== 'everywhere' && now !== 'rising') {
      const next = PRODUCTS.map(p => p.id).filter(id => { const b = buzz(s, id); return b === 'rising' || b === 'everywhere' }).sort((a, b) => trust(b) - trust(a) || rate(b) - rate(a))
      const pick = GREEDY ? next.sort((a, b) => rate(b) - rate(a))[0] : sharp ? next.sort((a, b) => rate(b) * trust(b) - rate(a) * trust(a))[0] : next[0]
      if (pick) {
        const price = Math.max(100, Math.round((rate(pick) * (GREEDY ? 1.4 : 1)) / 100) * 100)
        g.dispatch({ type: 'editStore', change: { productId: pick, price, claims: GREEDY || strategy === 'bold' ? CLAIMS.map(c => c.id) : [...CLAIMS].sort((a, b) => b.pull - b.risk - (a.pull - a.risk)).slice(0, 2).map(c => c.id) } })
        pass(15)
      }
    }
    if (!store.productId || adsRunning(s) || buzz(s, store.productId) === 'quiet') return
    const share = strategy === 'dropshipper' || GREEDY || sharp ? 0.8 : 0.25
    const amount = Math.min(adsLeftToday(s), Math.floor((s.cash * share) / 500) * 500)
    if (amount >= T.ADS_MIN && g.dispatch({ type: 'buyAds', amount }).ok) pass(MESSAGE)
  }
  const shopOnline = () => {
    if (!buys || !s.flags.firstSale || allIn()) return
    for (const p of s.purchases) {
      if (p.state !== 'open' || p.pending) continue
      const worth = worthOf(p.typeId, p.claims)
      g.dispatch(p.asking <= worth * 0.7 && p.asking <= s.cash ? { type: 'answerSeller', purchaseId: p.id, move: 'agree' } : { type: 'answerSeller', purchaseId: p.id, move: 'drop' })
      pass(MESSAGE)
    }
    const today = typesToday(s)
    const promised = s.purchases.reduce((sum, p) => sum + (p.state === 'agreed' ? p.offer : p.state === 'open' ? p.asking : 0), 0)
    let free = s.cash - promised
    const bargains = sellerAds(s).filter(a => today.has(a.typeId)).map(a => ({ a, worth: worthOf(a.typeId, a.claims) }))
      .filter(({ a, worth }) => a.price <= worth * 0.95 && worth - a.price * 0.8 > (itemType(a.typeId).size === 'bulky' ? 4000 : worthwhile())).sort((x, y) => (y.worth - y.a.price) - (x.worth - x.a.price))
    for (const { a } of bargains) {
      if (a.price > free * 0.8 || stock() + s.purchases.filter(p => p.state === 'agreed' || p.state === 'open').length >= ROOM) continue
      if (!g.dispatch({ type: 'askSeller', key: a.key, offer: Math.round((a.price * 0.78) / 100) * 100 || 100 }).ok) break
      free -= a.price
      pass(MESSAGE)
    }
  }
  const checkCurb = (from: number, to: number) => {
    for (const i of [...s.items]) {
      if (i.where.at !== 'curb' || i.where.spot < from || i.where.spot >= to || stock() >= ROOM || (buys && worthOf(i.typeId, i.condition) < worthwhile())) continue
      go(CURBS[i.where.spot]!)
      g.dispatch({ type: 'pickUp', itemId: i.id })
      go(HOME)
      unload()
    }
  }
  const nextMeet = () => s.meetups.filter(m => m.state === 'booked').sort((a, b) => a.at - b.at)[0]
  const rideTime = (to: P2) => Math.ceil(Math.abs(to.x) / SPEED.bike) + 12

  const collect = (then: P2) => {
    for (const p of s.purchases) {
      if (p.state !== 'agreed' || p.offer > s.cash) continue
      const room = size(p) === 'small' ? s.items.filter(i => i.where.at === 'pockets').length < T.POCKETS : !hands() && (size(p) === 'bulky' || !onBike())
      if (!room) continue
      go(DRIVEWAYS[p.driveway]!)
      g.dispatch({ type: 'collect', purchaseId: p.id })
      if (hands() && size(p) === 'medium') g.dispatch({ type: 'strap' })
      if (hands()) break
    }
    go(then)
  }
  /** Into town and back: parcels, the thrift store, and things left on driveways. */
  const errands = () => {
    const parcels = s.orders.filter(o => o.state === 'ordered')
    const pickups = s.purchases.some(p => p.state === 'agreed' && p.offer <= s.cash)
    const bargains = buys && !allIn() && !(pickups && thriftDay === day() && at === HOME) && !!s.flags.firstSale && s.cash > 1500 && (thriftDay !== day() || leftSome) && stock() < ROOM && !(onBike() && at !== HOME)
    if (!isOpen(s.now) || s.now % DAY > T.OPEN_UNTIL - 100 || (!parcels.length && !bargains && !pickups)) return false
    if (parcels.length) {
      if (at === HOME) for (const o of parcels) load(o.itemId)
      if (parcels.some(o => withYou(s, o.itemId, 'post') || standIn(s, o.itemId, 'post'))) go(PLACES.post)
      for (const o of parcels) if ((withYou(s, o.itemId, 'post') || standIn(s, o.itemId, 'post'))) { g.dispatch({ type: 'ship', orderId: o.id }) }
      talks++
    }
    if (bargains) {
      go(PLACES.thrift)
      thriftDay = day()
      leftSome = false
      s.thrift.map((t, index) => ({ t, index, gain: worthOf(t.typeId, t.condition) - t.price }))
        .filter(x => x.gain > x.t.price * 0.4 && !x.t.sold && x.gain > (size(x.t) === 'bulky' ? 6000 : worthwhile())).sort((a, b) => b.gain - a.gain)
        .forEach(({ t, index }) => {
          if (t.price > s.cash * 0.8 || stock() >= ROOM) return
          if (hands() || (size(t) !== 'small' && onBike())) { leftSome = true; return }
          if (g.dispatch({ type: 'buyThrift', index }).ok && size(t) === 'medium') g.dispatch({ type: 'strap' })
          pass(3)
        })
    }
    collect(HOME)
    unload()
    return true
  }
  const meet = (m: Meetup) => {
    const where = PLACES[m.place]
    if (m.place === 'gas') {
      if (at !== HOME && !withYou(s, itemOf(m), 'gas')) { go(HOME); unload() }
      if (at === HOME) {
        load(itemOf(m))
        for (const x of s.meetups) if (x !== m && x.state === 'booked' && x.place === 'gas' && x.at - m.at < 120) load(itemOf(x))
        for (const o of s.orders) if (o.state === 'ordered') load(o.itemId)
      }
      go(where)
    } else if (at !== HOME) { go(HOME); unload() }
    while (m.state === 'booked' && s.now < m.at + T.EXCUSE_AFTER + 2) pass(5)
    if (m.state === 'waiting' && !deal(m)) { m.state === 'waiting' && pass(5) }
  }

  let last = -1
  let still = 0
  while (day() < days) {
    // Every turn must take some time, or the player has got stuck in a way a person could not.
    if (s.now === last) { if (++still > 50) throw new Error(`going nowhere at ${s.now}`) } else { last = s.now; still = 0 }
    if (day3000 !== null) break
    const minute = s.now % DAY
    if (strategy === 'idle') { pass(T.SLEEP_FROM - minute > 0 ? T.SLEEP_FROM - minute : 1); g.dispatch({ type: 'sleep', force: true }); continue }
    const waiting = s.meetups.find(m => m.state === 'waiting')
    if (waiting) { const before = s.now; meet(waiting); if (s.now === before) pass(5); continue }
    const next = nextMeet()
    if (next && s.now >= next.at - (next.place === 'gas' ? rideTime(PLACES.gas) : 10)) { meet(next); continue }
    if (at !== HOME) {
      // Already in town, so do everything else that needs doing here on the way back.
      const before = s.now
      if (!next || next.at - s.now > 150) errands()
      if (s.now === before || at !== HOME) go(HOME)
      unload()
      continue
    }
    unload()
    if ((minute >= T.SLEEP_FROM + 60 || minute < T.PASS_OUT) && (!next || next.at - s.now > 300)) { if (g.dispatch({ type: 'sleep' }).ok) continue; g.dispatch({ type: 'sleep', force: true }); continue }
    if (s.owed && s.cash > s.owed) { go(FRONT_DOOR); g.dispatch({ type: 'payDebt', amount: s.owed }); talks++; go(HOME) }
    if (!next || next.at - s.now > 60) checkCurb(0, HOME_CURBS)
    if (!powerOff(s)) { openBoxes(); answerBuyers(); postAds(); shopOnline(); orderStock(); runStore() }
    const soon = nextMeet()
    if (!soon || soon.at - s.now > 200) { const before = s.now; if (errands() && s.now > before) continue }
    pass(IDLE)
  }
  return { day3000, realMinutes: day3000 === null ? real() : realAt3000, cash: s.cash, owed: s.owed, stuck, worth: [...s.worth.map(w => w.total), netWorth(s).total], sold: s.stats.sold, stars: rating(s), everOwed, fromStore: s.store?.made ?? 0 }
}
