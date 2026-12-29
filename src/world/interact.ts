import { Box3, type Object3D, type PerspectiveCamera, Ray, Vector3 } from 'three'

export interface Target {
  id: string
  object: Object3D
  prompt: string
  /** How close you must be, in metres. */
  reach?: number
  use(): void
}

const REACH = 2.2
const FORGIVING = Math.cos((14 * Math.PI) / 180)
const box = new Box3()
const ray = new Ray()
const at = new Vector3()

/** What the player means: the thing under the centre dot, or failing that the closest thing beside it. */
export function pickTarget(camera: PerspectiveCamera, targets: Iterable<Target>): Target | null {
  camera.getWorldPosition(ray.origin)
  camera.getWorldDirection(ray.direction)
  let best: Target | null = null
  let bestScore = Infinity
  for (const t of targets) {
    if (!t.object.visible) continue
    box.setFromObject(t.object)
    if (box.isEmpty()) continue
    const distance = box.distanceToPoint(ray.origin)
    if (distance > (t.reach ?? REACH)) continue
    let score: number
    if (ray.intersectBox(box, at)) score = distance
    else {
      box.getCenter(at).sub(ray.origin).normalize()
      const facing = at.dot(ray.direction)
      if (facing < FORGIVING) continue
      score = 100 + distance
    }
    if (score < bestScore) { best = t; bestScore = score }
  }
  return best
}
