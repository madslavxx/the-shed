import { describe, expect, it } from 'vitest'
import { BIKE_HOME, PLACES } from '../../src/content/places'
import { notesFor } from '../../src/content/notes'
import { withYou } from '../../src/rules/bike'
import type { Where } from '../../src/rules/types'
import { bare, Game, give, shed } from './helpers'

const start = () => { const s = bare(); return { s, g: new Game(s) } }
const AT_GAS = { type: 'parkBike', x: PLACES.gas.x + 5, z: PLACES.gas.z, yaw: 1 } as const

describe('the bike', () => {
  it('straps one medium thing, refuses small, bulky or a second', () => {
    const { s, g } = start()
    expect(g.dispatch({ type: 'strap' }).ok).toBe(false)
    const lamp = give(s, 'lamp', { at: 'hands' })
    expect(g.dispatch({ type: 'strap' }).ok).toBe(true); expect(lamp.where).toEqual({ at: 'bike' })
    const tv = give(s, 'dress', { at: 'hands' })
    expect(g.dispatch({ type: 'strap' })).toMatchObject({ ok: false, reason: expect.stringContaining('already') }); expect(tv.where).toEqual({ at: 'hands' })
    expect(g.dispatch({ type: 'unstrap' })).toMatchObject({ ok: false, reason: 'Your hands are full.' })
    s.items = [lamp]; expect(g.dispatch({ type: 'unstrap' }).ok).toBe(true); expect(lamp.where).toEqual({ at: 'hands' })
    expect(g.dispatch({ type: 'unstrap' }).ok).toBe(false)
    s.items = []; const chair = give(s, 'recliner', { at: 'hands' })
    expect(g.dispatch({ type: 'strap' }).ok).toBe(false); expect(chair.where).toEqual({ at: 'hands' })
    s.items = []; give(s, 'bear', { at: 'pockets' }); expect(g.dispatch({ type: 'strap' }).ok).toBe(false)
  })
  it('stays where you leave it, and refuses nonsense', () => {
    const { s, g } = start(); g.dispatch(AT_GAS)
    expect(s.bike).toEqual({ x: 119, z: 9, yaw: 1 })
    expect(g.dispatch({ ...AT_GAS, x: NaN }).ok).toBe(false); expect(s.bike.x).toBe(119)
  })
  it('comes back to the shed every morning with what is on it, and Dad mentions it', () => {
    const { s, g } = start(); g.dispatch(AT_GAS); const lamp = give(s, 'lamp', { at: 'bike' })
    s.now = 1300; g.dispatch({ type: 'sleep' })
    expect(s.bike).toEqual(BIKE_HOME); expect(lamp.where).toEqual({ at: 'bike' })
    expect(notesFor(s).filter(n => n.text.includes('bike') && n.at <= s.now)).toHaveLength(1)
    s.now += 800; expect(g.dispatch({ type: 'sleep' }).ok).toBe(true); expect(notesFor(s).filter(n => n.text.includes('your bike'))).toHaveLength(1)
  })
  it('keeps things in your hands and pockets when you pass out in town', () => {
    const { s, g } = start(); g.dispatch(AT_GAS)
    const all = [give(s, 'lamp', { at: 'hands' }), give(s, 'bear', { at: 'pockets' }), give(s, 'dress', { at: 'bike' })]
    s.now = 1440 + 100; g.advance(30)
    expect(all.map(i => i.where.at)).toEqual(['hands', 'pockets', 'bike']); for (const i of all) expect(s.items).toContain(i)
  })
})
describe('having it with you', () => {
  const has = (where: Where, place: 'shed' | 'gas' | 'post', bikeAtGas = false) => {
    const { s, g } = start(); const i = give(s, 'lamp', where); if (bikeAtGas) g.dispatch(AT_GAS); return withYou(s, i.id, place)
  }
  it('means anywhere at home, but on you or your bike in town', () => {
    for (const w of [shed, { at: 'hands' }, { at: 'pockets' }, { at: 'bike' }] as Where[]) expect(has(w, 'shed')).toBe(true)
    expect(has({ at: 'curb', spot: 0 }, 'shed')).toBe(false); expect(has({ at: 'bike' }, 'shed', true)).toBe(false)
    expect(has({ at: 'hands' }, 'gas')).toBe(true); expect(has({ at: 'pockets' }, 'post')).toBe(true)
    expect(has(shed, 'gas')).toBe(false); expect(has({ at: 'bike' }, 'gas')).toBe(false)
    expect(has({ at: 'bike' }, 'gas', true)).toBe(true); expect(has({ at: 'bike' }, 'post', true)).toBe(false)
    const { s } = start(); expect(withYou(s, 'gone', 'shed')).toBe(false)
  })
})
