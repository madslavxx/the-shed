# The Shed, Plan 2: The Town

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** You can leave the yard: walk or cycle to main street, buy stock at the thrift store and from other people's ads, meet buyers at the gas station, post parcels, pawn junk, and owe your parents rent.

**Architecture:** Same split as Plan 1. The seeded rules engine owns all state; the 3D world and the computer send it actions and react to events. Places are plain coordinates in `src/content/places.ts`, shared by rules and world. The street is built in chunks so only what is in view is drawn.

**Tech Stack:** Unchanged: TypeScript 7, Vite 8, Three.js 0.188, Preact 11, Vitest 5 with happy-dom, Playwright 1.66. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-29-the-shed-design.md`, sections 5, 6, 8 (rent and goal only) and 9.

**Where this stops:** milestone 3 of the spec's section 14. It ends with the user playing it.

| Later plan | Covers |
|---|---|
| 3 | AliExcess, then Shoplift-ify |
| 4 | Cars, watches, shed upgrades, Clout, the ending |
| 5 | Balance across the whole game, music, polish, Game Jolt release, Windows download |

Until Plan 4: the car lot is fenced off with a "Reopening soon" sign, the pawn shop's watch case is locked, and the landlord stands outside the apartment building saying the paint is drying.

## What the first playtest changed

- Kept as they are: humour, haggling, day length, reply speed.
- **Every wait explains itself.** Anything the player waits for (a seller's answer, a parcel's money, a buyer walking over) shows what is happening and when it ends.
- **Earnings.** A simulation of the current rules (25 games of 6 days for each line, perfect play, no travel time) gave:

| Ads always up | Sales a day | Money a day |
|---|---|---|
| 2 | 6.5 | $212 |
| 4 | 11.5 | $373 |
| 8 | 14.3 | $466 |

Buyers are not the limit; stock is. So this plan adds better stock and leaves reply rates alone. Travel time then becomes the second limit, which is what makes the bike and good planning matter.

## Global Constraints

- `src/rules/` and `src/content/` import nothing from `three`, `preact`, the DOM, `src/world/` or `src/computer/`. No `Math.random()` or `Date` there.
- "The world and the computer never change game state directly."
- Money is integer cents. "Cash cannot go below zero. Anything you cannot cover becomes money owed."
- "The game never displays an item's true value." Condition may be shown.
- "Everything else [is] bought with cash in hand only. Nothing is sold to you on credit."
- "A single continuous outdoor area with no loading between places. Shop interiors are part of it."
- "People jump out of the way and cannot be hurt. Nothing gets damaged."
- "60 frames a second at 1080p on a typical laptop with built-in graphics."
- "Suitable for teens. No slurs, sexual content or real people." No real logos. Jokes target gurus, junk products, scams and marketplace behaviour, never poor people.
- Same palette and comic look as Plan 1. All asset paths relative.
- A Plan 1 save must load and keep its cash, items, ads and booked buyers.
- Ad advice stays on days 1 and 2 only.

## Review Focus

1. **A Plan 1 save, including one with a buyer booked, waiting or mid-conversation.** It loads and carries on. (Tests in Task 1)
2. **Standing at the gas station while the item is at home, or on a bike parked elsewhere.** "Go and get it first", and the buyer keeps waiting. (Test in Task 5)
3. **A shop closing with you inside, or falling asleep in town with things in your hands and on the bike.** You can walk out, and nothing is lost. (Tests in Tasks 5 and 9)
4. **Money edges:** rent equal to cash, rent while asleep, a refund with no cash, a debt payment larger than the debt. Never negative, never charged twice. (Tests in Task 2)
5. **One item promised twice:** a local buyer and a postal order on the same ad, or pawning, posting or trading something under a live ad. (Tests in Tasks 3 and 8)

## The map

Metres. The shed stays at the origin and the street runs east along x, road from z 14 to 20. Walking is 3 m/s, so the spec's 40 seconds to the gas station is 120 m of path, and 75 seconds to the apartment building is 225 m, counting the walk out of the yard. The bike's 35 seconds makes it 6.4 m/s.

| Place | x | Side |
|---|---|---|
| Shed, parents' house | 0, 9 | near (z < 14) |
| Sellers' driveways, 6 | 34, 46, 58, 70 near; 40, 64 far | both |
| Main street starts | 88 | |
| Thrift store | 98 | far (z > 20) |
| Gas station, with the meeting point | 114 | near |
| Pawn shop | 140 | near |
| Post office | 160 | far |
| Used car lot (closed) | 186 | near |
| Apartment building, landlord | 218 | far |
| Water tower, "MIDDLING" | 130 | behind the far side, visible everywhere |

## File Structure

New or changed (everything else stays):

```
src/content/
  places.ts        coordinates, opening hours, driveways, curb spots
  townLines.ts     keepers, parents, landlord, gossip, excuses, life stories
  sellers.ts       what sellers say
  itemTypes.ts     grows from 10 to 30 types plus the ham
src/rules/
  debt.ts          rent, charges, income while owing, paying off, unplugging
  shops.ts         opening hours, thrift stock, pawn offers
  bike.ts          where the bike is, what is strapped to it
  people.ts        who remembers what, greetings, gossip
  buying.ts        sellers' ads, haggling with them, collecting
  shipping.ts      postal orders, posting, payment, refunds
  phone.ts         what the phone shows, quick replies
  types.ts, game.ts, save.ts, items.ts, haggle.ts, meetups.ts, objective.ts, worth.ts   extended
src/world/
  layout.ts        yard walls stay; adds the street's walls and door rules
  town.ts          builds the town in chunks, syncs shop shelves and driveways
  models/          shops.ts, gasStation.ts, apartment.ts, waterTower.ts, bicycle.ts, items2.ts
  riding.ts        bike movement (pure step)
  folk.ts          keepers, parents, landlord, passers-by
  buyers.ts        routes for two meeting places
src/ui/
  conversation.tsx generic speaker and choices, plus the buyer flow
  phone.tsx        the flip phone
src/computer/apps/jijiji/   Browse, AdPage, Messages, MyAds, PostAd extended; Orders.tsx new
tests/sim/         player.ts (simulated players), balance.test.ts
```

---

### Task 1: Save version 2

**Files:** Modify `src/rules/types.ts`, `src/rules/game.ts`, `src/rules/save.ts`. Test: `tests/rules/save.test.ts`. Fixtures: `tests/fixtures/save-v1-{fresh,booked,waiting,talking}.json`.

**Interfaces — Produces** (state every later task uses; empty at first):

```ts
// GameState: version: 2, plus
owed: Cents
owedSince: number | null            // when the debt began
fridge: { text: string; amount: Cents; at: number }[]
rentsTaken: number                  // Fridays already charged
bike: { x: number; z: number; yaw: number }
thrift: { typeId: string; condition: Condition; price: Cents; sold: boolean }[]
pawned: { typeId: string; at: number }[]
purchases: Purchase[]
orders: Order[]
deeds: Deed[]
// Where gains   { at: 'bike' }
// Listing gains ships: boolean
// Meetup gains  place: 'shed' | 'gas'; comes: boolean; extra: number   (extra waiting minutes)
// Thread gains  trade: { typeId: string; condition: Condition } | null
// BuyerKind gains 'noShow' | 'trader' | 'oversharer'
// Meetup.state gains 'noShow'
interface Purchase { id: string; adKey: string; typeId: string; claims: Condition; condition: Condition; title: string
  seller: string; asking: Cents; lowest: Cents; offer: Cents; patience: number; messages: Message[]; driveway: number
  until: number | null; pending: { at: number; offer: Cents } | null; unread: boolean
  state: 'open' | 'agreed' | 'collected' | 'walked' | 'dead' }
interface Order { id: string; listingId: string; itemId: string; typeId: string; buyer: string; price: Cents; postage: Cents
  lie: number; shipBy: number; payAt: number | null; refundAt: number | null
  state: 'ordered' | 'sent' | 'paid' | 'refunded' | 'cancelled' }
interface Deed { kind: 'sold' | 'lied' | 'missed' | 'listened' | 'refunded'; name: string; typeId: string; at: number }
```

- [ ] **Step 1:** Before changing anything, write the four fixtures by playing the current rules engine to each point with seed 7 and `encode`. Commit them.
- [ ] **Step 2: Write the failing tests**

```ts
it.each(['fresh', 'booked', 'waiting', 'talking'])('upgrades a version 1 save: %s', name => {
  const old = JSON.parse(fixture(name))
  const r = decode(fixture(name)); if (!r.ok) throw new Error(r.reason)
  expect(r.state).toMatchObject({ version: 2, cash: old.cash, now: old.now, owed: 0, owedSince: null })
  expect(r.state.items).toEqual(old.items)
  expect(r.state.meetups.every(m => m.place === 'shed' && m.comes)).toBe(true)
  expect(r.state.rentsTaken).toBe(fridaysBefore(old.now))   // no back rent
  const g = new Game(r.state); g.advance(3 * 1440)
  expect(decode(encode(g.state)).ok).toBe(true)
})
it.each([['now', 10.5], ['nextId', 1.5], ['cash', 10.5], ['owed', -1]])('refuses %s = %d', (k, v) =>
  expect(decode(JSON.stringify({ ...newGame(1), [k]: v })).ok).toBe(false))
it('refuses a curb spot that does not exist, and a meetup without its conversation')
```

- [ ] **Step 3:** Run. Expected: FAIL.
- [ ] **Step 4:** Implement `upgrade(v: unknown): unknown` as a list of steps, one per version, run before the shape check. Whole-number check for every time, count and money field. References (listing → item for open ads, thread → listing, meetup → thread) must exist. This closes the "damaged save can hang the game" item left from Plan 1.
- [ ] **Step 5:** Full suite passes. Commit: `add save version 2 and upgrade old saves`

### Task 2: Rent and debt

**Files:** Create `src/rules/debt.ts`. Modify `game.ts`, `meetups.ts`, `worth.ts`, `content/tuning.ts`, `content/notes.ts`. Test: `tests/rules/debt.test.ts`.

**Interfaces — Produces:**
- `charge(ctx: Ctx, amount: Cents, why: string): void` takes cash first; the rest is added to `owed` and `fridge`
- `takeIn(ctx: Ctx, amount: Cents): void` the only way cash goes up; while owing, half (rounded down) pays the debt, never more than is owed
- `nextRent(s): { at: number; amount: Cents }`, `powerOff(s): boolean`, `canRentApartment(s): boolean`
- Action `{ type: 'payDebt'; amount: Cents }`; events `{ type: 'charged'; amount; owed; why }`, `{ type: 'debtCleared' }`
- `T.RENT_STEP: 2500`, `T.RENT_AT: 1080`, `T.UNPLUG: [1020, 1200]`

- [ ] **Step 1: Write the failing tests**

```ts
it('takes $25 on the first Friday at 6 PM, $50 on the second, once each, asleep or awake')
it('covers what it can and writes the rest on the fridge', () => {
  const s = bare(); s.cash = 1000; toFriday(s)
  expect(s.cash).toBe(0); expect(s.owed).toBe(1500)
  expect(s.fridge.at(-1)).toMatchObject({ amount: 1500 })
})
it('leaves nothing owed when cash is exactly the rent')
it('sends half of all income to the debt until it is gone, and no more', () => {
  const s = bare(); s.cash = 0; s.owed = 1500; takeIn(ctx(s), 10_001)
  expect(s.owed).toBe(0); expect(s.cash).toBe(8501)
})
it('refuses to pay more than you have, and caps a payment at what you owe')
it('unplugs 5 to 8 PM from the day after the debt began until it is cleared', () => {
  // owed since Friday 18:00: Friday 18:30 on, Saturday 16:59 on, 17:00 off, 19:59 off, 20:00 on
})
it('blocks the apartment while anything is owed')
it('counts debt against net worth')
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. `meetups.ts` pays through `takeIn`; a repo-wide test asserts `s.cash +=` and `s.cash -=` appear only in `debt.ts` and the buying helpers in `shops.ts`, `buying.ts` and `shipping.ts`.
- [ ] **Step 4:** Notes. Remove "Forget rent this week". Dad texts Thursday noon ("Rent is tomorrow. It is $25. This is a business relationship.") and after each rent. Four escalating texts while owing. Notes become `{ when(s): boolean; flag: string; from; text }[]`; the once-only and never-in-a-burst tests still pass.
- [ ] **Step 5:** Tests pass. Commit: `add rent and money owed`

### Task 3: Places, opening hours, thrift store, pawn shop

**Files:** Create `src/content/places.ts`, `src/rules/shops.ts`. Modify `items.ts`, `game.ts`, `tuning.ts`. Test: `tests/rules/shops.test.ts`.

**Interfaces — Produces:**
- `PLACES: Record<'shed' | 'gas' | 'thrift' | 'pawn' | 'post' | 'lot' | 'apartment', { x: number; z: number; name: string }>`, `DRIVEWAYS: { x; z; side }[]` (6), `CURBS: { x; z }[]` (the 6 existing spots first, in order, then 4 on main street)
- `isOpen(now: number): boolean` (9:00 AM to 8:00 PM)
- `refreshThrift(ctx)`, actions `{ type: 'buyThrift'; index: number }`, `{ type: 'pawn'; itemId: string }`
- `pawnOffer(s, itemId): Cents | null` (null: he will not take it)
- `carry(ctx, item): Result` puts a new item in pockets or hands; used by every way of getting one

- [ ] **Step 1: Write the failing tests**

```ts
it('stocks 6 different things each morning, at 20 to 80% of true value, in whole dollars')   // 200 seeds
it('has at least one real bargain (under 35%) on most days, and never on all shelves')
it('refuses when closed, sold, too dear, or your hands or pockets are full, changing nothing')
it('remembers what you paid')
it('offers 25 to 45% of true value, the same all day however often you ask')
it('offers a fifth less for each of the same thing pawned in the last 7 days', …)
it('will not take something promised to a buyer, and takes down a live ad when you pawn it')
it('puts one to three curb finds out a day across all 10 spots, with at least one on your own street')
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. The pawn offer comes from a hash of seed, day and item id, not from `rng`, so asking never changes the game. Thrift sizes: at most one bulky thing a day.
- [ ] **Step 4:** Tests pass. Commit: `add thrift store and pawn shop rules`

### Task 4: Twenty more things to flip

**Files:** Modify `src/content/itemTypes.ts`. Create `src/world/models/items2.ts`. Test: `tests/world/models.test.ts`, `tests/content/items.test.ts`.

**Interfaces — Produces:** 30 types plus `ham` (small, value 400, only from traders). `ItemType` gains `found: ('curb' | 'thrift')[]`. Existing 10 are found in both.

- [ ] **Step 1: Write the failing tests**

```ts
it('has 30 kinds of thing plus the ham, with unique names, three blurbs and a flaw each')
it('has at least 3 in each category: furniture, electronics, clothes, toys, tools, sports, kitchen, mystery')
it('keeps curb finds worth $10 to $90 and thrift finds worth $20 to $250')
it('builds a model for every type, under 1,500 triangles, inside the bounds for its size')
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Write the types and models. Jokes about the object or the seller, in the voice of the existing ten. At least 8 types worth over $120, so there is something to grow into.
- [ ] **Step 4:** Photograph all 31 on one contact sheet in Chrome and look at it. Every one must be recognisable without its name.
- [ ] **Step 5:** Tests pass. Commit: `add twenty more things to sell`

### Task 5: Meeting at the gas station, and the bike

**Files:** Create `src/rules/bike.ts`. Modify `haggle.ts`, `meetups.ts`, `items.ts`, `objective.ts`. Test: `tests/rules/bike.test.ts`, `tests/rules/meetups.test.ts`.

**Interfaces — Produces:**
- Actions `{ type: 'strap' }` (hands → bike, medium only, one), `{ type: 'unstrap' }`, `{ type: 'parkBike'; x: number; z: number; yaw: number }`
- `withYou(s, itemId, place: 'shed' | 'gas'): boolean` replaces `itemIsHere`. Shed: anywhere but a curb, or strapped to a bike within 25 m. Gas: hands, pockets, or strapped to a bike within 25 m of `PLACES.gas`
- `placeFor(s, item): 'shed' | 'gas'`: shed for bulky things and for the first sale ever, otherwise gas
- `T.GAS_NOTICE: 180`: the earliest gas station slot is 3 game hours away, one real minute

- [ ] **Step 1: Write the failing tests**

```ts
it('sends the first buyer and anyone buying something bulky to the shed, everyone else to the gas station')
it('never offers a gas station time less than 3 game hours away')
it('says to go and get it when it is at home or on a bike left elsewhere, and they keep waiting')
it('sells straight from hands, pockets or a bike parked beside you')
it('straps one medium thing, refuses small, bulky or a second')
it('brings the bike and what is on it back to the shed every morning')
it('keeps things in your hands and pockets when you pass out in town')
it('names the person, place and time in the objective', () =>
  expect(objective(s)).toBe('Meet Gary at the gas station, 3:30 PM'))
it('never opens with an offer above the asking price')          // $40 on $39.99, left from Plan 1
```

- [ ] **Step 2:** Run. Expected: FAIL. **Step 3:** Implement. The morning return comes with a text from Dad: "I put your bike back. We do not need to talk about where it was."
- [ ] **Step 4:** Tests pass. Commit: `add gas station meetups and bike rules`

### Task 6: Buyer types, and a town that remembers

**Files:** Create `src/rules/people.ts`, `src/content/townLines.ts`. Modify `content/buyers.ts`, `haggle.ts`, `listings.ts`, `meetups.ts`. Test: `tests/rules/people.test.ts`, `tests/rules/haggle.test.ts`.

**Interfaces — Produces:**
- `PEOPLE: { name: string; kind: BuyerKind; look: number }[]` replaces `BUYER_NAMES`: the same 26 names, each with a fixed look and kind (9 ordinary, 6 lowballer, 4 noShow, 3 trader, 4 oversharer)
- `remember(ctx, deed)` keeps the last 30; `greeting(s, name): string | null`; `gossip(s, who: 'thrift' | 'pawn' | 'post' | 'mom' | 'passer'): string | null`
- `answer` choice gains `'listen'`; `T.NO_SHOW: 0.6`, `T.EXCUSE_AFTER: 60`

- [ ] **Step 1: Write the failing tests**

```ts
it('mixes kinds in the shares above, within 3 points over 5,000 buyers')
it('never makes the first buyer anything but ordinary and present')
it('no-show: agrees at once; 60% never come, send an excuse an hour in, free the ad, and cost you no stars')
it('trader: offers a thing worth 20 to 250% of yours; accepting swaps them and always finds room for it')
it('trader: takes cash instead at their maximum if you counter with a price')
it('oversharer: three listens earn five stars, cutting them off earns three, the price is the same')
it('greets you by what you last did to them', …)     // "You're the one who sold me half a treadmill."
it('gossips about something that really happened, or says nothing')
it('a high rating means higher opening offers and fewer last-minute price drops, a low one the reverse; drops stay between 30% and 70%')
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. Copy: 12 excuses, 6 life stories of three beats, 5 gossip lines for each deed kind, 4 greetings for each deed kind. Buyers in old saves keep their saved look and kind.
- [ ] **Step 4:** Tests pass. Commit: `add no-shows, traders, oversharers and gossip`

### Task 7: Buying from other people's ads

**Files:** Create `src/rules/buying.ts`, `src/content/sellers.ts`. Modify `listings.ts` (`marketAds` becomes `sellerAds`), `game.ts`. Test: `tests/rules/buying.test.ts`.

**Interfaces — Produces:**
- `sellerAds(s): { key: string; typeId: string; title: string; price: Cents; claims: Condition; seller: string; driveway: number }[]`: three for every type, the same all day, minus ones already dealt with. Browse shows 12 types a day so it is not a wall of ads; search and the "Other people are asking" line cover all of them
- Actions `{ type: 'askSeller'; key: string; offer: Cents }`, `{ type: 'answerSeller'; purchaseId: string; move: 'raise' | 'agree' | 'drop'; offer?: Cents }`, `{ type: 'collect'; purchaseId: string }`, `{ type: 'walkAway'; purchaseId: string }`
- Event `{ type: 'sellerAnswered'; purchaseId: string }`

- [ ] **Step 1: Write the failing tests**

```ts
it('agrees at once to the asking price, and answers an offer within 10 to 30 game minutes')
it('comes down to a hidden lowest of 70 to 95% of asking, then loses patience')
it('gives you until the same time tomorrow to collect, then sells it to someone else')
it('lies about condition in about a quarter of ads, by one step or two')
it('shows the real condition at the driveway, before you pay')
it('takes the money and hands it over; refuses if you are short or your hands are full')
it('lets you walk away for free')
it('allows 3 agreed collections at once, each on its own driveway')
it('still shows the same price range as before, so ads remain the way to learn what things are worth')
```

- [ ] **Step 2:** Run. Expected: FAIL. **Step 3:** Implement. Asking prices keep today's spread, 70 to 140% of value for the condition claimed. The bargains are the cheap third, haggled down and honestly described.
- [ ] **Step 4:** Tests pass. Commit: `add buying from sellers`

### Task 8: Posting parcels

**Files:** Create `src/rules/shipping.ts`. Modify `listings.ts`, `adStatus.ts`, `game.ts`. Test: `tests/rules/shipping.test.ts`.

**Interfaces — Produces:**
- `postListing` takes `ships: boolean`; bulky things cannot
- Action `{ type: 'ship'; orderId: string }`; events `orderPlaced`, `orderPaid`, `orderRefunded`, `orderCancelled`, each with `orderId`
- `orderStatus(s, order): string`, for example "Posted. Your money arrives Friday at 2:30 PM."
- `T.POSTAGE: { small: 600, medium: 1400 }`, `T.SHIP_WITHIN: 2880`, `T.PAY_AFTER: 2880`, `T.SHIP_RATE: 0.12`

- [ ] **Step 1: Write the failing tests**

```ts
it('orders at the asking price with no haggling, and only when it is no more than the thing seems worth')
it('closes the ad to local buyers when an order comes, and refuses an order once promised locally')
it('needs the thing with you, an open post office, and postage in cash')
it('pays two days after posting, awake or asleep, exactly once')
it('cancels with two stars if you do not post it within two days, and the ad goes back up')
it('refunds a caught lie a day after paying, through charge(), so it can become debt')   // same odds as face to face
it('refuses to pawn, trade or walk off with something already ordered')
it('always says what an order is waiting for')
```

- [ ] **Step 2:** Run. Expected: FAIL. **Step 3:** Implement. **Step 4:** Tests pass. Commit: `add postal orders`

### Task 9: The street

**Files:** Create `src/world/town.ts`, `src/world/models/{shops,gasStation,apartment,waterTower}.ts`. Modify `layout.ts`, `yard.ts`, `yardBits.ts`, `daylight.ts`. Test: `tests/world/layout.test.ts`. Script: `scripts/measure-town.mjs`.

**Interfaces — Produces:**
- `createTown(scene, game, uses): { targets(): Target[]; walls(at: { x; z }): Box2[]; update(eye) }`, same shape as the yard
- `doorsShut(now: number, at: { x: number; z: number }): Box2[]`: a closed shop's door is solid from outside only
- `placeAt(x: number, z: number): string | null` for the place label on screen

- [ ] **Step 1: Write the failing tests**

```ts
it('lets you walk from the bed to every shop counter, curb, driveway, the gas station and the landlord')
it('cannot be left')                                     // flood fill, 25 cm grid, over the whole map
it('has nowhere you can walk into but not out of')
it('takes 38 to 42 seconds to walk to the gas station and 72 to 78 to the apartments')
it('keeps you out of a closed shop but lets you out if it closes around you')
it('has room for the bike everywhere on the street')
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Build it: 9 houses, main street with false fronts and hand-painted signs, three interiors with a counter and shelves, forecourt with two pumps, fenced car lot, apartment building, water tower. Geometry merged into chunks 40 m long so off-screen ones are skipped. Street lamps and lit windows after 7 PM. Shelf goods and driveway goods are real item models with price tags.
- [ ] **Step 4:** Walk the route in Chrome with a script and look at pictures from the yard gate, each shop outside and in, the forecourt and the far end, at noon and at 9 PM. Fix what looks wrong.
- [ ] **Step 5:** Run `measure-town.mjs` (30 seconds, 1080p, all shops and 14 people in view from the busiest corner). Measure with the frame rate uncapped, as the yard was (0.53 ms average). Expected: average under 2 ms, worst 1% under 4 ms. This computer has a fast graphics card, so report it as this computer's result only; built-in graphics still need a real laptop.
- [ ] **Step 6:** Tests pass. Commit: `build main street`

### Task 10: Riding the bike

**Files:** Create `src/world/riding.ts`, `src/world/models/bicycle.ts`. Modify `play.tsx`, `yardBits.ts` (the painted-on bike becomes this one), `input.ts`. Test: `tests/world/riding.test.ts`.

**Interfaces — Produces:** `stepBike(b: { x; z; yaw; speed: number }, i: MoveInput, dt: number, walls: Box2[]): typeof b`. Top speed 6.4 m/s, 1.2 s to reach it, slides along walls, turns with A and D and slowly towards where you look.

- [ ] **Step 1: Write the failing tests**

```ts
it('reaches the apartments in 33 to 37 seconds')
it('gives the same path at 30 and 144 frames a second, within 0.3 m')
it('stops at walls and never ends inside one')
it('will not go into the shed or a shop')
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. E beside it: get on, or strap on the medium thing you are holding. E while riding: get off, beside it, never in a wall. Full hands: "Your hands are full. Strap it on or put it down." A bell on F. Passers-by hop aside.
- [ ] **Step 4:** Ride the whole street in Chrome with keys only. Commit: `add the bike`

### Task 11: People in town

**Files:** Create `src/world/folk.ts`. Modify `buyers.ts`, `ui/conversation.tsx`, `play.tsx`. Test: `tests/world/buyers.test.ts`, `tests/ui/conversation.test.tsx`.

**Interfaces — Produces:**
- `conversation.say(name: string, line: string, options: [label: string, act: () => void][]): void`, used by everyone who is not a buyer
- Folk: thrift, pawn and post keepers behind counters, Mom or Dad at the house door, the landlord, 8 passers-by. Every one can be talked to

- [ ] **Step 1: Write the failing tests**

```ts
it('walks gas station buyers in from the street and shed buyers in through the gate')
it('fits four waiting buyers at the gas station without overlapping')
it('puts everyone in the right place after loading, at both places')
it('never shows a choice you cannot take: no "Pay $20" with $5')
it('ignores number keys held with Ctrl, Alt or Cmd')          // left from Plan 1
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Wire each person:
  - **Pawn:** hold something and talk: "I can do $14." Take it, or Keep it.
  - **Post office:** lists orders you have with you, with the postage and when the money comes.
  - **Mom or Dad:** what you owe and the fridge list, with Pay all, Pay half, or just talk. From 5 to 8 PM while owing: "Dinner. The outlet is busy."
  - **Thrift keeper, passers-by:** gossip, or a joke when there is none.
  - **Landlord:** what you still need. With $3,000 and no debt: "The paint is drying. Come back next update."
- [ ] **Step 4:** Talk to every one of them in Chrome; read each conversation as a player would. Commit: `add townspeople`

### Task 12: The flip phone

**Files:** Create `src/rules/phone.ts`, `src/ui/phone.tsx`. Modify `input.ts` (mode `phone`), `hud.tsx`, `buyerNews.ts`, `play.tsx`. Test: `tests/rules/phone.test.ts`, `tests/ui/phone.test.tsx`.

**Interfaces — Produces:**
- `phoneScreen(s): { today: { who; place; at; canReply: boolean }[]; waitingOn: string[]; texts: { from; text; at }[]; rent: string }`
- Action `{ type: 'text'; meetupId: string; move: 'onMyWay' | 'late' | 'cancel' }`

- [ ] **Step 1: Write the failing tests**

```ts
it('lists today\'s meetups by time, with the place')
it('lists everything you are waiting for: sellers, collections, parcels, money')
it('late: they wait one more game hour, once')
it('cancel: frees the ad and costs two stars')
it('keeps texts from home, newest first, up to 20')
it('opens and closes with Tab, does not move you while open, and leaves the clock running')
it('says so when there is nothing on it', …)                 // "No messages. Freedom, or failure."
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement: a chunky grey flip phone at the lower right, arrow keys or mouse, big enough to read at 1280×720. Alerts away from the computer say "[Tab] Phone".
- [ ] **Step 4:** Look at it in Chrome. Commit: `add the flip phone`

### Task 13: jijiji, Net Worth and the power cord

**Files:** Modify `src/computer/apps/jijiji/*`, `apps/networth/index.tsx`, `play.tsx`. Create `apps/jijiji/Orders.tsx`. Test: `tests/computer/jijiji.test.tsx`, `tests/computer/smallApps.test.tsx`.

- [ ] **Step 1: Write the failing tests**

```ts
it('makes an offer from an ad page, shows the seller typing, then the answer')
it('says where and by when to collect once agreed')
it('offers "Also ship it" with the postage when posting, and not for bulky things')
it('shows each order with orderStatus()')
it('shows a trade as a picture and a name in Messages, with no price')
it('shows where each buyer wants to meet beside the times')
it('Net Worth shows what you owe, the fridge list, the next rent and money on its way')
it('keeps the draft and windows of one game out of another after importing')    // left from Plan 1
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. "Pickup coming soon" becomes a price box and "Make an offer".
- [ ] **Step 4:** Power: while `powerOff(s)`, the monitor is dark and says "[E] It is unplugged. Dinner is until 8." If it happens while you are sitting there, the screen snaps off, you stand up, windows and half-written ads are kept, and a text from Dad explains it.
- [ ] **Step 5:** Tests pass; look at each changed screen in Chrome. Commit: `add buying, orders and debt to the computer`

### Task 14: Joining it up

**Files:** Modify `objective.ts`, `play.tsx`, `hud.tsx`, `content/notes.ts`. Test: `tests/rules/objective.test.ts`.

- [ ] **Step 1: Write the failing test** for the objectives after the first sale, in priority order: a buyer waiting now; a booked meetup within 3 game hours; a parcel due today; a collection due today; "See what the thrift store has" until the first visit; "Pay your parents $15" while owing; "Save $3,000 for an apartment".
- [ ] **Step 2:** Run, implement, run. Expected: PASS.
- [ ] **Step 3:** A small arrow and distance at the top of the screen towards the objective's place, on the street only. The place's name shows when you arrive.
- [ ] **Step 4:** Saving: on every purchase, parcel and debt payment as well as the existing moments. Loading puts you beside anyone you were talking to, otherwise in the shed.
- [ ] **Step 5:** Commit: `guide the player into town`

### Task 15: Simulated players

**Files:** Create `tests/sim/player.ts`, `tests/sim/balance.test.ts`.

**Interfaces — Produces:** `simulate(strategy: Strategy, seed: number, days: number): { day3000: number | null; realMinutes: number; cash: number; owed: number; stuck: boolean }`. Players spend travel time from the map (walk 3 m/s, bike 6.4 m/s, bulky 1.5 m/s) and 10 real seconds a conversation, and can only be in one place at a time.

- [ ] **Step 1: Write the tests**, 40 seeds each:

```ts
it('careful flipper: median 10 to 14 days to $3,000 with no debt')     // the spec's "slower" path, before AliExcess
it('nobody gets there in under 40 real minutes')
it('liar: earns less than the careful flipper')
it('curb only: slower, never stuck, clears debt')
it('does almost nothing: owes money, still has something to sell every day')
it('earns more in days 7 to 9 than in days 1 to 3, by at least double')
```

- [ ] **Step 2:** Run. Tune only values in `tuning.ts` and item values until all pass, recording each change and why in `docs/balance.md`. Do not touch `REPLY_RATE`, the length of a day or haggling numbers: the user said those feel right.
- [ ] **Step 3:** The whole suite still finishes in under 20 seconds. Commit: `check the balance with simulated players`

### Task 16: The whole thing, end to end

**Files:** Create `tests/e2e/town.spec.ts`, `docs/playtest-2.md`. Modify `scripts/robot-player.mjs`.

- [ ] **Step 1:** Browser test in Chrome and Edge, kept under 30 seconds: load the Plan 1 `booked` fixture; buy at the thrift store; strap it on the bike; ride to the gas station; sell it; agree a price with a seller and collect; post a parcel; pawn something; get charged rent short of cash; find the computer unplugged; pay Dad; reload at three of those points with nothing lost or doubled.
- [ ] **Step 2:** Check in Chrome: a shop closing around you, passing out at the far end of town with full hands and a loaded bike, and full browser storage.
- [ ] **Step 3:** Download still under 40 MB and in the shed within 10 seconds at 20 Mbps with the processor slowed four times.
- [ ] **Step 4:** Build `the-shed-playtest-2.zip`. `docs/playtest-2.md` covers the new keys and asks: Did you know where to go? Was getting to town fun or a chore? Did you use the bike? Which buyer was funniest? Did rent feel fair? Did money come too fast or too slowly? What confused you?
- [ ] **Step 5:** Commit: `finish the town`
