// Talks to everybody in town and photographs each conversation. Needs the dev server. Usage: node scripts/check-folk.mjs <folder>
import { chromium } from '@playwright/test'
const dir = process.argv[2]
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist'] })
const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
p.on('pageerror', e => console.log('ERROR', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('ERROR', m.text()) })
await p.goto('http://127.0.0.1:5199/'); await p.getByRole('button', { name: 'Play', exact: true }).click(); await p.waitForTimeout(400)
await p.evaluate(() => {
  const g = __shed.game, s = g.state, thing = (id, typeId, where) => ({ id, typeId, condition: 'worn', paid: 0, where, since: 0, caught: 0 })
  s.now = 720; s.cash = 6000; s.flags.firstSale = true; s.items.push(thing('test1', 'tv', { at: 'hands' }), thing('test2', 'lamp', { at: 'pockets' }))
  s.orders.push({ id: 'o9', listingId: 'x', itemId: 'test2', typeId: 'lamp', buyer: 'Mrs. Pike', price: 2000, postage: 700, lie: 0, shipBy: 2000, payAt: null, refundAt: null, state: 'ordered' })
  s.owed = 4000; s.owedSince = 700; s.fridge = [{ text: 'Shed rent, week 1', amount: 2500, at: 700 }, { text: 'Refund to Dr. Lemon', amount: 1500, at: 700 }]
  s.deeds.push({ kind: 'missed', name: 'Brenda', typeId: 'lamp', at: 700 })
  s.purchases.push({ id: 'p9', adKey: 'k', typeId: 'ham', claims: 'likeNew', condition: 'worn', title: 'Ham', seller: 'Trish', asking: 900, lowest: 700, offer: 900, patience: 1, messages: [{ from: 'me', text: 'x', at: 0 }], driveway: 0, until: 2000, pending: null, unread: false, state: 'agreed' })
  g.load(s)
})
const say = () => p.evaluate(() => { const t = document.querySelector('.talk'); return t ? { who: t.querySelector('b').textContent, line: t.querySelector('p').textContent, options: [...t.querySelectorAll('button')].map(b => b.textContent) } : null })
for (const id of ['folk:pawn', 'folk:post', 'folk:thrift', 'folk:mom', 'folk:landlord', 'folk:passer1', 'folk:passer6', 'p9', 'thrift:0']) {
  const ok = await p.evaluate(id => __shed.look(id), id); await p.waitForTimeout(180)
  const prompt = await p.evaluate(() => document.querySelector('.prompt')?.textContent)
  if (!ok) { console.log(id, 'CANNOT BE REACHED'); continue }
  await p.keyboard.press('KeyE'); await p.waitForTimeout(600)
  const said = await say(); console.log(id, '|', prompt, '|', JSON.stringify(said)); await p.screenshot({ path: `${dir}/${id.replace(':', '-')}.png` })
  if (said) { await p.keyboard.press('1'); await p.waitForTimeout(250); console.log('   then', JSON.stringify(await say()), await p.evaluate(() => `cash ${__shed.game.state.cash} owed ${__shed.game.state.owed}`)); for (let i = 0; i < 4 && await say(); i++) { const n = (await say()).options.length; await p.keyboard.press(String(n)); await p.waitForTimeout(120) } }
}
await b.close()
