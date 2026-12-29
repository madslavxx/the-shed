/** Taped to the monitor. */
export const DAD_NOTE = 'Free chair at the curb. Rent is due Friday.\n\nLove, Dad'

/** Texts from the house, forty feet away. `at` is minutes since day 1, 00:00. */
export const NOTES = [
  { at: 14 * 60, from: 'Mom', text: 'I can see you from the kitchen. Are you eating? Blink the light if you are eating.' },
  { at: 1440 + 11 * 60, from: 'Dad', text: 'A stranger asked me where the shed was. I said which one. We only have one.' },
  { at: 2 * 1440 + 10 * 60, from: 'Dad', text: 'Forget rent this week. Your mother feels bad.' },
] as const
