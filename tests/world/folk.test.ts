import { Scene, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { WALLS } from '../../src/world/layout'
import { createFolk, FOLK } from '../../src/world/folk'
import { bare, Game } from '../rules/helpers'

const start = (now = 720) => { const s = bare(1, true); s.now = now; const game = new Game(s); return { s, game, folk: createFolk(new Scene(), game, { talk() {} }) } }
const me = new Vector3(0, 1.65, 0)
it('puts eight people on the pavement and someone behind every counter', () => {
  expect(FOLK.filter(f => f.who === 'passer')).toHaveLength(8)
  const { folk } = start(); folk.update(0.1, me)
  for (const who of ['thrift', 'pawn', 'post', 'mom', 'landlord']) expect(folk.targets().some(t => t.id === `folk:${who}`), who).toBe(true)
})
it('sends the shopkeepers home at eight', () => {
  const { folk } = start(1230); folk.update(0.1, me)
  expect(folk.targets().some(t => t.id === 'folk:pawn')).toBe(false)
})
it('keeps walkers out of walls, and out of the road', () => {
  const { folk } = start()
  for (let i = 0; i < 1500; i++) {
    folk.update(0.2, me)
    if (i % 10 === 0) for (const t of folk.targets()) {
      const p = t.object.position
      if (!t.id.startsWith('folk:passer')) continue
      expect(p.z < 14 || p.z > 20).toBe(true)
      const inWall = WALLS.find(w => p.x > w.minX && p.x < w.maxX && p.z > w.minZ && p.z < w.maxZ); if (inWall) throw new Error(`${t.id} in ${JSON.stringify(inWall)}`)
    }
  }
})
it('jumps out of the way of your bike', () => {
  const { folk } = start(); folk.update(0.1, me)
  const p = folk.targets().find(t => t.id.startsWith('folk:passer'))!.object.position
  const z = p.z; const x = p.x
  for (let i = 0; i < 5; i++) folk.update(0.05, new Vector3(x, 1.65, z), { bike: { x: x - 1, z, speed: 5 } })
  expect(p.y).toBeGreaterThan(0.05); expect(Math.abs(p.z - z)).toBeGreaterThan(0.1)
})
