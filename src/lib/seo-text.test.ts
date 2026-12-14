import { describe, expect, it } from 'vitest';
import { clampMetaDescription, clampTitle } from './seo-text';

describe('clampTitle', () => {
  it('giữ nguyên title đã đạt chuẩn ≤ 65 ký tự', () => {
    const t = 'Trường Mầm Non Việt Anh TP.HCM | Song Ngữ Cho Trẻ 1–6 Tuổi';
    expect(clampTitle(t)).toBe(t);
  });

  it('bỏ hậu tố thương hiệu ở cuối nếu giúp title gọn trong 65 ký tự', () => {
    const t = 'Chọn Trường THCS 2026: Cẩm Nang Toàn Diện Cho Ba/Mẹ | Trường Việt Anh';
    const out = clampTitle(t);
    expect(out).toBe('Chọn Trường THCS 2026: Cẩm Nang Toàn Diện Cho Ba/Mẹ');
    expect(out.length).toBeLessThanOrEqual(65);
  });

  it('cắt theo ranh giới từ khi lõi vẫn dài hơn 65 ký tự (bài blog CMS)', () => {
    const t = 'Cả nước dùng chung một bộ sách giáo khoa từ 2026: 7 điều phụ huynh nhất định phải biết';
    const out = clampTitle(t);
    expect(out.length).toBeLessThanOrEqual(65);
    expect(out).not.toMatch(/[\s:,\-–—|]$/);
    expect(out).toContain('sách giáo khoa từ 2026');
  });
});

describe('clampMetaDescription', () => {
  it('giữ nguyên description ≤ 160 ký tự', () => {
    const d = 'Trường Mầm Non Việt Anh (1–6 tuổi) tại TP.HCM: học qua chơi có chủ đích, không nhồi ép, giàu ngôn ngữ và cá nhân hóa.';
    expect(clampMetaDescription(d)).toBe(d);
  });

  it('ưu tiên dừng ở cuối câu hoàn chỉnh khi trong khoảng 100..160 ký tự', () => {
    const d = 'Trường Việt Anh công bố chính sách sử dụng AI cho năm học 2026–2027: AI không chấm điểm học sinh, thang 5 mức A0–A4 cho bài tập. Dữ liệu học sinh không đưa ra công cụ ngoài danh mục.';
    const out = clampMetaDescription(d);
    expect(out.length).toBeLessThanOrEqual(160);
    expect(out.endsWith('.')).toBe(true);
  });

  it('cắt theo ranh giới từ và thêm dấu … khi không có dấu chấm phù hợp', () => {
    const d = 'Phòng Tâm lý học đường Trường Việt Anh — P.407 cơ sở An Hội Tây và A.504B cơ sở Bình Tân: tham vấn cá nhân, tham vấn nhóm, check-in cảm xúc, nhắn tin qua fanpage và chia sẻ ẩn danh cho học sinh.';
    const out = clampMetaDescription(d);
    expect(out.length).toBeLessThanOrEqual(160);
    expect(out.endsWith('…')).toBe(true);
  });
});
