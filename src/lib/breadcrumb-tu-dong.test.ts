import { describe, expect, it } from 'vitest';
import { chenBreadcrumb, coBreadcrumb, dungDuong, layBreadcrumbCu, tenNgan } from './breadcrumb-tu-dong.mjs';

const trang = (h1: string, title = 'X') => `<html><head><title>${title}</title></head><body><header class="main-header">m</header><main><h1>${h1}</h1></main></body></html>`;

describe('breadcrumb tự động', () => {
  it('dựng đường theo trang thật, đoạn không có trang thì bỏ', () => {
    const pages: Record<string, string> = { '/tuyen-sinh/': trang('Tuyển sinh 2026–2027 tại Việt Anh, đủ 4 cấp học từ mầm non'), '/tuyen-sinh/thcs/': trang('THCS') };
    const d = dungDuong('/tuyen-sinh/thcs/dang-ky-som/', trang('Đăng ký sớm lớp 6'), (h) => pages[h] ?? null);
    expect(d.map((x) => x.name)).toEqual(['Trang chủ', 'Tuyển sinh', 'THCS', 'Đăng ký sớm']);
    expect(dungDuong('/squeeze/test-nang-luc/', trang('Test năng lực'), () => null).map((x) => x.href)).toEqual(['/', '/squeeze/test-nang-luc/']);
  });
  it('tên dài lấy phần đầu thẻ title', () => {
    expect(tenNgan(trang('Một tiêu đề H1 rất dài vượt quá bốn mươi hai ký tự cho phép ở đây', 'Mầm non Gò Vấp | Trường Việt Anh'), null)).toBe('Mầm non Gò Vấp');
  });
  it('chèn vào đầu main kèm schema, trang đã có breadcrumb thì nhận ra', () => {
    const out = chenBreadcrumb(trang('A'), [{ name: 'Trang chủ', href: '/' }, { name: 'A', href: '/a/' }])!;
    expect(out).toMatch(/<\/header><style>[^]*<nav class="va-bc" aria-label="Breadcrumb">/);
    expect(out).toContain('"BreadcrumbList"');
    expect(coBreadcrumb(out)).toBe(true);
    expect(coBreadcrumb(trang('A'))).toBe(false);
  });
});

describe('trang có dữ liệu ẩn nhưng chưa có thanh hiện', () => {
  it('vẫn thêm thanh, không thêm dữ liệu trùng', () => {
    const h = trang('A').replace('</head>', '<script type="application/ld+json">{"@type":"BreadcrumbList"}</script></head>');
    expect(coBreadcrumb(h)).toBe(false);
    const out = chenBreadcrumb(h, [{ name: 'Trang chủ', href: '/' }, { name: 'A', href: '/a/' }])!;
    expect(out.match(/BreadcrumbList/g)!.length).toBe(1);
    expect(coBreadcrumb(out)).toBe(true);
  });
});

describe('đổi breadcrumb cũ sang kiểu chung', () => {
  it('lấy đủ mục, kể cả mục cuối không có link', () => {
    const h = '<section class="hero"><nav class="tt-breadcrumb" aria-label="Breadcrumb"><a href="/">Trang chủ</a> <span>/</span> <a href="/am-nhac/">Âm Nhạc</a> <span>/</span> <span>Bài 1</span></nav><h1>X</h1></section>';
    const cu = layBreadcrumbCu(h)!;
    expect(cu.items).toEqual([{ name: 'Trang chủ', href: '/' }, { name: 'Âm Nhạc', href: '/am-nhac/' }, { name: 'Bài 1', href: null }]);
    expect(h.slice(0, cu.start) + h.slice(cu.end)).toBe('<section class="hero"><h1>X</h1></section>');
  });
  it('ol lồng trong nav vẫn gỡ trọn nav', () => {
    const h = '<div>a</div><nav class="blog-breadcrumb"><div><ol class="blog-breadcrumb__list"><li><a href="/">Trang chủ</a></li><li><a href="/blog">Blog</a></li><li aria-current="page">Bài</li></ol></div></nav><p>b</p>';
    const cu = layBreadcrumbCu(h)!;
    expect(h.slice(0, cu.start) + h.slice(cu.end)).toBe('<div>a</div><p>b</p>');
    expect(cu.items.map((x) => x.name)).toEqual(['Trang chủ', 'Blog', 'Bài']);
  });
});
