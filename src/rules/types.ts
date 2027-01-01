export type Cents = number
export type Condition = 'junk' | 'worn' | 'good' | 'likeNew'
export type Size = 'small' | 'medium' | 'bulky'
export type Tone = 'honest' | 'hyped' | 'lying'
export type BuyerKind = 'ordinary' | 'lowballer' | 'noShow' | 'trader' | 'oversharer'

export type Where =
  | { at: 'curb'; spot: number }
  | { at: 'hands' }
  | { at: 'pockets' }
  | { at: 'bike' }
  /** Still in an open carton on the shed floor. */
  | { at: 'crate'; crateId: string }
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
  /** Also offered to people out of town, by post. */
  ships: boolean
  /** When it sells, the same ad goes up for the next one like it. */
  again: boolean
  /** Once sold for money: what you were left with after postage, and what it had cost you. */
  got?: Cents
  cost?: Cents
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
  /** Taken out of the inbox. */
  cleared?: boolean
  /** When the buyer will answer what you last said, and what you said. */
  pending: { at: number; ask: Cents } | null
  /** What they offer instead of money. */
  trade: { typeId: string; condition: Condition } | null
}

export interface Meetup {
  id: string
  threadId: string
  at: number
  price: Cents
  finalOffer: Cents | null
  state: 'booked' | 'waiting' | 'talking' | 'sold' | 'refused' | 'missed' | 'noShow'
  warned: boolean
  /** The last thing they said to your face, so a reload can pick up mid-conversation. */
  line: string
  place: 'shed' | 'gas'
  /** Whether they really mean to turn up. Never shown. */
  comes: boolean
  /** Extra minutes they agreed to wait. */
  extra: number
  /** How much of their life story you have listened to. */
  heard: number
}

/** Something you are buying from someone else's ad. */
export interface Purchase {
  id: string
  adKey: string
  typeId: string
  claims: Condition
  /** What it is really like. Shown once you are standing in front of it. */
  condition: Condition
  title: string
  seller: string
  /** What they want now. Comes down as you haggle. */
  asking: Cents
  /** The least they would take. Never shown. */
  lowest: Cents
  /** What you last offered, and what you will pay once agreed. */
  offer: Cents
  patience: number
  messages: Message[]
  driveway: number
  /** Collect it before this, or somebody else does. */
  until: number | null
  pending: { at: number; offer: Cents } | null
  unread: boolean
  /** Taken out of the inbox. */
  cleared?: boolean
  state: 'open' | 'agreed' | 'collected' | 'walked' | 'dead'
}

/** Something sold to a stranger out of town, by post. */
export interface Order {
  id: string
  listingId: string
  itemId: string
  typeId: string
  buyer: string
  price: Cents
  postage: Cents
  /** How many condition steps the ad lied by. */
  lie: number
  shipBy: number
  payAt: number | null
  refundAt: number | null
  state: 'ordered' | 'sent' | 'paid' | 'refunded' | 'cancelled'
}

/** A box from AliExcess. Gone once it is opened. */
export interface Delivery {
  id: string
  productId: string
  count: number
  paid: Cents
  orderedAt: number
  arrivesAt: number
  state: 'coming' | 'outside'
}

/** An open carton on the shed floor. What is in it says so itself. */
export interface Crate { id: string; productId: string; x: number; z: number; yaw: number }

/** Where the store's money came from and went. `before` is everything from before these were kept. */
export interface Totals { sales: Cents; factory: Cents; ads: Cents; fees: Cents; back: Cents; before: Cents }

/** Your Shoplift-ify store. Kept after it closes, in case you have not learned. */
export interface Store {
  open: boolean
  /** When the next weekly fee is due. */
  paidUntil: number
  name: string
  theme: string
  headline: string
  claims: string[]
  productId: string | null
  /** 0 until you set one. */
  price: Cents
  /** Bought today, or still running. */
  ads: { at: number; spent: Cents }[]
  /** Missing in stores from before the books were kept. */
  totals?: Totals
  /** Since it first opened, after ads, fees and refunds. */
  made: Cents
  days: { day: number; visitors: number; orders: number; ads: Cents; made: Cents }[]
  reviews: Review[]
}

/** Something a stranger bought from the store. You never see it. Neither, sometimes, do they. */
export interface Sale {
  id: string
  productId: string
  customer: string
  price: Cents
  cost: Cents
  at: number
  state: 'pending' | 'paid'
  trouble: Trouble | null
}

export interface Trouble {
  at: number
  /** How likely they are to be talked round. Only the words give it away. */
  mood: 'mild' | 'angry'
  text: string
  /** Refunded without you after this. */
  until: number
  state: 'coming' | 'open' | 'refunded' | 'discounted' | 'soothed' | 'ignored'
  /** What settling it cost you. */
  cost: Cents
}

export type PackSize = 1 | 5 | 10 | 25

/** Something you did to somebody. The town talks. */
export interface Deed { kind: 'sold' | 'lied' | 'missed' | 'listened' | 'refunded'; name: string; typeId: string; at: number }

export interface Review { stars: 1 | 2 | 3 | 4 | 5; text: string; at: number }

export interface GameState {
  version: 3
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
  /** Owed to your parents, since when, and what for. */
  owed: Cents
  owedSince: number | null
  fridge: { text: string; amount: Cents; at: number }[]
  rentsTaken: number
  bike: { x: number; z: number; yaw: number }
  thrift: { typeId: string; condition: Condition; price: Cents; sold: boolean }[]
  pawned: { typeId: string; at: number }[]
  purchases: Purchase[]
  orders: Order[]
  deeds: Deed[]
  deliveries: Delivery[]
  crates: Crate[]
  /** What the town has bought from you these last few days. */
  soldLately: { typeId: string; at: number }[]
  store: Store | null
  sales: Sale[]
  /** From home, newest first. */
  texts: { from: string; text: string; at: number }[]
}

export type Result = { ok: true } | { ok: false; reason: string }
export const OK: Result = { ok: true }
export const no = (reason: string): Result => ({ ok: false, reason })

export type Action =
  | { type: 'sleep'; force?: boolean }
  | { type: 'pickUp'; itemId: string }
  | { type: 'putDown'; itemId: string; zone: 'shed' | 'yard'; x: number; z: number; yaw: number }
  | { type: 'postListing'; itemId: string; tone: Tone; title: string; price: Cents; photo: string | null; photoScore: number; ships?: boolean; again?: boolean }
  | { type: 'removeListing'; listingId: string }
  | { type: 'reply'; threadId: string; move: 'accept' | 'hold' | 'ignore' | 'counter'; price?: Cents }
  | { type: 'chooseSlot'; threadId: string; at: number }
  | { type: 'read'; threadId: string }
  /** All the finished conversations, or just one. */
  | { type: 'clearChats'; id?: string }
  | { type: 'talk'; meetupId: string }
  | { type: 'answer'; meetupId: string; choice: 'accept' | 'refuse' | 'explain' | 'listen' }
  | { type: 'flag'; name: string }
  | { type: 'buyThrift'; index: number }
  | { type: 'pawn'; itemId: string }
  | { type: 'askSeller'; key: string; offer: Cents }
  | { type: 'answerSeller'; purchaseId: string; move: 'raise' | 'agree' | 'drop'; offer?: Cents }
  | { type: 'readSeller'; purchaseId: string }
  | { type: 'collect'; purchaseId: string }
  | { type: 'walkAway'; purchaseId: string }
  | { type: 'ship'; orderId: string }
  | { type: 'strap' }
  | { type: 'unstrap' }
  | { type: 'parkBike'; x: number; z: number; yaw: number }
  | { type: 'payDebt'; amount: Cents }
  | { type: 'orderGoods'; lines: { productId: string; count: PackSize }[] }
  | { type: 'openBox'; deliveryId: string; x: number; z: number; yaw: number }
  | { type: 'takeOut'; crateId: string }
  | { type: 'openStore' }
  | { type: 'closeStore' }
  | { type: 'editStore'; change: Partial<Pick<Store, 'name' | 'theme' | 'headline' | 'claims' | 'productId' | 'price'>> }
  | { type: 'buyAds'; amount: Cents }
  | { type: 'answerComplaint'; saleId: string; move: 'refund' | 'discount' | 'apologise' }
  | { type: 'text'; meetupId: string; move: 'onMyWay' | 'late' | 'cancel' }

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
  /** They were never going to turn up. */
  | { type: 'buyerNotComing'; meetupId: string }
  /** `got`: the id of what a trader gave you instead of money. */
  | { type: 'sold'; meetupId: string; itemId: string; price: Cents; got: string | null }
  | { type: 'sellerAnswered'; purchaseId: string }
  | { type: 'orderPlaced' | 'orderPaid' | 'orderRefunded' | 'orderCancelled'; orderId: string }
  | { type: 'charged'; amount: Cents; short: Cents; why: string; /** For something the store did. */ store: boolean }
  | { type: 'boxArrived'; deliveryId: string }
  /** `average`: how good the things inside are, 0 to 1. */
  | { type: 'boxOpened'; crateId: string; average: number }
  | { type: 'storeSale' | 'complaint'; saleId: string }
  | { type: 'storePaid'; amount: Cents }
  | { type: 'debtCleared' }
  | { type: 'meetupMissed'; meetupId: string }
  | { type: 'meetupFailed'; meetupId: string; why: 'lie' | 'price' | 'cancelled' }

/** What each rules module is given to work with. */
export interface Ctx {
  s: GameState
  rng: import('./rng').Rng
  emit(e: GameEvent): void
  id(prefix: string): string
}
