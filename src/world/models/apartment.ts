import type { Object3D } from 'three'
import { C } from '../palette'
import type { Parts } from '../toon'
import { APARTMENT, LOT } from '../townMap'
import { buildCar } from './car'
import { buildSign, lettering } from './sign'

/** The dream: four floors, one lift, somebody else's bathroom above yours. */
export function addApartment(p: Parts): Object3D[] {
  const { minX, maxX, minZ, maxZ } = APARTMENT
  const x = (minX + maxX) / 2
  p.box(maxX - minX, 12.4, maxZ - minZ, '#ffc9a3', [x, 6.2, (minZ + maxZ) / 2]).box(maxX - minX + 0.6, 0.5, maxZ - minZ + 0.6, C.roof, [x, 12.6, (minZ + maxZ) / 2])
  p.box(maxX - minX + 0.1, 0.8, 0.1, C.roof, [x, 0.4, minZ])
  for (let floor = 0; floor < 4; floor++) {
    for (let i = 0; i < 6; i++) {
      const wx = minX + 1.6 + i * 2.56
      if (floor === 0 && (i === 2 || i === 3)) continue
      const y = 1.9 + floor * 3
      p.box(1.5, 1.6, 0.1, C.trim, [wx, y, minZ - 0.02]).box(1.26, 1.36, 0.14, (i * 3 + floor * 5) % 4 ? C.glass : C.window, [wx, y, minZ - 0.03]).box(0.06, 1.36, 0.18, C.trim, [wx, y, minZ - 0.03])
      if (floor && i % 2) {
        p.box(2, 0.12, 0.9, C.kerb, [wx, y - 1.05, minZ - 0.45]).box(2, 0.07, 0.06, C.purple, [wx, y - 0.2, minZ - 0.87])
        for (let k = 0; k < 6; k++) p.box(0.05, 0.8, 0.05, C.purple, [wx - 0.95 + k * 0.38, y - 0.6, minZ - 0.87])
        if (floor === 2) p.cyl(0.16, 0.12, 0.26, C.wood2, [wx + 0.6, y - 0.86, minZ - 0.5], undefined, 8).ball(0.24, C.leaf, [wx + 0.6, y - 0.56, minZ - 0.5], 1)
      }
    }
  }
  p.box(3, 2.9, 0.16, C.trim, [x, 1.45, minZ - 0.02])
  for (const s of [-0.66, 0.66]) p.box(1.2, 2.5, 0.2, C.roof, [x + s, 1.27, minZ - 0.04]).box(0.8, 1.5, 0.24, C.glass, [x + s, 1.6, minZ - 0.05]).box(0.07, 0.4, 0.1, C.yellow, [x + s * 0.3, 1.2, minZ - 0.2])
  p.box(4, 0.16, 1.3, C.roof, [x, 3.15, minZ - 0.62])
  for (const s of [-1, 1]) p.cyl(0.4, 0.3, 0.6, C.wood2, [x + s * 2.4, 0.3, 23.3], undefined, 10).ball(0.5, C.leaf2, [x + s * 2.4, 0.95, 23.3], 1)
  const big = buildSign(9, 1.2, 1024, lettering(['Middling Heights'], C.trim, C.roof))
  big.position.set(x, 11.6, minZ - 0.06)
  const rent = buildSign(2.6, 1.1, 512, lettering(['Now renting', '$3,000, dreams extra'], C.black, C.yellow))
  rent.position.set(x + 5, 1.55, 22.96)
  for (const s of [big, rent]) s.rotation.y = Math.PI
  p.box(0.09, 1.4, 0.09, C.trunk, [x + 4, 0.7, 23.05]).box(0.09, 1.4, 0.09, C.trunk, [x + 6, 0.7, 23.05]).box(2.75, 1.25, 0.08, C.trim, [x + 5, 1.55, 23.02])
  return [big, rent]
}

/** Shut for now. You can look. */
export function addCarLot(p: Parts): Object3D[] {
  const { minX, maxX, minZ, maxZ } = LOT
  const x = (minX + maxX) / 2
  p.box(maxX - minX, 0.03, maxZ - minZ, '#9aa0c4', [x, 0.012, (minZ + maxZ) / 2])
  for (let i = 0; i <= 13; i++) p.box(0.08, 2, 0.08, C.metal, [minX - 1 + i * 2, 1, 11.35])
  for (let k = 0; k < 6; k++) p.box(maxX - minX + 2.2, 0.035, 0.035, C.metal, [x, 0.25 + k * 0.33, 11.35])
  p.box(7, 2.9, 4, C.cyan, [x, 1.45, 3]).box(7.5, 0.35, 4.5, C.red, [x, 3, 3]).box(2.2, 1.2, 0.1, C.glass, [x - 1.8, 1.6, 5.02]).box(1.1, 2.2, 0.12, C.trim, [x + 1.8, 1.1, 5.02])
  for (let i = 0; i < 24; i++) p.box(0.26, 0.34, 0.03, [C.red, C.yellow, C.trim, C.cyan][i % 4]!, [minX + 0.5 + i, 3.05 - Math.abs((i % 8) - 4) * -0.06, 11.3], [0, 0, 0.785])
  const cars = [C.red, C.yellow, C.purple].map((c, i) => {
    const car = buildCar(c)
    car.position.set(minX + 4.5 + i * 7.5, 0.03, 8.4)
    car.rotation.y = -Math.PI / 2 + 0.3
    return car
  })
  const sign = buildSign(6.4, 1.4, 1024, lettering(['Reopening soon', 'the owner is between licences'], C.black, C.yellow))
  p.box(6.5, 1.5, 0.06, C.trim, [x, 1.45, 11.43])
  sign.position.set(x, 1.45, 11.48)
  return [...cars, sign]
}
