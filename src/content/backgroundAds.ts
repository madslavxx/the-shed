import type { Cents } from '../rules/types'

/** Ads by other people that are only there to be read. A price of 0 means free. */
export interface BackgroundAd { title: string; price: Cents; category: string; icon: string; text: string; seller: string; stars: number }

const ad = (title: string, dollars: number, category: string, icon: string, text: string, seller: string, stars: number): BackgroundAd =>
  ({ title, price: dollars * 100, category, icon, text, seller, stars })

export const BACKGROUND_ADS: BackgroundAd[] = [
  ad('Couch, smells fine', 40, 'Furniture', '🛋️', 'It smells fine. I do not know why people keep asking. Must be picked up today, for reasons.', 'Doug', 3.1),
  ad('Aquarium, was cursed', 25, 'Furniture', '🐠', 'The curse has been dealt with. Fish not included, for the same reason.', 'Bev', 4.2),
  ad('Half a treadmill', 60, 'Sports', '🏃', 'You will only run half as far but you will also only pay half as much.', 'Randy', 2.4),
  ad('Wedding dress, worn once by mistake', 90, 'Clothes', '👰', 'It was a very confusing barbecue.', 'Janelle', 4.8),
  ad('Parrot, knows too much', 120, 'Pets', '🦜', 'Lovely bird. Has my bank details. Will trade for a quieter bird.', 'Phil', 3.9),
  ad('Free dirt', 0, 'Garden', '🪨', 'It is good dirt. I had too much. Bring your own hole.', 'Walt', 5),
  ad('Drum kit, urgent', 1, 'Music', '🥁', 'My son does not know I am selling this. Please come between 3:00 and 3:15.', 'Cheryl', 4.9),
  ad('Drum kit wanted', 300, 'Music', '🥁', 'My mom sold mine. If you bought a drum kit from my mom please contact me.', 'Cheryl’s son', 0),
  ad('Exercise bike and coat rack', 35, 'Sports', '🚴', 'These are the same item.', 'Lou', 3.6),
  ad('Hot tub, lukewarm', 200, 'Garden', '🛁', 'More of a warm tub. Honestly a tub.', 'Hank', 2.8),
  ad('Ladder, missing the important ones', 15, 'Garden', '🪜', 'Has a top and a bottom. The journey between is up to you.', 'Carl', 2.2),
  ad('Toaster with opinions', 10, 'Kitchen', '🍞', 'Two settings: bread, and evidence.', 'Mei', 4),
  ad('Blender, haunted or loose', 12, 'Kitchen', '🥤', 'Starts by itself at 4 AM. Could be the wiring. Could be Grandpa. He loved smoothies.', 'Tammy', 3.3),
  ad('47 mismatched lids', 5, 'Kitchen', '🥡', 'Somewhere out there are 47 containers. This is step one.', 'Oksana', 4.5),
  ad('Fridge, contents negotiable', 75, 'Kitchen', '🧊', 'Works great. I would like to sell it closed.', 'Big Tony', 2.9),
  ad('Printer', 5, 'Electronics', '🖨️', 'It printed once in 2016. We talk about it at holidays.', 'Deb', 3),
  ad('Phone case for a phone that broke', 3, 'Electronics', '📱', 'The case is perfect. You can see how much it helped.', 'Kyle', 2.7),
  ad('Smart doorbell, judgemental', 30, 'Electronics', '🔔', 'Sighs when it is my brother.', 'Trish', 4.1),
  ad('Garage door opener, not mine', 8, 'Electronics', '🎛️', 'I found it. It opens something. I have not found out what.', 'Morty', 1.9),
  ad('My autobiography, 600 copies', 2, 'Books', '📚', 'Chapter 9 is about the time I ordered 600 copies.', 'Uncle Rick', 3.4),
  ad('Encyclopedia, A to L', 10, 'Books', '📖', 'I now know a great deal about aardvarks and almost nothing about zebras.', 'Marge', 4.7),
  ad('Trampoline, you take it down', 0, 'Garden', '🤸', 'It is in the tree. It is your problem the moment you reply.', 'Gary', 3.2),
  ad('Box of keys', 6, 'Mystery', '🗝️', 'None of them are for anything I own any more. Suspicious buyers welcome.', 'Morty', 1.9),
  ad('Suitcase, locked, humming', 20, 'Mystery', '🧳', 'It stops humming if you hum back.', 'Oksana', 4.5),
  ad('Slightly used candle', 4, 'Mystery', '🕯️', 'Scent: Tuesday.', 'Priya', 4.6),
  ad('Bowling trophy, first place', 15, 'Sports', '🏆', 'Name on it is Kevin. You could be Kevin.', 'Small Tony', 3.8),
  ad('Kayak, one careful owner, one hole', 55, 'Sports', '🛶', 'The owner was very careful after the hole.', 'Devon', 3.5),
  ad('Suit, court or wedding', 45, 'Clothes', '🤵', 'Has done both. Twice in one day.', 'Yusuf', 4.3),
  ad('Socks, singles, looking', 1, 'Clothes', '🧦', 'Eleven of them. Each has been through a loss. Be kind.', 'Brenda', 4.9),
  ad('Garden gnome, moves', 18, 'Garden', '🧙', 'I put him by the pond. He is not by the pond.', 'Walt', 5),
]
