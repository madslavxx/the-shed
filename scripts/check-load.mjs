// Serves the finished build and times how long until you can press Play, and be in the shed, at 20 Mbps with an empty cache.
import { chromium } from '@playwright/test'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff', '.txt': 'text/plain' }
const server = createServer(async (q, r) => {
  const path = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/^[\\/]+/, '') || 'index.html'
  if (path.startsWith('..')) { r.writeHead(403).end(); return }
  try { const body = await readFile(join('dist', path)); r.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' }).end(body) } catch { r.writeHead(404).end() }
}).listen(0, '127.0.0.1')
await new Promise(done => server.once('listening', done))
const b = await chromium.launch({ headless: true, channel: 'chrome' })
const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
const c = await p.context().newCDPSession(p)
await c.send('Network.enable'); await c.send('Network.setCacheDisabled', { cacheDisabled: true })
await c.send('Network.emulateNetworkConditions', { offline: false, latency: 40, downloadThroughput: 20e6 / 8, uploadThroughput: 5e6 / 8 })
await c.send('Emulation.setCPUThrottlingRate', { rate: 4 })
p.on('response', r => { if (r.status() >= 400) console.log(r.status(), r.url()) }); p.on('pageerror', e => console.log('ERROR', e.message))
const t = Date.now()
await p.goto(`http://127.0.0.1:${server.address().port}/`)
await p.getByRole('button', { name: 'Play', exact: true }).click(); const shown = Date.now() - t
await p.waitForSelector('.objective'); console.log(`Play button ${shown} ms, in the shed ${Date.now() - t} ms (20 Mbps, processor slowed 4x); __shed in the build: ${await p.evaluate(() => '__shed' in window)}`)
await b.close(); server.close()
