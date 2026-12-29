import { render, type VNode } from 'preact'
import { type Mesh, PerspectiveCamera, Quaternion, Scene, Vector3 } from 'three'
import { createApps } from './computer/apps'
import { createDesktop } from './computer/desktop'
import { createComputerScreen } from './computer/screen'
import { itemType } from './content/itemTypes'
import { T } from './content/tuning'
import { createLoop } from './platform/loop'
import { createSettings } from './platform/settings'
import { createStorage } from './platform/storage'
import { clockOf } from './rules/clock'
import { Game, newGame } from './rules/game'
import type { Item } from './rules/types'
import { nextPopup } from './rules/worth'
import { Dialog } from './ui/dialog'
import { createHud } from './ui/hud'
import { Pause } from './ui/pause'
import { Viewfinder } from './ui/viewfinder'
import { createCameraMove } from './world/cameraMove'
import { createInput } from './world/input'
import { pickTarget, type Target } from './world/interact'
import { findSpot, inShed, SPAWN } from './world/layout'
import { buildItem } from './world/models/items'
import { createItemPictures } from './world/itemPictures'
import { createPhotos, PHOTO_FOV } from './world/photo'
import { lightAt } from './world/daylight'
import { EYE, type PlayerState, stepPlayer, turnPlayer } from './world/player'
import { createComicRenderer } from './world/renderer'
import { createYard, radiusOf } from './world/yard'

const FOV = 68
const wait = (seconds: number) => new Promise<void>(done => setTimeout(done, seconds * 1000))

export function play(canvas: HTMLCanvasElement, ui: HTMLElement) {
  const storage = createStorage()
  const settings = createSettings()
  const fresh = () => newGame((Math.random() * 2 ** 31) | 0)
  const game = new Game(fresh())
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
  const save = () => { if (playing) storage.save(game.state) }
  let me: PlayerState = { ...SPAWN }
  let walked = 0
  let busy = false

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
  const sleep = (force = false) => {
    const { now } = game.state
    const result = game.state.now % 1440 >= T.SLEEP_FROM || now % 1440 < T.PASS_OUT
    if (result && !force) {
      // Ask the rules before the screen goes dark.
      const probe = game.dispatch({ type: 'sleep' })
      if (!probe.ok) { ask(probe.reason, 'Sleep', 'Stay up', () => sleep(true)); return }
      void fadeAnd(`Day ${clockOf(game.state.now).day}`, wakeAt)
      return
    }
    const forced = game.dispatch({ type: 'sleep', force })
    if (!forced.ok) hud.toast(forced.reason)
    else void fadeAnd(`Day ${clockOf(game.state.now).day}`, wakeAt)
  }

  const yard = createYard(scene, game, {
    computer: () => { void sitDown() },
    bed: () => sleep(),
    note: () => ask('Free chair at the curb. Rent is due Friday.\n\nLove, Dad', 'OK', undefined, undefined, true),
    item: pickUp,
  })
  game.on(e => {
    if (e.type === 'loaded') {
      if (held) { camera.remove(held.model); held.model.geometry.dispose(); held = null }
      pocketPick = null
      photos.clear()
      wakeAt()
    }
    if (e.type === 'itemMoved' || e.type === 'sold' || e.type === 'loaded') showHeld()
    if (e.type === 'sold' || e.type === 'dayStarted') save()
    if (e.type === 'sold') photos.forget(e.itemId)
    if (e.type === 'dayStarted' && e.passedOut) void passOut()
  })

  // ---- The camera
  const photos = createPhotos(comic, scene)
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
    const taken = photos.shoot(camera, { id: item.id, model }, lightAt(clockOf(game.state.now).minuteOfDay, item.where.zone === 'shed'))
    if (taken.score > 0) game.dispatch({ type: 'flag', name: 'firstPhoto' })
    shot = { image: taken.image, comment: taken.comment, n: (shot?.n ?? 0) + 1 }
    drawFinder()
    clearTimeout(shotGone)
    shotGone = setTimeout(() => { shot = null; if (input.mode === 'photo') drawFinder() }, 1700)
  }
  input.onPress('KeyF', () => {
    if (busy) return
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
  const move = createCameraMove(camera)
  const desktop = createDesktop(glass, createApps({
    lastPhoto: photos.lastPhoto, pictureOf: createItemPictures(comic), settings, saving: storage.works,
    newGame: () => { void startOver() },
    loaded: s => { game.load(s); save() },
  }), game, {
    shutDown: () => { void standUp() },
    away: n => hud.toast(`The computer went ding. ${n.title}`, 6),
  })
  const seat = { at: new Vector3(), look: new Quaternion() }
  let sitting = false
  let settled = false
  const sitDown = async () => {
    if (sitting || busy) return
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
  const frozen = () => busy || input.mode !== 'walk'
  input.onPress('KeyE', () => {
    if (frozen()) return
    const item = heldItem()
    const isItem = target && game.state.items.some(i => i.id === target!.id)
    if (target && !(item && isItem)) target.use()
    else if (item) putDown(item)
  })
  input.onPress('KeyQ', () => {
    if (frozen() || game.state.items.some(i => i.where.at === 'hands')) return
    const list = [null, ...game.state.items.filter(i => i.where.at === 'pockets').map(i => i.id)]
    pocketPick = list[(list.indexOf(pocketPick) + 1) % list.length]!
    showHeld()
  })
  input.onMode(mode => {
    if (mode === 'paused') lowerCamera(null)
    if (mode === 'paused') show(<Pause onResume={() => { show(null); input.setMode('walk') }} />)
  })

  const passOut = async () => {
    if (input.mode === 'photo') lowerCamera('walk')
    await standUp()
    await fadeAnd('You fell asleep where you stood', wakeAt)
  }

  // ---- Saving and preferences
  setInterval(save, 60_000)
  window.addEventListener('pagehide', save)
  document.addEventListener('visibilitychange', () => { if (document.hidden) save() })
  const prefer = () => { comic.setQuality(settings.get().quality) }
  settings.on(prefer)
  prefer()

  // ---- Every frame
  const resize = () => { comic.resize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix() }
  addEventListener('resize', resize)
  resize()
  const sway = new Quaternion()
  createLoop(dt => {
    const { mode } = input
    if (!busy && (mode === 'walk' || mode === 'computer' || mode === 'photo')) game.advance(dt * T.GAME_MINUTES_PER_SECOND)
    const s = game.state
    const item = heldItem()
    if (mode === 'walk' || mode === 'photo') {
      const look = input.takeLook()
      if (!busy) {
        const bulky = !!item && itemType(item.typeId).size === 'bulky'
        const move = input.move()
        const before = me
        me = turnPlayer(stepPlayer(me, bulky ? { ...move, run: false } : move, dt, yard.walls, bulky ? 0.5 : 1), look, settings.get().mouseSpeed)
        walked += Math.hypot(me.x - before.x, me.z - before.z)
      }
      camera.position.set(me.x, EYE + Math.sin(walked * 4.4) * 0.022, me.z)
      camera.rotation.set(me.pitch, me.yaw, 0, 'YXZ')
      camera.updateMatrixWorld()
      if (held) held.model.quaternion.slerp(sway.setFromAxisAngle(new Vector3(0, 1, 0), 0.45 + Math.sin(walked * 2.2) * 0.05), 0.2)
    }
    move.step(dt)
    target = mode === 'walk' && !busy ? pickTarget(camera, yard.targets()) : null
    yard.update(camera.position)

    const clock = clockOf(s.now)
    const pockets = s.items.filter(i => i.where.at === 'pockets').length
    const targetIsItem = !!target && s.items.some(i => i.id === target!.id)
    hud.set({
      show: mode === 'walk' || mode === 'talk', cash: s.cash, time: `${clock.weekday.slice(0, 3)} ${clock.label}`, dot: mode === 'walk',
      prompt: mode !== 'walk' || busy ? '' : target && !(item && targetIsItem) ? target.prompt : item ? `[E] Put down ${itemType(item.typeId).name}` : '',
      pockets: pockets ? `Pockets ${pockets}/${T.POCKETS}  [Q] take out` : '',
      hint: mode !== 'walk' ? '' : input.dragLook ? 'Drag to look around, or click to hold the mouse' : targetIsItem && !item && s.items.some(i => i.id === target!.id && i.where.at === 'placed') ? '[F] Take a photo' : '',
    })
    comic.render(scene, camera)
  }).start()

  show(<div class="cover"><button class="btn" onClick={() => { playing = true; show(null); input.setMode('walk') }}>Play</button></div>)

  return { game, input, camera, yard, photos, desktop, storage, place(p: Partial<PlayerState>) { me = { ...me, ...p } } }
}
