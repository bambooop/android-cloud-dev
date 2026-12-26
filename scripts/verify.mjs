import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { build, preview } from 'vite'

await mkdir('verify-output', { recursive: true })
const config = { mode: 'verify', build: { outDir: 'verify-output/page' } }
await build(config)
const server = await preview({ ...config, preview: { host: '127.0.0.1', port: 4173 } })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
  page.setDefaultTimeout(360000)
  page.on('pageerror', error => { errors.push(error.message); console.error(error.message) })
  page.on('console', message => {
    if (message.type() === 'error') { errors.push(message.text()); console.error(message.text()) }
  })
  page.on('response', response => { if (response.status() >= 400) errors.push(response.url()) })
  await page.goto(server.resolvedUrls.local[0], { timeout: 360000 })
  async function capture(name, steps = 1) {
    console.log('Rendering', name)
    const info = await page.evaluate(async count => {
      await new Promise(resolve => requestAnimationFrame(resolve))
      const stats = window.shot(count)
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
      return stats
    }, steps)
    if (await page.locator('#notice').isVisible()) throw new Error(await page.locator('#notice').innerText())
    await page.screenshot({ path: `verify-output/${name}.png`, timeout: 360000 })
    console.log(name, info.calls, 'calls', info.triangles, 'triangles')
    const level = await page.locator('[data-level][aria-pressed=true]').getAttribute('data-level')
    assert.ok(info.calls <= { low: 60, medium: 100, high: 150 }[level], `${level} draw call budget`)
  }
  const click = selector => page.locator(selector).evaluate(button => button.click())
  await click('[data-level=medium]')
  await capture('follow')
  await page.mouse.move(860, 300)
  await page.mouse.down()
  await page.mouse.move(261, 289)
  await page.mouse.up()
  await page.mouse.wheel(0, -900)
  await capture('portrait', 30)
  await page.keyboard.press('r')
  await page.setViewportSize({ width: 844, height: 390 })
  const client = await page.context().newCDPSession(page)
  await client.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })
  await capture('mobile')
  const swipe = async (left, top, endLeft, endTop) => {
    for (const [type, touchPoints] of [['touchStart', [{ x: left, y: top }]], ['touchMove', [{ x: endLeft, y: endTop }]], ['touchEnd', []]]) {
      await client.send('Input.dispatchTouchEvent', { type, touchPoints })
    }
  }
  const sample = steps => page.evaluate(count => window.sample(count), steps)
  const initial = await sample(0)
  await swipe(550, 185, 660, 135)
  const turning = await sample(1)
  const turned = await sample(30)
  assert.ok(initial.yaw < turning.yaw && turning.yaw < turned.yaw && turned.pitch < initial.pitch, 'right and up swipe with damping')
  await click('#yaw')
  await click('#pitch')
  await page.locator('#gain').evaluate(input => {
    input.value = '150'
    input.dispatchEvent(new Event('input'))
  })
  await swipe(550, 185, 660, 135)
  const reversed = await sample(30)
  assert.ok(reversed.yaw < initial.yaw && reversed.pitch > initial.pitch, 'inverted axes and increased sensitivity')
  await click('#yaw')
  await click('#pitch')
  await page.locator('#gain').evaluate(input => {
    input.value = '100'
    input.dispatchEvent(new Event('input'))
  })
  await page.keyboard.press('r')
  await swipe(80, 282, 560, 165)
  await swipe(720, 344, 616, 187)
  const held = await sample(30)
  assert.equal(held.yaw, initial.yaw)
  assert.equal(held.pitch, initial.pitch)
  console.log('Touch camera, inversion, sensitivity and UI isolation passed')
  await page.setViewportSize({ width: 390, height: 844 })
  await capture('vertical')
  await client.send('Emulation.setTouchEmulationEnabled', { enabled: false })
  await page.setViewportSize({ width: 960, height: 540 })
  await page.evaluate(() => window.visit(0, 0, -8, Math.PI / 2, 0.1))
  await page.keyboard.down('w')
  const crossing = await sample(220)
  await page.keyboard.up('w')
  assert.ok(crossing.position[0] > 14, 'walk beyond the original street')
  await capture('boulevard', 30)
  await page.evaluate(() => window.visit(55, 74, 14, 0, 0))
  const rooftop = await sample(380)
  assert.ok(rooftop.position[1] >= 16 && rooftop.position[1] < 57, 'outer roof landing')
  await page.evaluate(() => window.visit(0, 0, -52, 0, 0))
  await page.keyboard.down('w')
  const waterfront = await sample(220)
  await page.keyboard.up('w')
  assert.ok(waterfront.position[2] < -66, 'walk to promenade')
  await page.evaluate(() => window.visit(1, 0, -65, 0.63, 0.05))
  await capture('quay', 30)
  await page.evaluate(() => window.visit(2, 12, -117, 1.57, 0.06))
  await capture('bridge', 110)
  const landing = await page.evaluate(() => window.sample().position[1])
  if (Math.abs(landing - 5.125) > 0.01) throw new Error('Bridge landing failed')
  await click('#toggle')
  await click('[data-time=sunset]')
  await click('[data-level=high]')
  await click('#toggle')
  await page.evaluate(() => window.visit(-8, 0, 30, 0.108, 0.075))
  await capture('evening', 20)
  await page.keyboard.down('e')
  await capture('aerial', 220)
  await page.keyboard.up('e')
  await page.setViewportSize({ width: 390, height: 844 })
  await click('#toggle')
  await click('[data-level=low]')
  await click('[data-time=day]')
  await page.evaluate(() => window.visit(-8, 0, 30, 0.108, 0.075))
  await capture('settings', 95)
  if (errors.length) throw new Error(errors.join('\n'))
  console.log('Console and page errors: 0')
} finally {
  await browser.close()
  server.httpServer.close()
}
