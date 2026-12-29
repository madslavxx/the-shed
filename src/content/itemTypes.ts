import type { Cents, Size, Tone } from '../rules/types'

export interface ItemType {
  id: string
  name: string
  category: string
  value: Cents
  size: Size
  /** Which 3D model to build. */
  model: string
  /** Where it turns up. */
  found: ('curb' | 'thrift')[]
  /** The ad text for each way of describing it. */
  blurbs: Record<Tone, string>
  /** What you admit to when you explain the problem face to face. */
  flaw: string
}

export const ITEM_TYPES: ItemType[] = [
  {
    id: 'chair3', name: 'Chair, 3 legs', category: 'Furniture', value: 3000, size: 'bulky', model: 'chair3', found: ['curb', 'thrift'],
    blurbs: {
      honest: 'Chair. Has three legs. It used to have four. Sit carefully or lean.',
      hyped: 'Minimalist tripod seating. Engages your core while you eat soup.',
      lying: 'Chair in perfect condition with all of its legs. Do not count them.',
    },
    flaw: 'So the fourth leg is more of a memory.',
  },
  {
    id: 'shoe', name: 'Left shoe, size 11', category: 'Clothes', value: 2000, size: 'small', model: 'shoe', found: ['curb'],
    blurbs: {
      honest: 'One left shoe. There is no right shoe. I have looked.',
      hyped: 'Rare solo sneaker. Half the shoe, twice the exclusivity.',
      lying: 'Pair of shoes, never worn. The second one is just out of frame.',
    },
    flaw: 'It is only the left. It was always only the left.',
  },
  {
    id: 'tv', name: 'TV, sound only', category: 'Electronics', value: 9000, size: 'medium', model: 'tv', found: ['curb', 'thrift'],
    blurbs: {
      honest: 'TV with great sound and no picture. Ideal for people who like radio but own a wall.',
      hyped: 'Screen-free television. Reduces eye strain by one hundred percent.',
      lying: 'TV works perfectly. It is just off in the photo to save power.',
    },
    flaw: 'The picture is, let us say, up to your imagination.',
  },
  {
    id: 'bike', name: "Kid's bike, fast", category: 'Sports', value: 8000, size: 'medium', model: 'bike', found: ['curb', 'thrift'],
    blurbs: {
      honest: "Kid's bike. Goes fast. Stopping is a separate skill.",
      hyped: 'Pre-tuned downhill racer. Previous owner has retired from the sport at age seven.',
      lying: 'Bike with brand new brakes, front and back. Both of them.',
    },
    flaw: 'The brakes are your shoes. Good shoes, though.',
  },
  {
    id: 'tote', name: 'Mystery tote', category: 'Mystery', value: 5000, size: 'medium', model: 'tote', found: ['curb', 'thrift'],
    blurbs: {
      honest: 'Sealed tote. Something inside slides. I am not opening it and neither should you.',
      hyped: 'Mystery box, unboxing content guaranteed. Could be anything. Could be many things.',
      lying: 'Tote full of vintage collectibles. I checked. They are very vintage.',
    },
    flaw: 'It made a noise on the way here. I would not worry about it.',
  },
  {
    id: 'bench', name: 'Bench, used once', category: 'Sports', value: 16000, size: 'bulky', model: 'bench', found: ['curb', 'thrift'],
    blurbs: {
      honest: 'Weight bench. Used once, on January 2nd. Mostly held laundry after that.',
      hyped: 'Transformation station. The bench is ready. The question is whether you are.',
      lying: 'Professional gym bench. Belonged to a champion. I will not say of what.',
    },
    flaw: 'One of the bolts is a crayon. A strong crayon.',
  },
  {
    id: 'console', name: 'Game console, no trades', category: 'Electronics', value: 18000, size: 'small', model: 'console', found: ['curb', 'thrift'],
    blurbs: {
      honest: 'Game console. Works if you put a book on it. Book included.',
      hyped: 'Retro gaming powerhouse. They do not make them like this now, for legal reasons.',
      lying: 'Console, opened once to check it was perfect. It was perfect.',
    },
    flaw: 'It needs the book on top. The book is part of the machine now.',
  },
  {
    id: 'lamp', name: 'Goose lamp', category: 'Furniture', value: 7000, size: 'medium', model: 'lamp', found: ['curb', 'thrift'],
    blurbs: {
      honest: 'Lamp shaped like a goose. The bulb is where you think it is.',
      hyped: 'Statement lighting. The statement is goose.',
      lying: 'Designer goose lamp from a famous gallery. The gallery closed. Unrelated.',
    },
    flaw: 'It honks when it gets warm. I do not know why. It has no speaker.',
  },
  {
    id: 'cables', name: 'Box of cables', category: 'Electronics', value: 3000, size: 'small', model: 'cables', found: ['curb'],
    blurbs: {
      honest: 'Box of cables. One of them is the one you need. I do not know which.',
      hyped: 'Complete connectivity solution covering every device from 1994 to 2009.',
      lying: 'Box of brand new cables, neatly labelled. The labels fell off just now.',
    },
    flaw: 'They are one cable now, really. They have become one.',
  },
  {
    id: 'breadmaker', name: 'Bread maker', category: 'Kitchen', value: 6000, size: 'medium', model: 'breadmaker', found: ['curb', 'thrift'],
    blurbs: {
      honest: 'Bread maker. Still contains the first loaf. It is part of the structure.',
      hyped: 'Start your artisan bakery empire today. Loaf included as proof of concept.',
      lying: 'Unused bread maker, fresh from the box. That smell is just how new they are.',
    },
    flaw: 'The loaf does not come out. We have all accepted it.',
  },
  {
    id: 'recliner', name: 'Recliner, stuck open', category: 'Furniture', value: 40000, size: 'bulky', model: 'recliner', found: ['thrift'],
    blurbs: {
      honest: 'Recliner. It reclined in 2011 and has not come back up. Neither did my uncle.',
      hyped: 'Zero-gravity lounge pod. Commit to relaxing. You will not have a choice.',
      lying: 'Recliner in perfect working order. It is just resting in the photo.',
    },
    flaw: 'It only does the one position. It is a good position.',
  },
  {
    id: 'mirror', name: 'Mirror, slightly late', category: 'Furniture', value: 14000, size: 'medium', model: 'mirror', found: ['curb', 'thrift'],
    blurbs: {
      honest: 'Mirror. The reflection is a bit behind. You get used to it. It gets used to you.',
      hyped: 'Smart mirror with built-in replay. See yourself the way you were.',
      lying: 'Completely normal mirror. I have checked it and so has the other me.',
    },
    flaw: 'It blinked first. That is all I will say.',
  },
  {
    id: 'jacket', name: 'Leather jacket, was cool', category: 'Clothes', value: 35000, size: 'small', model: 'jacket', found: ['thrift'],
    blurbs: {
      honest: 'Leather jacket. It was cool once and so was I. Smells of a concert.',
      hyped: 'Heritage outerwear with authentic main character energy. Collar goes up.',
      lying: 'Real leather, never worn, belonged to a rock star you have definitely heard of.',
    },
    flaw: 'The zip works if you believe in it. The lining is a different jacket.',
  },
  {
    id: 'dress', name: 'Wedding dress, unused', category: 'Clothes', value: 55000, size: 'medium', model: 'dress', found: ['thrift'],
    blurbs: {
      honest: 'Wedding dress. Never used. It is a long story and I am in a better place now.',
      hyped: 'Statement gown. Works for weddings, dinners, and winning arguments.',
      lying: 'Brand new designer dress, straight from the shop. There was no incident.',
    },
    flaw: 'There is some cake on it. Nobody ate the cake. It was more of a throwing cake.',
  },
  {
    id: 'boots', name: 'Cowboy boots, squeaky', category: 'Clothes', value: 13000, size: 'small', model: 'boots', found: ['curb', 'thrift'],
    blurbs: {
      honest: 'Cowboy boots. Both of them. They squeak on the left and apologise on the right.',
      hyped: 'Frontier footwear. Every step announces that a decision-maker has arrived.',
      lying: 'Silent, pristine boots that have never met a horse or a puddle.',
    },
    flaw: 'They are loud. You will never surprise anyone again.',
  },
  {
    id: 'dollhouse', name: 'Haunted dollhouse', category: 'Toys', value: 18000, size: 'medium', model: 'dollhouse', found: ['curb', 'thrift'],
    blurbs: {
      honest: 'Dollhouse. Four rooms, one resident. I did not buy a resident.',
      hyped: 'Luxury four-room property, fully furnished, tenant included. Great yield.',
      lying: 'Ordinary dollhouse. The little light goes on because of the wiring.',
    },
    flaw: 'There is no wiring. I have looked. It looked back.',
  },
  {
    id: 'bear', name: 'Bear with eyes', category: 'Toys', value: 4000, size: 'small', model: 'bear', found: ['curb', 'thrift'],
    blurbs: {
      honest: 'Stuffed bear. The eyes are not from a bear. They follow the snacks.',
      hyped: 'Emotional support bear with premium eye contact technology.',
      lying: 'Cuddly bear, brand new, loved by children who are all fine.',
    },
    flaw: 'You can turn it to the wall. It will not stay that way.',
  },
  {
    id: 'train', name: 'Train set, one train', category: 'Toys', value: 32500, size: 'medium', model: 'train', found: ['thrift'],
    blurbs: {
      honest: 'Train set. One train, no carriages. It goes round and thinks about things.',
      hyped: 'Vintage rail empire starter kit. Scale it. Own the whole loop.',
      lying: 'Complete train set with all twelve carriages. They are in the tunnel.',
    },
    flaw: 'There is no tunnel. There is only the one train, going home to nobody.',
  },
  {
    id: 'drill', name: 'Drill, one speed', category: 'Tools', value: 12000, size: 'small', model: 'drill', found: ['curb', 'thrift'],
    blurbs: {
      honest: 'Cordless drill. One speed. The speed is regret.',
      hyped: 'High-torque hustle machine. Put holes in things. Put holes in excuses.',
      lying: 'Barely used drill with fully adjustable speed and a calm personality.',
    },
    flaw: 'Once it starts you have to wait. It knows when the job is done.',
  },
  {
    id: 'ladder', name: 'Short ladder', category: 'Tools', value: 7000, size: 'bulky', model: 'ladder', found: ['curb'],
    blurbs: {
      honest: 'Ladder. Two rungs were lost. You can reach most of what you want.',
      hyped: 'Compact success ladder. Fewer steps to the top than any competitor.',
      lying: 'Full-size ladder. It is just further away than it looks in the photo.',
    },
    flaw: 'The missing rungs are the important ones. Take long steps.',
  },
  {
    id: 'toolbox', name: 'Toolbox, locked', category: 'Tools', value: 15000, size: 'medium', model: 'toolbox', found: ['curb', 'thrift'],
    blurbs: {
      honest: 'Toolbox. Locked. It rattles like it has everything you need. The key is inside.',
      hyped: 'Secure professional tool vault. Security this good means it is worth it.',
      lying: 'Complete set of tools. I opened it this morning and counted them all.',
    },
    flaw: 'I have never seen inside. For all I know it is a second, smaller toolbox.',
  },
  {
    id: 'golf', name: 'Golf clubs, angry', category: 'Sports', value: 45000, size: 'medium', model: 'golf', found: ['thrift'],
    blurbs: {
      honest: 'Golf clubs. Two are bent from the ninth hole. The ninth hole knows what it did.',
      hyped: 'Networking equipment. Deals happen on the green. Be on the green.',
      lying: 'Tournament clubs, all perfectly straight, from a very peaceful owner.',
    },
    flaw: 'The putter has been in a lake. It came back on its own.',
  },
  {
    id: 'fondue', name: 'Fondue set, one fork', category: 'Kitchen', value: 5000, size: 'small', model: 'fondue', found: ['curb', 'thrift'],
    blurbs: {
      honest: 'Fondue set. One fork. It is for people who have made peace with dining alone.',
      hyped: 'Interactive cheese experience for the modern minimalist. One fork. One focus.',
      lying: 'Fondue set for eight with all eight forks. The others are being washed.',
    },
    flaw: 'There were eight of us that night. We do not talk about the forks.',
  },
  {
    id: 'espresso', name: 'Espresso machine, loud', category: 'Kitchen', value: 60000, size: 'medium', model: 'espresso', found: ['thrift'],
    blurbs: {
      honest: 'Espresso machine. Makes great coffee and a noise like a ferry leaving.',
      hyped: 'Wake up at 4 AM like a winner. So will everyone on your street.',
      lying: 'Whisper-quiet cafe machine. The neighbours moved for other reasons.',
    },
    flaw: 'It screams a bit at the end. That is how you know it is ready.',
  },
  {
    id: 'painting', name: 'Painting that looks back', category: 'Mystery', value: 52500, size: 'medium', model: 'painting', found: ['thrift'],
    blurbs: {
      honest: 'Oil painting of a man. I do not know who he is. He seems to know who I am.',
      hyped: 'Investment-grade portrait. Art only goes up. He has already gone up twice.',
      lying: 'Signed by a very famous painter. The signature is on the back of his head.',
    },
    flaw: 'He was smiling when I bought it. I would not read into that.',
  },
  {
    id: 'vase', name: 'Vase with a lid', category: 'Mystery', value: 9000, size: 'small', model: 'vase', found: ['curb', 'thrift'],
    blurbs: {
      honest: 'Vase with a lid. Quite heavy. I would not use it for flowers. I would not open it.',
      hyped: 'Bold ceramic centrepiece. Guests will ask who made it. Do not ask who is in it.',
      lying: 'Empty vase. It has always been empty. The name on it is the brand.',
    },
    flaw: 'So it might be somebody called Harold. Harold is no trouble.',
  },
  {
    id: 'trophy', name: 'Trophy, second place', category: 'Mystery', value: 4000, size: 'small', model: 'trophy', found: ['curb', 'thrift'],
    blurbs: {
      honest: 'Trophy for second place. It does not say in what. It does say how many entered.',
      hyped: 'Award-winning award. Put it behind you on video calls and say nothing.',
      lying: 'First place trophy. The two is a design feature.',
    },
    flaw: 'Two people entered. It is engraved on the back, quite deeply.',
  },
  {
    id: 'typewriter', name: 'Typewriter, no E', category: 'Electronics', value: 31500, size: 'medium', model: 'typewriter', found: ['thrift'],
    blurbs: {
      honest: 'Typ writ r. It has  v rything  xc pt on  l tt r. You will not notic .',
      hyped: 'Distraction-free writing device. No screen, no apps, no fifth letter.',
      lying: 'Typewriter with a full alphabet, all twenty-five letters of it.',
    },
    flaw: 'It is the E. You do not know how much you use it until you write to Eve.',
  },
  {
    id: 'record', name: 'Record player, one record', category: 'Electronics', value: 37500, size: 'medium', model: 'record', found: ['thrift'],
    blurbs: {
      honest: 'Record player. Comes with one record, stuck in it. It is whale sounds. Side B is worse.',
      hyped: 'Warm analogue sound for people with taste. The taste is whales.',
      lying: 'Record player with a full collection. I just do not want to list them all.',
    },
    flaw: 'It cannot play anything else. It has chosen the whales.',
  },
  {
    id: 'keyboard', name: 'Keyboard, demo song only', category: 'Electronics', value: 42500, size: 'bulky', model: 'keyboard', found: ['thrift'],
    blurbs: {
      honest: 'Electric keyboard. Every key plays the same demo song. It is quite a good song.',
      hyped: 'Instant musical genius. Press anything. Collect applause.',
      lying: 'Fully working concert keyboard. I just happen to really like this song.',
    },
    flaw: 'It is the same song every time. It is in my dreams now. It is yours after this.',
  },
  {
    id: 'ham', name: 'Whole ham', category: 'Kitchen', value: 800, size: 'small', model: 'ham', found: [],
    blurbs: {
      honest: 'Ham. I was given it instead of money. I do not know how old it is. Older than the deal.',
      hyped: 'Protein asset with strong fundamentals. Holds its shape in any market.',
      lying: 'Fresh ham from a farm. The farm is lovely. The ham talks about it.',
    },
    flaw: 'It has been to four meetups. It has seen more of this town than you.',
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

/** How you say it in the middle of a sentence. A TV stays a TV, and “Toolbox, locked” is just a toolbox. */
export const nameOf = (id: string) => itemType(id).name.replace(/,.*/, '').replace(/^[A-Z](?![A-Z])/, c => c.toLowerCase())
