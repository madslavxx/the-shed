import { writeFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { T } from '../../src/content/tuning'
import { type Run, simulate, type Strategy } from './player'

const SEEDS = 40
const mid = (list: number[]) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)]!
const play = (strategy: Strategy, days: number) => Array.from({ length: SEEDS }, (_, seed) => simulate(strategy, seed, days))
const worthAt = (r: Run, day: number) => r.worth[day] ?? r.worth.at(-1)!
const day = (r: Run) => r.day3000 ?? 99

describe('simulated players with AliExcess and a store, 40 games each', () => {
  let runs: Record<'careful' | 'sensible' | 'dropshipper' | 'greedyStore' | 'shrewd' | 'bold' | 'casual' | 'lost', Run[]>
  beforeAll(() => {
    runs = { careful: play('careful', 25), sensible: play('sensible', 25), dropshipper: play('dropshipper', 25), greedyStore: play('greedyStore', 13), shrewd: play('shrewd', 25), bold: play('bold', 25), casual: play('casual', 30), lost: play('lost', 30) }
  }, 60_000)

  it('sensible: 60 to 90 real minutes to $3,000 with no debt, at least 90% of games, in 10 to 16 days', () => {
    const done = runs.sensible.filter(r => r.day3000 !== null)
    expect(done.length).toBeGreaterThanOrEqual(SEEDS * 0.9)
    for (const r of done) expect(r.owed).toBe(0)
    const days = mid(runs.sensible.map(day))
    expect(days).toBeGreaterThanOrEqual(10); expect(days).toBeLessThanOrEqual(16)
    const minutes = mid(runs.sensible.map(r => r.realMinutes))
    expect(minutes).toBeGreaterThanOrEqual(60); expect(minutes).toBeLessThanOrEqual(90)
  })
  it('sensible: 30 to 50% of the profit comes from the store', () => {
    const share = mid(runs.sensible.map(r => r.fromStore / (r.worth.at(-1)! - T.START_CASH)))
    expect(share).toBeGreaterThanOrEqual(0.3); expect(share).toBeLessThanOrEqual(0.5)
  })
  it('sensible is faster than careful, which still gets there', () => {
    expect(mid(runs.sensible.map(day))).toBeLessThan(mid(runs.careful.map(day)))
    expect(runs.careful.filter(r => r.day3000 !== null).length).toBeGreaterThanOrEqual(SEEDS * 0.9)
  })
  it('nobody gets there in under 40 real minutes, or gets stuck', () => {
    const all = [...runs.sensible, ...runs.dropshipper, ...runs.shrewd, ...runs.bold]
    for (const r of all) expect(r.stuck).toBe(false)
    // One freak run of luck in 160 is let through: a store that sells out before anybody has had time to complain.
    const quick = all.filter(r => r.day3000 !== null && r.realMinutes < 40)
    expect(quick.length).toBeLessThanOrEqual(1)
    for (const r of quick) expect(r.realMinutes).toBeGreaterThanOrEqual(35)
  })
  it('greedy store: ends day 12 with less than sensible, and usually owes money at some point', () => {
    expect(mid(runs.greedyStore.map(r => worthAt(r, 12)))).toBeLessThan(mid(runs.sensible.map(r => worthAt(r, 12))))
    expect(mid(runs.greedyStore.map(r => r.fromStore))).toBeLessThan(0)
    expect(runs.greedyStore.filter(r => r.everOwed).length).toBeGreaterThan(SEEDS / 2)
  })
  it('making every claim there is loses to making two, even at a fair price and answering everyone', () => {
    expect(mid(runs.bold.map(r => r.realMinutes))).toBeGreaterThan(mid(runs.shrewd.map(r => r.realMinutes)) * 1.1)
    expect(mid(runs.bold.map(r => worthAt(r, 12)))).toBeLessThan(mid(runs.shrewd.map(r => worthAt(r, 12))))
  })
  it('a slow first game gets there, as long as the store makes sense to them', () => {
    expect(runs.casual.filter(r => r.day3000 !== null).length).toBeGreaterThanOrEqual(SEEDS * 0.85)
    expect(mid(runs.casual.map(r => r.realMinutes))).toBeLessThanOrEqual(120)
    // What playtest 3 looked like: $500 on day 10. The screens have to teach this, because the numbers will not save anybody.
    expect(mid(runs.lost.map(r => r.fromStore))).toBeLessThan(0)
    expect(mid(runs.lost.map(r => worthAt(r, 9)))).toBeLessThan(mid(runs.casual.map(r => worthAt(r, 9))) * 0.7)
  })
  // SHOW2=somewhere.txt writes the table for docs/balance.md.
  it.runIf(process.env.SHOW2)('writes a summary', () => {
    writeFileSync(process.env.SHOW2!, Object.entries(runs).map(([k, r]) => {
      const done = r.filter(x => x.day3000 !== null)
      const w = (d: number) => `$${Math.round(mid(r.map(x => worthAt(x, d))) / 100)}`
      const days = done.map(day)
      const when = done.length > SEEDS / 2 ? `${mid(r.map(day))} (${Math.min(...days)} to ${Math.max(...days)})` : 'mostly not'
      const fastest = done.length ? Math.round(Math.min(...done.map(x => x.realMinutes))) : '-'
      return `| ${k} | ${done.length} of ${SEEDS} | ${when} | ${Math.round(mid(r.map(x => x.realMinutes)))} (fastest ${fastest}) | ${w(3)} | ${w(6)} | ${w(9)} | ${w(12)} | $${Math.round(mid(r.map(x => x.fromStore)) / 100)} | ${r.filter(x => x.everOwed).length} |`
    }).join('\n'))
  })
})
