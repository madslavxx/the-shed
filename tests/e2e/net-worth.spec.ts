import { expect, test } from '@playwright/test'

test('the Net Worth graph keeps round dots, on the line, when the window is maximized', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await page.evaluate(`(() => {
    const s = window.__shed.game.state
    s.now = 1440 * 3 + 500
    s.worth = [4317, 6317, 5900].map((total, day) => ({ day, total }))
    window.__shed.place({ x: 0.9, z: -0.8, yaw: 0, pitch: -0.3 })
  })()`)
  await page.waitForTimeout(200)
  await page.keyboard.press('KeyE')
  await page.locator('.icons').getByText('Net Worth').click()
  const measure = () => page.evaluate(`(() => {
    const line = document.querySelector('.graph polyline'), m = line.getScreenCTM()
    const points = [...line.points].map(p => p.matrixTransform(m))
    return [...document.querySelectorAll('.graph .dot')].map((d, i) => {
      const r = d.getBoundingClientRect()
      return { w: r.width, h: r.height, off: Math.hypot(r.x + r.width / 2 - points[i].x, r.y + r.height / 2 - points[i].y) }
    })
  })()`) as Promise<{ w: number; h: number; off: number }[]>
  const check = async () => {
    const dots = await measure()
    expect(dots).toHaveLength(4)
    for (const d of dots) { expect(Math.abs(d.w - d.h)).toBeLessThan(0.5); expect(d.off).toBeLessThan(1) }
  }
  await check()
  const width = () => page.locator('.graph').evaluate(g => g.getBoundingClientRect().width)
  const before = await width()
  await page.getByRole('button', { name: 'Maximise Net Worth' }).click()
  await expect.poll(width).toBeGreaterThan(before * 1.5)
  await check()
  await page.screenshot({ path: `.superpowers/graph-${test.info().project.name}.png` })
})
