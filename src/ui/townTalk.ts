import { BOX_LINES, JOKES, type Who } from '../content/folkLines'
import { CONDITION_NAMES, nameOf } from '../content/itemTypes'
import { T } from '../content/tuning'
import { withYou } from '../rules/bike'
import { whenLabel } from '../rules/clock'
import { canRentApartment, nextRent, powerOff } from '../rules/debt'
import type { Game } from '../rules/game'
import { isPromised, roomFor } from '../rules/items'
import { money } from '../rules/money'
import { gossip } from '../rules/people'
import { isBulk, standIn } from '../rules/market'
import { pawnOffer } from '../rules/shops'
import { NOT_THAT } from '../content/townLines'
import type { Action, Condition } from '../rules/types'

/** One thing said, and what you can answer. An answer returns what they say next, or null when that is all. */
export interface Talk { line: string; options: [label: string, act: () => Talk | null][] }

const nice = (typeId: string) => nameOf(typeId)
const bye: Talk['options'][number] = ['Bye', () => null]
const last = (line: string): Talk => ({ line, options: [bye] })
const RANK: Condition[] = ['junk', 'worn', 'good', 'likeNew']

const joke = (game: Game, who: Who, turn: number) => JOKES[who][(Math.floor(game.state.now / 60) + turn) % JOKES[who].length]!
const boxLine = (game: Game, who: Who, turn: number) => { const lines = turn === 1 && game.state.flags.openedBox && BOX_LINES[who]; return lines && lines[Math.floor(game.state.now / 60) % lines.length] }
/** Gossip about you first, if there is any. Then whatever is on their mind. */
const chat = (game: Game, who: Who, turn: number, id = `folk:${who}`) => (turn === 0 && who !== 'landlord' && gossip(game.state, id as `folk:${string}`)) || boxLine(game, who, turn) || joke(game, who, turn + (Number(id.replace(/\D/g, '')) || 0))

/** Does it, and says how it went. */
const doing = (game: Game, action: Action, then: () => string) => (): Talk => { const r = game.dispatch(action); return last(r.ok ? then() : r.reason) }

/** What anybody in town who is not here to buy something has to say. `showing` is what you are holding out. */
export function townTalk(game: Game, who: Who, showing?: string, turn = 0, id?: string): Talk {
  const s = game.state
  const more: Talk['options'][number] = ['What else is new?', () => ({ line: chat(game, who, turn + 1, id), options: townTalk(game, who, showing, turn + 1, id).options })]

  if (who === 'pawn') {
    const item = s.items.find(i => i.id === showing)
    if (!item) return { line: `${chat(game, who, turn)} If you want a price, hold it out.`, options: [more, bye] }
    if (isPromised(s, item.id)) return last('You promised that to somebody. I can tell by the way you are holding it.')
    if (isBulk(item.typeId)) return last(NOT_THAT[(Number(item.id.replace(/\D/g, '')) + Math.floor(s.now / 60)) % NOT_THAT.length]!)
    const offer = pawnOffer(s, item.id) ?? 0
    if (offer <= 0) return last(`For the ${nice(item.typeId)}? I would have to charge you.`)
    return {
      line: `The ${nice(item.typeId)}. I can do ${money(offer)}. That is not a starting price. That is the whole race.`,
      options: [[`Take the ${money(offer)}`, doing(game, { type: 'pawn', itemId: item.id }, () => 'Pleasure. I will tell it you said hello.')], ['Keep it', () => null]],
    }
  }

  if (who === 'post') {
    const due = s.orders.filter(o => o.state === 'ordered')
    const here = due.filter(o => withYou(s, o.itemId, 'post') || standIn(s, o.itemId, 'post'))
    if (!due.length) return { line: chat(game, who, turn), options: [more, bye] }
    if (!here.length) return last(`You have ${due.length === 1 ? `a ${nice(due[0]!.typeId)}` : `${due.length} things`} to post, and nothing with you. I can post the feeling of that for free.`)
    const able = here.filter(o => o.postage <= s.cash)
    const list = here.slice(0, 3).map(o => `The ${nice(o.typeId)} for ${o.buyer} is ${money(o.postage)}.`).join(' ')
    if (!able.length) return last(`${list} You have ${money(s.cash)}. I will wait here. It is my job.`)
    return {
      line: `${list} You get paid two days after I stamp it.`,
      options: [...able.slice(0, 3).map((o): Talk['options'][number] => [`Post the ${nice(o.typeId)}, ${money(o.postage)}`,
        doing(game, { type: 'ship', orderId: o.id }, () => `Stamped. Your ${money(o.price)} arrives ${whenLabel(s.now, o.payAt ?? s.now)}. Probably.`)]), ['Not now', () => null]],
    }
  }

  if (who === 'mom') {
    const dinner = powerOff(s) ? 'Dinner. The outlet is busy. ' : ''
    if (!s.owed) {
      const rent = nextRent(s)
      return { line: `${dinner}${chat(game, who, turn)}`, options: [more, ['When is rent?', () => last(`${money(rent.amount)}, ${whenLabel(s.now, rent.at)}. It is a shed, but it is our shed.`)], bye] }
    }
    const list = s.fridge.slice(-3).map(f => `${f.text}, ${f.amount < 0 ? `less ${money(-f.amount)}` : money(f.amount)}`).join('. ')
    const pay = (amount: number, label: string): Talk['options'][number] => [label,
      doing(game, { type: 'payDebt', amount }, () => (s.owed ? `Thank you. ${money(s.owed)} to go. I will update the fridge.` : 'All square. I am taking the list down. It leaves a mark on the fridge, but it is a good mark.'))]
    const half = Math.ceil(s.owed / 200) * 100
    const options: Talk['options'] = []
    if (s.cash >= s.owed) options.push(pay(s.owed, `Pay all of it, ${money(s.owed)}`))
    if (half < s.owed && s.cash >= half) options.push(pay(half, `Pay half, ${money(half)}`))
    if (!options.length && s.cash > 0) options.push(pay(s.cash, `Pay ${money(s.cash)}. It is everything I have`))
    return { line: `${dinner}You owe us ${money(s.owed)}.${list ? ` It is on the fridge. ${list}.` : ''}`, options: [...options, ['How are you, though?', () => last(chat(game, who, turn))], bye] }
  }

  if (who === 'landlord') {
    if (canRentApartment(s)) return last('The paint is drying. Come back next update.')
    const need = s.cash < T.APARTMENT ? `It is ${money(T.APARTMENT)} to move in. You are ${money(T.APARTMENT - s.cash)} short.` : 'You have the money.'
    const debt = s.owed ? ' And you owe your parents. I called them. Lovely people. Settle that first.' : ''
    return { line: turn ? joke(game, who, turn) : `${need}${debt}`, options: [['What is it like?', () => last(joke(game, who, turn))], bye] }
  }

  return { line: chat(game, who, turn, id), options: [more, bye] }
}

/** Standing in front of something you agreed to buy. Null if there is nothing left to buy. */
export function driveway(game: Game, purchaseId: string): Talk | null {
  const s = game.state
  const p = s.purchases.find(x => x.id === purchaseId)
  if (!p || p.state !== 'agreed') return null
  const lied = RANK.indexOf(p.condition) < RANK.indexOf(p.claims)
  const line = lied
    ? `The ad said “${CONDITION_NAMES[p.claims].toLowerCase()}”. Up close it is ${CONDITION_NAMES[p.condition].toLowerCase()}. They left a note: “Cash in the flowerpot.”`
    : `Just like the ad said: ${CONDITION_NAMES[p.condition].toLowerCase()}. They left a note: “Cash in the flowerpot.”`
  const leave: Talk['options'][number] = ['Leave it. Call it off', () => { game.dispatch({ type: 'walkAway', purchaseId }); return null }]
  const room = roomFor(s, p.typeId)
  const problem = s.cash < p.offer ? `It is ${money(p.offer)}. You have ${money(s.cash)}.` : room.ok ? '' : room.reason
  if (problem) return { line: `${line} ${problem}`, options: [['Come back later', () => null], leave] }
  return { line, options: [[`Pay ${money(p.offer)} and take it`, () => { const r = game.dispatch({ type: 'collect', purchaseId }); return r.ok ? null : last(r.reason) }], ['Come back later', () => null], leave] }
}
