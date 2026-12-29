import { expect, it } from 'vitest'
import { Parts } from '../../src/world/toon'

const mk = () => new Parts().box(1, 1, 1, '#ffffff', [0, 0, 0]).build()

it('merges parts into one mesh with a colour per vertex', () => {
  const m = new Parts().box(1, 1, 1, '#ff0000', [0, 0, 0]).box(1, 1, 1, '#00ff00', [2, 0, 0]).build()
  expect(m.geometry.getAttribute('position').count).toBe(m.geometry.getAttribute('color').count)
  expect(m.geometry.boundingBox!.max.x).toBeCloseTo(2.5)
})

it('shares one material between meshes', () => {
  expect(mk().material).toBe(mk().material)
})

it('gives touching parts different ids so the ink pass can draw between them', () => {
  const m = new Parts().box(1, 1, 1, '#ffffff', [0, 0, 0]).box(1, 1, 1, '#ffffff', [1, 0, 0]).build()
  const ids = new Set(Array.from(m.geometry.getAttribute('part').array).map(v => v.toFixed(4)))
  expect(ids.size).toBe(2)
})

it('accepts shapes with and without an index in the same mesh', () => {
  const m = new Parts().ball(1, '#ffffff', [0, 0, 0]).cyl(1, 1, 1, '#ffffff', [0, 0, 0]).box(1, 1, 1, '#ffffff', [0, 0, 0]).build()
  expect(m.geometry.getAttribute('position').count).toBeGreaterThan(36)
})
