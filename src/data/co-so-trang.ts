// Nội dung riêng của sáu trang /co-so/* (khung chung: src/components/CampusPage.astro).
// Học phí và nội trú lấy từ hoc-phi.ts, không gõ lại số. Số liệu cơ sở vật chất Gò Vấp lấy từ cong-khai.ts.
// Ảnh chỉ dùng ảnh thật đúng cơ sở; cơ sở nào thiếu ảnh hay số liệu thì bỏ khối đó, không mượn của cơ sở khác.
import {
  HOC_PHI,
  LOP_THCS,
  LOP_THPT,
  LOP_TIEU_HOC,
  NOI_TRU_BINH_TAN,
  NOI_TRU_GO_VAP,
  khoangHocPhi,
} from './hoc-phi';
import { mnFacts } from './mam-non-govap-facts';
import { schoolFacts } from './school-facts';

const vnd = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const trieu = (n: number) => (n / 1_000_000).toFixed(1).replace('.', ',');
const khoang = (lops: string[]) => {
  const [a, b] = khoangHocPhi(lops);
  return `${trieu(a)}–${trieu(b)}`;
};
const HOC_PHI_THAP = Math.min(...HOC_PHI.map((h) => h.tien));
const HOC_PHI_CAO = Math.max(...HOC_PHI.map((h) => h.tien));
/** "2.000m²" → "2.000 m²", số và đơn vị không tách dòng. */
const cachM2 = (s: string) => s.replace(/(\d)\s*m²/g, '$1\u00a0m²');

export type MaCoSo = 'go-vap' | 'binh-tan' | 'mam-non' | 'nhan-le' | 'thai-son' | 'mekong';

/** Ảnh nhiều cỡ: `${goc}-${w}.webp` (và `.avif` cho các cỡ trong `avif`). */
export type BoAnh = { goc: string; co: number[]; avif?: number[]; rong: number; cao: number };
export type Anh = BoAnh & { alt: string; viTri?: string; viTriDt?: string };
export type ONhanh = { icon: string; nhan: string; gia: string; href: string };
export type Cap = { icon: string; ten: string; lop: string; phi?: string; href: string; xem: string };
export type Muc = { icon: string; ten: string; chu?: string };
export type Gap = { ten: string; chu: string | string[] };
/** `bia`: ảnh bìa riêng (16:9) khi khung hình YouTube bị khuất chữ hay mờ. */
export type Video = { yt: string; khung: 1 | 2 | 3; bia?: string; ten: string; vai: string; loi: string };
export type CauHoi = { q: string; a: string };
export type XemTiep = { href: string; ten: string; icon: string };
export type SoLon = { so: string; nhan: string };

export type DuLieuCoSo = {
  ma: MaCoSo;
  chinhThuc?: boolean;
  /** Tên ngắn trên breadcrumb. */
  tenNgan: string;
  mo: string;
  hero: Anh;
  o: ONhanh[];
  capTieuDe?: string;
  cap?: Cap[];
  capGhi?: { chu: string; href: string; lk: string };
  /** Một hàng nhỏ (chữ kèm biểu tượng) dưới thẻ cấp học, thay cho cả một khối riêng. */
  clb?: { ten: string; muc: Muc[] };
  capGap?: Gap;
  csvc?: {
    tieuDe: string;
    anh?: Anh;
    so?: SoLon[];
    /** Ô mục đứng cạnh ảnh. */
    muc?: Muc[];
    /** Ba ý ngang hàng, không ảnh, không ô. */
    y?: Muc[];
    gap?: Gap[];
    lk?: { href: string; chu: string };
  };
  dangKy: {
    tieuDe: string;
    mo: string;
    lop: { v: string; ten: string; doc?: string; gia?: [string, string][] }[];
    anh?: { goc: string; alt: string; viTri?: string };
  };
  video?: Video[];
  noiBat?: {
    tieuDe: string;
    so?: SoLon[];
    y?: Muc[];
    cau?: boolean;
    giaTri?: boolean;
    buoc?: { ten: string; chu: string }[];
    nam?: { nam: string; chu: string }[];
    gap?: Gap[];
    lk?: { href: string; chu: string };
  };
  khuVuc: string[];
  anhDiaChi?: { goc: string; co: number[]; alt: string; viTri?: string };
  hoi: CauHoi[];
  xemTiep: XemTiep[];
};

const TC = '/images/trang/trang-con';
const BON_CO = [800, 1280, 1920, 2560];
const AVIF = [1920, 2560];

/** Mười hai ô chọn lớp, mỗi ô kèm học phí hai năm (chỉ hai cơ sở chính thức). */
const LOP_1_12 = HOC_PHI.map((h, i) => ({
  v: `lop-${i + 1}`,
  ten: String(i + 1),
  doc: h.lop,
  gia: [
    ['Năm học 2026–2027', `${vnd(h.tien)}đ`],
    ['Năm học 2027–2028', `${vnd(h.tien2728)}đ`],
  ] as [string, string][],
}));
const TUOI = [
  { v: '2-tuoi', ten: '1–2 tuổi' },
  { v: '3-tuoi', ten: '3 tuổi' },
  { v: '4-tuoi', ten: '4 tuổi' },
  { v: '5-tuoi', ten: '5–6 tuổi' },
];
const MN_1_5 = [
  { v: 'mam-non', ten: 'Mầm non' },
  ...LOP_TIEU_HOC.map((l, i) => ({ v: `lop-${i + 1}`, ten: String(i + 1), doc: l })),
];

const capChinhThuc = (): Cap[] => [
  { icon: 'but', ten: 'Tiểu học', lop: 'Lớp 1–5 · Bán trú', phi: khoang(LOP_TIEU_HOC), href: '/tieu-hoc', xem: 'Xem tiểu học' },
  { icon: 'sach', ten: 'Trung học cơ sở', lop: 'Lớp 6–9 · Bán trú, nội trú', phi: khoang(LOP_THCS), href: '/thcs', xem: 'Xem THCS' },
  { icon: 'mu', ten: 'Trung học phổ thông', lop: 'Lớp 10–12 · Bán trú, nội trú', phi: khoang(LOP_THPT), href: '/thpt', xem: 'Xem THPT' },
];
const capGhiHocPhi = { chu: 'Học phí chưa gồm ăn uống và các khoản khác.', href: '/hoc-phi/#tong-chi-phi', lk: 'Xem đủ các khoản' };

/* Câu chữ lấy nguyên từ bản cũ của trang cơ sở (chỉ đổi gạch dài thành dấu phẩy). */
const CHU_TIENG_ANH = 'Học tiếng Anh với giáo viên bản ngữ theo phương pháp tích hợp nội dung và ngôn ngữ, để học sinh có phát âm chuẩn, có thói quen sử dụng tiếng Anh trong học tập và cuộc sống.';
const CHU_LEADER = [
  '16 kỹ năng thiết yếu được tích hợp có hệ thống vào từng tiết học, không phải môn học riêng lẻ.',
  'Phẩm chất lãnh đạo phát triển qua chương trình Leader in Me của FranklinCovey (Hoa Kỳ).',
  '7 Thói quen lãnh đạo hiệu quả được học sinh thực hành hằng ngày.',
];
const NAM_GIA_TRI_CHU = 'Tôn trọng, Trách nhiệm, Tài giỏi, Chính trực, Yêu thương.';

const gapBonLinhVuc: Gap = {
  ten: 'Bốn lĩnh vực rèn luyện',
  chu: [
    'Kiến thức: chương trình của Bộ GD&ĐT; tiếng Anh học với giáo viên bản ngữ.',
    'Kỹ năng lãnh đạo: 16 kỹ năng thiết yếu và Leader in Me, đưa vào từng tiết học.',
    `Phẩm chất: ${NAM_GIA_TRI_CHU}`,
    'Sức khoẻ: ăn tốt, uống tốt, nghỉ ngơi tốt, thể thao và niềm vui mỗi ngày.',
  ],
};
const gapPdr: Gap = {
  ten: 'Con tự đặt mục tiêu và trình bày (PDR)',
  chu: [
    'Lên kế hoạch: đầu năm học, con tự đặt mục tiêu ở bốn lĩnh vực, rồi chia thành việc làm từng tuần.',
    'Thực hiện: mỗi tuần con nhìn lại cùng bạn đồng hành. Mỗi tháng con chủ trì buổi trao đổi riêng với giáo viên chủ nhiệm.',
    'Trình bày: năm lần mỗi năm, con tự thuyết trình với phụ huynh về mục tiêu, việc đã làm và kết quả.',
  ],
};
const gapTiengAnh: Gap = {
  ten: 'Lộ trình tiếng Anh',
  chu: `Giáo viên bản ngữ từ lớp 1 đến lớp 12: từ Starters ở tiểu học đến IELTS ${schoolFacts.ielts} khi tốt nghiệp THPT, ${schoolFacts.ieltsWarranty.short}.`,
};
const CHUONG_TRINH = { href: '/chuong-trinh', chu: 'Chương trình học' };

/** Câu hỏi dùng chung cho hai cơ sở chính thức. */
const hoiChinhThuc = (ten: string, diaChi: string, noiTru: number): CauHoi[] => [
  { q: `Trường Việt Anh ${ten} ở đâu?`, a: `${diaChi}. Trường đón khách từ Thứ 2 đến Thứ 7, 07:00 – 19:00. Chủ Nhật vẫn tham quan được nếu hẹn trước.` },
  { q: `Cơ sở ${ten} dạy những cấp nào?`, a: 'Tiểu học, THCS và THPT, từ lớp 1 đến lớp 12. Học sinh học bán trú, từ lớp 6 có nội trú.' },
  { q: `Học phí ở cơ sở ${ten} bao nhiêu?`, a: `Năm học 2026–2027: tiểu học ${khoang(LOP_TIEU_HOC)} triệu, THCS ${khoang(LOP_THCS)} triệu, THPT ${khoang(LOP_THPT)} triệu mỗi năm. Học phí chưa gồm ăn uống và các khoản khác.` },
  { q: `Nội trú ở ${ten} thu bao nhiêu?`, a: `Tiền ở nội trú ${vnd(noiTru)} đồng mỗi tháng, chưa gồm tiền ăn. Trường nhận học sinh nội trú từ lớp 6.` },
  { q: 'Phụ huynh đến tham quan thế nào?', a: 'Đặt lịch qua form trên trang hoặc gọi 0916 961 409. Buổi tham quan miễn phí, không ràng buộc.' },
];

const ONHANH_CHINH_THUC = (noiTru: number): ONhanh[] => [
  { icon: 'mu', nhan: 'Học phí một năm từ', gia: `${trieu(HOC_PHI_THAP)} triệu`, href: '#cap-hoc' },
  { icon: 'giuong', nhan: 'Tiền ở nội trú một tháng', gia: `${vnd(noiTru)}đ`, href: '/noi-tru' },
  { icon: 'gio', nhan: 'Đón khách T2–T7', gia: '07:00–19:00', href: '#duong-den-truong' },
  { icon: 'goi', nhan: 'Gọi cho trường', gia: '0916 961 409', href: 'tel:0916961409' },
];
/** Bốn cơ sở còn lại: giờ này là giờ nghe điện thoại, chưa xác nhận là giờ đón khách. */
const O_GIO_GOI: ONhanh = { icon: 'gio', nhan: 'Gọi điện T2–T7', gia: '07:00–19:00', href: '#duong-den-truong' };
const hoiODau = (ten: string, diaChi: string): CauHoi => ({ q: `${ten} ở đâu?`, a: `${diaChi}. Nhà trường nghe điện thoại từ Thứ 2 đến Thứ 7, 07:00 – 19:00.` });

export const PRICE_RANGE_CHINH_THUC = `${vnd(HOC_PHI_THAP)} - ${vnd(HOC_PHI_CAO)} VND/năm (lớp 1–12, năm học 2026–2027)`;

export const coSoTrang: Record<MaCoSo, DuLieuCoSo> = {
  'go-vap': {
    ma: 'go-vap',
    chinhThuc: true,
    tenNgan: 'Việt Anh Gò Vấp',
    mo: 'Lớp 1–12, nội trú từ lớp 6. 160/72 Phan Huy Ích, Phường An Hội Tây, TP.HCM.',
    hero: {
      goc: `${TC}/co-so-go-vap-ca-truong`, co: BON_CO, avif: AVIF, rong: 2560, cao: 1485,
      alt: 'Học sinh Việt Anh Gò Vấp cùng giơ tay chào trong ngày tựu trường năm học 2026–2027',
      viTri: '50% 62%',
    },
    o: ONHANH_CHINH_THUC(NOI_TRU_GO_VAP),
    capTieuDe: 'Cấp học và học phí 2026–2027',
    cap: capChinhThuc(),
    capGhi: capGhiHocPhi,
    csvc: {
      tieuDe: 'Cơ sở vật chất ở Gò Vấp',
      anh: { goc: `${TC}/co-so-go-vap-nha-thi-dau`, co: [800, 1280], rong: 1280, cao: 794, alt: 'Học sinh chơi trò vận động trong nhà thi đấu của cơ sở Gò Vấp' },
      so: [
        { so: '2.150 m²', nhan: 'đất' },
        { so: '10.000 m²', nhan: 'sàn xây dựng' },
        { so: '22', nhan: 'phòng học' },
        { so: '7', nhan: 'phòng bộ môn' },
      ],
      gap: [
        { ten: 'Sân bãi', chu: 'Hai khu sân, mỗi khu khoảng 700 m²: sân bóng đá 5 người; nhà thi đấu 3 sân cầu lông dùng chung cho bóng rổ; phòng tập gym, sàn võ, bàn bóng bàn, phòng tập nhảy.' },
        { ten: 'Câu lạc bộ sau 16:15', chu: 'Thứ Hai đến Thứ Sáu: bóng đá, bóng rổ, bóng chuyền, cầu lông, Brazilian Jiu-Jitsu (BJJ), yoga.' },
        { ten: 'Phòng bộ môn và hỗ trợ', chu: 'Phòng bộ môn cho Lý, Hóa, Sinh, Công nghệ, Tin học, Ngoại ngữ, Âm nhạc, Mỹ thuật, STEM. Khối hỗ trợ có thư viện, phòng thiết bị, tư vấn học đường, Đoàn, Đội; khối hành chính có phòng y tế.' },
      ],
      lk: { href: '/cong-khai', chu: 'Thông tin công khai' },
    },
    dangKy: {
      tieuDe: 'Con sắp vào lớp mấy?',
      mo: 'Tư vấn viên liên hệ trong 24 giờ để hẹn buổi tham quan miễn phí.',
      lop: LOP_1_12,
      // Sát mép phải: ô lớp mở ra làm khung ảnh cao và hẹp lại, cô giáo đứng bên phải vẫn còn nguyên.
      anh: { goc: `${TC}/co-so-go-vap-lop-hoc`, alt: 'Cô giáo mặc áo dài vàng trong giờ học ở cơ sở Gò Vấp', viTri: '100% 50%' },
    },
    video: [
      { yt: '3jwB87z-Keg', khung: 2, ten: 'Chị Mai', vai: 'Mẹ học sinh lớp 3', loi: 'Sau 2 năm, con thay đổi rõ rệt cả về học tập và kỹ năng.' },
      { yt: '6zWXFhwB31I', khung: 2, ten: 'Chị Hà', vai: 'Phụ huynh học sinh lớp 9', loi: 'Điều quan trọng nhất là con đi học mỗi ngày đều cảm thấy hạnh phúc.' },
      { yt: '5T8j_k5VCW4', khung: 2, ten: 'Anh Lê Trung Thành', vai: 'Phụ huynh học sinh lớp 11', loi: 'Gia đình chọn trường vì môi trường giúp con phát triển toàn diện.' },
    ],
    noiBat: {
      tieuDe: 'Kết quả và đội ngũ',
      so: [
        { so: '100%', nhan: 'đỗ tốt nghiệp THPT năm 2025 và 2026' },
        { so: 'Top 15', nhan: 'toàn cầu cho Trường Việt Anh, cuộc thi Leader in Me 2023' },
        { so: '75', nhan: 'giáo viên năm học 2025–2026, trong đó 5 người nước ngoài' },
      ],
      cau: true,
      gap: [gapBonLinhVuc, gapPdr, gapTiengAnh],
      lk: CHUONG_TRINH,
    },
    khuVuc: ['Gò Vấp', 'Quận 12', 'Tân Bình', 'Bình Thạnh'],
    hoi: hoiChinhThuc('Gò Vấp', '160/72 Phan Huy Ích, Phường An Hội Tây, TP.HCM', NOI_TRU_GO_VAP),
    xemTiep: [
      { href: '/tuyen-sinh-lien-cap-go-vap', ten: 'Tuyển sinh liên cấp Gò Vấp', icon: 'mu' },
      { href: '/chuyen-truong-go-vap', ten: 'Chuyển trường ở Gò Vấp', icon: 'doi' },
      { href: '/co-so/lien-cap-binh-tan', ten: 'Cơ sở Bình Tân', icon: 'ghim' },
      { href: '/co-so', ten: 'Các cơ sở khác', icon: 'truong' },
    ],
  },

  'binh-tan': {
    ma: 'binh-tan',
    chinhThuc: true,
    tenNgan: 'Việt Anh Bình Tân',
    mo: 'Lớp 1–12, nội trú từ lớp 6. Số 7 Đường 38A, Phường Tân Tạo, TP.HCM.',
    hero: {
      goc: `${TC}/co-so-binh-tan-hoc-sinh`, co: BON_CO, avif: AVIF, rong: 2560, cao: 1221,
      alt: 'Học sinh Việt Anh Bình Tân mặc đồng phục vàng xanh cùng hát trong sảnh trường ngày khai giảng',
      viTri: '45% 50%',
    },
    o: ONHANH_CHINH_THUC(NOI_TRU_BINH_TAN),
    capTieuDe: 'Cấp học và học phí 2026–2027',
    cap: capChinhThuc(),
    capGhi: capGhiHocPhi,
    clb: {
      ten: 'Câu lạc bộ thể thao sau 16:15',
      muc: [
        { icon: 'bong', ten: 'Bóng đá' },
        { icon: 'boi', ten: 'Bơi' },
        { icon: 'vot', ten: 'Bóng bàn' },
      ],
    },
    dangKy: {
      tieuDe: 'Con sắp vào lớp mấy?',
      mo: 'Tư vấn viên liên hệ trong 24 giờ để hẹn buổi tham quan miễn phí.',
      lop: LOP_1_12,
      anh: { goc: `${TC}/co-so-binh-tan-lop-hoc`, alt: 'Học sinh giơ tay phát biểu trong lớp ở cơ sở Bình Tân', viTri: '45% 50%' },
    },
    video: [
      { yt: 'uK3LeaodCvU', khung: 1, bia: `${TC}/co-so-binh-tan-phu-huynh-lop-4-775.webp`, ten: 'Phụ huynh học sinh lớp 4', vai: 'Cơ sở Bình Tân', loi: 'Con tự tin hơn rất nhiều và dám thể hiện bản thân.' },
      { yt: 'PRRvvFHp7Ho', khung: 1, bia: `${TC}/co-so-binh-tan-phu-huynh-lop-3.webp`, ten: 'Anh Lê Thành Nhân', vai: 'Phụ huynh học sinh lớp 3', loi: 'Từ chỗ không dám nói, con đã tự tin giao tiếp tiếng Anh.' },
    ],
    noiBat: {
      tieuDe: 'Học ở Việt Anh Bình Tân',
      y: [
        { icon: 'cup', ten: 'Trường Việt Anh đạt Top 15 toàn cầu, cuộc thi Leader in Me 2023' },
        { icon: 'cau', ten: 'Giáo viên bản ngữ từ lớp 1 đến lớp 12' },
      ],
      cau: true,
      gap: [gapBonLinhVuc, gapPdr, gapTiengAnh],
      lk: CHUONG_TRINH,
    },
    khuVuc: ['Bình Tân', 'Bình Chánh', 'Tân Phú', 'Quận 6'],
    anhDiaChi: { goc: '/images/co-so/binh-tan', co: [640, 1120], alt: 'Toà nhà cơ sở Bình Tân, biển Trường Việt Anh trên cao', viTri: '50% 0%' },
    hoi: hoiChinhThuc('Bình Tân', 'Số 7 Đường 38A, Phường Tân Tạo, TP.HCM', NOI_TRU_BINH_TAN),
    xemTiep: [
      { href: '/tuyen-sinh', ten: 'Tuyển sinh Trường Việt Anh', icon: 'mu' },
      { href: '/chuyen-truong-binh-tan', ten: 'Chuyển trường ở Bình Tân', icon: 'doi' },
      { href: '/co-so/lien-cap-go-vap', ten: 'Cơ sở Gò Vấp', icon: 'ghim' },
      { href: '/co-so', ten: 'Các cơ sở khác', icon: 'truong' },
    ],
  },

  'mam-non': {
    ma: 'mam-non',
    tenNgan: 'Mầm non Việt Anh Gò Vấp',
    mo: 'Nhận bé từ 12 tháng đến 6 tuổi. 573 Lê Đức Thọ, Phường An Hội Đông, TP.HCM.',
    hero: {
      goc: `${TC}/mam-non-le-truong-thanh`, co: BON_CO, avif: AVIF, rong: 2560, cao: 1440,
      alt: 'Trẻ mầm non Việt Anh và cô giáo chụp chung ngoài sân trong lễ trưởng thành',
      viTri: '50% 55%',
    },
    o: [
      { icon: 'be', nhan: 'Nhận bé từ', gia: '12 tháng', href: '#cap-hoc' },
      { icon: 'nguoi', nhan: 'Bé mỗi lớp', gia: mnFacts.classSize, href: '#co-so-vat-chat' },
      O_GIO_GOI,
      { icon: 'goi', nhan: 'Gọi cho trường', gia: mnFacts.hotlineMamNon, href: `tel:${mnFacts.hotlineMamNon.replace(/\s/g, '')}` },
    ],
    capTieuDe: 'Chương trình cho bé',
    cap: [
      { icon: 'be', ten: 'Mầm non', lop: 'Bé từ 12 tháng đến 6 tuổi', href: '/mam-non', xem: 'Xem chương trình mầm non' },
      { icon: 'but', ten: 'School Ready', lop: 'Chuẩn bị cho bé vào lớp 1', href: '/school-ready', xem: 'Xem School Ready' },
    ],
    capGhi: { chu: 'Học phí mầm non theo từng độ tuổi.', href: '/tuyen-sinh-mam-non-govap', lk: 'Hỏi học phí' },
    csvc: {
      tieuDe: 'Sân chơi và phòng của bé',
      anh: { goc: `${TC}/co-so-mam-non-san-choi`, co: [800, 1280], rong: 1280, cao: 854, alt: 'Các bé mầm non ngồi thành vòng tròn trên sân cỏ, phía sau là cầu trượt' },
      so: [
        { so: cachM2(mnFacts.khuonVien), nhan: 'khuôn viên' },
        { so: cachM2(mnFacts.gymArea), nhan: 'phòng thể chất' },
      ],
      muc: [
        { icon: 'boi', ten: 'Hồ bơi cho trẻ nhỏ' },
        { icon: 'sach', ten: 'Thư viện' },
        { icon: 'cay', ten: 'Vườn hoa, hố cát' },
        { icon: 'mau', ten: 'Phòng nghệ thuật' },
      ],
      gap: [{ ten: 'An toàn cho bé', chu: 'Camera 24/7 toàn khu, kể cả hành lang. Khách đăng ký và đeo thẻ, có bảo vệ trực. Phòng y tế trực 8–17 giờ. Phòng cháy chữa cháy kiểm tra hằng tháng.' }],
    },
    dangKy: {
      tieuDe: 'Bé mấy tuổi?',
      mo: `Tư vấn viên liên hệ trong ${mnFacts.responseTime} để hẹn buổi tham quan.`,
      lop: TUOI,
      anh: { goc: `${TC}/mam-non-toan-lop-hoc`, alt: 'Các bé mầm non quây quanh bàn tròn làm hoạt động cùng cô giáo', viTri: '55% 50%' },
    },
    noiBat: {
      tieuDe: 'Bé tự lên kế hoạch, làm rồi kể lại',
      buoc: mnFacts.pdrSteps.map((s, i) => ({ ten: ['Lên kế hoạch', 'Thực hiện', 'Nhìn lại'][i], chu: s.desc.replace(/\.?$/, '.') })),
      gap: [
        { ten: 'Tiếng Anh với giáo viên bản ngữ', chu: CHU_TIENG_ANH },
        { ten: 'Leader in Me', chu: CHU_LEADER },
        { ten: 'Năm giá trị bé được rèn', chu: NAM_GIA_TRI_CHU },
      ],
    },
    khuVuc: ['Gò Vấp', 'Bình Thạnh', 'Quận 12', 'Tân Phú'],
    hoi: [
      hoiODau('Mầm non Việt Anh Gò Vấp', '573 Đường Lê Đức Thọ, Phường An Hội Đông, TP.HCM'),
      { q: 'Trường nhận bé từ mấy tuổi?', a: 'Từ 12 tháng đến 6 tuổi.' },
      { q: 'Mỗi lớp có bao nhiêu bé?', a: `Mỗi lớp ${mnFacts.classSize} bé.` },
      { q: 'Trường có hồ bơi không?', a: 'Có. Trường có hồ bơi riêng cho trẻ nhỏ.' },
      { q: 'Phụ huynh đến tham quan thế nào?', a: `Đặt lịch qua form trên trang hoặc gọi ${mnFacts.hotlineMamNon} để hẹn giờ.` },
    ],
    xemTiep: [
      { href: '/tuyen-sinh-mam-non-govap', ten: 'Tuyển sinh mầm non Gò Vấp', icon: 'be' },
      { href: '/co-so/lien-cap-go-vap', ten: 'Cơ sở liên cấp Gò Vấp', icon: 'ghim' },
      { href: '/mam-non', ten: 'Chương trình mầm non', icon: 'sach' },
      { href: '/co-so', ten: 'Các cơ sở khác', icon: 'truong' },
    ],
  },

  'nhan-le': {
    ma: 'nhan-le',
    tenNgan: 'Mầm non Nhân Lễ',
    mo: 'Nhận bé từ 12 tháng đến 6 tuổi. 22 Đường D2, KDC Long Hậu, Cần Giuộc, Tây Ninh, gần Nhà Bè.',
    hero: {
      goc: `${TC}/co-so-nhan-le-san-cat`, co: BON_CO, avif: AVIF, rong: 2560, cao: 1634,
      alt: 'Các bé Mầm non Nhân Lễ chơi cát cùng cô giáo ở sân trường',
      viTri: '40% 40%',
    },
    o: [
      { icon: 'be', nhan: 'Nhận bé từ', gia: '12 tháng', href: '#tham-quan' },
      { icon: 'nguoi', nhan: 'Trẻ mỗi lớp', gia: '10–24', href: '#tham-quan' },
      O_GIO_GOI,
      { icon: 'goi', nhan: 'Gọi cho trường', gia: '0902 095 956', href: 'tel:0902095956' },
    ],
    csvc: {
      tieuDe: 'Bé học gì ở Nhân Lễ',
      y: [
        { icon: 'cay', ten: 'Khuôn viên xanh, thoáng' },
        { icon: 'cau', ten: 'Tiếng Anh với giáo viên bản ngữ' },
        { icon: 'xoay', ten: 'Nhịp học lên kế hoạch, làm, kể lại' },
      ],
    },
    dangKy: {
      tieuDe: 'Bé mấy tuổi?',
      mo: 'Để lại số điện thoại, nhà trường gọi lại để hẹn anh chị đến xem lớp.',
      lop: TUOI,
      anh: { goc: `${TC}/co-so-nhan-le-lop-hoc`, alt: 'Các bé Mầm non Nhân Lễ ngồi vòng tròn trong giờ học cùng hai cô giáo', viTri: '40% 50%' },
    },
    noiBat: { tieuDe: 'Năm giá trị con được rèn mỗi ngày', giaTri: true },
    khuVuc: ['Long Hậu', 'Cần Giuộc', 'Nhà Bè'],
    anhDiaChi: { goc: `${TC}/co-so-nhan-le-toa-nha`, co: [640, 1120], alt: 'Toà nhà Trường Mầm non Nhân Lễ, mái ngói xanh, phía trước là sân cỏ' },
    hoi: [
      hoiODau('Trường Mầm non Nhân Lễ', '22 Đường D2, Khu Dân cư Long Hậu, Cần Giuộc, Tây Ninh, gần Nhà Bè'),
      { q: 'Trường nhận bé từ mấy tuổi?', a: 'Từ 12 tháng đến 6 tuổi.' },
      { q: 'Mỗi lớp có bao nhiêu bé?', a: 'Mỗi lớp 10–24 trẻ.' },
      { q: 'Bé có học tiếng Anh không?', a: 'Có, chương trình tiếng Anh với giáo viên bản ngữ.' },
      { q: 'Phụ huynh đến tham quan thế nào?', a: 'Đặt lịch qua form trên trang hoặc gọi 0902 095 956 để hẹn giờ.' },
      { q: 'Nhân Lễ có phải cơ sở của Trường Việt Anh ở Gò Vấp, Bình Tân không?', a: 'Không. Trường Mầm non Nhân Lễ là trường riêng, cùng chủ đầu tư với Trường Việt Anh. Hai cơ sở chính thức của Trường Việt Anh là Gò Vấp và Bình Tân. Muốn kiểm tra trang mạng xã hội của trường, ba mẹ xem trang Kênh chính thức.' },
      { q: 'Nhà trường có giấy phép hoạt động không?', a: 'Có. Trường Mầm non Nhân Lễ hoạt động theo Quyết định số 154/QĐ-PGDĐT ngày 24/01/2025 của Phòng Giáo dục và Đào tạo huyện Cần Giuộc. Ba mẹ xem thêm ở trang công khai thông tin.' },
      { q: 'Một ngày của bé ở Nhân Lễ theo nhịp nào?', a: 'Bé học theo nhịp lên kế hoạch, làm, kể lại: bé nói trước mình định làm gì, tự tay làm, rồi kể lại cho cô và các bạn nghe. Mỗi ngày bé cũng được rèn năm giá trị: Tôn trọng, Trách nhiệm, Tài giỏi, Chính trực, Yêu thương.' },
      { q: 'Học phí mầm non Nhân Lễ là bao nhiêu?', a: 'Trang này chưa đăng mức học phí của Nhân Lễ. Ba mẹ gọi 0902 095 956 từ Thứ 2 đến Thứ 7, 07:00 – 19:00 để nhà trường báo mức thu hiện hành. Học phí ở trang học phí của site là của hai cơ sở Gò Vấp và Bình Tân, không áp dụng cho Nhân Lễ.' },
    ],
    xemTiep: [
      { href: '/tuyen-sinh-can-giuoc', ten: 'Tuyển sinh ở Cần Giuộc', icon: 'mu' },
      { href: '/co-so/thai-son', ten: 'Mầm non và Tiểu học Thái Sơn', icon: 'ghim' },
      { href: '/co-so', ten: 'Các cơ sở khác', icon: 'truong' },
    ],
  },

  'thai-son': {
    ma: 'thai-son',
    tenNgan: 'Trường Thái Sơn',
    mo: 'Mầm non và tiểu học trong Khu Dân cư Thái Sơn, Long Hậu, Cần Giuộc, Tây Ninh.',
    hero: {
      goc: '/images/co-so/thai-son', co: [640, 1120], rong: 1120, cao: 694,
      alt: 'Cổng Trường Tiểu học Thái Sơn ở Long Hậu, Cần Giuộc',
      viTri: '50% 45%',
    },
    o: [
      { icon: 'mu', nhan: 'Từ mầm non đến', gia: 'Lớp 5', href: '#cap-hoc' },
      { icon: 'nguoi', nhan: 'Sức chứa học sinh', gia: 'Gần 1.000', href: '#co-so-vat-chat' },
      O_GIO_GOI,
      { icon: 'goi', nhan: 'Gọi cho trường', gia: '0902 095 956', href: 'tel:0902095956' },
    ],
    capTieuDe: 'Con học từ mầm non lên tiểu học',
    cap: [
      { icon: 'be', ten: 'Mầm non', lop: 'Từ 12 tháng tuổi', href: '/truong-mam-non-thai-son', xem: 'Xem mầm non' },
      { icon: 'but', ten: 'Tiểu học', lop: 'Lớp 1–5', href: '/truong-tieu-hoc-thai-son', xem: 'Xem tiểu học' },
    ],
    capGap: { ten: 'Lên tiếp THCS, THPT', chu: 'Học sinh học theo phương pháp Trường Việt Anh: tiếng Anh với giáo viên bản ngữ, 5 giá trị cốt lõi, hệ thống PDR, và học tiếp lên THCS, THPT không đứt đoạn.' },
    csvc: {
      tieuDe: 'Ngôi trường mới, năm học đầu tiên 2026–2027',
      y: [
        { icon: 'nhac', ten: 'Phòng năng khiếu', chu: 'Âm nhạc, Mỹ thuật, Dance và phòng SteamE thực hành' },
        { icon: 'cay', ten: 'Sân chơi ngoài trời rộng', chu: 'Trong Khu Dân cư Thái Sơn hơn 46 ha' },
        { icon: 'bat', ten: 'Bán trú', chu: 'Bếp ăn và khu bán trú' },
      ],
    },
    dangKy: {
      tieuDe: 'Con sắp vào lớp mấy?',
      mo: 'Để lại số điện thoại, nhà trường gọi lại để hẹn anh chị đến xem trường.',
      lop: MN_1_5,
    },
    khuVuc: ['Long Hậu', 'Cần Giuộc'],
    hoi: [
      hoiODau('Trường Thái Sơn', 'Trong Khu Dân cư Thái Sơn, Long Hậu, Cần Giuộc, Tây Ninh'),
      { q: 'Trường dạy những cấp nào?', a: 'Mầm non và Tiểu học.' },
      { q: 'Trường có bán trú không?', a: 'Có, trường có bếp ăn và khu bán trú.' },
      { q: 'Phụ huynh đến tham quan thế nào?', a: 'Đặt lịch qua form trên trang hoặc gọi 0902 095 956 để hẹn giờ.' },
    ],
    xemTiep: [
      { href: '/tuyen-sinh-tieu-hoc-can-giuoc', ten: 'Tuyển sinh tiểu học Cần Giuộc', icon: 'mu' },
      { href: '/co-so/mam-non-nhan-le', ten: 'Mầm non Nhân Lễ', icon: 'ghim' },
      { href: '/truong-thai-son', ten: 'Trường Thái Sơn', icon: 'sach' },
      { href: '/co-so', ten: 'Các cơ sở khác', icon: 'truong' },
    ],
  },

  mekong: {
    ma: 'mekong',
    tenNgan: 'Mekong Xanh',
    mo: 'Mầm non và tiểu học tại Lô E7, Khu đô thị Tây Bắc, Rạch Giá, An Giang.',
    hero: {
      goc: `${TC}/co-so-mekong-cong-truong`, co: BON_CO, avif: AVIF, rong: 2560, cao: 1340,
      alt: 'Học sinh Mekong Xanh đội mũ xanh đứng trước biển Trường Tiểu học Mekong Xanh',
      viTri: '55% 55%',
    },
    o: [
      { icon: 'mu', nhan: 'Từ mầm non đến', gia: 'Lớp 5', href: '#tham-quan' },
      { icon: 'nguoi', nhan: 'Học sinh đang học', gia: 'Hơn 200', href: '#ket-qua' },
      O_GIO_GOI,
      { icon: 'goi', nhan: 'Gọi cho trường', gia: '0346 455 455', href: 'tel:0346455455' },
    ],
    dangKy: {
      tieuDe: 'Con sắp vào lớp mấy?',
      mo: 'Để lại số điện thoại, nhà trường gọi lại để hẹn anh chị đến xem trường.',
      lop: MN_1_5,
      anh: { goc: `${TC}/co-so-mekong-vuon`, alt: 'Cô giáo và học sinh Mekong Xanh quan sát cây trong vườn trường', viTri: '28% 50%' },
    },
    noiBat: {
      tieuDe: 'Học sinh Mekong Xanh trên các sân chơi học thuật',
      so: [
        { so: '24', nhan: 'giải thưởng trong ba năm học 2023–2026' },
        { so: '12', nhan: 'giải cấp Quốc gia' },
        { so: '2', nhan: 'Giải Vàng Quốc gia' },
      ],
      nam: [
        { nam: '2023–2024', chu: '11 giải, trong đó 6 giải Quốc gia. Toán quốc tế HIPPO: 5 giải Quốc gia, có 1 Giải Vàng.' },
        { nam: '2024–2025', chu: '2 Giải Nhất cấp Tỉnh Tiếng Anh IOE và thành tích Hùng biện Tiếng Anh cấp Thành phố.' },
        { nam: '2025–2026', chu: '6 giải Quốc gia Toán tư duy TIMO, có 1 Giải Vàng của học sinh lớp 2, cùng nhiều giải IOE Tiếng Anh.' },
      ],
      gap: [
        { ten: 'Tiếng Anh với giáo viên bản ngữ', chu: CHU_TIENG_ANH },
        { ten: 'Leader in Me', chu: CHU_LEADER },
        {
          ten: 'Bốn lĩnh vực rèn luyện',
          chu: [
            'Kiến thức: bám sát khung chuẩn của Bộ Giáo dục và Đào tạo, đảm bảo học sinh tự tin trong mọi kỳ thi chuyển cấp.',
            'Kỹ năng lãnh đạo: 16 kỹ năng thiết yếu và chương trình Leader in Me.',
            `Phẩm chất: ${NAM_GIA_TRI_CHU}`,
            'Sức khoẻ: ăn tốt, uống tốt, nghỉ ngơi tốt, thể thao và niềm vui mỗi ngày.',
          ],
        },
        {
          ten: 'Con tự đặt mục tiêu và trình bày (PDR)',
          chu: [
            'Đầu năm học, mỗi học sinh tự xác định mục tiêu phát triển trên 4 lĩnh vực: Kiến thức, Kỹ năng lãnh đạo, Phẩm chất, Sức khoẻ.',
            'Mỗi tuần học sinh chiêm nghiệm cùng Buddy, người bạn đồng hành được ghép cặp.',
            'Mỗi tháng có buổi họp PDR 1-1 với giáo viên chủ nhiệm. Học sinh, không phải giáo viên, chủ động dẫn dắt buổi họp.',
            '5 lần mỗi năm, học sinh trực tiếp thuyết trình về hành trình phát triển của mình trước phụ huynh.',
          ],
        },
      ],
      lk: { href: 'https://mgis.edu.vn/thanh-tich', chu: 'Xem bảng vàng thành tích' },
    },
    khuVuc: ['Rạch Giá'],
    hoi: [
      hoiODau('Trường Mekong Xanh', 'Lô E7, Khu đô thị Tây Bắc, Rạch Giá, An Giang'),
      { q: 'Trường dạy những cấp nào?', a: 'Mầm non và Tiểu học.' },
      { q: 'Mỗi lớp có bao nhiêu học sinh?', a: 'Lớp mầm non 10–24 trẻ, lớp tiểu học 20–28 học sinh.' },
      { q: 'Mekong Xanh liên quan gì với Trường Việt Anh?', a: 'Đây là trường do Trường Việt Anh phụ trách vận hành.' },
      { q: 'Học sinh đạt những giải gì?', a: '24 giải thưởng trong ba năm học 2023–2026, gồm 12 giải cấp Quốc gia và 2 Giải Vàng Quốc gia.' },
      { q: 'Phụ huynh đến tham quan thế nào?', a: 'Đặt lịch qua form trên trang hoặc gọi 0346 455 455 để hẹn giờ.' },
    ],
    xemTiep: [
      { href: '/tuyen-sinh-rach-gia', ten: 'Tuyển sinh ở Rạch Giá', icon: 'mu' },
      { href: '/chuyen-truong-rach-gia', ten: 'Chuyển trường ở Rạch Giá', icon: 'doi' },
      { href: '/co-so', ten: 'Các cơ sở khác', icon: 'truong' },
    ],
  },
};
