import { Color } from 'three'

export interface Daylight { sun: number; sunColor: Color; fill: number; fillColor: Color; high: Color; low: Color; dots: number }

const key = (at: number, sun: number, sunColor: string, fill: number, fillColor: string, high: string, low: string, dots: number) =>
  ({ at, sun, sunColor: new Color(sunColor), fill, fillColor: new Color(fillColor), high: new Color(high), low: new Color(low), dots })

const KEYS = [
  key(0, 0.55, '#8fa4ff', 0.95, '#8b96ff', '#221a5e', '#4b3fa8', 0.25),
  key(300, 0.55, '#8fa4ff', 0.95, '#8b96ff', '#221a5e', '#4b3fa8', 0.25),
  key(400, 1.7, '#ffc48a', 1.2, '#ffd9e0', '#6fa8f0', '#ffc9a3', 0.5),
  key(510, 2.6, '#fff3dc', 1.5, '#ffffff', '#2fc3ee', '#bdf0fb', 0.65),
  key(990, 2.6, '#ffffff', 1.5, '#ffffff', '#2fc3ee', '#bdf0fb', 0.65),
  key(1130, 2.3, '#ffb066', 1.3, '#ffd2b0', '#ff8a5c', '#ffd98a', 0.6),
  key(1210, 1.4, '#ff8f7a', 1.1, '#d9a6ff', '#7a4bc8', '#ff9a7a', 0.45),
  key(1290, 0.6, '#8fa4ff', 0.95, '#8b96ff', '#221a5e', '#4b3fa8', 0.25),
  key(1440, 0.55, '#8fa4ff', 0.95, '#8b96ff', '#221a5e', '#4b3fa8', 0.25),
]

/** The light at a minute of the day. */
export function daylight(minute: number): Daylight {
  const i = Math.max(0, KEYS.findIndex(k => k.at > minute) - 1)
  const a = KEYS[i]!
  const b = KEYS[i + 1]!
  const t = (minute - a.at) / (b.at - a.at)
  const mix = (x: number, y: number) => x + (y - x) * t
  return {
    sun: mix(a.sun, b.sun), fill: mix(a.fill, b.fill), dots: mix(a.dots, b.dots),
    sunColor: a.sunColor.clone().lerp(b.sunColor, t), fillColor: a.fillColor.clone().lerp(b.fillColor, t),
    high: a.high.clone().lerp(b.high, t), low: a.low.clone().lerp(b.low, t),
  }
}

/** How well lit something is, 0 to 1. The shed has one bulb, day and night. */
export const lightAt = (minute: number, indoors: boolean) => {
  const sky = Math.min(1, daylight(minute).sun / 2.6)
  return indoors ? Math.max(0.6, sky * 0.75) : sky
}
