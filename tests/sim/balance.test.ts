import { writeFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { type Run, simulate, type Strategy } from './player'

const SEEDS = 40
const mid = (list: number[]) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)]!
const runs = {} as Record<Strategy, Run[]>
const play = (strategy: Strategy, days: number) => { runs[strategy] = Array.from({ length: SEEDS }, (_, seed) => simulate(strategy, seed, days)) }
const worthAt = (r: Run, day: number) => r.worth[day] ?? r.worth.at(-1)!
/** Net worth gained from the end of one day to the end of another. */
const gained = (r: Run, from: number, to: number) => worthAt(r, to) - worthAt(r, from)

describe('simulated players, 40 games each', () => {
  beforeAll(() => { play('careful', 25); play('liar', 16); play('curb', 16); play('idle', 16) }, 30_000)

  it('careful flipper: 60 to 90 real minutes to $3,000 with no debt, in 10 to 16 days', () => {
    // The spec says real minutes win over days. See docs/balance.md.
    const done = runs.careful.filter(r => r.day3000 !== null)
    expect(done.length).toBeGreaterThanOrEqual(SEEDS * 0.9)
    const days = mid(runs.careful.map(r => r.day3000 ?? 99))
    expect(days).toBeGreaterThanOrEqual(10); expect(days).toBeLessThanOrEqual(16)
    const minutes = mid(runs.careful.map(r => r.realMinutes))
    expect(minutes).toBeGreaterThanOrEqual(60); expect(minutes).toBeLessThanOrEqual(90)
    for (const r of done) expect(r.owed).toBe(0)
  })
  it('nobody gets there in under 40 real minutes', () => {
    for (const r of Object.values(runs).flat()) if (r.day3000 !== null) expect(r.realMinutes).toBeGreaterThanOrEqual(40)
  })
  it('liar: earns less than the careful flipper', () => {
    expect(mid(runs.liar.map(r => gained(r, 0, 12)))).toBeLessThan(mid(runs.careful.map(r => gained(r, 0, 12))) * 0.7)
  })
  it('curb only: slower, never stuck, clears debt', () => {
    expect(mid(runs.curb.map(r => gained(r, 0, 12)))).toBeLessThan(mid(runs.careful.map(r => gained(r, 0, 12))) * 0.7)
    for (const r of runs.curb) { expect(r.stuck).toBe(false); expect(r.owed).toBe(0); expect(r.sold).toBeGreaterThan(5) }
  })
  it('does almost nothing: owes money, still has something to sell every day', () => {
    for (const r of runs.idle) { expect(r.owed).toBeGreaterThan(0); expect(r.stuck).toBe(false) }
  })
  it('earns more in days 7 to 9 than in days 1 to 3, by at least double', () => {
    expect(mid(runs.careful.map(r => gained(r, 6, 9)))).toBeGreaterThanOrEqual(2 * mid(runs.careful.map(r => gained(r, 0, 3))))
  })
  // SHOW=somewhere.txt writes the table for docs/balance.md.
  it.runIf(process.env.SHOW)('writes a summary', () => {
    writeFileSync(process.env.SHOW!, (Object.keys(runs) as Strategy[]).map(k => {
      const r = runs[k]
      const done = r.filter(x => x.day3000 !== null)
      const w = (d: number) => `$${Math.round(mid(r.map(x => worthAt(x, d))) / 100)}`
      const days = done.map(x => x.day3000!)
      const when = done.length ? `${mid(r.map(x => x.day3000 ?? 99))} (${Math.min(...days)} to ${Math.max(...days)})` : 'never'
      const minutes = done.length ? `${Math.round(mid(r.map(x => x.realMinutes)))} (fastest ${Math.round(Math.min(...done.map(x => x.realMinutes)))})` : ''
      return `| ${k} | ${done.length} of ${SEEDS} | ${when} | ${minutes} | ${w(3)} | ${w(6)} | ${w(9)} | ${w(12)} | ${r.filter(x => x.everOwed).length} |`
    }).join('\n'))
  })
})
