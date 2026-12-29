/** Seeded random numbers (mulberry32). The position lives in the save, so loading continues the same luck. */
export class Rng {
  constructor(private readonly holder: { rng: number }) {}

  /** 0 up to, not including, 1. */
  next(): number {
    this.holder.rng = (this.holder.rng + 0x6d2b79f5) >>> 0
    let t = this.holder.rng
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }

  range(a: number, b: number): number { return a + (b - a) * this.next() }
  /** Whole number from a to b, both included. */
  int(a: number, b: number): number { return a + Math.floor(this.next() * (b - a + 1)) }
  chance(p: number): boolean { return this.next() < p }
  pick<X>(list: readonly X[]): X { return list[Math.floor(this.next() * list.length)]! }
}
