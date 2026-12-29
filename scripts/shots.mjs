// Takes pictures of the running game from chosen places. Usage: node scripts/shots.mjs <folder> name:x,z,yaw,pitch[,minute] ...
import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'
const [dir, ...views] = process.argv.slice(2)
mkdirSync(dir, { recursive: true })
const b = await chromium.launch({ headless: true, channel: 'chrome' })
const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
p.setDefaultTimeout(8000)
p.on('pageerror', e => console.log('ERROR', e.message)); p.on('console', m => { if (['error', 'warning'].includes(m.type())) console.log(m.type(), m.text()) })
await p.goto('http://127.0.0.1:5199/')
await p.click('text=Play')
if (process.env.SETUP) await p.evaluate(process.env.SETUP)
for (const v of views) {
  const [name, rest] = v.split(':')
  const [x, z, yaw, pitch, minute] = rest.split(',').map(Number)
  await p.evaluate(([x, z, yaw, pitch, minute]) => { const s = window.__shed; s.place({ x, z, yaw, pitch }); if (minute) s.game.state.now = minute }, [x, z, yaw, pitch, minute])
  await p.waitForTimeout(250)
  await p.screenshot({ path: `${dir}/${name}.png` })
}
await b.close()
