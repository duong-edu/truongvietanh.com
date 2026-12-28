// Mỗi bài blog có đúng một "bước tiếp" tới trang chính cùng chủ đề.
import { describe, expect, it } from 'vitest';
import { chonBuocTiep, veBuocTiep } from './buoc-tiep.mjs';
import { dungBaiViet } from './khuon-bai.mjs';

const den = (title: string, cat = 'tin-tuc', tags: string[] = []) => chonBuocTiep({ title, cat, tags }).href;

describe('bước tiếp của bài blog', () => {
  it('chọn theo tên bài trước, chuyên mục sau', () => {
    expect(den('Học phí trường nội trú TPHCM', 'tuyen-sinh')).toBe('/noi-tru/');
    expect(den('Chi phí du học: giá niêm yết và giá thực trả', 'tieng-anh')).toBe('/du-hoc/');
    expect(den('Khoản thu đầu năm 2026-2027', 'tuyen-sinh')).toBe('/hoc-phi/');
    expect(den('Mẫu giáo Việt Anh: học gì, học phí, ăn trưa', 'mam-non')).toBe('/mam-non/');
    expect(den('Có nên chuyển trường giữa năm?', 'tuyen-sinh')).toBe('/tuyen-sinh/');
    expect(den('Con dùng ChatGPT làm bài tập', 'ai-cong-nghe')).toBe('/tai-lieu-ai/');
    expect(den('Tài nguyên tiếng Anh cho bé 3-6 tuổi', 'tieng-anh')).toBe('/tuyen-sinh/tieng-anh-tre-em/');
    expect(den('Lộ trình IELTS 6.0 ở THPT', 'tieng-anh')).toBe('/trung-hoc-pho-thong/');
    expect(den('Chọn trường THPT cho con lớp 9', 'thpt')).toBe('/trung-hoc-pho-thong/');
    expect(den('Không học mầm non có vào lớp 1 được không?', 'tieu-hoc')).toBe('/mam-non/');
    expect(den('Ngày đầu tiên ở trường mới', 'tieu-hoc')).toBe('/tieu-hoc/');
    expect(den('Hiểu con hơn mỗi ngày', 'phu-huynh')).toBe('/chuong-trinh/');
  });
  it('không nhầm "lớp 10" thành "lớp 1", "đai" thành "AI"', () => {
    expect(den('Không đậu lớp 10 nên học trường gì')).toBe('/trung-hoc-pho-thong/');
    expect(den('Đai an toàn cho con trên xe', 'phu-huynh')).toBe('/chuong-trinh/');
  });
  it('thân bài đã có link tới trang đó thì không thêm lần nữa', () => {
    expect(veBuocTiep({ title: 'Học phí', cat: 'tuyen-sinh' }, '<p><a href="/hoc-phi/">Học phí</a></p>')).toBe('');
    expect(veBuocTiep({ title: 'Học phí', cat: 'tuyen-sinh' }, '<p><a href="https://truongvietanh.com/hoc-phi#a">Học phí</a></p>')).toBe('');
    expect(veBuocTiep({ title: 'Học phí', cat: 'tuyen-sinh' }, '<p><a href="/hoc-phi-truong-tu-thuc-tphcm/">x</a></p>')).toContain('href="/hoc-phi/"');
  });
  it('khuôn bài đặt nó ở cuối thân bài', () => {
    const b = dungBaiViet({ title: 'Ngày đầu lớp 6', slug: 'bai-thu', content: '<p>Nội dung</p>', danhMuc: { slug: 'thcs', label: 'THCS' } });
    expect(b.mainHtml).toMatch(/Nội dung<\/p>[\s\S]*bv-xem-them--tiep[\s\S]*href="\/trung-hoc-co-so\/"[\s\S]*<\/div>/);
  });
});
