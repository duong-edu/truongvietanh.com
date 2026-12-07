#!/usr/bin/env node
/**
 * Máy chủ tĩnh nhẹ, không phụ thuộc gói ngoài (thay thế `npx serve -l 3000 dist`
 * vốn hỏi tương tác `Ok to proceed? (y)` làm treo Playwright trên máy mới/Windows).
 * Hành vi khớp Cloudflare Workers Static Assets:
 *   - `/hoc-phi` hoặc `/hoc-phi/` -> `dist/hoc-phi/index.html`
 *   - Trang không tồn tại -> trả HTTP 404 kèm nội dung `dist/404.html` (nếu có)
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const port = Number(process.argv[2] || process.env.PORT || 3000);
const root = path.resolve(process.cwd(), process.argv[3] || 'dist');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.mp3': 'audio/mpeg',
};

function resolveAsset(urlPath) {
  const safeRel = path.normalize(urlPath).replace(/^(\.\.(\/|\\|$))+/, '');
  const candidate = path.join(root, safeRel);
  if (!candidate.startsWith(root)) return null;

  if (fs.existsSync(candidate)) {
    const st = fs.statSync(candidate);
    if (st.isFile()) return candidate;
    if (st.isDirectory()) {
      const idx = path.join(candidate, 'index.html');
      if (fs.existsSync(idx)) return idx;
    }
  }
  if (!path.extname(candidate)) {
    const idx = path.join(candidate, 'index.html');
    if (fs.existsSync(idx)) return idx;
    if (fs.existsSync(candidate + '.html')) return candidate + '.html';
  }
  return null;
}

const server = http.createServer((req, res) => {
  const u = new URL(req.url || '/', `http://127.0.0.1:${port}`);
  let pathname = '/';
  try {
    pathname = decodeURIComponent(u.pathname);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }

  const filePath = resolveAsset(pathname);
  if (!filePath) {
    const notFoundHtml = path.join(root, '404.html');
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    if (fs.existsSync(notFoundHtml)) {
      fs.createReadStream(notFoundHtml).pipe(res);
    } else {
      res.end('404 Not Found');
    }
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': 'no-cache',
  });
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  fs.createReadStream(filePath).pipe(res);
});

server.listen(port, '127.0.0.1', () => {
  console.log(`✓ Static server listening on http://127.0.0.1:${port} -> ${root}`);
});
