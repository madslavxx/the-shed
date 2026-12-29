import {
  BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DataTexture, Euler, IcosahedronGeometry,
  Matrix4, Mesh, MeshToonMaterial, NearestFilter, Quaternion, RedFormat, Vector3,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { layersOf } from './layers'

export type V3 = [number, number, number]

const steps = new DataTexture(new Uint8Array([125, 200, 255]), 3, 1, RedFormat)
steps.minFilter = steps.magFilter = NearestFilter
steps.needsUpdate = true

/** The one material every solid thing in the world uses. */
export const toonMaterial = new MeshToonMaterial({ vertexColors: true, gradientMap: steps })

/**
 * Shapes that share a surface would flicker as you move, because both are equally far away. Each shape has a
 * layer number (`lift`), and this brings higher layers a hair closer along the line of sight, so nothing shifts
 * on screen. The step grows with distance just as fast as the graphics card's sense of depth gets worse, and no
 * faster: too big a step would push a wall through the trim in front of it. The colour pass and the ink pass must both do it, or lines and colours would disagree.
 */
export const PROJECT_LIFTED = /* glsl */`
  #include <project_vertex>
  mvPosition.xyz *= 1.0 - lift * (0.00006 - 0.000006 * mvPosition.z);
  gl_Position = projectionMatrix * mvPosition;`
toonMaterial.onBeforeCompile = shader => {
  shader.vertexShader = `attribute float lift;\n${shader.vertexShader.replace('#include <project_vertex>', PROJECT_LIFTED)}`
}

let partCount = 0
/** Spreads ids evenly over 0..1 so neighbouring parts never look alike to the ink pass. */
const nextPartId = () => (++partCount * 0.6180339887) % 1

/** Collects simple shapes into a single mesh: one draw call, one colour and ink id per shape. */
export class Parts {
  private geos: BufferGeometry[] = []

  add(geo: BufferGeometry, color: string, pos: V3, rot: V3 = [0, 0, 0]): this {
    const g = geo.index ? geo.toNonIndexed() : geo.clone()
    for (const name of Object.keys(g.attributes)) {
      if (name !== 'position' && name !== 'normal') g.deleteAttribute(name)
    }
    g.applyMatrix4(new Matrix4().compose(
      new Vector3(...pos), new Quaternion().setFromEuler(new Euler(...rot)), new Vector3(1, 1, 1)))
    const n = g.getAttribute('position').count
    const c = new Color(color)
    const id = nextPartId()
    const colors = new Float32Array(n * 3)
    const parts = new Float32Array(n)
    for (let i = 0; i < n; i++) {
      colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b
      parts[i] = id
    }
    g.setAttribute('color', new BufferAttribute(colors, 3))
    g.setAttribute('part', new BufferAttribute(parts, 1))
    this.geos.push(g)
    return this
  }

  box(w: number, h: number, d: number, color: string, pos: V3, rot?: V3): this {
    return this.add(new BoxGeometry(w, h, d), color, pos, rot)
  }

  cyl(rTop: number, rBottom: number, h: number, color: string, pos: V3, rot?: V3, sides = 10): this {
    return this.add(new CylinderGeometry(rTop, rBottom, h, sides), color, pos, rot)
  }

  ball(r: number, color: string, pos: V3, detail = 2): this {
    return this.add(new IcosahedronGeometry(r, detail), color, pos)
  }

  build(): Mesh<BufferGeometry, MeshToonMaterial> {
    const layers = layersOf(this.geos.map(g => g.getAttribute('position').array as Float32Array))
    this.geos.forEach((g, i) => g.setAttribute('lift', new BufferAttribute(new Float32Array(g.getAttribute('position').count).fill(layers[i]!), 1)))
    const merged = mergeGeometries(this.geos)
    for (const g of this.geos) g.dispose()
    this.geos = []
    merged.computeBoundingBox()
    merged.computeBoundingSphere()
    return new Mesh(merged, toonMaterial)
  }
}
