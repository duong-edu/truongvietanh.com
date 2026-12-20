/**
 * Ảnh riêng của /hinh-anh/ (20/12/2026), cắt sẵn đúng khung hiện. Tệp ở public/images/trang/hinh-anh/<ten>-<rộng>.webp.
 * Phần lớn lấy từ album thật trên photos.truongvietanh.com: "album" là mã album FotoOwl để ô ảnh mở đúng album gốc.
 * Ảnh từ thư mục Drive "Hình ảnh Background" của trường (ảnh chụp chuyên nghiệp, không gắn album) không có "album":
 * ô đó mở kho album ngay trên trang, lọc sẵn theo chủ đề "chon" (mã ở chu-de.ts). Chú thích ảnh Drive không ghi
 * cơ sở, ngày hay tên địa danh.
 * Bản gọn 20/12/2026 (SUA2, ảnh nhỏ vừa khung):
 *   doc: khung 4:5, tệp -400 (400×500) cho cả máy tính và điện thoại;
 *   ngang: khung 3:2, tệp -600 (600×400); ô ngang hiện ở màn đầu điện thoại (dt) có thêm bản vuông -520 (520×520).
 */
export const THU_MUC = '/images/trang/hinh-anh/';

export type AnhKham = {
  ten: string;
  album?: number;
  chon?: string;
  kieu: 'doc' | 'ngang';
  dt?: boolean;
  alt: string;
  chuThich: string;
};

/** Màn đầu: 10 ảnh, 10 sự kiện khác nhau. 5 ảnh đầu là hàng trên, 5 ảnh sau là hàng dưới (điện thoại: 2 cột).
 *  Ảnh đầu tiên (ngang, lớn nhất màn đầu máy tính) là ảnh LCP máy tính: tải trước, ưu tiên cao.
 *  Điện thoại: cột trái đưa ảnh khai giảng (dọc, lớn hơn) lên trên bằng CSS order; nó là ảnh LCP điện thoại, tải trước. */
export const ANH_DAU: AnhKham[] = [
  {
    ten: 'tiet-steame-hoc-sinh-cuoi', album: 166265, kieu: 'ngang', dt: true,
    alt: 'Học sinh tiểu học cười tươi khoe ống giấy tự trang trí trong tiết học STEAME',
    chuThich: 'Tiết học STEAME · 27/08/2025',
  },
  {
    ten: 'khai-giang-2026-be-gai-cam-co', album: 353848, kieu: 'doc', dt: true,
    alt: 'Nữ sinh tiểu học Việt Anh cầm cờ đỏ sao vàng trong lễ khai giảng năm học 2026–2027 ở cơ sở Gò Vấp',
    chuThich: 'Khai giảng 2026–2027 · Gò Vấp',
  },
  {
    ten: 'trung-thu-binh-tan-long-den-ong-sao', album: 365321, kieu: 'doc',
    alt: 'Học sinh cầm lồng đèn ông sao tự làm trong ngày hội Trung thu 2026 ở cơ sở Bình Tân',
    chuThich: 'Trung thu 2026 · Bình Tân',
  },
  {
    ten: 'hoi-xuan-hai-be-mac-ao-dai', album: 226010, kieu: 'ngang',
    alt: 'Hai bé gái mặc áo dài tạo dáng trước tiểu cảnh nhang đỏ ở Hội xuân Việt Anh Gò Vấp 2026',
    chuThich: 'Hội xuân 2026 · Gò Vấp',
  },
  {
    ten: 'da-ngoai-happy-farm-vay-tay', album: 343387, kieu: 'doc',
    alt: 'Học sinh tiểu học mặc áo bà ba, quàng khăn rằn, vẫy tay trong chuyến dã ngoại Happy Farm',
    chuThich: 'Dã ngoại Happy Farm · 14/08/2026',
  },
  {
    ten: 'tong-ket-hai-ban-thi-tham', album: 160046, kieu: 'ngang', dt: true,
    alt: 'Hai nữ sinh tiểu học thì thầm với nhau trong lễ tổng kết năm học 2024–2025',
    chuThich: 'Lễ tổng kết 2024–2025',
  },
  {
    ten: 'olympic-2026-nu-sinh-ban-cung', album: 242155, kieu: 'doc', dt: true,
    alt: 'Nữ sinh giương cung bắn tên ở hội thao Olympic Việt Anh 2026',
    chuThich: 'Olympic Việt Anh 2026',
  },
  {
    /* Drive "Hình ảnh Background" #8 (DSC05499) */
    ten: 'gio-hoc-tieu-hoc-ca-lop-gio-tay', chon: 'trong-lop', kieu: 'ngang',
    alt: 'Cả lớp tiểu học Việt Anh hào hứng giơ tay phát biểu trong giờ học',
    chuThich: 'Một giờ học ở lớp tiểu học',
  },
  {
    ten: 'hoi-sach-hoc-sinh-doc-sach', album: 360987, kieu: 'doc',
    alt: 'Học sinh ngồi chăm chú đọc sách ở Ngày hội sách 2026, cơ sở Gò Vấp',
    chuThich: 'Ngày hội sách 2026 · Gò Vấp',
  },
  {
    ten: 'giao-luu-nan-hua-singapore', album: 389334, kieu: 'ngang',
    alt: 'Học sinh Việt Anh trong buổi giao lưu với học sinh Trường Nan Hua, Singapore',
    chuThich: 'Giao lưu Nan Hua (Singapore) · 09/11/2026',
  },
];

/** Ảnh cho từng chủ đề (hàng ô nhỏ lọc kho album): một tệp -400 (400×300, 4:3). */
export type AnhChuDe = { ma: string; ten: string; alt: string };
export const ANH_CHU_DE: AnhChuDe[] = [
  {
    ma: 'khai-giang', ten: 'khai-giang-2025-hat-cung-co',
    alt: 'Học sinh tiểu học mặc đồng phục vàng xanh vẫy cờ đỏ sao vàng, hát trên sân khấu lễ khai giảng năm học 2025–2026 ở cơ sở Gò Vấp',
  },
  {
    ma: 'da-ngoai', ten: 'da-ngoai-van-lai-vien-ho-boi',
    alt: 'Học sinh tiểu học nằm phao vàng, té nước ở hồ bơi trong chuyến dã ngoại Vân Lại Viên',
  },
  {
    ma: 'le-hoi', ten: 'ngay-nha-giao-hoc-sinh-vo-tay-don-thay',
    alt: 'Học sinh xếp hàng vỗ tay chào đón thầy cô trong lễ kỷ niệm Ngày Nhà giáo Việt Nam 20/11/2026 ở cơ sở Gò Vấp',
  },
  {
    ma: 'the-thao', ten: 'clb-bong-da-hai-ban-om-nhau',
    alt: 'Hai học sinh câu lạc bộ bóng đá THCS – THPT ôm nhau giữa trận trên sân cỏ',
  },
  {
    ma: 'trong-lop', ten: 'phong-steame-hoc-sinh-lam-do-thu-cong',
    alt: 'Ba học sinh tiểu học làm đồ thủ công bên bàn gỗ trong phòng STEAME có tủ trưng bày sản phẩm',
  },
];

/** Khoảnh khắc nổi bật: ô ảnh lớn của hàng "nổi bật + danh sách". Drive "Hình ảnh Background" #11 (HBĐ 2), ảnh flycam.
 *  Hiện trên trang: 16:9, tệp -1280 và -640. Tệp -1600 (1600×840) chỉ dùng làm ảnh chia sẻ (og:image). */
export const ANH_NOI_BAT = {
  ten: 'chuyen-di-bien-dao-hoc-sinh-tren-cau-tau',
  chon: 'da-ngoai',
  og: [1600, 840] as [number, number],
  alt: 'Ảnh chụp từ trên cao: học sinh Việt Anh xếp hàng dài trên cầu tàu gỗ giữa biển xanh, phía sau là hòn đảo phủ rừng',
};
