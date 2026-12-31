/**
 * Lọc lead trước khi chuyển sang CRM (31/12/2026).
 *
 * Việc của tệp này, theo đúng thứ tự chạy trong /api/lead:
 *   1. Rác: số ảo (0900000000, 0912345678…), tên gõ bừa (asdasd, ....), chữ chèn link → không chuyển đi.
 *   2. Gửi dồn dập từ một nơi, một số đổi tên liên tục → chặn một lúc.
 *   3. Trùng: cùng số + cùng tên (form không có số thì cùng email + cùng tên) đã chuyển rồi, và lần này
 *      không kể thêm điều gì mới → vẫn ghi nhận, KHÔNG đẩy Pancake, không báo tư vấn viên lần nữa.
 *      Khác số, hoặc cùng số khác tên → là người mới, chuyển như thường.
 *
 * Kho: D1 `ANALYTICS_DB` (đã nối sẵn), hai bảng tự tạo khi chạy lần đầu. KHÔNG lưu tên, số, email, IP:
 * chỉ lưu dấu băm có khoá bí mật, đủ để nhận ra "người này gửi rồi" mà không đọc ngược ra được.
 *
 * Luật sống còn: kho hỏng hoặc chậm thì lead vẫn đi như trước khi có tệp này. Không vì lọc mà rơi lead thật.
 */

// ───────── Ngưỡng, đổi ở đây ─────────
export const NGUONG = {
  /** Đúng lần gửi đó lặp lại trong khoảng này (bấm đúp, trang gửi dự phòng hai đường) thì bỏ hẳn lần sau. */
  BAM_DUP_MS: 60_000,
  /** Một lần gửi "đang chuyển" quá lâu là máy chủ đã chết giữa chừng: lần gửi sau được chuyển lại. */
  DANG_GUI_TOI_DA_MS: 90_000,
  /** Bước 2 tới khi bước 1 còn đang chuyển: chờ bước 1 xong, tối đa ngần này lần, mỗi lần CHO_BUOC_TRUOC_MS. */
  CHO_BUOC_TRUOC_LAN: 10,
  CHO_BUOC_TRUOC_MS: 400,
  /** Một số điện thoại (hoặc một email), trong 24 giờ, được chuyển tối đa ngần này TÊN khác nhau. */
  TEN_MOT_SO: 3,
  /**
   * Người cũ (cùng số + cùng tên) gửi lại và lần này có kể thêm điều mới (email, khối lớp, ghi chú…):
   * `true`  = chuyển tiếp phần bổ sung, lời báo cho tư vấn viên ghi "bổ sung thông tin" thay vì "lead mới";
   * `false` = không bao giờ chuyển lại. Khi đó email phụ huynh điền ở bước 2 của form hai bước không tới Pancake.
   */
  CHUYEN_TIN_BO_SUNG: true,
  /** Một người (số + tên), trong 24 giờ, được chuyển tối đa ngần này lần; quá thì chỉ ghi nhận. */
  CHUYEN_MOT_NGUOI: 8,
  MOT_NGAY_MS: 24 * 3600_000,
  /** Một người gửi quá ngần này lần trong một giờ thì bỏ hẳn các lần sau (không gửi cả email tài liệu). */
  LAP_MOT_NGUOI: 20,
  LAP_MOT_NGUOI_MS: 3600_000,
  /** Một địa chỉ mạng, trong 10 phút: từ ngần này lần gửi rác thì chặn mọi lần gửi tiếp theo. */
  RAC_MOT_IP: 5,
  /** …và từ ngần này lần gửi (kể cả lead thật) cũng chặn. Đặt cao: phụ huynh dùng chung Wi-Fi ở ngày hội. */
  GUI_MOT_IP: 300,
  IP_MS: 10 * 60_000,
  /** Một nơi gửi rác dồn dập: mỗi đợt 10 phút chỉ ghi nhật ký ngần này lần bị bỏ đầu tiên (xem conDuocGhi). */
  GHI_RAC_MOT_IP: 40,
  /** Kho trả lời chậm hơn ngần này thì bỏ qua bước lọc, lead đi như thường. */
  CHO_KHO_MS: 2500,
  /** Nhật ký từng lần gửi giữ bấy nhiêu ngày. Bảng nhớ "đã chuyển" thì KHÔNG hết hạn. */
  GIU_NHAT_KY_NGAY: 90,
};
/**
 * Phụ huynh cũ điền một FORM KHÁC mà không kể thêm gì mới: `false` = coi là trùng (đúng lời chủ trường:
 * "ghi nhận lần đầu tiên là được"); `true` = coi là tin mới, chuyển và báo tư vấn viên.
 */
export const FORM_KHAC_LA_TIN_MOI = false;

/** Kết quả tính là rác khi đếm theo địa chỉ mạng. Số sai dạng (gõ thiếu số) là nhầm thật, không tính. */
const RAC = ['bot', 'ten_rac', 'so_ao'];

// ───────── Luật thuần, không đụng kho ─────────

const boDau = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');

/** Tên để so: bỏ dấu, chữ thường, bỏ ký hiệu, gộp khoảng trắng. "Nguyễn  Văn A." = "nguyen van a". */
export function chuanTen(ten) {
  return boDau(ten).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

/**
 * Số di động Việt Nam (đã chuẩn hoá về 0xxxxxxxxx) không thể là số thật của một phụ huynh.
 * Trả '' nếu ổn, hoặc lý do. Số nước ngoài (+…) không xét.
 * SỬA Ở ĐÂY THÌ SỬA CẢ public/js/lead-form-2step.js (form kiểm trước để báo lỗi ngay trên ô).
 */
export function soAo(so) {
  const s = String(so || '');
  if (!/^0\d{9}$/.test(s)) return '';
  if (/(\d)\1{6}/.test(s)) return 'lap_so'; // 7 số giống nhau liền nhau: 0900000000, 0911111111
  if (/^(\d\d)\1{4}$/.test(s)) return 'lap_cap'; // 0909090909
  let tien = 1;
  let lui = 1;
  for (let i = 1; i < s.length; i++) {
    const d = s.charCodeAt(i) - s.charCodeAt(i - 1);
    tien = d === 1 ? tien + 1 : 1;
    lui = d === -1 ? lui + 1 : 1;
    if (tien >= 7 || lui >= 7) return 'day_so'; // 0912345678, 0987654321
  }
  return '';
}

const LINK = /https?:\/\/|www\.|<\s*\/?\s*[a-z][^>]*>|\[url|\bhref\s*=/i;
// Ba phím liền nhau trên bàn phím. Hàng trên tách riêng vì có trong tên thật (Robert, Werner).
const baPhim = (hang) => {
  const o = new Set();
  for (const h of hang) for (const x of [h, [...h].reverse().join('')]) for (let i = 0; i + 3 <= x.length; i++) o.add(x.slice(i, i + 3));
  return o;
};
const PHIM_GIUA_DUOI = baPhim(['asdfghjkl', 'zxcvbnm']);
const PHIM_TREN = baPhim(['qwertyuiop']);
const dem = (tu, bo) => { let n = 0; for (let i = 0; i + 3 <= tu.length; i++) if (bo.has(tu.slice(i, i + 3))) n++; return n; };
const TEN_GIA = new Set(['abc', 'abcd', 'abcde', 'abcdef', 'xyz', 'abcxyz', 'abc xyz']);

/**
 * Tên không phải tên người. Trả '' (ổn), 'bot' (chèn link, thẻ HTML) hoặc 'rac' (gõ bừa).
 * Cố ý dễ dãi, thà sót rác còn hơn chặn nhầm người thật: tên một chữ, tên không dấu, tên gõ Telex chưa
 * bật bộ gõ, tên viết tắt chữ hoa (PHHS), tên nước ngoài, tên chữ Hàn/Trung/Nhật đều qua.
 * Ô tên để trống cũng qua (nhiều form chỉ hỏi số).
 * SỬA Ở ĐÂY THÌ SỬA CẢ public/js/lead-form-2step.js (form kiểm trước để báo lỗi ngay trên ô).
 */
export function tenRac(ten) {
  const goc = String(ten ?? '').trim();
  if (!goc) return '';
  if (LINK.test(goc)) return 'bot';
  if (goc.length > 80) return 'rac';
  const khongDau = boDau(goc);
  const chu = khongDau.toLowerCase();
  if (!/\p{L}/u.test(chu)) return 'rac'; // "123", "....", toàn biểu tượng
  const tu = chu.match(/\p{L}+/gu) || [];
  if (tu.some((t) => /(.)\1\1/u.test(t) && t !== 'iii')) return 'rac'; // "aaa", "xxxxx"
  // Từ đây chỉ xét chữ La-tinh.
  if (/[^\u0000-\u024f]/.test(tu.join(''))) return '';
  if (TEN_GIA.has(tu.join(' '))) return 'rac';
  if (tu.length === 1 && tu[0].length === 3 && (PHIM_GIUA_DUOI.has(tu[0]) || tu[0] === 'qwe' || tu[0] === 'ewq')) return 'rac'; // "asd", "jkl"
  const tuGoc = khongDau.match(/\p{L}+/gu) || [];
  for (let i = 0; i < tu.length; i++) {
    const t = tu[i];
    if (t.length < 4) continue;
    // Bốn chữ trở lên mà không có nguyên âm: "sdgh". Viết tắt toàn chữ hoa (PHHS, NTBN) thì cho qua.
    if (!/[aeiouy]/.test(t) && !(t.length <= 5 && tuGoc[i] === tuGoc[i].toUpperCase())) return 'rac';
    if (/[^aeiouy]{7}/.test(t)) return 'rac'; // bảy phụ âm liền nhau
    if (/^([^aeiouy]{2})\1+$/.test(t)) return 'rac'; // "sdsd", "jkjk"
    if (dem(t, PHIM_GIUA_DUOI) >= 2 || dem(t, PHIM_TREN) >= 3 || /^(qwe|zxc)/.test(t)) return 'rac'; // "asdf", "asdasd", "qwerty"
  }
  return '';
}

/** Ghi chú, tên con, khu vực chèn link kiểu thư rác (hai link trở lên, hoặc thẻ HTML/BBCode). */
export function chenLink(chu) {
  const s = String(chu ?? '');
  return /\[url|<\s*a\s|<\s*script|\bhref\s*=/i.test(s) || (s.match(/https?:\/\//gi) || []).length >= 2;
}

/**
 * Email do form tự dựng khi không hỏi email ("<số>@no-email.truongvietanh.com", "exit-intent@…"): không phải
 * cách liên hệ với phụ huynh, nên không cứu được lead có số sai và không tính là điều khách kể thêm.
 */
export function emailTuDung(email) {
  return /@no-email\.|^exit-intent@truongvietanh\.com$/i.test(String(email ?? '').trim());
}

/** Tên người gửi. Vài trang gửi tên bằng khoá khác với khoá máy chủ đang đọc (full_name, name). */
export function tenGui(raw, data) {
  for (const v of [data && data.fullName, raw && raw.full_name, raw && raw.parentName, raw && raw.name]) {
    if (typeof v === 'string' && v.trim()) return v.trim();
  }
  return '';
}

// Khoá chỉ là kỹ thuật, đo lường, hoặc đã nằm trong "người gửi": không tính là điều khách kể thêm.
const KHOA_BO = /^(step|partial|source|funnel|funnel_?code|form_?id|form_?name|page|page_?url|page_?title|page_variant|variant|landing|landing_page|referrer|timestamp|submitted_?at|hp|tags|consent|user_agent|va_dau|va_qs|ref|src|role|phone|phone_cc|full_?name|parent_?name|name|email)$/i;
const KHOA_BO_DAU = /^(utm|pke_|gclid|fbclid|ttclid|gbraid|wbraid|msclkid|_)|token|captcha|nonce/i;
const BI_DANH = { school_level: 'schoolLevel', child_name: 'childName', childGrade: 'grade', khu_vuc: 'province', ghi_chu: 'note', nhu_cau: 'note', notes: 'note', quiz_score: 'quizScore', quiz_level: 'quizLevel', quiz_answers: 'quizAnswers' };
const gon = (v) => boDau(v).toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 4000);

/**
 * Những điều khách kể trong lần gửi này, mỗi mục một chuỗi "khoá=giá trị" đã gọn.
 * Lấy mọi ô form gửi lên trừ khoá kỹ thuật, nên form có ô lạ (ngày hẹn, cơ sở…) vẫn được tính:
 * khoá lạ thì coi là tin mới và chuyển đi, không bao giờ vì khoá lạ mà nuốt mất tin.
 * `data` là lead sau normalizeFormData; `dayDu` = lần gửi đủ (không phải bước 1).
 */
export function mucTin(raw, data, dayDu = true) {
  const ra = new Set();
  const them = (k, v) => {
    if (v === null || v === undefined || v === false || v === 0) return;
    const chu = typeof v === 'object' ? JSON.stringify(v) : String(v);
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:/.test(chu) || /^\d{12,}$/.test(chu)) return; // dấu thời gian
    const g = gon(chu);
    if (g && g !== '[]' && g !== '{}') ra.add(k + '=' + g);
  };
  for (const [k, v] of Object.entries(raw || {})) {
    if (KHOA_BO.test(k) || KHOA_BO_DAU.test(k)) continue;
    them(BI_DANH[k] || k, v);
  }
  // Số là định danh thì email là điều kể thêm. Email tự dựng khi form không hỏi email thì không tính.
  if (data.phone && data.email && !emailTuDung(data.email)) them('email', data.email);
  // Hành trình của khách đã đồng ý cookie chỉ ghi vào CRM ở lần gửi đủ, và đổi theo từng lượt xem:
  // chỉ tính "đã có hay chưa", không tính nội dung.
  if (dayDu && data.hanhTrinh) ra.add('hanhTrinh=co');
  if (FORM_KHAC_LA_TIN_MOI && data.source) them('nguon', data.source);
  return [...ra].sort().slice(0, 80);
}

// ───────── Dấu băm ─────────

async function taoBam(env) {
  const khoa = (env && (env.LEAD_LOG_KEY || env.PANCAKE_API_KEY || env.GHL_API_KEY)) || 'truongvietanh-loc-lead';
  const enc = new TextEncoder();
  const k = await crypto.subtle.importKey('raw', enc.encode('loc-lead:' + khoa), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return async (chu, dai = 32) => {
    const mac = await crypto.subtle.sign('HMAC', k, enc.encode(chu));
    return [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, dai);
  };
}

/** Địa chỉ mạng để đếm: IPv4 giữ nguyên; IPv6 lấy 64 bit đầu (nhà mạng cấp cả dải /64 cho một máy). */
export function mangIp(ip) {
  const s = String(ip || '').trim().toLowerCase();
  if (!s.includes(':')) return s;
  const [dau, cuoi] = s.split('::');
  const a = dau ? dau.split(':') : [];
  const b = cuoi ? cuoi.split(':') : [];
  const du = s.includes('::') ? [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill('0'), ...b] : a;
  return du.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, '')).join(':') + '::/64';
}

// ───────── Kho D1 ─────────

/** Cùng nội dung với migrations/0003_lead_loc.sql (có test giữ cho hai bên khớp nhau). */
export const BANG_LEAD = [
  `CREATE TABLE IF NOT EXISTS lead_da_gui (
  khoa TEXT NOT NULL,
  nd TEXT NOT NULL,
  so TEXT NOT NULL DEFAULT '',
  tin TEXT NOT NULL DEFAULT '',
  buoc TEXT NOT NULL DEFAULT 'full',
  nguon TEXT NOT NULL DEFAULT '',
  trang_thai TEXT NOT NULL DEFAULT 'dang',
  ts INTEGER NOT NULL,
  ts_dang INTEGER NOT NULL,
  ts_xong INTEGER NOT NULL DEFAULT 0,
  ts_truoc INTEGER NOT NULL DEFAULT 0,
  ts_cuoi INTEGER NOT NULL,
  lan INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (khoa, nd)
)`,
  'CREATE INDEX IF NOT EXISTS idx_lead_da_gui_so ON lead_da_gui(so, ts)',
  `CREATE TABLE IF NOT EXISTS lead_nhat_ky (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts INTEGER NOT NULL,
  day TEXT NOT NULL,
  ket_qua TEXT NOT NULL,
  ly_do TEXT NOT NULL DEFAULT '',
  nguon TEXT NOT NULL DEFAULT '',
  trang TEXT NOT NULL DEFAULT '',
  buoc TEXT NOT NULL DEFAULT '',
  khoa TEXT NOT NULL DEFAULT '',
  ip TEXT NOT NULL DEFAULT ''
)`,
  'CREATE INDEX IF NOT EXISTS idx_lead_nhat_ky_ip ON lead_nhat_ky(ip, ts)',
  'CREATE INDEX IF NOT EXISTS idx_lead_nhat_ky_khoa ON lead_nhat_ky(khoa, ts)',
  'CREATE INDEX IF NOT EXISTS idx_lead_nhat_ky_day ON lead_nhat_ky(day, ket_qua)',
];

/** Chờ kho có hạn: kho treo thì coi như hỏng, không giữ lead lại. */
function coHan(viec, ms = NGUONG.CHO_KHO_MS) {
  let hen;
  return Promise.race([
    Promise.resolve(viec),
    new Promise((_, tu) => { hen = setTimeout(() => tu(new Error('kho không trả lời sau ' + Math.round(ms) + 'ms')), ms); }),
  ]).finally(() => clearTimeout(hen));
}
const ngu = (ms) => new Promise((r) => setTimeout(r, ms));

const daCoBang = new WeakSet();
async function kho(env) {
  const db = env && env.ANALYTICS_DB;
  if (!db) return null;
  if (!daCoBang.has(db)) {
    await coHan(db.batch(BANG_LEAD.map((sql) => db.prepare(sql))));
    daCoBang.add(db);
  }
  return db;
}

const ngayVN = (ms) => new Date(ms + 7 * 3600_000).toISOString().slice(0, 10);
const duongDan = (page) => { try { return new URL(page, 'https://truongvietanh.com').pathname.slice(0, 200); } catch { return ''; } };

async function dauIp(request, bam) {
  const ip = (request && request.headers && request.headers.get('CF-Connecting-IP')) || '';
  return ip ? bam('ip|' + mangIp(ip), 24) : '';
}

function dongNhatKy(db, luc, o) {
  return db
    .prepare('INSERT INTO lead_nhat_ky (ts, day, ket_qua, ly_do, nguon, trang, buoc, khoa, ip) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(luc, ngayVN(luc), o.ketQua, o.lyDo || '', o.nguon || '', o.trang || '', o.buoc || '', o.khoa || '', o.ip || '');
}

/**
 * Lần gửi bị bỏ (rác, bị chặn, bấm đúp) có còn được ghi nhật ký không. Kho D1 này dùng chung với máy đo
 * lượt xem: một nơi gửi rác dồn dập không được ăn hết lượt ghi của cả hai. Đếm trong bộ nhớ của từng phiên
 * chạy worker, theo từng đợt 10 phút; chỉ GHI_RAC_MOT_IP dòng đầu của mỗi nơi được ghi (đủ cho luật chặn).
 */
const soLanGhi = new WeakMap();
function conDuocGhi(db, ip, luc) {
  const dot = Math.floor(luc / NGUONG.IP_MS);
  let s = soLanGhi.get(db);
  if (!s || s.dot !== dot) soLanGhi.set(db, (s = { dot, dem: new Map() }));
  const n = (s.dem.get(ip) || 0) + 1;
  s.dem.set(ip, n);
  return n <= NGUONG.GHI_RAC_MOT_IP;
}

/**
 * Ghi một dòng nhật ký cho lần gửi bị dừng ngay ở cổng (bẫy bot, số ảo…). Không bao giờ ném lỗi.
 * `raw` là thân yêu cầu gốc: chỉ lấy mã phễu, trang và bước, không lấy tên hay số.
 */
export async function ghiNhatKyLead(env, request, raw, ketQua, lyDo = '', luc = Date.now()) {
  try {
    const db = await kho(env);
    if (!db) return;
    const bam = await taoBam(env);
    const ip = await dauIp(request, bam);
    if (!conDuocGhi(db, ip, luc)) return;
    await coHan(dongNhatKy(db, luc, {
      ketQua,
      lyDo,
      nguon: String((raw && (raw.source || raw.funnelCode || raw.funnel_code || raw.page_variant)) || '').slice(0, 80),
      trang: duongDan((raw && (raw.page || raw.page_url)) || ''),
      buoc: raw && raw.step === 'partial_capture' ? 'partial' : 'full',
      ip,
    }).run());
  } catch (err) {
    console.warn('[lead] không ghi được nhật ký lọc: ' + err.message);
  }
}

const tuChoi = (status, error, code, field) => ({ status, body: { success: false, error, code, ...(field ? { field } : {}) } });
/** Nhận mà không chuyển: trả đúng câu "thành công" trơn, không để lộ là đã bị lọc. */
const NHAN_IM = { status: 200, body: { success: true } };

/** Lead có số thì phải tới được Pancake; lead chỉ có email thì phải tới được GHL (nếu phễu đó đi GHL). */
function daToiNoi(results, data) {
  const r = data.phone ? results.pancake : results.ghl;
  if (!r) return !data.phone;
  return !r.error && (r.skipped === true || (r.status >= 200 && r.status < 300));
}

const MAC_DINH = { ketQua: 'moi', lyDo: '', traLoi: null, chiKhach: false, taoCoHoi: true, lapLai: false, tenKhac: false };

/**
 * Xét một lead đã qua kiểm số. Trả:
 *   traLoi   — có thì /api/lead trả ngay câu này, không chuyển lead đi đâu;
 *   chiKhach — true: lần gửi trùng. Vẫn lo phần của phụ huynh (email tài liệu, gắn thẻ) nhưng không đẩy
 *              Pancake, không báo tư vấn viên;
 *   taoCoHoi — có tạo cơ hội trong GHL không (lần gửi đủ đầu tiên của một người thì có);
 *   lapLai   — người này đã được chuyển trước đó, lần này là bổ sung thông tin;
 *   tenKhac  — số này đã được chuyển trước đó dưới một tên khác;
 *   xong(results) — gọi sau khi chuyển xong để chốt sổ.
 */
export async function xetLead({ raw, data, request, env, luc = Date.now() }) {
  const khongLoc = () => ({ ...MAC_DINH, xong: async () => {} });
  const buoc = data.step === 'partial_capture' ? 'partial' : 'full';
  const nguon = String(data.source || '').slice(0, 80);
  const ten = tenGui(raw, data);

  // Dừng ngay ở cổng, không cần kho.
  let dung = null;
  if (/^smoke-test$/i.test(nguon)) {
    dung = ['thu', 'smoke-test', NHAN_IM]; // lead thử của scripts/smoke-test.mjs: nhận, không chuyển
  } else {
    const loaiTen = tenRac(ten);
    // Chắc chắn do máy: trả "thành công" để máy không thử cách khác.
    if (loaiTen === 'bot' || chenLink(data.note) || chenLink(data.childName) || chenLink(data.province)) dung = ['bot', 'chen_link', NHAN_IM];
    // Tên gõ bừa: báo lỗi để người thật sửa.
    else if (loaiTen === 'rac') dung = ['ten_rac', '', tuChoi(400, 'Vui lòng nhập họ tên của anh/chị.', 'ten_rac', 'fullName')];
  }
  if (dung) {
    if (dung[0] === 'bot') console.warn('[lead] bỏ lead chèn link, nguồn ' + nguon);
    await ghiNhatKyLead(env, request, raw, dung[0], dung[1], luc);
    return { ...khongLoc(), ketQua: dung[0], lyDo: dung[1], traLoi: dung[2] };
  }

  // Bước 1 chỉ có email (hoặc có số mà chưa có tên) không được chuyển đi đâu cả, nên không tính là "đã gửi".
  if (buoc === 'partial' && !(data.phone && data.fullName)) return khongLoc();

  try {
    return await xetTrongKho({ raw, data, request, env, luc, buoc, nguon, ten });
  } catch (err) {
    console.warn('[lead] lọc trùng không chạy được, lead đi như thường: ' + err.message);
    return khongLoc();
  }
}

async function xetTrongKho({ raw, data, request, env, luc, buoc, nguon, ten }) {
  const ra = { ...MAC_DINH, xong: async () => {} };
  const db = await kho(env);
  if (!db) return ra;
  // Cả đoạn hỏi kho chỉ được tốn CHO_KHO_MS; quá thì ném lỗi, người gọi cho lead đi như thường.
  let hetHan = performance.now() + NGUONG.CHO_KHO_MS;
  const goi = (viec) => coHan(viec, Math.max(1, hetHan - performance.now()));

  const bam = await taoBam(env);
  const dong = { nguon, trang: duongDan(data.page), buoc, khoa: '', ip: await dauIp(request, bam) };
  const dung = async (ketQua, lyDo, traLoi) => {
    try {
      if (conDuocGhi(db, dong.ip, luc)) await coHan(dongNhatKy(db, luc, { ...dong, ketQua, lyDo }).run());
    } catch (err) {
      console.warn('[lead] nhật ký lọc: ' + err.message);
    }
    return { ...ra, ketQua, lyDo, traLoi };
  };

  // Gửi dồn dập từ một địa chỉ mạng. Lần đã bị chặn không cộng vào số đếm, nên hết đợt là tự mở lại.
  if (dong.ip) {
    const d = await goi(db
      .prepare(`SELECT COALESCE(SUM(CASE WHEN ket_qua IN (${RAC.map(() => '?').join(',')}) THEN 1 ELSE 0 END), 0) AS rac, COALESCE(SUM(CASE WHEN ket_qua <> 'chan' THEN 1 ELSE 0 END), 0) AS tong FROM lead_nhat_ky WHERE ip = ? AND ts > ?`)
      .bind(...RAC, dong.ip, luc - NGUONG.IP_MS)
      .first());
    const lyDo = d && d.rac >= NGUONG.RAC_MOT_IP ? 'rac_lien_tuc' : d && d.tong >= NGUONG.GUI_MOT_IP ? 'qua_nhieu' : '';
    if (lyDo) return dung('chan', lyDo, tuChoi(429, 'Anh/chị gửi quá nhiều lần trong ít phút. Vui lòng thử lại sau, hoặc gọi 0916 961 409.', 'chan'));
  }

  // Người gửi: số + tên; form không có số thì email + tên.
  const lienHe = data.phone ? 'p|' + data.phone.replace(/^\+/, '') : data.email ? 'e|' + String(data.email).trim().toLowerCase() : '';
  if (!lienHe) return ra;
  const so = await bam(lienHe, 24);
  const khoa = await bam(lienHe + '|' + chuanTen(ten));
  dong.khoa = khoa;

  // Một người gửi liên tục: bỏ hẳn, trả "thành công" vì trường đã có thông tin của họ rồi.
  const lap = await goi(db.prepare('SELECT COUNT(*) AS n FROM lead_nhat_ky WHERE khoa = ? AND ts > ?').bind(khoa, luc - NGUONG.LAP_MOT_NGUOI_MS).first());
  if (lap && lap.n >= NGUONG.LAP_MOT_NGUOI) return dung('chan', 'lap_lai', NHAN_IM);

  const muc = mucTin(raw, data, buoc === 'full');
  const tin = await Promise.all(muc.map((m) => bam(khoa + '|' + m, 10)));
  const nd = await bam([khoa, buoc, nguon, ...tin].join('|'));

  // Mọi dòng của số này (mọi tên).
  const docCu = async () => (await goi(db.prepare('SELECT khoa, nd, tin, buoc, trang_thai, ts, ts_dang FROM lead_da_gui WHERE so = ?').bind(so).all())).results || [];
  let cu = await docCu();

  // Một số mà đổi tên liên tục.
  if (!cu.some((r) => r.khoa === khoa)) {
    const tenKhac = new Set(cu.filter((r) => r.ts > luc - NGUONG.MOT_NGAY_MS).map((r) => r.khoa));
    if (tenKhac.size >= NGUONG.TEN_MOT_SO) {
      return dung('chan', 'nhieu_ten_mot_so', tuChoi(429, 'Thông tin liên hệ này đã được đăng ký nhiều lần hôm nay. Nhà trường đã nhận và sẽ gọi lại cho anh/chị.', 'chan'));
    }
  }

  // Giữ chỗ. Chỉ một yêu cầu chèn được dòng này, dù hai yêu cầu giống hệt tới cùng lúc.
  const cho = await goi(db
    .prepare(`INSERT INTO lead_da_gui (khoa, nd, so, tin, buoc, nguon, trang_thai, ts, ts_dang, ts_cuoi) VALUES (?, ?, ?, ?, ?, ?, 'dang', ?, ?, ?)
ON CONFLICT(khoa, nd) DO UPDATE SET lan = lan + 1, ts_truoc = ts_cuoi, ts_cuoi = excluded.ts_cuoi
RETURNING lan, trang_thai, ts_dang, ts_truoc`)
    .bind(khoa, nd, so, tin.join(' '), buoc, nguon, luc, luc, luc)
    .first());
  if (!cho) return ra;
  const datTrangThai = (trangThai) => db.prepare('UPDATE lead_da_gui SET trang_thai = ?, ts_xong = ? WHERE khoa = ? AND nd = ?').bind(trangThai, luc, khoa, nd);

  if (cho.lan > 1) {
    // Đúng lần gửi này (cùng người, cùng form, cùng nội dung) đã tới trước đó.
    const tt = cho.trang_thai;
    if (tt === 'loi' || (tt === 'dang' && luc - cho.ts_dang >= NGUONG.DANG_GUI_TOI_DA_MS)) {
      // Lần trước chuyển hỏng hoặc chết giữa chừng: giành lại quyền chuyển.
      const gianh = await goi(db
        .prepare("UPDATE lead_da_gui SET trang_thai = 'dang', ts_dang = ? WHERE khoa = ? AND nd = ? AND (trang_thai = 'loi' OR (trang_thai = 'dang' AND ts_dang <= ?)) RETURNING khoa")
        .bind(luc, khoa, nd, luc - NGUONG.DANG_GUI_TOI_DA_MS)
        .first());
      if (!gianh) return dung('bam_dup', 'dang', NHAN_IM);
      ra.ketQua = 'gui_lai';
    } else if (tt === 'dang' || luc - cho.ts_truoc < NGUONG.BAM_DUP_MS) {
      return dung('bam_dup', tt, NHAN_IM);
    } else {
      ra.ketQua = 'trung';
      ra.lyDo = 'lap_noi_dung';
      ra.chiKhach = true;
      ra.taoCoHoi = false;
    }
  } else {
    // Lần gửi này chưa từng có. Đọc lại sau khi giữ chỗ để thấy cả lần gửi tới cùng lúc.
    cu = await docCu();
    // Bước trước của chính người này còn đang chuyển (bấm "Bỏ qua" rất nhanh ở bước 2) thì chờ nó xong.
    // Chỉ chờ lần gửi tới TRƯỚC mình, để hai lần gửi không đứng chờ nhau.
    const conDang = () => cu.some((r) => r.khoa === khoa && r.nd !== nd && r.trang_thai === 'dang' &&
      luc - r.ts_dang < NGUONG.DANG_GUI_TOI_DA_MS && (r.ts_dang < luc || (r.ts_dang === luc && r.nd < nd)));
    if (conDang()) {
      hetHan = performance.now() + NGUONG.CHO_BUOC_TRUOC_LAN * (NGUONG.CHO_BUOC_TRUOC_MS + 600);
      for (let i = 0; i < NGUONG.CHO_BUOC_TRUOC_LAN && conDang(); i++) {
        await ngu(NGUONG.CHO_BUOC_TRUOC_MS);
        cu = await docCu();
      }
      hetHan = performance.now() + NGUONG.CHO_KHO_MS;
    }
    const cuaToi = cu.filter((r) => r.khoa === khoa && r.nd !== nd);
    const daChuyen = cuaToi.filter((r) => r.trang_thai === 'xong');
    if (daChuyen.length) {
      const daCo = new Set(daChuyen.flatMap((r) => String(r.tin || '').split(' ')));
      const coTinMoi = tin.some((t) => !daCo.has(t));
      const quaNhieu = daChuyen.filter((r) => r.ts > luc - NGUONG.MOT_NGAY_MS).length >= NGUONG.CHUYEN_MOT_NGUOI;
      if (coTinMoi && !quaNhieu && NGUONG.CHUYEN_TIN_BO_SUNG) {
        ra.ketQua = 'bo_sung';
        ra.lapLai = true;
      } else {
        ra.ketQua = 'trung';
        ra.lyDo = !coTinMoi ? 'khong_tin_moi' : quaNhieu ? 'qua_nhieu_lan' : 'tat_bo_sung';
        ra.chiKhach = true;
        // Bước 2 không kể thêm gì vẫn là lần gửi đủ đầu tiên: GHL chưa biết người này.
        ra.taoCoHoi = buoc === 'full' && !cuaToi.some((r) => r.buoc === 'full' && (r.trang_thai === 'xong' || r.trang_thai === 'trung'));
        await goi(datTrangThai('trung').run());
      }
    }
  }

  // Số này đã vào Pancake dưới tên khác: Pancake giữ một hồ sơ cho mỗi số, nên tên mới phải ghi vào ghi chú.
  const dauTien = cu.filter((r) => r.trang_thai === 'xong').sort((a, b) => a.ts - b.ts)[0];
  ra.tenKhac = !!data.phone && !!ten && !!dauTien && dauTien.khoa !== khoa;

  ra.xong = async (results) => {
    try {
      const lenh = [dongNhatKy(db, luc, { ...dong, ketQua: ra.ketQua, lyDo: ra.lyDo })];
      if (!ra.chiKhach) lenh.push(datTrangThai(daToiNoi(results || {}, data) ? 'xong' : 'loi'));
      await coHan(db.batch(lenh));
    } catch (err) {
      console.warn('[lead] không chốt được sổ lọc lead: ' + err.message);
    }
  };
  return ra;
}

/** Số liệu theo ngày cho người quản trị: bao nhiêu lead chuyển đi, bao nhiêu lần trùng, rác, bị chặn. Chỉ con số. */
export async function thongKeLocLead(env, tu, den) {
  let db = null;
  try { db = await kho(env); } catch { db = null; }
  if (!db) return { status: 503, body: { error: 'ANALYTICS_DB binding not configured' } };
  const ok = (d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d || ''));
  const a = ok(tu) ? tu : ngayVN(Date.now() - 29 * 86400_000);
  const b = ok(den) ? den : ngayVN(Date.now());
  const dong = (await db
    .prepare('SELECT day, ket_qua, COUNT(*) AS n FROM lead_nhat_ky WHERE day >= ? AND day <= ? GROUP BY day, ket_qua ORDER BY day')
    .bind(a, b)
    .all()).results || [];
  const ngay = {};
  const tong = {};
  for (const r of dong) {
    (ngay[r.day] = ngay[r.day] || {})[r.ket_qua] = r.n;
    tong[r.ket_qua] = (tong[r.ket_qua] || 0) + r.n;
  }
  return { status: 200, body: { from: a, to: b, total: tong, days: ngay } };
}

/** Dọn nhật ký cũ (cron hằng ngày). Bảng "đã chuyển" không dọn. */
export async function donNhatKyLead(env, luc = Date.now()) {
  try {
    const db = await kho(env);
    if (db) await db.prepare('DELETE FROM lead_nhat_ky WHERE ts < ?').bind(luc - NGUONG.GIU_NHAT_KY_NGAY * 86400_000).run();
  } catch (err) {
    console.warn('[cron] dọn nhật ký lọc lead: ' + err.message);
  }
}
