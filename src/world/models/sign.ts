import { type BufferGeometry, CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three'
import { NO_INK } from '../ink'

/** A flat picture drawn with canvas commands. It sits on the layer that gets no outlines. */
export function buildSign(w: number, h: number, px: number, paint: (c: CanvasRenderingContext2D, w: number, h: number) => void, geometry?: BufferGeometry): Mesh {
  const canvas = document.createElement('canvas')
  canvas.width = px
  canvas.height = Math.round((px * h) / w)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  const draw = () => {
    const c = canvas.getContext('2d')
    if (!c) return
    c.clearRect(0, 0, canvas.width, canvas.height)
    paint(c, canvas.width, canvas.height)
    texture.needsUpdate = true
  }
  draw()
  // The lettering font may still be loading the first time.
  void document.fonts?.load('40px Bangers').then(draw)
  const m = new Mesh(geometry ?? new PlaneGeometry(w, h), new MeshBasicMaterial({ map: texture, transparent: true }))
  m.layers.set(NO_INK)
  return m
}

/** One or more lines of comic lettering, scaled to fit. */
export const lettering = (lines: string[], color: string, back?: string) => (c: CanvasRenderingContext2D, w: number, h: number) => {
  if (back) { c.fillStyle = back; c.fillRect(0, 0, w, h) }
  c.fillStyle = color
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  const row = h / lines.length
  lines.forEach((line, i) => {
    let size = row * 0.86
    c.font = `${size}px Bangers, "Trebuchet MS", sans-serif`
    const wide = c.measureText(line).width
    if (wide > w * 0.94) { size *= (w * 0.94) / wide; c.font = `${size}px Bangers, "Trebuchet MS", sans-serif` }
    c.fillText(line, w / 2, row * (i + 0.54))
  })
}
