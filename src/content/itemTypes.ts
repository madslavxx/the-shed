import type { Cents, Size, Tone } from '../rules/types'

export interface ItemType {
  id: string
  name: string
  category: string
  value: Cents
  size: Size
  /** Which 3D model to build. */
  model: string
  /** The ad text for each way of describing it. */
  blurbs: Record<Tone, string>
  /** What you admit to when you explain the problem face to face. */
  flaw: string
}

export const ITEM_TYPES: ItemType[] = [
  {
    id: 'chair3', name: 'Chair, 3 legs', category: 'Furniture', value: 3000, size: 'bulky', model: 'chair3',
    blurbs: {
      honest: 'Chair. Has three legs. It used to have four. Sit carefully or lean.',
      hyped: 'Minimalist tripod seating. Engages your core while you eat soup.',
      lying: 'Chair in perfect condition with all of its legs. Do not count them.',
    },
    flaw: 'So the fourth leg is more of a memory.',
  },
  {
    id: 'shoe', name: 'Left shoe, size 11', category: 'Clothes', value: 1000, size: 'small', model: 'shoe',
    blurbs: {
      honest: 'One left shoe. There is no right shoe. I have looked.',
      hyped: 'Rare solo sneaker. Half the shoe, twice the exclusivity.',
      lying: 'Pair of shoes, never worn. The second one is just out of frame.',
    },
    flaw: 'It is only the left. It was always only the left.',
  },
  {
    id: 'tv', name: 'TV, sound only', category: 'Electronics', value: 4500, size: 'medium', model: 'tv',
    blurbs: {
      honest: 'TV with great sound and no picture. Ideal for people who like radio but own a wall.',
      hyped: 'Screen-free television. Reduces eye strain by one hundred percent.',
      lying: 'TV works perfectly. It is just off in the photo to save power.',
    },
    flaw: 'The picture is, let us say, up to your imagination.',
  },
  {
    id: 'bike', name: "Kid's bike, fast", category: 'Sports', value: 4000, size: 'medium', model: 'bike',
    blurbs: {
      honest: "Kid's bike. Goes fast. Stopping is a separate skill.",
      hyped: 'Pre-tuned downhill racer. Previous owner has retired from the sport at age seven.',
      lying: 'Bike with brand new brakes, front and back. Both of them.',
    },
    flaw: 'The brakes are your shoes. Good shoes, though.',
  },
  {
    id: 'tote', name: 'Mystery tote', category: 'Mystery', value: 2500, size: 'medium', model: 'tote',
    blurbs: {
      honest: 'Sealed tote. Something inside slides. I am not opening it and neither should you.',
      hyped: 'Mystery box, unboxing content guaranteed. Could be anything. Could be many things.',
      lying: 'Tote full of vintage collectibles. I checked. They are very vintage.',
    },
    flaw: 'It made a noise on the way here. I would not worry about it.',
  },
  {
    id: 'bench', name: 'Bench, used once', category: 'Sports', value: 8000, size: 'bulky', model: 'bench',
    blurbs: {
      honest: 'Weight bench. Used once, on January 2nd. Mostly held laundry after that.',
      hyped: 'Transformation station. The bench is ready. The question is whether you are.',
      lying: 'Professional gym bench. Belonged to a champion. I will not say of what.',
    },
    flaw: 'One of the bolts is a crayon. A strong crayon.',
  },
  {
    id: 'console', name: 'Game console, no trades', category: 'Electronics', value: 9000, size: 'small', model: 'console',
    blurbs: {
      honest: 'Game console. Works if you put a book on it. Book included.',
      hyped: 'Retro gaming powerhouse. They do not make them like this now, for legal reasons.',
      lying: 'Console, opened once to check it was perfect. It was perfect.',
    },
    flaw: 'It needs the book on top. The book is part of the machine now.',
  },
  {
    id: 'lamp', name: 'Goose lamp', category: 'Furniture', value: 3500, size: 'medium', model: 'lamp',
    blurbs: {
      honest: 'Lamp shaped like a goose. The bulb is where you think it is.',
      hyped: 'Statement lighting. The statement is goose.',
      lying: 'Designer goose lamp from a famous gallery. The gallery closed. Unrelated.',
    },
    flaw: 'It honks when it gets warm. I do not know why. It has no speaker.',
  },
  {
    id: 'cables', name: 'Box of cables', category: 'Electronics', value: 1500, size: 'small', model: 'cables',
    blurbs: {
      honest: 'Box of cables. One of them is the one you need. I do not know which.',
      hyped: 'Complete connectivity solution covering every device from 1994 to 2009.',
      lying: 'Box of brand new cables, neatly labelled. The labels fell off just now.',
    },
    flaw: 'They are one cable now, really. They have become one.',
  },
  {
    id: 'breadmaker', name: 'Bread maker', category: 'Kitchen', value: 3000, size: 'medium', model: 'breadmaker',
    blurbs: {
      honest: 'Bread maker. Still contains the first loaf. It is part of the structure.',
      hyped: 'Start your artisan bakery empire today. Loaf included as proof of concept.',
      lying: 'Unused bread maker, fresh from the box. That smell is just how new they are.',
    },
    flaw: 'The loaf does not come out. We have all accepted it.',
  },
]

const byId = new Map(ITEM_TYPES.map(t => [t.id, t]))

export function itemType(id: string): ItemType {
  const t = byId.get(id)
  if (!t) throw new Error(`Unknown item type: ${id}`)
  return t
}

/** Told to the player. What the thing is worth never is. */
export const CONDITION_NAMES = { junk: 'junk', worn: 'worn', good: 'good', likeNew: 'like new' } as const
