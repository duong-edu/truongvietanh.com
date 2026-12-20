import { describe, expect, it } from 'vitest';
import { cauCongTru, demNguoc, cauCuuChuong, mmss, chiPhiNamHoc, diemCaNam, diemHocKy, diemLop10, gioDiNgu, mocVaoLop } from '../../../public/js/cong-cu-tinh.js';
import { CONG_CU, ganCongCu, veCongCu } from './ve.mjs';

describe('phép tính công cụ', () => {
  it('mốc vào lớp theo năm sinh', () => {
    expect(mocVaoLop('2021')?.map((m) => m.nam)).toEqual([2027, 2032, 2036, 2038]);
    expect(mocVaoLop('')).toBeNull();
  });

  it('điểm trung bình môn theo hệ số 1, 2, 3', () => {
    expect(diemHocKy('8 7,5 9', '8', '8,5')).toBe(8.3);
    expect(diemHocKy('8 11', '8', '8')).toBeNull();
    expect(diemCaNam('7', '8')).toBe(7.7);
  });

  it('điểm xét tuyển lớp 10 cộng ba môn và ưu tiên', () => {
    expect(diemLop10('7.25', '6.5', '8', '1')).toBe(22.75);
    expect(diemLop10('7', '', '8', '')).toBeNull();
  });

  it('chi phí cộng theo tháng, năm và mức tăng', () => {
    const c = chiPhiNamHoc({ hocPhi: '5000000', an: '1000000', xe: '', soThang: '9', khac: '2000000', soNam: '2', tang: '10' });
    expect(c?.motNam).toBe(56_000_000);
    expect(c?.tong).toBe(117_600_000);
    expect(chiPhiNamHoc({})).toBeNull();
  });

  it('giờ đi ngủ tính lùi qua nửa đêm', () => {
    expect(gioDiNgu('6-12', '06:00')).toMatchObject({ som: '18:00', muon: '21:00' });
    expect(gioDiNgu('6-12', '')).toBeNull();
  });
});

describe('công cụ cho học sinh và trẻ em', () => {
  it('cộng trừ không vượt phạm vi, không ra số âm', () => {
    for (const r of [0, 0.3, 0.6, 0.999]) {
      const q = cauCongTru('20', () => r);
      expect(q.dap).toBeGreaterThanOrEqual(0);
      expect(q.dap).toBeLessThanOrEqual(20);
    }
  });

  it('đếm ngược theo ngày lịch và chia bài theo tuần', () => {
    const nay = new Date(2026, 11, 21, 23, 0);
    expect(demNguoc('2026-12-31', '', nay)).toMatchObject({ ngay: 10, tuan: 1, le: 3, moiTuan: null });
    expect(demNguoc('2027-01-18', '30', nay)?.moiTuan).toBe(10);
    expect(demNguoc('2026-01-01', '', nay)).toBeNull();
  });

  it('câu cửu chương đúng bảng đã chọn, đồng hồ hiện phút giây', () => {
    expect(cauCuuChuong('7', () => 0.5)).toEqual({ a: 7, b: 6, dap: 42 });
    expect(cauCuuChuong('0', () => 0.999)).toEqual({ a: 9, b: 10, dap: 90 });
    expect(mmss(1500)).toBe('25:00');
  });
});

describe('gắn công cụ vào bài', () => {
  it('đoạn chỉ có link công cụ thành khối công cụ', () => {
    const ra = ganCongCu('<p>Đầu bài.</p><p><a href="https://truongvietanh.com/cong-cu/gio-di-ngu/">Tính giờ ngủ</a></p>', 'x');
    expect(ra).toContain('data-cong-cu="gio-di-ngu"');
    expect(ra).not.toContain('Tính giờ ngủ');
  });

  it('link nằm giữa câu và mã lạ thì giữ nguyên', () => {
    const html = '<p>Xem <a href="/cong-cu/vao-lop/">công cụ</a> này.</p><p><a href="/cong-cu/khong-co/">x</a></p>';
    expect(ganCongCu(html, 'x')).toBe(html);
  });

  it('bài trong danh sách gắn sẵn có công cụ ở cuối, không gắn đôi', () => {
    expect(ganCongCu('<p>a</p>', 'cach-tinh-diem-tuyen-sinh-lop-10')).toContain('data-cong-cu="diem-lop-10"');
    const ra = ganCongCu('<p><a href="/cong-cu/diem-lop-10/">Tính điểm</a></p>', 'cach-tinh-diem-tuyen-sinh-lop-10');
    expect(ra.match(/data-cong-cu=/g)).toHaveLength(1);
  });

  it('mọi công cụ dựng được và có đủ giải thích', () => {
    for (const c of CONG_CU) {
      expect(veCongCu(c.id)).toContain(`data-cong-cu="${c.id}"`);
      expect(c.giaiThich.join(' ').split(/\s+/).length).toBeGreaterThan(110);
      expect(JSON.stringify(c)).not.toContain('\u2014');
    }
  });
});
