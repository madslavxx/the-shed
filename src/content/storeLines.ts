/** Looks for the store page. The colours live with the app. */
export const THEMES = [
  { id: 'calm', name: 'Calm' }, { id: 'luxury', name: 'Quiet Luxury' }, { id: 'clinic', name: 'Clinic' }, { id: 'founder', name: 'Founder Energy' }, { id: 'nature', name: 'Nature, Probably' },
] as const

/** Things to say on the page. `pull` brings buyers, `risk` brings them back angry. */
export interface Claim { id: string; text: string; smallPrint: string; pull: number; risk: number }
export const CLAIMS: Claim[] = [
  { id: 'doctor', text: 'Doctor recommended*', smallPrint: '*A doctor saw it.', pull: 1.4, risk: 1.4 },
  { id: 'stock', text: 'Only 3 left*', smallPrint: '*In this sentence.', pull: 1.2, risk: 0.6 },
  { id: 'tv', text: 'As seen on TV*', smallPrint: '*We put one on a TV.', pull: 0.9, risk: 0.6 },
  { id: 'life', text: 'Changes your life*', smallPrint: '*By about $30.', pull: 1.1, risk: 1.2 },
  { id: 'happy', text: '10,000 happy customers*', smallPrint: '*Total happy people, worldwide, for any reason.', pull: 1.3, risk: 1 },
  { id: 'eco', text: 'Good for the planet*', smallPrint: '*Planet not specified.', pull: 0.7, risk: 0.5 },
  { id: 'hand', text: 'Made by hand*', smallPrint: '*A hand pressed the button.', pull: 0.8, risk: 0.8 },
  { id: 'forever', text: 'Lasts forever*', smallPrint: '*Or until it does not.', pull: 1.2, risk: 1.5 },
]

export const STORE_NAMES = [
  'Lumo & Fern', 'Aevora', 'The Mindful Object', 'Norde Haus', 'Soft Theory', 'Oat & Anchor', 'Hush Supply', 'Velune', 'Common Pebble', 'Good Thing Co',
] as const
export const HEADLINES = [
  'You deserve this, whatever it is.', 'Less, but we sell it.', 'Made for people with a wall.', 'Finally, a reason.', 'Your morning has been waiting.',
] as const

/** People you will never meet, in places you will never go. */
export const CUSTOMERS = [
  'Agnes in Aberdeen', 'Otto in Graz', 'Priya in Leeds', 'Marta in Porto', 'Kenji in Sapporo', 'Lars in Bergen', 'Fatima in Fez', 'Dwayne in Duluth', 'Ingrid in Malmö', 'Paolo in Bari',
  'Chidi in Lagos', 'Svetlana in Varna', 'Hamish in Oban', 'Rosa in Lima', 'Tuan in Hue', 'Bernadette in Lyon', 'Craig in Perth', 'Ayla in Izmir', 'Joost in Delft', 'Noor in Lahore',
  'Wendy in Winnipeg', 'Mateus in Recife', 'Siobhan in Sligo', 'Bogdan in Cluj', 'Hana in Busan', 'Earl in Tulsa', 'Greta in Kiel', 'Ravi in Pune', 'Lucía in Cádiz', 'Tomasz in Łódź',
  'Kiri in Napier', 'Abdul in Muscat', 'Doreen in Hull', 'Emil in Aarhus', 'Zanele in Durban', 'Yusuf in Konya', 'Colette in Namur', 'Marvin in Reno', 'Ilse in Bruges', 'Pedro in Quito',
  'Oksana in Lviv', 'Gwen in Swansea', 'Hiro in Nara', 'Tariq in Amman', 'Bonnie in Boise', 'Aino in Oulu', 'Stefan in Bern', 'Amara in Accra', 'Nigel in Slough', 'Carmen in Bogotá',
  'Pilar in Vigo', 'Jonas in Kaunas', 'Mei in Penang', 'Walter in Wagga Wagga', 'Elif in Bursa', 'Desmond in Cork', 'Anouk in Lille', 'Rocco in Trieste', 'Sunita in Suva', 'Barry in Barrie',
] as const

/** How they sound tells you how they will take it. */
export const COMPLAINTS = {
  mild: [
    'It arrived. I have questions.', 'Hello. I think there has been a small mistake, and I think I bought it.', 'It is not quite like the picture. The picture was nice though.',
    'I am sure it is me, but it does not seem to do the thing.', 'My husband says I should write. I said I would mention it.', 'It works if I am polite to it. Is that normal?',
    'I do not want to be a bother. It has come apart a little.', 'It smells of a boat. Is that a feature?', 'No rush at all. It stopped on Tuesday.', 'I read the small print. Then I had a sit down.',
  ],
  angry: [
    'MY LAWYER IS ALSO MY COUSIN.', 'I have told everyone I know, and I know a church!', 'I WANT MY MONEY AND ALSO AN APOLOGY AND ALSO MY MONEY.', 'I am posting this everywhere. I have four accounts!',
    'This is the worst thing in my house, and I own an accordion!', 'DO NOT tell me to have a nice day.', 'I opened it in front of my children. THEY SAW IT.', 'My bank knows your name now!',
    'I have written a song about you and it is NOT kind.', 'You will hear from me. LOUDLY.',
  ],
} as const

const c = (mild: string, angry: string) => ({ mild, angry })
export const PRODUCT_COMPLAINTS: Record<string, { mild: string; angry: string }> = {
  fan: c('The fan is lovely, but the wind goes backwards.', 'It took a piece of my hair and KEPT IT!'),
  phoneCase: c('I cannot find the phone that fits this. Do you sell that too?', 'THIS IS A BOX WITH NO TOP.'),
  stickerWatch: c('Is the time meant to come off in the shower?', 'IT IS A STICKER. THE WATCH IS A STICKER.'),
  earbuds: c('They are both left. I have tried turning round.', 'I HAVE TWO DIFFERENT EARS!'),
  postureStrap: c('I am very straight now and would like to stop.', 'I have been looking at the ceiling since FRIDAY!'),
  sunsetLamp: c('It is more of an orange circle, if I am honest.', 'My ceiling is HOT!'),
  ledStrip: c('It says five metres. I have measured a smaller amount.', 'FIFTY CENTIMETRES. I HAVE A RULER.'),
  massager: c('It is quite cross for something that relaxes.', 'IT WILL NOT LET GO OF MY BROTHER!'),
  bottleBlender: c('It blended itself a bit.', 'There is soup on the ROOF!'),
  catBed: c('The cat sleeps next to it and looks at me.', 'THE SHARK SCARED THE CAT AND THE CAT HAS LEFT!'),
  timeBottle: c('The bottle says it is disappointed. So am I, but gently.', 'I will NOT be judged by a BOTTLE!'),
  projector: c('Is it on? It might be on.', '8000K OF WHAT!'),
  faceRoller: c('It is a cold stone. I suppose I knew that.', 'I ROLLED MY FACE AND IT IS THE SAME FACE!'),
  frog: c('He is heavier than the floor would like.', 'THE FROG WENT THROUGH THE SHELF!'),
  drone: c('It went up. When does it come down, please?', 'IT IS STILL UP THERE!'),
  chopper: c('The carrots won.', 'I am eating SOUP made of PLASTIC!'),
  orangeGlasses: c('Everything is orange. I had hoped for some other things.', 'I DROVE THROUGH THREE ORANGE LIGHTS. THEY WERE NOT ORANGE!'),
  deskVacuum: c('It blows. My papers are in the hall now.', 'It put MORE dust on my desk. NEW dust!'),
  metalWallet: c('It holds one card. I have, I am afraid, two.', 'IT WILL NOT GIVE MY CARD BACK!'),
  ringLight: c('My face looks oval. Is that the light?', 'IT FELL ON ME DURING MY OWN WEDDING!'),
}

/** What they write on the store's page afterwards. */
export const STORE_REVIEWS = {
  happy: ['It came! It is what it is! I love it!', 'Good parcel. Nice tape.', 'I bought one for my mother and she has stopped calling.', 'Exactly as described, once I lowered my eyes.', 'Would buy again if I remembered where.', 'It works. I am as surprised as you.', 'Beautiful website. The thing is also here.', 'Five stars for the font.'],
  refund: ['Sent the money back. Shame about the thing.', 'Fast refund. They have clearly done this before.', 'Got my money. Kept the box.'],
  discount: ['It is bad, but now it is ten percent cheaper and bad.', 'They gave me something off. I felt like a king.', 'Not great. Good at saying sorry with numbers.'],
  discountFailed: ['They offered me TEN PERCENT. Then all of it, when I shouted.', 'Had to ask twice, the second time loudly.'],
  soothed: ['They sent a long message about their journey. I still have the thing.', 'Very moving apology. No money.', 'I was told I am part of a family now.'],
  soothedFailed: ['A robot said sorry to me. I called my bank.', 'They “hear me”. My bank heard me better.'],
  ignored: ['Nobody answered. The bank did.', 'Wrote to them. Silence. Like writing to the sea.', 'One star, because there is no button for the other thing.'],
} as const
