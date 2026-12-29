import { expect, it } from 'vitest'
import { ITEM_TYPES, itemType } from '../../src/content/itemTypes'
import { PRODUCTS } from '../../src/content/products'

it('has 20 products worth $5 to $60, one for each thing that only comes in bulk', () => {
  expect(PRODUCTS).toHaveLength(20)
  expect(PRODUCTS.map(p => p.id).sort()).toEqual(ITEM_TYPES.filter(t => t.found.includes('bulk')).map(t => t.id).sort())
  for (const p of PRODUCTS) {
    const t = itemType(p.id)
    expect(t.found).toEqual(['bulk']); expect(t.size, p.id).not.toBe('bulky')
    expect(t.value).toBeGreaterThanOrEqual(500); expect(t.value).toBeLessThanOrEqual(6000)
    expect(p.quality[0]).toBeGreaterThanOrEqual(0); expect(p.quality[1]).toBeLessThanOrEqual(1); expect(p.quality[1]).toBeGreaterThan(p.quality[0])
  }
  expect(new Set(PRODUCTS.map(p => p.listedAs)).size).toBe(20)
})
it('has four good and four bad reviews for each, none used twice', () => {
  const all = PRODUCTS.flatMap(p => { expect(p.reviews.good).toHaveLength(4); expect(p.reviews.bad).toHaveLength(4); return [...p.reviews.good, ...p.reviews.bad] })
  expect(new Set(all).size).toBe(160)
  for (const r of all) expect(r.length, r).toBeLessThan(80)
})
