// Bỏ đoạn chép lại giữa các bài blog: chỉ mất đúng phần đã định, phần còn lại giữ nguyên.
import { describe, expect, it, vi } from 'vitest';
import { BAI_GON, apBaiGon, boCauHoi, themCuoi } from './bai-gon';

const HOP = (ten: string) =>
  `<div class="blog-cta-inline"><div class="blog-cta-inline__inner"><p>Đừng chỉ đoán mò xem con đang thiếu kỹ năng gì. Anh/chị có thể cho con làm ${ten} do chuyên gia Việt Anh thiết kế miễn phí tại đây.</p></div></div>`;
const NOI_THANG = '<p>Anh/chị có thể không đồng ý với cách tôi nói thẳng. Nhưng tôi tin.</p>';

describe('bỏ mục và câu nối', () => {
  const goc =
    '<h2>1. Vấn đề</h2><p>Giữ 1.</p>' +
    `<h2>2. Câu chuyện thực tế tại Việt Anh</h2><p>Chuyện.</p>${HOP('Test năng lực bền bỉ (Grit)')}` +
    `<h2>3. Góc nhìn từ người sáng lập</h2>${NOI_THANG}<p>Giữ 3.</p>` +
    '<h2>6. Lời mời hành động từ Chủ tịch</h2><p>Mời.</p>' +
    '<h2>7. FAQ</h2><h3>Câu một là gì?</h3><p>Đáp một.</p><h3>Câu hai là gì?</h3><p>Đáp hai.</p>' +
    '<h2>Đọc thêm</h2><ul><li><a href="/blog/x/">X</a></li></ul>';

  it('bỏ đúng mục, đánh số lại, nối câu ở cuối, đặt ngày cập nhật', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const bai = apBaiGon({ slug: 'tu-hoc-o-cap-2-bat-dau-tu-dau', content: goc, date_updated: '2026-08-09T00:00:00.000Z' });
    expect(warn).not.toHaveBeenCalled();
    expect(bai.content).toContain(
      '<h2>1. Vấn đề</h2><p>Giữ 1.</p><h2>2. Góc nhìn từ người sáng lập</h2><p>Giữ 3.</p><h2>Đọc thêm</h2><ul><li><a href="/blog/x/">X</a></li></ul><p>Nếu con chưa biết',
    );
    expect(bai.content).toContain('<a href="/blog/con-khong-tu-hoc-duoc-la-luoi-hay-thieu-nang-luc/">Con không tự học được: lười hay chưa có năng lực học tập?</a></p>');
    expect(bai.date_updated).toBe('2026-12-28T09:00:00.000Z');
    warn.mockRestore();
  });

  it('bài trong kho đã đổi: giữ nguyên, không nối câu, báo trong log build', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const bai = { slug: 'tu-hoc-o-cap-2-bat-dau-tu-dau', content: '<h2>Bài đã viết lại</h2><p>Mới.</p>' };
    expect(apBaiGon(bai)).toBe(bai);
    expect(String(warn.mock.calls[0]?.[0])).toContain('[bai-gon] tu-hoc-o-cap-2-bat-dau-tu-dau');
    warn.mockRestore();
  });

  it('câu nối nằm trong khối bọc, và đứng trước mục khuôn sẽ cắt', () => {
    expect(themCuoi('<article><p>a</p></article>', '<p>b</p>')).toBe('<article><p>a</p><p>b</p></article>');
    expect(themCuoi('<p>a</p>', '<p>b</p>')).toBe('<p>a</p><p>b</p>');
    expect(themCuoi('<p>a</p><h2>Bước Tiếp Theo</h2><p>gọi</p>', '<p>b</p>')).toBe('<p>a</p><p>b</p><h2>Bước Tiếp Theo</h2><p>gọi</p>');
  });

  it('bài không có trong danh sách giữ nguyên đối tượng', () => {
    const bai = { slug: 'bai-khac', content: NOI_THANG };
    expect(apBaiGon(bai)).toBe(bai);
  });
});

describe('câu hỏi đáp bỏ cùng câu trả lời', () => {
  it('h3 và đoạn trả lời, kể cả đáp án hai đoạn; câu cuối không nuốt đoạn kết bài', () => {
    const goc = '<h2>Câu hỏi</h2><h3>A có không?</h3><p>Đáp A.</p><h3>1. B có không?</h3><p>Đáp B.</p><p>Đáp B nữa.</p><h3>C có không?</h3><p>Đáp C.</p><p>Kết bài.</p>';
    expect(boCauHoi(goc, 'B có không?')).toBe('<h2>Câu hỏi</h2><h3>A có không?</h3><p>Đáp A.</p><h3>C có không?</h3><p>Đáp C.</p><p>Kết bài.</p>');
    expect(boCauHoi('<h3>A có không?</h3><p>Đáp A.</p><h3>B có không?</h3><p>Đáp B.</p><p>Kết bài.</p>', 'B có không?')).toBe(
      '<h3>A có không?</h3><p>Đáp A.</p><p>Kết bài.</p>',
    );
  });

  it('dạng details và đoạn in đậm', () => {
    expect(boCauHoi('<details><summary>A?</summary><p>a</p></details><details><summary>B?</summary><p>b</p></details>', 'A?')).toBe(
      '<details><summary>B?</summary><p>b</p></details>',
    );
    expect(boCauHoi('<p><strong>A?</strong></p><p>a</p><p><strong>B?</strong></p><p>b</p>', 'A?')).toBe('<p><strong>B?</strong></p><p>b</p>');
  });

  it('bài quận: khớp dù câu hỏi ghi năm bằng gạch dài và có &nbsp;', () => {
    const goc =
      '<h3>Con sinh năm nào thì vào lớp 1 năm học 2027\u20142028?</h3><p>Sinh 2021.</p><h3>Học trường công có phải đóng&nbsp;học phí không?</h3><p>Không.</p><h3>Còn lại?</h3><p>Giữ.</p>';
    expect(apBaiGon({ slug: 'tieu-hoc-tan-phu', content: goc }).content).toBe('<h3>Còn lại?</h3><p>Giữ.</p>');
  });

  it('câu cuối mục: chỉ đo đáp án trong mục đó, tiêu đề phụ của mục trên không tính', () => {
    const tren = '<h2>Mục trên</h2><h3>Phụ một</h3><p>a</p><p>a</p><p>a</p><h3>Phụ hai</h3><p>b</p>';
    const goc = `${tren}<h2>Câu hỏi</h2><h3>A có không?</h3><p>Đáp A.</p><h3>B có không?</h3><p>Đáp B.</p><p>Kết một.</p><p>Kết hai.</p>`;
    expect(boCauHoi(goc, 'B có không?')).toBe(`${tren}<h2>Câu hỏi</h2><h3>A có không?</h3><p>Đáp A.</p><p>Kết một.</p><p>Kết hai.</p>`);
  });
});

describe('link, cụm chữ, chèn câu', () => {
  it('bài gốc tiểu học giữ hộp Toán, gắn link thật vào "tại đây" và mời đúng việc trang đích có', () => {
    const goc = `${HOP('Test tư duy toán học (Tiểu học)')}${NOI_THANG}<h3>Không học mầm non có vào lớp 1 được không khác gì với không học mầm non có vào lớp 1 được không?</h3><p>Khác.</p>`;
    const bai = apBaiGon({ slug: 'khong-hoc-mam-non-co-vao-lop-1-duoc-khong', content: goc });
    expect(bai.content).toContain('Anh/chị có thể đăng ký khảo sát tư duy toán học miễn phí cho con <a href="/toan-tu-duy/#ttd-khao-sat">tại đây</a>.</p></div></div>');
    expect(bai.content).not.toMatch(/làm Test|cách tôi nói thẳng|khác gì với/);
  });

  it('bài khác bỏ cả hộp lẫn khối bọc', () => {
    const goc = `<p>Trước.</p>${HOP('Test tư duy toán học (Tiểu học)')}<ul><li>Quan sát con trong 14 ngày. Nhìn.</li><li>Giữ.</li></ul>${NOI_THANG}<h2>6. Lời mời hành động từ Chủ tịch</h2><p>Mời.</p><h2>7. FAQ</h2><h3>A là gì?</h3><p>a</p>`;
    const bai = apBaiGon({ slug: 'di-tham-truong-tieu-hoc-nen-hoi-gi', content: goc });
    expect(bai.content).toBe('<p>Trước.</p><ul><li>Giữ.</li></ul>');
  });

  it('câu học phí tiểu học đứng trước mục bán trú, nói rõ chưa gồm ăn và phí dịch vụ', () => {
    const bai = apBaiGon({ slug: 'hoc-phi-truong-tieu-hoc-tu-thuc-tphcm', content: '<p>Khoảng.</p><h2>2. Chi phí bán trú, cái khiến phụ huynh bất ngờ nhất</h2>' });
    expect(bai.content).toBe(
      '<p>Khoảng.</p><p>Học phí lớp 1 đến 5 tại Trường Việt Anh năm 2026-2027 từ 109,9 đến 122,6 triệu đồng một năm, chưa gồm tiền ăn bán trú và phí dịch vụ. <a href="/hoc-phi/">Xem bảng học phí</a>.</p><h2>2. Chi phí bán trú, cái khiến phụ huynh bất ngờ nhất</h2>',
    );
  });

  it('bài phụ huynh Sài Gòn: tháng ở dòng ký tên đổi theo ngày cập nhật mới', () => {
    const goc = '<h3>Làm sao biết trường có thực sự phù hợp với con trước khi quyết định?</h3><p>Đáp.</p><p><em>Đội ngũ Việt Anh. Cập nhật tháng 7/2026.</em></p>';
    const bai = apBaiGon({ slug: 'phu-huynh-sai-gon-ban-khoan-chon-truong-tu-cho-con', content: goc, date_updated: '2026-04-03T00:00:00.000Z' });
    expect(bai.content).toBe('<p><em>Đội ngũ Việt Anh. Cập nhật tháng 12/2026.</em></p>');
    expect(bai.date_updated).toBe('2026-12-28T09:00:00.000Z');
  });

  it('không câu nối hay câu chèn nào dùng gạch dài', () => {
    expect(JSON.stringify(BAI_GON)).not.toContain('\u2014');
  });
});
