/** What the tracking page says, from far away to nearly here. */
export const TRACKING = {
  leaving: [
    'Your order has been seen by a person.', 'Your parcel is being put in a bag. The bag is being put in a box. The box is being put in a bag.',
    'Your parcel has left the building. The building misses it.', 'Label printed. Label lost. Label found on Steve.',
    'Your parcel is next to a different parcel. They look alike.', 'Payment received! Dancing in warehouse.',
  ],
  travelling: [
    'Your parcel has seen the sea.', 'Your parcel is in a country. Good for it.', 'Your parcel changed planes. We are told it was brave.',
    'Your parcel is being looked at by a dog.', 'Your parcel went the wrong way, but quickly.', 'Your parcel is resting.',
    'Your parcel arrived at a facility. It is the same facility.', 'No news. This is news.',
  ],
  near: [
    'Your parcel is in Middling. So is the driver. They have not met.', 'Your parcel is on a truck behind a slower truck.',
    'The driver has your parcel and a sandwich.', 'Out for delivery! Or out.', 'The driver can see a shed. There are many sheds.',
    'Nearly. Do not stand by the door. It makes him nervous.',
  ],
} as const

export const BANNERS = [
  'ENDS IN', 'FINAL DAY (DAY 412)', 'SPEND MORE SAVE MORE SPEND', 'WAREHOUSE IS CRYING', 'BIRTHDAY OF CEO’S BOAT',
] as const

/** People who leave reviews. */
export const REVIEWERS = [
  'M***a', 'Happy Customer Real', 'D. from Outside', 'Boris2', 'Linda (verified human)', 'J***n', 'Aunt of Buyer', 'user_00000004', 'Captain Ted', 'Someone Pleased',
  'K***k', 'No Name Given', 'Fourth Time Buyer', 'P***p', 'Regina W.', 'Not The Seller',
] as const
