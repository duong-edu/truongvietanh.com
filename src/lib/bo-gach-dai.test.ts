import { describe, expect, it } from 'vitest';
import { boGachDai } from './bo-gach-dai.mjs';

describe('boGachDai', () => {
  it.each([
    ['<p>Visa Graduate — loại cho ở lại — cho 2 năm</p>', '<p>Visa Graduate, loại cho ở lại, cho 2 năm</p>'],
    ['<title>404 — Không tìm thấy trang | Trường Việt Anh</title>', '<title>404: Không tìm thấy trang | Trường Việt Anh</title>'],
    ['<title>Học phí và chính sách ưu đãi mới nhất — Trường Việt Anh</title>', '<title>Học phí và chính sách ưu đãi mới nhất | Trường Việt Anh</title>'],
    ['<cite>— Chị Trang, phụ huynh</cite>', '<cite>Chị Trang, phụ huynh</cite>'],
    ['<td>—</td>', '<td>-</td>'],
    ['<option value="">— Chọn lớp của con —</option>', '<option value="">Chọn lớp của con</option>'],
    ['<p>Có IELTS mà không biết trường nào xét —<br>đừng lo</p>', '<p>Có IELTS mà không biết trường nào xét,<br>đừng lo</p>'],
    ['<p>riêng của con bạn—yêu cầu về ngôn ngữ</p>', '<p>riêng của con bạn, yêu cầu về ngôn ngữ</p>'],
    ['<strong>Toán</strong>—hiểu số', '<strong>Toán</strong>: hiểu số'],
    ['Bước 1 &mdash; Đăng ký', 'Bước 1: Đăng ký'],
    ['<h2>Vì sao chọn chúng tôi – và khi nào nên đến</h2>', '<h2>Vì sao chọn chúng tôi, và khi nào nên đến</h2>'],
    ['<p>Mầm Non – Checklist chọn trường</p>', '<p>Mầm Non: Checklist chọn trường</p>'],
    ['<p>từ 20 triệu — 30 triệu</p>', '<p>từ 20 triệu – 30 triệu</p>'],
    ['{w:"— Mẹ bạn Minh, lớp 8"}', '{w:"Mẹ bạn Minh, lớp 8"}'],
    ['<a title="Cảm Ơn — Đã nhận thông tin">', '<a title="Cảm Ơn: Đã nhận thông tin">'],
  ])('%s', (vao, ra) => expect(boGachDai(vao)).toBe(ra));

  it('giữ gạch chỉ khoảng và lớp ký tự trong script', () => {
    for (const s of ['07:00–19:00', 'Thứ 2 – Thứ 7', 'TH – THCS – THPT', 'x.split(/[·•|–—]/)', '(?:—|-)']) expect(boGachDai(s)).toBe(s);
  });

  it('script tách nhãn vẫn khớp với chữ đã đổi', () => {
    expect(boGachDai("<option>Gò Vấp — 160/72 Phan Huy Ích</option><script>t.split(' — ')[0]</script>"))
      .toBe("<option>Gò Vấp, 160/72 Phan Huy Ích</option><script>t.split(', ')[0]</script>");
  });
});
