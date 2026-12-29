// Opens the street proof in a real browser window and prints its timings.
import { chromium } from '@playwright/test'
const args = process.argv[2] === 'uncapped' ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : []
const b = await chromium.launch({ headless: false, channel: 'chrome', args: [...args, '--window-size=1960,1200'] })
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } })
await p.goto('http://127.0.0.1:5199/?proof=street')
await p.waitForFunction(() => document.querySelector('#readout')?.textContent?.startsWith('DONE'), null, { timeout: 40000 })
console.log(await p.textContent('#readout'))
await p.screenshot({ path: 'docs/proofs/street.png' })
await b.close()
