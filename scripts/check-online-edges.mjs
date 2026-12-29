// Awkward moments online: a full shed with boxes piling up, the power going off mid-headline, a store name that tries to be code, a full browser. Needs the dev server. Usage: node scripts/check-online-edges.mjs <folder>
import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'
const dir = process.argv[2]; mkdirSync(dir, { recursive: true })
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist'] })
const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(8000)
p.on('pageerror', e => console.log('ERROR', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('ERROR', m.text()) })
const shot = n => p.screenshot({ path: `${dir}/${n}.png` })
await p.goto('http://127.0.0.1:5199/'); await p.getByRole('button', { name: 'Play', exact: true }).click(); await p.waitForTimeout(400)
// 1. A full shed, four boxes outside
await p.evaluate(() => {
  const g = __shed.game, s = g.state; s.now = 700; s.cash = 60000; s.stats.earned = 20000; s.rentsTaken = 9; s.flags.firstSale = s.flags.sawThrift = true
  const d = (id, productId, count) => ({ id, productId, count, paid: 2000, orderedAt: 0, arrivesAt: 1, state: 'outside' })
  s.deliveries.push(d('a1', 'fan', 25), d('a2', 'earbuds', 25), d('a3', 'phoneCase', 25), d('a4', 'fan', 25)); g.load(s)
})
for (const id of ['a1', 'a2', 'a3', 'a4']) {
  if (!await p.evaluate(id => __shed.look(`box:${id}`), id)) { console.log('1. cannot reach', id); continue }
  await p.waitForTimeout(200); await p.keyboard.press('KeyE'); await p.waitForTimeout(900)
  console.log('1.', id, await p.evaluate(id => (__shed.game.state.deliveries.some(d => d.id === id) ? 'refused: ' + ([...document.querySelectorAll('.toast')].at(-1)?.textContent ?? 'SAID NOTHING') : 'opened'), id))
}
await shot('1-full'); await p.evaluate(() => __shed.place({ x: 0, z: 8, yaw: 0, pitch: -0.1 })); await p.waitForTimeout(300); await shot('2-outside')
console.log('   can still reach the computer:', await p.evaluate(() => __shed.look('computer')), ' the bed:', await p.evaluate(() => __shed.look('bed')))
// 2. Typing a headline when dinner starts
await p.evaluate(() => { const g = __shed.game; g.state.flags.openedBox = true; console.log(g.dispatch({ type: 'openStore' }).ok); __shed.look('computer') }); await p.waitForTimeout(200)
await p.keyboard.press('KeyE'); await p.waitForFunction(() => __shed.input.mode === 'computer'); await p.waitForTimeout(900)
await p.evaluate(() => __shed.desktop.open('shopliftify', {})); const nav = t => p.locator('.sf nav button', { hasText: t }).click(); await nav('Store page')
await p.locator('.sf [name=name]').fill('"Quotes" & <b>Bold</b> \'Barry\' W'); await p.locator('.sf [name=headline]').fill('Half a headline <img src=x'); await p.waitForTimeout(200); await shot('3-name')
console.log('2. name kept:', await p.evaluate(() => __shed.game.state.store.name), '| no stray tags:', await p.evaluate(() => !document.querySelector('.sf b b, .sf img[src="x"]')))
await p.evaluate(() => { const s = __shed.game.state; s.owed = 5000; s.owedSince = s.now - 3000; s.now = Math.floor(s.now / 1440) * 1440 + 17 * 60 - 1 }); await p.evaluate(() => __shed.skip(3)); await p.waitForTimeout(1500); await shot('4-dinner')
console.log('   mode when the power went:', await p.evaluate(() => __shed.input.mode), '| headline kept:', await p.evaluate(() => __shed.game.state.store.headline))
await p.evaluate(() => { const s = __shed.game.state; s.owed = 0; s.owedSince = null; s.now += 240; __shed.look('computer') }); await p.waitForTimeout(400); await p.keyboard.press('KeyE'); await p.waitForTimeout(1500)
await p.evaluate(() => __shed.desktop.open('shopliftify', {})); await p.waitForTimeout(300); await nav('Store page'); console.log('   back at the desk it says:', await p.locator('.sf [name=headline]').inputValue()); await nav('Home'); await p.waitForTimeout(200); await shot('5-home')
// 3. No room left in the browser
await p.evaluate(() => { let n = 0; for (let size = 1 << 20; size > 0; size >>= 1) for (;;) { try { localStorage.setItem(`fill${n}`, 'x'.repeat(size)); n++ } catch { break } } })
await p.evaluate(() => { const g = __shed.game, s = g.state; for (let i = 0; i < 12; i++) s.store.reviews.push({ stars: 5, text: 'x'.repeat(400), at: 0 }); console.log(g.dispatch({ type: 'orderGoods', lines: [{ productId: 'frog', count: 1 }] }).ok) }); await p.waitForTimeout(500)
console.log('3. said:', await p.evaluate(() => [...document.querySelectorAll('.toast')].map(t => t.textContent).join(' / ') || 'NOTHING')); await shot('6-full-browser')
const t = await p.evaluate(() => __shed.game.state.now); await p.waitForTimeout(700); console.log('   still running:', await p.evaluate(x => __shed.game.state.now > x, t))
await b.close()
