// Pictures of the town at noon and 9 PM. Needs the dev server. Usage: node scripts/check-town.mjs <folder> [only,these]
import { chromium } from '@playwright/test'
const [dir, only] = process.argv.slice(2)
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist'] })
const p = await b.newPage({ viewport: { width: 960, height: 540 } })
p.on('pageerror', e => console.log('ERROR', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('ERROR', m.text()) })
await p.goto('http://127.0.0.1:5199/'); await p.getByRole('button', { name: 'Play', exact: true }).click(); await p.waitForTimeout(600)
const E = -Math.PI / 2
const shots = {
  gate: [0.4, 13.6, E], street: [30, 16, E], driveway: [46, 14, 0], main: [86, 17, E], thrift: [98, 16, Math.PI], thriftIn: [98, 23.6, Math.PI], gas: [114, 16.5, 0], forecourt: [106, 10.6, E + 0.6],
  pawn: [140, 17, 0], pawnIn: [140, 10.4, 0], post: [160, 16, Math.PI], postIn: [160, 23.8, Math.PI], lot: [186, 17, 0], apartment: [214, 14, Math.PI + 0.3], end: [205, 17, E], back: [150, 17, -E],
}
for (const [time, now] of [['noon', 720], ['night', 1260]]) for (const [name, [x, z, yaw]] of Object.entries(shots)) {
  if (only && !only.split(',').includes(`${name}-${time}`)) continue
  await p.evaluate(([now, x, z, yaw, name]) => { __shed.game.state.now = now; __shed.place({ x, z, yaw, pitch: name === 'apartment' || name === 'gate' ? 0.15 : 0 }) }, [now, x, z, yaw, name])
  await p.waitForTimeout(250); await p.screenshot({ path: `${dir}/${name}-${time}.png` })
}
await b.close()
