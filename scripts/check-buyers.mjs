// A buyer walks in, talks, buys or storms off, and survives reloads. Usage: node scripts/check-buyers.mjs <folder>
import { chromium } from '@playwright/test'
const dir = process.argv[2]
const b = await chromium.launch({ headless: true, channel: 'chrome' })
const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
p.setDefaultTimeout(6000)
p.on('pageerror', e => console.log('ERROR', e.message)); p.on('console', m => { if (m.type() === 'error') console.log(m.text()) })
const shot = n => p.screenshot({ path: `${dir}/${n}.png` })
const setup = (over = {}) => p.evaluate(over => {
  const s = __shed.game.state, c = s.items.find(i => i.typeId === 'chair3')
  Object.assign(s, { threads: [], meetups: [], listings: [], now: 1440 + 700 })
  c.where = { at: 'placed', zone: 'yard', x: 0.6, z: 4.4, yaw: 0.4 }; c.condition = over.condition ?? 'junk'
  s.listings.push({ id: 'l', itemId: c.id, photo: null, photoScore: 1, tone: over.tone ?? 'honest', title: 'Chair', price: 2000, postedAt: 0, status: 'agreed' })
  s.threads.push({ id: 't', listingId: 'l', offer: 2000, agreed: 2000, slots: [], state: 'booked', unread: false, pending: null, messages: [{ from: 'them', text: 'hi', at: 0 }], buyer: { id: 'b', name: 'Gary', kind: 'ordinary', max: 3000, patience: 2, look: 77 } })
  s.meetups.push({ id: 'm', threadId: 't', at: s.now + 2, price: 2000, finalOffer: over.offer ?? null, state: over.state ?? 'booked', warned: false, line: over.line ?? '' })
  __shed.game.load(s); __shed.place({ x: 1.6, z: 3.1, yaw: Math.PI, pitch: -0.05 })
}, over)
const info = () => p.evaluate(() => ({ mode: __shed.input.mode, cash: __shed.game.state.cash, state: __shed.game.state.meetups[0]?.state, items: __shed.game.state.items.length }))
await p.goto('http://127.0.0.1:5199/'); await p.click('text=Play'); await setup()
await p.waitForTimeout(4500); await shot('buyer-walks')
await p.waitForTimeout(8500); await shot('buyer-waits'); console.log('waiting', await info())
await p.keyboard.press('KeyE'); await p.waitForTimeout(600); await shot('buyer-talks'); console.log('talking', await info())
await p.keyboard.press('1'); await p.waitForTimeout(450); await shot('kaching'); await p.waitForTimeout(2600); await shot('buyer-leaves'); console.log('sold', await info())
await setup({ state: 'talking', offer: 1600, line: 'It is smaller in person. So am I. $16?' }).catch(e => console.log(String(e).slice(0, 90)))
await b.close()
