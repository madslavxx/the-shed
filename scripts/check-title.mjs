// Photographs the title, fresh and with a save, and the pause screen. Usage: node scripts/check-title.mjs <folder>
import { chromium } from '@playwright/test'
const dir = process.argv[2]
const b = await chromium.launch({ headless: true, channel: 'chrome' })
const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
p.on('pageerror', e => console.log('ERROR', e.message))
await p.goto('http://127.0.0.1:5199/'); await p.waitForTimeout(900); await p.screenshot({ path: `${dir}/title.png` })
await p.click('text=Play'); await p.waitForTimeout(900); await p.screenshot({ path: `${dir}/start.png` })
await p.reload(); await p.waitForTimeout(700); await p.click('text=/^Play$/'); await p.waitForTimeout(200); await p.screenshot({ path: `${dir}/title-sure.png` })
await p.click('text=Keep my game'); await p.click('text=Settings'); await p.waitForTimeout(150); await p.screenshot({ path: `${dir}/title-settings.png` })
await b.close()
