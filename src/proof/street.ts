import { PerspectiveCamera, PlaneGeometry, Scene } from 'three'
import { createLights } from '../world/lights'
import { buildCar } from '../world/models/car'
import { buildHouse } from '../world/models/house'
import { buildPerson, posePerson } from '../world/models/person'
import { addTree, addTuft } from '../world/models/plants'
import { C } from '../world/palette'
import { createComicRenderer } from '../world/renderer'
import { createSky } from '../world/sky'
import { Parts } from '../world/toon'

/** A whole street with cars and people, used to prove the outlines are fast enough. */
export function streetProof(canvas: HTMLCanvasElement, ui: HTMLElement) {
  const r = createComicRenderer(canvas)
  const scene = new Scene()
  const camera = new PerspectiveCamera(65, 1, 0.1, 400)
  const sky = createSky()
  const { sun, fill } = createLights()
  scene.add(sky.mesh, sun, fill)

  const ground = new Parts()
    .add(new PlaneGeometry(300, 300), C.grass, [0, 0, 0], [-Math.PI / 2, 0, 0])
    .box(160, 0.06, 8, C.road, [0, 0.03, 0])
    .box(160, 0.16, 2, C.kerb, [0, 0.08, 5.2]).box(160, 0.16, 2, C.kerb, [0, 0.08, -5.2])
  for (let x = -76; x < 80; x += 6) ground.box(2.6, 0.02, 0.18, C.trim, [x, 0.07, 0])
  scene.add(ground.build())

  const walls = [C.house, '#cfe8ff', '#ffd1e0', '#d8f5d0', '#ffe0b8']
  const roofs = [C.red, C.roof, C.cyan, C.wood, C.leaf]
  for (let i = 0; i < 20; i++) {
    const side = i % 2 ? 1 : -1
    const h = buildHouse(walls[i % 5]!, roofs[(i * 2) % 5]!)
    h.position.set(-68 + Math.floor(i / 2) * 15, 0, side * 14)
    if (side > 0) h.rotation.y = Math.PI
    scene.add(h)
  }
  const greens = new Parts()
  for (let i = 0; i < 40; i++) addTree(greens, -75 + i * 3.8, (i % 2 ? 1 : -1) * (9 + (i * 7 % 5) * 0.3), 0.8 + (i * 13 % 7) / 14)
  for (let i = 0; i < 120; i++) addTuft(greens, -75 + (i * 37 % 150), (i % 2 ? 1 : -1) * (7 + (i * 11 % 40) / 10), ((i * 5) % 9 - 4) / 9)
  scene.add(greens.build())
  const fence = new Parts()
  for (let i = 0; i < 200; i++) fence.box(0.5, 1.1, 0.07, i % 3 ? C.fence : C.wood, [-60 + i * 0.6, 0.55, i % 2 ? 7.4 : -7.4], [0, 0, ((i * 7) % 5 - 2) * 0.012])
  scene.add(fence.build())
  const paint = [C.red, C.yellow, C.cyan, C.pink, C.purple, C.trim]
  for (let i = 0; i < 6; i++) {
    const car = buildCar(paint[i]!)
    car.position.set(-40 + i * 14, 0.06, i % 2 ? 2.6 : -2.6)
    if (i % 2) car.rotation.y = Math.PI
    scene.add(car)
  }
  const people = Array.from({ length: 12 }, (_, i) => {
    const p = buildPerson({ shirt: paint[(i * 2 + 1) % 6]!, pants: i % 2 ? '#2b3a8f' : C.dark, skin: ['#ffc79a', '#c98a5a', '#8a5a3a'][i % 3]!, hat: (['cap', 'none', 'beanie'] as const)[i % 3]!, hatColor: paint[i % 6]!, hair: C.trunk })
    p.position.set(-45 + i * 7, 0.16, i % 2 ? 5 : -5)
    p.rotation.y = i % 2 ? -Math.PI / 2 : Math.PI / 2
    scene.add(p)
    return p
  })

  const readout = Object.assign(document.createElement('pre'), { id: 'readout' })
  readout.style.cssText = 'position:fixed;left:12px;top:12px;margin:0;padding:10px;background:#fff;border:3px solid #000;font:700 15px monospace'
  ui.append(readout)
  const resize = () => { r.resize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix() }
  addEventListener('resize', resize); resize()

  const info = r.gl.getContext().getExtension('WEBGL_debug_renderer_info')
  const chip = info ? r.gl.getContext().getParameter(info.UNMASKED_RENDERER_WEBGL) : 'unknown'
  const still = new URLSearchParams(location.search).get('at')
  const frames: number[] = []
  let last = 0
  const begin = performance.now()
  const step = (t: number) => {
    requestAnimationFrame(step)
    const s = (t - begin) / 1000
    const along = still !== null ? Number(still) : (s % 20) / 20
    camera.position.set(-55 + along * 90, 1.7, Math.sin(along * 6) * 1.2 + 3.6)
    camera.rotation.set(0, -Math.PI / 2 + 0.25 + Math.sin(along * 9) * 0.35, 0, 'YXZ')
    sky.mesh.position.copy(camera.position)
    people.forEach((p, i) => posePerson(p, s * 1.4 + i, 1))
    r.render(scene, camera)
    if (last && s > 2 && frames.length < 6000 && s < 22) frames.push(t - last)
    last = t
    if (frames.length && Math.floor(t / 500) !== Math.floor((t - 16) / 500)) {
      const sorted = [...frames].sort((a, b) => a - b)
      const avg = frames.reduce((a, b) => a + b, 0) / frames.length
      readout.textContent = `${s < 22 ? 'measuring' : 'DONE'} ${innerWidth}x${innerHeight} @${r.gl.getPixelRatio()}\naverage ${avg.toFixed(1)} ms\nworst 1% ${sorted[Math.floor(sorted.length * 0.99)]!.toFixed(1)} ms\ndraws ${r.gl.info.render.calls}\n${chip}`
    }
  }
  requestAnimationFrame(step)
}
