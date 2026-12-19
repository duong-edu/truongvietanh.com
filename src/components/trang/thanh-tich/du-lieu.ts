/**
 * Dữ liệu vinh danh năm học 2025–2026 cho /thanh-tich-hoc-tap/ (dựng lại trang theo khung menu mới, 20/12/2026).
 * Tên, lớp, giải, điểm chép nguyên từ bản trang cũ (bảng tổng kết khen thưởng của nhà trường, cập nhật 5/2026).
 * Con số 120 là "giải thưởng các loại" (schoolFacts.awards, trang chủ ghi giống vậy). 4 + 48 + 64 = 116 giải theo cấp
 * = 86 giải của khối THCS–THPT (BANG_GIAI) + 30 giải của khối Tiểu học; 4 giải còn lại thuộc loại khác, nguồn không
 * chia nhỏ. Vì vậy trang luôn ghi "120 giải thưởng các loại, trong đó có…", đừng ghi "120 học sinh".
 * Lớp ghi theo năm học 2025–2026 (bản cũ viết "K2526/11A2"), nhiều em nay đã lên lớp hoặc tốt nghiệp.
 * Chỉ 15 em có ảnh chân dung đã chuẩn hoá (360×360, nền xám sáng) ở images/vinh-danh-2025-2026/std/.
 * Trang chủ (src/components/homepage/StudentSlider.astro) chép lại một phần: sửa ở đây thì sửa cả ở đó.
 */
import { schoolFacts } from '../../../data/school-facts';

export const ANH_HS = 'https://media.truongvietanh.com/images/vinh-danh-2025-2026/std/';
export const ANH_LE_TONG_KET = 'https://media.truongvietanh.com/images/hoc-bong/champions-le-tong-ket.webp';

/** Mỗi em có ảnh xuất hiện MỘT lần, giải cao nhất đứng đầu, các giải khác ghi kèm. */
export type GuongMat = { anh: string; ten: string; lop: string; giai: string; mon?: string; them?: string };
export const GUONG_MAT: GuongMat[] = [
  { anh: 'huynh-hiep-tuan-khai', ten: 'Huỳnh Hiệp Tuấn Khải', lop: '11A2', giai: 'Giải Ba Quốc gia', mon: 'IOE Tiếng Anh' },
  { anh: 'nguyen-tri-cuong', ten: 'Nguyễn Trí Cường', lop: '11B1', giai: 'Khuyến khích Quốc gia', mon: 'IOE Tiếng Anh', them: 'Giải Nhất Thành phố · IELTS 7.5' },
  { anh: 'nguyen-quincey', ten: 'Nguyễn Quincey', lop: '7A3', giai: 'Khuyến khích Quốc gia', mon: 'IOE Tiếng Anh', them: 'Giải Nhất Thành phố' },
  { anh: 'nguyen-tri-dung', ten: 'Nguyễn Trí Dũng', lop: '12C1', giai: 'IELTS 8.0', them: 'Giải Nhì Thành phố, IOE Tiếng Anh' },
  { anh: 'tran-tu-nhi', ten: 'Trần Tú Nhi', lop: '12C1', giai: 'IELTS 7.5', them: 'Giải Nhì Thành phố, IOE Tiếng Anh' },
  { anh: 'luong-do-mai-phuong', ten: 'Lương Đỗ Mai Phương', lop: '12A1', giai: 'IELTS 7.5' },
  { anh: 'pham-vu-bao-tran', ten: 'Phạm Vũ Bảo Trân', lop: '12A2', giai: 'Giải Nhì Thành phố', mon: 'Học sinh giỏi Sinh học' },
  { anh: 'thieu-phuc-nguyen-dan', ten: 'Thiều Phúc Nguyên Đan', lop: '12C2', giai: 'IELTS 7.0' },
  { anh: 'ngo-duc-tan', ten: 'Ngô Đức Tấn', lop: '12B2', giai: 'IELTS 7.0' },
  { anh: 'pham-quoc-vinh', ten: 'Phạm Quốc Vinh', lop: '12A2', giai: 'IELTS 7.0' },
  { anh: 'tran-thi-nhu-y', ten: 'Trần Thị Như Ý', lop: '12C1', giai: 'Hoa tiêu xuất sắc', them: 'IELTS 6.0' },
  { anh: 'nguyen-dinh-thien-chinh', ten: 'Nguyễn Định Thiên Chinh', lop: '12A3', giai: 'Hoa tiêu xuất sắc', them: 'Khuyến khích Thành phố, IOE Tiếng Anh' },
  { anh: 'tran-thanh-dat', ten: 'Trần Thành Đạt', lop: '9A2', giai: 'Hoa tiêu xuất sắc', them: 'Giải Ba Thành phố, IOE Tiếng Anh' },
  { anh: 'vo-tuyet-linh', ten: 'Võ Tuyết Linh', lop: '12A3', giai: 'Nét Cọ Vàng, giải Nhất', mon: 'Việt Anh Voice' },
  { anh: 'duong-nguyen-bao-tu', ten: 'Dương Nguyễn Bảo Tú', lop: '10A1', giai: 'Nét Cọ Vàng, giải Ba', mon: 'Việt Anh Voice' },
];

/** Bốn giải cấp Quốc gia, cả bốn ở IOE Tiếng Anh. */
export const GIAI_QUOC_GIA = [
  { hang: 'Giải Ba', ten: 'Huỳnh Hiệp Tuấn Khải', lop: '11A2' },
  { hang: 'Giải Ba', ten: 'Tạ Khôi Nguyên', lop: '10A2' },
  { hang: 'Khuyến khích', ten: 'Nguyễn Trí Cường', lop: '11B1' },
  { hang: 'Khuyến khích', ten: 'Nguyễn Quincey', lop: '7A3' },
];

/** Chín giải Nhất, Nhì cấp Thành phố. */
export const GIAI_THANH_PHO = [
  { hang: 'Giải Nhất', ten: 'Nguyễn Trí Cường', lop: '11B1', mon: 'IOE Tiếng Anh' },
  { hang: 'Giải Nhất', ten: 'Nguyễn Quincey', lop: '7A3', mon: 'IOE Tiếng Anh' },
  { hang: 'Giải Nhất', ten: 'Phùng Ngọc Thảo Nguyên', lop: '6A2', mon: 'IOE Tiếng Anh' },
  { hang: 'Giải Nhì', ten: 'Nguyễn Mỹ Thiên Hương', lop: '12C1', mon: 'Violympic Toán' },
  { hang: 'Giải Nhì', ten: 'Phạm Vũ Bảo Trân', lop: '12A2', mon: 'Học sinh giỏi Sinh học' },
  { hang: 'Giải Nhì', ten: 'Lê Hương Chi', lop: '7A2', mon: 'IOE Tiếng Anh' },
  { hang: 'Giải Nhì', ten: 'Stolbov Vũ Tim', lop: '8A1', mon: 'IOE Tiếng Anh' },
  { hang: 'Giải Nhì', ten: 'Nguyễn Trí Dũng', lop: '12C1', mon: 'IOE Tiếng Anh' },
  { hang: 'Giải Nhì', ten: 'Trần Tú Nhi', lop: '12C1', mon: 'IOE Tiếng Anh' },
];

/** Khối THCS–THPT: số giải theo thứ hạng, cột [Phường, Thành phố, Quốc gia, Tổng]. */
export const BANG_GIAI = [
  { hang: 'Giải Nhất', so: [4, 3, 0, 7] },
  { hang: 'Giải Nhì', so: [6, 6, 0, 12] },
  { hang: 'Giải Ba', so: [13, 21, 2, 36] },
  { hang: 'Khuyến khích', so: [21, 8, 2, 31] },
];

/** 21 học sinh THPT đạt IELTS 6.0+, xếp theo điểm, trong mỗi bậc giữ thứ tự bảng cũ. */
export const IELTS: { diem: string; hs: [string, string][] }[] = [
  { diem: '8.0', hs: [['Nguyễn Trí Dũng', '12C1'], ['Đào Khánh An', '11A1']] },
  { diem: '7.5', hs: [['Lương Đỗ Mai Phương', '12A1'], ['Nguyễn Trí Cường', '11B1'], ['Trần Tú Nhi', '12C1']] },
  { diem: '7.0', hs: [['Thiều Phúc Nguyên Đan', '12C2'], ['Ngô Đức Tấn', '12B2'], ['Phạm Quốc Vinh', '12A2']] },
  { diem: '6.5', hs: [['Nguyễn Trường Giang', '12A2'], ['Võ Trương Minh Thư', '12A2'], ['Phạm Vũ Cát Tường', '12A1'], ['Đinh Thị Như Ngọc', '12A2']] },
  {
    diem: '6.0',
    hs: [
      ['Trần Thành Huy', '12C2'], ['Nguyễn Thành Trí', '12A1'], ['Trần Thị Như Ý', '12C1'], ['Phan Hữu Lộc', '12A2'],
      ['Trần Đình Phi', '12A2'], ['Nguyễn Trần Tiến Thành', '12A2'], ['Nguyễn Thị Ánh Hồng', '12B2'], ['Nguyễn Hoàng Hải', '12B2'],
      ['Nguyễn Hồng Quân', '12B1'],
    ],
  },
];

/** Hạng mục tuyên dương ngoài giải học thuật. */
export const TUYEN_DUONG = [
  { so: '14', ten: 'Hoa tiêu xuất sắc', mo: 'Học sinh nổi bật cả học tập, rèn luyện và đóng góp cho lớp, cho trường.' },
  { so: '22', ten: 'Đôi bạn cùng tiến', mo: 'Các cặp, nhóm học sinh hỗ trợ nhau cùng tiến bộ trong học tập và rèn luyện.' },
  { so: '31', ten: 'Học sinh tiến bộ', mo: 'Các em có chuyển biến rõ rệt về thái độ, kết quả học tập, kỹ năng giao tiếp trong năm.' },
  { so: '8', ten: 'giải Việt Anh Voice', mo: 'Cuộc thi nội bộ Nét Cọ Vàng và Ngòi Bút Vàng, vinh danh năng khiếu mỹ thuật và viết lách.' },
];

export const HOA_TIEU: [string, string][] = [
  ['Trần Thị Như Ý', '12C1'], ['Nguyễn Tuệ Anh', '11A1'], ['Trần Hoàng Giang', '11A1'], ['Nguyễn Thị Lan Quỳnh', '12C1'],
  ['Nguyễn Định Thiên Chinh', '12A3'], ['Huỳnh Hà Nam Anh', '12A3'], ['Nguyễn Ngọc Thùy Giang', '8A3'], ['Phùng Bảo Ngọc', '11A3'],
  ['Nguyễn Phan Tường Anh', '11B2'], ['Phạm Nguyễn Ngọc Thảo', '11A2'], ['Trần Vũ Ngọc Minh', '11B2'], ['Diệp Ánh Ngân', '11A2'],
  ['Tạ Khôi Nguyên', '10A2'], ['Trần Thành Đạt', '9A2'],
];

/**
 * Hỏi đáp: câu trả lời viết bằng HTML (có thể có link), schema FAQPage dùng đúng chữ đó sau khi bỏ thẻ,
 * nên chữ trên trang và chữ trong schema luôn khớp nhau.
 */
export const HOI_DAP = [
  {
    q: 'Năm học 2025–2026, học sinh Trường Việt Anh đạt bao nhiêu giải thưởng?',
    a: 'Theo bảng tổng kết khen thưởng của nhà trường, năm học 2025–2026 học sinh Trường Việt Anh đạt 120 giải thưởng các loại, trong đó có 4 giải cấp Quốc gia, 48 giải cấp Thành phố và 64 giải cấp Phường. Riêng khối THCS–THPT có 7 giải Nhất, 12 giải Nhì, 36 giải Ba và 31 giải Khuyến khích.',
  },
  {
    q: '4 học sinh đạt giải cấp Quốc gia năm học 2025–2026 là ai?',
    a: 'Cả 4 em đạt giải ở cuộc thi IOE Tiếng Anh: Huỳnh Hiệp Tuấn Khải (lớp 11A2) và Tạ Khôi Nguyên (lớp 10A2) đạt giải Ba, Nguyễn Trí Cường (lớp 11B1) và Nguyễn Quincey (lớp 7A3) đạt giải Khuyến khích.',
  },
  {
    q: 'Năm học 2025–2026 có bao nhiêu học sinh đạt IELTS từ 6.0 trở lên?',
    a: '21 học sinh THPT đạt IELTS từ 6.0 trở lên. Trong đó 2 em đạt 8.0 (Nguyễn Trí Dũng, lớp 12C1 và Đào Khánh An, lớp 11A1), 3 em đạt 7.5, 3 em đạt 7.0, 4 em đạt 6.5 và 9 em đạt 6.0.',
  },
  {
    q: 'Ngoài giải học thuật, Trường Việt Anh còn khen thưởng những hạng mục nào?',
    a: 'Năm học 2025–2026, ngoài giải các cuộc thi học thuật, nhà trường còn vinh danh 14 Hoa tiêu xuất sắc (học sinh tiêu biểu toàn diện), 22 Đôi bạn cùng tiến, 31 Học sinh tiến bộ và 8 giải Việt Anh Voice (Nét Cọ Vàng và Ngòi Bút Vàng).',
  },
  {
    q: 'Trường Việt Anh có bao nhiêu cơ sở?',
    a: schoolFacts.coSoDayDu.replace('2 cơ sở chính thức tại TP.HCM', '<a href="/co-so/">2 cơ sở chính thức tại TP.HCM</a>'),
  },
  {
    q: 'Làm sao để xem hồ sơ thành tích chi tiết?',
    a: 'Anh chị để lại họ tên và số điện thoại ở <a href="#dang-ky">mục đăng ký</a> trên trang này, hoặc gọi <a href="tel:0916961409">0916 961 409</a>. Đội ngũ tư vấn liên hệ trong 24 giờ và sắp xếp buổi gặp Hội đồng nhà trường để xem hồ sơ thành tích chi tiết của từng em.',
  },
];

/** Chữ thuần (bỏ thẻ HTML) cho schema. */
export const chuThuan = (html: string) => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

/**
 * Giữ các cụm hai tiếng trên cùng một dòng ở thẻ hẹp trên điện thoại ("Thành / phố", "Sinh / học" trông vỡ chữ).
 * Chỉ dùng cho chữ hiển thị trong thẻ và danh sách, không dùng cho hỏi đáp (chữ đó phải khớp schema).
 */
const CUM = ['IOE Tiếng Anh', 'Violympic Toán', 'Thành phố', 'Quốc gia', 'Tiếng Anh', 'Sinh học', 'Học sinh', 'Khuyến khích', 'Việt Anh', 'Hoa tiêu', 'xuất sắc', 'Cọ Vàng', 'Giải Nhất', 'Giải Nhì', 'Giải Ba', 'giải Nhất', 'giải Ba'];
export const giuCum = (s: string) =>
  CUM.reduce((t, c) => t.split(c).join(c.replace(/ /g, '\u00a0')), s).split('Lớp ').join('Lớp\u00a0');

/**
 * Dòng phụ nhiều phần ("Lớp 11B1 · IOE Tiếng Anh"): trả về từng phần để in thành các span trong khối .tt2-noi.
 * Thẻ hẹp thì xuống dòng giữa các phần, dấu chấm giữa không đứng đầu dòng (xem .tt2-noi ở trang).
 */
export const tachPhan = (...phan: (string | undefined)[]) =>
  phan.flatMap((p) => (p ? p.split(' · ') : [])).map(giuCum);
