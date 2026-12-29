// Frame times in the yard at 1080p in a real window, with and without the screen's own limit.
import { chromium } from '@playwright/test'
for (const uncapped of [false, true]) {
  const b = await chromium.launch({ headless: false, channel: 'chrome', args: [...(uncapped ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : []), '--window-size=1960,1200'] })
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } })
  await p.goto('http://127.0.0.1:5199/'); await p.getByRole('button', { name: 'Play', exact: true }).click()
  // A full shed: cartons inside, four boxes outside.
  const opened = await p.evaluate(() => {
    const g = __shed.game, s = g.state, d = (id, productId, count) => ({ id, productId, count, paid: 2000, orderedAt: 0, arrivesAt: 1, state: 'outside' })
    s.deliveries.push(d('d1', 'fan', 25), d('d2', 'earbuds', 25), d('d3', 'phoneCase', 10), d('d4', 'frog', 1))
    ;[[-1.2, 0.6], [-0.4, 0.6], [-1.2, 1.4], [-0.4, 1.4]].forEach(([x, z], i) => g.dispatch({ type: 'openBox', deliveryId: `d${i + 1}`, x, z, yaw: 0 }))
    s.deliveries = [d('e1', 'fan', 10), d('e2', 'frog', 5), d('e3', 'drone', 5), d('e4', 'chopper', 1)]; g.load(s)
    return `${s.crates.length} cartons, ${s.items.length} things`
  })
  console.log(opened)
  await p.evaluate(() => __shed.place({ x: -6, z: -4, yaw: Math.PI + 0.6, pitch: -0.05 })); await p.waitForTimeout(1500)
  const r = await p.evaluate(() => new Promise(done => { const d = []; let last = performance.now(); const end = last + 10000; requestAnimationFrame(function f(t) { d.push(t - last); last = t; if (t < end) requestAnimationFrame(f); else { d.shift(); d.sort((a, b) => a - b); const c = document.querySelector('#view'), g = c.getContext('webgl2'), e = g?.getExtension('WEBGL_debug_renderer_info'); done({ frames: d.length, average: d.reduce((a, b) => a + b) / d.length, worst1percent: d[Math.floor(d.length * 0.99)], canvas: `${c.width}x${c.height}`, gpu: e && g.getParameter(e.UNMASKED_RENDERER_WEBGL) }) } }) }))
  console.log(uncapped ? 'uncapped' : 'normal', JSON.stringify(r)); await b.close()
}
