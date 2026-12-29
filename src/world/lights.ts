import { DirectionalLight, HemisphereLight } from 'three'

export function createLights() {
  const sun = new DirectionalLight('#ffffff', 2.6)
  sun.position.set(9, 12, 9)
  const fill = new HemisphereLight('#ffffff', '#8a86a8', 1.5)
  return { sun, fill }
}
