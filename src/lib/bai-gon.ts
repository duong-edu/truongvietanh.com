/**
 * Bỏ đoạn chép lại giữa các bài blog (28/12/2026). CHỜ CHỦ WEB DUYỆT: đang tắt bằng BO_DOAN_DA_DUYET,
 * duyệt xong thì đổi thành true. Sửa sai sự thật không nằm ở đây mà ở bai-sua.ts (đang chạy).
 * Mỗi đoạn bị bỏ còn nguyên văn ở một bài cùng bậc, trừ hộp "Test ... tại đây" không có link và câu hỏi
 * kiểu "X khác gì với X?". Chạy ngay sau apBaiSua (src/pages/blog/[slug].astro); muốn trả lại bản cũ thì
 * xoá mục trong BAI_GON. Luật nào không khớp thì in cảnh báo trong log build và để nguyên chỗ đó.
 */
import { LOP_TIEU_HOC, khoangHocPhi } from '../data/hoc-phi';
import { NGAY_SUA, TRUONG_CHU, boMuc, boSo, chuNut, chuanHoa, danhSoLai, doanGan, laTrong, ngayMoi, phanTich, suaCum, timMuc, type BaiCms, type Nut } from './bai-sua';

export const BO_DOAN_DA_DUYET: boolean = false;

type Gon = {
  /** Mục H2 bỏ hẳn (ghi tên, không ghi số); các mục có số còn lại được đánh số lại. */
  muc?: string[];
  /** Câu hỏi đáp bỏ cùng câu trả lời. */
  hoi?: string[];
  /** Đoạn hay gạch đầu dòng bỏ đi, ghi mấy chữ mở đầu. */
  doan?: string[];
  /** Đổi cụm chữ: [đang hiện, mới]. */
  cum?: [string, string][];
  /** Gắn link thật vào chữ đang trơn trong một đoạn. */
  link?: { doan: string; chu: string; href: string };
  /** Chèn một đoạn ngay trước một mục H2. */
  chen?: { truocMuc: string; html: string };
  /** Câu nối đặt cuối thân bài. */
  noi?: string;
};

const HOP = (ten: string) => `Đừng chỉ đoán mò xem con đang thiếu kỹ năng gì. Anh/chị có thể cho con làm ${ten}`;
const HOP_TOAN = HOP('Test tư duy toán học (Tiểu học)');
const HOP_CHOI = HOP('Buổi chơi mà học cuối tuần');
const NOI_THANG = 'Anh/chị có thể không đồng ý với cách tôi nói thẳng.';
const QUAN_SAT = 'Quan sát con trong 14 ngày.';
const CHUYEN = 'Câu chuyện thực tế tại Việt Anh';
const MOI = 'Lời mời hành động từ Chủ tịch';
const CUOI = [MOI, 'FAQ'];
const HOI_CHUNG_QUAN = ['Con sinh năm nào thì vào lớp 1 năm học 2027–2028?', 'Học trường công có phải đóng học phí không?'];
const bai = (slug: string, ten: string) => `<a href="/blog/${slug}/">${ten}</a>`;
/** Học phí lớp 1–5, năm 2026–2027 (triệu đồng). */
const [TH_MIN, TH_MAX] = khoangHocPhi(LOP_TIEU_HOC).map((n) => (n / 1_000_000).toFixed(1).replace('.', ','));

export const BAI_GON: Record<string, Gon> = {
  // THCS. Bài giữ bản đầy đủ: hoc-sinh-thcs.
  'hoc-sinh-thcs-can-muc-tieu-hoc-tap-nhu-the-nao': {
    hoi: ['Mục tiêu học tập thcs khác gì với mục tiêu học tập THCS?'],
    doan: [HOP('Test năng lực bền bỉ (Grit)')],
  },
  'tu-hoc-o-cap-2-bat-dau-tu-dau': {
    muc: [CHUYEN, ...CUOI],
    doan: [NOI_THANG],
    noi: `Nếu con chưa biết mình học để làm gì, ba mẹ đọc bài ${bai('hoc-sinh-thcs-can-muc-tieu-hoc-tap-nhu-the-nao', 'Học sinh THCS cần mục tiêu học tập như thế nào để không học trong mơ hồ?')} Nếu con phải nhắc mới ngồi vào bàn, đọc thêm ${bai('con-khong-tu-hoc-duoc-la-luoi-hay-thieu-nang-luc', 'Con không tự học được: lười hay chưa có năng lực học tập?')}`,
  },
  'tuoi-day-thi-va-chuyen-dong-hanh-cung-con-cap-2': {
    muc: CUOI,
    doan: [HOP('Test nghề nghiệp (THCS/THPT)'), NOI_THANG, 'critical thinking: Các hoạt động leadership, thể thao và dự án giúp grit', QUAN_SAT],
  },

  // Tiểu học. Bài giữ bản đầy đủ: khong-hoc-mam-non (giữ hộp Toán, gắn link sang trang Toán tư duy).
  'khong-hoc-mam-non-co-vao-lop-1-duoc-khong': {
    hoi: ['Không học mầm non có vào lớp 1 được không khác gì với không học mầm non có vào lớp 1 được không?'],
    doan: [NOI_THANG],
    link: { doan: HOP_TOAN, chu: 'tại đây', href: '/toan-tu-duy/#ttd-khao-sat' },
    // Trang đích không có bài test, chỉ nhận đăng ký khảo sát.
    cum: [['cho con làm Test tư duy toán học (Tiểu học) do chuyên gia Việt Anh thiết kế miễn phí', 'đăng ký khảo sát tư duy toán học miễn phí cho con']],
  },
  'vi-sao-si-so-nho-o-tieu-hoc-quan-trong': {
    muc: CUOI,
    doan: [HOP_TOAN, NOI_THANG, QUAN_SAT],
    noi: `Nếu sĩ số là lý do khiến ba mẹ cân nhắc đổi trường, đọc bài ${bai('chuyen-tu-truong-cong-sang-truong-tu-o-tieu-hoc', 'Chuyển từ trường công sang trường tư ở tiểu học: Khi nào nên làm?')}`,
  },
  'chuyen-tu-truong-cong-sang-truong-tu-o-tieu-hoc': { muc: [CHUYEN, ...CUOI], doan: [NOI_THANG] },
  'di-tham-truong-tieu-hoc-nen-hoi-gi': { muc: CUOI, doan: [HOP_TOAN, NOI_THANG, QUAN_SAT] },

  // THPT. Bài giữ bản đầy đủ: lo-trinh-ielts (web không có bài thi thử tiếng Anh đúng loại nên bỏ hộp).
  'lo-trinh-ielts-6-0-o-thpt': {
    muc: [MOI],
    hoi: ['Lộ trình ielts 6.0 ở thpt khác gì với lộ trình IELTS 6.0 ở THPT?'],
    doan: [HOP('Test trình độ tiếng Anh quốc tế'), NOI_THANG],
  },
  'dinh-huong-nghe-nghiep-cho-hoc-sinh-lop-10-12': { muc: CUOI, doan: [HOP('Test năng lực bền bỉ (Grit)'), NOI_THANG] },

  // Mầm non. Bài giữ bản đầy đủ: lop-hoc-nho (web không có trang "buổi chơi" nên bỏ hộp).
  'lop-hoc-nho-o-mam-non-co-loi-gi': {
    hoi: ['Lớp học nhỏ ở mầm non khác gì với lớp học nhỏ ở mầm non?'],
    doan: [HOP_CHOI, NOI_THANG, QUAN_SAT],
  },
  'checklist-chon-truong-mam-non': { muc: [CHUYEN, ...CUOI], doan: [NOI_THANG] },
  'be-cham-noi-co-nen-di-hoc-mam-non-khong': {
    muc: ['Việt Anh làm gì khác? Phương pháp và Minh chứng', ...CUOI],
    doan: [HOP_CHOI, NOI_THANG],
    noi: `Về lớp mầm non ít trẻ và cách cô theo sát từng bé, ba mẹ xem thêm ${bai('lop-hoc-nho-o-mam-non-co-loi-gi', 'Lớp học nhỏ ở mầm non có lợi gì cho trẻ?')}`,
  },
  'tien-tieu-hoc-la-gi': {
    muc: [CHUYEN, ...CUOI],
    doan: [NOI_THANG],
    noi: `Một tình huống trong giờ Student Choice có ở bài ${bai('hoc-qua-choi-co-thuc-su-hieu-qua-khong', 'Học qua chơi có thật sự hiệu quả hay chỉ là khẩu hiệu?')}`,
  },
  'hoc-qua-choi-co-thuc-su-hieu-qua-khong': { muc: CUOI, doan: [HOP('Khảo sát 9 lĩnh vực phát triển'), NOI_THANG, QUAN_SAT] },

  // Tiểu học theo quận. Bài giữ bản đầy đủ: tieu-hoc-go-vap và tieu-hoc-binh-tan.
  'tieu-hoc-binh-thanh': {
    hoi: HOI_CHUNG_QUAN,
    doan: [
      'Điều tôi muốn anh chị nhớ ở mục này:',
      'Tôi không xếp hạng bốn cột này.',
      'Vì sao con số này đáng hỏi hơn cả cơ sở vật chất?',
      'Khi hỏi trường, hỏi đủ hai con số:',
      'Và hỏi mọi trường, kể cả trường tôi:',
      'Dự án STAR (Student/Teacher Achievement Ratio), Tennessee, Hoa Kỳ',
    ],
  },
  'tieu-hoc-tan-binh': { hoi: HOI_CHUNG_QUAN },
  'tieu-hoc-tan-phu': { hoi: HOI_CHUNG_QUAN },
  'phu-huynh-sai-gon-ban-khoan-chon-truong-tu-cho-con': {
    hoi: ['Làm sao biết trường có thực sự phù hợp với con trước khi quyết định?'],
    // Dòng ký tên cuối bài ghi theo tháng, đổi theo ngày cập nhật mới ở đầu trang.
    cum: [['Cập nhật tháng 7/2026', 'Cập nhật tháng 12/2026']],
  },

  // Bổ sung. Bài so mức học phí trọn gói theo tháng nên câu chèn phải nói rõ chưa gồm những gì.
  'hoc-phi-truong-tieu-hoc-tu-thuc-tphcm': {
    chen: {
      truocMuc: 'Chi phí bán trú, cái khiến phụ huynh bất ngờ nhất',
      html: `<p>Học phí lớp 1 đến 5 tại Trường Việt Anh năm 2026-2027 từ ${TH_MIN} đến ${TH_MAX} triệu đồng một năm, chưa gồm tiền ăn bán trú và phí dịch vụ. <a href="/hoc-phi/">Xem bảng học phí</a>.</p>`,
    },
  },
};

/* ───────────── Thao tác theo khối ───────────── */

/** Nút đầu tiên (theo thứ tự đọc) thoả điều kiện. */
function timNut(goc: Nut, dung: (n: Nut) => boolean): Nut | null {
  for (const n of goc.con) {
    if (dung(n)) return n;
    const trong = timNut(n, dung);
    if (trong) return trong;
  }
  return null;
}
const catNut = (html: string, n: Nut) => html.slice(0, n.dau) + html.slice(n.cuoi);
const laTieuDe = (n: Nut) => /^h[1-6]$/.test(n.ten);
const coTieuDe = (n: Nut): boolean => laTieuDe(n) || n.con.some(coTieuDe);
const laHoiDam = (html: string, n: Nut) =>
  n.ten === 'p' && /^\s*<(strong|b)\b[^>]*>[\s\S]*<\/\1>\s*$/i.test(html.slice(n.trong, n.dong)) && chuNut(html, n).endsWith('?');
const laCauHoi = (html: string, n: Nut) =>
  /^h[3-6]$/.test(n.ten) || n.ten === 'summary' || n.ten === 'dt' || /(^|\s)(q|question)(\s|$)/.test(n.lop) || laHoiDam(html, n);
const soCauHoi = (html: string, n: Nut): number => (laCauHoi(html, n) ? 1 : 0) + n.con.reduce((s, c) => s + soCauHoi(html, c), 0);

/** Bỏ một câu hỏi đáp cùng câu trả lời của nó. */
export function boCauHoi(html: string, cauHoi: string): string | null {
  const goc = phanTich(html);
  const can = boSo(chuanHoa(cauHoi).chu.trim());
  const n = timNut(goc, (x) => laCauHoi(html, x) && boSo(chuNut(html, x)) === can);
  if (!n) return null;
  const cha = n.cha as Nut;
  // <details>, hoặc khối bọc riêng của một câu (.faq-item, .q/.a): bỏ cả khối
  if (n.ten === 'summary') return catNut(html, cha);
  if (cha !== goc && /^(div|li|section)$/.test(cha.ten) && cha.con[0] === n && soCauHoi(html, cha) === 1) return catNut(html, cha);
  const viTri = cha.con.indexOf(n);
  const sau = cha.con.slice(viTri + 1);
  let so = sau.findIndex((x) => laCauHoi(html, x) || coTieuDe(x) || x.ten === 'aside' || x.ten === 'nav' || /cta|related|author|signature|sources/i.test(x.lop));
  if (so < 0) so = sau.length;
  // Câu cuối mục: đáp án chỉ dài như các câu trước, không nuốt đoạn kết bài (khuôn bài cũng cắt như vậy).
  if (!(so < sau.length && laCauHoi(html, sau[so]))) {
    // Chỉ đo trong mục đang đứng: tiêu đề phụ của mục trên không nói gì về độ dài đáp án ở đây.
    const tu = cha.con.slice(0, viTri).reduce((v, x, i) => (x.ten === 'h2' ? i + 1 : v), 0);
    const moc = cha.con.slice(tu, viTri + 1).flatMap((x, i) => (laCauHoi(html, x) ? [i] : []));
    so = Math.min(so, Math.max(1, ...moc.slice(1).map((v, i) => v - moc[i] - 1)));
  }
  return html.slice(0, n.dau) + html.slice(so ? sau[so - 1].cuoi : n.cuoi);
}

/** Bỏ đoạn (p, li, tiêu đề nhỏ) mở đầu bằng `mo`; khối bọc chỉ chứa mỗi đoạn đó thì bỏ luôn. */
export function boDoan(html: string, mo: string): string | null {
  const goc = phanTich(html);
  const can = chuanHoa(mo).chu.trim();
  let n = timNut(goc, (x) => /^(p|li|h[3-6])$/.test(x.ten) && chuNut(html, x).startsWith(can));
  if (!n) return null;
  while (n.cha && n.cha !== goc && /^(div|section|aside|ul|ol|blockquote)$/.test(n.cha.ten) && laTrong(html.slice(n.cha.trong, n.dau)) && laTrong(html.slice(n.cuoi, n.cha.dong))) n = n.cha;
  return catNut(html, n);
}

/** Gắn link vào chữ `chu` (đang là chữ trơn) trong đoạn mở đầu bằng `doan`. */
export function ganLink(html: string, doan: string, chu: string, href: string): string | null {
  const goc = phanTich(html);
  const can = chuanHoa(doan).chu.trim();
  const p = timNut(goc, (x) => x.ten === 'p' && chuNut(html, x).startsWith(can));
  if (!p) return null;
  const ruot = html.slice(p.trong, p.dong);
  if (/<a\b/i.test(ruot)) return html;
  const moi = suaCum(ruot, chu, `<a href="${href}">${chu}</a>`);
  return moi === null ? null : html.slice(0, p.trong) + moi + html.slice(p.dong);
}

export function chenTruocMuc(html: string, muc: string, doan: string): string | null {
  const goc = phanTich(html);
  let n = timMuc(html, goc, muc)?.nut;
  if (!n) return null;
  // mục nằm trong khối bọc riêng thì chèn trước cả khối
  while (n.cha && n.cha !== goc && /^(div|section)$/.test(n.cha.ten) && laTrong(html.slice(n.cha.trong, n.dau))) n = n.cha;
  return html.slice(0, n.dau) + doan + html.slice(n.dau);
}

/** Nối đoạn vào cuối thân bài; thân bài nằm gọn trong một khối bọc thì nối vào trong khối đó. */
export function themCuoi(html: string, doan: string): string {
  // Khuôn bài cắt mục "Bước Tiếp Theo" cho tới hết thân bài (donNoiDungCms): nối sau nó thì câu nối mất theo.
  const bo = /<h2[^>]*>\s*Bước Tiếp Theo\s*<\/h2>(?![\s\S]*<h2)/i.exec(html);
  if (bo) return html.slice(0, bo.index) + doan + html.slice(bo.index);
  const [boc, ...conLai] = phanTich(html).con;
  const gon = !!boc && !conLai.length && /^(div|article|section|main)$/.test(boc.ten) && laTrong(html.slice(0, boc.dau)) && laTrong(html.slice(boc.cuoi));
  const i = gon ? boc.dong : html.length;
  return html.slice(0, i) + doan + html.slice(i);
}

export function apBaiGon<T extends BaiCms>(post: T): T {
  const g = BAI_GON[post.slug];
  if (!g) return post;
  const goc = String(post.content || '');
  let content = goc;
  const truot: string[] = [];
  const ap = (ra: string | null, mau: string) => {
    if (ra === null) truot.push(mau);
    else content = ra;
    return ra !== null;
  };
  let daBoMuc = false;
  for (const m of g.muc || []) daBoMuc = ap(boMuc(content, m), m) || daBoMuc;
  for (const q of g.hoi || []) ap(boCauHoi(content, q), q);
  for (const d of g.doan || []) ap(boDoan(content, d), d);
  if (g.link) ap(ganLink(content, g.link.doan, g.link.chu, g.link.href), g.link.doan);
  if (g.chen) ap(chenTruocMuc(content, g.chen.truocMuc, g.chen.html), g.chen.truocMuc);
  if (daBoMuc) content = danhSoLai(content);
  // Câu nối đứng thay phần đã bỏ: không bỏ được mục nào (bài trong kho đã đổi) thì không nối.
  if (g.noi && (daBoMuc || !g.muc)) content = themCuoi(content, `<p>${g.noi}</p>`);

  let moi: T = content === goc ? post : { ...post, content };
  for (const [cu, thay] of g.cum || []) {
    let khop = false;
    for (const k of TRUONG_CHU) {
      const ra = moi[k] ? suaCum(moi[k] as string, cu, thay) : null;
      if (ra === null) continue;
      khop = true;
      moi = { ...moi, [k]: ra.trim() };
    }
    if (!khop) truot.push(cu);
  }
  if (moi !== post) moi = { ...moi, date_updated: ngayMoi(post.date_updated, NGAY_SUA) };
  if (truot.length) {
    console.warn(`[bai-gon] ${post.slug}: ${truot.length} chỗ không khớp`, ...truot.map((m) => `${JSON.stringify(m)} gần nhất: ${JSON.stringify(doanGan(goc, m))}`));
  }
  return moi;
}
