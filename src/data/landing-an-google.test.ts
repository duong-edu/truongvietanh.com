import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { LANDING_AN_GOOGLE, LANDING_TU_KHAI_NOINDEX, anKhoiGoogle } from './landing-an-google';
import { hasNoindexMeta } from '../lib/sitemap-prune.mjs';

const PAGES = path.resolve(process.cwd(), 'src/pages');
const docTrang = (route: string) => {
  const f = [`${route}.astro`, `${route}/index.astro`].map((x) => path.join(PAGES, x)).find((x) => fs.existsSync(x));
  return f ? fs.readFileSync(f, 'utf8') : '';
};

describe('trang đích quảng cáo ẩn khỏi Google (#11)', () => {
  it('trang dùng layout chung: layout có đọc danh sách và canonical khớp địa chỉ trang', () => {
    for (const route of LANDING_AN_GOOGLE) {
      const src = docTrang(route);
      expect(src, `${route} không còn tệp trang`).not.toBe('');
      const layout = src.match(/layouts\/(\w+)\.astro/)?.[1];
      const layoutSrc = fs.readFileSync(path.resolve(process.cwd(), `src/layouts/${layout}.astro`), 'utf8');
      expect(layoutSrc, `${route} dùng ${layout}, layout này chưa gọi anKhoiGoogle`).toContain('anKhoiGoogle(canonicalUrl)');
      expect(src, `${route} khai canonical khác địa chỉ của nó`).toMatch(
        new RegExp(`["']https://truongvietanh\\.com${route}/?["']`),
      );
      expect(anKhoiGoogle(`https://truongvietanh.com${route}/`)).toBe(true);
    }
  });

  it('trang tự dựng <html>: thẻ noindex nằm trong tệp trang', () => {
    for (const route of LANDING_TU_KHAI_NOINDEX) {
      const src = docTrang(route);
      const head = src.slice(src.indexOf('<head>'));
      expect(hasNoindexMeta(head), `${route} thiếu thẻ noindex`).toBe(true);
    }
  });

  it('trang phục vụ người tìm trên Google không bị ẩn nhầm', () => {
    for (const route of ['/so-sanh', '/dat-lich-tham-quan', '/su-kien', '/mam-non-go-vap', '/qua-tang', '/trai-he', '/tuyen-sinh/tham-quan-truong'])
      expect(anKhoiGoogle(`https://truongvietanh.com${route}`), route).toBe(false);
  });
});
