/**
 * Dữ liệu dùng chung cho trang /danh-gia-cua-phu-huynh (dựng lại 20/12/2026, bản "bức tường gương mặt").
 * Lời kể lấy nguyên từ src/data/testimonials-video.ts; thông tin YouTube thật ở ./video-youtube.ts.
 * Ảnh ở public/images/trang/danh-gia/: "ke-*" là khung hình cắt từ chính video của người kể (kênh YouTube của trường),
 * "doc-*" là bìa dọc 9:16 của video ngắn, còn lại là ảnh sự kiện có phụ huynh trong thư viện ảnh của trường
 * (photos.truongvietanh.com, ghi số album và số ảnh ở chú thích từng chỗ dùng).
 */
import { videoTestimonials, type VideoTestimonial } from '../../../data/testimonials-video';
import { VIDEO_YOUTUBE, gioPhut, gioPhutDoc } from './video-youtube';

export const ANH = '/images/trang/danh-gia';
/** Ảnh màn đầu (LCP): ô đầu tiên của hàng đầu trên tường gương mặt. Trang truyền đúng hai đường dẫn này cho KhungTrang để tải trước. */
export const ANH_DAU_LON = `${ANH}/co-va-tro-gio-tieng-anh-gioi-thieu-ban-than-960.webp`;
export const ANH_DAU_NHO = `${ANH}/co-va-tro-gio-tieng-anh-gioi-thieu-ban-than-640.webp`;

const viHoa = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "Chị Hà — phụ huynh Trần Thanh Ngọc, lớp 9A1" → tên + vai (dữ liệu gốc dùng dấu gạch dài để nối). */
export const tachTen = (s: string) => {
  const i = s.indexOf(' — ');
  if (i > 0) return { ten: s.slice(0, i), vai: viHoa(s.slice(i + 3)) };
  const j = s.indexOf(', ');
  if (j > 0) return { ten: s.slice(0, j), vai: viHoa(s.slice(j + 2)) };
  return { ten: s, vai: '' };
};

/** "Phụ huynh học sinh lớp 3 — cơ sở Gò Vấp — chia sẻ sau 2 năm học tại trường" → "Chia sẻ sau 2 năm học tại trường." */
export const hoanCanh = (s: string) => {
  const i = s.toLowerCase().indexOf('chia sẻ');
  const c = (i >= 0 ? s.slice(i) : s).replace(/\s+—\s+/g, ', ').trim();
  return viHoa(c).replace(/\.?$/, '.');
};

/** Chương trình theo cấp học, để mỗi lời kể dẫn sang trang cấp học của nó. */
export const CAP = [
  { ma: 'mam-non', ten: 'Mầm non', href: '/mam-non/', link: 'Chương trình Mầm non' },
  { ma: 'tieu-hoc', ten: 'Tiểu học', href: '/tieu-hoc/', link: 'Chương trình Tiểu học' },
  { ma: 'thcs', ten: 'THCS', href: '/thcs/', link: 'Chương trình THCS' },
  { ma: 'thpt', ten: 'THPT', href: '/thpt/', link: 'Chương trình THPT' },
] as const;

/** Khung hình gương mặt người kể (4:5, 360×450) cắt từ chính video, dùng cho tường gương mặt và ảnh nhỏ cạnh lời trích. */
export const MAT: Record<string, string> = {
  '8WWQIIqQggk': 'ke-anh-quoc-long-phu-huynh',
  'cZ6S_3MG1Vo': 'ke-chi-quynh-phu-huynh-lop-7',
  '6zWXFhwB31I': 'ke-chi-ha-phu-huynh-lop-9a1',
  'wqYxSOZMIAE': 'ke-hoc-sinh-lop-10a1-noi-tru',
  'b9eNSFUDd98': 'ke-anh-cong-phu-huynh-lop-1a3',
  'BuQfL59zdWQ': 'ke-chi-my-quyen-phu-huynh',
  'PRRvvFHp7Ho': 'ke-anh-thanh-nhan-phu-huynh-lop-3a3',
  'uK3LeaodCvU': 'ke-phu-huynh-lop-4-binh-tan',
  '3jwB87z-Keg': 'ke-chi-mai-phu-huynh-lop-3',
  'Qcney88rB2c': 'ke-chi-kim-trinh-phu-huynh-lop-3a',
  'SkK8dwMCfx4': 'ke-chi-dao-phu-huynh-lop-7',
  '5T8j_k5VCW4': 'ke-anh-trung-thanh-phu-huynh-lop-11',
  'NAYd7sM0d-8': 'ke-hoc-sinh-lop-12b2-noi-tru',
};
export const matCua = (id: string) => (MAT[id] ? `${ANH}/${MAT[id]}-360.webp` : undefined);

export type LoiKe = VideoTestimonial & {
  ten: string;
  vai: string;
  luc: string;
  doc: boolean;
  gio: string;
  gioDoc: string;
  cap: (typeof CAP)[number] | undefined;
  nhanPhat: string;
};

/** Một lời kể kèm thông tin đã tách sẵn để hiển thị. */
export const loiKe = (stt: number): LoiKe => {
  const v = videoTestimonials.find((x) => x.stt === stt);
  if (!v) throw new Error(`Không có lời kể số ${stt}`);
  return moRong(v);
};

export const moRong = (v: VideoTestimonial): LoiKe => {
  const yt = VIDEO_YOUTUBE[v.videoId];
  const { ten, vai } = tachTen(v.name);
  const gioDoc = yt ? gioPhutDoc(yt.thoiLuong) : '';
  return {
    ...v,
    ten,
    vai,
    luc: hoanCanh(v.context),
    doc: Boolean(yt?.doc),
    gio: yt ? gioPhut(yt.thoiLuong) : '',
    gioDoc,
    cap: CAP.find((c) => c.ma === v.level),
    nhanPhat: `Phát video ${ten} kể${gioDoc ? `, dài ${gioDoc}` : ''}`,
  };
};

export { videoTestimonials };
