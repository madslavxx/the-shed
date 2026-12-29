// Photographs the chair with real keys and clicks, and compares the picture with what was framed.
import { chromium } from '@playwright/test'
import { writeFileSync } from 'node:fs'
const dir = process.argv[2]
const b = await chromium.launch({ headless: true, channel: 'chrome' })
const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
p.setDefaultTimeout(8000)
p.on('pageerror', e => console.log('ERROR', e.message))
await p.goto('http://127.0.0.1:5199/')
await p.click('text=Play')
await p.evaluate(() => { const s = __shed; const c = s.game.state.items.find(i => i.typeId === 'chair3'); s.game.dispatch({ type: 'pickUp', itemId: c.id }); s.place({ x: 0, z: 6, yaw: 0, pitch: -0.5 }) })
await p.waitForTimeout(200); await p.screenshot({ path: `${dir}/held.png` })
await p.keyboard.press('KeyE'); await p.waitForTimeout(150)
await p.keyboard.press('KeyF'); await p.waitForTimeout(200); await p.screenshot({ path: `${dir}/framed.png` })
await p.mouse.click(640, 360); await p.waitForTimeout(500); await p.screenshot({ path: `${dir}/print.png` })
const photo = await p.evaluate(() => { const s = __shed; const c = s.game.state.items.find(i => i.typeId === 'chair3'); return { ...s.photos.lastPhoto(c.id), where: c.where } })
console.log('score', photo.score, 'bytes', Math.round(photo.image.length * 0.75), photo.where)
writeFileSync(`${dir}/photo.jpg`, Buffer.from(photo.image.split(',')[1], 'base64'))
await p.keyboard.press('KeyF'); await p.waitForTimeout(150)
console.log('mode', await p.evaluate(() => __shed.input.mode))
await b.close()
