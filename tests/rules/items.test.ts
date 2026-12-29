import { describe, expect, it } from 'vitest'
import { ITEM_TYPES } from '../../src/content/itemTypes'
import { Game, newGame } from '../../src/rules/game'
import { shedSpace, trueValue } from '../../src/rules/items'
import type { GameState, Item, Where } from '../../src/rules/types'

const give = (s: GameState, typeId: string, where: Where, condition: Item['condition'] = 'good') => {
  const item: Item = { id: `x${s.items.length}`, typeId, condition, paid: 0, where, since: s.now, caught: 0 }
  s.items.push(item)
  return item
}
const empty = () => { const s = newGame(1); s.items = []; return s }
const shed: Where = { at: 'placed', zone: 'shed', x: 0, z: 0, yaw: 0 }
const down = (itemId: string, zone: 'shed' | 'yard') => ({ type: 'putDown', itemId, zone, x: 1, z: 2, yaw: 0.5 }) as const

describe('curb finds', () => {
  it('always puts the three-legged chair at curb spot 0 on day 1', () => {
    for (let seed = 0; seed < 20; seed++) {
      expect(newGame(seed).items.find(i => i.typeId === 'chair3')!.where).toEqual({ at: 'curb', spot: 0 })
    }
  })

  it('adds one to three free curb items every morning and never stacks two on a spot', () => {
    for (let seed = 0; seed < 20; seed++) {
      const g = new Game(newGame(seed))
      for (let day = 0; day < 30; day++) {
        const known = new Set(g.state.items.map(i => i.id))
        g.advance(12 * 60)
        g.dispatch({ type: 'sleep', force: true })
        const fresh = g.state.items.filter(i => !known.has(i.id))
        expect(fresh.length).toBeGreaterThanOrEqual(1)
        expect(fresh.length).toBeLessThanOrEqual(3)
        expect(fresh.every(i => i.paid === 0)).toBe(true)
        const spots = g.state.items.flatMap(i => (i.where.at === 'curb' ? [i.where.spot] : []))
        expect(new Set(spots).size).toBe(spots.length)
        expect(Math.max(...spots)).toBeLessThan(10)
      }
    }
  })

  it('leaves things you took alone when it clears old finds', () => {
    const s = empty()
    const mine = give(s, 'lamp', shed)
    const g = new Game(s)
    g.advance(4 * 1440)
    expect(g.state.items).toContain(mine)
  })
})

describe('carrying', () => {
  it('allows one medium or bulky item in the hands', () => {
    const s = empty()
    const a = give(s, 'lamp', { at: 'curb', spot: 1 })
    const b = give(s, 'chair3', { at: 'curb', spot: 2 })
    const g = new Game(s)
    expect(g.dispatch({ type: 'pickUp', itemId: a.id })).toEqual({ ok: true })
    expect(a.where).toEqual({ at: 'hands' })
    expect(g.dispatch({ type: 'pickUp', itemId: b.id })).toEqual({ ok: false, reason: 'Your hands are full.' })
    expect(b.where).toEqual({ at: 'curb', spot: 2 })
  })

  it('allows six small items in pockets and refuses the seventh', () => {
    const s = empty()
    const g = new Game(s)
    const all = Array.from({ length: 7 }, (_, i) => give(s, 'cables', { at: 'placed', zone: 'yard', x: i, z: 0, yaw: 0 }))
    const results = all.map(i => g.dispatch({ type: 'pickUp', itemId: i.id }))
    expect(results.slice(0, 6).every(r => r.ok)).toBe(true)
    expect(results[6]).toEqual({ ok: false, reason: 'Your pockets are full.' })
  })

  it('refuses to pick up something that is already carried or gone', () => {
    const s = empty()
    const a = give(s, 'cables', { at: 'pockets' })
    const g = new Game(s)
    expect(g.dispatch({ type: 'pickUp', itemId: a.id }).ok).toBe(false)
    expect(g.dispatch({ type: 'pickUp', itemId: 'nope' }).ok).toBe(false)
  })

  it('refuses to put down something you are not carrying', () => {
    const s = empty()
    const a = give(s, 'lamp', { at: 'curb', spot: 1 })
    expect(new Game(s).dispatch(down(a.id, 'yard')).ok).toBe(false)
  })
})

describe('the shed', () => {
  it('counts space as small 0.25, medium 1, bulky 2, with a maximum of 8', () => {
    const s = empty()
    give(s, 'cables', shed); give(s, 'lamp', shed); give(s, 'chair3', shed)
    give(s, 'chair3', { at: 'placed', zone: 'yard', x: 0, z: 0, yaw: 0 })
    expect(shedSpace(s)).toEqual({ used: 3.25, max: 8 })
  })

  it('refuses to put an item in a full shed, leaving it in the hands', () => {
    const s = empty()
    for (let i = 0; i < 8; i++) give(s, 'lamp', shed)
    const extra = give(s, 'lamp', { at: 'hands' })
    const g = new Game(s)
    expect(g.dispatch(down(extra.id, 'shed'))).toEqual({ ok: false, reason: 'The shed is full.' })
    expect(extra.where).toEqual({ at: 'hands' })
    expect(g.dispatch(down(extra.id, 'yard'))).toEqual({ ok: true })
    expect(extra.where).toEqual({ at: 'placed', zone: 'yard', x: 1, z: 2, yaw: 0.5 })
  })
})

describe('item types', () => {
  it('scales value by condition', () => {
    const s = empty()
    expect(trueValue(give(s, 'chair3', shed, 'junk'))).toBe(1200)
    expect(trueValue(give(s, 'chair3', shed, 'likeNew'))).toBe(3750)
  })

  it('gives every type an honest, hyped and lying description and a flaw', () => {
    expect(ITEM_TYPES).toHaveLength(31)
    expect(new Set(ITEM_TYPES.map(t => t.id)).size).toBe(31)
    for (const t of ITEM_TYPES) {
      expect(Object.values(t.blurbs).every(b => b.length > 20)).toBe(true)
      expect(t.flaw.length).toBeGreaterThan(10)
    }
  })
})
