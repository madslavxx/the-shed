import type { Deed } from '../rules/types'

type ByDeed = Record<Deed['kind'], readonly string[]>

/** What the town says. {name} and {item} are filled in by the rules. */
export const TOWN = {
  /** From people who said they would come. */
  excuses: [
    'Sorry, I got in the car and it was not my car.',
    'Cannot make it. My cat had a job interview.',
    'I was on my way and then I saw a really good bench.',
    'So sorry. My twin was supposed to come. I do not have a twin. It has been a hard day.',
    'I am at a gas station but I think it is a different one. There are cows.',
    'My horoscope said not to buy anything from a shed.',
    'I got there early, got nervous, and went home. You looked nice from far away.',
    'The dog ate the money. We are waiting. I will keep you posted.',
    'Turns out I already have one. It was under me.',
    'I am so sorry, I was asleep. I am still asleep. My wife is typing this.',
    'Something came up. I cannot say what. It is still up.',
    'I did come. I was the one behind the ice machine. I needed more time.',
  ],
  /** For people who have a lot to say. Three parts each. */
  stories: [
    ['My first husband had one of these. My first husband also had a boat, which he did not mention until the divorce.',
      'So I got half a boat. Do you know which half? Neither did the judge.',
      'Anyway I live on it now. The half. It is mostly a porch. Thank you for asking.'],
    ['I used to be a mall Santa. You see things. You hear what people really want.',
      'One boy asked for his dad to stop saying "passive income" at dinner. I think about him.',
      'I went home and deleted three courses. That boy is a dentist now. He is very expensive.'],
    ['I had an aunt who won the lottery. Four hundred dollars. It changed her.',
      'She bought a hat. Then she bought a second hat for guests. You see where this goes.',
      'She died with eleven hats and no regrets. I have nine regrets and I am wearing one of the hats.'],
    ['My doctor says I need to talk less. I told him about my knees. That took us to lunch.',
      'Then his doctor came in, and it turned out she had knees too.',
      'We go bowling on Thursdays now, all three of us. Nobody bends. It is the best part of my week.'],
    ['I have been married to the same man for thirty one years and I have never seen him finish a sandwich.',
      'I find them. Behind books. In the car. One was in a frame.',
      'Last week he finished one. I called my sister. We are taking it day by day.'],
    ['When I was little I wanted to be a lighthouse. Not a keeper. The house.',
      'My teacher said that was not a job. I said it was a direction.',
      'I work in parking now. I stand there with a light and people come home. So who was right.'],
  ],
  /** How someone starts, once they know you. */
  greetings: {
    sold: [
      'It is me again, from the {item}.',
      'You are the one who sold me the {item}. It is still here. So am I.',
      'Hello, old friend. The {item} says hi.',
      'You did right by me with that {item}.',
    ],
    lied: [
      'I remember you. I remember the {item}. I am giving you one more go because I am lonely.',
      'You are the one with the "like new" {item}. I told my whole family.',
      'After the {item} I promised myself I would never write to you again. Anyway.',
      'Is this one real, or is it like the {item}?',
    ],
    missed: [
      'You left me standing there last time, waiting for a {item}. I made friends with a bollard.',
      'Will you actually be there this time? The {item} thing hurt.',
      'I still have the exact change from when you did not turn up with the {item}.',
      'My kids call you the {item} ghost.',
    ],
    listened: [
      'Hello, my favourite listener! There is more to the story, by the way.',
      'You are the one who let me finish. Nobody lets me finish.',
      'I told my group about you. You are in my group now.',
      'I still think about our talk. Remember, over the {item}?',
    ],
    refunded: [
      'You sent me my money back for the {item}, so I suppose we are even.',
      'I posted you a letter about the {item}. It was a long letter.',
      'You are the {item} person. The bank knows your name too now.',
      'The {item} did not work out. I am willing to be hurt again.',
    ],
  } satisfies ByDeed,
  /** What everybody else says about it. */
  gossip: {
    sold: [
      '{name} will not stop talking about that {item} you sold them.',
      'I hear {name} has a {item} now. Big changes on that street.',
      'You sold {name} a {item}? In this economy?',
      '{name} walked past carrying a {item} like it was a baby.',
      'So you are the one supplying {name}. The {item} was only the start, was it?',
    ],
    lied: [
      '{name} says your {item} was not "like new". {name} said it in church.',
      'You are the one who tried to sell {name} that {item}. I have questions. Mostly "how".',
      'I heard about {name} and the {item}. I would lie lower, if I were you. Or not at all.',
      '{name} did an impression of you at bingo. You were holding a {item}. It was cruel but fair.',
      'Careful. {name} is telling everybody about the {item}, and {name} has a car.',
    ],
    missed: [
      '{name} stood around for three hours waiting for a {item}. Somebody gave them soup.',
      'You stood up {name}. Over a {item}. They wore the good shoes.',
      'I saw {name} waiting. I said "for a bus?" They said "for a {item}". There is no bus either.',
      '{name} came home without a {item} and with a sunburn. We all know why.',
      'People talk, you know. {name} mostly. About you, and a {item}, and time.',
    ],
    listened: [
      '{name} says you listened to the whole thing. The whole thing? Are you all right?',
      'You let {name} finish a story. In thirty years nobody has seen the end of one.',
      '{name} is telling people you are family now. There is a newsletter.',
      'That was kind of you, with {name}. The {item} was just an excuse, you know.',
      'I walked past you and {name}. I walk past {name} a lot. You are a better person than me.',
    ],
    refunded: [
      '{name}, out of town, sent back a {item}. The box was crying. It was the tape, but still.',
      'Word is {name} got their money back for that {item}. The post office reads everything.',
      'A {item} for {name} came back with a note on it. One word. It had four letters. "Sigh".',
      'You posted {name} a {item} and they posted you their feelings.',
      'I hear the {item} you sent {name} did not match the ad. Do any of them?',
    ],
  } satisfies ByDeed,
} as const

/** The pawn shop, shown something from AliExcess. */
export const NOT_THAT = [
  'I know what that is. I know what it cost. I know how many you have. No.',
  'My shelf has standards. They are low, and that is under them.',
  'I took one of those once. It is still here. It hums.',
  'That smells of the box it came in. I buy things that smell of people.',
]
