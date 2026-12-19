import { describe, expect, it } from 'vitest';
import { chonBaiLienQuan, dienKhuon, dungBaiViet, FAQ_CHUNG, ghepSchema, ngayVN } from './khuon-bai.mjs';

const THAN = [
  '<p>Trường liên cấp là trường dạy từ hai cấp học trở lên trong cùng một khuôn viên, học sinh học liền một mạch mà không phải chuyển trường khi lên cấp.</p>',
  '<h2>Trường liên cấp gồm những cấp nào?</h2><p>Theo <a href="https://moet.gov.vn/dieu-le">Điều lệ trường phổ thông</a>, có ba kiểu ghép cấp học.</p>',
  '<h2>Ai quản lý trường liên cấp?</h2><p>Trường có cấp THPT do Sở quản lý.</p><table><tr><th>Cấp</th><th>Nơi quản lý</th></tr><tr><td>THPT</td><td>Sở</td></tr></table>',
  '<h2>Học phí trường liên cấp</h2><p>Xem <a href="/hoc-phi">bảng học phí</a>.</p>',
  '<h2>Có nên chọn trường liên cấp?</h2><p>Tuỳ con.</p>',
  '<h2>Câu hỏi thường gặp</h2><h3>Học trường liên cấp có phải thi lớp 10 không?</h3><p>Học tiếp tại trường thì xét tuyển, không thi.</p><h3>Trường liên cấp có bán trú không?</h3><p>Phần lớn trường có bán trú cả ngày.</p>',
].join('');

const UNG_VIEN = [
  { slug: 'hoc-phi-truong-lien-cap', title: 'Học phí trường liên cấp TP.HCM 2026', category: 'tuyen-sinh', nhan: 'Tuyển sinh', published_at: '2026-11-01' },
  { slug: 'chon-truong-cho-con', title: 'Kinh nghiệm chọn trường cho con', category: 'kinh-nghiem', nhan: 'Kinh nghiệm', published_at: '2026-10-01' },
  { slug: 'bai-an', title: 'Trường liên cấp ẩn', category: 'tuyen-sinh', noindex: true },
  { slug: 'lich-thi-lop-10', title: 'Lịch thi lớp 10 TP.HCM', category: 'thpt', nhan: 'THPT', published_at: '2026-09-01' },
  { slug: 'trai-he', title: 'Trại hè cho trẻ', category: 'hoat-dong', nhan: 'Hoạt động', published_at: '2026-08-01' },
  { slug: 'mam-non', title: 'Mầm non song ngữ', category: 'mam-non', nhan: 'Mầm non', published_at: '2026-07-01' },
];

const dung = (them: Record<string, unknown> = {}) =>
  dungBaiViet({
    title: 'Trường liên cấp là gì?',
    slug: 'truong-lien-cap-la-gi',
    excerpt: 'Giải thích trường liên cấp.',
    content: THAN,
    nguon: 'aeo',
    danhMuc: { slug: 'tuyen-sinh', label: 'Tuyển sinh' },
    ngayDang: '2026-12-10T03:00:00Z',
    ngayCapNhat: '2026-12-17T20:00:00Z',
    ungVien: UNG_VIEN,
    ...them,
  });

const ldCua = (html: string) =>
  [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));

describe('ngày và bài liên quan', () => {
  it('ngayVN theo giờ Việt Nam, dạng dd/mm/yyyy', () => {
    expect(ngayVN('2026-12-17T20:00:00Z')).toBe('18/12/2026');
    expect(ngayVN('')).toBe('');
    expect(ngayVN('không phải ngày')).toBe('');
  });
  it('chonBaiLienQuan: bài tác giả tự gắn trước, rồi bài gần chủ đề; bỏ chính nó và bài noindex', () => {
    const ds = chonBaiLienQuan({ slug: 'x', title: 'Trường liên cấp là gì', category: 'tuyen-sinh', curatedSlugs: ['trai-he'] }, UNG_VIEN, 3);
    expect(ds.map((b) => b.slug)).toEqual(['trai-he', 'hoc-phi-truong-lien-cap', 'chon-truong-cho-con']);
  });
});

describe('ghepSchema', () => {
  const cuaKhuon = [
    { '@type': 'BlogPosting', headline: 'H', image: { url: 'a.webp' }, author: { '@type': 'Person', name: 'Nguyễn Mạnh Dương' } },
    { '@type': 'BreadcrumbList', itemListElement: [] },
    { '@type': 'FAQPage', mainEntity: [{ '@type': 'Question' }] },
  ];
  it('bỏ FAQPage rỗng của AEO, không phát trùng Article, bù trường còn thiếu', () => {
    const ra = ghepSchema(
      [
        { '@type': 'Article', headline: 'Của AEO', author: { '@type': 'Organization', name: 'Trường Việt Anh' } },
        { '@type': 'FAQPage', mainEntity: [] },
      ],
      cuaKhuon,
    );
    expect(ra.map((n) => n['@type'])).toEqual(['Article', 'BreadcrumbList', 'FAQPage']);
    expect(ra[0].headline).toBe('Của AEO');
    expect(ra[0].image).toEqual({ url: 'a.webp' });
    expect(ra[0].author['@type']).toBe('Person');
  });
  it('AEO đã ghi tác giả là một người thì giữ nguyên; AEO có FAQPage thật thì không thêm của khuôn', () => {
    const ra = ghepSchema(
      [
        { '@type': 'Article', author: { '@type': 'Person', name: 'Cô Lan' } },
        { '@type': 'FAQPage', mainEntity: [{ '@type': 'Question', name: 'Q' }] },
      ],
      cuaKhuon,
    );
    expect(ra.filter((n) => n['@type'] === 'FAQPage')).toHaveLength(1);
    expect(ra[0].author.name).toBe('Cô Lan');
  });
});

describe('dungBaiViet', () => {
  it('đầu bài: chuyên mục → một H1 → tác giả, ngày dd/mm/yyyy, phút đọc; hộp trả lời nhanh', () => {
    const b = dung();
    expect(b.mainHtml.match(/<h1\b/g)).toHaveLength(1);
    expect(b.mainHtml).toMatch(/<a class="bv-cat" href="\/blog\/danh-muc\/tuyen-sinh\/">Tuyển sinh<\/a><h1 class="bv-title">Trường liên cấp là gì\?<\/h1>/);
    expect(b.mainHtml).toContain('Cập nhật <time datetime="2026-12-17T20:00:00.000Z">18/12/2026</time>');
    expect(b.mainHtml).toMatch(/\d+ phút đọc/);
    expect(b.mainHtml).toContain('<p class="bv-tra-loi__nhan">Trả lời nhanh</p>');
  });
  it('mục lục: hộp gập trong bài (điện thoại) + cột bên (máy tính), có cả mục hỏi đáp', () => {
    const b = dung();
    expect(b.mainHtml).not.toContain('<!--bv-muc-luc-->');
    expect(b.mainHtml).toContain('<details class="bv-toc-m">');
    expect(b.tocHtml).toContain('id="bvTocList"');
    expect(b.tocHtml).toContain('href="#cau-hoi-thuong-gap"');
  });
  it('link: nội bộ thêm "/" cuối; ngoài mở tab mới + có trong Nguồn tham khảo', () => {
    const b = dung();
    expect(b.mainHtml).toContain('<a href="/hoc-phi/">bảng học phí</a>');
    expect(b.mainHtml).toContain('href="https://moet.gov.vn/dieu-le" target="_blank" rel="noopener" class="bv-ngoai"');
    expect(b.mainHtml).toMatch(/<section class="bv-nguon"[\s\S]*Điều lệ trường phổ thông[\s\S]*moet\.gov\.vn/);
  });
  it('hỏi đáp của bài → FAQPage đúng số câu hiện trên trang, không hiện hỏi đáp chung', () => {
    const b = dung();
    const faq = b.schemas.find((n: { '@type': string }) => n['@type'] === 'FAQPage');
    expect(faq.mainEntity).toHaveLength(2);
    expect(b.mainHtml.match(/<details class="bv-faq__item"/g)).toHaveLength(2);
    expect(b.mainHtml).not.toContain('bv-faq-chung');
  });
  it('bài không có hỏi đáp → hiện hỏi đáp chung nhưng KHÔNG đánh dấu FAQPage (khối này lặp trên nhiều bài)', () => {
    const b = dung({ content: THAN.slice(0, THAN.indexOf('<h2>Câu hỏi thường gặp</h2>')) });
    expect(b.schemas.find((n: { '@type': string }) => n['@type'] === 'FAQPage')).toBeUndefined();
    expect(b.mainHtml.match(/<details class="bv-faq__item"/g)).toHaveLength(FAQ_CHUNG.length);
  });
  it('BlogPosting đủ trường; tác giả là người thật; một BreadcrumbList 4 bậc', () => {
    const b = dung();
    const bp = b.schemas.find((n: { '@type': string }) => n['@type'] === 'BlogPosting');
    expect(bp).toMatchObject({
      headline: 'Trường liên cấp là gì?',
      datePublished: '2026-12-10T03:00:00.000Z',
      dateModified: '2026-12-17T20:00:00.000Z',
      inLanguage: 'vi-VN',
      articleSection: 'Tuyển sinh',
      mainEntityOfPage: { '@id': 'https://truongvietanh.com/blog/truong-lien-cap-la-gi/' },
      publisher: { '@id': 'https://truongvietanh.com/#organization' },
      author: { '@type': 'Person', name: 'Nguyễn Mạnh Dương' },
    });
    expect(bp.image).toMatchObject({ '@type': 'ImageObject', width: 800, height: 670 });
    expect(bp.wordCount).toBeGreaterThan(40);
    const bc = b.schemas.filter((n: { '@type': string }) => n['@type'] === 'BreadcrumbList');
    expect(bc).toHaveLength(1);
    expect(bc[0].itemListElement).toHaveLength(4);
  });
  it('"Xem thêm" trong bài và thẻ liên quan cuối bài không lặp lại nhau', () => {
    const b = dung();
    expect(b.than.xemThem.length).toBeGreaterThan(0);
    for (const s of b.than.xemThem) expect(b.relatedHtml).not.toContain(`href="/blog/${s}/"`);
    expect(b.relatedHtml).not.toContain('bai-an');
  });
  it('ảnh đại diện: có chú thích thật thì hiện, không có thì không tự bịa', () => {
    const khong = dung({ anh: { url: 'https://media.truongvietanh.com/a.webp', width: 1200, height: 630 } });
    expect(khong.mainHtml).toMatch(/<figure class="bv-hero"><img src="https:\/\/media\.truongvietanh\.com\/a\.webp"[^>]*fetchpriority="high"[^>]*><\/figure>/);
    expect(khong.seo.ogImageWidth).toBe(1200);
    const co = dung({ anh: { url: 'https://media.truongvietanh.com/a.webp', width: 1200, height: 630, chuThich: 'Học sinh lớp 6 trong giờ STEM' } });
    expect(co.mainHtml).toContain('<figcaption>Học sinh lớp 6 trong giờ STEM</figcaption>');
  });
});

describe('dienKhuon', () => {
  const KHUON =
    '<html><head><title>__AEO_SEO_TITLE__</title><meta name="description" content="__AEO_SEO_DESC__"><meta name="robots" content="noindex, nofollow"><link rel="canonical" href="__AEO_CANONICAL__"><meta property="og:image" content="__AEO_OG_IMAGE__"><meta property="og:image:width" content="__AEO_OG_W__"><meta property="article:published_time" content="__AEO_PUB__"></head><body><!--__AEO_BREADCRUMB__--><article><!--__AEO_MAIN__--></article><!--__AEO_RELATED__--><aside><!--__AEO_TOC__--></aside></body></html>';
  it('điền hết chỗ trống, đổi robots thành index, gắn schema trong <head>', () => {
    const html = dienKhuon(KHUON, dung());
    expect(html).not.toContain('__AEO_');
    expect(html).toContain('<meta name="robots" content="index, follow, max-image-preview:large" />');
    expect(html).toContain('<link rel="canonical" href="https://truongvietanh.com/blog/truong-lien-cap-la-gi/">');
    expect(html.indexOf('application/ld+json')).toBeLessThan(html.indexOf('</head>'));
    expect(html).toContain('<meta property="article:published_time" content="2026-12-10T03:00:00.000Z">');
  });
  it('thẻ meta không có giá trị thì bỏ hẳn, không để content rỗng', () => {
    const b = dung();
    b.seo.ogImageWidth = null;
    const html = dienKhuon(KHUON, b);
    expect(html).not.toContain('og:image:width');
  });
  it('chữ có "$&" hay "$\'" không làm hỏng trang (không diễn giải như mẫu thay thế)', () => {
    const html = dienKhuon(KHUON, dung({ title: 'Giá $& và $\' thật', content: `${THAN}<p>Giá 5$&amp;nbsp; và $' cuối</p>` }));
    expect(html).toContain('<title>Giá $&amp; và $&#39; thật</title>');
    expect(html).toContain("$' cuối");
    expect(html.match(/<html>/g)).toHaveLength(1);
  });
});
