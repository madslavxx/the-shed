import {
  DepthTexture, HalfFloatType, Mesh, NearestFilter, OrthographicCamera, type PerspectiveCamera, PlaneGeometry,
  RGBAFormat, Scene, ShaderMaterial, Vector2, WebGLRenderTarget, type WebGLRenderer,
} from 'three'
import { PROJECT_LIFTED } from './toon'

/** Things on this layer are coloured normally but never outlined (sky, glows). */
export const NO_INK = 1


/**
 * Comic outlines. The scene is drawn once more into a small-format buffer holding
 * surface direction, part id and distance. A full-screen pass then inks every pixel
 * whose neighbours belong to a different part, face another way, or sit much deeper.
 */
export function createInk(renderer: WebGLRenderer) {
  const facts = new WebGLRenderTarget(4, 4, {
    type: HalfFloatType, format: RGBAFormat, minFilter: NearestFilter, magFilter: NearestFilter,
    depthTexture: new DepthTexture(4, 4),
  })
  const factsMaterial = new ShaderMaterial({
    vertexShader: /* glsl */`
      attribute float part; attribute float lift;
      varying vec3 vN; varying float vPart; varying float vZ;
      void main() {
        #include <beginnormal_vertex>
        #include <defaultnormal_vertex>
        #include <begin_vertex>
        ${PROJECT_LIFTED}
        vN = transformedNormal; vPart = part; vZ = -mvPosition.z;
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vN; varying float vPart; varying float vZ;
      void main() {
        vec3 n = normalize(vN);
        gl_FragColor = vec4(n.xy, vPart + 0.01, vZ);
      }`,
  })

  const quadMaterial = new ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false,
    uniforms: { facts: { value: facts.texture }, px: { value: new Vector2() }, width: { value: 3.4 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */`
      uniform sampler2D facts; uniform vec2 px; uniform float width;
      varying vec2 vUv;
      // Nothing drawn there means sky: far away, facing us, no part.
      vec4 at(vec2 uv) { vec4 f = texture2D(facts, uv); return f.w > 0.0 ? f : vec4(0.0, 0.0, 0.0, 5000.0); }
      vec3 dirOf(vec4 f) { return vec3(f.xy, sqrt(max(0.0, 1.0 - dot(f.xy, f.xy)))); }
      float differs(vec4 a, vec4 b, float slope) {
        float part = step(0.0015, abs(a.z - b.z));
        float turn = 1.0 - smoothstep(0.6, 0.75, dot(dirOf(a), dirOf(b)));
        float jump = smoothstep(0.06, 0.12, abs(a.w - b.w) / (min(a.w, b.w) * slope + 0.4));
        return max(part, max(turn, jump));
      }
      void main() {
        vec4 c = at(vUv);
        // Lines thin out with distance so the far end of the street stays readable.
        float near = 1.0 - smoothstep(12.0, 70.0, c.w);
        float r = width * 0.5 * mix(0.45, 1.0, near);
        float slope = 1.0 / max(0.08, dirOf(c).z);
        float ink = 0.0;
        for (int i = 0; i < 8; i++) {
          float a = 0.3927 + float(i) * 0.7854;
          vec2 d = vec2(cos(a), sin(a)) * px;
          ink += differs(c, at(vUv + d * r), slope) * 0.65;
          ink += differs(c, at(vUv + d * (r + 0.7)), slope) * 0.35;
        }
        float strength = smoothstep(0.12, 0.42, ink / 8.0) * mix(0.35, 1.0, 1.0 - smoothstep(35.0, 120.0, c.w));
        if (strength < 0.01) discard;
        gl_FragColor = vec4(0.03, 0.02, 0.05, strength);
      }`,
  })
  const quad = new Mesh(new PlaneGeometry(2, 2), quadMaterial)
  quad.frustumCulled = false
  const quadScene = new Scene()
  quadScene.add(quad)
  const quadCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const size = new Vector2()

  return {
    /** Measures the scene. Call before drawing colour. */
    measure(scene: Scene, camera: PerspectiveCamera) {
      renderer.getDrawingBufferSize(size)
      if (facts.width !== size.x || facts.height !== size.y) facts.setSize(size.x, size.y)
      const { background, overrideMaterial, fog } = scene
      const mask = camera.layers.mask
      scene.background = null
      scene.fog = null
      scene.overrideMaterial = factsMaterial
      camera.layers.disable(NO_INK)
      renderer.setRenderTarget(facts)
      renderer.setClearColor(0x000000, 0)
      renderer.clear()
      renderer.render(scene, camera)
      renderer.setRenderTarget(null)
      camera.layers.mask = mask
      scene.background = background
      scene.fog = fog
      scene.overrideMaterial = overrideMaterial
    },
    /** Lays the lines over whatever is on screen. */
    draw() {
      quadMaterial.uniforms.px.value.set(1 / size.x, 1 / size.y)
      quadMaterial.uniforms.width.value = Math.max(1.4, 3.4 * size.y / 1080)
      renderer.render(quadScene, quadCamera)
    },
    dispose() { facts.dispose(); factsMaterial.dispose(); quadMaterial.dispose(); quad.geometry.dispose() },
  }
}
