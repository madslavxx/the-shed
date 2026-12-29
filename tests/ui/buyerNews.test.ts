import { expect, it, vi } from 'vitest'
import { createBuyerNews } from '../../src/ui/buyerNews'
import { bare, Game, give, post, shed } from '../rules/helpers'

const start = (now: number, meetAt: number) => {
  const s = bare(1, true); s.now = now
  const item = give(s, 'lamp', shed); const game = new Game(s)
  game.dispatch(post(item.id, 2000)); s.listings[0]!.status = 'agreed'
  s.threads.push({ id: 't', listingId: s.listings[0]!.id, offer: 2000, agreed: 2000, slots: [], state: 'booked', unread: false, pending: null, trade: null, messages: [{ from: 'them', text: 'hi', at: now }], buyer: { id: 'b', name: 'Gary', kind: 'ordinary', max: 3000, patience: 2, look: 9 } })
  s.meetups.push({ id: 'm', threadId: 't', at: meetAt, price: 2000, finalOffer: null, state: 'booked', warned: false, line: '', place: 'shed', comes: true, extra: 0, heard: 0 })
  const tell = vi.fn(); const late = vi.fn()
  return { s, game, news: createBuyerNews(game, { tell, late }), tell, late, said: () => tell.mock.calls.map(c => c.join(' ')) }
}

it('says when a buyer sets off, arrives and gives up', () => {
  const { game, said, late } = start(600, 700)
  game.advance(110)
  expect(said()).toHaveLength(2); expect(said()[0]).toContain('Gary is on the way'); expect(said()[1]).toContain('Gary is here')
  expect(late).not.toHaveBeenCalled()
  game.advance(200); expect(late).toHaveBeenCalledOnce()
})
it('says where, and when they are not coming', () => {
  const { s, game, said } = start(600, 700); Object.assign(s.meetups[0]!, { place: 'gas', comes: false })
  game.advance(170); expect(said()).toHaveLength(2); expect(said()[0]).toContain('gas station'); expect(said()[1]).toContain('Gary is not coming')
})
it('says you slept through someone, and nothing stale, once you are awake', () => {
  const { s, game, news, tell, late, said } = start(1205, 1230)
  game.dispatch({ type: 'sleep', force: true })
  expect(s.meetups[0]!.state).toBe('missed')
  expect(tell).not.toHaveBeenCalled(); expect(late).not.toHaveBeenCalled()
  news.awake()
  expect(said()).toHaveLength(1); expect(said()[0]).toContain('You slept through Gary'); expect(late).toHaveBeenCalledOnce()
  news.awake(); expect(tell).toHaveBeenCalledOnce()
})
it('says who is outside when you wake up after passing out', () => {
  const { s, game, news, said } = start(1440 + 60, 1440 + 540)
  game.advance(60)
  expect(s.meetups[0]!.state).toBe('waiting'); expect(said()).toEqual([])
  news.awake(); expect(said()).toHaveLength(1); expect(said()[0]).toContain('Gary is here')
})
it('says who is still coming if they set off while you slept', () => {
  const { game, news, said } = start(1205, 1440 + 600)
  game.dispatch({ type: 'sleep', force: true }); expect(said()).toEqual([])
  news.awake(); expect(said()).toHaveLength(1); expect(said()[0]).toContain('Gary is on the way')
})
it('forgets the old game when another is loaded', () => {
  const { game, news, tell } = start(1205, 1230)
  game.dispatch({ type: 'sleep', force: true }); game.load(bare()); news.awake()
  expect(tell).not.toHaveBeenCalled()
})
it('says when a box is left, by name when there is one, and saves it for the morning if you were asleep', () => {
  const s = bare(1); s.now = 600; const tell = vi.fn(); const game = new Game(s); const news = createBuyerNews(game, { tell, late: vi.fn() })
  const box = (id: string, arrivesAt: number) => ({ id, productId: 'fan', count: 10 as const, paid: 1, orderedAt: 0, arrivesAt, state: 'coming' as const })
  s.deliveries.push(box('a', 610)); game.advance(11)
  expect(tell.mock.calls).toEqual([['Something has been left at the shed', '10 × Personal Wind, Loud. It is by the door.']]); tell.mockClear()
  s.now = 1300; s.deliveries.push(box('b', 1440 + 400), box('c', 1440 + 410)); game.dispatch({ type: 'sleep', force: true })
  expect(tell).not.toHaveBeenCalled(); news.awake(); expect(tell.mock.calls).toEqual([['Something has been left at the shed', '2 boxes came while you slept. They are by the door.']])
})
