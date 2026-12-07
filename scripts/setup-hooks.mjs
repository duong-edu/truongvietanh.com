#!/usr/bin/env node
/**
 * Tự động kích hoạt `.githooks` trên máy mọi dev ngay khi chạy `npm install` / `npm ci`.
 * An toàn trong môi trường CI hoặc khi thư mục không có `.git`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

if (process.env.CI) process.exit(0);

const gitDir = path.resolve(process.cwd(), '.git');
const hooksDir = path.resolve(process.cwd(), '.githooks');
if (!fs.existsSync(gitDir) || !fs.existsSync(hooksDir)) process.exit(0);

try {
  execSync('git config core.hooksPath .githooks', { stdio: 'ignore' });
  try {
    fs.chmodSync(path.join(hooksDir, 'pre-push'), 0o755);
  } catch {}
  console.log(
    '\n🛡️  [truongvietanh.com] Đã kích hoạt lưới an toàn .githooks/pre-push!\n' +
    '   • Tự kiểm trước khi push: `npm run verify:fast` (<1s)\n' +
    '   • Chạy trọn bộ như GitHub CI (Unit + Build + E2E): `npm run verify`\n' +
    '   • Quy tắc mới cho Dev & AI Agent: xem `CLAUDE.md`, `AGENTS.md` và `docs/BAN-GIAO-DEV-VA-AGENT-2026-12.md`\n'
  );
} catch {
  // Bỏ qua nếu git không sẵn sàng
}
