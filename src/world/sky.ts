import { BackSide, Color, Mesh, ShaderMaterial, SphereGeometry } from 'three'
import { NO_INK } from './ink'
import { C } from './palette'

/** A dome with a two-colour fade and comic print dots that swell toward the horizon. */
export function createSky() {
  const material = new ShaderMaterial({
    side: BackSide, depthWrite: false, fog: false,
    uniforms: { high: { value: new Color(C.sky) }, low: { value: new Color(C.skyLow) }, dots: { value: 0.65 } },
    vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`
      uniform vec3 high; uniform vec3 low; uniform float dots; varying vec3 vP;
      void main() {
        vec3 d = normalize(vP);
        float up = clamp(d.y, 0.0, 1.0);
        vec3 c = mix(low, high, smoothstep(0.0, 0.45, up));
        vec2 g = vec2(atan(d.x, d.z) * 28.0, asin(clamp(d.y, -1.0, 1.0)) * 28.0);
        g.x += 0.5 * mod(floor(g.y), 2.0);
        float size = 0.42 * (1.0 - smoothstep(0.0, 0.6, up));
        float r = length(fract(g) - 0.5);
        float w = fwidth(r) + 0.001;
        c = mix(c, mix(low, vec3(1.0), 0.7), (1.0 - smoothstep(size - w, size + w, r)) * dots * step(0.02, size));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new Mesh(new SphereGeometry(300, 32, 16), material)
  mesh.layers.set(NO_INK)
  mesh.renderOrder = -1
  mesh.frustumCulled = false
  return {
    mesh,
    setColors(high: Color, low: Color, dots: number) {
      material.uniforms.high.value.copy(high)
      material.uniforms.low.value.copy(low)
      material.uniforms.dots.value = dots
    },
  }
}
