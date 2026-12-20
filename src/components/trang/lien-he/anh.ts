/**
 * Ảnh thật của trường dùng trên trang Liên hệ (dựng lại 20/12/2026; bản gọn cùng ngày: ảnh nhỏ 200–600px, chỉ dải ảnh
 * sảnh ở màn đầu là ảnh lớn). Ảnh mới nằm ở /images/trang/lien-he/, lấy từ album photos.truongvietanh.com (số album, số
 * ảnh ghi cạnh từng ảnh) và thư mục Drive "Hình ảnh Background" của trường (ảnh chụp chuyên nghiệp; chú thích ảnh Drive
 * không ghi cơ sở, không ghi ngày). Ảnh nhỏ của 2 cơ sở chính và các trường khác cắt từ /images/co-so/ (cùng ảnh với bản
 * đồ trang chủ, chân trang và JSON-LD).
 * Trang đọc DUNG_TREN_TRANG để thẻ "Ba mẹ thường xem tiếp" không lặp lại ảnh đã có trên trang.
 */
export type Anh = { src: string; alt: string; width: number; height: number; srcset?: string };

const T = '/images/trang/lien-he';
/** Hai cỡ 400w, 600w của cùng một ảnh (src là bản 600) */
const haiCo = (ten: string) => ({ src: `${T}/${ten}-600.webp`, srcset: `${T}/${ten}-400.webp 400w, ${T}/${ten}-600.webp 600w` });

/** Màn đầu (ảnh lớn duy nhất của trang): thầy cô và linh vật sư tử vẫy tay chào ở cửa trường, ngày khai giảng
 *  Foundation Việt Anh Bình Tân 03/08/2026 (album 337353, ảnh #11). Dải ảnh máy tính cắt ngang 3,53:1 (bỏ bớt trần, giữ
 *  trọn đầu sư tử và gương mặt mọi người, nửa người trở lên); điện thoại cắt 16:9 nhóm thầy cô bên phải. src (1200×800,
 *  trọn khung) làm ảnh chia sẻ. Thay ảnh sảnh 20/12/2026 sau góp ý: chữ biển hiệu chạy sau tiêu đề, ảnh không có người. */
export const ANH_DAU = {
  src: `${T}/thay-co-vay-chao-cua-truong-binh-tan-1200.webp`,
  bang: `${T}/thay-co-vay-chao-cua-truong-binh-tan-bang-nguoi-1620.webp`,
  bangDt: `${T}/thay-co-vay-chao-cua-truong-binh-tan-bang-dt-780.webp`,
  alt: 'Thầy cô Trường Việt Anh Bình Tân và linh vật sư tử đứng ở cửa trường vẫy tay chào ngày khai giảng',
  width: 1200,
  height: 800,
  bangWidth: 1620,
  bangHeight: 459,
  bangDtWidth: 780,
  bangDtHeight: 440,
};

/** Ảnh nhỏ 4:3 cạnh tên từng cơ sở chính và từng trường khác (theo mã trong src/data/co-so-ban-do.ts) */
export const ANH_THU: Record<string, string> = {
  'go-vap': `${T}/co-so-go-vap-thu-240.webp`,
  'binh-tan': `${T}/co-so-binh-tan-thu-240.webp`,
  'mam-non': `${T}/truong-mam-non-viet-anh-thu-200.webp`,
  'nhan-le': `${T}/truong-mam-non-nhan-le-thu-200.webp`,
  'thai-son': `${T}/truong-thai-son-thu-200.webp`,
  mekong: `${T}/truong-mekong-xanh-thu-200.webp`,
};

/** "Khi đến thăm trường": ba cảnh ba mẹ sẽ gặp trong buổi tham quan */
export const ANH_THAM: (Anh & { tieuDe: string; nguon: string })[] = [
  {
    // Drive "Hình ảnh Background", ảnh #14 MV0A2680 (ảnh sảnh chủ trường chọn cho trang này; không ghi cơ sở, không ghi ngày).
    // Cắt phần quầy tiếp đón bên phải, chỉ còn mép dưới biển chữ.
    src: `${T}/sanh-quay-tiep-don-600.webp`,
    srcset: `${T}/sanh-quay-tiep-don-400.webp 400w, ${T}/sanh-quay-tiep-don-600.webp 600w`,
    alt: 'Quầy tiếp đón ở sảnh Trường Việt Anh với bàn ghế cho phụ huynh, tủ sách và bảng tuyên dương học sinh',
    width: 600,
    height: 400,
    tieuDe: 'Quầy tiếp đón',
    nguon: 'Sảnh trường, nơi ba mẹ được đón khi đến',
  },
  {
    // Album 337356 "Foundation Việt Anh Gò Vấp" 03/08/2026, ảnh #48
    ...haiCo('lop-hoc-co-giao-ao-dai-vang-go-vap'),
    alt: 'Cô giáo mặc áo dài vàng giảng bài, học sinh tiểu học ngồi theo bàn và giơ tay phát biểu',
    width: 600,
    height: 400,
    tieuDe: 'Lớp đang học',
    nguon: 'Lớp tiểu học, cơ sở Gò Vấp, 08/2026',
  },
  {
    // Drive "Hình ảnh Background", ảnh #15 MV0A2730 (không ghi cơ sở, không ghi ngày)
    ...haiCo('phong-hoc-tu-do-goc-trung-bay'),
    alt: 'Phòng học sáng đèn với bàn ghế gỗ, tủ đồ của học sinh và bảng trưng bày bài làm trên tường',
    width: 600,
    height: 400,
    tieuDe: 'Xem cơ sở vật chất',
    nguon: 'Phòng học, tủ đồ và góc trưng bày bài làm',
  },
  {
    // Album 359098 "VABT | Họp Phụ huynh đầu năm học 2026-27" 12/09/2026, ảnh #14
    ...haiCo('co-giao-gap-phu-huynh-binh-tan'),
    alt: 'Cô giáo mặc áo dài trắng mỉm cười nói chuyện với phụ huynh và học sinh trong lớp học',
    width: 600,
    height: 400,
    tieuDe: 'Gặp gỡ giáo viên',
    nguon: 'Họp phụ huynh đầu năm, cơ sở Bình Tân, 09/2026',
  },
];

/** Lời hẹn cuối trang: Foundation Việt Anh Gò Vấp 03/08/2026 (album 337356, ảnh #2) */
export const ANH_HEN: Anh = {
  ...haiCo('hoc-sinh-buoc-vao-truong-go-vap'),
  alt: 'Nữ sinh Trường Việt Anh Gò Vấp mỉm cười bước vào trường qua cổng bóng bay vàng xanh ngày đầu năm học',
  width: 600,
  height: 400,
};

/** Mọi ảnh mới đã có trên trang (ảnh gốc /images/co-so/ trang tự thêm) */
export const DUNG_TREN_TRANG: string[] = [
  ANH_DAU.src,
  ANH_DAU.bang,
  ANH_DAU.bangDt,
  ...Object.values(ANH_THU),
  ...ANH_THAM.map((a) => a.src),
  ANH_HEN.src,
];
