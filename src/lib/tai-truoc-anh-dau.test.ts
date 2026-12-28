import { describe, expect, it } from 'vitest';
import { taiTruocAnhDau } from './tai-truoc-anh-dau.mjs';

const trang = (than: string, head = '') => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">${head}<style>a{}</style></head><body>${than}</body></html>`;
const anh = '<img src="/a-1280.webp" srcset="/a-800.webp 800w, /a-1280.webp 1280w" sizes="100vw" fetchpriority="high" loading="eager">';
const link = (out: string) => out.match(/<link rel="preload"[^>]*>/g) ?? [];

describe('taiTruocAnhDau', () => {
  it('ảnh thường: một thẻ tải trước đúng srcset, đứng trước CSS', () => {
    const out = taiTruocAnhDau(trang(anh));
    expect(link(out)).toEqual(['<link rel="preload" as="image" imagesrcset="/a-800.webp 800w, /a-1280.webp 1280w" imagesizes="100vw" fetchpriority="high">']);
    expect(out.indexOf('rel="preload"')).toBeLessThan(out.indexOf('<style>'));
  });
  it('đứng sau dòng khai khổ màn hình để điều kiện media tính đúng', () => {
    const out = taiTruocAnhDau(trang(anh));
    expect(out.indexOf('name="viewport"')).toBeLessThan(out.indexOf('rel="preload"'));
    const khong = trang(anh).replace(/<meta name="viewport"[^>]*>/, '');
    expect(taiTruocAnhDau(khong)).toBe(khong);
  });
  it('máy tính dùng <source> riêng: hai thẻ, hai điều kiện loại trừ nhau', () => {
    const out = taiTruocAnhDau(trang(`<picture><source type="image/avif" media="(min-width: 901px)" srcset="/a-2560.avif 2560w">${anh}</picture>`));
    const [may, dienThoai] = link(out);
    expect(may).toContain('media="(min-width: 901px)" type="image/avif" imagesrcset="/a-2560.avif 2560w" imagesizes="100vw"');
    expect(dienThoai).toContain('media="not all and (min-width: 901px)"');
    expect(dienThoai).toContain('imagesrcset="/a-800.webp 800w, /a-1280.webp 1280w"');
  });
  it('AVIF riêng cho điện thoại và máy tính: đúng hai thẻ tải trước AVIF, không tải trước WebP', () => {
    const coHien = 'sizes="(max-width: 900px) 100vw, 54vw"';
    const dienThoai = `<source type="image/avif" media="(max-width: 900px)" srcset="/a-800.avif 800w, /a-1280.avif 1280w" ${coHien}>`;
    const may = `<source type="image/avif" media="(min-width: 901px)" srcset="/a-2560.avif 2560w" ${coHien}>`;
    const out = taiTruocAnhDau(trang(`<picture>${dienThoai}${may}${anh}</picture>`));
    expect(link(out)).toEqual([
      '<link rel="preload" as="image" media="(max-width: 900px)" type="image/avif" imagesrcset="/a-800.avif 800w, /a-1280.avif 1280w" imagesizes="(max-width: 900px) 100vw, 54vw" fetchpriority="high">',
      '<link rel="preload" as="image" media="(min-width: 901px)" type="image/avif" imagesrcset="/a-2560.avif 2560w" imagesizes="(max-width: 900px) 100vw, 54vw" fetchpriority="high">',
    ]);
  });
  it('<source> chỉ đổi định dạng thì tải trước đúng bản đó', () => {
    const out = taiTruocAnhDau(trang(`<picture><source type="image/avif" srcset="/a.avif 800w">${anh}</picture>`));
    expect(link(out)).toHaveLength(1);
    expect(link(out)[0]).toContain('/a.avif 800w');
  });
  it('đã có thẻ tải trước ảnh, ảnh lười hoặc <picture> nhiều nguồn thì để nguyên', () => {
    for (const html of [
      trang(anh, '<link rel="preload" as="image" href="/x.webp">'),
      trang(anh.replace('loading="eager"', 'loading="lazy"')),
      trang(`<picture><source media="(max-width: 1px)" srcset="/1"><source srcset="/2">${anh}</picture>`),
      trang('<img src="/a.webp">'),
    ]) expect(taiTruocAnhDau(html)).toBe(html);
  });
});
