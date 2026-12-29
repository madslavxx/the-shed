/** Every number that shapes the balance. Money is in cents, time in game minutes. */
export const T = {
  START_CASH: 4317,
  GAME_MINUTES_PER_SECOND: 3,
  WAKE: 480,
  SLEEP_FROM: 1200,
  PASS_OUT: 120,
  LATE_WAKE: 600,
  MORNING_CHORES: 360,
  CONDITION_FACTOR: { junk: 0.4, worn: 0.7, good: 1, likeNew: 1.25 },
  APARTMENT: 300_000,

  POCKETS: 6,
  SHED_SPACE: 8,
  SPACE: { small: 0.25, medium: 1, bulky: 2 },
  CURB_SPOTS: 6,
  CURB_KEEP: 2 * 1440,
  CURB_CONDITIONS: { junk: 0.45, worn: 0.4, good: 0.15 },

  MAX_PRICE: 99_999_999,
  REPLY_CHECK: 10,
  REPLY_RATE: 0.3,
  MAX_OPEN_THREADS: 5,
  FIRST_REPLY: 60,

  LOWBALLER_SHARE: 0.3,
  THREAD_LIFE: 1440,

  WARN_BEFORE: 180,
  BUYER_WAITS: 180,
  MEET_FROM: 540,
  MEET_UNTIL: 1260,
  PRICE_DROP_CHANCE: 0.5,
  REFUSE_KEEPS: 0.7,
  EXPLAIN_KEEPS_HONEST: 0.85,
  EXPLAIN_KEEPS_OTHER: 0.4,
  CATCH_SMALL_LIE: 0.5,
  CATCH_BIG_LIE: 0.9,
} as const
