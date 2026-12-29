export interface Box2 { minX: number; maxX: number; minZ: number; maxZ: number }
export interface PlayerState { x: number; z: number; yaw: number; pitch: number }
/** forward and right run from -1 to 1. */
export interface MoveInput { forward: number; right: number; run: boolean }

export const EYE = 1.65
const RADIUS = 0.3
const WALK = 3
const RUN = 5

const hits = (x: number, z: number, b: Box2) =>
  x > b.minX - RADIUS && x < b.maxX + RADIUS && z > b.minZ - RADIUS && z < b.maxZ + RADIUS

/** One step of walking. Each axis is tried on its own, so walls stop you but let you slide. */
export function stepPlayer(p: PlayerState, i: MoveInput, dt: number, walls: Box2[], speedFactor = 1): PlayerState {
  const length = Math.hypot(i.forward, i.right)
  if (!length) return p
  const distance = (i.run ? RUN : WALK) * speedFactor * dt * Math.min(1, length)
  const f = i.forward / length
  const r = i.right / length
  const sin = Math.sin(p.yaw)
  const cos = Math.cos(p.yaw)
  const dx = (-sin * f + cos * r) * distance
  const dz = (-cos * f - sin * r) * distance

  // Small sub-steps, so a slow frame cannot jump over a thin wall.
  const n = Math.max(1, Math.ceil(distance / 0.1))
  let { x, z } = p
  for (let s = 0; s < n; s++) {
    const nx = x + dx / n
    if (!walls.some(w => hits(nx, z, w) && !hits(x, z, w))) x = nx
    const nz = z + dz / n
    if (!walls.some(w => hits(x, nz, w) && !hits(x, z, w))) z = nz
  }
  return { ...p, x, z }
}

export function turnPlayer(p: PlayerState, look: { dx: number; dy: number }, speed = 1): PlayerState {
  const k = 0.0022 * speed
  return { ...p, yaw: p.yaw - look.dx * k, pitch: Math.max(-1.45, Math.min(1.45, p.pitch - look.dy * k)) }
}
