// Photographs the computer screens that came with the town. Needs the dev server. Usage: node scripts/check-town-apps.mjs <folder>
import { chromium } from '@playwright/test'
const dir = process.argv[2]
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist'] })
const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
p.setDefaultTimeout(6000)
p.on('pageerror', e => console.log('ERROR', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('ERROR', m.text()) })
await p.goto('http://127.0.0.1:5199/'); await p.getByRole('button', { name: 'Play', exact: true }).click(); await p.waitForTimeout(400)
await p.evaluate(() => {
  const g = __shed.game, s = g.state, thing = (id, typeId) => ({ id, typeId, condition: 'good', paid: 0, where: { at: 'placed', zone: 'shed', x: 0, z: 1, yaw: 0 }, since: 0, caught: 0 })
  s.now = 720; s.cash = 9000; s.flags.firstSale = true; s.stats.sold = 0; s.items.push(thing('x1', 'lamp'), thing('x2', 'tv'), thing('x3', 'toolbox'))
  const l = (id, itemId, status) => ({ id, itemId, photo: null, photoScore: 0, tone: 'honest', title: 'Goose lamp', price: 2000, postedAt: 700, status, ships: false })
  s.listings.push(l('l1', 'x1', 'live'), l('l2', 'x2', 'agreed'))
  const t = (id, name, listingId, more) => ({ id, listingId, offer: 1500, agreed: null, slots: [], state: 'open', unread: false, pending: null, trade: null, messages: [{ from: 'them', text: 'I do not have money, but I have this.', at: 700 }], buyer: { id, name, kind: 'ordinary', max: 3000, patience: 2, look: 9 }, ...more })
  s.threads.push(t('t1', 'Lou', 'l1', { offer: 0, trade: { typeId: 'ham', condition: 'good' } }), t('t2', 'Mei', 'l2', { agreed: 1500, state: 'scheduling', slots: [960, 1080, 1140] }))
  const o = { id: 'o1', listingId: 'l3', itemId: 'x3', typeId: 'toolbox', buyer: 'Mrs. Pike', price: 2600, postage: 1400, lie: 0, shipBy: 2300, payAt: null, refundAt: null, state: 'ordered' }
  s.orders.push(o, { ...o, id: 'o2', buyer: 'Winnie', typeId: 'lamp', state: 'sent', payAt: 3000 }); s.owed = 4000; s.owedSince = 700; s.fridge = [{ text: 'Shed rent, week 1', amount: 2500, at: 700 }, { text: 'Refund to Dr. Lemon', amount: 1500, at: 700 }]
  g.load(s); __shed.look('computer')
})
await p.waitForTimeout(250); await p.keyboard.press('KeyE'); await p.waitForFunction(() => __shed.input.mode === 'computer'); await p.waitForSelector('.monitor.on'); await p.waitForTimeout(700)
const shot = n => p.screenshot({ path: `${dir}/${n}.png` })
const open = (id, params) => p.evaluate(([id, params]) => { __shed.desktop.open(id, params) }, [id, params])
await open('jijiji', { view: 'browse' }); await p.waitForTimeout(900); await shot('1-browse')
await p.locator('.jj .ad').filter({ has: p.locator('img') }).first().click(); await p.waitForTimeout(300); await shot('2-ad')
await p.fill('.jj [name=offer]', '5'); await p.click('text=Make an offer'); await p.waitForTimeout(300); await shot('3-asked')
await p.waitForTimeout(500); await p.evaluate(() => __shed.skip(31)); await p.waitForTimeout(300); await shot('4-answered')
if (await p.locator('.jj button', { hasText: 'Agree to' }).count()) { await p.locator('.jj button', { hasText: 'Agree to' }).click(); await p.waitForTimeout(300) } await shot('5-agreed')
await open('jijiji', { view: 'messages', id: 't1' }); await p.waitForTimeout(300); await shot('6-trade')
await open('jijiji', { view: 'messages', id: 't2' }); await p.waitForTimeout(300); await shot('7-gas')
await open('jijiji', { view: 'orders' }); await p.waitForTimeout(300); await shot('8-orders')
await open('jijiji', { view: 'post' }); await p.waitForTimeout(300); await p.locator('.jj [name=ships]').check().catch(() => console.log('no ship box')); await shot('9-post')
await open('networth'); await p.waitForTimeout(300); await shot('a-networth')
// Dinner time on the second day: the cord goes.
await p.evaluate(() => { __shed.game.state.now = 1440 + 17 * 60 - 2 }); await p.waitForFunction(() => __shed.input.mode === 'walk', null, { timeout: 8000 }); await p.waitForTimeout(400); await shot('b-unplugged')
await p.evaluate(() => __shed.look('computer')); await p.waitForTimeout(200); await shot('c-dark'); console.log(await p.evaluate(() => document.querySelector('.prompt')?.textContent))
await p.evaluate(() => { __shed.game.state.now = 1440 + 20 * 60 }); await p.waitForTimeout(200); await p.keyboard.press('KeyE'); await p.waitForTimeout(1500); console.log('back on, windows kept:', await p.locator('.win').count())
await b.close()
