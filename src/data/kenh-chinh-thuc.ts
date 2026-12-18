// Kênh mạng xã hội CHÍNH THỨC (danh sách do chủ trường gửi 18/12/2026).
// Chỉ thêm link do nhà trường xác nhận. Đã từng dẫn nhầm sang Instagram của người khác: đừng tự tìm, đừng đoán.
// url = '' nghĩa là đã có kênh nhưng chưa có link xác nhận → không hiện trên web cho tới khi điền.
export type NenTang = 'facebook' | 'youtube' | 'instagram' | 'tiktok' | 'zalo';
export type Kenh = { nenTang: NenTang; ten: string; url: string; nhom: NhomKenh; chinh?: boolean };
export type NhomKenh = 'Trường Việt Anh' | 'Mầm non Việt Anh' | 'Trường cùng chủ đầu tư' | 'Nhà sáng lập';

export const KENH: Kenh[] = [
  { nhom: 'Trường Việt Anh', nenTang: 'facebook', ten: 'Trường Việt Anh', url: 'https://www.facebook.com/truongvietanhhcm', chinh: true },
  { nhom: 'Trường Việt Anh', nenTang: 'youtube', ten: 'Trường Việt Anh', url: 'https://www.youtube.com/@truongvietanhhcm', chinh: true },
  { nhom: 'Trường Việt Anh', nenTang: 'tiktok', ten: 'Trường Việt Anh', url: '', chinh: true },
  { nhom: 'Trường Việt Anh', nenTang: 'instagram', ten: 'truongvietanh.hcm', url: 'https://www.instagram.com/truongvietanh.hcm', chinh: true },
  { nhom: 'Trường Việt Anh', nenTang: 'zalo', ten: 'Trường Việt Anh', url: 'https://zalo.me/1678310120468101523', chinh: true },
  { nhom: 'Trường Việt Anh', nenTang: 'youtube', ten: '5 phút học giỏi', url: '' },
  { nhom: 'Mầm non Việt Anh', nenTang: 'facebook', ten: 'Mầm non Việt Anh', url: 'https://www.facebook.com/mamnonVietAnh' },
  { nhom: 'Trường cùng chủ đầu tư', nenTang: 'facebook', ten: 'Trường Mầm non Nhân Lễ', url: 'https://www.facebook.com/truongmamnonnhanle' },
  { nhom: 'Trường cùng chủ đầu tư', nenTang: 'facebook', ten: 'Trường Mầm non và Tiểu học Thái Sơn', url: '' },
  { nhom: 'Trường cùng chủ đầu tư', nenTang: 'zalo', ten: 'Trường Mầm non và Tiểu học Thái Sơn', url: '' },
  { nhom: 'Nhà sáng lập', nenTang: 'facebook', ten: 'Nguyễn Mạnh Dương', url: 'https://www.facebook.com/nguyenmanhduong1101' },
];

export const KENH_CO_LINK = KENH.filter((k) => k.url);
/** Kênh chính của trường: biểu tượng ở chân trang. */
export const KENH_CHINH = KENH_CO_LINK.filter((k) => k.chinh);
/** sameAs của Trường Việt Anh (Organization): chỉ hồ sơ của chính trường, không gồm Zalo OA, trường khác hay nhà sáng lập. */
export const SAME_AS_TRUONG = KENH_CHINH.filter((k) => k.nenTang !== 'zalo').map((k) => k.url);

export const TEN_NEN_TANG: Record<NenTang, string> = { facebook: 'Facebook', youtube: 'YouTube', instagram: 'Instagram', tiktok: 'TikTok', zalo: 'Zalo OA' };
