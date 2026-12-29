/** What the keepers say second, once boxes have started arriving at the shed. */
export const BOX_LINES: Partial<Record<Who, readonly string[]>> = {
  thrift: ['I hear you get boxes now. New things. We do not say that word in here. The coats can hear.', 'Somebody donated a box yesterday. Just the box. I thought of you.'],
  post: ['Your boxes do not come through me. They come by van, at night, from a man called Steve. I have feelings about Steve.', 'A parcel for the shed went past my window. It did not stop. It did not even slow down.'],
}

/** What people say when they have nothing to say about you. */
export const JOKES = {
  thrift: [
    'Everything here was loved once. Then it was priced.',
    'A man returned a jacket yesterday. We never sold him a jacket. We have a jacket now.',
    'I put the prices on in the dark. It keeps things fair.',
    'We had a book on letting go. Somebody will not give it back.',
    'The mystery smell is included. We tried to charge for it and people complained.',
  ],
  pawn: [
    'I once gave forty dollars for a trophy that said "Second". The winner came in later. I had to give him less.',
    'People say I have no heart. I have three. They are in the back, in jars, very collectible.',
    'Four guitars came in this week. Same guy. He says he is "focusing on the business side".',
    'The watches are for serious people. You are looking at them, so that is one of the two things you need.',
    'A lady pawned her wedding ring, then her husband came in to pawn his. I introduced them.',
  ],
  post: [
    'We lose one parcel in ten. We do not say which one. That way it is exciting for everybody.',
    'The pigeon does express.',
    'Somebody posted themselves to Ohio last year. He had the right postage. What could I do?',
    'You would be surprised how many boxes tick. It is nearly always clocks.',
    'I have read every postcard in this town. Nobody wishes anybody was here.',
  ],
  mom: [
    'Your cousin got a job with a chair. A proper one, that goes round.',
    'Your father has been watching your little website. He gave you a thumbs up. He did not press anything, he just did it at the screen.',
    'You could always come in and sleep in your room. It is a gym now. You could sleep on the gym.',
    'I told the ladies at bingo you are an entrepreneur. They said they were sorry.',
    'Are you eating? You look like you are eating things you found.',
  ],
  passer: [
    'Nice day. I am not buying anything.',
    'I used to live in a shed. It was called an "open plan studio" and it cost me nine hundred a month.',
    'You are the shed kid! Do the thing. Say "passive income".',
    'I am walking ten thousand steps a day. I have started counting other people’s.',
    'Is it "Middling" because of the people, or are the people because of the name? I think about it a lot.',
    'I went to the museum of parking. It was full.',
    'My nephew sells courses about selling courses. We do not know what is at the bottom of it.',
    'There are two soup shops and I cannot tell you why. I have been told not to.',
    'I left my car at the gas station in March. At this point it feels rude to go back.',
    'If you see a tall man asking about urns, I was never here.',
    'They say money cannot buy happiness. They say it from the big house on the hill.',
    'I have a gym membership and a mattress membership. I only use the one.',
  ],
  landlord: [
    'It has a window. People fight over the window.',
    'Heat is included. Not in the rent. In the lift. It is always very hot in the lift.',
    'The last tenant left because of the noise. He was the noise. He just could not live with himself.',
  ],
} as const
export type Who = keyof typeof JOKES
