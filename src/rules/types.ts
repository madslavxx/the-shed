export type Cents = number
export type Condition = 'junk' | 'worn' | 'good' | 'likeNew'
export type Size = 'small' | 'medium' | 'bulky'
export type Tone = 'honest' | 'hyped' | 'lying'
export type BuyerKind = 'ordinary' | 'lowballer'

export type Where =
  | { at: 'curb'; spot: number }
  | { at: 'hands' }
  | { at: 'pockets' }
  | { at: 'placed'; zone: 'shed' | 'yard'; x: number; z: number; yaw: number }

export interface Item {
  id: string
  typeId: string
  condition: Condition
  paid: Cents
  where: Where
  /** When it appeared, for clearing old curb finds. */
  since: number
  /** Times a buyer caught a lie about it. */
  caught: number
}

export interface Listing {
  id: string
  itemId: string
  photo: string | null
  photoScore: number
  tone: Tone
  title: string
  price: Cents
  postedAt: number
  status: 'live' | 'agreed' | 'sold' | 'removed'
}

export interface Buyer {
  id: string
  name: string
  kind: BuyerKind
  /** The most they would ever pay. Never shown. */
  max: Cents
  patience: number
  look: number
}

export interface Message { from: 'me' | 'them'; text: string; at: number }

export interface Thread {
  id: string
  listingId: string
  buyer: Buyer
  messages: Message[]
  offer: Cents
  agreed: Cents | null
  slots: number[]
  state: 'open' | 'scheduling' | 'booked' | 'dead'
  unread: boolean
  /** When the buyer will answer what you last said, and what you said. */
  pending: { at: number; ask: Cents } | null
}

export interface Meetup {
  id: string
  threadId: string
  at: number
  price: Cents
  finalOffer: Cents | null
  state: 'booked' | 'waiting' | 'talking' | 'sold' | 'refused' | 'missed'
  warned: boolean
  /** The last thing they said to your face, so a reload can pick up mid-conversation. */
  line: string
}

export interface Review { stars: 1 | 2 | 3 | 4 | 5; text: string; at: number }

export interface GameState {
  version: 1
  seed: number
  rng: number
  nextId: number
  /** Minutes since day 1, 00:00. */
  now: number
  cash: Cents
  items: Item[]
  listings: Listing[]
  threads: Thread[]
  meetups: Meetup[]
  reviews: Review[]
  stats: { sold: number; earned: Cents }
  worth: { day: number; total: Cents }[]
  flags: Record<string, boolean>
}

export type Result = { ok: true } | { ok: false; reason: string }
export const OK: Result = { ok: true }
export const no = (reason: string): Result => ({ ok: false, reason })

export type Action =
  | { type: 'sleep'; force?: boolean }
  | { type: 'pickUp'; itemId: string }
  | { type: 'putDown'; itemId: string; zone: 'shed' | 'yard'; x: number; z: number; yaw: number }
  | { type: 'postListing'; itemId: string; tone: Tone; title: string; price: Cents; photo: string | null; photoScore: number }
  | { type: 'removeListing'; listingId: string }
  | { type: 'reply'; threadId: string; move: 'accept' | 'hold' | 'ignore' | 'counter'; price?: Cents }
  | { type: 'chooseSlot'; threadId: string; at: number }
  | { type: 'read'; threadId: string }
  | { type: 'talk'; meetupId: string }
  | { type: 'answer'; meetupId: string; choice: 'accept' | 'refuse' | 'explain' }
  | { type: 'flag'; name: string }

export type GameEvent =
  | { type: 'minutePassed' }
  /** An action went through. Comes after anything more specific. */
  | { type: 'changed' }
  /** A different game was put in place of this one. */
  | { type: 'loaded' }
  | { type: 'dayStarted'; day: number; passedOut: boolean }
  | { type: 'itemMoved'; itemId: string }
  | { type: 'threadOpened'; threadId: string }
  | { type: 'messageReceived'; threadId: string }
  | { type: 'meetupBooked'; meetupId: string }
  | { type: 'buyerArriving'; meetupId: string }
  | { type: 'buyerArrived'; meetupId: string }
  | { type: 'buyerSaid'; meetupId: string; text: string }
  | { type: 'sold'; meetupId: string; itemId: string; price: Cents }
  | { type: 'meetupMissed'; meetupId: string }
  | { type: 'meetupFailed'; meetupId: string; why: 'lie' | 'price' }

/** What each rules module is given to work with. */
export interface Ctx {
  s: GameState
  rng: import('./rng').Rng
  emit(e: GameEvent): void
  id(prefix: string): string
}
