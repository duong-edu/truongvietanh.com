/**
 * Trang đích quảng cáo ẩn khỏi Google (AEO #11, 16–17/12/2026).
 *
 * Người vào các trang này từ quảng cáo, Zalo, email; trên Google chúng gần như không có khách và
 * tranh chỗ với trang chính. Trang vẫn mở được, form, UTM và funnel_code giữ nguyên.
 * Thẻ là "noindex, follow"; trang tự rơi khỏi sitemap (src/lib/sitemap-prune.mjs).
 *
 * Thêm trang mới vào quảng cáo thì thêm một dòng vào đây. Muốn mở lại cho Google: xoá dòng đó.
 */

/** Trang dùng layout chung: layout tự đọc danh sách này qua anKhoiGoogle(). */
export const LANDING_AN_GOOGLE = new Set<string>([
  // Giới thiệu thương hiệu, sự kiện, cuộc thi (trang chính: /gioi-thieu, /su-kien)
  '/brand-story',
  '/future-ready-challenge',
  '/leadership-day',
  '/ngay-mo-cua',
  '/ngay-mo-cua-binh-tan',
  '/ngay-mo-cua-go-vap',
  '/ngay-mo-cua-thai-son',
  '/open-day',
  // Cấp học theo từng cơ sở (trang chính: /co-so/* và trang cấp học)
  '/mam-non-thai-son',
  '/thcs-binh-tan',
  '/thcs-go-vap',
  '/thpt-go-vap',
  '/tieu-hoc-binh-tan',
  '/tieu-hoc-go-vap',
  '/tieu-hoc-thai-son-long-hau',
  // Đăng ký tư vấn theo kênh (trang chính: /tu-van)
  '/tu-van-chuyen-gia',
  '/tu-van-online',
  '/tu-van-video-call',
  '/tu-van-zalo',
  // Tuyển sinh theo cấp và địa điểm, khác nhau mỗi tên cấp, tên quận (trang chính: /tuyen-sinh/*)
  '/tuyen-sinh-binh-tan',
  '/tuyen-sinh-govap',
  '/tuyen-sinh-mam-non-can-giuoc',
  '/tuyen-sinh-mam-non-rach-gia',
  '/tuyen-sinh-mam-non-tieu-hoc',
  '/tuyen-sinh-mam-non-tieu-hoc-go-vap',
  '/tuyen-sinh-thcs-thpt',
  '/tuyen-sinh-thcs-thpt-binh-tan',
  '/tuyen-sinh-thcs-thpt-go-vap',
  '/tuyen-sinh-thpt-govap',
  // Trại hè 2026 theo cấp và cơ sở (trang chính: /trai-he)
  '/test-nang-luc-trai-he',
  '/trai-he-thcs-binh-tan',
  '/trai-he-thcs-go-vap',
  '/trai-he-thpt-binh-tan',
  '/trai-he-thpt-go-vap',
  '/trai-he-tieu-hoc',
  '/trai-he-tieu-hoc-binh-tan',
  '/trai-he-tieu-hoc-can-giuoc',
  '/trai-he-tieu-hoc-go-vap',
  '/trai-he-tieu-hoc-rach-gia',
  '/trai-he-tieu-hoc-thai-son-long-hau',
  '/tuyen-sinh/trai-he-thcs-binh-tan',
  '/tuyen-sinh/trai-he-thcs-go-vap',
  '/tuyen-sinh/trai-he-thpt-binh-tan',
  '/tuyen-sinh/trai-he-thpt-go-vap',
  '/tuyen-sinh/trai-he-tieu-hoc-binh-tan',
  '/tuyen-sinh/trai-he-tieu-hoc-can-giuoc',
  '/tuyen-sinh/trai-he-tieu-hoc-go-vap',
  '/tuyen-sinh/trai-he-viet-anh',
]);

/** Trang tự dựng <html>, không qua layout chung: thẻ noindex ghi ngay trong tệp trang. */
export const LANDING_TU_KHAI_NOINDEX = [
  '/tuyen-sinh/mam-non/cau-chuyen-phu-huynh',
  '/tuyen-sinh/mam-non/co-so',
  '/tuyen-sinh/mam-non/gioi-thieu',
  '/tuyen-sinh/mam-non/livestream',
  '/tuyen-sinh/mam-non/nhap-hoc-2026',
  '/tuyen-sinh/mam-non/so-sanh',
  '/tuyen-sinh/mam-non/tu-van',
  '/tuyen-sinh/thcs/lop-6/checklist-a',
  '/tuyen-sinh/thcs/lop-6/checklist-b',
  '/tuyen-sinh/thcs/lop-6/early-bird-a',
  '/tuyen-sinh/thcs/lop-6/early-bird-b',
  '/tuyen-sinh/thcs/lop-6/livestream-a',
  '/tuyen-sinh/thcs/lop-6/livestream-b',
  '/tuyen-sinh/thcs/lop-6/pain-point-a',
  '/tuyen-sinh/thcs/lop-6/pain-point-b',
  '/tuyen-sinh/thcs/lop-6/school-tour-a',
  '/tuyen-sinh/thcs/lop-6/school-tour-b',
];

export function anKhoiGoogle(canonicalUrl: string | undefined): boolean {
  if (!canonicalUrl) return false;
  try {
    return LANDING_AN_GOOGLE.has(new URL(canonicalUrl).pathname.replace(/\/+$/, ''));
  } catch {
    return false;
  }
}
