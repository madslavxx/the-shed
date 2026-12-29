# The Shed, Plan 3: AliExcess and Shoplift-ify

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** You can order boxes of junk from AliExcess, open them at the shed and sell them around town, then open a Shoplift-ify store that sells the same junk to strangers without you ever touching it.

**Architecture:** Same split as before: the seeded rules engine owns all state, and the world and computer send it actions. Each AliExcess product is an ordinary item type plus supplier data, so photos, ads, haggling and postage work on it unchanged. Boxes hold real, separate items. Each new app is one folder and one line in `createApps`.

**Tech Stack:** Unchanged: TypeScript 7, Vite 8, Three.js 0.188, Preact 11, Vitest 5 with happy-dom, Playwright 1.66. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-29-the-shed-design.md`, section 7, with sections 5 (debt), 6 (sizes, prices) and 11 (apps).

**Where this stops:** milestone 4 of the spec's section 14. AliExcess is finished and playable after Task 7, before the store is started. It ends with the user playing it.

| Later plan | Covers |
|---|---|
| 4 | Cars, watches (with AliExcess's fake one), shed upgrades (with AliExcess's), Clout, the ending |
| 5 | Balance across the whole game, music, polish, Game Jolt release, Windows download |

## Decisions the spec leaves open

- **AliExcess appears after your first sale**, like buying from other people's ads. The first ten minutes stay as they are.
- **Four boxes is a limit on ordering**, counting boxes on their way. A fifth is refused at checkout, so nothing is ever lost or turned away at the door.
- **Opening a box** needs shed room for everything in it. It becomes an open carton on the shed floor, and you take things out one at a time. Only the last one out removes the carton.
- **One photo does for every identical thing.** An ad can say "Keep selling these": when one sells, the same ad goes up for the next. Twenty-five fans must not mean twenty-five forms.
- **Any identical one will do.** If you promised one fan and brought its twin, the buyer cannot tell.
- **Other people in Middling also advertise AliExcess goods.** They show up when you search or pick a category, not on the front page. That is how you learn what they go for.
- **A store can be closed.** Otherwise $29 a week could never be escaped.
- **Quality and trends differ in every new game**, so a guide written by one player cannot spoil them.

## The numbers, tried first

A throwaway model (2,000 games each, nine days of owning the store, cash limited to what local selling brings in) gave the starting values in Task 8:

| Player | Middle result | Bad luck (1 in 10) | Lost money |
|---|---|---|---|
| Sensible: tests samples, follows trends, two claims, fair price | $1,165 | $640 | 0% |
| Honest: the same with no claims | $919 | $445 | 0% |
| No sample | $952 | $423 | 1% |
| Greedy: 40% over the going rate | $677 | $251 | 2% |
| Never changes product | $138 | -$262 | 35% |
| Random product, refunds everyone | -$96 | -$546 | 58% |
| Every claim, high price, ignores complaints | -$556 | -$936 | 86% |

$1,165 is 39% of $3,000, against the spec's 40%. The model leaves out time and the rest of the game. Task 12 checks it with full simulated players, whose results win.

The user has not yet said whether $3,000 takes too long or prices feel too high. If they do, the change belongs in Task 12.

## Global Constraints

- `src/rules/` and `src/content/` import nothing from `three`, `preact`, the DOM, `src/world/` or `src/computer/`. No `Math.random()` or `Date` there.
- "The world and the computer never change game state directly."
- "The desktop has no knowledge of specific apps. Adding a new app must not require editing the desktop or the other apps."
- Money is integer cents. "Cash cannot go below zero. Anything you cannot cover becomes money owed." Every cash change goes through `debt.ts`.
- "Stock, ads, cars and everything else are bought with cash in hand only."
- "The game never displays an item's true value." The same goes for a product's hidden quality.
- "Pending store money counts only when paid."
- "Store reviews are separate from your jijiji rating."
- "Names and logos are original parodies. No real logos, or close copies of them."
- Jokes target gurus, junk products, scams and marketplace behaviour, never poor people.
- Every wait says what is happening and when it ends (first playtest).
- Do not touch `REPLY_RATE`, the length of a day or haggling numbers.
- A version 1 or 2 save must load and keep everything in it.

## Review Focus

1. **A town save loaded into this version**, with a parcel in the post, a debt, and a buyer waiting. It carries on. (Task 1)
2. **Several identical things promised to different people.** Any one will do, none is sold twice, and "Keep selling these" stops when they run out. (Task 5)
3. **A full shed with boxes piling up**, or days slept through with boxes outside. Opening is refused with a reason; boxes wait for ever. (Task 4)
4. **Store money when broke:** a refund with no cash, a weekly fee while owing, a price below cost, closing with orders pending. It becomes debt once, never negative cash, never paid twice. (Tasks 8 and 9)
5. **The clock:** ordering at 1 AM, ads bought just before bed, the power going off in the middle of a form. Next day means after you next wake, ads keep running, and what you typed is kept. (Tasks 3, 8 and 10)

## File Structure

```
src/content/
  products.ts      20 products: what the site calls them, quality range, reviews
  aliLines.ts      banners, tracking updates, countdowns
  storeLines.ts    themes, claims, customers, complaints, apologies, reviews
  itemTypes.ts     gains the 20 things that really arrive
  places.ts        gains DOORSTEP, four box spots
src/rules/
  supplier.ts      prices, hidden quality, popularity, cart, deliveries
  crates.ts        opening boxes, taking things out
  market.ts        too many of the same, stand-ins, repeating ads
  store.ts         the store page, fee, ads, visitors, sales, payouts
  complaints.ts    refund requests, answers, store reviews
  types.ts, game.ts, save.ts, clock.ts, items.ts, listings.ts, buying.ts,
  meetups.ts, shipping.ts, shops.ts, bike.ts, worth.ts, phone.ts, objective.ts   extended
src/world/
  models/bulk.ts   20 product models, sealed box, open carton
  yard.ts, layout.ts   boxes at the door, cartons on the floor
src/computer/apps/
  aliexcess/       index, Shop, Product, Cart, Orders, css
  shopliftify/     index, Home, PickProduct, StorePage, Ads, Orders, Preview, css
  jijiji/          PostAd and MyAds extended
```

---

### Task 1: Save version 3

**Files:** Modify `src/rules/types.ts`, `game.ts`, `save.ts`. Test: `tests/rules/save.test.ts`. Fixtures: `tests/fixtures/save-v2-{parcel,owing,waiting}.json`.

**Interfaces — Produces** (state every later task uses; empty at first):

```ts
// GameState: version: 3, plus
deliveries: Delivery[]
crates: Crate[]
soldLately: { typeId: string; at: number }[]     // local sales, for prices that fall
store: Store | null                              // null until first opened
sales: Sale[]
// Where gains    { at: 'crate'; crateId: string }
// Listing gains  again: boolean                 // "Keep selling these"
interface Delivery { id: string; productId: string; count: number; paid: Cents
  orderedAt: number; arrivesAt: number; state: 'coming' | 'outside' }     // removed once opened
interface Crate { id: string; productId: string; x: number; z: number; yaw: number }
interface Store { open: boolean; paidUntil: number; name: string; theme: string; headline: string
  claims: string[]; productId: string | null; price: Cents
  ads: { at: number; spent: Cents }[]            // only those still running or bought today
  made: Cents                                    // since first opening, after ads, fees and refunds
  days: { day: number; visitors: number; orders: number; ads: Cents; made: Cents }[]   // last 14
  reviews: Review[] }                            // last 20
interface Sale { id: string; productId: string; customer: string; price: Cents; cost: Cents; at: number
  state: 'pending' | 'paid'; trouble: Trouble | null }
interface Trouble { at: number; mood: 'mild' | 'angry'; text: string; until: number
  state: 'coming' | 'open' | 'refunded' | 'discounted' | 'soothed' | 'ignored' }
```

- [ ] **Step 1:** Before changing anything, play the current engine with seed 7 to each point (a parcel sent and unpaid; owing with the bike in town; a buyer waiting at the gas station) and save the three fixtures with `encode`. Commit them.
- [ ] **Step 2: Write the failing tests**

```ts
it.each(['parcel', 'owing', 'waiting'])('upgrades a version 2 save: %s', name => {
  const old = JSON.parse(fixture(`save-v2-${name}`))
  const r = decode(fixture(`save-v2-${name}`)); if (!r.ok) throw new Error(r.reason)
  expect(r.state).toMatchObject({ version: 3, cash: old.cash, owed: old.owed, now: old.now, deliveries: [], crates: [], store: null, sales: [] })
  expect(r.state.items).toEqual(old.items)
  expect(r.state.orders).toEqual(old.orders)
  expect(r.state.listings.every(l => l.again === false)).toBe(true)
  const g = new Game(r.state); g.advance(3 * 1440)
  expect(decode(encode(g.state)).ok).toBe(true)
})
it('still upgrades every version 1 fixture')
it('refuses an item in a carton that does not exist, an unknown product, and a sale price of 10.5')
```

- [ ] **Step 3:** Run `npx vitest run tests/rules/save.test.ts`. Expected: FAIL on version.
- [ ] **Step 4:** Implement one more `UPGRADES` step, the shape checks, and the crate cross-check in `joinsUp`.
- [ ] **Step 5:** Full suite passes. Commit: `add save version 3 and upgrade town saves`

### Task 2: The catalogue

**Files:** Create `src/content/products.ts`, `src/rules/supplier.ts`. Modify `src/content/itemTypes.ts`, `src/content/tuning.ts`, `src/rules/buying.ts`, `src/rules/listings.ts`. Test: `tests/rules/supplier.test.ts`, `tests/content/products.test.ts`.

**Interfaces — Produces:**
- `ItemType.found` may contain `'bulk'`
- `interface Product { id: string; listedAs: string; quality: [low: number, high: number]; reviews: { good: string[]; bad: string[] } }`, where `id` is also the item type's id; `PRODUCTS: Product[]`, `product(id: string): Product`
- `type PackSize = 1 | 5 | 10 | 25`, `packsFor(productId): PackSize[]`, `packPrice(productId, count: PackSize): Cents` (total), `unitCost(productId): Cents` (what the store pays for one)
- `qualityOf(s, productId): number` 0 to 1, for the rules only
- `popularity(s, productId, now): number` 0.12 to 1; `buzz(s, productId): 'quiet' | 'rising' | 'everywhere' | 'fading'`
- `reviewsFor(s, productId): { stars: number; text: string; name: string }[]`, six of them
- `T.PACK_SHARE: { 1: .8, 5: .5, 10: .42, 25: .35 }`, `T.DROP_COST: .42`, both shares of the item's value

The 20. Value in good condition; medium things are marked M, the rest are small:

| id | The site says | What it is | $ |
|---|---|---|---|
| fan | Personal Wind, Loud | Pocket fan | 12 |
| phoneCase | Protect Shell For Phone 19 Ultra Mini | Case for a phone that does not exist | 8 |
| stickerWatch | Smart Watch Health Boss | Smart watch, screen is a sticker | 35 |
| earbuds | Ear Bean Music Rain | Wireless earbuds, both left | 30 |
| postureStrap | Stand Straight Strap Of Confidence | Posture strap | 22 |
| sunsetLamp | Sunset Without Outside | Sunset lamp | 26 |
| ledStrip | Gamer Light Worm 5 Metre | LED strip, 50 centimetres | 16 |
| massager M | Neck Cow Relax Machine | Neck massager, angry | 45 |
| bottleBlender | Juice Violence Bottle | Portable blender | 32 |
| catBed M | Cat Donut (No Cat) | Cat bed, shaped like a shark | 24 |
| timeBottle | Motivation Water Time Boss | Bottle that is disappointed in you | 18 |
| projector M | Home Cinema 8000K Maybe | Projector, very dim | 60 |
| faceRoller | Ice Rock For Face Money | Face roller | 14 |
| frog M | Emotional Support Frog Big | Plush frog, heavy | 20 |
| drone | Sky Camera No Return | Drone, goes up | 58 |
| chopper | Vegetable Fear Machine | Vegetable chopper | 19 |
| orangeGlasses | Blue Light Rich Man Glasses | Glasses, everything is orange | 15 |
| deskVacuum | Ladybird Eat Dust Of Office | Desk vacuum, blows | 17 |
| metalWallet | Invisible Wallet For Strong Men | Metal wallet, holds one card | 25 |
| ringLight M | Influencer Circle Of Sun | Ring light, oval | 38 |

- [ ] **Step 1: Write the failing tests**

```ts
it('has 20 products worth $5 to $60, each with an item type, three descriptions and a flaw')
it('sells medium things singly or in fives only', () => { expect(packsFor('frog')).toEqual([1, 5]); expect(packsFor('fan')).toEqual([1, 5, 10, 25]) })
it('costs less each in a bigger pack, for every product')
it('keeps quality inside the product\'s range, the same all game, and different in another game')
it('gives bad reviews to bad things: over 200 seeds, the worst quarter averages at least one more bad review of the six than the best quarter')
it('gives nearly every review five stars, whatever it says')             // at least 5 of 6
it('rises, peaks and fades within 5 to 7 days, then stays quiet at least 5')
it('calls it quiet under 0.3, everywhere from 0.8, and rising or fading in between')
it('always has at least three products rising or everywhere, on every day of 40 games')
it('leaves the front page of jijiji, curbs, thrift shelves and traders as they were for seeds 1 to 20')   // against tests/fixtures/stock-before.json, written in Step 1 before any change
it('shows other people\'s ads for a fan when you search, not on the front page')
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. Add the new types to the end of `ITEM_TYPES` so today's ads for old types do not change; `typesToday` and `tradeFor` skip `'bulk'`. Quality is the range's low end plus a share picked from `seed` and the product's place in the list. Popularity runs on a 13-day cycle: a wave of 5 to 7 days, then quiet at 0.12. On day `x` of the wave it is `0.12 + 0.88 * sin(π * (x + 0.5) / length)`. Shuffle the products by seed and start the nth one on day `floor(n * 13 / 20)`, so there is always something to sell.
- [ ] **Step 4:** Write four good and four bad reviews per product. All must be funny on their own and the bad ones must be cheerful ("Arrived. Fire was small. Five stars.").
- [ ] **Step 5:** Tests pass. Commit: `add the AliExcess catalogue`

### Task 3: Ordering and delivery

**Files:** Create `src/content/aliLines.ts`. Modify `src/rules/supplier.ts`, `clock.ts`, `game.ts`, `types.ts`, `worth.ts`. Test: `tests/rules/supplier.test.ts`.

**Interfaces — Produces:**
- Action `{ type: 'orderGoods'; lines: { productId: string; count: PackSize }[] }`; event `{ type: 'boxArrived'; deliveryId: string }`
- `waking(now): number` in `clock.ts`: the number of the waking day, which turns over at 6 AM instead of midnight
- `boxRoom(s): number` boxes you can still order; `T.DOORSTEP_BOXES: 4`
- `tracking(s, d: Delivery): { at: number; text: string }[]`, oldest first, only up to now
- `deliveriesMinute(ctx)`

- [ ] **Step 1: Write the failing tests**

```ts
it('takes the exact total in cash, one box for each line, and refuses the whole cart if you are a cent short')
it('delivers the first order the next day at 9 AM, whatever is in it')
it('then takes 2 or 3 days, but single samples always come the next day')
it('means the day you wake up to when you order at 1 AM', () => {
  const s = bare(); s.now = 2 * DAY + 60                 // 1 AM
  const g = new Game(s); g.dispatch({ type: 'orderGoods', lines: [{ productId: 'fan', count: 1 }] })
  expect(s.deliveries[0]!.arrivesAt).toBe(2 * DAY + 540)  // 9 AM the same morning, not 32 hours later
})
it('refuses a fifth box, counting ones on the way and ones outside, and says why')
it('refuses an empty cart, an unknown product, a count of 7, and ten frogs')
it('delivers while you sleep')
it('counts a paid box as stock in net worth, so ordering does not look like losing money')
it('has a new tracking update at least every 12 hours until it arrives')
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement with `spend`. Later deliveries arrive at a whole hour between 9 AM and 5 PM. Refusal for a full doorstep: "The driver only leaves four. He has a system."
- [ ] **Step 4:** Write 20 tracking updates, in stages: leaving, travelling, near. "Your parcel has seen the sea." "Your parcel is in Middling. So is the driver. They have not met."
- [ ] **Step 5:** Tests pass. Commit: `order from AliExcess and wait for it`

### Task 4: Boxes and cartons

**Files:** Create `src/rules/crates.ts`. Modify `items.ts`, `bike.ts`, `game.ts`, `types.ts`, `src/content/places.ts`. Test: `tests/rules/crates.test.ts`.

**Interfaces — Produces:**
- Actions `{ type: 'openBox'; deliveryId: string; x: number; z: number; yaw: number }`, `{ type: 'takeOut'; crateId: string }`; event `{ type: 'boxOpened'; crateId: string }`
- `inCrate(s, crateId): Item[]`, `nextOut(s, crateId): Item | null` which one you would take
- `DOORSTEP: { x: number; y: number; z: number }[]`: two stacks of two to the right of the door
- `s.flags.openedBox` once you have opened one

- [ ] **Step 1: Write the failing tests**

```ts
it('needs room for everything inside', () => {            // 25 small = 6.25 spaces, 5 medium = 5
  // with 2 spaces used, 25 fans do not fit and the box stays outside; with 1.75 used they do
})
it('makes one item for each thing, and what you paid adds up to the cent')            // $41.99 over 10
it('gives mostly good or like new from a good product and mostly junk or worn from a bad one')
it('is still outside, unopened, ten days later')
it('takes one out into pockets, or hands if medium, and says so when they are full')
it('takes out the one a buyer is coming for first, soonest meetup first, then one to post, then the best')
it('counts what is left in the carton as shed space')
it('removes the carton with the last thing in it')
it('counts things in a carton as with you at the shed and not at the gas station')
it('opens while a buyer is waiting, and what you take out can be handed to them')
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. Each order rolls its quality within 0.1 of `qualityOf`. A thing is like new, good, worn or junk by comparing `quality + rng.range(-0.25, 0.25)` with 0.75, 0.5 and 0.25. Left-over cents go on the first items.
- [ ] **Step 4:** Tests pass. Commit: `open boxes and take things out of them`

### Task 5: Selling many of the same thing

**Files:** Create `src/rules/market.ts`. Modify `listings.ts`, `meetups.ts`, `shipping.ts`, `shops.ts`, `adStatus.ts`, `src/content/townLines.ts`, `src/computer/apps/jijiji/PostAd.tsx`, `MyAds.tsx`, `src/world/photo.ts`. Test: `tests/rules/market.test.ts`, `tests/computer/jijiji.test.tsx`.

**Interfaces — Produces:**
- `localDemand(s, typeId): number`: `0.93` to the power of how many sold locally in the last 4 days, never below `0.5`
- `localValue(s, item, tone): Cents` is `perceivedValue(item, tone)` times that. Buyers in town, mocking and ad advice use it. `perceivedValue` keeps its signature and stays in use for the post
- `alike(a: Item, b: Item): boolean` same type and condition; `standIn(s, itemId, place): string | null`
- `postListing` accepts `again?: boolean`
- `lastPhoto(itemId)` falls back to the newest photo of something `alike`

- [ ] **Step 1: Write the failing tests**

```ts
it('makes each one sold locally lower what the next buyer will pay, down to half')
it('recovers after four days, and other things are not affected')
it('does not count things sent by post, or lower what people out of town pay')
it('takes an identical one at the meetup when the promised one is at home')
it('will not use one that is promised to somebody else, or one in worse condition')
it('puts the same ad up for the next one when one sells', () => {
  // 3 fans, one ad with again: after a sale there is one live ad, same title, price and photo, for another fan
})
it('stops when none are left, when the ad is taken down, and skips any that already have an ad')
it('gives two buyers for two fans one each, whichever order they come in')
it('is refused by the pawn shop, with a different line each time, up to four')
it('groups identical things in the ad form: "Pocket fan, good (8)"')
it('uses the photo of one for its twin')
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. A stand-in swaps the two items' ids wherever a listing or a postal order names them, so every existing check still works on ids. My Ads says why replies are slow when `localDemand` is under 0.8: "Everyone in Middling who wanted one has one. Give it a few days, or post it to somewhere that has not heard."
- [ ] **Step 4:** The version 2 and simulated-player tests still pass; the careful player's row in `docs/balance.md` may move by at most a day.
- [ ] **Step 5:** Commit: `sell many of the same thing`

### Task 6: What it all looks like

**Files:** Create `src/world/models/bulk.ts`. Modify `models/items.ts`, `yard.ts`, `layout.ts`, `play.tsx`. Test: `tests/world/models.test.ts`, `tests/world/overlaps.test.ts`, `tests/world/layout.test.ts`, `tests/world/yard.test.ts` (new).

**Interfaces — Produces:** `cartonSpot(others: Placed[]): { x: number; z: number } | null` in `layout.ts`; targets with ids `box:<deliveryId>` and `crate:<crateId>`.

- [ ] **Step 1: Write the failing tests**

```ts
it('has a model for every product, under 2,500 triangles')              // the existing test, over the longer list
it('finds floor for a carton away from the bed, desk, shelf, doorway and things on the floor, or says there is none')
it('stacks four boxes by the door without touching each other, the door, the window or the bike')
it('shows a box when it arrives and a carton when it is opened, and clears both when another game is loaded')
it('fills the open carton with up to six of the thing, fewer as it empties')
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Build the models. Prompts: "[E] Open the box (10 × Pocket fan?)" and "[E] Take one out (9 left)". The box carries a crooked smile that is not any real company's. If the shed has space but no clear floor: "There is no floor left. Move something."
- [ ] **Step 4:** Opening plays a half-second pop, a "FRESH JUNK!" burst and a sound. If the average condition is worn or below, the burst says "OH NO!".
- [ ] **Step 5:** Run `scripts/check-items.mjs` and `scripts/check-flicker.mjs`; look at every product, four boxes and three cartons in Chrome. A frame with a full shed stays under 4 ms at 1080p on this computer.
- [ ] **Step 6:** Commit: `add boxes, cartons and twenty kinds of junk`

### Task 7: The AliExcess app

**Files:** Create `src/computer/apps/aliexcess/{index,Shop,Product,Cart,Orders}.tsx`, `aliexcess.css`. Modify `apps/index.ts`, `rules/phone.ts`, `rules/objective.ts`, `ui/buyerNews.ts`. Test: `tests/computer/aliexcess.test.tsx`.

**Interfaces — Produces:** `aliExcessApp(deps: { pictureOf(typeId: string): string }): AppDefinition`, id `aliexcess`, unlocked once `flags.firstSale`; badge counts boxes outside.

Layout to stay true to: "Dense product grid, deal banners, product page with reviews, cart, order tracking."

- [ ] **Step 1: Write the failing tests**

```ts
it('is not on the desktop before the first sale, and is after it')
it('shows all 20 with a countdown, "91% off" and a crossed-out price')
it('starts the countdown again when it reaches zero')
it('shows pack sizes with the price each, and no 10 or 25 for medium things')
it('shows six reviews and never the condition, value or quality')
it('adds to the cart, changes the pack, removes, and shows the total and "You have $43.17"')
it('says in the cart when each line arrives and how much shed space it needs')
it('keeps the cart when the order is refused, and shows the reason')
it('tracks each order, newest update first, and says when it is outside')
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. Use the frontend-design skill for the look: loud, crowded and cheap, in its own colours and with its own logo, not a copy of the real site. The cart is kept in the window, not in the save. Sold counts ("4,012 sold today") follow `popularity`, so a careful reader can spot a trend.
- [ ] **Step 4:** Arrival news: "Something has been left at the shed" with what it is. The phone's list of things you are waiting for gains boxes. New objective after the first box arrives: "Open the box outside the shed".
- [ ] **Step 5:** Look at every page in Chrome at 1280×720 and 1920×1080. Commit: `add the AliExcess app`

**AliExcess is finished here.** Play from a new game to selling five of something before going on, and fix what gets in the way.

### Task 8: The store

**Files:** Create `src/rules/store.ts`, `src/content/storeLines.ts`. Modify `game.ts`, `types.ts`, `tuning.ts`. Test: `tests/rules/store.test.ts`.

**Interfaces — Produces:**
- Actions `{ type: 'openStore' }`, `{ type: 'closeStore' }`, `{ type: 'editStore'; change: Partial<Pick<Store, 'name' | 'theme' | 'headline' | 'claims' | 'productId' | 'price'>> }`, `{ type: 'buyAds'; amount: Cents }`
- `storeUnlocked(s): boolean`: `flags.openedBox && stats.earned >= 15000`
- `conversion(s): number`, `adsLeftToday(s): Cents`, `pendingPay(s): { amount: Cents; at: number }`, `storeStars(s): number | null`
- `THEMES: { id: string; name: string }[]` (5); `CLAIMS: { id: string; text: string; smallPrint: string; pull: number; risk: number }[]` (8), pull and risk between 0.5 and 1.5
- Events `{ type: 'storeSale'; saleId: string }`, `{ type: 'storePaid'; amount: Cents }`
- `storeMinute(ctx)`

| Setting | Value |
|---|---|
| `STORE_FEE_WEEK` | $29 |
| `ADS_MIN`, `ADS_MAX` a day | $5, $100 |
| `ADS_RUN` | 600 minutes from buying them |
| `VISITORS_PER_DOLLAR` | 6.5 × popularity |
| `CONVERT` | 0.036 |
| Price | `clamp(2 - price / value, 0, 1.5) * (2500 / price) ** 0.7` |
| Claims | `1 + 0.15 * total pull` |
| Store stars | `0.7 + 0.1 * stars`, none counts as 3 |
| Highest chance of a sale per visitor | 0.25 |

- [ ] **Step 1: Write the failing tests**

```ts
it('unlocks after opening a box and earning $150, needs both, and needs $29 in hand')
it('takes $29 again after 7 days, once, awake or asleep, and as debt if you are short')
it('refuses ads under $5, over $100 in a day, more than you have, or with no product or price')
it('has no visitors without ads, and none after they run out')
it('keeps selling while you sleep on ads bought just before bed')
it('holds the money as pending, out of net worth, and pays price minus cost at 6 AM', () => {
  // one sale at $30 costing $11 → +$1900 the next morning, paid once even after a reload
})
it('charges you when the price is below cost')
it('sends half of the payout to your parents while you owe them')
it('sells most at the peak of a trend, more with claims, less when dearer')      // means over 200 seeds
it('keeps the old price on orders already placed when the price or product changes')
it('closing stops the fee and ads, still pays pending money, and opening again costs $29')
it('refuses a price of 0, 10.5 cents, or a ninth claim, and trims a name to 30 letters and a headline to 60')
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. Visitors are worked out every 10 minutes; a fraction of a visitor becomes one by chance. Finished sales older than 5 days are dropped from the save. Ads already bought are not refunded on closing, and the button says so.
- [ ] **Step 4:** Write the claims with their small print ("Doctor recommended*", "*A doctor saw it"), 60 customer names from far away, and default store names.
- [ ] **Step 5:** Tests pass. Commit: `run a store that touches nothing`

### Task 9: Trouble

**Files:** Create `src/rules/complaints.ts`. Modify `game.ts`, `store.ts`, `types.ts`, `storeLines.ts`. Test: `tests/rules/complaints.test.ts`.

**Interfaces — Produces:**
- Action `{ type: 'answerComplaint'; saleId: string; move: 'refund' | 'discount' | 'apologise' }`; event `{ type: 'complaint'; saleId: string }`
- `troubleChance(s, productId, price, claims): number`: `0.05 + 0.6 * (1 - quality) + 0.04 * total risk + 0.2 * max(0, price / value - 1)`, at most 0.95
- `openComplaints(s): Sale[]`, soonest deadline first
- `complaintsMinute(ctx)`

| Answer | Mild (60% of them) | Angry | Costs you | Stars left |
|---|---|---|---|---|
| Refund | works | works | the price | 3 |
| Offer 10% off | 80% | 20% | 10% of the price; plus the price if it fails | 4, or 2 if it fails |
| Scripted apology | 75% | 15% | nothing; the price and $5 if it fails | 2, or 1 if it fails |
| Ignored for a day | | | the price and $5 | 1 |

- [ ] **Step 1: Write the failing tests**

```ts
it('arrives 1 to 2 days after the sale, always after the money was paid')
it('comes more often from bad quality, more claims and higher prices')           // means over 200 seeds
it('charges exactly what each row of the table says, for each answer and mood')
it('refunds by itself after 24 hours, with the fee, even while you sleep')
it('puts what you cannot pay on the fridge, once', () => {
  // cash $4, refund $30 → cash 0, owed 2600, one fridge line naming the store
})
it('cannot be answered twice, or after it was refunded')
it('still arrives and can be answered after the store has closed')
it('changes the store\'s stars and never the jijiji rating')
it('leaves a review from some happy customers too')                              // 3 in 10, 4 or 5 stars
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. Each product gets two complaints of its own and shares 20 general ones. The words show the mood, so a careful reader can tell mild from angry. "It arrived. I have questions." against "MY LAWYER IS ALSO MY COUSIN."
- [ ] **Step 4:** Tests pass. Commit: `add refunds, apologies and strangers`

### Task 10: The Shoplift-ify app

**Files:** Create `src/computer/apps/shopliftify/{index,Home,PickProduct,StorePage,Ads,Orders,Preview}.tsx`, `shopliftify.css`. Modify `apps/index.ts`. Test: `tests/computer/shopliftify.test.tsx`.

**Interfaces — Produces:** `shopliftifyApp(deps: { pictureOf(typeId: string): string }): AppDefinition`, id `shopliftify`, unlocked by `storeUnlocked`; badge counts open complaints.

Layout to stay true to: "Sidebar admin: home, product, store page, ads, orders, sales graph."

- [ ] **Step 1: Write the failing tests**

```ts
it('appears on the desktop when it unlocks, without the desktop knowing its name')
it('walks a new owner through product, page, price and ads, and ticks each off')
it('shows each product with its buzz in words and what it costs you, and says if you have held one')
it('updates the preview while you type, in all five themes, with the small print')
it('says what you make on each sale, and warns when it is less than nothing')
it('says when the ads you are buying end, and what you can still buy today')
it('says why nothing is selling: no ads, ads finished, trend over, or price too high')
it('shows pending money with when it is paid')
it('answers a complaint and shows what it cost')
it('says how long is left before each complaint refunds itself')
it('keeps what you typed when the power goes off, and drops it when another game is loaded')
it('draws the sales graph for 1, 2 and 14 days without stretching the dots')
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement with the frontend-design skill: calm, smug and far too clean, the opposite of AliExcess. The preview is the joke, so it takes half the window. Nothing the player types is ever put in as HTML.
- [ ] **Step 4:** Look at every page and theme in Chrome at 1280×720 and 1920×1080. Commit: `add the Shoplift-ify app`

### Task 11: Joining it up

**Files:** Modify `src/content/notes.ts`, `guru.ts`, `rules/objective.ts`, `rules/phone.ts`, `computer/apps/networth/index.tsx`, `ui/buyerNews.ts`, `play.tsx`, `content/townLines.ts`. Test: `tests/rules/objective.test.ts`, `tests/rules/phone.test.ts`, `tests/computer/smallApps.test.tsx`.

- [ ] **Step 1: Write the failing tests**

```ts
it('gives new objectives below anything with a deadline today: open the box, open a store, answer a complaint due today')
it('lists boxes, store money and complaints on the phone, each with a time')
it('groups store sales into one notice an hour: "4 strangers bought a frog"')
it('Net Worth shows pending store money as a note, outside the total')
it('Net Worth shows what the store has made or lost since it opened, which can be negative')
it('Mom, Dad and Chad each mention the boxes and the store once')
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. Chad's adverts gain four about dropshipping, shown only once the store unlocks. The thrift and post office keepers comment on boxes.
- [ ] **Step 4:** Store payouts, orders and refunds save at once, like other purchases. Commit: `join the online half to the rest`

### Task 12: Simulated players

**Files:** Modify `tests/sim/player.ts`, `tests/sim/balance.test.ts`, `docs/balance.md`.

**Interfaces — Produces:** `Strategy` gains `'sensible'` (careful, plus AliExcess and a store run from what is on screen), `'dropshipper'` (as soon as the store unlocks, everything goes into it), `'greedyStore'` (every claim, high price, ignores complaints). `Run` gains `fromStore: Cents`, which is `store.made`.

- [ ] **Step 1: Write the tests**, 40 seeds each:

```ts
it('sensible: 60 to 90 real minutes to $3,000 with no debt, at least 90% of games, in 10 to 13 days')
it('sensible: 30 to 50% of the profit comes from the store')
it('sensible is faster than careful, which still gets there')
it('dropshipper: nobody under 40 real minutes, never stuck')
it('greedy store: ends day 12 with less than sensible and usually in debt at some point')
it('every earlier strategy still passes its earlier test')
```

- [ ] **Step 2:** Run. Tune only `tuning.ts`, product values and quality ranges until all pass. Record each change and why in `docs/balance.md`. The spec's 8 to 12 days gives way to its 60 minutes, as before: a day is about 5 real minutes.
- [ ] **Step 3:** The whole suite still finishes in under 30 seconds. Commit: `check the online half with simulated players`

### Task 13: The whole thing, end to end

**Files:** Create `tests/e2e/online.spec.ts`, `docs/playtest-3.md`. Modify `scripts/zip.mjs` if the name is fixed there.

- [ ] **Step 1:** Browser test in Chrome and Edge, under 40 seconds: load the version 2 `parcel` fixture; order a sample and a ten-pack; sleep; open the box; take one out; photograph and post it with "Keep selling these"; sell one and see the next ad go up; open the store; set it up; buy ads; sleep; see the money arrive; answer a complaint; reload at three of those points with nothing lost or doubled.
- [ ] **Step 2:** Check in Chrome: a full shed with four boxes outside, the power going off while writing a headline, a long store name with quotes and `<b>` in it, and full browser storage.
- [ ] **Step 3:** Run the flicker, load and frame-time scripts. Download under 40 MB, in the shed within 10 seconds at 20 Mbps with the processor slowed four times.
- [ ] **Step 4:** Build `the-shed-playtest-3.zip`. `docs/playtest-3.md` asks: Did you find AliExcess by yourself? Was opening a box fun? Did selling ten of something get boring? Did you test a sample, and why? Did you understand why the store made or lost money? Which joke was best? Did the town still matter once you had a store? Is $3,000 too slow or too fast?
- [ ] **Step 5:** Commit: `finish the online half`
