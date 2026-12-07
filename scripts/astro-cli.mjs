#!/usr/bin/env node
/**
 * Trình bọc chạy Astro CLI tương thích cả macOS, Linux lẫn Windows PowerShell/CMD
 * (tránh cú pháp `ASTRO_TELEMETRY_DISABLED=1 astro ...` bị lỗi trên Windows).
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

process.env.ASTRO_TELEMETRY_DISABLED = '1';

const pkgDir = path.resolve(process.cwd(), 'node_modules/astro');
const pkg = JSON.parse(fs.readFileSync(path.join(pkgDir, 'package.json'), 'utf8'));
const relBin = typeof pkg.bin === 'string' ? pkg.bin : pkg.bin.astro;
const astroBin = path.resolve(pkgDir, relBin);
const args = process.argv.slice(2);

const child = spawn(process.execPath, [astroBin, ...args], {
  stdio: 'inherit',
  env: process.env,
});

child.on('exit', (code) => {
  process.exit(code ?? 0);
});
