import { describe, expect, it } from 'vitest';
import { fixHeadUrls, withTrailingSlash } from './canonical-slash.mjs';

const pages = new Set(['/hoc-phi', '/blog/a']);
const isPage = (p: string) => pages.has(p);

describe('canonical trùng địa chỉ thật của trang (có "/" cuối)', () => {
  it('thêm "/" cho trang có thật, giữ tham số', () => {
    expect(withTrailingSlash('https://truongvietanh.com/hoc-phi', isPage)).toBe('https://truongvietanh.com/hoc-phi/');
    expect(withTrailingSlash('https://truongvietanh.com/hoc-phi?lang=en', isPage)).toBe('https://truongvietanh.com/hoc-phi/?lang=en');
    expect(withTrailingSlash('https://truongvietanh.com', isPage)).toBe('https://truongvietanh.com/');
  });

  it('không đụng tên miền khác, tệp, hay địa chỉ không phải trang', () => {
    for (const u of ['https://hoc.truongvietanh.com/hoc-phi', 'https://truongvietanh.com/a.pdf', '/hoc-phi', 'https://truongvietanh.com/hoc-phi/'])
      expect(withTrailingSlash(u, isPage)).toBe(u);
  });

  it('sửa canonical, hreflang, og:url trong head, không đụng thân trang', () => {
    const html = `<head><link rel="canonical" href="https://truongvietanh.com/hoc-phi"><link rel="alternate" hreflang="vi" href="https://truongvietanh.com/hoc-phi"><link rel="alternate" type="application/rss+xml" href="https://truongvietanh.com/blog/a"><meta property="og:url" content="https://truongvietanh.com/hoc-phi"></head><body><a href="https://truongvietanh.com/hoc-phi">x</a></body>`;
    const out = fixHeadUrls(html, isPage);
    expect(out.match(/hoc-phi\/"/g)).toHaveLength(3);
    expect(out).toContain('href="https://truongvietanh.com/blog/a"');
    expect(out).toContain('<a href="https://truongvietanh.com/hoc-phi">');
  });
});
