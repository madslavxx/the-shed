import { render, type VNode } from 'preact'
import { Box3, type Mesh, PerspectiveCamera, Quaternion, Scene, Vector3 } from 'three'
import { createApps } from './computer/apps'
import { createDesktop } from './computer/desktop'
import { createComputerScreen } from './computer/screen'
import { itemType } from './content/itemTypes'
import { DAD_NOTE } from './content/notes'
import { T } from './content/tuning'
import { createLoop } from './platform/loop'
import { createSettings } from './platform/settings'
import { createStorage } from './platform/storage'
import { clockOf } from './rules/clock'
import { Game, newGame } from './rules/game'
import { powerOff } from './rules/debt'
import { dealOf } from './rules/meetups'
import { dueNote, goal } from './rules/objective'
import type { Action, Item } from './rules/types'
import { nextPopup } from './rules/worth'
import { createBuyerNews } from './ui/buyerNews'
import { showBurst } from './ui/burst'
import { createConversation } from './ui/conversation'
import { Dialog } from './ui/dialog'
import { driveway, type Talk, townTalk } from './ui/townTalk'
import { createHud } from './ui/hud'
import { Pause } from './ui/pause'
import { createPhone } from './ui/phone'
import { sound } from './ui/sound'
import { Title } from './ui/title'
import { Viewfinder } from './ui/viewfinder'
import { createBuyers } from './world/buyers'
import { createCameraMove } from './world/cameraMove'
import { createFolk } from './world/folk'
import { createInput } from './world/input'
import { pickTarget, type Target } from './world/interact'
import { cartonSpot, findSpot, inShed, SPAWN } from './world/layout'
import { buildItem } from './world/models/items'
import { createItemPictures } from './world/itemPictures'
import { createPhotos, PHOTO_FOV } from './world/photo'
import { lightAt } from './world/daylight'
import { EYE, type PlayerState, stepPlayer, turnPlayer } from './world/player'
import { createComicRenderer } from './world/renderer'
import { createBike } from './world/riding'
import { createTown } from './world/town'
import { onStreet, placeAt, shopById, wayTo } from './world/townMap'
import { createYard, radiusOf } from './world/yard'

const FOV = 68
const wait = (seconds: number) => new Promise<void>(done => setTimeout(done, seconds * 1000))

export function play(canvas: HTMLCanvasElement, ui: HTMLElement) {
  const storage = createStorage()
  const settings = createSettings()
  const fresh = () => newGame((Math.random() * 2 ** 31) | 0)
  const saved = storage.load()
  // Behind the title it is just after dawn. Playing swaps in a real game.
  const game = new Game({ ...fresh(), now: 385 })
  const comic = createComicRenderer(canvas)
  const scene = new Scene()
  const camera = new PerspectiveCamera(FOV, 1, 0.06, 400)
  scene.add(camera)
  const input = createInput(canvas)
  const hud = createHud(ui)
  const layer = ui.appendChild(document.createElement('div'))
  const cover = ui.appendChild(Object.assign(document.createElement('div'), { className: 'fade' }))
  /** False until a game is chosen on the title screen, so the title never overwrites a save. */
  let playing = false
  let warned = false
  const cannotSave = () => hud.toast('The game could not be saved. Export it to a file from Settings on the computer.', 12)
  /** False if the browser would not take it. Says so once, not every minute. */
  const save = (): boolean => {
    if (!playing) return false
    bike.park()
    const kept = storage.save(game.state)
    if (!kept && !warned) cannotSave()
    warned = !kept
    return kept
  }
  let me: PlayerState = { ...SPAWN }
  let walked = 0
  let busy = false
  /** Where you are, so its name comes up once when you get there. */
  let place: string | null = 'Home'
  let arrived = ''
  let arrivedFor = 0
  let purse = 0

  // ---- Boxes in front of the world
  const show = (v: VNode | null) => render(v, layer)
  const ask = (text: string, yes: string, no: string | undefined, onYes?: () => void, paper = false) => {
    input.setMode('talk')
    const close = () => { show(null); input.setMode('walk') }
    show(<Dialog paper={paper} yes={yes} no={no} onYes={() => { close(); onYes?.() }} onNo={close}>{text}</Dialog>)
  }

  const fadeAnd = async (text: string, during: () => void) => {
    busy = true
    cover.textContent = text
    cover.classList.add('on')
    await wait(0.5)
    during()
    await wait(1.1)
    cover.classList.remove('on')
    busy = false
  }

  // ---- Things in your hands
  let pocketPick: string | null = null
  let held: { id: string; model: Mesh } | null = null
  const heldItem = (): Item | undefined => {
    const inHands = game.state.items.find(i => i.where.at === 'hands')
    if (inHands) return inHands
    const picked = game.state.items.find(i => i.id === pocketPick && i.where.at === 'pockets')
    if (!picked) pocketPick = null
    return picked
  }
  const showHeld = () => {
    const item = heldItem()
    if (item?.id === held?.id) return
    if (held) { camera.remove(held.model); held.model.geometry.dispose(); held = null }
    if (!item) return
    const model = buildItem(itemType(item.typeId).model)
    const { size } = itemType(item.typeId)
    const scale = size === 'bulky' ? 0.62 : size === 'medium' ? 0.6 : 0.75
    model.scale.setScalar(scale)
    model.position.set(size === 'bulky' ? 0.12 : 0.3, size === 'small' ? -0.36 : -0.62, size === 'bulky' ? -0.95 : -0.72)
    model.rotation.set(0.1, 0.45, 0)
    camera.add(model)
    held = { id: item.id, model }
  }
  const look = new Vector3()
  const putDown = (item: Item) => {
    camera.getWorldDirection(look)
    const spot = findSpot(camera.position, look, radiusOf(item), yard.placed())
    if (!spot) { hud.toast('No room there.'); return }
    const result = game.dispatch({ type: 'putDown', itemId: item.id, zone: inShed(spot.x, spot.z) ? 'shed' : 'yard', ...spot, yaw: me.yaw })
    if (!result.ok) hud.toast(result.reason)
  }
  const pickUp = (item: Item) => {
    const result = game.dispatch({ type: 'pickUp', itemId: item.id })
    if (!result.ok) hud.toast(result.reason)
  }

  // ---- Sleeping
  const wakeAt = () => { me = { ...SPAWN } }
  const wakeUp = async (text: string) => { await fadeAnd(text, wakeAt); news.awake() }
  const sleep = (force = false) => {
    const { now } = game.state
    const result = game.state.now % 1440 >= T.SLEEP_FROM || now % 1440 < T.PASS_OUT
    if (result && !force) {
      // Ask the rules before the screen goes dark.
      const probe = game.dispatch({ type: 'sleep' })
      if (!probe.ok) { ask(probe.reason, 'Sleep', 'Stay up', () => sleep(true)); return }
      void wakeUp(`Day ${clockOf(game.state.now).day}`)
      return
    }
    const forced = game.dispatch({ type: 'sleep', force })
    if (!forced.ok) hud.toast(forced.reason)
    else void wakeUp(`Day ${clockOf(game.state.now).day}`)
  }

  const yard = createYard(scene, game, {
    computer: () => { void sitDown() },
    bed: () => sleep(),
    note: () => ask(DAD_NOTE, 'OK', undefined, undefined, true),
    item: pickUp,
    box: id => {
      const spot = cartonSpot(yard.placed())
      if (!spot) { hud.toast('There is no floor left in the shed. Move something.'); return }
      tryTo({ type: 'openBox', deliveryId: id, ...spot, yaw: (spot.x > 0 ? -1 : 1) * 0.12 })
    },
    crate: id => { tryTo({ type: 'takeOut', crateId: id }) },
  })
  const town = createTown(scene, game, {
    buy: index => { const r = game.dispatch({ type: 'buyThrift', index }); if (!r.ok) hud.toast(r.reason); else sound.kaching() },
    inspect: id => { const t = driveway(game, id); if (t) chat('In the driveway', t) },
  })
  const getOn = () => {
    if (game.state.items.some(i => i.where.at === 'hands')) { hud.toast('Your hands are full. Strap it on or put it down.'); return }
    pocketPick = null
    showHeld()
    bike.mount()
    if (bike.riding) me = { ...me, x: bike.riding.x, z: bike.riding.z, yaw: bike.riding.yaw, pitch: -0.12 }
  }
  const getOff = () => { me = { ...me, ...bike.dismount() } }
  const tryTo = (action: Action) => { const r = game.dispatch(action); if (!r.ok) hud.toast(r.reason); return r.ok }
  const bike = createBike(scene, game, {
    ride: getOn,
    strap: () => { tryTo({ type: 'strap' }) },
    take: () => { tryTo({ type: 'unstrap' }) },
  })
  game.on(e => {
    // Money moved: a purchase, a parcel, a debt. Worth keeping straight away.
    if (e.type === 'loaded') purse = game.state.cash
    else if (e.type === 'changed' && purse !== game.state.cash) { purse = game.state.cash; save() }
    if (e.type === 'loaded') {
      if (held) { camera.remove(held.model); held.model.geometry.dispose(); held = null }
      pocketPick = null
      photos.clear()
      wakeAt()
      place = 'Home'
      arrived = ''
    }
    if (e.type === 'itemMoved' || e.type === 'sold' || e.type === 'loaded') showHeld()
    if (e.type === 'sold' || e.type === 'dayStarted' || ((e.type === 'storePaid' || e.type === 'charged' || e.type === 'complaint') && !game.sleeping)) save()
    if (e.type === 'sold') photos.forget(e.itemId)
    if (e.type === 'dayStarted' && e.passedOut) void passOut()
  })

  // ---- Buyers in the yard
  const move = createCameraMove(camera)
  const face = new Vector3()
  const buyers = createBuyers(scene, game, { talk: id => talkTo(id) })
  const conversation = createConversation(ui, game, {
    ended: () => { if (input.mode === 'talk') input.setMode('walk') },
    refused: reason => hud.toast(reason),
  })
  const mumble = (id: string) => { const d = dealOf(game.state, id); if (d) sound.mumble(d.t.buyer.look, d.m.line) }
  const talkTo = (id: string) => {
    if (!conversation.open(id)) return
    mumble(id)
    input.setMode('talk')
    lookAt(buyers.face(id))
  }
  /** Look them in the eye, and still be looking there afterwards. */
  const lookAt = (eyes: Vector3 | null) => {
    if (!eyes) return
    face.copy(eyes)
    const dx = face.x - me.x
    const dz = face.z - me.z
    if (Math.hypot(dx, dz) < 0.1) return
    me = { ...me, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(face.y - EYE, Math.hypot(dx, dz)) }
    void move.to(camera.position, face, 0.3)
  }
  // ---- The phone
  const phone = createPhone(ui, game, { closed: () => { if (input.mode === 'phone') input.setMode('walk') } })
  input.onPress('Tab', () => { if (!busy && input.mode === 'walk') { input.setMode('phone'); phone.open() } })

  // ---- Everyone else in town
  let talkingTo: string | null = null
  const chat = (name: string, t: Talk) => {
    input.setMode('talk')
    conversation.say(name, t.line, t.options.map(([label, act]): [string, () => void] => [label, () => { const next = act(); if (next) chat(name, next) }]))
  }
  const folk = createFolk(scene, game, {
    talk: f => {
      talkingTo = f.id
      const t = townTalk(game, f.who, heldItem()?.id, 0, f.id)
      sound.mumble(f.look, t.line)
      chat(f.name, t)
      lookAt(folk.face(f.id))
    },
  })
  /** After loading: back into the conversation you were having, if any. */
  const resume = () => {
    const talking = game.state.meetups.find(m => m.state === 'talking')
    if (!talking) return
    const at = buyers.face(talking.id)
    if (at) { me = { ...me, x: at.x, z: at.z - 1.7 }; camera.position.set(me.x, EYE, me.z) }
    talkTo(talking.id)
  }
  /** Tells you something wherever you happen to be looking. */
  const tell = (title: string, text: string, seconds = 6) => {
    if (settled) desktop.notify({ title, text })
    else hud.toast(`${title} ${text}${input.mode === 'walk' ? ' [Tab] Phone' : ''}`, seconds)
    sound.ding()
  }
  game.on(e => {
    if (e.type === 'buyerSaid') { if (input.mode === 'talk') mumble(e.meetupId) }
    else if (e.type === 'sold') { showBurst('KA-CHING!'); sound.kaching() }
    else if (e.type === 'boxOpened') { if (e.average < 0.4) { showBurst('OH NO!', 'bad'); sound.fail() } else { showBurst('FRESH JUNK!'); sound.pop() } }
    else if (e.type === 'meetupFailed') { showBurst('NO SALE!', 'bad'); sound.fail() }
  })

  const news = createBuyerNews(game, { tell, late: () => { showBurst('TOO LATE!', 'bad'); sound.fail() } })

  // ---- The camera
  const photos = createPhotos(comic, scene)
  const kindOf = (i: Item) => `${i.typeId}/${i.condition}`
  let subject: string | null = null
  let shot: { image: string; comment: string; n: number } | null = null
  let shotGone: ReturnType<typeof setTimeout> | undefined
  const placedThing = (reach: number) => pickTarget(camera, yard.targets()
    .filter(t => game.state.items.some(i => i.id === t.id && i.where.at === 'placed')).map(t => ({ ...t, reach })))
  const drawFinder = () => show(<Viewfinder shot={shot} drag={input.dragLook} />)
  const lens = (fov: number) => { camera.fov = fov; camera.updateProjectionMatrix() }
  const raiseCamera = () => {
    const thing = placedThing(6)
    if (!thing) { hud.toast(heldItem() ? 'Put it down first. You need both hands.' : 'Put something down and look at it first.'); return }
    subject = thing.id
    shot = null
    if (held) held.model.visible = false
    lens(PHOTO_FOV)
    input.setMode('photo')
    drawFinder()
  }
  const lowerCamera = (next: 'walk' | null) => {
    lens(FOV)
    if (held) held.model.visible = true
    show(null)
    if (next) input.setMode(next)
  }
  const shoot = () => {
    if (input.mode !== 'photo') return
    const id = placedThing(6)?.id ?? subject
    const item = game.state.items.find(i => i.id === id)
    const model = item && yard.model(item.id)
    if (!item || !model || item.where.at !== 'placed') return
    const taken = photos.shoot(camera, { id: item.id, model, kind: kindOf(item) }, lightAt(clockOf(game.state.now).minuteOfDay, item.where.zone === 'shed'))
    if (taken.score > 0) game.dispatch({ type: 'flag', name: 'firstPhoto' })
    sound.shutter()
    shot = { image: taken.image, comment: taken.comment, n: (shot?.n ?? 0) + 1 }
    drawFinder()
    clearTimeout(shotGone)
    shotGone = setTimeout(() => { shot = null; if (input.mode === 'photo') drawFinder() }, 1700)
  }
  input.onPress('KeyF', () => {
    if (busy) return
    if (bike.riding) { if (input.mode === 'walk') sound.bell(); return }
    if (input.mode === 'photo') lowerCamera('walk')
    else if (input.mode === 'walk') raiseCamera()
  })
  input.onPress('Space', shoot)
  canvas.addEventListener('mousedown', e => {
    if (e.button === 2 && input.mode === 'photo') lowerCamera('walk')
    else if (e.button === 0 && input.locked) shoot()
  })
  canvas.addEventListener('contextmenu', e => e.preventDefault())

  // ---- The computer
  const screen = createComputerScreen(ui)
  const glass = Object.assign(document.createElement('div'), { className: 'glass-root' })
  const desktop = createDesktop(glass, createApps({
    lastPhoto: id => { const i = game.state.items.find(x => x.id === id); return photos.lastPhoto(id, i && kindOf(i)) }, pictureOf: createItemPictures(comic), settings, saving: () => storage.works,
    newGame: () => { void startOver() },
    loaded: s => { game.load(s); save(); void standUp().then(resume) },
  }), game, {
    shutDown: () => { void standUp() },
    away: n => { hud.toast(`The computer went ding. ${n.title}`, 6); sound.ding() },
  })
  const seat = { at: new Vector3(), look: new Quaternion() }
  let sitting = false
  let settled = false
  const sitDown = async () => {
    if (sitting || busy) return
    if (powerOff(game.state)) { hud.toast('The cord is unplugged at the house. Pay your parents, or come back at 8.'); return }
    sitting = true
    seat.at.copy(camera.position); seat.look.copy(camera.quaternion)
    if (held) held.model.visible = false
    input.setMode('computer')
    const front = yard.monitor.getWorldPosition(new Vector3()).add(new Vector3(0, 0.36, 0))
    await move.to(front.clone().add(new Vector3(0, 0, 0.5)), front)
    await screen.open(glass)
    desktop.setVisible(true)
    settled = true
    const { state } = game
    if (state.stats.sold && !state.flags.sawWorth) {
      game.dispatch({ type: 'flag', name: 'sawWorth' })
      desktop.open('networth')
    }
    const popup = nextPopup(state)
    if (popup) setTimeout(() => {
      if (!settled) return
      game.dispatch({ type: 'flag', name: popup.flag })
      desktop.open('guru', { ad: String(popup.index) })
    }, 1600)
  }
  const standUp = async () => {
    if (!settled || move.active || input.mode !== 'computer') return
    settled = false
    desktop.setVisible(false)
    void screen.close()
    await move.to(seat.at, seat.look, 0.35)
    if (held) held.model.visible = true
    sitting = false
    input.setMode('walk')
  }
  const startOver = async () => {
    await standUp()
    await fadeAnd('Day 1', () => { desktop.closeAll(); game.load(fresh()); save() })
  }
  window.addEventListener('keydown', e => {
    if (e.code !== 'Escape' || input.mode !== 'computer') return
    // The first Esc in a text field only leaves the field.
    const field = document.activeElement
    if (field instanceof HTMLElement && field.matches('input, textarea') && glass.contains(field)) field.blur()
    else void standUp()
  })

  // ---- Keys
  let target: Target | null = null
  const targetsNow = () => [...yard.targets(), ...town.targets(), ...bike.targets(), ...buyers.targets(), ...folk.targets()]
  const frozen = () => busy || input.mode !== 'walk'
  input.onPress('KeyE', () => {
    if (frozen()) return
    if (bike.riding) { getOff(); return }
    const item = heldItem()
    const isItem = target && game.state.items.some(i => i.id === target!.id)
    if (target && !(item && isItem)) target.use()
    else if (item) putDown(item)
  })
  input.onPress('KeyQ', () => {
    if (frozen() || bike.riding || game.state.items.some(i => i.where.at === 'hands')) return
    const list = [null, ...game.state.items.filter(i => i.where.at === 'pockets').map(i => i.id)]
    pocketPick = list[(list.indexOf(pocketPick) + 1) % list.length]!
    showHeld()
  })
  input.onMode(mode => {
    if (mode === 'paused') lowerCamera(null)
    if (mode === 'paused') show(<Pause settings={settings} onQuit={storage.works ? () => { if (save()) location.reload(); else cannotSave() } : undefined} onResume={() => { show(null); input.setMode('walk') }} />)
  })

  const passOut = async () => {
    if (input.mode === 'photo') lowerCamera('walk')
    phone.close()
    await standUp()
    await wakeUp('You fell asleep where you stood')
  }

  // ---- Saving and preferences
  setInterval(save, 60_000)
  window.addEventListener('pagehide', save)
  document.addEventListener('visibilitychange', () => { if (document.hidden) save() })
  const prefer = () => { comic.setQuality(settings.get().quality); sound.setVolume(settings.get().effects) }
  settings.on(prefer)
  prefer()

  for (const type of ['pointerdown', 'keydown'] as const) window.addEventListener(type, () => sound.wake(), true)
  ui.addEventListener('click', e => { if ((e.target as Element).closest('button')) sound.click() })

  // ---- Every frame
  const resize = () => { comic.resize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix() }
  addEventListener('resize', resize)
  resize()
  const sway = new Quaternion()
  createLoop(dt => {
    const { mode } = input
    if (!busy && (mode === 'walk' || mode === 'computer' || mode === 'photo' || mode === 'phone')) game.advance(dt * T.GAME_MINUTES_PER_SECOND)
    const s = game.state
    const item = heldItem()
    if (mode === 'walk' || mode === 'photo') {
      const look = input.takeLook()
      if (!busy) {
        const bulky = !!item && itemType(item.typeId).size === 'bulky'
        const move = input.move()
        const before = me
        const walls = [...yard.walls, ...town.walls(me), ...buyers.walls(), ...folk.walls(), ...bike.walls()]
        me = turnPlayer(me, look, settings.get().mouseSpeed)
        if (bike.riding) {
          const from = bike.riding.yaw
          bike.step(move, dt, walls, me.yaw)
          // Your head turns with the handlebars.
          me = { ...me, x: bike.riding.x, z: bike.riding.z, yaw: me.yaw + (move.right ? bike.riding.yaw - from : 0) }
        } else me = stepPlayer(me, bulky ? { ...move, run: false } : move, dt, walls, bulky ? 0.5 : 1)
        walked += Math.hypot(me.x - before.x, me.z - before.z)
      }
      const on = bike.riding
      // On the bike you sit over the back wheel, where you can see the handlebars.
      if (on) camera.position.set(me.x + Math.sin(on.yaw) * 0.55, EYE + Math.sin(walked * 1.6) * 0.012, me.z + Math.cos(on.yaw) * 0.55)
      else camera.position.set(me.x, EYE + Math.sin(walked * 4.4) * 0.022, me.z)
      camera.rotation.set(me.pitch, me.yaw, 0, 'YXZ')
      camera.updateMatrixWorld()
      if (held) held.model.quaternion.slerp(sway.setFromAxisAngle(new Vector3(0, 1, 0), 0.45 + Math.sin(walked * 2.2) * 0.05), 0.2)
    }
    // Cut off mid-sentence. Everything on the screen is still there when the power is back.
    if (settled && powerOff(s) && !move.active && mode === 'computer') {
      sound.fail()
      void standUp().then(() => hud.toast('Text from Dad: I need the outlet for dinner. It is yours again at 8, or when the fridge is clear.', 10))
    }
    if (!busy && (mode === 'walk' || mode === 'computer' || mode === 'phone')) {
      const note = dueNote(s)
      if (note) { game.dispatch({ type: 'flag', name: note.flag }); tell(`Text from ${note.from}:`, note.text, 10) }
    }
    move.step(dt)
    if (mode !== 'paused') {
      buyers.update(dt, camera.position, mode === 'talk')
      folk.update(dt, camera.position, { bike: bike.riding, talkingTo: mode === 'talk' ? talkingTo : null })
    }
    target = mode === 'walk' && !busy && !bike.riding ? pickTarget(camera, targetsNow()) : null
    yard.update(camera.position)
    town.update(camera.position)

    if (mode === 'walk') {
      const here = placeAt(me.x, me.z)
      if (here !== place) { place = here; if (here) { arrived = here; arrivedFor = 2.6 } }
      const thrift = shopById('thrift')
      if (!s.flags.sawThrift && me.z > thrift.front + 0.4 && Math.abs(me.x - thrift.x) < thrift.w / 2) game.dispatch({ type: 'flag', name: 'sawThrift' })
      if (arrived && (arrivedFor -= dt) <= 0) arrived = ''
    }
    const next = goal(s)
    const way = mode === 'walk' && next.at && onStreet(me.z) ? wayTo(me, me.yaw, next.at) : null
    const clock = clockOf(s.now)
    const pockets = s.items.filter(i => i.where.at === 'pockets').length
    const targetIsItem = !!target && s.items.some(i => i.id === target!.id)
    hud.set({
      objective: next.text, turn: way ? way.turn : null, metres: way ? way.metres : 0, arrived,
      show: mode === 'walk' || mode === 'talk' || mode === 'phone', cash: s.cash, time: `${clock.weekday.slice(0, 3)} ${clock.label}`, dot: mode === 'walk',
      prompt: mode !== 'walk' || busy ? '' : bike.riding ? '[E] Get off' : target && !(item && targetIsItem) ? target.prompt : item ? `[E] Put down ${itemType(item.typeId).name}` : '',
      pockets: pockets ? `Pockets ${pockets}/${T.POCKETS}  [Q] take out` : '',
      hint: mode !== 'walk' ? '' : bike.riding ? '[F] Ring the bell' : input.dragLook ? 'Drag to look around, or click to hold the mouse' : targetIsItem && !item && s.items.some(i => i.id === target!.id && i.where.at === 'placed') ? '[F] Take a photo' : '',
    })
    comic.render(scene, camera)
  }).start()

  // ---- The title
  const begin = (state: Game['state']) => {
    game.load(state)
    playing = true
    save()
    show(null)
    input.setMode('walk')
    resume()
  }
  camera.position.set(-3.6, 1.7, 8.4)
  camera.lookAt(-1.9, 1.75, 0)
  show(<Title saved={saved} saving={storage.works} problem={storage.loadProblem} settings={settings}
    onPlay={() => begin(fresh())} onContinue={() => { if (saved) begin(saved) }} />)

  return {
    game, input, camera, yard, town, bike, comic, buyers, folk, phone, photos, desktop, storage,
    place(p: Partial<PlayerState>) { me = { ...me, ...p } },
    /** For tests: lets time pass. */
    skip(minutes: number) { game.advance(minutes) },
    /** For tests: stands you in front of something, looking at it. */
    look(id: string): boolean {
      const targets = targetsNow()
      const found = targets.find(t => t.id === id)
      if (!found) return false
      const middle = new Box3().setFromObject(found.object).getCenter(new Vector3())
      const probe = new PerspectiveCamera(FOV, 1, 0.06, 50)
      for (const away of [1.5, 1.2, 1.8, 0.9]) {
        for (let a = 0; a < 16; a++) {
          const x = middle.x + Math.sin((a / 8) * Math.PI) * away
          const z = middle.z + Math.cos((a / 8) * Math.PI) * away
          if (yard.walls.some(w => x > w.minX - 0.35 && x < w.maxX + 0.35 && z > w.minZ - 0.35 && z < w.maxZ + 0.35)) continue
          probe.position.set(x, EYE, z)
          probe.lookAt(middle)
          probe.updateMatrixWorld()
          if (pickTarget(probe, targets)?.id !== id) continue
          me = { x, z, yaw: Math.atan2(x - middle.x, z - middle.z), pitch: Math.atan2(middle.y - EYE, away) }
          return true
        }
      }
      return false
    },
  }
}
