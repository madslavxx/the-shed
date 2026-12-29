// Opens every small app after a pretend first sale and photographs them. Usage: node scripts/check-apps.mjs <folder>
import { chromium } from '@playwright/test'
const dir = process.argv[2]
const b = await chromium.launch({ headless: true, channel: 'chrome' })
const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
p.setDefaultTimeout(6000)
p.on('pageerror', e => console.log('ERROR', e.message)); p.on('console', m => { if (m.type() === 'error') console.log(m.text()) })
await p.goto('http://127.0.0.1:5199/')
await p.click('text=Play')
await p.evaluate(() => { const s = __shed.game.state; s.stats.sold = 1; s.stats.earned = 2000; s.cash = 61700; s.now = 1440 * 5 + 500; s.worth = [4317, 6317, 5900, 21000, 48000].map((total, i) => ({ day: i + 1, total })); __shed.place({ x: 0.9, z: -0.8, yaw: 0, pitch: -0.3 }) })
await p.waitForTimeout(200); await p.keyboard.press('KeyE'); await p.waitForSelector('.guru', { timeout: 5000 }); await p.waitForTimeout(200)
await p.screenshot({ path: `${dir}/guru.png` })
await p.click('text=Enrol for'); await p.click('.icons >> text=Settings'); await p.click('.icons >> text=Dignity'); await p.waitForTimeout(150)
await p.screenshot({ path: `${dir}/apps.png` })
await p.click('[aria-label="Close Dignity"]'); await p.click('.win:has(.file) >> text=New game'); await p.click('text=Erase it and start over'); await p.waitForTimeout(2600)
console.log(await p.evaluate(() => ({ mode: __shed.input.mode, cash: __shed.game.state.cash, now: Math.floor(__shed.game.state.now), saved: JSON.parse(localStorage['the-shed/save']).cash })))
await b.close()
