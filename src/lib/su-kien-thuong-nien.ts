/**
 * Dựng phần "sự kiện đã diễn ra" của /su-kien từ album ảnh thật (src/data/fotoowl-albums.json).
 * Ngày và số lần tổ chức lấy theo album, nên chạy lại scripts/cap-nhat-album-fotoowl.mjs là trang tự mới.
 */
import type { FotoowlAlbum } from './fotoowl';

interface SuKienThuongNien {
  ten: string;
  moTa: string;
  khop: RegExp;
  lienKet?: { chu: string; href: string };
}

/** Xếp theo năm học: từ khai giảng tới hè. moTa chỉ nói điều đọc được từ album hoặc trang khác của trường. */
export const suKienThuongNien: SuKienThuongNien[] = [
  { ten: 'Lễ khai giảng', moTa: 'Mở đầu năm học ngày 5/9, mỗi cơ sở làm lễ riêng.', khop: /khai giảng năm học|khai giảng 20/i },
  { ten: 'Ngày hội Sách', moTa: 'Tháng 9, ở cả cơ sở Gò Vấp và Bình Tân.', khop: /ngày hội sách/i },
  { ten: 'Trung thu', moTa: 'Các cấp phổ thông và mầm non có chương trình riêng.', khop: /trung thu (vagv|20)|trung thu 20/i },
  { ten: 'Halloween', moTa: 'Cuối tháng 10, chương trình riêng ở từng cơ sở.', khop: /halloween/i },
  { ten: 'Một tiết làm thầy và lễ 20/11', moTa: 'Hoạt động dịp Ngày Nhà giáo Việt Nam của học sinh hai cơ sở.', khop: /tiết làm thầy|nhà giáo việt nam/i },
  { ten: 'Olympic Việt Anh', moTa: 'Từng cơ sở làm lễ ra quân trước ngày hội chính.', khop: /olympic/i },
  { ten: 'Hội xuân', moTa: 'Trước Tết. Cơ sở Bình Tân tổ chức cùng buổi họp phụ huynh.', khop: /hội xuân/i },
  { ten: 'Thi hùng biện tiếng Anh', moTa: 'English Speaking Contest cho tiểu học và English Contest cho THCS.', khop: /english (speaking )?contest/i },
  {
    ten: 'Ngày hội Lãnh đạo (Leadership Day)',
    moTa: 'Học sinh trình bày dự án của mình trước toàn trường, cha mẹ dự cùng con và họp phụ huynh cuối năm.',
    khop: /^(?!.*lion camp).*ngày hội lãnh đạo/i,
    lienKet: { chu: 'Nghe bài hát của ngày hội', href: '/am-nhac/leadership-day-song/' },
  },
  { ten: 'Lễ tổng kết năm học', moTa: 'Cuối tháng 5, khép lại năm học của các cấp phổ thông.', khop: /lễ tổng kết|tổng kết năm học 20\d\d ?- ?20\d\d \| trường|trường việt anh - tổng kết/i },
  {
    ten: 'Lễ Tri ân và Trưởng thành',
    moTa: 'Dành cho học sinh lớp 12 ra trường, tổ chức trong tháng 6.',
    khop: /lễ tri ân trưởng thành/i,
    lienKet: { chu: 'Nghe bài "Tạm Chia Tay"', href: '/am-nhac/tam-chia-tay-lop-12/' },
  },
  {
    ten: 'Trại hè Lion Camp',
    moTa: 'Sáu tuần hè cho học sinh lớp 1 đến lớp 12, nhận cả học sinh ngoài trường.',
    khop: /lion camp|khoá hè 2025 - va(gv|bt) tuần 1/i,
    lienKet: { chu: 'Xem chương trình trại hè', href: '/trai-he/' },
  },
];

const msNgay = (d: string | null) => {
  const m = d?.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  return m ? Date.UTC(+m[3], +m[2] - 1, +m[1]) : 0;
};

/** Mỗi sự kiện kèm album mới nhất và ngày của nó; sự kiện chưa có album nào thì bỏ. */
export function suKienCoAlbum(albums: FotoowlAlbum[]) {
  return suKienThuongNien.flatMap((s) => {
    const hop = albums.filter((a) => s.khop.test(a.name)).sort((a, b) => msNgay(b.date) - msNgay(a.date));
    return hop.length ? [{ ...s, ganNhat: hop[0].date!, album: hop[0].link, soAlbum: hop.length }] : [];
  });
}

/** Tên album do người chụp đặt: bỏ mã ngày ở đầu, đổi mã cơ sở thành tên. */
export function tenAlbumGon(name: string): string {
  return name
    .replace(/^G?20\d{4,6}\s*-\s*/, '')
    .replace(/\s*-?\s*20\d\d-\d\d-\d\d$/, '')
    .replace(/\bVAGV\b/g, 'Gò Vấp')
    .replace(/\bVABT\b/g, 'Bình Tân')
    .replace(/\bVAMN\b/g, 'Mầm non Việt Anh')
    .replace(/\s*\|\s*/g, ' - ')
    .trim();
}
