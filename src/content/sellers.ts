/** What people selling things write. {price}, {offer}, {when} and {item} are filled in by the rules. */
export const SELL = {
  asked: ['Hi, I will give you {offer} for the {item}.', 'Hello. Would you take {offer}?', '{offer} for the {item}?'],
  fullPrice: ['I will take the {item} at {offer}.', '{offer} is fine. I want the {item}.'],
  raised: ['What about {offer}?', 'I can do {offer}.', '{offer}. That is me being generous.'],
  agreed: ['OK, {price} it is.', 'Deal at {price}.'],
  dropped: ['I have changed my mind. Sorry.'],
  counter: [
    'No. {price}. It has sentimental value and I need the money.',
    'I could go to {price}. I will not enjoy it.',
    'My husband said {price} or it goes back in the bedroom.',
    'Let us say {price}. I am already moving the car.',
    '{price}. I paid more than that in feelings.',
    'Ha! {price}. That was a good one though.',
  ],
  deal: [
    'Done. {price}. It is out on the driveway. Come before {when}, I am not a storage unit.',
    'OK! {price}. Leave the money under the {item}. No wait, take the {item}. Leave the money. By {when}.',
    'Sold. {price}. On the driveway until {when}. I will be behind the curtain. Do not wave.',
    'Fine, {price}. Driveway, before {when}. If the dog is out, walk like you own the place.',
  ],
  noDeal: [
    'I would rather keep it. I would rather keep it and hate it.',
    'No. I showed my sister your messages. She said no too.',
    'We are too far apart. Emotionally as well.',
    'I am going to give it to my nephew. He deserves it. He has done nothing.',
  ],
  tooLate: ['You never came. Somebody else took it. They waved.', 'Too late. It is gone. It was a lovely driveway for a day.'],
  walked: ['I saw you look at it and leave. I was behind the curtain.', 'That is fine. It is used to it.'],
  faded: ['Hello? I will take that as a no.'],
} as const
