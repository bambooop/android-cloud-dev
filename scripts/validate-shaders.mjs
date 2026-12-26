#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, extname, join, resolve } from 'node:path';

const SHADERS_DIR = resolve('src/shaders');
const tmpDir = mkdtempSync(join(tmpdir(), 'glsl-validate-'));

try {
  const entries = readdirSync(SHADERS_DIR)
    .filter((f) => f.endsWith('.vert') || f.endsWith('.frag'))
    .sort();

  if (entries.length === 0) {
    console.error(`[validate-shaders] No .vert/.frag shaders found in ${SHADERS_DIR}`);
    process.exit(1);
  }

  const pairs = new Map();

  for (const file of entries) {
    const ext = extname(file);
    const stem = basename(file, ext);
    const stage = ext === '.vert' ? 'vert' : 'frag';
    const raw = readFileSync(join(SHADERS_DIR, file), 'utf8');

    if (/^\s*#version\b/m.test(raw)) {
      throw new Error(
        `${file}: do not embed #version in shader body (Three.js GLSL3 prepends #version 300 es automatically).`,
      );
    }

    const compiledPath = join(tmpDir, file);
    writeFileSync(compiledPath, `#version 300 es\n#line 1\n${raw}`, 'utf8');

    execFileSync('glslangValidator', ['-S', stage, compiledPath], {
      stdio: 'inherit',
    });
    console.log(`[validate-shaders] PASS stage ${file}`);

    const entry = pairs.get(stem) ?? {};
    entry[stage] = compiledPath;
    pairs.set(stem, entry);
  }

  for (const [stem, pair] of pairs.entries()) {
    if (pair.vert && pair.frag) {
      execFileSync('glslangValidator', ['-l', pair.vert, pair.frag], {
        stdio: 'inherit',
      });
      console.log(`[validate-shaders] PASS link  ${stem}.vert + ${stem}.frag`);
    }
  }

  console.log(`[validate-shaders] All ${entries.length} shader files validated cleanly.`);
} finally {
  rmSync(tmpDir, { recursive: true, force: true });
}
