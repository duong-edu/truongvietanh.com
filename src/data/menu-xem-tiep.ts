/**
 * Bảng "Ba mẹ thường xem tiếp" cho 8 trang menu chính (20/12/2026). Mỗi trang trỏ sang 4 trang khác, chia để
 * trang nào cũng nhận lượt trỏ từ vài trang khác (không dồn hết về một trang), và luôn có ít nhất một trang
 * chuyển đổi (học phí, tham quan, tuyển sinh). Ảnh là ảnh thật của trường, bản nhỏ (≤ 800px).
 */
export type MucXemTiep = { href: string; ten: string; mo: string; anh: string };

const M = {
  gioiThieu: { href: '/gioi-thieu/', ten: 'Giới thiệu Trường Việt Anh', mo: 'Thành lập năm 2011, 2 cơ sở chính thức tại Gò Vấp và Bình Tân.', anh: '/images/co-so/go-vap-640.webp' },
  thanhTich: { href: '/thanh-tich-hoc-tap/', ten: 'Thành tích học sinh', mo: 'Kết quả IELTS và các giải thưởng của học sinh Việt Anh.', anh: '/images/steame/ca-lop-khoe-san-pham-800.webp' },
  danhGia: { href: '/danh-gia-cua-phu-huynh/', ten: 'Phụ huynh nói gì', mo: 'Video và chia sẻ thật của phụ huynh, học sinh.', anh: '/images/steame/lam-viec-nhom-800.webp' },
  chuongTrinh: { href: '/chuong-trinh/', ten: 'Chương trình 4 cấp học', mo: 'Từ mầm non đến lớp 12, tiếng Anh học liền mạch.', anh: '/images/cap-hoc/tieu-hoc-480.webp' },
  tuyenSinh: { href: '/tuyen-sinh/', ten: 'Tuyển sinh 2026–2027', mo: 'Quy trình 4 bước, hồ sơ và đầu vào từng cấp.', anh: '/images/cap-hoc/mam-non-480.webp' },
  blog: { href: '/blog/', ten: 'Blog phụ huynh', mo: 'Chọn trường, chuyển cấp, học tiếng Anh cho con.', anh: '/images/cap-hoc/thcs-480.webp' },
  hinhAnh: { href: '/hinh-anh/', ten: 'Hình ảnh trường', mo: 'Album sự kiện, lớp học và hoạt động của học sinh.', anh: '/images/steame/phong-ten-lua-giay-800.webp' },
  lienHe: { href: '/lien-he/', ten: 'Liên hệ', mo: 'Hotline, Zalo, địa chỉ 2 cơ sở và giờ làm việc.', anh: '/images/co-so/binh-tan-640.webp' },
  hocPhi: { href: '/hoc-phi/', ten: 'Học phí 2026–2027', mo: 'Bảng học phí công khai cho từng khối lớp.', anh: '/images/cap-hoc/thpt-480.webp' },
  thamQuan: { href: '/tuyen-sinh/tham-quan-truong/', ten: 'Đặt lịch tham quan', mo: 'Thứ 2 – Thứ 7, 07:00 – 19:00, có người dẫn đi xem lớp.', anh: 'https://media.truongvietanh.com/images/phu-huynh-05.webp' },
  noiTru: { href: '/noi-tru/', ten: 'Nội trú từ lớp 6', mo: 'Sinh hoạt, chi phí và an toàn ở khu nội trú.', anh: 'https://media.truongvietanh.com/images/thuyet-trinh-08.webp' },
} satisfies Record<string, MucXemTiep>;

// Không đặt thẻ "Đặt lịch tham quan" ở đây: ngay dưới khối này là dải vàng đặt lịch (DatLichCuoi), hai lời mời liền nhau là thừa.
export const XEM_TIEP = {
  'gioi-thieu': [M.chuongTrinh, M.thanhTich, M.danhGia, M.hocPhi],
  'thanh-tich-hoc-tap': [M.chuongTrinh, M.danhGia, M.tuyenSinh, M.hinhAnh],
  'danh-gia-cua-phu-huynh': [M.hinhAnh, M.thanhTich, M.tuyenSinh, M.hocPhi],
  'chuong-trinh': [M.tuyenSinh, M.hocPhi, M.noiTru, M.blog],
  'tuyen-sinh': [M.hocPhi, M.chuongTrinh, M.noiTru, M.lienHe],
  blog: [M.tuyenSinh, M.chuongTrinh, M.danhGia, M.gioiThieu],
  'hinh-anh': [M.gioiThieu, M.danhGia, M.blog, M.thanhTich],
  'lien-he': [M.tuyenSinh, M.gioiThieu, M.hinhAnh, M.blog],
} satisfies Record<string, MucXemTiep[]>;

export const MUC_XEM_TIEP = M;
