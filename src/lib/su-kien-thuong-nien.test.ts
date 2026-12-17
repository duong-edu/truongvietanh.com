import { describe, expect, it } from 'vitest';
import { albumDaChup } from './fotoowl';
import { suKienCoAlbum, suKienThuongNien, tenAlbumGon } from './su-kien-thuong-nien';

describe('sự kiện thường niên dựng từ album ảnh', () => {
  it('sự kiện nào cũng có album thật, lấy đúng lần gần nhất', () => {
    const ds = suKienCoAlbum(albumDaChup);
    expect(ds.map((s) => s.ten)).toEqual(suKienThuongNien.map((s) => s.ten));
    const thu = suKienCoAlbum([
      { id: 1, name: 'Lễ Tổng Kết năm học 2024 - 2025', date: '24/05/2025', link: 'cu', cover: null },
      { id: 2, name: 'Lễ Tổng Kết năm học 2025 - 2026', date: '23/05/2026', link: 'moi', cover: null },
    ]);
    expect(thu).toHaveLength(1);
    expect(thu[0]).toMatchObject({ ganNhat: '23/05/2026', album: 'moi', soAlbum: 2 });
  });

  it('gọn tên album: bỏ mã ngày, đổi mã cơ sở', () => {
    expect(tenAlbumGon('20251024 - VABT - Halloween Việt Anh')).toBe('Bình Tân - Halloween Việt Anh');
    expect(tenAlbumGon('VAGV | Ngày Hội sách - 2026')).toBe('Gò Vấp - Ngày Hội sách - 2026');
  });
});
