import { PLACES } from '../content/places'
import { product } from '../content/products'
import { clockOf } from '../rules/clock'
import type { Game } from '../rules/game'
import { dealOf } from '../rules/meetups'

/** Tells you about people coming to the shed. News from while you were asleep waits for `awake`. */
export function createBuyerNews(game: Game, say: { tell(title: string, text: string): void; late(): void }) {
  let slept = false
  let missed: string[] = []
  let boxes: string[] = []

  const coming = (id: string) => {
    const d = dealOf(game.state, id)
    if (d) say.tell(`${d.t.buyer.name} is on the way`, `for the ${d.name}. ${d.m.place === 'shed' ? 'Be home' : `Be at ${PLACES[d.m.place].name}`} at ${clockOf(d.m.at).label}.`)
  }
  const here = (id: string) => {
    const d = dealOf(game.state, id)
    if (d) say.tell(`${d.t.buyer.name} is here`, `for the ${d.name}. ${d.m.place === 'shed' ? 'Go outside.' : `They are at ${PLACES[d.m.place].name}.`}`)
  }

  const boxesLeft = (ids: string[]) => {
    const [d] = game.state.deliveries.filter(x => ids.includes(x.id))
    if (!d) return
    say.tell('Something has been left at the shed', ids.length > 1 ? `${ids.length} boxes came while you slept. They are by the door.` : `${d.count} × ${product(d.productId).listedAs}. It is by the door.`)
  }

  game.on(e => {
    if (e.type === 'loaded') { slept = false; missed = []; boxes = [] }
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
      for (const m of game.state.meetups) {
        if (m.state === 'waiting') here(m.id)
        else if (m.state === 'booked' && m.warned) coming(m.id)
      }
    },
  }
}
