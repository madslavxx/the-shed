// Speed of the yard and of main street at 1080p in a real window. Nothing else heavy should be running.
// "uncapped": time between frames with no limit, which includes waiting for the browser to show them.
// "drawn": how long one frame takes until the graphics card has really finished it.
import { chromium } from '@playwright/test'
const b = await chromium.launch({ headless: false, channel: 'chrome', args: ['--disable-gpu-vsync', '--disable-frame-rate-limit', '--window-size=1960,1200'] })
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } })
await p.goto('http://127.0.0.1:5199/'); await p.getByRole('button', { name: 'Play', exact: true }).click()
await p.evaluate(() => { __shed.game.state.now = 720 })
for (const [name, at] of Object.entries({ yard: { x: -6, z: -4, yaw: Math.PI + 0.6, pitch: -0.05 }, street: { x: 88, z: 17, yaw: -Math.PI / 2, pitch: 0 } })) {
  await p.evaluate(at => __shed.place(at), at); await p.waitForTimeout(1500)
  const r = await p.evaluate(() => new Promise(done => {
    const sum = d => { d.sort((a, b) => a - b); return { frames: d.length, average: +(d.reduce((a, b) => a + b) / d.length).toFixed(2), worst1percent: +d[Math.floor(d.length * 0.99)].toFixed(2), worst: +d.at(-1).toFixed(2) } }
    const gaps = []; let last = performance.now(); const end = last + 12000
    requestAnimationFrame(function f(t) {
      gaps.push(t - last); last = t
      if (t < end) { requestAnimationFrame(f); return }
      gaps.shift()
      const { comic, camera } = __shed, scene = camera.parent, g = document.querySelector('#view').getContext('webgl2'), px = new Uint8Array(4), drawn = []
      for (let i = 0; i < 1500; i++) { const a = performance.now(); comic.render(scene, camera); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); drawn.push(performance.now() - a) }
      const c = g.canvas; done({ canvas: `${c.width}x${c.height}`, uncapped: sum(gaps), drawn: sum(drawn) })
    })
  }))
  console.log(name, JSON.stringify(r))
}
await b.close()
