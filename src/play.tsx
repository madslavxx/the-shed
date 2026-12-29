import { render, type VNode } from 'preact'
import { type Mesh, PerspectiveCamera, Quaternion, Scene, Vector3 } from 'three'
import { itemType } from './content/itemTypes'
import { T } from './content/tuning'
import { createLoop } from './platform/loop'
import { clockOf } from './rules/clock'
import { Game, newGame } from './rules/game'
import type { Item } from './rules/types'
import { Dialog } from './ui/dialog'
import { createHud } from './ui/hud'
import { Pause } from './ui/pause'
import { createInput } from './world/input'
import { pickTarget, type Target } from './world/interact'
import { findSpot, inShed, SPAWN } from './world/layout'
import { buildItem } from './world/models/items'
import { EYE, type PlayerState, stepPlayer, turnPlayer } from './world/player'
import { createComicRenderer } from './world/renderer'
import { createYard, radiusOf } from './world/yard'

const wait = (seconds: number) => new Promise<void>(done => setTimeout(done, seconds * 1000))

export function play(canvas: HTMLCanvasElement, ui: HTMLElement) {
  const game = new Game(newGame((Math.random() * 2 ** 31) | 0))
  const comic = createComicRenderer(canvas)
  const scene = new Scene()
  const camera = new PerspectiveCamera(68, 1, 0.06, 400)
  scene.add(camera)
  const input = createInput(canvas)
  const hud = createHud(ui)
  const layer = ui.appendChild(document.createElement('div'))
  const cover = ui.appendChild(Object.assign(document.createElement('div'), { className: 'fade' }))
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
    computer: () => hud.toast('It is still booting.'),
    bed: () => sleep(),
    note: () => ask('Free chair at the curb. Rent is due Friday.\n\nLove, Dad', 'OK', undefined, undefined, true),
    item: pickUp,
  })
  game.on(e => {
    if (e.type === 'itemMoved' || e.type === 'sold') showHeld()
    if (e.type === 'dayStarted' && e.passedOut) void fadeAnd('You fell asleep where you stood', wakeAt)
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
    if (mode === 'paused') show(<Pause onResume={() => { show(null); input.setMode('walk') }} />)
  })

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
        me = turnPlayer(stepPlayer(me, bulky ? { ...move, run: false } : move, dt, yard.walls, bulky ? 0.5 : 1), look)
        walked += Math.hypot(me.x - before.x, me.z - before.z)
      }
      camera.position.set(me.x, EYE + Math.sin(walked * 4.4) * 0.022, me.z)
      camera.rotation.set(me.pitch, me.yaw, 0, 'YXZ')
      camera.updateMatrixWorld()
      if (held) held.model.quaternion.slerp(sway.setFromAxisAngle(new Vector3(0, 1, 0), 0.45 + Math.sin(walked * 2.2) * 0.05), 0.2)
    }
    target = mode === 'walk' && !busy ? pickTarget(camera, yard.targets()) : null
    yard.update(camera.position)

    const clock = clockOf(s.now)
    const pockets = s.items.filter(i => i.where.at === 'pockets').length
    const targetIsItem = !!target && s.items.some(i => i.id === target!.id)
    hud.set({
      show: mode === 'walk' || mode === 'talk', cash: s.cash, time: `${clock.weekday.slice(0, 3)} ${clock.label}`, dot: mode === 'walk',
      prompt: mode !== 'walk' || busy ? '' : target && !(item && targetIsItem) ? target.prompt : item ? `[E] Put down ${itemType(item.typeId).name}` : '',
      pockets: pockets ? `Pockets ${pockets}/${T.POCKETS}  [Q] take out` : '',
      hint: mode === 'walk' && input.dragLook ? 'Drag to look around, or click to hold the mouse' : '',
    })
    comic.render(scene, camera)
  }).start()

  show(<div class="cover"><button class="btn" onClick={() => { show(null); input.setMode('walk') }}>Play</button></div>)

  return { game, input, camera, yard, place(p: Partial<PlayerState>) { me = { ...me, ...p } } }
}
