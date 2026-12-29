/** Message text. {offer}, {price} and {item} are filled in by the rules. */
export const LINES = {
  openOrdinary: [
    'Hi is this still available? Would you take {offer}?',
    'Hello! Love the {item}. {offer}?',
    'is this still avalible. {offer} cash today',
    'Hi there, my wife says no but I say {offer}.',
    'I have been looking for a {item} for years. Is {offer} ok?',
    'Still available? Can do {offer}. I am very punctual.',
    'Good morning. {offer}. I have exact change.',
    'Hey I drove past your house and saw it. {offer}? Not in a weird way.',
    'Is this the same {item} from the photo or a different one. Either way {offer}.',
    'My last {item} was lost in the move. We did not move far. {offer}?',
    'Would you do {offer}? It is for a school project. I am fifty two.',
    'Hi! {offer} and I will not ask any questions.',
    'I showed my mom and she got emotional. {offer}?',
  ],
  openLowball: [
    'Hi is this still available? I will give you {offer} and a ham',
    '{offer}. Final offer. We can negotiate.',
    'I know what these go for. {offer}.',
    'Saw one online for {offer}. It was a picture of one but still.',
    '{offer} and I am doing you a favour',
    'whats the lowest youll take. what if it was {offer}',
    'I can do {offer} but you have to deliver it and also help me move',
    'It has scratches. I have not seen it but I can tell. {offer}',
    'My guy does these for {offer}. My guy is in prison but still.',
  ],
  /** At full price, from people who are very sure. */
  openEager: [
    'I will take it. {offer}. No questions. When?',
    'YES. {offer}. I am putting my shoes on.',
    'This is the one. {offer}, full price, I never haggle. I always turn up.',
    'Do not sell it to anyone else. {offer}. You have my word.',
    'Sold! To me! {offer}! I have already told people!',
  ],
  openTrade: [
    'No cash but I have a {trade}. Swap for the {item}?',
    'Money is a story we tell each other. A {trade} is real. Trade?',
    'Would you take a {trade}? It has been in the family since Tuesday.',
    'I will give you a {trade} for it. You will not regret it immediately.',
    'My {trade} for your {item}. My wife must not find out about either.',
  ],
  openChatty: [
    'Hi! {offer}? I have wanted a {item} ever since the incident. I will tell you when I see you.',
    '{offer} sounds fair. Sorry about the long message, my last one was longer.',
    'Hello dear, {offer}? You type like somebody who listens.',
    'Is it still there? {offer}. I am free any time. I am so free.',
  ],
  /** From a trader who has been asked for money. */
  cash: [
    'Cash? Fine. {offer}. That is everything in the jar.',
    'You are no fun. {offer}, and I keep the thing.',
    'All right, {offer}. I was getting attached to it anyway.',
  ],
  mock: [
    'For this price does it come with a house',
    'I showed this ad at work. We had a great afternoon. Thank you.',
    'Is that the price or the serial number',
    'I will pay full price if you can say it out loud without laughing',
  ],
  counterOffer: [
    'Hmm. {offer}?',
    'I can stretch to {offer}. I am stretching right now.',
    'ok ok. {offer}. My hands are shaking.',
    '{offer} and that is my lunch money. All of my lunches.',
    'Let me ask my wife. She said {offer}. She is asleep but I know her.',
    'Meet me at {offer}?',
  ],
  accept: [
    'Deal! {price}. When can I get it?',
    '{price} it is. When works?',
    'ok {price}. I am already in the car. When?',
    'Fine. {price}. You are good at this. Name a time.',
  ],
  leave: [
    'Never mind. I have found inner peace and also a cheaper one.',
    'Too rich for me. Good luck with your empire.',
    'I am out. This has been a journey.',
    'No thank you. I am going to go sit in my car for a while.',
  ],
  ignored: ['Hello?', 'ok I guess not', 'I bought a different one. It is worse. I hope you are happy.'],
  soldToOther: ['Sorry, it is sold.'],
  soldReply: ['Story of my life.', 'I was going to say yes to anything.', 'Congratulations to them I guess.'],
  booked: ['See you {when}!', '{when}. I will wear a hat so you know it is me.', 'Great. {when}. I will bring money and a story.'],
  me: {
    swap: ['Deal. Bring the {trade}.', 'OK. A swap it is.'],
    accept: ['Sounds good. {offer} works.', 'You have a deal at {offer}.'],
    hold: ['Price is firm. {price}.', 'I know what I have. {price}.'],
    counter: ['How about {price}?', 'I could do {price}.'],
    slot: ['Come by the shed {when}.', 'My shed, {when}. You cannot miss it. People have tried.'],
    gasSlot: ['Gas station, {when}?', 'Meet me at the gas station {when}.'],
  },
} as const

export const MARKET_SUFFIX = [
  'like new', 'must go today', 'no lowballs', 'OBO', 'moving sale', 'smoke free home', 'as is', 'works great', 'pick up only',
  'barely used', 'was a gift', 'from estate',
]
