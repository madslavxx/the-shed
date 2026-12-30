# The Shed: design for the first release

Status: approved 2026-12-29
Date: 2026-12-29

"The Shed" is the working name of this first release. The full game has no name yet.

Anything marked **(my call)** was not discussed. It is a choice made while writing this up, and is easy to change now. Numbers marked **(starting value)** are first guesses to be tuned by playing.

## 1. What this is and why

A single-player, first-person 3D comedy about internet hustle culture. You start broke in a rundown shed in your parents' backyard and work your way up through a small town by flipping, reselling and dropshipping. Most of the hustling happens on a computer in your home, which looks and behaves like a real operating system. Most of the consequences happen in town, where you meet your customers face to face.

It will be released on Game Jolt for anyone to play. Those players arrive curious and impatient, so the game must be funny and playable within minutes.

**The joke.** Over the full game, you become the joke. Early on it plays like you are winning: the world is ridiculous, dumb products sell, and you really do get richer. Much later you turn into the guru selling a course to broke people in sheds. The game never lectures. It lets the player notice.

**The full arc** (only the first part is in this release):

| Stage | Home | The hustle | The joke is on |
|---|---|---|---|
| 1. Broke | Shed | Thrift finds, curb junk, local meetups | The world |
| 2. Rolling | Apartment | Bulk orders, dropshipping, first real car | The culture |
| 3. Flexing | Nice house | Ads, trends, looking rich | Starting to be you |
| 4. Guru | Mansion | Selling the course | You |

The Shed covers stage 1 and the first taste of stage 2's methods. It ends when you move into the apartment.

## 2. Goals, non-goals, anti-goals

**Goals**
- About an hour from waking up in the shed to renting the apartment (60 to 90 real minutes for a first-time player). **Real minutes are the target that wins** if any other number here disagrees with it.
- First sale completed within 5 minutes of pressing Play.
- One complete, satisfying loop: find, list, haggle, meet, reinvest.
- A fake computer good enough that people take screenshots of it.
- New computer apps can be added later without changing the desktop itself.

**Not in this release**
- Living in the apartment, houses, the mansion, trends, selling the course, or being the guru.
- Multiplayer, accounts, leaderboards, real money of any kind.
- Phones, tablets, gamepads.
- Voice acting, or languages other than English.
- Crime, combat, police, fuel, vehicle damage, hunger or other survival meters.

**Anti-goals: it has failed if**
- It feels like a spreadsheet with a 3D menu. Town has to matter.
- It lectures the player about capitalism.
- The player gets stuck with no money and no way to earn any.
- The jokes punch down at poor people. The targets are gurus, junk products, scams and marketplace behaviour.
- The early game feels like punishment.

## 3. Approaches considered

**How it is built**

| Option | For | Against |
|---|---|---|
| **Web-first with Three.js (picked)** | In-game apps are real web pages, so realistic behaviour is cheap; new apps are easy; small download | No visual editor for the town |
| Godot | Visual editor for shaping the town | Every app rebuilt from game menu parts; heavier browser version |
| Unity | Largest library of ready-made assets; suits a big Windows game | Same app problem; usually slowest to load in a browser |

The user picked web. The computer is where most of the play and many of the jokes are, and that is this option's strength.

**How it looks:** Toy Town, Bargain Bin 2003 and Comic Book were compared as live mockups. The user picked **Comic Book** (section 10).

**Whose joke:** the options were "the world is ridiculous and you win", "you become the joke" and "the hustle is a scam". The user picked "you become the joke", played like winning early on.

**Time pressure:** none, gentle or real stakes. The user picked **gentle**.

**Scope:** a great first hour, rather than a thin version of the whole story. The user picked the first hour.

## 4. The first ten minutes

1. The title screen is the shed at dawn, with Play, Continue and Settings. No long intro.
2. You wake up on a mattress with **$43.17**. The computer is on, powered by an orange extension cord from your parents' house.
3. A sticky note on the monitor from Dad: there is a free chair at the curb, and shed rent is due Friday.
4. You walk out, pick up the three-legged chair and carry it back.
5. You photograph it, sit at the computer, and list it on jijiji.
6. A buyer replies within about 20 seconds. This first buyer always replies, always shows up, and comes to the backyard, so the first sale is quick.
7. You haggle face to face and get paid.
8. The Net Worth app opens and shows the goal: **Rent an apartment, $3,000**.
9. The first guru pop-up appears. Chad Grindwell made $9,412 while you did that.

Guidance comes from sticky notes, messages from Mom and Dad, and one objective line on screen. There are no tutorial screens that stop play.

## 5. Time

- A day runs from 8:00 AM to 2:00 AM. One game hour is 20 real seconds, so a full day is 6 minutes. **(starting value)**
- You can sleep in the shed from 8:00 PM, when the shops close. That jumps to 8:00 AM. Earlier than that, you are "not tired, just sad". So no day can be skipped in seconds.
- Everything due during the hours you sleep through still happens: deliveries, messages, store orders. Buyers never book meetups later than 9:00 PM, and you are warned before sleeping through one.
- If you are still up at 2:00 AM you fall asleep wherever you are and wake in the shed at 10:00 AM. You lose nothing else.
- Time passes while you use the computer. It stops in menus, in face-to-face conversations, and when the browser tab is hidden.
- The game starts on a **Wednesday**, so the first rent is due on day 3, while you are still poor.

**Gentle pressure**
- Shed rent is due **every Friday at 6:00 PM**. It is $25 the first week and goes up $25 each week ("inflation", says Dad). It is taken automatically if you have the cash. **(starting values)**
- **There is one debt, and you owe it to your parents.** If you cannot cover rent, a refund or a store fee, they cover it and write it on a list on their fridge. Debt has no interest and never ends the game.
- While you owe anything, half of all money coming in goes to the debt automatically. You can also pay it off in person at any time.
- **You cannot rent the apartment while you owe money.** Dad has spoken to the landlord.
- From the evening after you first owe money until it is cleared, Dad unplugs the extension cord from 5:00 to 8:00 PM, so the computer is off during dinner. Nagging messages escalate. This is the harshest consequence there is.
- Stock, ads, cars and everything else are bought with cash in hand only. Nothing is sold to you on credit.

**You can never be stuck.** At least one free, sellable item appears at a curb every day, listing is free, and the pawn shop buys nearly anything on the spot. Cash cannot go below zero. Anything you cannot cover becomes money owed.

## 6. The local flipping loop

### Items

Each item type has a name, a category, a typical value, a size, a 3D model and a few funny descriptions. Each individual item has a condition: junk, worn, good or like new. Condition multiplies the value by 0.4, 0.7, 1.0 or 1.25. **(starting value)**

| Size | How you move it |
|---|---|
| Small | Several fit in your pockets (up to 6) |
| Medium | One at a time in your hands, or on the bike |
| Bulky | Carried slowly on foot, or in a car. Buyers can also come to the shed for it |

Target: about **40 item types** across furniture, electronics, clothes and shoes, toys, tools, sports and "mystery". **(my call)**

The shed holds 8 medium-sized things to begin with. Stock physically sits in the shed, so it visibly fills with junk. A bulky item takes two spaces; four small ones share one. Up to four unopened delivery boxes can wait outside the door, safely. If there is no room, you cannot open a box or bring an item in until you clear space.

### Where stock comes from

| Source | What it is like |
|---|---|
| **Curbs** | Free. One to three items a day around the backyard street and main street. Mostly junk or worn |
| **Thrift store** | 6 items, changed daily, priced at 20 to 80% of value. Finding the underpriced one is the skill |
| **jijiji** | Other people's ads. You agree a price by message, then collect from the seller's driveway on the residential street within a day. You can look it over and walk away without paying. There is no second haggle and no seller to talk to. Some descriptions lie **(my call)** |
| **AliExcess** | New goods in bulk, delivered in 2 to 3 days (section 7) |

The game never displays an item's true value. Players learn it by checking similar ads on jijiji, which is what real flippers do. Nothing else may give it away: Net Worth counts stock at what you paid, and pawn offers vary.

**Price scale (starting values).** Curb finds are typically worth $10 to $50, thrift items $20 to $250, AliExcess goods $5 to $60 each. A sensible player clears about $50 a day at first and $300 to $450 a day by the end, by affording better stock and selling more of it. Roughly 60% of the $3,000 comes from local selling and 40% from the store. Ignoring the store is viable but slower, up to 14 days.

### Selling on jijiji

1. **Photo.** With an item placed in the world, you raise a camera and take the picture. The listing uses the actual picture you took. A clear, centred, well-lit shot gets more replies; a bad one gets fewer, plus comments about it.
2. **Ad.** Choose an honest, hyped or lying description. The title can be edited freely, for fun only.
3. **Price.** You type it in. Similar ads are visible for comparison.
4. **Replies.** Messages arrive over the next hours. More come if the price is low, the photo is good and your rating is high. An ad far above value gets none, or gets mocked.
5. **Haggling by message.** Accept, counter with a number, hold firm, or ignore. Each buyer has a hidden maximum and limited patience.
6. **Agree a meetup** from two or three offered times: at the gas station, or at the shed for bulky items.
7. **Meet.** The buyer walks up, inspects the item, and usually tries for a little more off. You accept, refuse, or explain the flaw with a chosen line. You are paid in cash.

The phone reminds you 3 game hours ahead, and buyers wait 3 game hours (one real minute). If you miss them, they message you angrily and your rating drops.

**Shipping instead of meeting.** Any small or medium item can also be offered to out-of-town buyers. They do not haggle. You take the item to the post office and pay postage ($6 small, $14 medium). The money arrives 2 days later. If the ad lied, they may demand a refund. **(starting values)**

### Buyer types

| Type | Behaviour |
|---|---|
| **The lowballer** | Opens at 30 to 50% of the price; can be pushed up by holding firm |
| **The no-show** | Agrees at once, then has a 60% chance of not coming, with an elaborate excuse |
| **The trader** | Offers an object instead of money. Sometimes it is worth far more, sometimes it is a ham |
| **The oversharer** | Pays fairly, but the meetup comes with a life story. Listening improves your rating |

There are also ordinary buyers, who make up about a third of the total so the others stay funny. **(my call)**

### Reputation: the town remembers

- jijiji shows a star rating from 1 to 5. You start with none, treated as 3.
- Honest ads, showing up and being patient raise it. Lies that get noticed, missed meetups and refunds lower it.
- Lies are not always noticed. A small one (one condition step) is caught about half the time, a big one about nine times in ten. A buyer who catches you walks away, your rating drops, and word spreads: relisting that item with the same lie attracts far fewer replies. Lying should pay now and then, and never be the best overall plan. **(starting values)**
- A low rating means fewer replies and lower offers, never zero. A high one means more replies and less haggling.
- Shopkeepers and passers-by comment on specific things you did: "You're the one who sold Gary half a treadmill."

## 7. AliExcess and dropshipping

### AliExcess (the supplier)

- A crowded shopping site: countdown timers, 84 to 96% off everything, badly translated product names, five-star reviews that describe a disaster.
- About **20 products**, sold in packs of 5, 10 or 25. Bigger packs cost less per item. Medium goods come in packs of 5 only, so orders fit in the shed. Single samples cost more each and arrive the next day. Things for yourself, such as shed upgrades, are sold singly. **(my call)**
- Each product has a hidden quality range. Reviews and suspicious photos give hints. What arrives may be great, bad, or not quite the thing (a phone case for a phone that does not exist).
- The first order always arrives the next day. After that, delivery takes 2 to 3 days, tracked with unhelpful updates. Boxes land outside the shed door and you open them by hand.
- Stock can be sold one at a time on jijiji. Selling many of the same thing locally pushes its price down for a few days, because the town is small.

### Shoplift-ify (the dropshipping app)

Unlocks when you have opened your first AliExcess order and earned $150 in total, typically on day 3 or 4. It costs **$29 a week**. **(starting values)**

1. **Pick a product** from the AliExcess catalogue. You never touch the stock.
2. **Build the store page.** Choose a store name, one of several overdesigned themes, a headline, and claims to tick ("Doctor recommended*", "Only 3 left"). A live preview shows the ridiculous result.
3. **Set the price.**
4. **Buy today's ads**, from $5 to $100, paid from cash up front. They must be bought again each day, so the store never runs itself.
5. **Orders arrive during the day.** Money shows as "pending" and is paid out the next morning, minus the product's cost.
6. **Trouble arrives 1 to 2 days later:** refund requests, reviews, angry messages. For each one you refund, offer 10% off, or send a scripted apology. Ignored ones are refunded automatically with a fee.

How it behaves:
- Visitors come from ad spend, multiplied by the product's current popularity.
- Popularity rises, peaks and fades over about 5 to 7 days, so there is time to test a sample, but a winner cannot run forever.
- Bigger claims and higher prices sell more hype but bring more refunds. Poor hidden quality makes it worse. Testing a sample from AliExcess first is worthwhile.
- One store with one active product at a time in this release. **(my call)**
- A store earns well at its best and can lose money. Refunds and fees beyond your cash become money owed.
- Store reviews are separate from your jijiji rating, because the customers are strangers somewhere else. That separation is part of the satire.

Local selling is steady, sociable and limited by your legs. Dropshipping is remote, scalable and risky. Neither should make the other pointless in this release.

## 8. Progress and spending

### Net worth and Clout

**Net worth** = cash + stock at what you paid for it + belongings at resale value − money owed. Pending store money counts only when paid.

**Clout** comes from belongings that people can see: your car, the watch you wear, shed upgrades. In this release it does very little on purpose. It changes how people greet you and raises opening offers by up to 5%. It has a rank with a dismissive title, starting at "Who?".

The **Net Worth app** shows both, a graph over time, the next goal and when rent is due:

```
 NET WORTH  $1,284        CLOUT  12 "Who?"
 Cash $310 | Stock $174 | Stuff $800
 Next: Rent an apartment   [#---------] $310 / $3,000 cash
 Shed rent due Friday: $25
```

The apartment goal counts **cash, with no debt**, so buying a car is a real decision: it helps you earn and look good but pushes the apartment back.

### Things to buy

| Thing | Where | Price (starting values) | What it does |
|---|---|---|---|
| Bicycle | Already yours, leaning on the shed | – | Faster than walking; carries one medium item |
| Rusty hatchback, "runs, mostly" | Used car lot | $600 | Carries bulky items plus 4 more |
| Beige sedan | Used car lot | $1,400 | Same, faster, some Clout |
| Lowered sports coupe with a huge spoiler | Used car lot | $2,800 | Fastest, tiny boot, most Clout |
| Digital watch | Pawn shop | $25 | A little Clout |
| "Fossilised" watch | Pawn shop | $140 | Some Clout |
| Second-hand luxury watch | Pawn shop | $950 | A lot of Clout, holds its value |
| Suspiciously cheap luxury watch | AliExcess, single item | $38 | A lot of Clout until someone notices, then less than none. Cannot be resold: the pawn shop laughs and tells everyone |
| Shed upgrades: shelves, real mattress, string lights, space heater, gaming chair, RGB strips | Thrift store and AliExcess | $20 to $180 | Shelves double storage; the rest add Clout and change how the shed looks |
| Chad Grindwell's course | Pop-up ads | $997 | One page. "Step 1: sell a course." No other use **(my call)** |

Cars can be sold back to the car lot at 70% of the price. The pawn shop buys watches back at 60%, or 85% for the luxury one. Shed upgrades cannot be sold. None of these can be listed on jijiji in this release. **(starting values, my call)** Apart from the fake watch, cars and watches are bought face to face, not from a menu.

### The ending

With $3,000 cash and nothing owed, the landlord, waiting outside the apartment building at the far end of main street, will rent you the apartment. The building is visible from the first day. Paying plays a short moving-out scene: your parents are proud, then immediately discuss what to do with the shed. A summary card shows days taken, items flipped, money earned, worst review and Clout. Then Chad Grindwell messages: "Ever thought about teaching?" and the card says the story continues.

After the ending you can keep playing the same save in the town, still based at the shed.

## 9. The town and the people

A single continuous outdoor area with no loading between places. Shop interiors are part of it.

```
 [Parents' house]                                          [Apartment
  [Backyard+SHED]                                            building]
 ======== residential street ====+==== main street ===================
                                 |  [Thrift]   [Pawn]    [Post office]
                                 |  [Gas station: meetups]  [Used cars]
```

- Shed to apartment building takes about 75 real seconds on foot, 35 on the bike. The gas station is about 40 seconds on foot.
- You can enter: the shed, thrift store, pawn shop and post office. The used car lot and gas station forecourt are outdoors. Your parents' house and other houses are closed; your parents come to the door or the yard.
- Shops open 9:00 AM to 8:00 PM. The gas station forecourt is always open.
- Day turns to evening and night. No weather. **(my call)**
- A water tower with the town's name can be seen from everywhere. Town name: **Middling**. **(my call)**

**Pawn shop.** Buys nearly any used item instantly, and sells watches. Offers vary between 25 and 45% of value and drop if you keep bringing the same thing. It refuses AliExcess goods, so bulk stock cannot be dumped there.

**People.** Mom and Dad; one keeper each for the thrift store, pawn shop and post office; the car salesperson; the landlord; buyers put together from interchangeable bodies, clothes, hats and faces; and 6 to 10 people walking around as background. Named townspeople come back as repeat buyers and remember you.

**Conversation** uses speech bubbles with two to four reply choices. Characters make short nonsense-sound voices rather than speaking. **(my call)**

**Movement.** WASD and mouse. Shift to run, E to interact, Tab for the phone, Esc to pause or leave the computer. Browsers use Esc to release the mouse, so the pause screen appears whenever the mouse is released, and carrying on takes a click on Resume. Leaving the computer should go straight back to looking around, with "click to continue" as the fallback. Cars and the bike handle simply and forgivingly. People jump out of the way and cannot be hurt. Nothing gets damaged.

**Phone.** An old flip phone shows messages, today's meetups and the time while you are away from the computer. You can read and send quick replies to buyers who have already agreed to meet. Everything else needs the computer, so the computer stays the centre of the game. **(my call)**

## 10. Look and sound

**Comic Book**, as in the approved mockup (`.superpowers/draft/overall-look.html`, option C):

- Thick black outlines, flat bright colour in two or three steps of shade, chunky simple shapes, dots in the sky.
- Speech bubbles, yellow boxed labels with a hard black shadow, bold rounded lettering.
- Palette from the mockup: sky `#2fc3ee`, grass `#5fd14a`, wood `#e08a3c`, red roof `#ff4b5c`, yellow `#ffde2e`, desktop pink `#ff5b96`, window bars `#39c6e8`, guru purple `#7b3ff2`.
- Big moments get comic treatment: a "KA-CHING" burst on a sale, "SOLD", "NO SHOW".
- Outlines must cover outer edges and important inner edges, as in the mockup, on cars and people as well as blocks. The mockup's method only suits simple shapes, and the usual ready-made one draws everything twice. A method that stays fast for a whole street has to be proven early.

Prefer models made for the game or built from code, so everything matches. Free third-party assets must have a licence allowing this use and be listed in the credits.

Sound: cheerful, slightly cheap background music, interface clicks, a till sound for sales, nonsense voices. Separate volume controls for music and effects. Nothing plays before the player's first click.

## 11. The computer

**Entering.** Interact with the computer and the view moves in until the screen fills most of the window, with the edge of the monitor still showing. Esc or "Shut down" returns you to the shed.

**The operating system ("HustleOS").** Only the skin is a cartoon. It must behave like a real one:
- Desktop icons, a menu bar with the clock, and a dock.
- Windows that can be dragged, resized, minimised, maximised, closed and overlapped. Clicking brings one to the front.
- Notifications. Pop-up ads arrive as windows you have to close.
- Windows stay as they were when you stand up and come back.

**The apps**

| App | Parody of | Layout to stay true to |
|---|---|---|
| **jijiji** | Kijiji, Facebook Marketplace | Search and categories, grid of photo ads, ad page, messages, your ads, rating |
| **AliExcess** | AliExpress, PandaBuy | Dense product grid, deal banners, product page with reviews, cart, order tracking |
| **Shoplift-ify** | Shopify | Sidebar admin: home, product, store page, ads, orders, sales graph |
| **Net Worth** | Banking and finance apps | Section 8 |
| **Settings** | System settings | Sound, mouse speed, graphics quality, save file |
| **Dignity** | Recycle bin | A joke. It is empty |

**Adding apps later.** Each app is self-contained: it declares its name, icon, starting window size and when it unlocks, and reads and changes the game only through one shared, documented set of actions. The desktop has no knowledge of specific apps. Adding a new app must not require editing the desktop or the other apps.

**Names and logos** are original parodies. No real logos, or close copies of them. All names here are placeholders the user has seen in the mockup but not formally approved, and should be checked for existing use before release.

**Content level:** suitable for teens. No slurs, sexual content or real people.

## 12. How it is put together

The user chose the web and left the rest open. These are my calls:

- **TypeScript and Three.js.** The computer is ordinary HTML and CSS drawn over the 3D view, not painted onto a surface inside it.
- **Four separate parts:**
  1. **Game rules:** time, money, items, buyers, reputation, orders, store. No graphics or page code, so it can be tested and simulated quickly. Randomness comes from a seed stored in the save.
  2. **3D world:** town, movement, vehicles, people, picking things up, camera photos.
  3. **Computer:** the desktop and apps.
  4. **Content:** items, products, dialogue, messages, prices and tuning numbers, kept as data so jokes and balance change without touching logic.
- The world and the computer never change game state directly. They ask the game rules to do things and react to what happened.

**Saving.** Automatic, in the browser: on waking, after each sale or purchase, and every minute. One save slot, plus "New game". The save has a version number so later releases can upgrade it. Item photos are stored small and removed after an ad closes. Settings can export the save to a file and import it, because browser storage can be cleared or blocked. If storage is blocked, the game says so and still runs.

**Separate saves.** The Game Jolt website, the Game Jolt desktop app and the Windows download will probably each keep their own save. The save file is how players move between them.

**Playing on Game Jolt.** Game Jolt's [public source code](https://github.com/gamejolt/gamejolt) suggests browser games open in their own tab inside a frame, without restrictions on mouse capture or saving, and that a "fit to screen" option should be turned on. The live site may differ, so it still has to be tested. If the mouse cannot be captured, holding a button and dragging looks around instead.

**Performance targets.** Total download under 40 MB, playable within 10 seconds on ordinary broadband, 60 frames a second at 1080p on a typical laptop with built-in graphics using the default quality setting. Current Chrome, Edge and Firefox on a computer. Safari is welcome but not required.

**Windows version.** The same game wrapped as a downloadable Windows program, made after the browser version works. It must not need different game code.

## 13. Checking it works

- Game rules have automated tests, including rent and debt, haggling, refunds, storage limits, never getting stuck, and saving and loading.
- Simulated players run hundreds of games with different strategies: careful local flipper, all-in dropshipper, liar, borrows as much as possible, does almost nothing. "All-in dropshipper" means as soon as the store unlocks. Runs are measured in **estimated real minutes as well as game days**, including paused conversation time. A sensible player reaches $3,000 debt-free in **8 to 12 game days**, which should be 60 to 90 real minutes. No strategy gets stuck, and none finishes in under 40 real minutes. **(starting values)**
- An automated browser run completes the first sale, sleeps, reloads and continues.
- Real people play it. The first sale takes under 5 minutes without outside help, and they laugh at least once before Friday.

**Prove these first**, because they could change the design:
1. A small test build on Game Jolt: does it run, capture the mouse and save? Then upload a second build and check the first build's save survives, because updates depend on it. Its current limits could not be confirmed. The user would need to upload it from their own account, kept private or unlisted.
2. Comic outlines on a street-sized scene with cars and people, at 60 frames a second and 1080p on a typical laptop with built-in graphics.
3. The computer opening smoothly over the 3D view, with the mouse passing back and forth correctly.

## 14. Order of work

1. The three proofs above.
2. The shed, backyard, computer and jijiji, up to the complete first sale. This is the first playable version, and the point to stop and ask whether it is fun.
3. Main street, shops, buyer types, reputation, rent.
4. AliExcess, then Shoplift-ify.
5. Cars, watches, upgrades, the ending.
6. Balance, sound, polish, Game Jolt release, Windows download.

## 15. Left to the builder

Code structure beyond section 12, build tools and libraries, exact haggling and demand formulas, the individual items and jokes (matching the tone here), shop interior layouts, music choice, and any **(starting value)** as long as the goals in section 2 and checks in section 13 hold.
