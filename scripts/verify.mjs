#!/usr/bin/env node
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const PORT = 4173;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const OUT_DIR = resolve('verify-output');
mkdirSync(OUT_DIR, { recursive: true });

function startPreviewServer() {
  const proc = spawn(
    'npx',
    ['vite', 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'],
    {
      stdio: ['ignore', 'pipe', 'pipe'],
      env: process.env,
    },
  );

  let stderr = '';
  proc.stderr.on('data', (chunk) => {
    stderr += chunk.toString();
  });

  return { proc, getStderr: () => stderr };
}

async function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for preview server at ${url}`);
}

async function analyzePngBuffer(page, pngBuffer) {
  const dataUrl = `data:image/png;base64,${pngBuffer.toString('base64')}`;
  return page.evaluate(async (src) => {
    const img = new Image();
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = src;
    });
    const probe = document.createElement('canvas');
    const w = 160;
    const h = 90;
    probe.width = w;
    probe.height = h;
    const ctx = probe.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable');
    ctx.drawImage(img, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;
    const total = w * h;
    let nonBlack = 0;
    let nonWhite = 0;
    let sumLum = 0;
    let sumLumSq = 0;
    const buckets = new Set();

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      if (r > 12 || g > 12 || b > 12) nonBlack++;
      if (r < 245 || g < 245 || b < 245) nonWhite++;
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      sumLum += lum;
      sumLumSq += lum * lum;
      buckets.add(((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4));
    }
    const mean = sumLum / total;
    const variance = Math.max(0, sumLumSq / total - mean * mean);
    return {
      nonBlackRatio: nonBlack / total,
      nonWhiteRatio: nonWhite / total,
      meanLum: Number(mean.toFixed(1)),
      stdLum: Number(Math.sqrt(variance).toFixed(1)),
      distinctColors: buckets.size,
    };
  }, dataUrl);
}

async function run() {
  const { proc, getStderr } = startPreviewServer();
  let browser;

  try {
    await waitForServer(BASE_URL);
    console.log(`[verify] Preview server ready at ${BASE_URL}`);

    browser = await chromium.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-webgl',
        '--enable-unsafe-swiftshader',
        '--ignore-gpu-blocklist',
      ],
    });

    const errors = [];
    const attachErrorListeners = (page, label) => {
      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          errors.push(`[${label} console.error] ${msg.text()}`);
        }
      });
      page.on('pageerror', (err) => {
        errors.push(`[${label} pageerror] ${err.message}`);
      });
      page.on('response', (res) => {
        if (res.status() >= 400) {
          errors.push(`[${label} HTTP ${res.status()}] ${res.url()}`);
        }
      });
    };

    // 1) Desktop 1440x900 4-camera verification (High quality)
    const desktopContext = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
    });
    const page = await desktopContext.newPage();
    attachErrorListeners(page, 'desktop');

    await page.goto(`${BASE_URL}/?verify=1`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => Boolean(window.__VERIFY__), { timeout: 25000 });
    await page.evaluate(() => window.__VERIFY__.ready);

    const desktopShots = [
      { shot: 'front', file: '01-hero-front.png', hud: false },
      { shot: 'follow', file: '02-hero-follow.png', hud: true },
      { shot: 'street', file: '03-street-panorama.png', hud: false },
      { shot: 'aerial', file: '04-jetpack-aerial.png', hud: false },
    ];

    const summary = [];

    for (const item of desktopShots) {
      const stats = await page.evaluate(
        ({ shot, hud }) =>
          window.__VERIFY__.capture(shot, {
            quality: 'high',
            hud,
            mobileControls: false,
          }),
        item,
      );

      const outPath = resolve(OUT_DIR, item.file);
      const pngBuf = await page.screenshot({ path: outPath, animations: 'disabled' });
      const fileSize = statSync(outPath).size;
      const px = await analyzePngBuffer(page, pngBuf);

      assert.ok(fileSize > 10000, `${item.file} too small (${fileSize} bytes)`);
      assert.ok(px.nonBlackRatio > 0.7, `${item.file} looks black (${px.nonBlackRatio})`);
      assert.ok(px.nonWhiteRatio > 0.5, `${item.file} looks blown out white (${px.nonWhiteRatio})`);
      assert.ok(px.distinctColors >= 40, `${item.file} color diversity too low (${px.distinctColors})`);
      assert.ok(stats.calls <= 150, `${item.file} High draw calls ${stats.calls} exceeded 150`);

      if (item.shot === 'aerial') {
        assert.equal(stats.state, 'fly', 'Aerial shot must be in fly state');
        assert.ok(stats.thrust >= 0.9, `Aerial thrust ${stats.thrust} must be >= 0.9`);
      }

      summary.push({
        file: item.file,
        quality: stats.quality,
        calls: stats.calls,
        triangles: stats.triangles,
        meanLum: px.meanLum,
        colors: px.distinctColors,
        bytes: fileSize,
      });
      console.log(
        `[verify] ${item.file} OK | calls=${stats.calls} tris=${stats.triangles} lum=${px.meanLum} colors=${px.distinctColors} (${fileSize}B)`,
      );
    }

    // Verify draw-call budgets for Medium and Low on street panorama
    for (const [tier, budget] of [
      ['medium', 100],
      ['low', 60],
    ]) {
      const stats = await page.evaluate(
        (q) =>
          window.__VERIFY__.capture('street', {
            quality: q,
            hud: false,
            mobileControls: false,
          }),
        tier,
      );
      assert.ok(
        stats.calls <= budget,
        `${tier} draw calls ${stats.calls} exceeded budget ${budget}`,
      );
      console.log(
        `[verify] Quality budget ${tier.toUpperCase()} OK | calls=${stats.calls}/${budget} tris=${stats.triangles}`,
      );
    }

    await desktopContext.close();

    // 2) Mobile 390x844 touch viewport with HUD + virtual joystick visible
    const mobileContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
      hasTouch: true,
      isMobile: true,
    });
    const mPage = await mobileContext.newPage();
    attachErrorListeners(mPage, 'mobile');

    await mPage.goto(`${BASE_URL}/?verify=1`, { waitUntil: 'networkidle' });
    await mPage.waitForFunction(() => Boolean(window.__VERIFY__), { timeout: 25000 });
    await mPage.evaluate(() => window.__VERIFY__.ready);

    const mStats = await mPage.evaluate(() =>
      window.__VERIFY__.capture('follow', {
        quality: 'medium',
        hud: true,
        mobileControls: true,
      }),
    );

    const mobileFile = resolve(OUT_DIR, '05-mobile-hud.png');
    const mobileBuf = await mPage.screenshot({ path: mobileFile, animations: 'disabled' });
    const mPx = await analyzePngBuffer(mPage, mobileBuf);
    assert.ok(mStats.calls <= 100, `Mobile Medium draw calls ${mStats.calls} exceeded 100`);
    assert.ok(mPx.nonBlackRatio > 0.7, `Mobile screenshot looks black`);
    console.log(
      `[verify] 05-mobile-hud.png OK | calls=${mStats.calls} tris=${mStats.triangles} lum=${mPx.meanLum} colors=${mPx.distinctColors}`,
    );

    await mobileContext.close();

    assert.deepEqual(errors, [], `Browser errors detected:\n${errors.join('\n')}`);
    console.log('[verify] ALL CHECKS PASSED WITH ZERO BROWSER ERRORS.');
    console.table(summary);
  } catch (err) {
    const serverErr = getStderr();
    if (serverErr) {
      console.error('[verify] Preview server stderr:\n', serverErr);
    }
    throw err;
  } finally {
    if (browser) {
      await browser.close();
    }
    proc.kill('SIGTERM');
  }
}

run().catch((err) => {
  console.error('[verify] FAILED:', err);
  process.exit(1);
});
