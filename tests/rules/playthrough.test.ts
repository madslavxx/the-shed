import { expect, it } from 'vitest'
import { Game, newGame } from '../../src/rules/game'

it('completes the first sale within 300 game minutes for a player who says yes to everything', () => {
  for (let seed = 0; seed < 100; seed++) {
    const s = newGame(seed)
    const g = new Game(s)
    const chair = s.items.find(i => i.typeId === 'chair3')!
    g.dispatch({ type: 'pickUp', itemId: chair.id })
    g.dispatch({ type: 'putDown', itemId: chair.id, zone: 'yard', x: 0, z: 0, yaw: 0 })
    g.dispatch({ type: 'postListing', itemId: chair.id, tone: 'honest', title: 'Chair', price: 2000, photo: 'p', photoScore: 1 })
    while (s.stats.sold === 0 && s.now < 480 + 300) {
      g.advance(1)
      for (const t of s.threads) {
        if (t.state === 'open') g.dispatch({ type: 'reply', threadId: t.id, move: 'accept' })
        if (t.state === 'scheduling') g.dispatch({ type: 'chooseSlot', threadId: t.id, at: t.slots[0]! })
      }
      for (const m of s.meetups) {
        if (m.state === 'waiting') g.dispatch({ type: 'talk', meetupId: m.id })
        if (m.state === 'talking') g.dispatch({ type: 'answer', meetupId: m.id, choice: 'accept' })
      }
    }
    expect(s.stats.sold, `seed ${seed}`).toBe(1)
  }
})
