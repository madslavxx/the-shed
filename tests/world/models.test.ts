import { Box3 } from 'three'
import { expect, it } from 'vitest'
import { ITEM_TYPES } from '../../src/content/itemTypes'
import { buildItem } from '../../src/world/models/items'

it.each(ITEM_TYPES)('has a sensible model for $name', type => {
  const box = new Box3().setFromObject(buildItem(type.model))
  const size = [box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z]
  expect(Math.max(...size)).toBeGreaterThan(0.2)
  expect(Math.max(...size)).toBeLessThan(type.size === 'bulky' ? 1.8 : type.size === 'medium' ? 1.2 : 0.5)
  expect(box.min.y).toBeGreaterThan(-0.03)
  expect(box.min.y).toBeLessThan(0.05)
  expect(buildItem(type.model).geometry.getAttribute('position').count / 3).toBeLessThan(2500)
})
it('refuses an unknown model', () => { expect(() => buildItem('yacht')).toThrow('yacht') })
