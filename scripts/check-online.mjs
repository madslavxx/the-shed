// Photographs the online half: AliExcess, boxes at the door, open cartons. Needs the dev server. Usage: node scripts/check-online.mjs <folder> [width] [height]
import { chromium } from '@playwright/test'
const [dir, w = 1280, h = 720] = process.argv.slice(2)
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist'] })
const p = await b.newPage({ viewport: { width: +w, height: +h } })
p.setDefaultTimeout(6000)
p.on('pageerror', e => console.log('ERROR', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('ERROR', m.text()) })
await p.goto('http://127.0.0.1:5199/'); await p.getByRole('button', { name: 'Play', exact: true }).click(); await p.waitForTimeout(400)
await p.evaluate(() => {
  const g = __shed.game, s = g.state
  s.now = 760; s.cash = 9000; s.flags.firstSale = s.flags.sawThrift = true; s.items = []
  const d = (id, productId, count, state, arrivesAt) => ({ id, productId, count, paid: 2000, orderedAt: 100, arrivesAt, state })
  s.deliveries.push(d('d1', 'fan', 10, 'outside', 500), d('d2', 'frog', 1, 'outside', 600), d('d3', 'earbuds', 5, 'outside', 600), d('d4', 'chopper', 5, 'outside', 600))
  g.load(s)
})
const shot = n => p.screenshot({ path: `${dir}/${n}.png` })
await p.evaluate(() => __shed.look('box:d1')); await p.waitForTimeout(500); await shot('w1-boxes')
for (const id of ['d1', 'd2', 'd3']) { await p.evaluate(id => __shed.look(`box:${id}`), id); await p.waitForTimeout(250); await p.keyboard.press('KeyE'); await p.waitForTimeout(id === 'd1' ? 350 : 900); if (id === 'd1') await shot('w2-pop') }
const crates = await p.evaluate(() => __shed.game.state.crates.map(c => c.id)); console.log('cartons', crates.length)
for (const [i, c] of crates.entries()) { await p.evaluate(c => { const at = __shed.game.state.crates.find(x => x.id === c); const x = at.x * 0.3, z = 0.2; __shed.place({ x, z, yaw: Math.atan2(x - at.x, z - at.z), pitch: -0.62 }) }, c); await p.waitForTimeout(600); await shot(`w${3 + i}-carton`) }
await p.keyboard.press('KeyE'); await p.waitForTimeout(700); await shot('w6-held')
await p.evaluate(() => { const s = __shed.game.state; s.deliveries.push({ id: 'd8', productId: 'drone', count: 5, paid: 100, orderedAt: 100, arrivesAt: 3400, state: 'coming' }); s.now = 2000; __shed.look('computer') })
await p.waitForTimeout(250); await p.keyboard.press('KeyE'); await p.waitForFunction(() => __shed.input.mode === 'computer'); await p.waitForSelector('.monitor.on'); await p.waitForTimeout(900)
await p.evaluate(() => __shed.desktop.open('aliexcess', {})); await p.waitForTimeout(1500); await shot('a1-shop')
await p.locator('.ax .card').nth(7).click(); await p.waitForTimeout(300); await p.locator('.ax .packs button').nth(1).click(); await p.click('text=Add to cart'); await p.waitForTimeout(200); await shot('a2-product')
await p.click('.ax .logo'); await p.locator('.ax .card').nth(0).click(); await p.locator('.ax .packs button').nth(3).click(); await p.click('text=Add to cart'); await p.click('text=Go to cart'); await p.click('text=Buy it all now'); await p.waitForTimeout(300); await shot('a3-cart')
await p.click('.ax .tab >> nth=0'); await p.waitForTimeout(300); await shot('a4-orders')
await b.close()
