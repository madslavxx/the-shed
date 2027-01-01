// Photographs every page of Shoplift-ify and all five looks. Needs the dev server. Usage: node scripts/check-store.mjs <folder> [width] [height]
import { chromium } from '@playwright/test'
const [dir, w = 1280, h = 720] = process.argv.slice(2)
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist'] })
const p = await b.newPage({ viewport: { width: +w, height: +h } })
p.setDefaultTimeout(6000)
p.on('pageerror', e => console.log('ERROR', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('ERROR', m.text()) })
await p.goto('http://127.0.0.1:5199/'); await p.getByRole('button', { name: 'Play', exact: true }).click(); await p.waitForTimeout(400)
await p.evaluate(() => {
  const g = __shed.game, s = g.state
  s.now = 9 * 1440 + 700; s.cash = 39000; s.rentsTaken = 2; s.stats.earned = 16000; s.flags.firstSale = s.flags.sawThrift = s.flags.openedBox = s.flags['held:frog'] = true
  g.load(s); __shed.look('computer')
})
await p.waitForTimeout(250); await p.keyboard.press('KeyE'); await p.waitForFunction(() => __shed.input.mode === 'computer'); await p.waitForSelector('.monitor.on'); await p.waitForTimeout(7500)
const shot = n => p.screenshot({ path: `${dir}/${n}.png` })
await p.evaluate(() => __shed.desktop.open('shopliftify', {})); await p.waitForTimeout(300); await shot('s0-welcome')
await p.click('text=Open my store'); await p.waitForTimeout(200); await shot('s1-new')
await p.evaluate(() => {
  const s = __shed.game.state, n = s.now
  Object.assign(s.store, { productId: 'frog', price: 2400, ads: [{ at: n - 60, spent: 2500 }], made: 14230, totals: { sales: 52800, factory: 18480, ads: 12000, fees: 2900, back: 5190, before: 0 }, days: [4, 5, 6, 7, 9, 10].map((day, i) => ({ day, visitors: 90, orders: [2, 5, 9, 4, 3, 6][i], ads: 2500, made: 100 })), reviews: [{ stars: 5, text: 'It came! It is what it is! I love it!', at: 1 }, { stars: 1, text: 'Nobody answered. The bank did.', at: 2 }], claims: ['doctor', 'stock', 'happy'] })
  const x = (id, customer, state, trouble) => ({ id, productId: 'frog', customer, price: 2400, cost: 840, at: n - 1800, state, trouble })
  const t = (mood, text, state, cost, until) => ({ at: n - 100, mood, text, until, state, cost })
  s.sales.push(x('q1', 'Otto in Graz', 'paid', t('mild', 'He is heavier than the floor would like.', 'open', 0, n + 800)), x('q2', 'Rosa in Lima', 'paid', t('angry', 'THE FROG WENT THROUGH THE SHELF!', 'open', 0, n + 45)), x('q3', 'Barry in Barrie', 'paid', t('mild', '', 'discounted', 240, n)), x('q4', 'Mei in Penang', 'pending', null), x('q5', 'Kenji in Sapporo', 'pending', null))
  __shed.game.dispatch({ type: 'flag', name: 'storePage' })
})
await p.waitForTimeout(200); await shot('s2-home')
const nav = t => p.locator('.sf nav button', { hasText: t }).click()
await p.click('text=Got it'); await p.waitForTimeout(200); await shot('s2b-books')
await nav('Product'); await p.waitForTimeout(500); await shot('s3-product')
await nav('Ads'); await p.waitForTimeout(150); await shot('s4-ads'); await nav('Orders'); await p.waitForTimeout(150); await shot('s5-orders')
await nav('Store page')
for (const [i, t] of ['Calm', 'Quiet Luxury', 'Clinic', 'Founder Energy', 'Nature, Probably'].entries()) { await p.locator('.sf .themes button', { hasText: t }).click(); await p.waitForTimeout(150); await shot(`t${i}`) }
await p.evaluate(() => {
  const g = __shed.game, s = g.state
  const i = id => ({ id, typeId: 'frog', condition: 'good', paid: 798, where: { at: 'pockets' }, since: 0, caught: 0 })
  s.items.push(i('z1'), i('z2'), i('z3'))
  g.dispatch({ type: 'postListing', itemId: 'z1', tone: 'honest', title: 'Emotional support frog', price: 1800, photo: null, photoScore: 0 })
  Object.assign(s.listings.at(-1), { status: 'sold', got: 1700, cost: 798 })
  __shed.desktop.open('jijiji', { view: 'mine' })
})
await p.waitForTimeout(500); await shot('j1-mine')
await p.evaluate(() => __shed.desktop.open('jijiji', { view: 'post' })); await p.waitForTimeout(300); await p.locator('.jj [name=price]').fill('18'); await p.waitForTimeout(150); await shot('j2-post')
await p.evaluate(() => __shed.desktop.open('aliexcess', { product: 'frog' })); await p.waitForTimeout(600); await shot('a1-product')
await b.close()
