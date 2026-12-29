// Puts every PNG in a folder on one sheet. Usage: node scripts/sheet.mjs <folder> <ending> <out.png> [columns]
import { chromium } from '@playwright/test'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
const [dir, ending, out, columns = 3] = process.argv.slice(2)
const names = readdirSync(dir).filter(n => n.endsWith(ending) && !n.startsWith('_'))
const b = await chromium.launch({ channel: 'chrome' })
const p = await b.newPage({ viewport: { width: 1600, height: 900 } })
await p.setContent(`<style>body{margin:0;display:grid;grid-template-columns:repeat(${columns},1fr);font:bold 15px sans-serif}div{position:relative}img{width:100%;display:block}b{position:absolute;left:4px;top:4px;background:#fff;padding:1px 5px}</style>`
  + names.map(n => `<div><img src="data:image/png;base64,${readFileSync(join(dir, n)).toString('base64')}"><b>${n.replace('.png', '')}</b></div>`).join(''))
await p.screenshot({ path: out, fullPage: true })
await b.close()
