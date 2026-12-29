import { type BufferAttribute, type Mesh, Scene, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { Game, newGame } from '../../src/rules/game'
import { STREET } from '../../src/world/layout'
import { createTown } from '../../src/world/town'
import { PARKED } from '../../src/world/townMap'
import { createYard } from '../../src/world/yard'

it('has nothing standing in the road except parked cars and the barriers at each end', () => {
  const scene = new Scene()
  const game = new Game(newGame(1))
  const nothing = () => {}
  createYard(scene, game, { computer: nothing, bed: nothing, note: nothing, box: () => {}, crate: () => {}, item: nothing })
  createTown(scene, game, { buy: nothing, inspect: nothing })
  scene.updateMatrixWorld(true)
  const cars = [-9, ...PARKED.map(p => p.x)]
  const inTheWay = new Set<string>()
  const v = new Vector3()
  scene.traverse(o => {
    const at = (o as Mesh).geometry?.getAttribute('position') as BufferAttribute | undefined
    if (!at || !(o.layers.mask & 1)) return
    for (let i = 0; i < at.count; i++) {
      v.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld)
      if (v.y < 0.1 || v.y > 3 || v.z < STREET.near + 0.2 || v.z > STREET.far - 0.2 || v.x < STREET.left + 1 || v.x > STREET.right - 1.5) continue
      if (!cars.some(x => Math.abs(x - v.x) < 2.6)) inTheWay.add(`${Math.round(v.x)}, ${Math.round(v.z)}`)
    }
  })
  expect([...inTheWay]).toEqual([])
})
