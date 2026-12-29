export interface Win { id: string; x: number; y: number; w: number; h: number; z: number; min: boolean; max: boolean }
export interface Desk { w: number; h: number }

export const BAR = 34
const MIN_W = 260
const MIN_H = 180
/** How much of a title bar must stay within reach. */
const GRIP = 80

const between = (v: number, low: number, high: number) => Math.max(low, Math.min(high, Number.isFinite(v) ? v : low))
const change = (wins: Win[], id: string, f: (w: Win) => Partial<Win>) => wins.map(w => (w.id === id ? { ...w, ...f(w) } : w))
const nextZ = (wins: Win[]) => wins.reduce((z, w) => Math.max(z, w.z), 0) + 1

export function openWin(wins: Win[], want: { id: string; w: number; h: number }, desk: Desk): Win[] {
  if (wins.some(w => w.id === want.id)) return focusWin(wins, want.id)
  const w = Math.min(want.w, desk.w - 8)
  const h = Math.min(want.h, desk.h - 8)
  // Each new window sits a step down and right of the last, starting over when it would not fit.
  const step = (room: number, n: number, first: number) => (room < 28 ? Math.max(0, room / 2) : (first + n * 28) % room)
  const n = wins.length
  return [...wins, { id: want.id, x: step(desk.w - w, n, 24), y: step(desk.h - h, n, 14), w, h, z: nextZ(wins), min: false, max: false }]
}

export const closeWin = (wins: Win[], id: string) => wins.filter(w => w.id !== id)
export const focusWin = (wins: Win[], id: string) => change(wins, id, () => ({ z: nextZ(wins), min: false }))
export const toggleMin = (wins: Win[], id: string) => change(wins, id, w => ({ min: !w.min }))
export const toggleMax = (wins: Win[], id: string) => change(wins, id, w => ({ max: !w.max }))

export const moveWin = (wins: Win[], id: string, x: number, y: number, desk: Desk) =>
  change(wins, id, w => ({ x: between(x, GRIP - w.w, desk.w - GRIP), y: between(y, 0, Math.max(0, desk.h - BAR)) }))

export const resizeWin = (wins: Win[], id: string, w: number, h: number, desk: Desk) =>
  change(wins, id, () => ({ w: between(w, MIN_W, Math.max(MIN_W, desk.w)), h: between(h, MIN_H, Math.max(MIN_H, desk.h)) }))
