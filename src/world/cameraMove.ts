import { Object3D, type PerspectiveCamera, Quaternion, Vector3 } from 'three'

/** Glides the camera between two views. Drive it with `step` from the frame loop. */
export function createCameraMove(camera: PerspectiveCamera) {
  let run: { from: Vector3; to: Vector3; fromQ: Quaternion; toQ: Quaternion; t: number; seconds: number; done(): void } | null = null
  return {
    get active() { return run !== null },
    to(position: Vector3, lookAt: Vector3 | Quaternion, seconds = 0.5): Promise<void> {
      const toQ = new Quaternion()
      if (lookAt instanceof Quaternion) toQ.copy(lookAt)
      else {
        const probe = new Object3D()
        probe.position.copy(position)
        probe.lookAt(lookAt)
        // Objects face +z, cameras face -z.
        toQ.copy(probe.quaternion).multiply(new Quaternion(0, 1, 0, 0))
      }
      return new Promise(done => {
        run = { from: camera.position.clone(), to: position.clone(), fromQ: camera.quaternion.clone(), toQ, t: 0, seconds, done }
      })
    },
    step(dt: number) {
      if (!run) return
      run.t = Math.min(1, run.t + dt / run.seconds)
      const k = run.t * run.t * (3 - 2 * run.t)
      camera.position.lerpVectors(run.from, run.to, k)
      camera.quaternion.slerpQuaternions(run.fromQ, run.toQ, k)
      if (run.t === 1) { const { done } = run; run = null; done() }
    },
  }
}
