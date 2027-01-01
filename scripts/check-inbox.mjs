// Photographs a full jijiji inbox, before and after clearing it. Needs the dev server. Usage: node scripts/check-inbox.mjs <folder>
import { chromium } from '@playwright/test'
const [dir] = process.argv.slice(2)
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist'] })
const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
p.setDefaultTimeout(6000)
p.on('pageerror', e => console.log('ERROR', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('ERROR', m.text()) })
await p.goto('http://127.0.0.1:5199/'); await p.getByRole('button', { name: 'Play', exact: true }).click(); await p.waitForTimeout(400)
await p.evaluate(() => {
  const g = __shed.game, s = g.state
  s.now = 2000; s.items.push({ id: 'z1', typeId: 'lamp', condition: 'good', paid: 500, where: { at: 'pockets' }, since: 0, caught: 0 })
  g.dispatch({ type: 'postListing', itemId: 'z1', tone: 'honest', title: 'Goose lamp', price: 4000, photo: null, photoScore: 0 })
  const names = ['Gary', 'Linda', 'Devon', 'Marge', 'Trent', 'Opal', 'Winnie', 'Hank', 'Bev', 'Carl', 'Dot', 'Ed']
  names.forEach((name, i) => s.threads.push({ id: `t${i}`, listingId: s.listings.at(-1).id, offer: 2500, agreed: null, slots: [], state: i % 6 === 2 ? 'open' : 'dead', unread: i === 2, pending: null, trade: null, messages: [{ from: 'them', text: 'Is this still available? I can be there in an hour.', at: 1000 + i * 40 }, { from: 'them', text: 'Never mind, I bought a different goose.', at: 1020 + i * 40 }], buyer: { id: `b${i}`, name, kind: 'ordinary', max: 3000, patience: 2, look: 1 } }))
  g.load(s); __shed.look('computer')
})
await p.waitForTimeout(250); await p.keyboard.press('KeyE'); await p.waitForFunction(() => __shed.input.mode === 'computer'); await p.waitForSelector('.monitor.on'); await p.waitForTimeout(900)
const shot = n => p.screenshot({ path: `${dir}/${n}.png` })
await p.evaluate(() => __shed.desktop.open('jijiji', { view: 'messages', id: 't10' })); await p.waitForTimeout(400); await shot('m1-full')
await p.locator('.jj nav').evaluate(n => { n.scrollTop = 200 }); await p.waitForTimeout(150); await shot('m2-scrolled')
await p.getByRole('button', { name: 'Clear this conversation' }).click(); await p.waitForTimeout(150)
await p.getByRole('button', { name: /^Clear \d+ finished$/ }).click(); await p.waitForTimeout(200); await shot('m3-cleared')
await b.close()
