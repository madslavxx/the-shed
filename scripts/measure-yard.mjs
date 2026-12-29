// Frame times in the yard at 1080p in a real window, with and without the screen's own limit.
import { chromium } from '@playwright/test'
for (const uncapped of [false, true]) {
  const b = await chromium.launch({ headless: false, channel: 'chrome', args: [...(uncapped ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : []), '--window-size=1960,1200'] })
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } })
  await p.goto('http://127.0.0.1:5199/'); await p.getByRole('button', { name: 'Play', exact: true }).click()
  await p.evaluate(() => __shed.place({ x: -6, z: -4, yaw: Math.PI + 0.6, pitch: -0.05 })); await p.waitForTimeout(1500)
  const r = await p.evaluate(() => new Promise(done => { const d = []; let last = performance.now(); const end = last + 10000; requestAnimationFrame(function f(t) { d.push(t - last); last = t; if (t < end) requestAnimationFrame(f); else { d.shift(); d.sort((a, b) => a - b); const c = document.querySelector('#view'), g = c.getContext('webgl2'), e = g?.getExtension('WEBGL_debug_renderer_info'); done({ frames: d.length, average: d.reduce((a, b) => a + b) / d.length, worst1percent: d[Math.floor(d.length * 0.99)], canvas: `${c.width}x${c.height}`, gpu: e && g.getParameter(e.UNMASKED_RENDERER_WEBGL) }) } }) }))
  console.log(uncapped ? 'uncapped' : 'normal', JSON.stringify(r)); await b.close()
}
