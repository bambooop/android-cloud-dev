import { mkdir } from 'node:fs/promises'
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
  }
  const click = selector => page.locator(selector).evaluate(button => button.click())
  await click('[data-level=medium]')
  await capture('follow')
  await page.mouse.move(860, 300)
  await page.mouse.down()
  await page.mouse.move(261, 289)
  await page.mouse.up()
  await page.mouse.wheel(0, -900)
  await capture('portrait')
  await page.keyboard.press('r')
  await page.setViewportSize({ width: 844, height: 390 })
  const client = await page.context().newCDPSession(page)
  await client.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })
  await capture('mobile')
  await page.setViewportSize({ width: 390, height: 844 })
  await capture('vertical')
  await click('#toggle')
  await click('[data-level=low]')
  await capture('settings')
  await click('[data-time=sunset]')
  await click('#toggle')
  await client.send('Emulation.setTouchEmulationEnabled', { enabled: false })
  await page.setViewportSize({ width: 960, height: 540 })
  await page.keyboard.down('e')
  await click('#toggle')
  await click('[data-level=high]')
  await click('#toggle')
  await capture('aerial', 220)
  await page.keyboard.up('e')
  if (errors.length) throw new Error(errors.join('\n'))
  console.log('Console and page errors: 0')
} finally {
  await browser.close()
  server.httpServer.close()
}
