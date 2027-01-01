import { PLACES } from '../content/places'
import { nameOf } from '../content/itemTypes'
import { product } from '../content/products'
import { clockOf } from '../rules/clock'
import type { Game } from '../rules/game'
import type { GameEvent } from '../rules/types'
import { dealOf } from '../rules/meetups'
import { money } from '../rules/money'
import { soFar } from '../rules/store'

/** Tells you about people coming to the shed. News from while you were asleep waits for `awake`. */
export function createBuyerNews(game: Game, say: { tell(title: string, text: string): void; late(): void }) {
  let slept = false
  let missed: string[] = []
  let boxes: string[] = []
  /** Sold in the last hour, to be told all at once. */
  let orders: { from: number; ids: string[] } | null = null
  const night = { sold: 0, paid: 0, upset: 0, gone: 0, short: 0 }
  const storeName = () => game.state.store?.name ?? 'Your store'
  const people = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
  const forget = () => { orders = null; Object.assign(night, { sold: 0, paid: 0, upset: 0, gone: 0, short: 0 }) }

  const coming = (id: string) => {
    const d = dealOf(game.state, id)
    if (d) say.tell(`${d.t.buyer.name} is on the way`, `for the ${d.name}. ${d.m.place === 'shed' ? 'Be home' : `Be at ${PLACES[d.m.place].name}`} at ${clockOf(d.m.at).label}.`)
  }
  const here = (id: string) => {
    const d = dealOf(game.state, id)
    if (d) say.tell(`${d.t.buyer.name} is here`, `for the ${d.name}. ${d.m.place === 'shed' ? 'Go outside.' : `They are at ${PLACES[d.m.place].name}.`}`)
  }

  const storeNews = (e: GameEvent) => {
    const s = game.state
    if (e.type === 'storeSale') {
      if (game.sleeping) night.sold++
      else (orders ??= { from: s.now, ids: [] }).ids.push(e.saleId)
    } else if (e.type === 'minutePassed' && orders && !game.sleeping && s.now >= orders.from + 60) {
      const count = new Map<string, number>()
      for (const id of orders.ids) { const p = s.sales.find(x => x.id === id)?.productId; if (p) count.set(p, (count.get(p) ?? 0) + 1) }
      say.tell(`${people(orders.ids.length, 'stranger', 'strangers')} bought something`, `${[...count].map(([p, n]) => `${n} × ${nameOf(p)}`).join(', ')}, from ${storeName()}.`)
      orders = null
    } else if (e.type === 'storePaid') {
      // Less than nothing arrives as a charge, below.
      if (game.sleeping) night.paid += Math.max(0, e.amount)
      else if (e.amount > 0) say.tell(`${money(e.amount)} from ${storeName()}`, 'Strangers paid. You were not even there.')
    } else if (e.type === 'complaint') {
      const x = s.sales.find(y => y.id === e.saleId)
      if (game.sleeping) night.upset++
      else if (x?.trouble) say.tell(`${x.customer} wrote to your store`, x.trouble.text)
    } else if (e.type === 'charged' && e.store && game.sleeping) {
      night.gone += e.amount
      night.short += e.short
    } else if (e.type === 'charged' && e.store && (e.short || !e.why.endsWith('money back'))) {
      // The app says what an answer cost. Everything else would just be money gone missing.
      say.tell(`${money(e.amount)} gone`, `${e.why}.${e.short ? ` ${money(e.short)} of it is on the fridge now.` : ''}`)
    }
  }
  const boxesLeft = (ids: string[]) => {
    const [d] = game.state.deliveries.filter(x => ids.includes(x.id))
    if (!d) return
    say.tell('Something has been left at the shed', ids.length > 1 ? `${ids.length} boxes came while you slept. They are by the door.` : `${d.count} × ${product(d.productId).listedAs}. It is by the door.`)
  }

  game.on(e => {
    if (e.type === 'loaded') { slept = false; missed = []; boxes = []; forget() }
    storeNews(e)
    if (e.type === 'boxArrived') { if (game.sleeping) boxes.push(e.deliveryId); else boxesLeft([e.deliveryId]) }
    if (e.type === 'buyerNotComing' && !game.sleeping) {
      const d = dealOf(game.state, e.meetupId)
      if (d) say.tell(`${d.t.buyer.name} is not coming`, 'They sent a reason. Your ad is back up.')
    }
    if (e.type !== 'buyerArriving' && e.type !== 'buyerArrived' && e.type !== 'meetupMissed') return
    if (game.sleeping) {
      if (e.type === 'meetupMissed') missed.push(e.meetupId)
    } else if (e.type === 'buyerArriving') coming(e.meetupId)
    else if (e.type === 'buyerArrived') here(e.meetupId)
    else say.late()
  })
  game.on(e => { if (e.type === 'dayStarted') slept = true })

  return {
    /** Call once you can see again. Says only what is still true. */
    awake() {
      if (!slept) return
      slept = false
      for (const id of missed) {
        const d = dealOf(game.state, id)
        if (d) say.tell(`You slept through ${d.t.buyer.name}.`, `They came for the ${d.name} and left a review.`)
      }
      if (missed.length) say.late()
      missed = []
      boxesLeft(boxes)
      boxes = []
      // Whoever bought just before you lay down counts too.
      night.sold += orders?.ids.length ?? 0
      const said = [
        night.sold && `${people(night.sold, 'stranger', 'strangers')} bought something.`,
        night.paid && `It paid you ${money(night.paid)}.`,
        night.gone && `It cost you ${money(night.gone)}.`,
        night.short && `${money(night.short)} of that is on the fridge now.`,
        night.upset && `${people(night.upset, 'person', 'people')} wrote to complain.`,
        (night.paid || night.gone) && soFar(game.state) && `You are ${money(Math.abs(soFar(game.state)))} ${soFar(game.state) < 0 ? 'behind' : 'ahead'} so far.`,
      ].filter(Boolean)
      if (said.length) say.tell(`${storeName()}, while you slept`, said.join(' '))
      forget()
      for (const m of game.state.meetups) {
        if (m.state === 'waiting') here(m.id)
        else if (m.state === 'booked' && m.warned) coming(m.id)
      }
    },
  }
}
