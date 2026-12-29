// Plays the real game with only the keyboard and mouse and reports how it went.
// It looks at the game's state to know where things are, but never changes it. The one cheat: time passes faster while it waits at the computer.
// Usage: node scripts/robot-player.mjs <days> <folder>
import { chromium } from '@playwright/test'
const days = Number(process.argv[2] ?? 3)
const dir = process.argv[3]
const b = await chromium.launch({ headless: true, channel: 'chrome' })
const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
p.setDefaultTimeout(8000)
let errors = 0
p.on('pageerror', e => { errors++; console.log('ERROR', e.message) }); p.on('console', m => { if (m.type() === 'error') { errors++; console.log('ERROR', m.text()) } })
const began = Date.now()
const real = () => `${((Date.now() - began) / 1000).toFixed(0)}s`
const look = () => p.evaluate(() => {
  const { game, input, camera, yard, buyers } = __shed, s = game.state, e = camera.rotation
  const targets = [...yard.targets(), ...buyers.targets()].map(t => { t.object.updateWorldMatrix(true, true); const g = t.object.geometry; let c = t.object.position; if (g) { g.computeBoundingBox(); c = g.boundingBox.getCenter(c.clone()).applyMatrix4(t.object.matrixWorld) } return { id: t.id, x: c.x, y: buyers.targets().some(q => q.id === t.id) ? 1.2 : c.y, z: c.z } })
  return { mode: input.mode, x: camera.position.x, y: camera.position.y, z: camera.position.z, yaw: e.y, pitch: e.x, targets, now: s.now, cash: s.cash, sold: s.stats.sold, prompt: document.querySelector('.prompt')?.textContent ?? '',
    items: s.items.map(i => ({ id: i.id, type: i.typeId, where: i.where, listed: s.listings.some(l => l.itemId === i.id && (l.status === 'live' || l.status === 'agreed')), agreed: s.listings.some(l => l.itemId === i.id && l.status === 'agreed') })), meetups: s.meetups.map(m => ({ id: m.id, state: m.state, at: m.at, place: m.place, item: s.listings.find(l => l.id === s.threads.find(t => t.id === m.threadId)?.listingId)?.itemId })) }
})
let mx = 640, my = 360, held = false
const turn = async (dyaw, dpitch) => {
  if (!held && !(await p.evaluate(() => __shed.input.locked))) { await p.mouse.move(640, 360); mx = 640; my = 360; await p.mouse.down(); held = true }
  let dx = -dyaw / 0.0022, dy = -dpitch / 0.0022
  while (Math.abs(dx) > 1 || Math.abs(dy) > 1) { const sx = Math.max(-300, Math.min(300, dx)), sy = Math.max(-300, Math.min(300, dy)); mx += sx; my += sy; await p.mouse.move(mx, my); dx -= sx; dy -= sy }
}
const letGo = async () => { if (held) { await p.mouse.up(); held = false } }
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a))
const aim = async (x, y, z) => { for (let i = 0; i < 3; i++) { const s = await look(); await turn(wrap(Math.atan2(s.x - x, s.z - z) - s.yaw), Math.atan2(y - s.y, Math.hypot(s.x - x, s.z - z)) - s.pitch); await p.waitForTimeout(40) } }
const walk = async (x, z, near = 0.35) => {
  let last = null, stuck = 0
  await p.keyboard.down('ShiftLeft')
  for (let i = 0; i < 150; i++) {
    const s = await look()
    if (s.mode !== 'walk') break
    if (Math.hypot(s.x - x, s.z - z) < near) break
    await turn(wrap(Math.atan2(s.x - x, s.z - z) - s.yaw), -0.1 - s.pitch)
    await p.keyboard.down('KeyW'); await p.waitForTimeout(70)
    if (last && Math.hypot(last.x - s.x, last.z - s.z) < 0.02) { if (++stuck > 12) { console.log(real(), 'STUCK at', s.x.toFixed(1), s.z.toFixed(1), 'going to', x, z); break } } else stuck = 0
    last = s
  }
  await p.keyboard.up('KeyW'); await p.keyboard.up('ShiftLeft')
}
const out = async () => { const s = await look(); if (Math.abs(s.x) < 2.5 && Math.abs(s.z) < 2.1) { await walk(0, 1.2); await walk(0, 3.2) } }
const into = async () => { const s = await look(); if (!(Math.abs(s.x) < 2.5 && Math.abs(s.z) < 2.1)) { await walk(0, 3.4); await walk(0, 1) } }
const use = async id => { const t = (await look()).targets.find(q => q.id === id); if (!t) return false; await aim(t.x, t.y, t.z); await p.waitForTimeout(80); await letGo(); await p.keyboard.press('KeyE'); await p.waitForTimeout(120); return true }
let firstSale = 0
const answers = async () => { for (let i = 0; i < 5 && (await look()).mode === 'talk'; i++) { await p.keyboard.press('1'); await p.waitForTimeout(250) } }
/** Carries something to the gas station on foot, waits for them, sells it and walks home. */
const toTown = async m => {
  await leave(); await out()
  const thing = (await look()).items.find(i => i.id === m.item)
  if (thing?.where.at === 'placed') { await walk(thing.where.x, thing.where.z + 1.1, 0.5); await use(thing.id) }
  const left = Date.now()
  await walk(0.4, 10.5); await walk(1, 13.8); for (let x = 26; x < 110; x += 14) await walk(x, 13.4, 1); await walk(112, 12.6, 0.6)
  const there = await look(); console.log(real(), `walked to the gas station in ${((Date.now() - left) / 1000).toFixed(0)}s, carrying ${there.items.find(i => i.id === m.item)?.type}, at ${there.x.toFixed(0)},${there.z.toFixed(0)}`)
  for (let i = 0; i < 60; i++) { const s = await look(), now = s.meetups.find(q => q.id === m.id); const t = s.targets.find(q => q.id === m.id); if (now.state === 'noShow') break; if (now.state === 'waiting' && t && t.z < 10) { await walk(t.x + 0.8, t.z + 1.6, 0.4); await use(m.id); await p.waitForTimeout(150); if (i < 60) await p.screenshot({ path: `${dir}/robot-gas.png` }); await answers(); break } if (now.state === 'booked') await p.evaluate(() => __shed.skip(2)); await p.waitForTimeout(250) }
  const s = await look(); console.log(real(), 'gas station meetup', s.meetups.find(q => q.id === m.id).state, 'cash', s.cash / 100)
  for (let x = 100; x > 4; x -= 14) await walk(x, 13.4, 1); await walk(0.4, 13.4); await walk(0.4, 9)
}
const leave = async () => { if ((await look()).mode === 'computer') { await p.click('text=HustleOS'); await p.click('text=Shut down'); await p.waitForFunction(() => __shed.input.mode === 'walk') } }
const sit = async () => { if ((await look()).mode === 'computer') return; await into(); await walk(0.5, -0.5); await use('computer'); await p.waitForFunction(() => __shed.input.mode === 'computer'); await p.waitForSelector('.monitor.on'); await p.waitForTimeout(300) }

await p.goto('http://127.0.0.1:5199/'); await p.getByRole('button', { name: 'Play', exact: true }).click(); await p.waitForTimeout(300)
let spots = 0
for (let day = 1; day <= days && Date.now() - began < 100_000; day++) {
  await out()
  const finds = (await look()).items.filter(i => i.where.at === 'curb').slice(0, 2)
  for (const f of finds) {
    const t = (await look()).targets.find(q => q.id === f.id)
    if (!t) continue
    await walk(0.4, 11.8); await walk(t.x > 6 && t.z > 18 ? t.x : t.x, t.z > 18 ? 19.4 : 14.2, 0.5)
    await use(f.id)
    if (!(await look()).items.some(i => i.id === f.id && i.where.at !== 'curb')) { console.log(real(), 'could not pick up', f.type); continue }
    await walk(0.4, 13.6); await walk(-1.5 - (spots % 3) * 1.6, 8 - (spots % 2) * 1.2, 0.5); spots++
    let s = await look(); await turn(0, -0.75 - s.pitch); await p.waitForTimeout(80); await letGo()
    if (s.items.find(i => i.id === f.id).where.at === 'pockets') { await p.keyboard.press('KeyQ'); await p.waitForTimeout(80) }
    await p.keyboard.press('KeyE'); await p.waitForTimeout(150)
    s = await look(); const at = s.targets.find(q => q.id === f.id); if (at) await aim(at.x, at.y, at.z)
    await p.waitForTimeout(80); await letGo(); await p.keyboard.press('KeyF'); await p.waitForTimeout(150); await p.keyboard.press('Space'); await p.waitForTimeout(250); await p.keyboard.press('KeyF'); await p.waitForTimeout(100)
  }
  if (day === 1) console.log(real(), 'first photo taken')
  for (;;) {
    let s = await look()
    if (s.now % 1440 >= 1260 || s.now >= day * 1440) break
    const trip = s.meetups.find(m => m.place === 'gas' && ((m.state === 'booked' && m.at - s.now < 90) || m.state === 'waiting'))
    if (trip && Date.now() - began < 100_000) { await toTown(trip); continue }
    const waiting = s.meetups.find(m => m.place !== 'gas' && (m.state === 'waiting' || m.state === 'talking'))
    if (waiting) {
      await leave(); await out(); await walk(1.2, 3.6, 0.4)
      for (let i = 0; i < 60; i++) { const t = (await look()).targets.find(q => q.id === waiting.id); if (!t || t.z < 6.2) break; await p.waitForTimeout(400) }
      await use(waiting.id)
      if ((await look()).mode === 'talk') { if (!firstSale) await p.screenshot({ path: `${dir}/robot-talk.png` }); await p.keyboard.press('1'); await p.waitForTimeout(500); if ((await look()).mode === 'talk') await p.keyboard.press('1') }
      s = await look(); console.log(real(), `day ${day}`, 'meetup', s.meetups.find(m => m.id === waiting.id)?.state, 'cash', s.cash / 100)
      if (s.sold && !firstSale) { firstSale = (Date.now() - began) / 1000; console.log(`FIRST SALE after ${firstSale.toFixed(0)} real seconds`) }
      await p.waitForTimeout(300); continue
    }
    await sit()
    if (await p.locator('.guru').isVisible()) { await p.screenshot({ path: `${dir}/robot-guru.png` }); await p.locator('.win:has(.guru) [aria-label^=Close]').click() }
    if (await p.locator('.win:has(.graph)').isVisible()) await p.locator('.win:has(.graph) [aria-label^=Close]').click()
    if (!(await p.locator('.jj').isVisible())) await p.locator('.icons').getByText('jijiji').click()
    const todo = s.items.find(i => i.where.at === 'placed' && !i.listed)
    if (todo) {
      await p.getByRole('button', { name: 'Post an ad' }).click()
      const pick = p.locator('.jj .fields select'); await pick.selectOption(todo.id).catch(() => {})
      const asks = ((await p.locator('.jj').textContent()).match(/Other people are asking ([^.]*)\./)?.[1] ?? '$20').match(/\d+/g).map(Number)
      await p.locator('.jj [name=price]').fill(String(Math.max(3, Math.round(asks.reduce((a, c) => a + c) / asks.length * 0.75))))
      await p.getByRole('button', { name: 'Post ad', exact: true }).click(); await p.waitForTimeout(100)
      if (await p.locator('.jj .go[type=submit]').isVisible()) console.log(real(), 'ad refused:', (await p.locator('.jj [role=alert]').textContent().catch(() => '?')))
      continue
    }
    const open = p.locator('.jj .messages nav button:not(.dead)')
    if (!(await p.locator('.jj .messages').isVisible())) await p.locator('.jj').getByRole('button', { name: /^Messages/ }).click()
    for (let i = 0, n = await open.count(); i < n; i++) {
      await open.nth(i).click({ timeout: 1000 }).catch(() => {}); await p.waitForTimeout(40)
      const slot = p.locator('.jj .replies .go:not([disabled])'); if (await slot.first().isVisible()) await slot.first().click({ timeout: 1000 }).catch(() => {})
    }
    // Nothing to do but wait.
    await p.evaluate(() => __shed.skip(8)); await p.waitForTimeout(120)
    if (Date.now() - began > 100_000) { console.log(real(), 'that is long enough'); break }
  }
  await leave(); await into(); await walk(-0.9, 0.6); await use('bed'); await p.waitForTimeout(200)
  const sure = p.getByRole('button', { name: 'Sleep', exact: true }); if (await sure.isVisible()) await sure.click()
  await p.waitForTimeout(2000); const s = await look(); console.log(real(), `end of day ${day}: cash ${s.cash / 100}, sold ${s.sold}, now day ${Math.floor(s.now / 1440) + 1}, mode ${s.mode}, unsold ${s.items.filter(i => i.where.at !== 'curb').length}`)
}
await p.screenshot({ path: `${dir}/robot-end.png` })
console.log('errors', errors, 'first sale', firstSale.toFixed(0))
await b.close()
