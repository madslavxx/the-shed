import { render } from 'preact'
import { PerspectiveCamera, Quaternion, Scene, Vector3 } from 'three'
import { createComputerScreen } from '../computer/screen'
import { createLoop } from '../platform/loop'
import { Pause } from '../ui/pause'
import { createCameraMove } from '../world/cameraMove'
import { createInput } from '../world/input'
import { createLights } from '../world/lights'
import { C } from '../world/palette'
import { EYE, stepPlayer, turnPlayer } from '../world/player'
import { createComicRenderer } from '../world/renderer'
import { Parts } from '../world/toon'

/** Walk up to a desk, use a page on the computer, and leave again. */
export function switchProof(canvas: HTMLCanvasElement, ui: HTMLElement) {
  const r = createComicRenderer(canvas)
  const scene = new Scene()
  const camera = new PerspectiveCamera(65, 1, 0.05, 100)
  const { sun, fill } = createLights()
  scene.add(sun, fill, new Parts()
    .box(6, 0.1, 6, C.wood2, [0, -0.05, 0]).box(6, 3, 0.1, C.wood, [0, 1.5, -3]).box(6, 3, 0.1, C.wood, [0, 1.5, 3])
    .box(0.1, 3, 6, C.fence, [-3, 1.5, 0]).box(0.1, 3, 6, C.fence, [3, 1.5, 0])
    .box(1.6, 0.08, 0.7, C.card, [0, 0.8, -2.5]).box(0.7, 0.5, 0.08, '#efe6cf', [0, 1.15, -2.6]).box(0.6, 0.4, 0.02, C.glass, [0, 1.15, -2.55])
    .build())
  const walls = [
    { minX: -3, maxX: 3, minZ: -3.2, maxZ: -2.15 }, { minX: -3, maxX: 3, minZ: 2.95, maxZ: 3.2 },
    { minX: -3.2, maxX: -2.95, minZ: -3, maxZ: 3 }, { minX: 2.95, maxX: 3.2, minZ: -3, maxZ: 3 },
  ]
  const input = createInput(canvas)
  const move = createCameraMove(camera)
  const layer = ui.appendChild(document.createElement('div'))
  const note = ui.appendChild(document.createElement('div'))
  note.className = 'label'
  note.style.cssText = 'position:absolute;left:16px;top:16px'
  const screen = createComputerScreen(ui)
  const page = document.createElement('div')
  page.style.cssText = 'height:100%;overflow:auto;background:#fff;padding:20px;box-sizing:border-box'
  page.innerHTML = '<label>Type here: <input id="field"></label><button id="off">Shut down</button>' + Array.from({ length: 80 }, (_, i) => `<p>Line ${i + 1}</p>`).join('')

  let me = { x: 0, z: 1, yaw: 0, pitch: 0 }
  const back = { p: new Vector3(), q: new Quaternion() }
  const enter = async () => {
    if (input.mode !== 'walk' || Math.hypot(me.x, me.z + 2.5) > 1.6) return
    back.p.copy(camera.position); back.q.copy(camera.quaternion)
    input.setMode('computer')
    await move.to(new Vector3(0, 1.15, -2.0), new Vector3(0, 1.15, -2.6))
    await screen.open(page)
  }
  const leave = async () => {
    if (input.mode !== 'computer' || move.active) return
    void screen.close()
    await move.to(back.p, back.q, 0.35)
    input.setMode('walk')
  }
  input.onPress('KeyE', () => void enter())
  window.addEventListener('keydown', e => { if (e.code === 'Escape') void leave() })
  page.querySelector('#off')!.addEventListener('click', () => void leave())
  const draw = (mode = input.mode) => render(
    mode === 'paused' ? <Pause onResume={() => input.setMode('walk')} />
      : mode === 'title' ? <div class="cover"><button class="btn" onClick={() => input.setMode('walk')}>Start</button></div> : null, layer)
  input.onMode(draw)
  draw()
  const resize = () => { r.resize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix() }
  addEventListener('resize', resize); resize()
  createLoop(dt => {
    if (input.mode === 'walk') {
      me = turnPlayer(stepPlayer(me, input.move(), dt, walls), input.takeLook())
      camera.position.set(me.x, EYE, me.z)
      camera.rotation.set(me.pitch, me.yaw, 0, 'YXZ')
    }
    move.step(dt)
    note.textContent = `mode ${input.mode} | mouse ${input.locked ? 'held' : input.dragLook ? 'drag to look' : 'free'} | x ${me.x.toFixed(2)} z ${me.z.toFixed(2)} | walk to the desk, press E`
    r.render(scene, camera)
  }).start()
}
