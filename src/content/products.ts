/** What AliExcess says about the things it sells. `id` is also the item type of what really arrives. */
export interface Product {
  id: string
  listedAs: string
  /** How good it can be, 0 to 1. Each game picks a point in between. Never shown. */
  quality: [low: number, high: number]
  /** Both kinds leave five stars. `good` ones come from people who got a working one. */
  reviews: { good: string[]; bad: string[] }
}

const p = (id: string, listedAs: string, low: number, high: number, good: string[], bad: string[]): Product =>
  ({ id, listedAs, quality: [low, high], reviews: { good, bad } })

export const PRODUCTS: Product[] = [
  p('fan', 'Personal Wind, Loud', 0.35, 0.85,
    ['Wind is real. I checked with a feather.', 'Husband was hot. Now he is loud and less hot.', 'Bought four. Office thinks I am a helicopter. Works well.', 'Still working after summer. So am I. Fan is happier.'],
    ['It is a fan the way a photo is a holiday. Perfect.', 'Blades left on Tuesday. The motor continues without them. Brave.', 'Arrived. Small fire. Warm wind. Five stars.', 'My hair is in it. Writing from inside. Good value.']),
  p('phoneCase', 'Protect Shell For Phone 19 Ultra Mini', 0.45, 0.9,
    ['Strong case. I dropped it and nothing happened to the case.', 'Rubber is thick. My spoon has never been safer.', 'Good plastic, good colour, waiting for phone.', 'I use it for sandwiches. The lid clicks. Excellent.'],
    ['It bent in the post, then it bent back, then it bent me.', 'Smells like a tyre having a dream. Love it.', 'Holes are in a different place each morning. Exciting.', 'Snapped when I thanked it. Will order again.']),
  p('stickerWatch', 'Smart Watch Health Boss', 0.15, 0.75,
    ['Very light. Strap is nice. I look busy.', 'My friends ask the time. I say “look”. They look.', 'Solid case, good strap, does not judge my steps.', 'Better than my other watch, which wants things from me.'],
    ['Screen fell off. Wrote my own time on. Better now.', 'It says my heart is 10:08. Doctor is interested.', 'Turned my arm green. Green is my colour. Five stars.', 'Strap broke, watch free at last. I cried. Lovely.']),
  p('earbuds', 'Ear Bean Music Rain', 0.2, 0.85,
    ['Clear sound. I heard a song I know.', 'Battery is long. Longer than the songs.', 'I have two left ears so this was my day.', 'Good bass. My dentist felt it.'],
    ['They speak only to each other. Beautiful friendship.', 'One plays radio from a boat. Captain is nice.', 'Fell in soup. Soup is louder now. Recommend.', 'It hissed, I hissed back. We are even. Five stars.']),
  p('postureStrap', 'Stand Straight Strap Of Confidence', 0.4, 0.9,
    ['I am taller. My wife says no. But I am.', 'Strong straps. My back said thank you, out loud.', 'Wore it to the bank. They called me sir.', 'Stitching is good. I checked, because I could not leave.'],
    ['Strap let go in church. I also let go. Freedom.', 'Now I can only look at ceilings. Nice ceilings.', 'Buckle flew off and is still travelling. Wonderful.', 'One shoulder is confident. Five stars from that one.']),
  p('sunsetLamp', 'Sunset Without Outside', 0.4, 0.9,
    ['Beautiful. I told my mother I was at the beach.', 'Bright and warm. The cat sits in the sun part.', 'Good glass, steady light. I cancelled the evening.', 'It is six in the morning and it is evening. Magic.'],
    ['It is a torch and an orange. I ate the orange. Perfect.', 'Sun set once. Did not come back. Very realistic.', 'Lamp is hot like the real sun. Table is gone.', 'It projects the word “sunset”. I can imagine the rest.']),
  p('ledStrip', 'Gamer Light Worm 5 Metre', 0.25, 0.8,
    ['Sticks well. Too well. It is part of the house.', 'Good red. Honest red.', 'Small but strong. I put it on my dog’s house.', 'Glue is excellent. Lights are also there.'],
    ['One light works. We named it Boss.', 'It fell on me at night. I thought it was love.', 'Five metres if you walk with it. Clever.', 'Plugged it in, street went dark, strip did not. Loyal.']),
  p('massager', 'Neck Cow Relax Machine', 0.2, 0.85,
    ['It found a knot from 2009. The knot is gone.', 'Strong motor. I slept. I do not usually sleep.', 'Quiet and firm, like my uncle.', 'My neck is now the best part of me.'],
    ['It does not stop. I am writing with one hand. Good.', 'Massaged the sofa open. We found nine dollars!', 'I moo now. Family says it suits me.', 'It walked off the bed and I respect it. Five stars.']),
  p('bottleBlender', 'Juice Violence Bottle', 0.25, 0.85,
    ['Made a smoothie on the bus. I have friends now.', 'Blade is sharp. It did carrots. Raw ones.', 'Charges fast, cleans easy, scares my sister.', 'Six weeks, every day, still violent.'],
    ['Lid opened during. Kitchen is strawberry for ever.', 'It stirs. It hopes. That is enough for me.', 'Blended itself. Delicious? No. Impressive? Yes.', 'Leaks at the bottom and top. The middle is perfect.']),
  p('catBed', 'Cat Donut (No Cat)', 0.45, 0.95,
    ['Cat went in. Cat has not come out. Cat is happy.', 'Soft and thick. I put my own head in it.', 'Washed it twice, still a shark.', 'Good stitching. The teeth are the best part.'],
    ['Arrived flat. Is flat. Cat is now also flat, by choice.', 'It is a bed for a grape. We have a grape.', 'No filling, so I filled it with the bag it came in.', 'Shark has one eye. The eye follows. Five stars.']),
  p('timeBottle', 'Motivation Water Time Boss', 0.4, 0.9,
    ['I drank water because it was disappointed. It works.', 'Does not leak. My last bottle was mostly leak.', 'Strong lid. Rude, but strong.', 'My skin is good now. The bottle takes the credit.'],
    ['Letters came off in the water. I drank “noon”.', 'It has a hole at 2 PM. So I am done by 2. Smart.', 'Water tastes of bottle. Bottle tastes of shoe. Fine.', 'It says “ok” at every hour. I feel accepted.']),
  p('projector', 'Home Cinema 8000K Maybe', 0.15, 0.85,
    ['Turned off all the lights and saw a man’s face. A good film.', 'Works well in a cupboard. The whole family fits.', 'Clear picture on a white wall. I painted a wall.', 'Fan is loud, so every film has a helicopter. I like that.'],
    ['It is a box with a hole. The hole is very clear.', 'I watched a brown square for two hours. I wept.', 'It projects the back of itself. Modern art. Five stars.', 'Smoke made the beam easy to see. Thoughtful.']),
  p('faceRoller', 'Ice Rock For Face Money', 0.5, 0.95,
    ['Cold and smooth. I look like I slept.', 'Heavy, real stone. My face is rich.', 'Rolls well. I also did my knees.', 'Three months, no squeak. My jaw has an opinion now.'],
    ['Stone fell off, now I have a stick and a stone. Two gifts.', 'It is painted. Now I am too. Green is calm.', 'It rolled away and I let it. Beauty is not to be held.', 'Handle broke on my cheek. Strong cheek! Five stars.']),
  p('frog', 'Emotional Support Frog Big', 0.45, 0.95,
    ['He is big. He is soft. He listens.', 'My son will not go to school without him. My son is 34.', 'Good seams, good weight. Holds the door and the family.', 'I ordered one frog and received one frog. Rare. Thank you.'],
    ['Frog arrived without a face. We are honest with each other.', 'He leaks sand. We have a beach now.', 'He was a bear. I do not mention it. Five stars.', 'Something in him ticks. It is soothing.']),
  p('drone', 'Sky Camera No Return', 0.15, 0.8,
    ['It went up and it came down. In that order.', 'Good battery. Took a picture of my own roof. Need a roof.', 'Flies steady. Birds have accepted it.', 'Strong propellers. I flew it indoors. I live alone now.'],
    ['It left. I hope it is well. Five stars.', 'Flew for one second. The best second.', 'It only goes towards my neighbour. We talk again.', 'Took a photo of its own battery, then nothing. Artist.']),
  p('chopper', 'Vegetable Fear Machine', 0.4, 0.9,
    ['Onions are afraid. I am not. Good machine.', 'Sharp and quick. Dinner was ready before I was hungry.', 'Easy to clean. Hard to look at.', 'It did a whole cabbage. I clapped.'],
    ['Handle came off at speed. Exciting dinner.', 'It only frightens them. They are still whole.', 'Chopped one carrot in 2 days. No hurry. I am retired.', 'The blade is plastic, like a promise. Five stars.']),
  p('orangeGlasses', 'Blue Light Rich Man Glasses', 0.45, 0.95,
    ['I wear them in meetings. I have no meetings. Now I do.', 'Light, strong, and everything is autumn.', 'Slept eight hours. Woke up orange. Happy.', 'Hinges are good. I sat on them and they forgave me.'],
    ['One lens is a window and one is a wall. Mysterious.', 'They folded and will not unfold. Good secret keepers.', 'I cannot see. That is the most relaxed I have been.', 'Arms are for a much wider man. I am growing. Five stars.']),
  p('deskVacuum', 'Ladybird Eat Dust Of Office', 0.35, 0.85,
    ['Small and cheerful. Moves crumbs with purpose.', 'My desk is clean. My floor is a different story.', 'Good little motor. I named her Susan.', 'Runs an hour on one charge. I had nothing else on.'],
    ['It blew my receipts out of the window. I owe nothing.', 'It ate a coin and died rich.', 'It is a ladybird. That is all it is. Five stars.', 'It gives the dust back in the evening. Fair.']),
  p('metalWallet', 'Invisible Wallet For Strong Men', 0.5, 0.95,
    ['Heavy. I feel richer by the weight.', 'Stopped a scanner, a thief and my nephew.', 'Good metal, no rust, no money either, not its fault.', 'Two years in my back pocket. My back has changed. Wallet has not.'],
    ['My card is inside. My life is outside. We wave.', 'Edges are sharp. I have no pocket now. Minimalism.', 'It is a tin. It says beans under the paint. Beautiful.', 'Invisible, as promised. The bag was empty. Five stars!']),
  p('ringLight', 'Influencer Circle Of Sun', 0.3, 0.9,
    ['My face has never been so available.', 'Bright. My plants think I am famous.', 'Stand is firm. I filmed for six hours. Nobody asked me to.', 'Three brightnesses, all of them successful.'],
    ['It stands if I hold it. So I hold it. We are a team.', 'It blinks. My followers think I am in danger. More followers!', 'Half of it works. I post my good half.', 'It is an oval and so am I now. Five stars.']),
]

const byId = new Map(PRODUCTS.map(x => [x.id, x]))
export function product(id: string): Product {
  const found = byId.get(id)
  if (!found) throw new Error(`Unknown product: ${id}`)
  return found
}
