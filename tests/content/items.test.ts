import { expect, it } from 'vitest'
import { ITEM_TYPES } from '../../src/content/itemTypes'

const real = ITEM_TYPES.filter(t => t.id !== 'ham' && !t.found.includes('bulk'))
it('has 30 kinds of thing, the ham and 20 from AliExcess, each with its own name, three blurbs and a flaw', () => {
  expect(real).toHaveLength(30); expect(ITEM_TYPES).toHaveLength(51)
  expect(new Set(ITEM_TYPES.map(t => t.name)).size).toBe(51)
  for (const t of ITEM_TYPES) {
    const lines = [t.blurbs.honest, t.blurbs.hyped, t.blurbs.lying, t.flaw]
    expect(new Set(lines).size, t.id).toBe(4)
    for (const l of lines) { expect(l.length, t.id).toBeGreaterThan(25); expect(l.length, t.id).toBeLessThan(125) }
    expect(t.name.length).toBeLessThan(32)
  }
})
it('has at least 3 kinds in each category', () => {
  for (const c of ['Furniture', 'Electronics', 'Clothes', 'Toys', 'Tools', 'Sports', 'Kitchen', 'Mystery']) expect(real.filter(t => t.category === c).length, c).toBeGreaterThanOrEqual(3)
})
it('keeps curb finds cheap and gives thrift finds something to grow into', () => {
  for (const t of real) {
    expect(t.found.length, t.id).toBeGreaterThan(0)
    if (t.found.includes('curb')) { expect(t.value).toBeGreaterThanOrEqual(1000); expect(t.value).toBeLessThanOrEqual(18_000) }
    if (t.found.includes('thrift')) { expect(t.value).toBeGreaterThanOrEqual(3000); expect(t.value).toBeLessThanOrEqual(60_000) }
  }
  expect(real.filter(t => t.value > 24_000).length).toBeGreaterThanOrEqual(8)
  expect(ITEM_TYPES.find(t => t.id === 'ham')).toMatchObject({ found: [], size: 'small', value: 800 })
})
