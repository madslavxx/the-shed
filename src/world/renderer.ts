import { type PerspectiveCamera, type Scene, WebGLRenderer } from 'three'
import { createInk, NO_INK } from './ink'

export type Quality = 'low' | 'medium' | 'high'
const SCALE: Record<Quality, number> = { low: 0.7, medium: 0.85, high: 1 }

export function createComicRenderer(canvas: HTMLCanvasElement) {
  const gl = new WebGLRenderer({ canvas, antialias: true })
  gl.autoClear = false
  const ink = createInk(gl)
  let width = 1
  let height = 1
  let quality: Quality = 'high'
  let view: PerspectiveCamera | null = null

  const apply = () => {
    // High-density screens gain little from more than 1.5x and cost a lot.
    gl.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5) * SCALE[quality])
    gl.setSize(width, height, false)
  }
  const draw = (scene: Scene, camera: PerspectiveCamera) => {
    camera.layers.enable(NO_INK)
    ink.measure(scene, camera)
    gl.clear()
    gl.render(scene, camera)
    ink.draw()
  }

  return {
    gl,
    render(scene: Scene, camera: PerspectiveCamera) { view = camera; draw(scene, camera) },
    resize(w: number, h: number) { width = Math.max(1, w); height = Math.max(1, h); apply() },
    setQuality(q: Quality) { quality = q; apply() },
    /** Draws one picture at a fixed size and returns it as a JPEG data URL. */
    capture(scene: Scene, camera: PerspectiveCamera, w: number, h: number): string {
      const aspect = camera.aspect
      gl.setPixelRatio(1)
      gl.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      draw(scene, camera)
      const image = canvas.toDataURL('image/jpeg', 0.7)
      camera.aspect = aspect
      camera.updateProjectionMatrix()
      apply()
      if (view) draw(scene, view)
      return image
    },
    dispose() { ink.dispose(); gl.dispose() },
  }
}
export type ComicRenderer = ReturnType<typeof createComicRenderer>
