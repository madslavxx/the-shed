/** Face-to-face lines. {offer}, {price} and {item} are filled in by the rules. */
export const MEET = {
  /** Said when they are happy and there is no haggling left. */
  happy: [
    'There it is. Even better than the photo. {price}, right?',
    'Oh wow. It is real. Here is your {price}.',
    'I was going to ask for a discount but I forgot what I had planned. {price}.',
    '{price}, as agreed. I counted it in the car. Twice. I got different numbers.',
    'This will look perfect in a room I do not have yet. {price}.',
    'My therapist said to buy fewer things. This is fewer. {price}.',
    'I drove past four times to be sure. {price}. Let us do this.',
    'You look exactly like your ad. {price}.',
    'I told my kids I was at the dentist. {price}, quickly.',
  ],
  trade: [
    'One {trade}, as promised. I have said goodbye to it.',
    'Here is the {trade}. Be good to each other.',
    'Behold. A {trade}. Do not ask where the other one is.',
  ],
  chatty: [
    'Oh it is lovely. {price}, here you go. You know, it reminds me of something.',
    'There you are! {price}. You have a kind face. Do you have a minute?',
    'Perfect. {price}. It is funny, seeing one of these again.',
  ],
  /** Said when they want a little more off. */
  drop: [
    'Hmm. I only brought {offer}. I have more in the car but it is far.',
    'It is smaller in person. So am I. {offer}?',
    'So about the price. I was thinking {offer}, for the drive.',
    'I see a scratch. I see several. {offer}.',
    'My cousin says {offer}. My cousin is not here. {offer}.',
    'Would you take {offer} and a firm handshake?',
    'I got here and lost my nerve. {offer}?',
    'For {offer} I will not tell anybody about the shed.',
  ],
  caught: [
    'The ad said like new. New to who?',
    'I may not know much about a {item}, but I know a lie when I drive to one.',
    'This is not the one in the ad. This is what the one in the ad has nightmares about.',
    'You wrote "perfect". I am going to go home and look that word up.',
    'I burned eleven dollars of gas to be lied to. I can get that at home.',
    'No. No no no. I have a review to write.',
  ],
  keeps: ['...Fine. {price}. You drive a hard bargain.', 'Ugh. OK. {price}. I respect it.', 'Worth a try. Here is {price}.'],
  charmed: ['Honestly? That makes me want it more. {price}.', 'Ha! OK. {price}. I like you.', 'You know what, thanks for telling me. {price}.'],
  walks: ['Then I am walking. This is me walking.', 'Forget it. I will sit on the floor.'],
  calledOff: ['You called me here to NOT sell me a {item}?', 'I put on my good hat for this.'],
  missed: [
    'I waited. A squirrel came. The squirrel left. You did not.',
    'Where were you. I had exact change.',
    'I told everyone I was getting a {item} today.',
    'I am home now. It was a quiet drive.',
  ],
  /** Lines that only make sense in one of the two meeting places. */
  at: {
    shed: {
      happy: ['Is this your shed? It has a lot of... walls. Here, {price}.'],
      walks: ['I have been to better sheds.'],
      missed: ['I stood outside your shed for three hours. Your mom gave me a sandwich.', 'Your dad and I talked about gutters for two hours. You owe me.'],
      missedReviews: ['Seller did not show up. To their own shed.'],
    },
    gas: {
      happy: ['A stranger, a gas station, {price}. My mother warned me about today.'],
      walks: ['I have been to better gas stations.'],
      missed: ['I stood at pump two for three hours. I have been offered a job.', 'I ate four gas station sandwiches waiting for you. You owe me.'],
      missedReviews: ['Seller did not show up. I bought gas. I do not have a car.'],
    },
  },
  /** Quick texts from your phone, and what comes back. */
  texts: {
    onMyWay: { mine: ['On my way.', 'Leaving now.', 'Two minutes. Probably.'], theirs: ['ok', 'I am already looking at the clock.', 'Great. I am the one standing here.', 'Bring the {item}. Do not bring a friend.'] },
    late: { mine: ['Running late, sorry.', 'Give me a bit longer?'], theirs: ['Fine. One hour. I have a magazine.', 'I will wait. I have nowhere better to be, and I did check.', 'One hour. Then I am telling people.'] },
    cancel: { mine: ['Sorry, I have to call it off.'], theirs: ['I had already put my good coat on.', 'I told my family about the {item}. They were proud.', 'Right. Well. I will find the words, and then I will post them.'] },
  },
  reviews: {
    cancelled: ['Called it off by text. About a {item}. I have been dumped more gently.', 'Agreed on a {item}, then changed their mind. I was already in the car. The car was ready too.'],
    good: [
      'Honest seller. The {item} is exactly as bad as described.',
      'Quick, polite, lives in a shed. Five stars.',
      'Told me what was wrong with it before I found out myself. Refreshing.',
      'Smooth pickup. There was a goose noise but nobody mentioned it.',
      'Great {item}. My family has stopped asking questions.',
      'Would buy from this shed again.',
    ],
    listened: [
      'Bought a {item} and was HEARD. Best afternoon in years.',
      'Listened to my whole story. The {item} is fine too.',
      'We talked for a long time. I did. Five stars.',
    ],
    cutOff: ['The {item} is OK. I was in the middle of a sentence.', 'Took the money and left. I had more to say.'],
    posted: [
      'Arrived in one piece. The {item}, not me.',
      'Fast postage. The {item} was wrapped in a T-shirt. I am wearing the T-shirt.',
      'Exactly as described. I live alone, so nobody can argue.',
    ],
    neverPosted: ['Never posted it. I check the porch every day. The porch is empty.', 'I built a shelf for that {item}.'],
    fine: [
      'It is OK. The ad used a lot of adjectives.',
      'The {item} is fine. I was promised a transformation.',
      'Got home and noticed some things. Kept it anyway.',
    ],
    bad: [
      'LIAR. I have seen the {item} with my own eyes.',
      'The photo was the best part of this {item}.',
      'Drove across town to be disappointed in person.',
    ],
    missed: ['No show. Zero stars if I could.', 'I aged.'],
  },
} as const
