/**
 * Mục "xem tiếp" cho các trang con của mục Giới thiệu (21/12/2026), dùng với <XemTiep muc={...} />.
 * Bổ sung cho bảng của 8 trang menu (menu-xem-tiep.ts): ở đây là các trang con chưa có trong bảng đó.
 * Chữ mô tả cắt từ tiêu đề, mô tả sẵn có của chính trang đích; ảnh là ảnh thật của trường trong public/images.
 */
import { MUC_XEM_TIEP, type MucXemTiep } from './menu-xem-tiep';

export const MUC_CON = {
  hocBong: { href: '/hoc-bong', ten: 'Học bổng & ưu đãi học phí', mo: '9 chính sách: mức giảm, điều kiện, hạn chót và cách cộng dồn.', anh: '/images/trang/le-tong-ket-vinh-danh-hoc-sinh-720.webp' },
  doiNgu: { href: '/doi-ngu', ten: 'Ban lãnh đạo & đội ngũ', mo: 'Ban Lãnh Đạo, giáo viên chủ nhiệm, bộ môn, bản ngữ và các phòng ban.', anh: '/images/trang/gioi-thieu/tap-the-thay-co-800.webp' },
  tamLy: { href: '/tamlyhocduong', ten: 'Tâm lý học đường', mo: 'Phòng tham vấn và kênh chia sẻ ẩn danh cho học sinh.', anh: '/images/tam-ly-hoc-duong/phong-tam-ly-sinh-hoat-vong-tron.webp' },
  vanBan: { href: '/van-ban', ten: 'Văn bản đã ban hành', mo: 'Số hiệu, ngày, cơ quan ban hành, kèm bản PDF để tải về.', anh: '/images/co-so/go-vap-640.webp' },
  congKhai: { href: '/cong-khai', ten: 'Công khai thông tin', mo: 'Thông tin công khai theo Thông tư 09/2024/TT-BGDĐT.', anh: '/images/co-so/binh-tan-640.webp' },
  amNhac: { href: '/am-nhac', ten: 'Âm nhạc Việt Anh', mo: 'Ca khúc truyền thống, sáng tác của thầy cô. Nghe trực tuyến và tải về miễn phí.', anh: '/images/trang/hinh-anh/khai-giang-2025-hat-cung-co-400.webp' },
  congCu: { href: '/cong-cu/', ten: 'Trạm Tiện Ích', mo: 'Tính điểm vào lớp 10, điểm trung bình, chi phí năm học.', anh: '/images/trang/hinh-anh/hoi-sach-hoc-sinh-doc-sach-400.webp' },
} satisfies Record<string, MucXemTiep>;

const M = MUC_XEM_TIEP;
const C = MUC_CON;

/**
 * Mỗi trang trỏ sang 4 trang khác: trang gần ý nhất đứng đầu, luôn có ít nhất một trang chuyển đổi
 * (học phí, tuyển sinh), và chia để trang con nào cũng nhận lượt trỏ từ trang khác.
 */
export const XEM_TIEP_HOC_PHI: MucXemTiep[] = [C.hocBong, M.tuyenSinh, M.chuongTrinh, C.doiNgu];
export const XEM_TIEP_HOC_BONG: MucXemTiep[] = [M.hocPhi, M.tuyenSinh, M.thanhTich, C.tamLy];
export const XEM_TIEP_DOI_NGU: MucXemTiep[] = [M.gioiThieu, M.chuongTrinh, C.tamLy, M.hocPhi];
export const XEM_TIEP_TAM_LY: MucXemTiep[] = [C.doiNgu, M.noiTru, M.danhGia, M.tuyenSinh];
export const XEM_TIEP_VAN_BAN: MucXemTiep[] = [C.congKhai, M.gioiThieu, M.hocPhi, M.lienHe];
export const XEM_TIEP_CONG_KHAI: MucXemTiep[] = [C.vanBan, M.hocPhi, C.hocBong, C.doiNgu];
export const XEM_TIEP_AM_NHAC: MucXemTiep[] = [M.hinhAnh, C.congCu, M.gioiThieu, M.tuyenSinh];
export const XEM_TIEP_CONG_CU: MucXemTiep[] = [C.amNhac, M.blog, M.hocPhi, M.tuyenSinh];
