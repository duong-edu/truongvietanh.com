import fs from 'node:fs';
import path from 'node:path';

const ORIGIN = 'https://truongvietanh.com';

/**
 * Trang build ra thư mục (dist/hoc-phi/index.html) nên địa chỉ thật có "/" cuối; bản không có "/" bị
 * Cloudflare chuyển hướng 307. Nếu canonical trỏ bản không "/", Google thấy địa chỉ chính thức là một
 * địa chỉ chuyển hướng và có thể tách số liệu một trang làm hai. Sửa tập trung ở đây vì hơn 130 trang
 * tự dựng <html> riêng, không qua layout chung.
 */
export function withTrailingSlash(href, isPage) {
  const m = String(href).match(/^(https:\/\/truongvietanh\.com)(\/[^?#]*)?([?#].*)?$/i);
  if (!m) return href;
  const pathname = m[2] || '/';
  if (pathname.endsWith('/')) return `${ORIGIN}${pathname}${m[3] || ''}`;
  return isPage(pathname) ? `${ORIGIN}${pathname}/${m[3] || ''}` : href;
}

/** Sửa canonical, hreflang và og:url trong <head>. Phần còn lại của trang giữ nguyên từng ký tự. */
export function fixHeadUrls(html, isPage) {
  const end = html.indexOf('</head>');
  if (end === -1) return html;
  const head = html
    .slice(0, end)
    .replace(/<link\b[^>]*\brel\s*=\s*["']?(?:canonical|alternate)\b[^>]*>/gi, (tag) =>
      /\brel\s*=\s*["']?alternate/i.test(tag) && !/\bhreflang\s*=/i.test(tag)
        ? tag
        : tag.replace(/(\bhref\s*=\s*["'])([^"']+)/i, (_, a, href) => a + withTrailingSlash(href, isPage)))
    .replace(/<meta\b[^>]*\bproperty\s*=\s*["']og:url["'][^>]*>/gi, (tag) =>
      tag.replace(/(\bcontent\s*=\s*["'])([^"']+)/i, (_, a, href) => a + withTrailingSlash(href, isPage)));
  return head + html.slice(end);
}

/** Chạy trên toàn bộ dist/ sau khi build. Trả về số trang đã sửa. */
export function fixCanonicalInDir(distDir) {
  const isPage = (pathname) => fs.existsSync(path.join(distDir, decodeURIComponent(pathname), 'index.html'));
  let changed = 0;
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name === 'index.html') {
        const html = fs.readFileSync(full, 'utf8');
        const next = fixHeadUrls(html, isPage);
        if (next !== html) {
          fs.writeFileSync(full, next, 'utf8');
          changed++;
        }
      }
    }
  };
  walk(distDir);
  return changed;
}
