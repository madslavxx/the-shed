// Rides the whole street with real keys. Needs the dev server. Usage: node scripts/check-bike.mjs <folder>
import { chromium } from '@playwright/test'
const dir = process.argv[2]
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist'] })
const p = await b.newPage({ viewport: { width: 960, height: 540 } })
p.on('pageerror', e => console.log('ERROR', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('ERROR', m.text()) })
await p.goto('http://127.0.0.1:5199/'); await p.getByRole('button', { name: 'Play', exact: true }).click(); await p.waitForTimeout(400)
const at = () => p.evaluate(() => { const r = __shed.bike.riding, c = __shed.camera.position; return { on: !!r, x: r?.x ?? c.x, z: r?.z ?? c.z, yaw: r?.yaw ?? 0, speed: r?.speed ?? 0, prompt: document.querySelector('.prompt')?.textContent, toast: document.querySelector('.toast')?.textContent } })
const shot = n => p.screenshot({ path: `${dir}/bike-${n}.png` })
// Strap something on first.
await p.evaluate(() => { const s = __shed.game.state; s.items.push({ ...s.items[0], id: 'test1', typeId: 'tv', where: { at: 'hands' } }); __shed.game.load(s); __shed.game.state.now = 720 })
console.log('look at bike', await p.evaluate(() => __shed.look('bike'))); await p.waitForTimeout(200); await shot('1-parked'); console.log((await at()).prompt)
await p.keyboard.press('KeyE'); await p.waitForTimeout(200); console.log('after strap', (await at()).prompt, await p.evaluate(() => __shed.game.state.items.find(i => i.id === 'test1')?.where)); await shot('2-strapped')
await p.evaluate(() => __shed.look('bike')); await p.waitForTimeout(150); await p.keyboard.press('KeyE'); await p.waitForTimeout(200); console.log('riding', JSON.stringify(await at())); await shot('3-on')
const began = Date.now(), down = new Set()
const keys = async want => { for (const k of ['KeyW', 'KeyA', 'KeyD']) if (want.has(k) !== down.has(k)) { if (want.has(k)) { await p.keyboard.down(k); down.add(k) } else { await p.keyboard.up(k); down.delete(k) } } }
for (const [x, z] of [[-4, 4], [-0.6, 8.5], [2, 14], [20, 16.5], [110, 16.5], [200, 16.5], [217, 20.5]]) {
  for (let i = 0; i < 900 && Date.now() - began < 60000; i++) {
    const s = await at(); if (Math.hypot(s.x - x, s.z - z) < 1.3) break
    if (i % 200 === 199) console.log('SLOW', JSON.stringify(s))
    const gap = Math.atan2(-(x - s.x), -(z - s.z)) - s.yaw, turn = Math.atan2(Math.sin(gap), Math.cos(gap)), want = new Set()
    if (Math.abs(turn) < 1 || s.speed < 1.5) want.add('KeyW'); if (turn > 0.06) want.add('KeyA'); if (turn < -0.06) want.add('KeyD')
    await keys(want); await p.waitForTimeout(25)
  }
  if (x === 110) await shot('4-street')
}
await keys(new Set()); console.log('rode there in', (Date.now() - began) / 1000, 's', JSON.stringify(await at()))
await p.keyboard.press('KeyF'); await p.keyboard.press('KeyE'); await p.waitForTimeout(250); console.log('off', JSON.stringify(await at()), JSON.stringify(await p.evaluate(() => __shed.game.state.bike))); await shot('5-off')
await b.close()
