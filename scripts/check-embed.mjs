// Serves two builds in turn from one address inside a frame on another, as a host site would.
import { chromium } from '@playwright/test'
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'
let dir = process.argv[2]
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff' }
const game = http.createServer((q, r) => { const f = path.join(dir, path.normalize(new URL(q.url, 'http://x').pathname).replace(/[\\/]$/, '/index.html'))
  try { const b = fs.readFileSync(f); r.setHeader('Content-Type', types[path.extname(f)] ?? 'application/octet-stream'); r.end(b) } catch { r.statusCode = 404; r.end() } }).listen(0, '127.0.0.1')
await new Promise(r => game.on('listening', r))
const host = http.createServer((_, r) => { r.setHeader('Content-Type', 'text/html'); r.end(`<iframe src="http://127.0.0.1:${game.address().port}/" width="1200" height="650"></iframe>`) }).listen(0, 'localhost')
await new Promise(r => host.on('listening', r))
const b = await chromium.launch({ channel: 'chrome' }); const p = await b.newPage(); p.setDefaultTimeout(6000)
let bad = 0
for (const next of [process.argv[2], process.argv[3]]) {
  dir = next
  await p.goto(`http://localhost:${host.address().port}/`)
  const f = p.frameLocator('iframe')
  await f.locator('#storage').waitFor({ timeout: 8000 })
  await f.locator('#mouse').click(); await p.waitForTimeout(400)
  await f.locator('body').evaluate(() => document.exitPointerLock()); await p.waitForTimeout(150)
  const got = p.waitForEvent('download', { timeout: 5000 }).then(d => d.suggestedFilename(), () => 'no file')
  await f.locator('#file').click({ force: true })
  const lines = await f.locator('#checks li').allTextContents()
  console.log(`--- ${next}\n${lines.join('\n')}\ndownloaded: ${await got}`)
  bad += lines.filter(l => l.startsWith('FAIL')).length
}
await b.close(); game.close(); host.close(); process.exit(bad ? 1 : 0)
