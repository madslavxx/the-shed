// Looks for surfaces that flicker. Turns the camera by a twentieth of a pixel at a time, and counts the pixels that jump
// between colours three times or more: an ordinary edge passes a pixel once, a flickering surface goes back and forth. Does it with the layers from src/world/layers.ts switched off, then on.
// Needs the dev server. Usage: node scripts/check-flicker.mjs <folder for pictures> [only,these]
import { chromium } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'
const dir = process.argv[2]
mkdirSync(dir, { recursive: true })
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist'] })
const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
p.on('pageerror', e => console.log('ERROR', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('ERROR', m.text()) })
await p.goto('http://127.0.0.1:5199/'); await p.getByRole('button', { name: 'Play', exact: true }).click(); await p.waitForTimeout(800)
await p.evaluate(() => {
  const g = __shed.game, s = g.state
  s.now = 720
  // Four boxes outside and four open cartons inside.
  const d = (id, productId, count) => ({ id, productId, count, paid: 2000, orderedAt: 100, arrivesAt: 500, state: 'outside' })
  s.deliveries.push(d('d1', 'fan', 10), d('d2', 'frog', 5), d('d3', 'earbuds', 10), d('d4', 'phoneCase', 10))
  ;[[-1.2, 0.6], [-0.4, 0.6], [-1.2, 1.4], [-0.4, 1.4]].forEach(([x, z], i) => console.log(JSON.stringify(g.dispatch({ type: 'openBox', deliveryId: `d${i + 1}`, x, z, yaw: 0 }))))
  s.deliveries.push(d('e1', 'fan', 10), d('e2', 'frog', 5), d('e3', 'drone', 5), d('e4', 'chopper', 1))
  g.load(s)
})
await p.waitForTimeout(400)
const boxAt = await p.evaluate(() => (__shed.look('box:e1') ? 'found' : 'no box in sight'))
if (boxAt !== 'found') console.log(boxAt)
const E = -Math.PI / 2
const views = {
  post: [165, 17.5, Math.PI - 0.5, 0.12], postNear: [160, 20.5, Math.PI + 0.3, 0.1], tower: [141, 47, 2.45, 0.9], towerFar: [44, 14, -2.06, 0.25], thrift: [94, 16, Math.PI + 0.4, 0.1], pawn: [143, 16, 0.4, 0.1], thriftIn: [98, 23.6, Math.PI, 0], postIn: [160, 23.8, Math.PI, 0],
  gas: [112, 16, -0.3, 0.1], lot: [186, 17, 0, 0], apartment: [214, 14, Math.PI + 0.3, 0.2], main: [86, 17, E, 0.05], back: [170, 17, -E, 0.05], houses: [30, 16, E, 0], driveway: [46, 14, 0, 0], yard: [-6, -4, Math.PI + 0.6, 0], shed: [0.4, 1.6, 0.2, 0], home: [0, 9, 0, 0],
  boxes: [3.5, 6, 0.4, -0.3], cartons: [0.6, -0.6, 2.42, -0.6],
}
let sum = [0, 0]
const only = process.argv[3]?.split(",")
for (const [name, [x, z, yaw, pitch]] of Object.entries(views)) {
  if (only && !only.includes(name)) continue
  await p.evaluate(at => __shed.place(at), { x, z, yaw, pitch }); await p.waitForTimeout(250)
  const r = await p.evaluate(() => {
    const { comic, camera } = __shed
    let scene = camera; while (scene.parent) scene = scene.parent
    const g = comic.gl.getContext(); const w = g.drawingBufferWidth; const h = g.drawingBufferHeight
    const shoot = () => { comic.render(scene, camera); const px = new Uint8Array(w * h * 4); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px); return px }
    const turn = camera.rotation.y
    const count = () => {
      const hot = new Uint8Array(w * h); let last = null
      for (let i = 0; i < 10; i++) {
        camera.rotation.y = turn + i * 0.00005; camera.updateMatrixWorld()
        const now = shoot()
        if (last) for (let k = 0; k < w * h; k++) if (Math.abs(now[k * 4] - last[k * 4]) + Math.abs(now[k * 4 + 1] - last[k * 4 + 1]) + Math.abs(now[k * 4 + 2] - last[k * 4 + 2]) > 90) hot[k]++
        last = now
      }
      camera.rotation.y = turn; camera.updateMatrixWorld()
      let n = 0; const spots = {}
      hot.forEach((v, k) => { if (v > 2) { n++; const at = `${Math.floor((k % w) / 80) * 80},${Math.floor((h - 1 - Math.floor(k / w)) / 80) * 80}`; spots[at] = (spots[at] ?? 0) + 1 } })
      shoot()
      return { n, where: Object.entries(spots).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([at, c]) => `${c} near ${at}`).join('; '), image: comic.gl.domElement.toDataURL('image/png') }
    }
    const lifts = []; scene.traverse(o => { const a = o.geometry?.getAttribute?.('lift'); if (a) lifts.push([a, a.array.slice()]) })
    for (const [a] of lifts) { a.array.fill(0); a.needsUpdate = true }
    const off = count()
    for (const [a, was] of lifts) { a.array.set(was); a.needsUpdate = true }
    const on = count()
    return { off, on }
  })
  for (const k of ['off', 'on']) writeFileSync(`${dir}/${name}-${k}.png`, Buffer.from(r[k].image.split(',')[1], 'base64'))
  sum = [sum[0] + r.off.n, sum[1] + r.on.n]
  console.log(name.padEnd(10), 'layers off', String(r.off.n).padStart(6), '  on', String(r.on.n).padStart(6), ' ', r.on.where)
}
console.log('all'.padEnd(10), 'layers off', sum[0], '  on', sum[1])
await b.close()
