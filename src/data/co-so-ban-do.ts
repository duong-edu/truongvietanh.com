// Sáu trường hiện ở khối bản đồ trang chủ. Địa chỉ, điện thoại, cấp học khớp src/data/cong-khai.ts (nhomCoSo).
// Toạ độ lấy từ trang Google Maps của chính từng trường (tra 17/12/2026).
// `maps`: chữ tìm trên Google Maps, đã thử 17/12/2026: cả sáu ra đúng trang của từng trường.
// `nhom` không hiện trên trang (chủ site bỏ 17/12/2026), chỉ để dữ liệu cho máy tìm kiếm lấy đúng hai cơ sở chính thức: giữ đúng ba nhóm anh Dương chốt 03/11/2026, đừng gộp thành "6 cơ sở của Trường Việt Anh".
export type VungBanDo = 'hcm' | 'tn' | 'ag';
export type CoSoBanDo = {
  ma: string; ten: string; goi: string; nhom: string; vung: VungBanDo; diaChi: string; dienThoai: string;
  cap: string[]; href: string; hen: string; maps: string; alt: string; lat: number; lng: number;
};

export const vungBanDo: { ma: VungBanDo; ten: string; tinh: string }[] = [
  { ma: 'hcm', ten: 'TP.HCM', tinh: 'Thành phố Hồ Chí Minh' },
  { ma: 'tn', ten: 'Tây Ninh', tinh: 'Tỉnh Tây Ninh' },
  { ma: 'ag', ten: 'An Giang', tinh: 'Tỉnh An Giang' },
];

export const coSoBanDo: CoSoBanDo[] = [
  { ma: 'go-vap', ten: 'Trường Liên Cấp Việt Anh Gò Vấp', goi: 'Việt Anh Gò Vấp', nhom: 'Cơ sở chính thức', vung: 'hcm', diaChi: '160/72 Phan Huy Ích, Phường An Hội Tây, TP.HCM', dienThoai: '0916 961 409', cap: ['Tiểu học', 'THCS', 'THPT', 'Nội trú'], href: '/co-so/lien-cap-go-vap', hen: '/tuyen-sinh/tham-quan-truong/#form-section', maps: 'Trường Việt Anh, 160/72 Phan Huy Ích, Gò Vấp', alt: 'Lối vào và toà nhà mái vòm vàng của Trường Việt Anh Gò Vấp', lat: 10.831815, lng: 106.6378918 },
  { ma: 'binh-tan', ten: 'Trường Liên Cấp Việt Anh Bình Tân', goi: 'Việt Anh Bình Tân', nhom: 'Cơ sở chính thức', vung: 'hcm', diaChi: 'Số 7 Đường 38A, Phường Tân Tạo, TP.HCM', dienThoai: '0916 961 409', cap: ['Tiểu học', 'THCS', 'THPT', 'Nội trú'], href: '/co-so/lien-cap-binh-tan', hen: '/tuyen-sinh/tham-quan-truong/#form-section', maps: 'Trường Việt Anh, 7 Đường 38A, Bình Tân', alt: 'Mặt tiền toà nhà Trường Việt Anh Bình Tân', lat: 10.7537199, lng: 106.6046052 },
  { ma: 'mam-non', ten: 'Trường Mầm non Việt Anh Gò Vấp', goi: 'Mầm non Việt Anh', nhom: 'Cùng chủ đầu tư', vung: 'hcm', diaChi: '573 Lê Đức Thọ, Phường An Hội Đông, TP.HCM', dienThoai: '0774 588 988', cap: ['Mầm non'], href: '/co-so/mam-non-go-vap', hen: '/tuyen-sinh/mam-non/tham-quan-truong/#form-section', maps: 'Trường Mầm non Việt Anh, 573 Lê Đức Thọ', alt: 'Sân chơi có cầu trượt, xích đu và nhà cát của Trường Mầm non Việt Anh Gò Vấp', lat: 10.8469012, lng: 106.6696126 },
  { ma: 'nhan-le', ten: 'Trường Mầm non Nhân Lễ', goi: 'Mầm non Nhân Lễ', nhom: 'Cùng chủ đầu tư', vung: 'tn', diaChi: '22 Đường D2, Khu Dân cư Long Hậu, Cần Giuộc, Tây Ninh', dienThoai: '0902 095 956', cap: ['Mầm non'], href: '/co-so/mam-non-nhan-le', hen: '/co-so/mam-non-nhan-le/#tham-quan', maps: 'Trường Mầm non Nhân Lễ, Long Hậu, Cần Giuộc', alt: 'Cổng Trường Mầm non Nhân Lễ ở Cần Giuộc, Tây Ninh', lat: 10.6278476, lng: 106.7260508 },
  { ma: 'thai-son', ten: 'Trường Mầm non và Tiểu học Thái Sơn', goi: 'Thái Sơn', nhom: 'Cùng chủ đầu tư', vung: 'tn', diaChi: 'Khu Dân cư Thái Sơn, Long Hậu, Cần Giuộc, Tây Ninh', dienThoai: '0902 095 956', cap: ['Mầm non', 'Tiểu học'], href: '/co-so/thai-son', hen: '/co-so/thai-son/#tham-quan', maps: 'Trường Mầm non Thái Sơn, Long Hậu, Cần Giuộc', alt: 'Cổng Trường Tiểu học Thái Sơn ở Long Hậu, Cần Giuộc', lat: 10.635648, lng: 106.700751 },
  { ma: 'mekong', ten: 'Trường Mầm non và Tiểu học Mekong Xanh', goi: 'Mekong Xanh', nhom: 'Do Trường Việt Anh vận hành', vung: 'ag', diaChi: 'Lô E7, Khu đô thị Tây Bắc, Rạch Giá, An Giang', dienThoai: '0346 455 455', cap: ['Mầm non', 'Tiểu học'], href: '/co-so/mekong-xanh', hen: '/co-so/mekong-xanh/#tham-quan', maps: 'Trường Mekong Xanh, Rạch Giá', alt: 'Toà nhà Trường Mekong Xanh ở Rạch Giá', lat: 10.0117419, lng: 105.0703231 },
];
