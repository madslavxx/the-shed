// Looks at the flip phone with things on it. Needs the dev server. Usage: node scripts/check-phone.mjs <folder>
import { chromium } from '@playwright/test'
const dir = process.argv[2]
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist'] })
const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
p.on('pageerror', e => console.log('ERROR', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('ERROR', m.text()) })
await p.goto('http://127.0.0.1:5199/'); await p.getByRole('button', { name: 'Play', exact: true }).click(); await p.waitForTimeout(400)
await p.keyboard.press('Tab'); await p.waitForTimeout(300); await p.screenshot({ path: `${dir}/1-empty.png` }); await p.keyboard.press('Tab'); await p.waitForTimeout(200)
console.log('closed, mode', await p.evaluate(() => __shed.input.mode))
await p.evaluate(() => {
  const g = __shed.game, s = g.state, lamp = { id: 'x1', typeId: 'lamp', condition: 'worn', paid: 0, where: { at: 'pockets' }, since: 0, caught: 0 }
  s.now = 14 * 60 - 2; s.items.push(lamp)
  s.listings.push({ id: 'l1', itemId: 'x1', photo: null, photoScore: 0, tone: 'honest', title: 'Goose', price: 2000, postedAt: 700, status: 'agreed', ships: false })
  const t = (id, name) => ({ id, listingId: 'l1', offer: 2000, agreed: 2000, slots: [], state: 'booked', unread: false, pending: null, trade: null, messages: [{ from: 'them', text: 'hi', at: 0 }], buyer: { id, name, kind: 'ordinary', max: 3000, patience: 2, look: 9 } })
  s.threads.push(t('t1', 'Gary'), t('t2', 'Small Tony'))
  const m = { price: 2000, finalOffer: null, state: 'booked', warned: true, line: '', comes: true, extra: 0, heard: 0 }
  s.meetups.push({ ...m, id: 'm1', threadId: 't1', at: 900, place: 'gas' }, { ...m, id: 'm2', threadId: 't2', at: 1100, place: 'shed' })
  s.orders.push({ id: 'o', listingId: 'l1', itemId: 'x1', typeId: 'lamp', buyer: 'Winnie', price: 2000, postage: 700, lie: 0, shipBy: 2500, payAt: 3300, refundAt: null, state: 'sent' })
  g.load(s); __shed.place({ x: 60, z: 16, yaw: -1.57, pitch: 0 })
})
await p.waitForTimeout(1500); await p.screenshot({ path: `${dir}/2-toast.png` })
await p.keyboard.press('Tab'); await p.waitForTimeout(300); await p.keyboard.press('ArrowDown'); await p.screenshot({ path: `${dir}/3-today.png` })
const t0 = await p.evaluate(() => __shed.game.state.now); await p.keyboard.down('KeyW'); await p.waitForTimeout(1200); await p.keyboard.up('KeyW')
console.log('clock ran', await p.evaluate(t => __shed.game.state.now - t, t0), 'x still 60:', await p.evaluate(() => __shed.camera.position.x))
await p.keyboard.press('Enter'); await p.waitForTimeout(100); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(100); await p.screenshot({ path: `${dir}/4-waiting.png` })
await p.keyboard.press('ArrowRight'); await p.waitForTimeout(100); await p.screenshot({ path: `${dir}/5-texts.png` }); await p.keyboard.press('Escape'); await p.waitForTimeout(200); console.log('after Esc', await p.evaluate(() => __shed.input.mode))
await b.close()
