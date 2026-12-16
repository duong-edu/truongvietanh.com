#!/usr/bin/env node
/**
 * Kiểm tra hợp đồng nguồn (CI Contracts) TRƯỚC khi build hoặc push.
 * Chạy cực nhanh (<200ms) ngay trong `npm run build` và `.githooks/pre-push`.
 *
 * Chặn triệt để lỗi kiểu tháng 07/2026 (xoá `src/pages/v2/demo.astro` nhưng quên cập nhật
 * `.github/workflows/ci.yml`, `tests/e2e/*.spec.ts`, `scripts/smoke-test.mjs` làm CI đỏ 5 tháng):
 *  1. Mọi đường dẫn trang/tài nguyên cứng trong `tests/e2e/`, `scripts/smoke-test.*`, `ci.yml`
 *     phải khớp với file thật trong `src/pages/`, `public/`, hoặc redirect/API hợp lệ.
 *  2. `wrangler.jsonc` không được gắn lại route `hoc.truongvietanh.com` (đã tách app riêng 04/12/2026).
 *  (Chưa kiểm ảnh nặng — dùng `npm run optimize:mockups` thủ công.)
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const errors = [];
const warnings = [];

function routeExistsInSource(routePath) {
  const clean = routePath.split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
  if (clean === '/') {
    return fs.existsSync(path.join(ROOT, 'src/pages/index.astro')) ||
           fs.existsSync(path.join(ROOT, 'src/pages/index.html'));
  }
  // Bỏ qua API động của Worker, route test 404 cố ý, và sitemap sinh lúc build
  if (
    clean.startsWith('/api/') ||
    clean.includes('does-not-exist') ||
    clean === '/404' ||
    clean.startsWith('/sitemap') ||
    clean === '/robots.txt' ||
    clean === '/rss.xml'
  ) {
    return true;
  }

  const rel = clean.replace(/^\/+/, '');
  // 1. File tĩnh trong public/
  if (fs.existsSync(path.join(ROOT, 'public', rel))) return true;
  if (fs.existsSync(path.join(ROOT, 'public', rel, 'index.html'))) return true;

  // 2. Trang tĩnh trong src/pages/
  const exts = ['.astro', '.html', '.md', '.mdx', '.ts', '.js'];
  for (const ext of exts) {
    if (fs.existsSync(path.join(ROOT, 'src/pages', rel + ext))) return true;
    if (fs.existsSync(path.join(ROOT, 'src/pages', rel, 'index' + ext))) return true;
  }

  // 3. Route động cấp 1 phổ biến (vd /blog/[slug].astro)
  const parts = rel.split('/');
  if (parts.length === 2 && parts[0] === 'blog' && fs.existsSync(path.join(ROOT, 'src/pages/blog/[slug].astro'))) {
    return true;
  }

  // 4. Redirect có chủ đích trong astro.config.mjs hoặc src/staging-worker.js
  const astroCfg = fs.readFileSync(path.join(ROOT, 'astro.config.mjs'), 'utf8');
  const workerSrc = fs.readFileSync(path.join(ROOT, 'src/staging-worker.js'), 'utf8');
  if (astroCfg.includes(`'/${rel}'`) || workerSrc.includes(`'/${rel}'`)) {
    return true;
  }

  return false;
}

// 1. Kiểm tra wrangler.jsonc không chiếm lại route hoc.truongvietanh.com
const wranglerPath = path.join(ROOT, 'wrangler.jsonc');
if (fs.existsSync(wranglerPath)) {
  const wranglerRaw = fs.readFileSync(wranglerPath, 'utf8');
  if (/hoc\.truongvietanh\.com/.test(wranglerRaw)) {
    errors.push(
      '[wrangler.jsonc] Phát hiện route hoc.truongvietanh.com — app này đã tách riêng (04/12/2026), KHÔNG thêm lại vào routes.'
    );
  }
}

// 2. Quét các đường dẫn được kiểm thử trong tests/e2e/*.spec.ts
const e2eDir = path.join(ROOT, 'tests/e2e');
if (fs.existsSync(e2eDir)) {
  for (const file of fs.readdirSync(e2eDir).filter((f) => f.endsWith('.spec.ts') || f.endsWith('.spec.js'))) {
    const full = path.join(e2eDir, file);
    const content = fs.readFileSync(full, 'utf8');
    const lines = content.split(/\r?\n/);
    lines.forEach((line, idx) => {
      // Bắt page.goto('/xxx') hoặc page.goto(`${BASE}/xxx`)
      const m = line.match(/page\.goto\(\s*(?:`(?:\$\{BASE\})?|['"])(\/[^'"`$?\s]*)/);
      if (m && !routeExistsInSource(m[1])) {
        errors.push(`[tests/e2e/${file}:${idx + 1}] Trang "${m[1]}" không còn tồn tại trong src/pages/ hoặc public/. Hãy cập nhật bài test E2E!`);
      }
    });
  }
}

// 3. Quét scripts/smoke-test.mjs & scripts/smoke-test.sh
for (const relScript of ['scripts/smoke-test.mjs', 'scripts/smoke-test.sh']) {
  const full = path.join(ROOT, relScript);
  if (!fs.existsSync(full)) continue;
  const lines = fs.readFileSync(full, 'utf8').split(/\r?\n/);
  lines.forEach((line, idx) => {
    if (line.trim().startsWith('#') || line.trim().startsWith('//')) return;
    // Bắt `${BASE}/xxx` trong smoke-test.mjs
    const mJs = line.match(/\$\{BASE\}(\/[^'"`$?\s)]*)/);
    if (mJs && mJs[1] !== '/smoketest' && !routeExistsInSource(mJs[1])) {
      errors.push(`[${relScript}:${idx + 1}] Đường dẫn smoke test "${mJs[1]}" không tồn tại trong src/pages/ hoặc public/.`);
    }
    // Bắt "/xxx" nằm trong mảng CRITICAL_PATHS của smoke-test.sh
    const mSh = line.match(/^\s*"(\/[^"$*]+)"\s*$/);
    if (mSh && !routeExistsInSource(mSh[1])) {
      errors.push(`[${relScript}:${idx + 1}] CRITICAL_PATHS "${mSh[1]}" không tồn tại trong src/pages/ hoặc public/.`);
    }
  });
}

// 4. Quét .github/workflows/ci.yml tìm lệnh kiểm tra dist/.../index.html cứng
const ciPath = path.join(ROOT, '.github/workflows/ci.yml');
if (fs.existsSync(ciPath)) {
  const lines = fs.readFileSync(ciPath, 'utf8').split(/\r?\n/);
  lines.forEach((line, idx) => {
    const m = line.match(/dist\/([a-zA-Z0-9_/-]+)\/index\.html/);
    if (m) {
      const route = '/' + m[1];
      if (!routeExistsInSource(route)) {
        errors.push(`[.github/workflows/ci.yml:${idx + 1}] Bước CI kiểm tra "dist/${m[1]}/index.html" nhưng trang "${route}" đã bị xoá khỏi src/pages/.`);
      }
    }
  });
}

// File CSS nén phải còn đủ khối { } như bản nguồn (15/12/2026: bản nén mất hết ngoặc, vỡ giao diện toàn site).
{
  const strip = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const count = (t, c) => t.split(c).length - 1;
  const src = strip("src/styles/site-shared.css");
  const min = strip("public/styles/site-shared.min.css");
  const names = (t) => new Set(t.match(/\.[a-zA-Z_][\w-]*/g));
  const kept = names(min);
  const lost = [...names(src)].filter((n) => !kept.has(n));
  if (count(min, "{") !== count(min, "}") || count(min, "{") < count(src, "{") * 0.95 || lost.length) errors.push("[public/styles/site-shared.min.css] Bản nén hỏng hoặc thiếu luật so với src/styles/site-shared.css. Nén lại bằng esbuild rồi đổi ?v= trong BaseLayout.astro.");
}

if (warnings.length > 0) {
  for (const w of warnings) console.warn(`⚠️  ${w}`);
}

if (errors.length > 0) {
  console.error('\n❌ PHÁT HIỆN LỆCH HỢP ĐỒNG CI / TEST (chặn sớm để không làm đỏ CI trên GitHub):');
  for (const e of errors) console.error(`  • ${e}`);
  console.error('\n👉 Hướng xử lý: cập nhật lại file test/workflow ở trên cho khớp với trang hiện có rồi chạy lại.\n');
  process.exit(1);
}

console.log('✓ CI contracts OK (tests/e2e, smoke-test, ci.yml, wrangler.jsonc đồng bộ với src/pages)');
