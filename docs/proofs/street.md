# Proof: comic outlines on a whole street

Run `npm run dev`, then `node scripts/measure.mjs` (or `node scripts/measure.mjs uncapped`). Scene: 20 houses, 40 trees, 200 fence boards, 6 cars, 12 people. 1920x1080, camera moving for 20 seconds, Chrome 159.

| Run | Average frame | Worst 1% |
|---|---|---|
| Normal (follows the 200 Hz monitor) | 5.0 ms | 5.2 ms |
| No frame limit | 0.5 ms | 3.8 ms |

Target: 16.7 ms. **Passed on this machine** (NVIDIA RTX 3060, i5-12400F).

**Not tested:** built-in laptop graphics. This processor has none. The headroom is about 30 times, so a typical laptop should manage, but that is an estimate and needs checking on a real one.

Method used: the planned one. A second pass records direction, part and distance per pixel, then a full-screen pass draws the lines. No fallback was needed.

![Street](street.png)
