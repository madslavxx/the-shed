// Enters and leaves the computer ten times with real keys, in the browser named on the command line.
import { chromium } from '@playwright/test'
const b = await chromium.launch({ headless: true, channel: process.argv[2] ?? 'chrome' })
const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
p.setDefaultTimeout(5000)
const errors = []; p.on('pageerror', e => errors.push(e.message))
await p.goto('http://127.0.0.1:5199/?proof=switch')
const note = () => p.locator('.label').textContent()
const mode = m => p.waitForFunction(w => document.querySelector('.label').textContent.includes('mode ' + w), m)
try {
  await p.click('text=Start'); await mode('walk')
  await p.keyboard.down('KeyW'); await p.waitForTimeout(1300); await p.keyboard.up('KeyW')
  for (let i = 0; i < 10; i++) {
    await p.keyboard.press('KeyE'); await mode('computer'); await p.waitForTimeout(800)
    if (i === 0 && process.argv[3]) await p.screenshot({ path: process.argv[3] })
    await p.click('#field'); await p.keyboard.type('wasd')
    const before = await note()
    await p.waitForTimeout(100)
    if ((await note()).split('| x')[1] !== before.split('| x')[1]) errors.push('moved while typing')
    if (i % 2) await p.keyboard.press('Escape'); else await p.click('#off')
    await mode('walk'); await p.waitForTimeout(150)
    if (!(await note()).includes('mouse held')) errors.push(`round ${i}: ${await note()}`)
  }
} catch (e) { errors.push(e.message.split('\n')[0]) }
console.log(process.argv[2], 'typed', (await p.inputValue('#field')).length, await note(), errors.length ? errors : 'no problems')
await b.close()
process.exit(errors.length ? 1 : 0)
