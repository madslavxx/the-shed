// Sleeping through a buyer, passing out before one, and a full disk, in the real game. Usage: node scripts/check-news.mjs
import { chromium } from '@playwright/test'
const b = await chromium.launch({ headless: true, channel: 'chrome' })
const run = async f => { const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(8000); p.on('pageerror', e => console.log('ERROR', e.message)); await p.goto('http://127.0.0.1:5199/'); await p.getByRole('button', { name: 'Play', exact: true }).click(); await f(p); await p.close() }
const book = (p, now, at) => p.evaluate(([now, at]) => {
  const g = __shed.game, s = g.state, c = s.items.find(i => i.typeId === 'chair3')
  s.now = now; s.flags['note:0'] = s.flags['note:1'] = true; c.where = { at: 'placed', zone: 'yard', x: 0.6, z: 4.4, yaw: 0 }
  s.listings.push({ id: 'l', itemId: c.id, photo: null, photoScore: 1, tone: 'honest', title: 'Chair', price: 2000, postedAt: 0, status: 'agreed' })
  s.threads.push({ id: 't', listingId: 'l', offer: 2000, agreed: 2000, slots: [], state: 'booked', unread: false, pending: null, messages: [{ from: 'them', text: 'hi', at: now }], buyer: { id: 'b', name: 'Gary', kind: 'ordinary', max: 3000, patience: 2, look: 77 } })
  s.meetups.push({ id: 'm', threadId: 't', at, price: 2000, finalOffer: null, state: 'booked', warned: true, line: '' })
}, [now, at])
const toasts = p => p.locator('.toasts').textContent()
await Promise.all([
  run(async p => {
    await book(p, 1205, 1230); await p.evaluate(() => __shed.look('bed')); await p.waitForTimeout(150); await p.keyboard.press('KeyE')
    await p.getByRole('button', { name: 'Sleep', exact: true }).click(); await p.waitForTimeout(400); const dark = await toasts(p)
    await p.waitForSelector('.burst'); console.log('SLEPT THROUGH | while dark:', JSON.stringify(dark), '| after:', await toasts(p), '|', await p.locator('.burst').textContent())
  }),
  run(async p => {
    await book(p, 1440 + 100, 1440 + 540); await p.evaluate(() => __shed.look('computer')); await p.waitForTimeout(150); await p.keyboard.press('KeyE'); await p.waitForTimeout(1200)
    await p.evaluate(() => __shed.skip(20)); await p.waitForFunction(() => /Gary/.test(document.querySelector('.toasts')?.textContent ?? '')); console.log('PASSED OUT |', await toasts(p), '| mode', await p.evaluate(() => __shed.input.mode))
  }),
  run(async p => {
    await p.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError') } })
    await p.evaluate(() => __shed.input.setMode('paused')); await p.getByRole('button', { name: 'Save and quit to title' }).click(); await p.waitForTimeout(300)
    console.log('FULL DISK |', await toasts(p), '| still in game:', await p.locator('.pause').isVisible())
  }),
])
await b.close()
