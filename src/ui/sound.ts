import { Rng } from '../rules/rng'

/** Every noise in the game, made on the spot. Nothing exists until `wake`, which waits for the first click. */
function createSound() {
  let ctx: AudioContext | null = null
  let out: GainNode | null = null
  let volume = 0.7

  interface Note { at?: number; to?: number; shape?: OscillatorType; loud?: number }
  const tone = (hz: number, seconds: number, { at = 0, to = hz, shape = 'sine', loud = 0.3 }: Note = {}) => {
    if (!ctx || !out || volume === 0) return
    const start = ctx.currentTime + at
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = shape
    o.frequency.setValueAtTime(hz, start)
    o.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + seconds)
    g.gain.setValueAtTime(0.0001, start)
    g.gain.exponentialRampToValueAtTime(loud, start + 0.008)
    g.gain.exponentialRampToValueAtTime(0.0001, start + seconds)
    o.connect(g).connect(out)
    o.start(start)
    o.stop(start + seconds + 0.02)
  }
  const rattle = (seconds: number, hz: number, at = 0, loud = 0.3) => {
    if (!ctx || !out || volume === 0) return
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2
    const source = ctx.createBufferSource()
    source.buffer = buffer
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = hz
    const g = ctx.createGain()
    g.gain.value = loud
    source.connect(filter).connect(g).connect(out)
    source.start(ctx.currentTime + at)
  }

  return {
    /** Call from a click or key press. Browsers allow no sound before one. */
    wake() {
      try {
        if (!ctx) {
          ctx = new AudioContext()
          out = ctx.createGain()
          out.gain.value = volume
          out.connect(ctx.destination)
        }
        if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
      } catch { /* a silent game is still a game */ }
    },
    setVolume(v: number) { volume = v; if (out) out.gain.value = v },
    click() { tone(720, 0.04, { to: 420, shape: 'square', loud: 0.06 }) },
    bell() { for (const at of [0, 0.16]) { tone(2350, 0.5, { at, loud: 0.16, shape: 'triangle' }); tone(3520, 0.35, { at, loud: 0.08 }) } },
    shutter() { rattle(0.05, 3200, 0, 0.7); rattle(0.07, 1800, 0.09, 0.6) },
    ding() { tone(1320, 0.5, { loud: 0.22 }); tone(1760, 0.7, { at: 0.09, loud: 0.18 }) },
    /** A box giving up. */
    pop() { rattle(0.14, 700, 0, 0.8); tone(260, 0.16, { at: 0.05, to: 620, shape: 'triangle', loud: 0.25 }); rattle(0.2, 2200, 0.12, 0.35) },
    kaching() {
      rattle(0.09, 2600, 0, 0.8)
      rattle(0.16, 900, 0.09, 0.7)
      for (const hz of [2093, 2637, 3136]) tone(hz, 0.9, { at: 0.15, loud: 0.14, shape: 'triangle' })
    },
    fail() { tone(300, 0.28, { to: 220, shape: 'sawtooth', loud: 0.12 }); tone(210, 0.6, { at: 0.26, to: 95, shape: 'sawtooth', loud: 0.13 }) },
    /** Nobody has a voice actor. Each person mumbles at their own pitch. */
    mumble(seed: number, text: string) {
      const r = new Rng({ rng: seed >>> 0 })
      const base = r.range(120, 330)
      const syllables = Math.min(14, Math.ceil(text.length / 5))
      for (let i = 0; i < syllables; i++) {
        const hz = base * r.range(0.85, 1.25)
        tone(hz, 0.085, { at: i * 0.095, to: hz * r.range(0.8, 1.1), shape: 'triangle', loud: 0.2 })
      }
    },
  }
}
export const sound = createSound()
