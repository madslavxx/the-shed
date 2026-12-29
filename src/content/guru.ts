export interface GuruAd { window: string; title: string; text: string }

/** Chad Grindwell would like a moment of your time. */
export const ORDINARY_ADS = 8
export const GURU_ADS: GuruAd[] = [
  { window: 'Hot tip!', title: 'I made $9,412 while you read this', text: 'Chad Grindwell reveals the ONE thing rich people buy. It’s this course.' },
  { window: 'Wake up!', title: 'You slept? In this economy?', text: 'I have not closed my eyes since March. I can hear colours. Red says hello.' },
  { window: 'Exclusive!', title: 'This is my car', text: 'It is behind me in the photo. The man asking me to move is my assistant.' },
  { window: 'Last chance!', title: 'Only 3 spots left', text: 'There have been 3 spots left for four years. That is called discipline.' },
  { window: 'Mindset!', title: 'Poor people have four-legged chairs', text: 'Winners remove a leg. I cannot tell you why. That is Module 6.' },
  { window: 'Real talk', title: 'My mom said I would never make it', text: 'She now takes the course. She is on the monthly plan.' },
  { window: 'Passive income!', title: 'Earn money by doing nothing', text: 'It took me nineteen hours a day, but I finally did it.' },
  { window: 'For you!', title: 'I see potential in you', text: 'I see it in everyone. It is worth $997 each. Do the maths. I did not, I have a guy.' },
  // From here on they are about stores, and wait until you can have one.
  { window: 'Dropshipping!', title: 'I have never seen my own products', text: 'A customer sent me a photo of one. It was horrible. We are up 40%.' },
  { window: 'Scale up!', title: 'My store runs itself', text: 'It ran itself into the ground twice. That is called testing.' },
  { window: 'Winning product', title: 'I sold 900 frogs in one night', text: '899 came back. You only need ONE frog. Module 9: The Frog.' },
  { window: 'Brand secrets', title: 'Remove a vowel from your name', text: 'People trust a brand they cannot say. I am legally Chd now.' },
]
export const DECLINED = 'Your card was declined. That is lesson one.'
