import { PerspectiveCamera, Scene } from 'three'
import { describe, expect, it } from 'vitest'
import { createPhotos, measureShot, photoComment, photoScore } from '../../src/world/photo'
import { Parts } from '../../src/world/toon'

const good = { offCentre: 0, fill: 0.35, hidden: 0, light: 1 }
it('scores a clear, centred, bright shot 1', () => expect(photoScore(good)).toBeCloseTo(1))
it('scores zero when the item is not in shot', () => expect(photoScore({ ...good, fill: 0 })).toBe(0))
it('scores zero when something covers all of it', () => expect(photoScore({ ...good, hidden: 1 })).toBe(0))
it.each([{ offCentre: 0.9 }, { fill: 0.03 }, { fill: 0.98 }, { hidden: 0.7 }, { light: 0.1 }])(
  'scores under 0.5 for %o', bad => expect(photoScore({ ...good, ...bad })).toBeLessThan(0.5))
it('comments on the worst problem', () => {
  expect(photoComment({ ...good, light: 0.1 })).toMatch(/dark/i)
  expect(photoComment({ ...good, fill: 0.03 })).toMatch(/closer/i)
  expect(photoComment({ ...good, fill: 0.98 })).toMatch(/back/i)
  expect(photoComment({ ...good, hidden: 0.7 })).toMatch(/way/i)
  expect(photoComment({ ...good, offCentre: 0.9 })).toMatch(/middle/i)
  expect(photoComment({ ...good, fill: 0 })).toMatch(/not in/i)
  expect(photoComment(good)).not.toMatch(/dark|closer|back|way|middle/i)
})

describe('measuring a shot', () => {
  const setup = (x: number, z: number) => {
    const scene = new Scene()
    const camera = new PerspectiveCamera(50, 4 / 3, 0.1, 100); camera.updateMatrixWorld()
    const item = new Parts().box(1, 1, 1, '#ffffff', [0, 0, 0]).build(); item.position.set(x, 0, z)
    scene.add(item); scene.updateMatrixWorld()
    return { scene, camera, item }
  }
  it('sees a centred item clearly', () => {
    const { scene, camera, item } = setup(0, -3)
    const m = measureShot(scene, camera, item)
    expect(m.offCentre).toBeCloseTo(0); expect(m.hidden).toBe(0)
    expect(m.fill).toBeGreaterThan(0.3); expect(m.fill).toBeLessThan(0.5)
  })
  it('fills nothing when the item is behind you or out of frame', () => {
    for (const [x, z] of [[0, 3], [20, -3]] as const) { const { scene, camera, item } = setup(x, z); expect(measureShot(scene, camera, item).fill).toBe(0) }
  })
  it('notices something in the way', () => {
    const { scene, camera, item } = setup(0, -3)
    const wall = new Parts().box(4, 4, 0.1, '#ffffff', [0, 0, -1.5]).build(); scene.add(wall); scene.updateMatrixWorld()
    expect(measureShot(scene, camera, item).hidden).toBe(1)
  })
})

it('uses the newest photo of one for its twin, and its own if it has one', () => {
  const scene = new Scene(); const from = new PerspectiveCamera(50, 4 / 3, 0.1, 100); let n = 0
  const box = new Parts().box(1, 1, 1, '#ffffff', [0, 0, 0]).build(); box.position.set(0, 0, -3); scene.add(box); scene.updateMatrixWorld()
  const photos = createPhotos({ capture: () => `pic${++n}` }, scene)
  photos.shoot(from, { id: 'a', model: box, kind: 'fan/good' }, 1)
  expect(photos.lastPhoto('b', 'fan/good')!.image).toBe('pic1'); expect(photos.lastPhoto('b', 'fan/worn')).toBeNull(); expect(photos.lastPhoto('b')).toBeNull()
  photos.shoot(from, { id: 'b', model: box, kind: 'fan/good' }, 1); expect(photos.lastPhoto('a', 'fan/good')!.image).toBe('pic1')
  photos.forget('a'); expect(photos.lastPhoto('a', 'fan/good')!.image).toBe('pic2')
})
