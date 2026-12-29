import { Object3D, PerspectiveCamera } from 'three'
import { expect, it } from 'vitest'
import { pickTarget, type Target } from '../../src/world/interact'
import { Parts } from '../../src/world/toon'

const camera = () => { const c = new PerspectiveCamera(65, 1.6, 0.1, 100); c.position.set(0, 1.65, 0); c.updateMatrixWorld(); return c }
const target = (id: string, x: number, y: number, z: number, reach?: number): Target => {
  const object = new Parts().box(0.4, 0.4, 0.4, '#ffffff', [0, 0, 0]).build()
  object.position.set(x, y, z); object.updateMatrixWorld()
  return { id, object, prompt: id, reach, use() {} }
}

it('picks the nearest target near the centre of view and ignores one behind you', () => {
  const list = [target('behind', 0, 1.6, 1), target('far', 0, 1.6, -2), target('near', 0.05, 1.6, -1.2)]
  expect(pickTarget(camera(), list)?.id).toBe('near')
})
it('ignores a target beyond reach, unless that target allows it', () => {
  expect(pickTarget(camera(), [target('a', 0, 1.6, -3)])).toBeNull()
  expect(pickTarget(camera(), [target('a', 0, 1.6, -3, 4)])?.id).toBe('a')
})
it('ignores something close but well off to the side', () => {
  expect(pickTarget(camera(), [target('a', 1.5, 1.6, -0.8)])).toBeNull()
})
it('is forgiving about small things you nearly look at', () => {
  expect(pickTarget(camera(), [target('a', 0.35, 1.6, -1.5)])?.id).toBe('a')
})
it('prefers what the centre dot is on over a nearer thing beside it', () => {
  expect(pickTarget(camera(), [target('beside', 0.38, 1.65, -1.2), target('on', 0, 1.65, -1.8)])?.id).toBe('on')
})
it('skips hidden objects', () => {
  const t = target('a', 0, 1.6, -1); (t.object as Object3D).visible = false
  expect(pickTarget(camera(), [t])).toBeNull()
})
