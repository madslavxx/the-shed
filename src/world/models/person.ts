import { Group, type Mesh, SphereGeometry } from 'three'
import { C } from '../palette'
import { Parts } from '../toon'

export interface PersonLook {
  shirt: string; pants: string; skin: string
  hat: 'none' | 'cap' | 'beanie'; hatColor: string; hair: string
}

export interface Person extends Group {
  userData: { legs: [Mesh, Mesh]; arms: [Mesh, Mesh]; head: Mesh }
}

/** About 1.8 m tall, feet at y = 0, facing +z. Limbs are separate so they can swing. */
export function buildPerson(look: PersonLook): Person {
  const g = new Group() as Person

  const torso = new Parts()
    .cyl(0.225, 0.25, 0.66, look.shirt, [0, 1.15, 0], undefined, 12)
    .cyl(0.262, 0.24, 0.2, look.pants, [0, 0.8, 0], undefined, 12)
    .cyl(0.075, 0.085, 0.12, look.skin, [0, 1.49, 0], undefined, 8)
    .build()

  const head = new Parts()
  const skull = new SphereGeometry(0.21, 14, 10)
  skull.scale(1, 1.12, 0.96)
  head.add(skull, look.skin, [0, 0.21, 0])
  for (const x of [-0.078, 0.078]) {
    const eye = new SphereGeometry(0.055, 10, 8)
    eye.scale(1, 1.25, 0.5)
    head.add(eye, C.trim, [x, 0.25, 0.178])
    head.ball(0.022, C.black, [x * 0.92, 0.245, 0.21], 1)
  }
  head.box(0.06, 0.07, 0.07, look.skin, [0, 0.185, 0.215])
  head.box(0.11, 0.022, 0.03, C.dark, [0.01, 0.105, 0.185], [0, 0, 0.12])
  if (look.hat === 'cap') {
    head.cyl(0.19, 0.225, 0.13, look.hatColor, [0, 0.385, -0.005], undefined, 14)
    head.box(0.26, 0.03, 0.19, look.hatColor, [0, 0.335, 0.25], [0.12, 0, 0])
  } else if (look.hat === 'beanie') {
    head.cyl(0.13, 0.222, 0.2, look.hatColor, [0, 0.4, -0.01], undefined, 14)
    head.cyl(0.228, 0.228, 0.07, C.trim, [0, 0.33, -0.01], undefined, 14)
    head.ball(0.06, C.trim, [0, 0.53, -0.01], 1)
  } else {
    const hair = new SphereGeometry(0.225, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.5)
    head.add(hair, look.hair, [0, 0.265, -0.03], [-0.25, 0, 0])
  }
  const headMesh = head.build()
  headMesh.position.y = 1.52

  const leg = (x: number) => {
    const m = new Parts()
      .cyl(0.105, 0.09, 0.72, look.pants, [0, -0.36, 0], undefined, 9)
      .box(0.17, 0.11, 0.3, C.black, [0, -0.735, 0.05])
      .build()
    m.position.set(x, 0.79, 0)
    return m
  }
  const arm = (x: number) => {
    const m = new Parts()
      .ball(0.088, look.shirt, [0, 0, 0], 1)
      .cyl(0.08, 0.075, 0.28, look.shirt, [0, -0.14, 0], undefined, 9)
      .cyl(0.055, 0.05, 0.28, look.skin, [0, -0.4, 0], undefined, 8)
      .ball(0.07, look.skin, [0, -0.56, 0], 1)
      .build()
    m.position.set(x, 1.4, 0)
    m.rotation.z = x > 0 ? 0.16 : -0.16
    return m
  }
  const legs: [Mesh, Mesh] = [leg(-0.13), leg(0.13)]
  const arms: [Mesh, Mesh] = [arm(-0.262), arm(0.262)]
  g.add(torso, headMesh, ...legs, ...arms)
  g.userData = { legs, arms, head: headMesh }
  return g
}

/** Swings the limbs. `phase` is distance walked; `amount` 0 stands still, 1 walks. */
export function posePerson(p: Person, phase: number, amount: number) {
  const s = Math.sin(phase * 4.2) * 0.6 * amount
  p.userData.legs[0].rotation.x = s
  p.userData.legs[1].rotation.x = -s
  p.userData.arms[0].rotation.x = -s * 0.8
  p.userData.arms[1].rotation.x = s * 0.8
  p.userData.head.rotation.z = Math.sin(phase * 4.2) * 0.05 * amount
}
