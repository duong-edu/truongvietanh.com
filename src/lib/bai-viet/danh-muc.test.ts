import { describe, expect, it } from 'vitest';
import {
  DANH_MUC,
  DANH_MUC_CU,
  danhMucBai,
  danhSachChoAeo,
  goiYThe,
  lamSachThe,
  maThe,
  thongTinDanhMuc,
} from './danh-muc.mjs';
import { dungTrangThe, dienKhuonThe, gomTheoThe, robotsTrangThe, theDuIndex, CHO_THE } from './trang-the.mjs';
import { chonBaiLienQuan, dungBaiViet, ROBOTS_BAI } from './khuon-bai.mjs';
import { chuyenHuongDanhMucCu } from '../aeo-webhook.js';

describe('chuyên mục blog', () => {
  it('11 chuyên mục, mã không trùng', () => {
    expect(DANH_MUC).toHaveLength(11);
    expect(new Set(DANH_MUC.map((c) => c.slug)).size).toBe(11);
  });

  it('mọi mã cũ đều đổi sang một mã mới có thật', () => {
    const moi = new Set(DANH_MUC.map((c) => c.slug));
    expect(Object.keys(DANH_MUC_CU)).toHaveLength(17);
    for (const [cu, m] of Object.entries(DANH_MUC_CU)) expect(moi.has(m), `${cu} → ${m}`).toBe(true);
    expect(thongTinDanhMuc('hoc-thuat').slug).toBe('giao-duc');
    expect(thongTinDanhMuc('ma-la').slug).toBe('tin-tuc');
  });

  it('URL chuyên mục cũ 301 sang mới, mã còn dùng thì không chuyển', () => {
    expect(chuyenHuongDanhMucCu('/blog/danh-muc/hoc-thuat')).toBe('https://truongvietanh.com/blog/danh-muc/giao-duc/');
    expect(chuyenHuongDanhMucCu('/blog/danh-muc/chuyen-cap/')).toBe('https://truongvietanh.com/blog/danh-muc/thpt/');
    expect(chuyenHuongDanhMucCu('/blog/danh-muc/kinh-nghiem/')).toBe('https://truongvietanh.com/blog/danh-muc/tuyen-sinh/');
    expect(chuyenHuongDanhMucCu('/blog/danh-muc/giao-duc/')).toBeNull();
    expect(chuyenHuongDanhMucCu('/blog/danh-muc/noi-tru/')).toBeNull();
    expect(chuyenHuongDanhMucCu('/blog/hoc-thuat/')).toBeNull();
  });

  it('mã AEO hợp lệ được giữ; mã cũ trong CMS được đoán lại theo tên bài', () => {
    expect(danhMucBai({ category: 'noi-tru', title: 'Học phí lớp 1', tuAeo: true })).toBe('noi-tru');
    // mã "tieng-anh" cũ của CMS nhưng bài là so sánh trường → chuyển sang Tuyển sinh & chọn trường
    expect(danhMucBai({ category: 'tieng-anh', title: 'So sánh Trường Việt Anh và Khai Nguyên: học phí 2026' })).toBe('tuyen-sinh');
    // mã chỉ có ở bộ mới → người biên tập đã chọn, giữ
    expect(danhMucBai({ category: 'ai-cong-nghe', title: 'Học phí trường tư' })).toBe('ai-cong-nghe');
    // không đoán được → đổi mã cũ sang mã mới
    expect(danhMucBai({ category: 'ky-nang-song', title: 'Một tiêu đề trống' })).toBe('phu-huynh');
    expect(danhMucBai({ title: 'Một tiêu đề trống' })).toBe('tin-tuc');
  });

  it('đoán theo cấp học trước chủ đề rộng; "AI" chỉ tính khi viết hoa', () => {
    expect(danhMucBai({ title: 'Học Phí Trường Tiểu Học Tư Thục TPHCM 2026' })).toBe('tieu-hoc');
    expect(danhMucBai({ title: 'Tuyển Sinh Lớp 10 Trường Tư Thục TPHCM 2026' })).toBe('thpt');
    expect(danhMucBai({ title: 'AI làm hộ bài: 7 dấu hiệu' })).toBe('ai-cong-nghe');
    expect(danhMucBai({ title: 'Học Phí Trường Quốc Tế TPHCM: Ai Quản Lý Mức Giá?' })).toBe('tuyen-sinh');
  });

  it('API cho AEO có đủ mã, luật thẻ', () => {
    const d = danhSachChoAeo();
    expect(d.categories.map((c) => c.slug)).toEqual(DANH_MUC.map((c) => c.slug));
    expect(d.tags).toMatchObject({ max_items: 6, max_length: 40, index_threshold: 3 });
  });
});

describe('thẻ (tags)', () => {
  it('mã thẻ bỏ dấu tiếng Việt', () => {
    expect(maThe('Thi vào lớp 10')).toBe('thi-vao-lop-10');
    expect(maThe('Đồng hành cùng con')).toBe('dong-hanh-cung-con');
    expect(maThe('IELTS 6.0+')).toBe('ielts-6-0');
    expect(maThe('!!!')).toBe('');
  });

  it('làm sạch: chỉ mảng chuỗi, gỡ HTML, bỏ thẻ > 40 ký tự, gộp trùng, tối đa 6', () => {
    expect(lamSachThe('IELTS, Học phí')).toEqual([]);
    expect(lamSachThe(null)).toEqual([]);
    const out = lamSachThe([
      '  #IELTS ',
      'ielts',
      '<b>Học phí</b>',
      42,
      '',
      'x'.repeat(41),
      'Nội   trú',
      'Song ngữ',
      'Du học',
      'Vào lớp 1',
      'Thẻ thứ bảy',
    ]);
    expect(out).toEqual(['IELTS', 'Học phí', 'Nội trú', 'Song ngữ', 'Du học', 'Vào lớp 1']);
    expect(lamSachThe(['x'.repeat(40)])).toHaveLength(1);
    expect(lamSachThe(['<script>"a"</script>'])).toEqual(['a']);
  });

  it('gợi ý thẻ cho bài tĩnh theo bộ từ khoá cố định, tối đa 4', () => {
    expect(goiYThe('Học Phí Trường Nội Trú TPHCM 2026')).toEqual(['Học phí', 'Nội trú']);
    expect(goiYThe('Dạy con dùng AI đúng cách')).toEqual(['AI']);
    expect(goiYThe('Một tiêu đề không có gì')).toEqual([]);
  });
});

const bai = (slug, tags, extra = {}) => ({ slug, title: `Bài ${slug}`, category: 'thpt', tags, published_at: `2026-12-0${slug.length % 9 + 1}`, ...extra });

describe('trang thẻ /blog/the/<mã>/', () => {
  it('gom theo mã thẻ, tên hiện là cách viết gặp nhiều nhất, bỏ bài noindex', () => {
    const g = gomTheoThe([bai('a', ['IELTS']), bai('b', ['ielts']), bai('c', ['IELTS']), bai('d', ['IELTS'], { noindex: true })]);
    expect(g.get('ielts').ten).toBe('IELTS');
    expect(g.get('ielts').bai).toHaveLength(3);
  });

  it('dưới 3 bài: noindex, follow và không vào sitemap; từ 3 bài: index', () => {
    expect(robotsTrangThe(0)).toBe('noindex, follow');
    expect(robotsTrangThe(2)).toBe('noindex, follow');
    expect(robotsTrangThe(3)).toBe('index, follow');
    const ds = [bai('a', ['Học phí', 'Nội trú']), bai('b', ['Học phí', 'Nội trú']), bai('c', ['Học phí'])];
    expect(theDuIndex(ds).map((g) => g.ma)).toEqual(['hoc-phi']);
    const nhom = gomTheoThe(ds);
    expect(dungTrangThe(nhom.get('noi-tru')).robots).toBe('noindex, follow');
    expect(dungTrangThe(nhom.get('hoc-phi')).robots).toBe('index, follow');
  });

  it('canonical chính nó, breadcrumb Trang chủ › Blog › Thẻ: X, điền khuôn đổi robots', () => {
    const nhom = gomTheoThe([bai('a', ['Học phí']), bai('b', ['Học phí']), bai('c', ['Học phí'])]);
    const trang = dungTrangThe(nhom.get('hoc-phi'));
    expect(trang.url).toBe('https://truongvietanh.com/blog/the/hoc-phi/');
    expect(trang.breadcrumbHtml).toContain('<span aria-current="page">Thẻ: Học phí</span>');
    const bc = trang.schemas.find((s) => s['@type'] === 'BreadcrumbList');
    expect(bc.itemListElement.map((x) => x.name)).toEqual(['Trang chủ', 'Blog', 'Thẻ: Học phí']);
    const khuon = `<html><head><title>${CHO_THE.title}</title><meta name="description" content="${CHO_THE.desc}"><link rel="canonical" href="${CHO_THE.canonical}"><meta name="robots" content="noindex, nofollow" /></head><body>${CHO_THE.breadcrumb}${CHO_THE.main}</body></html>`;
    const html = dienKhuonThe(khuon, trang);
    expect(html).toContain('<link rel="canonical" href="https://truongvietanh.com/blog/the/hoc-phi/">');
    expect(html).toContain('<meta name="robots" content="index, follow" />');
    expect(html).not.toContain('__AEO_THE_');
    expect(html.match(/class="ca-card"/g)).toHaveLength(3);
  });
});

describe('bài viết: thẻ, robots, bài liên quan', () => {
  it('robots trang bài cho phép ảnh xem trước cỡ lớn', () => {
    expect(ROBOTS_BAI).toBe('index, follow, max-image-preview:large');
  });

  it('hiện thẻ thành link /blog/the/<mã>/ và đưa vào keywords', () => {
    const b = dungBaiViet({ title: 'Bài thử', slug: 'bai-thu', content: '<p>Nội dung</p>', danhMuc: { slug: 'thpt', label: 'THPT' }, the: ['Thi vào lớp 10', 'IELTS'] });
    expect(b.mainHtml).toContain('<a class="bv-tags__the" href="/blog/the/thi-vao-lop-10/" rel="tag">Thi vào lớp 10</a>');
    expect(b.schemas.find((s) => s['@type'] === 'BlogPosting').keywords).toBe('Thi vào lớp 10, IELTS');
  });

  it('bài liên quan: cùng thẻ trước, rồi cùng chuyên mục', () => {
    const ung = [
      { slug: 'cung-muc', title: 'Chuyện khác hẳn', category: 'thpt', published_at: '2026-12-10' },
      { slug: 'cung-the', title: 'Một chủ đề xa', category: 'mam-non', tags: ['IELTS'], published_at: '2026-01-01' },
      { slug: 'khac', title: 'Chẳng liên quan', category: 'tin-tuc', published_at: '2026-12-11' },
    ];
    const ds = chonBaiLienQuan({ slug: 'x', title: 'Lộ trình', category: 'thpt', tags: ['ielts'] }, ung, 3);
    expect(ds.map((p) => p.slug)).toEqual(['cung-the', 'cung-muc', 'khac']);
  });
});

describe('đoạn giới thiệu trang thẻ', () => {
  const bai = [{ slug: 'a', title: 'Bài A', tags: ['Du học'] }, { slug: 'b', title: 'Bài B', tags: ['Thẻ lạ'] }];
  const nhom = gomTheoThe(bai);

  it('thẻ có đoạn thì trang hiện đoạn và link, không có gạch dài', () => {
    const { mainHtml } = dungTrangThe(nhom.get('du-hoc'));
    expect(mainHtml).toContain('class="ca-mota"');
    expect(mainHtml).toContain('href="/hoc-phi/"');
    expect(mainHtml).not.toContain('\u2014');
  });

  it('thẻ khác giữ như cũ', () => {
    expect(dungTrangThe(nhom.get('the-la')).mainHtml).not.toContain('ca-mota');
  });
});
