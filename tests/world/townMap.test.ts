import { expect, it } from 'vitest'
import { PLACES } from '../../src/content/places'
import { onStreet, placeAt, wayTo } from '../../src/world/townMap'

it('names where you are standing', () => {
  expect(placeAt(98, 21)).toBe('Thrift store'); expect(placeAt(114, 9)).toBe('Gas station'); expect(placeAt(80, 16)).toBeNull(); expect(placeAt(0, 3)).toBe('Home')
})
it('shows the way only on the street', () => {
  expect(onStreet(16)).toBe(true); expect(onStreet(3)).toBe(false); expect(onStreet(26)).toBe(false); expect(onStreet(8)).toBe(false)
})
it('points where to turn and says how far', () => {
  const here = { x: 0, z: 16 }
  // Facing east (yaw -90 degrees), so east is straight on.
  expect(wayTo(here, -Math.PI / 2, { x: 50, z: 16 })).toEqual({ turn: 0, metres: 50 })
  expect(wayTo(here, 0, { x: 50, z: 16 })).toEqual({ turn: 90, metres: 50 })
  expect(wayTo(here, -Math.PI / 2, { x: 0, z: -4 })).toEqual({ turn: -90, metres: 20 })
  expect(wayTo(here, 0, { x: 2, z: 16 })).toBeNull()
})
it('calls every place by its name when you stand where the arrow leads', () => {
  for (const [id, p] of Object.entries(PLACES)) expect(placeAt(p.x, p.z), id).not.toBeNull()
})
