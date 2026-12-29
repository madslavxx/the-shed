import { BoxGeometry, Scene } from 'three'
import { describe, expect, it } from 'vitest'
import { ITEM_TYPES } from '../../src/content/itemTypes'
import { Game, newGame } from '../../src/rules/game'
import { buildItem } from '../../src/world/models/items'
import { layersOf } from '../../src/world/layers'
import { Parts } from '../../src/world/toon'
import { createTown } from '../../src/world/town'
import { createYard } from '../../src/world/yard'
import { findOverlaps } from './overlaps'

const uses = () => {}
describe('the overlap finder', () => {
  it('spots two faces fighting over one plane', () => {
    const m = new Parts().box(1, 1, 1, '#ff0000', [0, 1, 0]).box(0.5, 1, 1, '#00ff00', [0, 1, 0]).build()
    m.geometry.deleteAttribute('lift')
    expect(findOverlaps(m).length).toBeGreaterThan(0)
  })
  it('is happy when one stands proud of the other', () => {
    expect(findOverlaps(new Parts().box(1, 1, 1, '#ff0000', [0, 1, 0]).box(0.5, 1.1, 1.1, '#00ff00', [0, 1, 0]).build())).toEqual([])
  })
})

describe('layers', () => {
  const box = (w: number, x: number, turn = 0) => new BoxGeometry(w, 1, 1).toNonIndexed().rotateZ(turn).translate(x, 0, 0).getAttribute('position').array as Float32Array
  it('puts the later of two shapes that share a surface on top', () => { expect(layersOf([box(1, 0), box(0.5, 0), box(0.2, 0)])).toEqual([0, 1, 2]) })
  it('leaves shapes alone when they only touch, or are apart', () => { expect(layersOf([box(1, 0), box(1, 1), box(1, 5)])).toEqual([0, 0, 0]) })
  it('works on tilted shapes', () => { expect(layersOf([box(1, 0, 0.3), box(0.5, 0, 0.3)])).toEqual([0, 1]) })
})

it('has no flickering surfaces anywhere in the world', () => {
  const scene = new Scene()
  const game = new Game(newGame(1))
  createYard(scene, game, { computer: uses, bed: uses, item: uses, bike: uses } as never)
  createTown(scene, game, { buy: uses, inspect: uses })
  const found = findOverlaps(scene)
  expect(found.map(o => `${o.a} and ${o.b}, facing ${o.facing}`)).toEqual([])
}, 30_000)

it.each(ITEM_TYPES)('has no flickering surfaces on $name', type => {
  expect(findOverlaps(buildItem(type.model), 0.0005, 0.0001).map(o => `${o.a} and ${o.b}, facing ${o.facing}`)).toEqual([])
})
