// Awkward moments: a shop shutting around you, passing out at the far end of town, a full browser. Needs the dev server. Usage: node scripts/check-edges.mjs <folder>
import { chromium } from '@playwright/test'
const dir = process.argv[2]
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist'] })
const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(8000)
p.on('pageerror', e => console.log('ERROR', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('ERROR', m.text()) })
const start = async () => { await p.goto('http://127.0.0.1:5199/'); await p.getByRole('button', { name: 'Play', exact: true }).click(); await p.waitForTimeout(400) }
const pos = () => p.evaluate(() => { const c = __shed.camera.position; return [+c.x.toFixed(1), +c.z.toFixed(1)] })
await start()
// 1. Closing time
await p.evaluate(() => { __shed.game.state.now = 20 * 60 - 2; __shed.place({ x: 98, z: 25, yaw: 0, pitch: 0 }) }); await p.waitForTimeout(1500)
console.log('1. time', await p.evaluate(() => __shed.game.state.now % 1440), 'inside at', await pos()); await p.screenshot({ path: `${dir}/1-shut-inside.png` })
await p.keyboard.down('KeyW'); await p.waitForTimeout(2500); await p.keyboard.up('KeyW'); const outside = await pos(); console.log('   walked out to', outside, outside[1] < 22 ? 'OK' : 'STUCK')
await p.evaluate(() => __shed.place({ x: 98, z: 20, yaw: Math.PI, pitch: 0 })); await p.keyboard.down('KeyW'); await p.waitForTimeout(1500); await p.keyboard.up('KeyW'); const back = await pos(); console.log('   shut from outside:', back, back[1] < 22.7 ? 'OK' : 'GOT IN'); await p.screenshot({ path: `${dir}/2-shut-outside.png` })
// 2. Passing out far away with everything
await p.evaluate(() => { const g = __shed.game, s = g.state, i = (id, typeId, at) => ({ id, typeId, condition: 'good', paid: 100, where: { at }, since: 0, caught: 0 }); s.items = [i('h', 'bench', 'hands'), i('k', 'tv', 'bike'), i('q', 'vase', 'pockets')]; s.bike = { x: 205, z: 18, yaw: 0 }; s.now = 1440 + 118; g.load(s); __shed.place({ x: 215, z: 18, yaw: 0 }) })
await p.waitForFunction(() => document.querySelector('.fade.on'), null, { timeout: 8000 }); await p.waitForTimeout(2200)
console.log('2. woke', await pos(), await p.evaluate(() => { const s = __shed.game.state; return JSON.stringify({ time: s.now % 1440, bike: s.bike, items: s.items.filter(i => i.where.at !== 'curb').map(i => `${i.typeId} ${i.where.at}`), mode: __shed.input.mode }) })); await p.screenshot({ path: `${dir}/3-woke.png` })
await p.keyboard.press('KeyE'); await p.waitForTimeout(200); console.log('   put the bench down:', await p.evaluate(() => __shed.game.state.items.find(i => i.id === 'h').where.at), '| bike still loaded and reachable:', await p.evaluate(() => __shed.look('k')))
// 3. No room left in the browser
await p.evaluate(() => { let n = 0; for (let size = 1 << 20; size > 0; size >>= 1) for (;;) { try { localStorage.setItem(`fill${n}`, 'x'.repeat(size)); n++ } catch { break } } })
await p.evaluate(() => { const g = __shed.game, s = g.state; s.now = 1440 * 2 + 700; s.cash = 90000; for (let i = 0; i < 12; i++) s.reviews.push({ stars: 5, text: 'x'.repeat(400), at: 0 }); g.dispatch({ type: 'buyThrift', index: 0 }) }); await p.waitForTimeout(400)
console.log('3. said:', await p.evaluate(() => document.querySelector('.toast')?.textContent ?? 'NOTHING')); await p.screenshot({ path: `${dir}/4-full.png` })
const t = await p.evaluate(() => __shed.game.state.now); await p.waitForTimeout(700); console.log('   still running:', await p.evaluate(x => __shed.game.state.now > x, t))
await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('fill')) localStorage.removeItem(k) }); await b.close()
