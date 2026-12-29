import { Box3, type Object3D, PerspectiveCamera, Raycaster, type Scene, Vector3 } from 'three'
import type { ComicRenderer } from './renderer'

export const PHOTO_FOV = 50

export interface Shot {
  /** 0 in the middle of the picture, 1 at its edge. */
  offCentre: number
  /** Share of the picture's height or width it takes up, whichever is larger. */
  fill: number
  /** Share of it that something else covers. */
  hidden: number
  light: number
}

const ramp = (v: number, from: number, to: number) => Math.max(0, Math.min(1, (v - from) / (to - from)))

/** How well each part of the shot went, 0 to 1. */
const marks = (s: Shot) => ({
  centre: 1 - 0.75 * ramp(s.offCentre, 0.3, 0.95),
  near: 0.15 + 0.85 * ramp(s.fill, 0.03, 0.2),
  far: 1 - 0.65 * ramp(s.fill, 0.8, 0.97),
  clear: 1 - ramp(s.hidden, 0.1, 1),
  light: 0.2 + 0.8 * ramp(s.light, 0, 0.75),
})

const gone = (s: Shot) => s.fill <= 0 || s.hidden >= 1

export function photoScore(s: Shot): number {
  if (gone(s)) return 0
  return Object.values(marks(s)).reduce((a, b) => a * b, 1)
}

const COMMENTS = {
  centre: 'It is meant to be in the middle.',
  near: 'Get closer. It looks like a rumour.',
  far: 'Too close. Step back.',
  clear: 'Something is in the way.',
  light: 'Too dark. Very mysterious.',
}

export function photoComment(s: Shot): string {
  if (gone(s)) return 'It is not in the picture.'
  const [worst, mark] = (Object.entries(marks(s)) as [keyof typeof COMMENTS, number][]).reduce((a, b) => (b[1] < a[1] ? b : a))
  if (mark < 0.8) return COMMENTS[worst]
  return photoScore(s) > 0.9 ? 'Gorgeous. It almost looks worth something.' : 'Good enough for the internet.'
}

const box = new Box3()
const v = new Vector3()
const ray = new Raycaster()

/** Looks at the picture the camera would take of `item`. The camera must have the picture's shape. */
export function measureShot(scene: Scene, camera: PerspectiveCamera, item: Object3D): Omit<Shot, 'light'> {
  const nothing = { offCentre: 1, fill: 0, hidden: 0 }
  box.setFromObject(item)
  const eye = camera.getWorldPosition(new Vector3())
  const centre = box.getCenter(new Vector3())
  if (v.copy(centre).applyMatrix4(camera.matrixWorldInverse).z > -camera.near) return nothing

  let [left, right, low, high] = [Infinity, -Infinity, Infinity, -Infinity]
  const corners: Vector3[] = []
  for (let i = 0; i < 8; i++) {
    const c = new Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z)
    corners.push(c)
    v.copy(c).project(camera)
    left = Math.min(left, v.x); right = Math.max(right, v.x); low = Math.min(low, v.y); high = Math.max(high, v.y)
  }
  const inside = (a: number, b: number) => Math.max(0, Math.min(1, b) - Math.max(-1, a)) / 2
  const wide = inside(left, right)
  const tall = inside(low, high)
  if (!wide || !tall) return nothing
  v.copy(centre).project(camera)

  const points = [centre, ...corners.map(c => c.lerp(centre, 0.45))]
  let blocked = 0
  for (const p of points) {
    const away = v.clone().copy(p).sub(eye)
    ray.set(eye, away.clone().normalize())
    ray.near = 0.1
    ray.far = away.length()
    const first = ray.intersectObjects(scene.children, true)[0]
    // Anything hit before the item itself is in the way.
    if (first && first.object !== item && !item.getObjectById(first.object.id)) blocked++
  }
  return { offCentre: Math.min(1, Math.max(Math.abs(v.x), Math.abs(v.y))), fill: Math.max(wide, tall), hidden: blocked / points.length }
}

export interface Photo { image: string; score: number }

/** Takes pictures and remembers the last one of each thing. */
export function createPhotos(comic: Pick<ComicRenderer, 'capture'>, scene: Scene) {
  const photos = new Map<string, Photo>()
  /** The newest of each kind, because nobody photographs ten fans. */
  const kinds = new Map<string, Photo>()
  // Its own camera, so the player's view never flickers to the picture's shape.
  const lens = new PerspectiveCamera(PHOTO_FOV, 4 / 3, 0.06, 400)
  return {
    lastPhoto: (itemId: string, kind = ''): Photo | null => photos.get(itemId) ?? kinds.get(kind) ?? null,
    forget(itemId: string) { photos.delete(itemId) },
    clear() { photos.clear(); kinds.clear() },
    /** A picture without the item in it is shown but not kept. */
    shoot(from: PerspectiveCamera, item: { id: string; model: Object3D; kind?: string }, light: number): { image: string; comment: string; score: number } {
      from.getWorldPosition(lens.position)
      from.getWorldQuaternion(lens.quaternion)
      lens.updateMatrixWorld(true)
      const shot = { ...measureShot(scene, lens, item.model), light }
      const image = comic.capture(scene, lens, 320, 240)
      const score = photoScore(shot)
      if (score > 0) { photos.set(item.id, { image, score }); if (item.kind) kinds.set(item.kind, { image, score }) }
      return { image, comment: photoComment(shot), score }
    },
  }
}
