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

const shop = () => { const s = bare(1); s.now = 600; s.rentsTaken = 9; s.cash = 50_000; s.store = { open: true, paidUntil: 1e6, name: 'Calm Frog', theme: 'calm', headline: '', claims: [], productId: 'frog', price: 2000, ads: [], made: 0, days: [], reviews: [] }; const tell = vi.fn(); const game = new Game(s); return { s, game, tell, news: createBuyerNews(game, { tell, late: vi.fn() }) } }
const order = (id: string, productId = 'frog') => ({ id, productId, customer: 'Otto in Graz', price: 2000, cost: 800, at: 600, state: 'pending' as const, trouble: null })
it('groups store sales into one notice an hour', () => {
  const { s, game, tell } = shop(); const emit = (id: string, p?: string) => { s.sales.push(order(id, p)); (game as unknown as { emit(e: object): void }).emit({ type: 'storeSale', saleId: id }) }
  for (const id of ['a', 'b', 'c', 'd']) { emit(id); game.advance(10) } expect(tell).not.toHaveBeenCalled(); game.advance(20); expect(tell.mock.calls).toEqual([['4 strangers bought something', '4 × plush frog, from Calm Frog.']])
  game.advance(200); expect(tell).toHaveBeenCalledOnce(); emit('e'); emit('f', 'fan'); game.advance(60); expect(tell.mock.calls[1]).toEqual(['2 strangers bought something', '1 × plush frog, 1 × pocket fan, from Calm Frog.'])
})
it('passes on complaints, and says where store money went', () => {
  const { s, game, tell } = shop(); const t = { at: 605, mood: 'mild' as const, text: 'It arrived. I have questions.', until: 700, state: 'coming' as const, cost: 0 }; s.sales.push({ ...order('a'), state: 'paid', trouble: t }); game.advance(6)
  expect(tell.mock.calls).toEqual([['Otto in Graz wrote to your store', 'It arrived. I have questions.']]); s.cash = 1000; game.advance(100); expect(tell.mock.calls[1]).toEqual(['$25 gone', 'Calm Frog, refunded by the bank. $15 of it is on the fridge now.'])
  s.sales.push({ ...order('b'), state: 'paid', trouble: { ...t, state: 'open', until: 9000 } }); s.cash = 5000; game.dispatch({ type: 'answerComplaint', saleId: 'b', move: 'refund' }); expect(tell).toHaveBeenCalledTimes(2)
})
it('sums the night up in one go', () => {
  const { s, game, tell, news } = shop(); s.now = 1300; s.sales.push(order('a'), { ...order('b'), state: 'paid', trouble: { at: 1500, mood: 'mild', text: '', until: 5000, state: 'coming', cost: 0 } }); (game as unknown as { emit(e: object): void }).emit({ type: 'storeSale', saleId: 'a' }); game.dispatch({ type: 'sleep', force: true }); expect(tell).not.toHaveBeenCalled()
  news.awake(); expect(tell.mock.calls).toEqual([['Calm Frog, while you slept', '1 stranger bought something. It paid you $12. 1 person wrote to complain. You are $12 ahead so far.']])
})
it('tells you in the morning what the store took in the night, and what went on the fridge', () => {
  const { s, game, tell, news } = shop(); s.now = 1300; s.cash = 1000; s.store!.paidUntil = 1400
  s.sales.push({ ...order('a'), state: 'paid', trouble: { at: 1, mood: 'mild', text: '', until: 1450, state: 'open', cost: 0 } })
  game.dispatch({ type: 'sleep', force: true }); news.awake()
  expect(tell.mock.calls).toEqual([['Calm Frog, while you slept', 'It cost you $54. $44 of that is on the fridge now. You are $54 behind so far.']])
})
it('never takes the rent for store news, whatever the store is called', () => {
  const { s, game, tell } = shop(); s.store!.name = 'S'; s.rentsTaken = 0; s.cash = 0; s.now = 2 * 1440 + 1079; game.advance(2)
  expect(s.owed).toBeGreaterThan(0); expect(tell).not.toHaveBeenCalled()
})
