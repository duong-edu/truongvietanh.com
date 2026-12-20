import { describe, expect, it } from 'vitest';
import { chonViTriChen, chuCuaHtml, slugifyVi, tachNut, xuLyThanBai } from './xu-ly-than-bai.mjs';

const P = (n: number, chu = 'Nội dung đoạn văn dài vừa đủ để làm một đoạn thật trong bài') =>
  Array.from({ length: n }, (_, i) => `<p>${chu} số ${i + 1}.</p>`).join('');
const MO_DAU = '<p>Trường liên cấp là trường dạy từ hai cấp học trở lên trong cùng một khuôn viên, học sinh học liền một mạch mà không phải chuyển trường khi lên cấp.</p>';
const bai = (soMuc: number, them = '') =>
  MO_DAU + Array.from({ length: soMuc }, (_, i) => `<h2>Mục ${i + 1} của bài</h2>${P(2)}`).join('') + them;
const LIEN_QUAN = [
  { slug: 'bai-a', title: 'Bài A' },
  { slug: 'bai-b', title: 'Bài B' },
  { slug: 'bai-c', title: 'Bài C' },
];

describe('tiện ích chữ', () => {
  it('slugifyVi bỏ dấu, đ → d, không để gạch cuối', () => {
    expect(slugifyVi('Học phí trường Đức Trí 2026?')).toBe('hoc-phi-truong-duc-tri-2026');
    expect(slugifyVi('Câu hỏi thường gặp -')).toBe('cau-hoi-thuong-gap');
  });
  it('chuCuaHtml giữ &nbsp; thành U+00A0 (chữ schema phải trùng chữ hiển thị)', () => {
    expect(chuCuaHtml('<p>ICT và&nbsp;Computing.</p>')).toBe('ICT và\u00a0Computing.');
  });
  it('tachNut chịu được </p> thiếu như trình duyệt', () => {
    const { nodes } = tachNut('<p>một<p>hai<ul><li>a<li>b</ul>');
    expect(nodes.map((n) => n.tag)).toEqual(['p', 'p', 'ul']);
  });
});

describe('tiêu đề và mục lục', () => {
  it('gắn id không dấu, duy nhất; mục lục lấy từ H2', () => {
    const r = xuLyThanBai(`${MO_DAU}<h2>Học phí</h2><p>x</p><h2>Học phí</h2><p>y</p><h2>Đưa đón</h2><h3>Xe buýt</h3><p>z</p>`, { title: 'Bài thử', slug: 'bai-thu' });
    expect(r.html).toContain('<h2 id="hoc-phi">');
    expect(r.html).toContain('<h2 id="hoc-phi-2">');
    expect(r.html).toContain('<h3 id="xe-buyt">');
    expect(r.toc.map((t) => t.id)).toEqual(['hoc-phi', 'hoc-phi-2', 'dua-don']);
  });
  it('bỏ số thứ tự gõ trùng "1. 1." và không đưa số vào mục lục', () => {
    const r = xuLyThanBai(`${MO_DAU}<h2>1. 1. Học phí</h2><p>x</p><h2>2. Cơ sở</h2><p>y</p><h2>3. Đưa đón</h2><p>z</p>`, { title: 'T', slug: 't' });
    expect(r.html).toContain('>1. Học phí</h2>');
    expect(r.toc[0].text).toBe('Học phí');
  });
  it('dưới 3 mục thì không có mục lục', () => {
    const r = xuLyThanBai(`${MO_DAU}<h2>A dài</h2><p>x</p><h2>B dài</h2><p>y</p>`, { title: 'T', slug: 't' });
    expect(r.toc).toEqual([]);
    expect(r.html).not.toContain('<!--bv-muc-luc-->');
  });
  it('bỏ H1 trong thân bài (khuôn đã có H1)', () => {
    const r = xuLyThanBai(`<h1>Tiêu đề lặp</h1>${bai(3)}`, { title: 'T', slug: 't' });
    expect(r.html).not.toMatch(/<h1/i);
  });
});

describe('liên kết', () => {
  it('link ngoài mở tab mới, rel có noopener, giữ rel sẵn có, có class ↗', () => {
    const r = xuLyThanBai(`${MO_DAU}<p><a href="https://moet.gov.vn/x" rel="sponsored">Bộ GD&amp;ĐT</a></p>`, { title: 'T', slug: 't' });
    expect(r.html).toMatch(/<a href="https:\/\/moet\.gov\.vn\/x" rel="sponsored noopener" target="_blank" class="bv-ngoai">/);
    expect(r.html).not.toContain('nofollow');
  });
  it('link nội bộ cùng tab, thêm "/" cuối, ảnh/tệp giữ nguyên', () => {
    const r = xuLyThanBai(`${MO_DAU}<p><a href="https://truongvietanh.com/hoc-phi" target="_blank" rel="noopener">học phí</a> <a href="/tuyen-sinh?x=1">tuyển sinh</a> <a href="/images/a.webp">ảnh</a> <a href="tel:0916961409">gọi</a></p>`, { title: 'T', slug: 't' });
    expect(r.html).toContain('<a href="https://truongvietanh.com/hoc-phi/">học phí</a>');
    expect(r.html).toContain('<a href="/tuyen-sinh/?x=1">');
    expect(r.html).toContain('<a href="/images/a.webp">');
    expect(r.html).toContain('<a href="tel:0916961409">');
  });
  it('nguồn tham khảo: link ngoài không trùng, nhãn = chữ link (ngắn quá thì lấy tên miền)', () => {
    const r = xuLyThanBai(`${MO_DAU}<p><a href="https://vnexpress.net/a">Bài báo về tuyển sinh</a>, <a href="https://www.vir.com.vn/b">VIR</a>, <a href="https://vnexpress.net/a#doan-2">lặp lại</a>, <a href="https://zalo.me/123">Zalo</a></p>`, { title: 'T', slug: 't' });
    expect(r.sources).toEqual([
      { href: 'https://vnexpress.net/a', label: 'Bài báo về tuyển sinh', domain: 'vnexpress.net' },
      { href: 'https://www.vir.com.vn/b', label: 'vir.com.vn', domain: 'vir.com.vn' },
    ]);
  });
  it('không có link ngoài thì không có nguồn; bài tự có mục nguồn thì không dựng thêm', () => {
    expect(xuLyThanBai(bai(3), { title: 'T', slug: 't' }).sources).toEqual([]);
    const r = xuLyThanBai(`${bai(3)}<h2>Nguồn tham khảo</h2><ul><li><a href="https://a.gov.vn">Văn bản A</a></li></ul>`, { title: 'T', slug: 't' });
    expect(r.sources).toEqual([]);
  });
});

describe('"Xem thêm" và thẻ tư vấn giữa bài', () => {
  it('bài 7 mục: 2 dòng "Xem thêm" + 1 thẻ tư vấn, không sát nhau', () => {
    const r = xuLyThanBai(bai(7), { title: 'T', slug: 't', related: LIEN_QUAN, chenGiuaBai: '<aside class="bv-tu-van">CTA</aside>' });
    expect(r.xemThem).toEqual(['bai-a', 'bai-b']);
    expect(r.html.match(/class="bv-xem-them"/g)).toHaveLength(2);
    expect(r.html.match(/bv-tu-van/g)).toHaveLength(1);
    const { c, ds } = chonViTriChen(7, true);
    for (const t of ds) expect(Math.abs(t - c)).toBeGreaterThan(1);
  });
  it('bỏ bài đã được link trong thân bài và chính bài này', () => {
    const r = xuLyThanBai(bai(6, '') + '<p><a href="/blog/bai-a/">Bài A</a></p>', { title: 'T', slug: 'bai-b', related: LIEN_QUAN });
    expect(r.xemThem).toEqual(['bai-c']);
  });
  it('dưới 3 mục H2 thì không chèn "Xem thêm"', () => {
    const r = xuLyThanBai(bai(2), { title: 'T', slug: 't', related: LIEN_QUAN });
    expect(r.xemThem).toEqual([]);
  });
  it('chonViTriChen: bài 3 mục vẫn có chỗ cho thẻ tư vấn và 1 dòng xem thêm', () => {
    const { c, ds } = chonViTriChen(3, true);
    expect(c).toBe(2);
    expect(ds).toHaveLength(1);
    expect(ds[0]).not.toBe(c);
  });
});

describe('ảnh, bảng', () => {
  it('alt rỗng → tên bài; ảnh đầu tải ngay khi không có ảnh đại diện, ảnh sau lazy', () => {
    const r = xuLyThanBai(`${MO_DAU}<p><img src="/a.webp" alt="" loading="lazy"></p><p><img src="/b.webp"></p>`, { title: 'Tên "bài"', slug: 't' });
    expect(r.html).toContain('<img src="/a.webp" alt="Tên &quot;bài&quot;" decoding="async">');
    expect(r.html).toContain('<img src="/b.webp" alt="Tên &quot;bài&quot;" loading="lazy" decoding="async">');
  });
  it('có ảnh đại diện thì mọi ảnh trong bài đều lazy', () => {
    const r = xuLyThanBai(`${bai(14)}<p><img src="/a.webp" alt="x"></p>`, { title: 'T', slug: 't', anhDaiDien: 'https://cdn/x.webp' });
    expect(r.hienAnhDaiDien).toBe(true);
    expect(r.html).toContain('loading="lazy"');
  });
  it('bảng được bọc khối cuộn ngang (kể cả bảng đã bọc kiểu cũ)', () => {
    const r = xuLyThanBai(`${MO_DAU}<div class="blog-table-wrap"><table><tr><td>a</td></tr></table></div><table><tr><td>b</td></tr></table>`, { title: 'T', slug: 't' });
    expect(r.html.match(/<div class="bv-bang"><table>/g)).toHaveLength(2);
    expect(r.html).not.toContain('blog-table-wrap');
  });
});

describe('hỏi đáp', () => {
  const FAQ_H3 = '<h2>Câu hỏi thường gặp</h2><h3>Trường liên cấp có phải thi lớp 10 không?</h3><p>Học tiếp tại trường thì xét tuyển, không thi.</p><h3>Học phí trường liên cấp bao nhiêu?</h3><p>Tuỳ trường, thường từ 100 triệu một năm.</p>';
  it('H2 "Câu hỏi thường gặp" + H3/P → một khối gập, trả faq cho FAQPage', () => {
    const r = xuLyThanBai(bai(3, FAQ_H3), { title: 'T', slug: 't' });
    expect(r.faq).toHaveLength(2);
    expect(r.faq[0]).toEqual({ id: 'faq-truong-lien-cap-co-phai-thi-lop-10-khong', q: 'Trường liên cấp có phải thi lớp 10 không?', a: 'Học tiếp tại trường thì xét tuyển, không thi.' });
    expect(r.html.match(/<details class="bv-faq__item"/g)).toHaveLength(2);
    expect(r.html.match(/<div class="bv-faq">/g)).toHaveLength(1);
    expect(r.toc.at(-1)?.text).toBe('Câu hỏi thường gặp');
  });
  it('câu cuối không nuốt đoạn kết bài', () => {
    const r = xuLyThanBai(bai(3, `${FAQ_H3}<p>Đoạn kết: mời ba mẹ đặt lịch tham quan trường.</p>`), { title: 'T', slug: 't' });
    expect(r.faq[1].a).toBe('Tuỳ trường, thường từ 100 triệu một năm.');
    expect(r.html).toMatch(/<\/details><\/div>\s*<p>Đoạn kết/);
  });
  it('nhận kiểu .q/.a và kiểu <details> có sẵn', () => {
    const qa = '<h2>Hỏi đáp</h2><div class="faq-item"><div class="q">Con mấy tuổi vào lớp 1?</div><div class="a">Đủ 6 tuổi tính theo năm sinh.</div></div><div class="faq-item"><div class="q">Có xe đưa đón không?</div><div class="a">Có, theo tuyến đăng ký trước.</div></div>';
    expect(xuLyThanBai(bai(3, qa), { title: 'T', slug: 't' }).faq.map((f) => f.q)).toEqual(['Con mấy tuổi vào lớp 1?', 'Có xe đưa đón không?']);
    const det = '<h2>FAQ</h2><details><summary>Câu hỏi thứ nhất?</summary><p>Trả lời thứ nhất đầy đủ.</p></details><details><summary>Câu hỏi thứ hai?</summary><p>Trả lời thứ hai đầy đủ.</p></details>';
    expect(xuLyThanBai(bai(3, det), { title: 'T', slug: 't' }).faq).toHaveLength(2);
  });
  it('chỉ 1 câu thì không coi là mục hỏi đáp', () => {
    const r = xuLyThanBai(bai(3, '<h2>Câu hỏi thường gặp</h2><h3>Một câu duy nhất?</h3><p>Trả lời duy nhất ở đây.</p>'), { title: 'T', slug: 't' });
    expect(r.faq).toEqual([]);
  });
});

describe('đoạn mở đầu và tóm tắt', () => {
  it('đoạn đầu ngắn → hộp trả lời nhanh (nhãn khi tên bài là câu hỏi)', () => {
    const r = xuLyThanBai(bai(3), { title: 'Trường liên cấp là gì?', slug: 't' });
    expect(r.moDau?.nhan).toBe('Trả lời nhanh');
    expect(r.html).not.toContain('Trường liên cấp là trường dạy');
    expect(xuLyThanBai(bai(3), { title: 'Kinh nghiệm chọn trường', slug: 't' }).moDau?.nhan).toBe('');
  });
  it('đoạn đầu dài hơn 90 chữ thì để nguyên trong bài', () => {
    const dai = `<p>${'chữ '.repeat(120)}</p>`;
    expect(xuLyThanBai(dai + bai(3), { title: 'T', slug: 't' }).moDau).toBeNull();
  });
  it('H2 "Điểm chính" → khối tóm tắt nổi, không vào mục lục', () => {
    const r = xuLyThanBai(`${MO_DAU}<h2>Điểm chính</h2><ul><li>Một</li><li>Hai</li></ul>${bai(3).slice(MO_DAU.length)}`, { title: 'T', slug: 't' });
    expect(r.html).toMatch(/^<section class="bv-tom-tat"><h2 id="diem-chinh">/);
    expect(r.toc.map((t) => t.text)).not.toContain('Điểm chính');
  });
  it('bài mở đầu bằng khối tóm tắt → đưa lên hộp đầu bài, bỏ nhãn lặp', () => {
    const r = xuLyThanBai(`<div class="tldr"><p class="tldr-title">Tóm tắt</p><ul><li>Ý một của bài</li></ul></div>${bai(3).slice(MO_DAU.length)}`, { title: 'T', slug: 't' });
    expect(r.moDau?.khoi).toBe(true);
    expect(r.moDau?.html).toBe('<ul><li>Ý một của bài</li></ul>');
  });
});

describe('làm sạch nội dung CMS', () => {
  it('bỏ nhãn nội bộ, emoji, sửa số điện thoại mẫu', () => {
    const r = xuLyThanBai(`<p>Tóm tắt nhanh (AI Overview) 🎯 gọi 0909.xxx.xxx trong cluster này nhé các ba mẹ.</p>${bai(3).slice(MO_DAU.length)}`, { title: 'T', slug: 't', nguon: 'cms' });
    const chu = `${r.moDau?.html || ''}${r.html}`;
    expect(chu).not.toMatch(/AI Overview|cluster|🎯|0909/);
    expect(chu).toContain('0916 961 409');
  });
  it('đếm chữ cả đoạn mở đầu, phút đọc ≥ 1', () => {
    const r = xuLyThanBai(bai(3), { title: 'T', slug: 't' });
    expect(r.wordCount).toBeGreaterThan(50);
    expect(r.readMinutes).toBeGreaterThanOrEqual(1);
  });
});

describe('khối tác giả kiểu bài cũ (va-*)', () => {
  const cu = '<div class="va-meta"><span class="va-author-mini"><img src="/nguyen-manh-duong.jpg" alt="x"><strong>A</strong></span></div><p>Đoạn mở bài nói về sách giáo khoa mới cho phụ huynh đang quan tâm tới việc học của con.</p><blockquote class="va-author"><div class="va-author-head"><img src="/nguyen-manh-duong.jpg" alt="x"><div class="info"><span class="name-line">QUAN ĐIỂM</span></div></div><p>Tôi ủng hộ.</p></blockquote><div class="va-share"><a href="#">Zalo</a></div><div class="va-author-bio"><img src="/nguyen-manh-duong.jpg" alt="x"><p>Tiểu sử</p></div>';
  it('bỏ phần khuôn bài đã có và ảnh chân dung, giữ lời trích', () => {
    const { html } = xuLyThanBai(cu, { title: 'SGK mới', slug: 'sgk-moi' });
    const tatCa = html;
    expect(tatCa).not.toContain('nguyen-manh-duong');
    expect(tatCa).not.toContain('va-share');
    expect(tatCa).not.toContain('Tiểu sử');
    expect(tatCa).toContain('QUAN ĐIỂM');
    expect(tatCa).toContain('Tôi ủng hộ.');
  });
});

describe('đoạn trích mở bài', () => {
  const trich = '<blockquote><p>Visa cho ở lại hai năm nếu hồ sơ nộp trước cuối năm nay, sau đó chỉ còn mười tám tháng.</p></blockquote>';
  const than = '<h2 id="a">Mục một</h2><p>Nội dung.</p>';
  it('không ghi người nói thì làm hộp trả lời nhanh, không còn trong thân bài', () => {
    const r = xuLyThanBai(trich + than, { title: 'T', slug: 't' });
    expect(r.moDau?.khoi).toBe(true);
    expect(r.html).not.toContain('<blockquote');
  });
  it('có người nói thì vẫn là lời trích', () => {
    const r = xuLyThanBai(trich.replace('</p>', '</p><cite>Chị Trang</cite>') + than, { title: 'T', slug: 't' });
    expect(r.moDau).toBeNull();
    expect(r.html).toContain('<blockquote');
  });
});
