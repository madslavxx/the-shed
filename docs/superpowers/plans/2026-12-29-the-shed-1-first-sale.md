# The Shed, Plan 1: Proofs and First Sale

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A browser build where you wake in the shed, find junk, photograph it, list it on jijiji, haggle, and sell it face to face, after proving the three risky technical parts.

**Architecture:** A pure, seeded rules engine owns all game state. The 3D world (Three.js) and the computer (Preact over the canvas) only send it actions and react to its events. Content and tuning numbers are plain data files.

**Tech Stack:** TypeScript 7, Vite 8, Three.js 0.188, Preact 11, Vitest 5 with happy-dom, Playwright 1.66, `@fontsource/bangers`, `@fontsource/comic-neue`.

**Spec:** `docs/superpowers/specs/2026-12-29-the-shed-design.md`

**Where this stops:** milestones 1 and 2 of the spec's section 14. It ends with a person playing it and deciding whether it is fun. Later plans, written after that:

| Plan | Covers |
|---|---|
| 2 | Main street, shops, all buyer types, buying on jijiji, shipping, reputation gossip, rent and debt, flip phone, bike |
| 3 | AliExcess, then Shoplift-ify |
| 4 | Cars, watches, upgrades, Clout, the ending |
| 5 | Balance simulations, music, polish, Game Jolt release, Windows download |

## Global Constraints

- "TypeScript and Three.js. The computer is ordinary HTML and CSS drawn over the 3D view."
- `src/rules/` and `src/content/` import nothing from `three`, `preact`, the DOM, `src/world/` or `src/computer/`. No `Math.random()` or `Date` there.
- "The world and the computer never change game state directly."
- Money is integer cents everywhere. Format only for display.
- "Total download under 40 MB, playable within 10 seconds on ordinary broadband, 60 frames a second at 1080p on a typical laptop with built-in graphics."
- Current Chrome, Edge and Firefox on a computer. Keyboard and mouse only.
- "Suitable for teens. No slurs, sexual content or real people." No real logos. Jokes target gurus, junk products, scams and marketplace behaviour, never poor people.
- Palette: sky `#2fc3ee`, grass `#5fd14a`, wood `#e08a3c`, red roof `#ff4b5c`, yellow `#ffde2e`, desktop pink `#ff5b96`, window bars `#39c6e8`, guru purple `#7b3ff2`.
- The visual reference is option C in `.superpowers/draft/overall-look.html`.
- "Nothing plays before the player's first click."
- The game never displays an item's true value.
- All builds use relative asset paths (`base: './'`).

## Review Focus

1. **Tab hidden or laptop asleep for an hour, then resumed.** The clock must not jump. (Test in Task 1)
2. **Odd prices: blank, `0`, negative, `12.345`, `1e9`, `$40`.** Clear message or sensible parse, never NaN money. (Test in Task 7)
3. **One item promised twice**: listed twice, or two buyers accepted. Refused, or the other buyers told it is sold. (Tests in Tasks 7 and 8)
4. **Browser storage blocked, full, or holding a corrupt save.** The game runs and says so. (Test in Task 10)
5. **Typing in the computer, or losing mouse capture.** WASD in a text field must not walk the player, and refused capture falls back to drag-look. (Tests in Task 3)

## File Structure

```
src/
  main.ts                 wires everything together, picks normal game or ?proof=
  platform/loop.ts        frame loop, dt clamp, visibility pause
  platform/storage.ts     safe localStorage, file export and import
  rules/types.ts          all shared state, action and event types
  rules/rng.ts            seeded random numbers
  rules/clock.ts          calendar arithmetic
  rules/game.ts           Game: dispatch, advance, events
  rules/items.ts          inventory, storage limits, daily curb finds
  rules/listings.ts       ads, price parsing, who replies and when
  rules/haggle.ts         buyer creation and message haggling
  rules/meetups.ts        booking, arrival, inspection, sale
  rules/save.ts           serialise, validate, upgrade
  content/                tuning.ts, itemTypes.ts, buyers.ts, lines.ts, guru.ts
  world/renderer.ts       scene render plus ink pass
  world/ink.ts            outline shader
  world/toon.ts           shared toon material, Parts mesh builder
  world/models/           shed, house, yard, items, person, car
  world/player.ts         movement and collision (pure step) and camera
  world/input.ts          keys, mouse capture, drag-look fallback
  world/interact.ts       what you are looking at, prompts
  world/yard.ts           builds the place, syncs items and buyers from state
  world/photo.ts          camera mode, scoring, capture
  computer/desktop.tsx    icons, menu bar, dock, window frames, notifications
  computer/windows.ts     window layout logic (pure)
  computer/registry.ts    AppDefinition, list of apps
  computer/apps/          jijiji/, networth/, settings/, dignity/, guru/
  ui/                     hud.tsx, conversation.tsx, title.tsx, pause.tsx, burst.ts, sound.ts, comic.css
tests/                    mirrors src/; e2e/ for Playwright
```

---

### Task 1: Project, frame loop, uploadable zip

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `.gitignore`, `src/main.ts`, `src/platform/loop.ts`, `scripts/zip.mjs`
- Test: `tests/platform/loop.test.ts`

**Interfaces:**
- Produces: `createLoop(tick: (dtSeconds: number) => void, opts?: { maxDt?: number }): { frame(nowMs: number): void; start(): void; stop(): void }`
- Produces scripts: `dev`, `build` (type-check then Vite), `test` (`vitest run`), `e2e`, `zip`

- [ ] **Step 1:** `git init`. `.gitignore` holds `node_modules`, `dist`, `*.zip`, `.superpowers`, `test-results`. Install the stack above. TypeScript `strict: true`; Vite `base: './'`; Vitest environment `happy-dom`.
- [ ] **Step 2: Write the failing test**

```ts
it('clamps long gaps so the clock cannot jump', () => {
  const dts: number[] = []
  const loop = createLoop(dt => dts.push(dt))
  loop.frame(0); loop.frame(16); loop.frame(3_600_016)
  expect(dts[0]).toBeCloseTo(0.016)
  expect(dts[1]).toBe(0.1)
})
it('does not tick on the first frame', () => {
  const tick = vi.fn(); createLoop(tick).frame(5000)
  expect(tick).not.toHaveBeenCalled()
})
```

- [ ] **Step 3:** Run `npx vitest run tests/platform/loop.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 4:** Implement `createLoop`. `maxDt` defaults to `0.1`. `start()` uses `requestAnimationFrame`; when `document.hidden` turns false again, the next frame is treated as a first frame.
- [ ] **Step 5:** `scripts/zip.mjs` zips the contents of `dist/` to `the-shed.zip` with `index.html` at the top level, and prints the size. Fail if over 40 MB.
- [ ] **Step 6:** Run `npm test` then `npm run build && npm run zip`. Expected: tests PASS; listing the zip shows `index.html` at the root.
- [ ] **Step 7:** Commit: `set up project, frame loop and zip build`

### Task 2: Comic renderer and street proof

**Files:**
- Create: `src/world/toon.ts`, `src/world/ink.ts`, `src/world/renderer.ts`, `src/world/models/person.ts`, `src/world/models/car.ts`, `src/world/models/house.ts`, `src/proof/street.ts`
- Modify: `src/main.ts` (route `?proof=street`)
- Test: `tests/world/toon.test.ts`

**Interfaces:**
- Produces:

```ts
class Parts {                       // collects simple shapes into one mesh
  box(w, h, d, color, pos, rot?): this
  cyl(rTop, rBottom, h, color, pos, rot?, sides?): this
  ball(r, color, pos): this
  add(geo: BufferGeometry, color: string, pos, rot?): this
  build(): Mesh                     // one geometry, vertex colours, shared toon material
}
createComicRenderer(canvas: HTMLCanvasElement): {
  render(scene: Scene, camera: PerspectiveCamera): void
  resize(w: number, h: number): void
  setQuality(q: 'low' | 'medium' | 'high'): void     // render scale 0.7 / 0.85 / 1
  capture(scene: Scene, camera: PerspectiveCamera, w: number, h: number): string  // JPEG data URL
}
buildPerson(look: PersonLook): Group      // PersonLook = { shirt, pants, skin, hat: 'none'|'cap'|'beanie', hatColor }
buildCar(color: string): Mesh
buildHouse(wall: string, roof: string): Mesh
```

- [ ] **Step 1: Write the failing test**

```ts
it('merges parts into one mesh with a colour per vertex', () => {
  const m = new Parts().box(1,1,1,'#ff0000',[0,0,0]).box(1,1,1,'#00ff00',[2,0,0]).build()
  expect(m.geometry.getAttribute('position').count).toBe(m.geometry.getAttribute('color').count)
  expect(m.geometry.boundingBox!.max.x).toBeCloseTo(2.5)
})
it('shares one material between meshes', () => {
  const mk = () => new Parts().box(1,1,1,'#fff',[0,0,0]).build()
  expect(mk().material).toBe(mk().material)
})
```

- [ ] **Step 2:** Run it. Expected: FAIL. Implement `Parts` with `mergeGeometries` and one `MeshToonMaterial` (3-step gradient, `vertexColors`). Run again. Expected: PASS.
- [ ] **Step 3:** Implement the ink pass: draw the scene in colour, draw it again with an override material that writes normals plus depth, then a full-screen pass that darkens to black wherever depth or normal differs sharply from neighbouring pixels. Line width 2.5 px at 1080p, scaled with height. Depth threshold scales with distance so far-off ground does not turn black. Anti-alias the result.
- [ ] **Step 4:** Build the proof street: 20 houses, 40 trees, 200 fence boards, 6 cars, 12 people, sky with the mockup's dot pattern. Show average and worst-1% frame time on screen, measured over 20 seconds while the camera moves along the street.
- [ ] **Step 5:** Open `?proof=street` at 1920x1080. Expected: average at or under 16.7 ms, continuous outlines around cars, faces and house corners, inner edges visible. Save a screenshot and the numbers, with the machine's graphics chip, to `docs/proofs/street.md`. If this is a strong graphics card, also record a run on built-in graphics or say it was not done.
- [ ] **Step 6:** If it misses the target, try in order: 0.85 render scale, half-size normals pass, then enlarged back-face shells on merged meshes. Record which was used.
- [ ] **Step 7:** Commit: `add comic renderer and street proof`

### Task 3: Walking, mouse capture, pause and computer switch

**Files:**
- Create: `src/world/player.ts`, `src/world/input.ts`, `src/ui/pause.tsx`, `src/ui/comic.css`, `src/computer/screen.tsx`, `src/proof/switch.ts`
- Test: `tests/world/player.test.ts`, `tests/world/input.test.ts`

**Interfaces:**
- Produces:

```ts
type Box2 = { minX: number; maxX: number; minZ: number; maxZ: number }
type PlayerState = { x: number; z: number; yaw: number; pitch: number }
type MoveInput = { forward: number; right: number; run: boolean }   // -1..1
stepPlayer(p: PlayerState, i: MoveInput, dt: number, walls: Box2[]): PlayerState
// radius 0.3 m, walk 3 m/s, run 5 m/s, eye height 1.65 m, slides along walls

type Mode = 'title' | 'walk' | 'computer' | 'talk' | 'photo' | 'paused'
createInput(el: HTMLElement): {
  readonly mode: Mode; setMode(m: Mode): void; onMode(cb: (m: Mode) => void): () => void
  readonly dragLook: boolean                       // true once capture was refused
  move(): MoveInput; takeLook(): { dx: number; dy: number }
  onPress(code: string, cb: () => void): () => void   // ignored while a text field has focus
}
createComputerScreen(root: HTMLElement): { open(content: HTMLElement): Promise<void>; close(): Promise<void> }
```

- [ ] **Step 1: Write the failing tests**

```ts
it('walks forward at 3 m/s', () => {
  const p = stepPlayer({x:0,z:0,yaw:0,pitch:0},{forward:1,right:0,run:false},1,[])
  expect(p.z).toBeCloseTo(-3)
})
it('is no faster diagonally', () => {
  const p = stepPlayer({x:0,z:0,yaw:0,pitch:0},{forward:1,right:1,run:false},1,[])
  expect(Math.hypot(p.x,p.z)).toBeCloseTo(3)
})
it('stops at a wall but slides along it', () => {
  const wall = {minX:-10,maxX:10,minZ:-2,maxZ:-1}
  let p = {x:0,z:0,yaw:0,pitch:0}
  for (let i=0;i<60;i++) p = stepPlayer(p,{forward:1,right:1,run:false},1/60,[wall])
  expect(p.z).toBeGreaterThanOrEqual(-0.701); expect(p.x).toBeGreaterThan(1)
})
it('ignores movement keys while typing in a field', () => {
  const field = document.body.appendChild(document.createElement('input')); field.focus()
  field.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',bubbles:true}))
  expect(input.move().forward).toBe(0)
})
it('drops held keys when the window loses focus', () => {
  window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}))
  window.dispatchEvent(new Event('blur'))
  expect(input.move().forward).toBe(0)
})
it('pauses when mouse capture is lost while walking', () => {
  input.setMode('walk'); document.dispatchEvent(new Event('pointerlockchange'))
  expect(input.mode).toBe('paused')
})
it('falls back to drag-look when capture is refused', () => {
  input.setMode('walk'); document.dispatchEvent(new Event('pointerlockerror'))
  expect(input.dragLook).toBe(true); expect(input.mode).toBe('walk')
})
```

- [ ] **Step 2:** Run both files. Expected: FAIL. Implement. Entering any mode except `walk` or `photo` releases the mouse deliberately, which must not trigger the pause. A capture request that rejects within 1.5 seconds of an Esc is retried once before counting as refused. Run again. Expected: PASS.
- [ ] **Step 3:** Pause screen: "Paused", with a Resume button. Resuming always comes from a click on it.
- [ ] **Step 4:** Computer switch: the camera eases into the monitor over 0.5 s, then an HTML layer appears with the monitor's edge still visible around it. Esc or "Shut down" reverses it. If recapturing the mouse fails, show "Click to continue".
- [ ] **Step 5:** `?proof=switch`: a small room with a desk and an HTML page with a text field and a scrolling list. Check by hand in Chrome and Firefox: enter and leave ten times, type "wasd", scroll, press Esc inside and outside the computer. Expected: no lost mouse, no movement while typing.
- [ ] **Step 6:** Commit: `add walking, mouse capture, pause and computer switch`

### Task 4: Game Jolt proof (needs the user)

**Files:**
- Create: `src/proof/embed.ts`, `docs/proofs/gamejolt.md`

- [ ] **Step 1:** `?proof=embed`, also the build's start page when `VITE_PROOF=1`, shows its build label (`VITE_LABEL`) and pass or fail for: WebGL 2, mouse capture, saving a value, reading back a value saved by an earlier visit (with the label that wrote it), and downloading a small file. Include links to the other two proofs.
- [ ] **Step 2:** Build two zips labelled `proof-1` and `proof-2`. Run each locally inside a plain iframe on a different port. Expected: all checks pass; `proof-2` reads what `proof-1` wrote when served from the same address.
- [ ] **Step 3: Stop and ask the user** to create a hidden Game Jolt page, upload `proof-1` with "fit to screen" on, open it and report the checks, then upload `proof-2` and report whether the old value is still there. Creating the account or page and uploading are theirs to do.
- [ ] **Step 4:** Record the results in `docs/proofs/gamejolt.md`. Tasks 5 to 9 do not depend on the answer and can go ahead meanwhile. If saving fails there, tell the user before Task 10.
- [ ] **Step 5:** Commit: `add Game Jolt proof build`

### Task 5: Rules core: state, random numbers, clock, sleep

**Files:**
- Create: `src/rules/types.ts`, `src/rules/rng.ts`, `src/rules/clock.ts`, `src/rules/game.ts`, `src/content/tuning.ts`
- Test: `tests/rules/clock.test.ts`, `tests/rules/game.test.ts`

**Interfaces:**
- Produces, in `types.ts` (later tasks fill in behaviour, not new shapes):

```ts
type Cents = number
type Condition = 'junk' | 'worn' | 'good' | 'likeNew'
type Size = 'small' | 'medium' | 'bulky'
type Tone = 'honest' | 'hyped' | 'lying'
type BuyerKind = 'ordinary' | 'lowballer'

type Where =
  | { at: 'curb'; spot: number } | { at: 'hands' } | { at: 'pockets' }
  | { at: 'placed'; zone: 'shed' | 'yard'; x: number; z: number; yaw: number }
type Item = { id: string; typeId: string; condition: Condition; paid: Cents; where: Where
  since: number                     // when it appeared, for clearing old curb finds
  caught: number }                  // times a buyer caught a lie about it
type Listing = { id: string; itemId: string; photo: string | null; photoScore: number
  tone: Tone; title: string; price: Cents; postedAt: number; status: 'live' | 'agreed' | 'sold' | 'removed' }
type Buyer = { id: string; name: string; kind: BuyerKind; max: Cents; patience: number; look: number }
type Message = { from: 'me' | 'them'; text: string; at: number }
type Thread = { id: string; listingId: string; buyer: Buyer; messages: Message[]; offer: Cents
  agreed: Cents | null; slots: number[]; state: 'open' | 'scheduling' | 'booked' | 'dead'; unread: boolean }
type Meetup = { id: string; threadId: string; at: number; price: Cents; finalOffer: Cents | null
  state: 'booked' | 'waiting' | 'talking' | 'sold' | 'refused' | 'missed' }
type Review = { stars: 1 | 2 | 3 | 4 | 5; text: string; at: number }
type GameState = { version: 1; seed: number; rng: number; nextId: number
  now: number                       // minutes since day 1, 00:00
  cash: Cents; items: Item[]; listings: Listing[]; threads: Thread[]; meetups: Meetup[]
  reviews: Review[]; stats: { sold: number; earned: Cents }
  worth: { day: number; total: Cents }[]; flags: Record<string, boolean> }

type Result = { ok: true } | { ok: false; reason: string }
type GameEvent = { type: string } & Record<string, unknown>   // refine to a union as events are added
```

- Produces: `class Game { constructor(state: GameState); readonly state: Readonly<GameState>; dispatch(a: Action): Result; advance(minutes: number): void; on(cb: (e: GameEvent) => void): () => void }`, `newGame(seed: number): GameState`, `clockOf(now): { day: number; weekday: string; minuteOfDay: number; label: string }`, `Rng` with `next()`, `range(a,b)`, `int(a,b)`, `chance(p)`, `pick(list)` working on `state.rng`
- Produces action `{ type: 'sleep'; force?: boolean }` and events `dayStarted { day; passedOut: boolean }`, `minutePassed`

- [ ] **Step 1:** Put in `tuning.ts`: `START_CASH = 4317`, `GAME_MINUTES_PER_SECOND = 3`, `WAKE = 480`, `SLEEP_FROM = 1200`, `PASS_OUT = 120`, `LATE_WAKE = 600`, `CONDITION_FACTOR = { junk: 0.4, worn: 0.7, good: 1, likeNew: 1.25 }`, `APARTMENT = 300000`.
- [ ] **Step 2: Write the failing tests**

```ts
it('starts at 8:00 AM on Wednesday, day 1, with $43.17', () => {
  const s = newGame(1)
  expect(clockOf(s.now)).toMatchObject({ day: 1, weekday: 'Wednesday', label: '8:00 AM' })
  expect(s.cash).toBe(4317)
})
it('refuses sleep before 8 PM', () => {
  expect(new Game(newGame(1)).dispatch({ type: 'sleep' }))
    .toEqual({ ok: false, reason: 'You are not tired. Just sad.' })
})
it('sleeps from 8 PM to 8 AM', () => {
  const g = new Game(newGame(1)); g.advance(720)
  expect(g.dispatch({ type: 'sleep' }).ok).toBe(true)
  expect(clockOf(g.state.now)).toMatchObject({ day: 2, label: '8:00 AM' })
})
it('passes out at 2 AM and wakes at 10 AM the same calendar day', () => {
  const g = new Game(newGame(1)); g.advance(1080)
  expect(clockOf(g.state.now)).toMatchObject({ day: 2, label: '10:00 AM' })
})
it('sleeping after midnight wakes that morning, not the next', () => {
  const g = new Game(newGame(1)); g.advance(1020); g.dispatch({ type: 'sleep' })
  expect(clockOf(g.state.now)).toMatchObject({ day: 2, label: '8:00 AM' })
})
it('gives the same result however the time is sliced', () => {
  const a = new Game(newGame(7)), b = new Game(newGame(7))
  a.advance(700); for (let i = 0; i < 1400; i++) b.advance(0.5)
  expect(b.state).toEqual(a.state)
})
```

- [ ] **Step 3:** Run them. Expected: FAIL. Implement. `advance` accumulates fractions and processes whole minutes one at a time, so every timed system runs in `onMinute`. Sleep runs the skipped minutes through the same path. The generator is mulberry32. Run again. Expected: PASS.
- [ ] **Step 4:** Commit: `add rules core with clock and sleep`

### Task 6: Items, carrying, storage, curb finds

**Files:**
- Create: `src/content/itemTypes.ts`, `src/rules/items.ts`
- Modify: `src/rules/game.ts`, `src/rules/types.ts`
- Test: `tests/rules/items.test.ts`

**Interfaces:**
- Produces: `type ItemType = { id: string; name: string; category: string; value: Cents; size: Size; model: string; blurbs: string[]; flaw: string }`, `ITEM_TYPES: ItemType[]`, `itemType(id): ItemType`, `trueValue(item): Cents`, `shedSpace(state): { used: number; max: number }`
- Produces actions `{ type: 'pickUp'; itemId }`, `{ type: 'putDown'; itemId; zone; x; z; yaw }`; event `itemMoved { itemId }`

- [ ] **Step 1:** Write 10 item types, each with three blurbs and one flaw: chair with three legs (bulky, id `chair3`, $30), single left shoe (small, $10), TV with sound only (medium, $45), kid's bike (medium, $40), mystery tote (medium, $25), exercise bench "used once" (bulky, $80), game console (small, $90), lamp shaped like a goose (medium, $35), box of cables (small, $15), bread maker (medium, $30).
- [ ] **Step 2: Write the failing tests**

```ts
it('always puts the three-legged chair at curb spot 0 on day 1', () => {
  expect(newGame(3).items.find(i => i.typeId === 'chair3')!.where).toEqual({ at: 'curb', spot: 0 })
})
it('adds one to three free curb items every morning and never stacks two on a spot')  // 30 days, 20 seeds
it('allows one medium or bulky item in the hands',        // second pickUp
  r => r.toEqual({ ok: false, reason: 'Your hands are full.' }))
it('allows six small items in pockets and refuses the seventh', 
  r => r.toEqual({ ok: false, reason: 'Your pockets are full.' }))
it('counts shed space as small 0.25, medium 1, bulky 2, with a maximum of 8')
it('refuses to put an item in a full shed, leaving it in the hands',
  r => r.toEqual({ ok: false, reason: 'The shed is full.' }))
```

  In this plan `r => r.toEqual(...)` is shorthand for `expect(game.dispatch(action)).toEqual(...)`. A title without a body states the whole assertion. Write each as a full test.
- [ ] **Step 3:** Run them. Expected: FAIL. Implement. There are 6 curb spots; uncollected items are cleared after 2 days; daily condition odds are junk 45%, worn 40%, good 15%. The yard has no limit. Run again. Expected: PASS.
- [ ] **Step 4:** Commit: `add items, carrying and curb finds`

### Task 7: Ads and who replies

**Files:**
- Create: `src/rules/listings.ts`, `src/content/buyers.ts`, `src/content/lines.ts`
- Modify: `src/rules/game.ts`, `src/rules/types.ts`
- Test: `tests/rules/listings.test.ts`

**Interfaces:**
- Consumes: `trueValue`, `itemType`, `Rng`
- Produces: `parsePrice(text: string): Cents | null`, `perceivedValue(item, tone): Cents`, `rating(state): number | null`, `marketAds(state): { typeId; title; price: Cents }[]`
- Produces actions `{ type: 'postListing'; itemId; tone; title; price; photo: string | null; photoScore }`, `{ type: 'removeListing'; listingId }`; event `threadOpened { threadId }`

- [ ] **Step 1: Write the failing tests**

```ts
it.each([['40',4000],['$40',4000],['1,200.50',120050],['12.345',null],['',null],['0',null],['-5',null],['1e9',null],['1000000',null]])
  ('parses %s', (t, c) => expect(parsePrice(t)).toBe(c))      // maximum 99999999 cents
it('refuses a second live ad for the same item',
  r => r.toEqual({ ok: false, reason: 'That is already listed.' }))
it('refuses to list something still on the curb',
  r => r.toEqual({ ok: false, reason: 'Pick it up first.' }))
it('gets a first reply exactly 60 game minutes after the first ever ad, at any price')   // 50 seeds
it('gets more replies when cheap than dear')      // 200 seeds, 1 day: price = 0.6x vs 1.4x value, mean at least 2x
it('gets none at three times the value')          // after the first sale, 200 seeds, 1 day
it('gets more replies with a good photo than a bad one')   // photoScore 1 vs 0
it('opens no new threads once the ad is removed')
it('never lets marketAds reveal exact value')     // each type shows 3 ads between 0.7x and 1.4x, stable within a day
```

- [ ] **Step 2:** Run them. Expected: FAIL. Implement with these rules, checked every 10 game minutes per live ad:
  - `perceivedValue` = true value x 1 (honest), 1.1 (hyped), or for lying, the value as if `likeNew`.
  - Expected replies per hour = `0.6 x clamp(2 - price / perceived, 0, 1.5) x (0.5 + photoScore) x (0.6 + 0.4 x (rating ?? 3) / 3)`, zero between midnight and 7 AM, and at most 5 open threads per ad.
  - `rating` is the mean of the last 20 reviews.
- [ ] **Step 3:** Opening lines in `lines.ts`: at least 12 ordinary and 8 lowballer, in the voice of "Hi is this still available? I'll give you $5 and a ham", with `{offer}` and `{item}` slots. Include 4 mocking one-off messages for ads above twice the perceived value.
- [ ] **Step 4:** Run again. Expected: PASS. Commit: `add ads and buyer replies`

### Task 8: Haggling by message and booking

**Files:**
- Create: `src/rules/haggle.ts`
- Modify: `src/rules/game.ts`, `src/rules/types.ts`, `src/content/lines.ts`
- Test: `tests/rules/haggle.test.ts`

**Interfaces:**
- Consumes: `perceivedValue`, `Thread`, `Buyer`
- Produces: `makeBuyer(rng, kind, listing, item): Buyer`, `respond(buyer, currentOffer, ask: Cents): { kind: 'accept' } | { kind: 'offer'; offer: Cents } | { kind: 'leave' }`
- Produces actions `{ type: 'reply'; threadId; move: 'accept' | 'hold' | 'ignore' | 'counter'; price?: Cents }`, `{ type: 'chooseSlot'; threadId; at: number }`; events `messageReceived { threadId }`, `meetupBooked { meetupId }`

- [ ] **Step 1: Write the failing tests**

```ts
const b = (over = {}) => ({ id:'b', name:'Gary', kind:'ordinary', max:3000, patience:2, look:0, ...over })
it('accepts any ask at or under the hidden maximum', () =>
  expect(respond(b(), 2000, 3000)).toEqual({ kind: 'accept' }))
it('moves halfway to the maximum when asked for more', () =>
  expect(respond(b(), 2000, 5000)).toEqual({ kind: 'offer', offer: 2500 }))
it('leaves when patience has run out', () =>
  expect(respond(b({ patience: 0 }), 2000, 5000)).toEqual({ kind: 'leave' }))
it('opens at 75 to 100% of the price for ordinary buyers and 30 to 50% for lowballers')  // 200 seeds, never above max
it('offers two or three meetup times once a price is agreed')
it('tells other buyers it is sold when one is booked')     // their threads become 'dead' with a message
it('refuses to accept a second buyer for a booked item',
  r => r.toEqual({ ok: false, reason: 'You already promised this to someone.' }))
it('makes the first buyer ordinary, with a maximum of at least $5 and a first slot at the next half hour that is 60 or more minutes away')
```

- [ ] **Step 2:** Run them. Expected: FAIL. Implement:
  - `max` = perceived value x random 0.8 to 1.15, rounded to a dollar. Ordinary patience 2 to 3; lowballer 3 to 4. 70% ordinary, 30% lowballer.
  - `hold` asks the listed price. Each reply that is not accepted costs 1 patience. New offers round to a dollar and never fall.
  - Buyers answer 10 to 30 game minutes after your message. Threads you leave for 24 hours die.
  - Slots are whole half hours, 90 to 600 minutes ahead, between 9 AM and 9 PM, spilling into tomorrow; no two meetups within 60 minutes. Until plan 2, all meetups are in the backyard.
- [ ] **Step 3:** Run again. Expected: PASS. Commit: `add message haggling and booking`

### Task 9: The meetup and the sale

**Files:**
- Create: `src/rules/meetups.ts`
- Modify: `src/rules/game.ts`, `src/rules/types.ts`, `src/content/lines.ts`
- Test: `tests/rules/meetups.test.ts`

**Interfaces:**
- Produces: `itemIsHere(state, itemId): boolean` (in hands, pockets, shed or yard)
- Produces actions `{ type: 'talk'; meetupId }`, `{ type: 'answer'; meetupId; choice: 'accept' | 'refuse' | 'explain' }`; events `buyerArriving`, `buyerArrived`, `buyerSaid { meetupId; text }`, `sold { itemId; price }`, `meetupMissed`, `meetupFailed { why: 'lie' | 'price' }`, each with `meetupId`

- [ ] **Step 1: Write the failing tests**

```ts
it('warns 180 minutes ahead, or at booking if sooner, then arrives on time')
it('waits 180 minutes, then leaves a one-star review')
it('pays the agreed price, removes the item, closes the ad and drops its photo')  // exact cents
it('counts a sale once however many times accept is sent')
it('asks for 5 to 20% off half the time; refusing keeps the agreed price 70% of the time')  // 500 seeds, within 6 points
it('catches a lie of one condition step 50% of the time and of two or more 90%')            // 500 seeds, within 6 points
it('ends with no sale, a one-star review and the item kept when a lie is caught')
it('halves replies per time the same lying ad is relisted after being caught')
it('leaves a four or five-star review for an honest sale')
it('refuses to talk without the item', r => r.toEqual({ ok: false, reason: 'Go and get it first.' }))
it('does not advance the clock while talking')              // advance() is a no-op in 'talking'
it('refuses sleep with a meetup before 8 AM unless forced',
  r => r.toEqual({ ok: false, reason: 'Someone is coming to buy something. Sleep anyway?' }))
it('makes the first ever buyer pay in full, without a price drop, unless the ad lied')
```

- [ ] **Step 2:** Run them. Expected: FAIL. Implement. `explain` uses the item's `flaw` line and keeps the agreed price 85% of the time for honest ads, 40% otherwise. Taking an item out of its place after booking is allowed. Run again. Expected: PASS.
- [ ] **Step 3:** Write lines: 10 arrivals, 10 inspections, 8 price drops, 6 caught-lie, 6 missed-meetup messages, 12 reviews.
- [ ] **Step 4:** Add `tests/rules/playthrough.test.ts`: a scripted player collects the chair, lists it at $20 and accepts everything. For 100 seeds, the first sale completes within 300 game minutes (100 real seconds of clock). Expected: PASS.
- [ ] **Step 5:** Commit: `add meetups and sales`

### Task 10: Saving

**Files:**
- Create: `src/rules/save.ts`, `src/platform/storage.ts`
- Test: `tests/rules/save.test.ts`, `tests/platform/storage.test.ts`

**Interfaces:**
- Produces: `encode(state): string`, `decode(text: string): { ok: true; state: GameState } | { ok: false; reason: 'corrupt' | 'newer' }`
- Produces: `createStorage(backend?: Storage): { readonly works: boolean; save(state): boolean; load(): GameState | null; loadProblem: 'corrupt' | 'newer' | null; clear(): void }`, `exportFile(state): void`, `importFile(file: File): Promise<GameState>`

- [ ] **Step 1: Write the failing tests**

```ts
it('round-trips a mid-game state and continues identically')   // play 3 days, encode, decode, advance both a day, toEqual
it('reports corrupt text, wrong shapes and NaN cash as corrupt')
it('reports a higher version as newer and leaves the stored text alone')
it('keeps running when the backend throws on every call')       // works === false, save() === false, load() === null
it('retries without photos when storage is full')               // setItem throws QuotaExceededError once
it('copies a corrupt save to "the-shed/save-broken" before anything overwrites it')
```

- [ ] **Step 2:** Run them. Expected: FAIL. Implement with key `the-shed/save`. Saves happen on `dayStarted`, `sold`, every real minute and when the tab is hidden. Run again. Expected: PASS.
- [ ] **Step 3:** Commit: `add saving, export and import`

### Task 11: The backyard

**Files:**
- Create: `src/world/yard.ts`, `src/world/interact.ts`, `src/world/models/shed.ts`, `src/world/models/yardBits.ts`, `src/world/models/items.ts`, `src/ui/hud.tsx`
- Modify: `src/main.ts`
- Test: `tests/world/interact.test.ts`, `tests/world/models.test.ts`

**Interfaces:**
- Consumes: `Parts`, `createComicRenderer`, `createInput`, `stepPlayer`, `Game`
- Produces: `createYard(scene, game): { walls: Box2[]; update(dt): void; targets(): Target[]; monitor: Object3D; curbSpots: Vector3[]; inShed(x, z): boolean }`
- Produces: `type Target = { id: string; object: Object3D; prompt: string; reach?: number; use(): void }`, `pickTarget(camera, targets): Target | null` (default reach 2.2 m)
- Produces: `buildItem(modelName: string): Mesh`

- [ ] **Step 1: Write the failing tests**

```ts
it('picks the nearest target near the centre of view and ignores one behind you')
it('ignores a target beyond reach')
it('has a model for every item type')     // for each ITEM_TYPES entry, buildItem(type.model) has vertices
```

- [ ] **Step 2:** Run them. Expected: FAIL. Implement until PASS.
- [ ] **Step 3:** Build the place to match the mockup: crooked shed with open door, the parents' house, fence, trees, water tower reading MIDDLING, orange extension cord, bins, and a street with 6 curb spots within 25 m. Inside: mattress, desk, stool, computer, and floor and shelf space where 8 units of stock visibly pile up. The bike leans on the shed as decoration until plan 2.
- [ ] **Step 4:** Items in state appear in the world and follow `itemMoved`. Held items show in front of the camera; bulky ones halve walking speed and block running. `E` picks up; `E` again puts down where you look, tilted to the floor, with the reason shown if refused. `Q` cycles pocket items into the hand.
- [ ] **Step 5:** HUD: cash, day and time, one objective line, centre dot, prompt, and a toast area. Light moves from morning to orange evening to blue night with the clock.
- [ ] **Step 6:** In `main.ts`, call `game.advance(dt * GAME_MINUTES_PER_SECOND)` only in modes `walk`, `computer` and `photo`, so time stops in the title, pause and conversations. The mattress is a target that dispatches `sleep`, with a fade to black, and shows a yes/no prompt when the rules warn about a meetup.
- [ ] **Step 7:** Run `npm run dev`. Check by hand: collect the chair and three other finds, fill the shed, try to walk through every wall. Expected: no falling out, no stuck spots, 60 frames a second. Compare a screenshot with the mockup.
- [ ] **Step 8:** Commit: `add backyard, shed and items in the world`

### Task 12: Taking the photo

**Files:**
- Create: `src/world/photo.ts`
- Test: `tests/world/photo.test.ts`

**Interfaces:**
- Produces: `photoScore(s: { offCentre: number; fill: number; hidden: number; light: number }): number`, `photoComment(s): string`, `createPhotoMode(...): { enter(itemId): void; lastPhoto(itemId): { image: string; score: number } | null }`

- [ ] **Step 1: Write the failing tests**

```ts
const good = { offCentre: 0, fill: 0.35, hidden: 0, light: 1 }
it('scores a clear, centred, bright shot 1', () => expect(photoScore(good)).toBeCloseTo(1))
it('scores zero when the item is not in shot', () => expect(photoScore({ ...good, fill: 0 })).toBe(0))
it.each([{ offCentre: 0.9 }, { fill: 0.03 }, { fill: 0.98 }, { hidden: 0.7 }, { light: 0.1 }])
  ('scores under 0.5 for %o', bad => expect(photoScore({ ...good, ...bad })).toBeLessThan(0.5))
it('comments on the worst problem', () => expect(photoComment({ ...good, light: 0.1 })).toMatch(/dark/i))
```

- [ ] **Step 2:** Run them. Expected: FAIL. Implement until PASS. `offCentre` is 0 at the centre and 1 at the edge; `fill` is the share of picture height; `hidden` comes from 9 rays to the item.
- [ ] **Step 3:** With a placed item in view, `F` raises the camera: viewfinder frame, click to shoot, white flash, picture shown for a second with its comment, `F` or right click to leave. Capture at 320x240, JPEG quality 0.7, under 30 KB. Keep one photo per item until its ad closes.
- [ ] **Step 4:** Check by hand that the picture matches what was framed. Commit: `add photo mode`

### Task 13: HustleOS

**Files:**
- Create: `src/computer/windows.ts`, `src/computer/registry.ts`, `src/computer/desktop.tsx`, `src/computer/desktop.css`
- Test: `tests/computer/windows.test.ts`, `tests/computer/desktop.test.tsx`

**Interfaces:**
- Produces:

```ts
type AppDefinition = { id: string; name: string; icon: string; size: { w: number; h: number }
  showIcon: boolean; unlocked(state: Readonly<GameState>): boolean
  mount(root: HTMLElement, ctx: AppContext): () => void }
type AppContext = { game: Pick<Game, 'state' | 'dispatch' | 'on'>; params: Record<string, string>
  os: { open(appId: string, params?: Record<string, string>): void; notify(n: Notice): void
        setTitle(t: string): void; close(): void } }
type Notice = { title: string; text: string; appId?: string; params?: Record<string, string> }
type Win = { id: string; appId: string; x: number; y: number; w: number; h: number; z: number; min: boolean; max: boolean }
// pure: openWin, closeWin, focusWin, moveWin, resizeWin, toggleMin, toggleMax, each (wins, ..., desk) => Win[]
createDesktop(root: HTMLElement, apps: AppDefinition[], game: Game):
  { open(id: string, params?): void; notify(n: Notice): void; badge(): number }
```

- [ ] **Step 1: Write the failing tests**

```ts
it('brings a clicked window to the front')
it('opens an already open app by focusing it, not twice')
it('never lets a title bar be dragged off the desk')          // x, y clamped so 80 px of bar stays reachable
it('restores size and place after maximise then restore')
it('will not resize below 260 x 180')
it('keeps window contents alive while minimised and after closing and reopening the computer')
it('runs an app the desktop has never heard of')              // dummy AppDefinition passed in, icon appears, mounts, unmounts
it('hides locked apps until unlocked() turns true')
it('shows an app that throws on mount as "stopped working" and leaves the others running')
```

- [ ] **Step 2:** Run both files. Expected: FAIL. Implement until PASS. `desktop.tsx` may not import from `computer/apps/`.
- [ ] **Step 3:** Style to the mockup: pink dotted wallpaper, white menu bar (HustleOS, File, Edit, Grind, clock), round icons, dock, cyan title bars, 3 px black borders with hard shadows. Menus hold one or two jokes each and "Shut down". Dragging uses pointer capture; everything works by keyboard focus too. Fits the monitor from 1280x720 up.
- [ ] **Step 4:** Connect to the shed monitor. Notices that arrive while you are away show as a HUD toast ("The computer went ding").
- [ ] **Step 5:** Commit: `add HustleOS desktop`

### Task 14: jijiji

**Files:**
- Create: `src/computer/apps/jijiji/` with `index.tsx`, `Browse.tsx`, `AdPage.tsx`, `PostAd.tsx`, `Messages.tsx`, `MyAds.tsx`, `jijiji.css`
- Test: `tests/computer/jijiji.test.tsx`

**Interfaces:**
- Consumes: all listing, reply and slot actions; `parsePrice`, `marketAds`, `rating`, `lastPhoto(itemId)`
- Produces: `jijiji: AppDefinition`; params `{ view: 'browse' | 'post' | 'messages' | 'mine'; id? }`

- [ ] **Step 1: Write the failing tests**

```ts
it('posts an ad with the photo, tone, title and price')       // dispatch called with exact action
it('shows "Enter a price like 40 or 39.99" for a bad price and does not post')
it('says how to take a photo when the item has none')         // "Put it down somewhere, look at it and press F."
it('shows the refusal reason from the rules')
it('sends a counter-offer and shows the reply when it comes')
it('shows an unread count until the thread is opened')
it('escapes HTML typed into a title')                          // '<img onerror>' appears as text
it('filters browse by search text and category')
```

- [ ] **Step 2:** Run them. Expected: FAIL. Implement until PASS. Posting without a photo is allowed, with score 0.
- [ ] **Step 3:** Make it feel like the real thing: header with logo, search and "Post an ad"; category list; photo grid with price first; ad page with big photo, description, seller and rating; chat with bubbles, "typing…" and quick replies (Accept, Hold firm, Counter, Ignore). Other people's ads can be read but show "Pickup coming soon" until plan 2. At least 25 funny background ads.
- [ ] **Step 4:** Check by hand against the mockup and a real marketplace's layout. Commit: `add jijiji`

### Task 15: Net Worth, Settings, Dignity and the guru

**Files:**
- Create: `src/rules/worth.ts`, `src/computer/apps/networth/index.tsx`, `src/computer/apps/settings/index.tsx`, `src/computer/apps/dignity/index.tsx`, `src/computer/apps/guru/index.tsx`, `src/content/guru.ts`
- Test: `tests/rules/worth.test.ts`, `tests/computer/smallApps.test.tsx`

**Interfaces:**
- Produces: `netWorth(state): { cash: Cents; stock: Cents; total: Cents }`, `nextPopup(state): GuruAd | null`
- Produces settings store: `{ music: number; effects: number; mouseSpeed: number; quality: 'low'|'medium'|'high' }`, saved apart from the game at `the-shed/settings`

- [ ] **Step 1: Write the failing tests**

```ts
it('counts stock at what you paid, so free finds are worth $0')
it('adds one graph point per day')
it('shows progress to the $3,000 apartment, capped at 100%')
it('shows the first guru pop-up after the first sale, then at most one per game day')
it('asks before New game and does nothing on Cancel')
it('imports a valid file and rejects a broken one with a message, keeping the current game')
```

- [ ] **Step 2:** Run them. Expected: FAIL. Implement until PASS. Clout, stuff and rent lines arrive with their systems in later plans; do not show empty ones. Quality changes the renderer, mouse speed changes looking, effects volume feeds `sound` in Task 16. No music control until there is music. After the first sale, Net Worth opens by itself the next time you sit at the computer, just before the first pop-up.
- [ ] **Step 3:** Write 8 Chad Grindwell ads. The first is "I made $9,412 while you read this". Pop-ups open as windows that must be closed. "Enrol for $997" replies "Your card was declined. That is lesson one."; buying it arrives in plan 4. Dignity opens to "This folder is empty."
- [ ] **Step 4:** Commit: `add Net Worth, Settings, Dignity and guru pop-ups`

### Task 16: Buyers in the yard

**Files:**
- Create: `src/world/buyers.ts`, `src/ui/conversation.tsx`, `src/ui/burst.ts`, `src/ui/sound.ts`
- Modify: `src/world/yard.ts`, `src/main.ts`
- Test: `tests/ui/conversation.test.tsx`

**Interfaces:**
- Consumes: meetup events and actions, `buildPerson`
- Produces: `lookFrom(seed: number): PersonLook`, `showBurst(text: string): void`, `sound: { click(); kaching(); fail(); ding(); mumble(seed: number, text: string); setVolume(v: number) }`

- [ ] **Step 1: Write the failing tests**

```ts
it('shows the line and two or three choices, usable with keys 1 to 3')
it('sends one answer per line even when clicked twice')
it('returns to walking when the conversation ends')
```

- [ ] **Step 2:** Run them. Expected: FAIL. Implement until PASS.
- [ ] **Step 3:** On `buyerArriving` show a toast. On arrival the buyer walks in from the street, bobbing, to a spot by the shed, turns to face you and waits. `E` talks: speech bubble over their head, choices below. They look at the item, then leave carrying it on a sale.
- [ ] **Step 4:** On `sold`: "KA-CHING" burst, till sound, cash counts up, buyer waves. On a caught lie or a refusal: "NO SALE" and they storm off. On a miss: "TOO LATE". All sounds are made in code with Web Audio, start only after the first click, and follow the effects volume.
- [ ] **Step 5:** Reload during each meetup state. Expected: the buyer is back where the state says, with no double payment. Commit: `add face-to-face buyers`

### Task 17: The first ten minutes, end to end

**Files:**
- Create: `src/ui/title.tsx`, `src/content/notes.ts`, `tests/e2e/first-sale.spec.ts`, `playwright.config.ts`, `CREDITS.md`, `docs/playtest-1.md`
- Modify: `src/main.ts`

**Interfaces:**
- Produces: `objective(state): string`, `window.__shed` in development builds only: `{ game, skip(minutes), look(targetId) }`

- [ ] **Step 1:** Title screen: the shed at dawn, with Play, Continue (only with a save) and Settings. It shows a line when saving is unavailable or the old save was unreadable. Play with an existing save asks first.
- [ ] **Step 2: Write the failing test for `objective`**, in this order: "Get the free chair from the curb", "Take a photo of it (F)", "List it on jijiji", "Wait for a reply", "Agree a price", "Meet your buyer", then "Save $3,000 for an apartment". Run, implement, run. Expected: PASS.
- [ ] **Step 3:** Dad's sticky note on the monitor, readable with `E`: "Free chair at the curb. Rent is due Friday. Love, Dad". Three follow-up texts from Mom and Dad across days 1 to 3. Rent itself starts in plan 2, so Friday's text is "Forget rent this week. Your mother feels bad."
- [ ] **Step 4:** End-to-end test in Chromium and Firefox, run in parallel: start, collect the chair, photograph, post at $20, accept, book, sell, check cash rose by the agreed price, sleep, reload, Continue, check cash and day are unchanged. It uses `__shed.skip` and `__shed.look` for travel and waiting, real clicks for the computer. Run `npm run e2e`. Expected: PASS in under a minute with no console errors.
- [ ] **Step 5:** Run in parallel: `npm test`, `npx tsc --noEmit`, `npm run e2e`. Then `npm run build && npm run zip`. Expected: all pass; record the zip size and the time to playable on a throttled 20 Mbps connection (target 10 s).
- [ ] **Step 6:** Play a fresh game by hand for three game days, without `__shed`. First sale under 5 real minutes. Fix what breaks.
- [ ] **Step 7:** Commit: `complete the first sale from title to save`
- [ ] **Step 8: Stop and ask the user to play it.** `docs/playtest-1.md` asks: Did you laugh, and where? What was boring? Was anything confusing before the first sale? Is haggling fun the third time? Does a day feel too short or long? Their answers shape plan 2.
