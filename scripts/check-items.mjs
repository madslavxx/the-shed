// Photographs every kind of thing on one sheet. Needs the dev server. Usage: node scripts/check-items.mjs <file.png>
import { chromium } from '@playwright/test'
const b = await chromium.launch({ channel: 'chrome' })
const p = await b.newPage({ viewport: { width: 1290, height: 1010 } })
p.on('pageerror', e => console.log('ERROR', e.message))
await p.goto('http://127.0.0.1:5199/licenses.txt')
await p.setContent('<body style="margin:0;display:flex;flex-wrap:wrap;gap:4px;font:12px sans-serif"></body>')
await p.evaluate(async () => {
  const { createComicRenderer } = await import('/src/world/renderer.ts')
  const { createItemPictures } = await import('/src/world/itemPictures.ts')
  const { ITEM_TYPES } = await import('/src/content/itemTypes.ts')
  const c = createComicRenderer(document.createElement('canvas')); c.resize(320, 240)
  const pic = createItemPictures(c)
  for (const t of ITEM_TYPES) document.body.insertAdjacentHTML('beforeend', `<div style="width:180px"><img width=180 src="${pic(t.id)}"><br>${t.name}</div>`)
})
await p.waitForTimeout(400)
await p.screenshot({ path: process.argv[2] })
await b.close()
