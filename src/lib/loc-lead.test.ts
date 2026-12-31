// Lọc lead ở /api/lead: trùng, rác, gửi dồn dập. Mọi dịch vụ ngoài đều là giả; kho D1 là SQLite trong bộ nhớ.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import vm from 'node:vm';
import worker from '../staging-worker.js';
import { BANG_LEAD, NGUONG, chuanTen, soAo, tenRac, chenLink, mucTin, mangIp, tenGui, emailTuDung, donNhatKyLead } from './loc-lead.js';
import { ghiLuotXem, setKhach } from './khach-cookie.js';

const O = 'https://truongvietanh.com';
const PHUT = 60_000;
const GIO = 60 * PHUT;
const ngu = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** D1 giả: cùng giao diện prepare/bind/run/all/first/batch, chạy SQL thật trên SQLite trong bộ nhớ. */
function d1Gia() {
  const db = new DatabaseSync(':memory:');
  const lenh = (sql: string, args: any[] = []): any => ({
    bind: (...a: any[]) => lenh(sql, a),
    async run() { const r = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(r.changes) } }; },
    async all() { return { success: true, results: db.prepare(sql).all(...args) }; },
    async first() { return db.prepare(sql).get(...args) ?? null; },
  });
  return {
    prepare: (sql: string) => lenh(sql),
    async batch(ds: any[]) { const o = []; for (const d of ds) o.push(await d.run()); return o; },
    doc: (sql: string, ...a: any[]) => db.prepare(sql).all(...a) as any[],
    chay: (sql: string, ...a: any[]) => db.prepare(sql).run(...a),
  };
}

let db: ReturnType<typeof d1Gia>;
let pancake: Map<string, any>; // số → hồ sơ đang có trong Pancake giả
let pancakeHong = false;
let pancakeCham = 0; // Pancake giả trả lời chậm bấy nhiêu mili giây
let ngoai: { pancake: any[]; ghl: any[]; coHoi: any[]; zalo: string[]; thuSales: string[]; goi: number };
let gio = 0;
const qua = (ms: number) => { gio += ms; vi.setSystemTime(gio); };

/** Gửi một lead. Trả những gì đã đi ra ngoài trong lúc lần gửi này chạy. */
async function gui(body: object, { ip = '1.1.1.1', env = {} as object, cookie = '' } = {}) {
  const t = { pancake: ngoai.pancake.length, ghl: ngoai.ghl.length, coHoi: ngoai.coHoi.length, zalo: ngoai.zalo.length, thuSales: ngoai.thuSales.length, goi: ngoai.goi };
  const headers: Record<string, string> = { 'CF-Connecting-IP': ip };
  if (cookie) headers.Cookie = cookie;
  const req = new Request(O + '/api/lead', { method: 'POST', body: JSON.stringify(body), headers });
  const ENV = { GHL_API_KEY: 'gia', PANCAKE_API_KEY: 'gia', ZALO_OA_TOKEN: 'gia', ZALO_SALES_USER_ID: 'gia', ANALYTICS_DB: db, ...env };
  const r = await (worker as any).fetch(req, ENV, { waitUntil() {} });
  return {
    status: r.status as number,
    json: await r.json().catch(() => null),
    pancake: ngoai.pancake.slice(t.pancake),
    ghl: ngoai.ghl.slice(t.ghl),
    coHoi: ngoai.coHoi.slice(t.coHoi),
    zalo: ngoai.zalo.slice(t.zalo),
    thuSales: ngoai.thuSales.slice(t.thuSales),
    goi: ngoai.goi - t.goi,
  };
}
const nhatKy = () => db.doc('SELECT ket_qua, ly_do, nguon, buoc FROM lead_nhat_ky ORDER BY id');
const ketQua = () => nhatKy().map((d) => d.ket_qua);
const me = { fullName: 'Nguyễn Thị Lan', phone: '0938417265', source: 'lien-he-page', page: O + '/lien-he/' };

beforeEach(() => {
  db = d1Gia();
  pancake = new Map();
  pancakeHong = false;
  pancakeCham = 0;
  ngoai = { pancake: [], ghl: [], coHoi: [], zalo: [], thuSales: [], goi: 0 };
  gio = Date.UTC(2026, 11, 31, 3, 0, 0); // 10:00 ngày 31/12/2026 giờ Việt Nam
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(gio);
  vi.stubGlobal('fetch', vi.fn(async (u: any, init: any = {}) => {
    const url = String(u);
    ngoai.goi++;
    const json = (b: object, status = 200) => new Response(JSON.stringify(b), { status });
    if (url.includes('crm.pancake.vn')) {
      if (init.method !== 'POST') return json({ data: { entries: [...pancake.values()] } });
      if (pancakeCham) await ngu(pancakeCham);
      if (pancakeHong) return json({ message: 'server error' }, 500);
      const rec = JSON.parse(init.body).record;
      ngoai.pancake.push(rec);
      if (rec.id) {
        const cu = [...pancake.values()].find((x) => x.id === rec.id);
        if (cu) Object.assign(cu, rec);
        return json({ data: { id: rec.id } });
      }
      if (pancake.has(rec.phone_number)) return json({ message: 'phone_number already exists' }, 422);
      pancake.set(rec.phone_number, { ...rec, id: 'r' + (pancake.size + 1), phone_number: [rec.phone_number] });
      return json({ data: { id: 'r' + pancake.size } });
    }
    if (url.includes('/contacts/upsert')) ngoai.ghl.push(JSON.parse(init.body));
    if (url.includes('/opportunities/')) ngoai.coHoi.push(JSON.parse(init.body));
    if (url.includes('openapi.zalo.me')) ngoai.zalo.push(JSON.parse(init.body).message.text);
    if (url.includes('mailchannels')) ngoai.thuSales.push(JSON.parse(init.body).subject);
    return json({ contact: { id: 'c1' } });
  }));
});
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

// Bộ mẫu dùng chung cho luật của máy chủ và luật của form (hai bên phải ra cùng kết quả).
const SO_AO = ['0900000000', '0911111111', '0988888888', '0999999999', '0333333333', '0900000001', '0912345678', '0987654321', '0901234567', '0909090909', '0808080808', '0345678901'];
const SO_THAT = ['0938417265', '0916961409', '0909123456', '0912666666', '0599999932', '0356780042', '0778899123', '0912121212', '+61412345678', ''];
const TEN_THAT = [
  'Nguyễn Thị Lan', 'nguyen van a', 'Lan', 'Vy', 'Hà', 'Ý', 'A', 'Trần Thị Thuỷ', 'Quyên', 'Tuyết', 'Uyên', 'Hữu Lưu', 'Khuỷu', 'Mẹ bé Sữa', 'Chị Hoa - PH bé Minh',
  'PHHS Lan', 'PHHS', 'NTBN', 'Ms. Hương', 'Mr Bình', 'Ng Văn Tèo', 'Ng Th Lan', 'Trương Thị Mỹ Duyên', 'Đỗ Đức Đạt', 'Nguyeenx Thij Lan', 'Traanf Vawn Huwowng',
  'Robert Werner', 'John Smith III', 'Schwarzkopf', 'Kirschstein', 'Lindsay', 'Asdrubal', 'Andrew Poitier', 'Mimi', 'Xuxu', 'Sasa', 'Dada', 'Mẹ Kiki', 'Lan <3',
  'Yui', '김민수', '王伟', 'やまだ はなこ', 'Иван Петров', 'Lan 0909', 'TEST', 'Thu Nghiem', '',
];
const TEN_RAC = ['asd', 'asdf', 'ASDF', 'asdasd', 'Asdasd', 'sdfsdf', 'dfgdfg', 'hjkl', 'jkl', 'qwe', 'qwer', 'qwerty', 'zxcv', 'kjhkjh', 'bcdfgh', 'sdgh', 'Sdgh', 'sdsd', 'jkjk', 'abc', 'Abcd', 'xyz', 'aaa', 'Lan xxxxx', '123', '....', '0909123456', '😀😀', 'x'.repeat(81)];
const TEN_BOT = ['http://spam.example', 'Lan www.spam.example', '<b>Lan</b>', '[url=x]Lan[/url]'];

// Tên người thật để chắc luật không chặn nhầm: ghép họ + đệm + tên Việt, kèm bản không dấu, chữ hoa,
// bản gõ Telex chưa bật bộ gõ, cách xưng hô phụ huynh hay dùng, và tên nước ngoài.
const HO = 'Nguyễn Trần Lê Phạm Hoàng Huỳnh Phan Vũ Võ Đặng Bùi Đỗ Hồ Ngô Dương Lý Đoàn Trịnh Đinh Mai Trương Lâm Hà Tạ Cao Thái Châu Quách Tô La Vương Kiều Diệp Lưu Tăng Từ Nghiêm Khổng Âu Ông Thạch Giáp Phùng Tống Doãn Khúc Mạc Viên Triệu Bạch Lương Chu Văn Kha Ninh Ung Yên Tiêu Thân Lục Hứa Cù Sầm Đàm Uông Lò Nông'.split(' ');
const DEM = 'Thị Văn Hữu Đức Ngọc Minh Thanh Quốc Xuân Kim Hoàng Bảo Gia Như Thuỳ Phương Hồng Khánh Diệu Tường Thuý Công Đình Trọng Nhật Anh Mỹ Bích Tuệ'.split(' ');
const TEN = 'An Anh Ánh Ân Bảo Bình Bích Châu Chi Chiến Cường Cúc Dung Dũng Duy Duyên Đạt Điệp Đông Giang Giao Hà Hải Hạnh Hân Hậu Hiền Hiếu Hoa Hoà Hồng Huệ Hùng Hưng Hương Hường Huy Huyền Khang Khanh Khoa Khôi Khuê Khuyên Kiên Lan Liên Linh Loan Long Lộc Luân Ly Mai Mẫn Minh My Nam Nga Ngân Nghi Nghĩa Ngọc Nguyên Nguyệt Nhã Nhân Nhi Như Nhung Ninh Oanh Phát Phong Phú Phúc Phương Phượng Quân Quang Quế Quyên Quyết Quỳnh Sang Sơn Sương Tài Tâm Tân Thắng Thanh Thảo Thi Thiện Thịnh Thơ Thoa Thu Thư Thuận Thuỷ Thuyên Thương Tiên Tiến Toàn Trà Trâm Trân Trang Trí Trinh Trọng Trúc Trung Trường Tú Tuấn Tùng Tuyền Tuyết Uyên Vân Vi Việt Vinh Vũ Vy Xuân Xuyến Ý Yên Yến'.split(' ');
const khongDau = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
const TEN_NGUOI: string[] = (() => {
  const ra: string[] = [];
  TEN.forEach((t, i) => {
    const day = HO[i % HO.length] + ' ' + DEM[i % DEM.length] + ' ' + t;
    ra.push(t, khongDau(t), khongDau(t).toLowerCase(), day, khongDau(day), khongDau(day).toUpperCase(), 'Mẹ bé ' + t, 'PH ' + khongDau(t), 'Chị ' + t + ' ' + HO[(i * 7) % HO.length]);
  });
  HO.forEach((h, i) => ra.push(h, khongDau(h), h + ' ' + TEN[(i * 3) % TEN.length], khongDau(h).toLowerCase() + ' ' + khongDau(DEM[i % DEM.length]).toLowerCase()));
  DEM.forEach((d) => ra.push(d, khongDau(d)));
  for (const h of HO) for (const t of TEN) if ((h.length + t.length) % 4 === 0) ra.push(h + ' ' + t, khongDau(h + ' ' + t));
  return ra.concat([
    // Gõ Telex / VNI khi chưa bật bộ gõ.
    'Nguyeenx Vawn A', 'Lee Thij Thu', 'Phamj Thij Huwowng', 'Trinhj Thuj Trang', 'Hoangf Minh Khoa', 'DDoox DDuwcs DDatj', 'Vux Thij Hoongf Nhung', 'Buif Thij Thuys', 'Truwowng Myx Duyeen',
    'Nguyeenx Thij Nguyeetj', 'Huynhf Ngocj Quynhf', 'Nguye64n Thi5 Lan', 'Tra62n Va8n Bi2nh', 'Khuaats Thij Khuyeen', 'Nghieem Xuaan Truwowngf',
    // Cách xưng hô và viết tắt.
    'Phụ huynh bé Bông', 'Ba Tí', 'Mẹ Cà Rốt', 'PH lớp 6A1', 'N.T.Lan', 'Ng.T.Lan', 'NG T LAN', 'Cô Ba', 'Chú Tư', 'Bà ngoại bé Na', 'Mẹ Su', 'Ba Bin', 'Mẹ Xoài', 'PHHS Nguyễn Minh', 'Lan (mẹ bé Minh)',
    'Bông', 'Bống', 'Cún', 'Sóc', 'Mít', 'Bơ', 'Na', 'Su', 'Bin', 'Bon', 'Ken', 'Tôm', 'Tép', 'Gấu', 'Thỏ', 'Nhím', 'Xoài', 'Khoai', 'Bắp', 'Sushi', 'Coca', 'Kitty', 'Bi', 'Bo', 'Zin', 'Jun',
    // Tên nước ngoài.
    'James', 'John', 'Robert', 'Michael', 'William', 'David', 'Richard', 'Joseph', 'Thomas', 'Charles', 'Christopher', 'Daniel', 'Matthew', 'Anthony', 'Andrew', 'Joshua', 'Kenneth', 'Timothy',
    'Mary', 'Patricia', 'Jennifer', 'Elizabeth', 'Barbara', 'Jessica', 'Margaret', 'Kimberly', 'Michelle', 'Gertrude', 'Smith', 'Johnson', 'Williams', 'Rodriguez', 'Hernandez', 'Thompson',
    'Fitzgerald', 'Christensen', 'Schwartz', 'Schmidt', 'Schneider', 'Schulz', 'Schröder', 'Hoffmann', 'Müller', 'Wertheimer', 'Trewartha', 'Wert', 'Trew', 'Albrecht', 'Hirschfeld', 'Schwarzschild',
    'Kowalski', 'Wiśniewski', 'Dąbrowski', 'Szymański', 'Kozłowski', 'Brzęczyszczykiewicz', 'Przybylski', 'Khrushchev', 'Shcherbakov', 'Tkachuk', 'Dvořák', 'Rhys', 'Glynn', 'Flynn', 'Gwyn', 'Lynch', 'Byrd',
    'Park Ji-sung', 'Kim Min Su', 'Choi', 'Jung', 'Hwang', 'Tanaka', 'Suzuki', 'Takahashi', 'Watanabe', 'Kobayashi', 'Yoshida', 'Wang Wei', 'Zhang', 'Zheng', 'Xie', 'Zhou', 'Singh', 'Sharma', 'Patel',
    'Dubois', 'Lefebvre', 'Rossi', 'Esposito', 'García', 'Björk', 'Jørgensen', 'Nguyen Thi Lan Anh', 'Lee', 'Aaron', 'Isaac', 'Hannah', 'Emma', 'Anna', 'Otto', 'Bobby', 'Jimmy', 'Tommy', 'Sammy',
    '김민수', '박지성', '王伟', '李娜', '张伟', 'やまだ はなこ', '田中太郎', 'Иван Петров', 'สมชาย', 'محمد', 'Ελένη',
  ]);
})();

describe('luật thuần', () => {
  it.each(SO_AO)('%s là số ảo', (so) => {
    expect(soAo(so)).not.toBe('');
  });
  it.each(SO_THAT)('"%s" không phải số ảo', (so) => {
    expect(soAo(so)).toBe('');
  });
  it.each(TEN_THAT)('tên thật hoặc để trống: "%s" qua', (ten) => {
    expect(tenRac(ten)).toBe('');
  });
  it.each(TEN_RAC)('gõ bừa: "%s" là rác', (ten) => {
    expect(tenRac(ten)).toBe('rac');
  });
  it.each(TEN_BOT)('chèn link: "%s" là bot', (ten) => {
    expect(tenRac(ten)).toBe('bot');
  });

  it('không chặn nhầm tên người thật: họ, đệm, tên Việt (có dấu, không dấu, chữ hoa, gõ Telex chưa bật bộ gõ) và tên nước ngoài', () => {
    const sai = TEN_NGUOI.filter((t) => tenRac(t) !== '');
    expect(sai).toEqual([]);
    expect(TEN_NGUOI.length).toBeGreaterThan(3000);
  });

  // Form hiện "thành công" trước khi máy chủ trả lời, nên form phải tự báo lỗi bằng đúng luật của máy chủ.
  it.each(['public/js/lead-form-2step.js', 'public/js/lead-form-2step.min.js'])('%s kiểm số ảo và tên rác ra cùng kết quả với máy chủ', (tep) => {
    const window: any = {};
    const document = { readyState: 'complete', querySelectorAll: () => [], addEventListener() {} };
    vm.runInNewContext(readFileSync(tep, 'utf8'), { window, document, console });
    const form = window.__vaKiemLead;
    // Thêm mẫu ngẫu nhiên (hạt cố định): chuỗi gõ bừa và dãy số bất kỳ.
    let hat = 20261231;
    const ngau = (n: number) => { hat = (Math.imul(hat, 1103515245) + 12345) >>> 0; return hat % n; };
    const chuoi = (bo: string, dai: number) => Array.from({ length: dai }, () => bo[ngau(bo.length)]).join('');
    const tenNgau = Array.from({ length: 1500 }, () => chuoi(['asdfghjkl', 'qwertyuiop zxcvbnm', 'aeiouy ngthcr', 'ĂÂÊÔƠƯĐáàảãạ lnh', 'ab 1.<'][ngau(5)], 1 + ngau(12)));
    const soNgau = Array.from({ length: 1500 }, () => '0' + chuoi(['0123456789', '99990', '345678'][ngau(3)], 9));
    for (const so of [...SO_AO, ...SO_THAT, ...soNgau]) expect([so, form.soAo(so)]).toEqual([so, soAo(so)]);
    for (const ten of [...TEN_THAT, ...TEN_RAC, ...TEN_BOT, ...TEN_NGUOI, ...tenNgau]) {
      expect([ten, form.tenRac(ten)]).toEqual([ten, tenRac(ten)]);
      expect(form.chuanTen(ten)).toBe(chuanTen(ten));
    }
    // Có cả mẫu bị bắt lẫn mẫu được qua thì phép so mới có nghĩa.
    expect(tenNgau.filter((t) => tenRac(t) === 'rac').length).toBeGreaterThan(100);
    expect(tenNgau.filter((t) => tenRac(t) === '').length).toBeGreaterThan(100);
    expect(soNgau.filter((x) => soAo(x)).length).toBeGreaterThan(20);
  });

  it('tên so theo chữ đã bỏ dấu, bỏ ký hiệu, gộp khoảng trắng', () => {
    expect(chuanTen('  Nguyễn   Văn A. ')).toBe('nguyen van a');
    expect(chuanTen('NGUYEN VAN A')).toBe(chuanTen('nguyễn văn a'));
    expect(chuanTen('Đỗ Đức')).toBe('do duc');
    expect(chuanTen('Nguyễn Văn B')).not.toBe(chuanTen('Nguyễn Văn A'));
  });

  it('tên người gửi lấy cả ở khoá mà vài trang dùng riêng', () => {
    expect(tenGui({ full_name: ' Lan ' }, { fullName: '' })).toBe('Lan');
    expect(tenGui({ full_name: 'Lan' }, { fullName: 'Hoa' })).toBe('Hoa');
    expect(tenGui({}, { fullName: '' })).toBe('');
  });

  it('email do form tự dựng không phải cách liên hệ với phụ huynh', () => {
    for (const e of ['0938417265@no-email.truongvietanh.com', 'x@NO-EMAIL.truongvietanh.com', 'exit-intent@truongvietanh.com', ' Exit-Intent@truongvietanh.com ']) expect(emailTuDung(e), e).toBe(true);
    for (const e of ['lan@example.com', 'tu@truongvietanh.com', 'exit-intent@example.com', '', null, undefined]) expect(emailTuDung(e), String(e)).toBe(false);
  });

  it('ghi chú có một link thì qua, hai link hoặc thẻ thì là rác', () => {
    expect(chenLink('Facebook của mình: https://facebook.com/lan')).toBe(false);
    expect(chenLink('http://a.example http://b.example')).toBe(true);
    expect(chenLink('<a href="x">mua ngay</a>')).toBe(true);
  });

  it('điều khách kể: bỏ khoá kỹ thuật, gộp tên khoá hai kiểu, hành trình chỉ tính có hay chưa', () => {
    const raw = {
      step: 'full_submit', fullName: 'A', phone: '0938417265', school_level: 'lop-6', schoolLevel: 'lop-6', note: '  Con  thích BƠI ', preferred_date: '2027-01-15', boarding: false,
      utm_source: 'google', pke_mkter: 'van.le', page_url: 'x', page_title: 'Trang', form_id: 'f1', timestamp: '2026-12-31T03:00:00.000Z', submitted_at: '2026-12-31T03:00:00.000Z',
      hp: '', tags: ['form-hung'], consent: true, user_agent: 'Mozilla', turnstile_token: 'abc123', referrer: 'https://google.com', landing_page: '/', va_dau: 'leo-hung',
    };
    const data = { phone: '0938417265', email: 'Lan@Example.com', hanhTrinh: 'Lần đầu ghé web 28/12 · 3 lần ghé, 12 trang', source: 'x' };
    expect(mucTin(raw, data, true)).toEqual(['email=lan@example.com', 'hanhTrinh=co', 'note=con thich boi', 'preferred_date=2027-01-15', 'schoolLevel=lop-6']);
    expect(mucTin(raw, data, false)).not.toContain('hanhTrinh=co');
    expect(mucTin(raw, { ...data, email: '0938417265@no-email.truongvietanh.com' }, true).join()).not.toContain('email=');
    // Khoá lạ không nằm trong danh sách kỹ thuật thì tính là tin: thà chuyển thừa còn hơn nuốt mất.
    expect(mucTin({ ngay_hen: '17/01' }, { phone: '0938417265' }, true)).toEqual(['ngay_hen=17/01']);
  });

  it('địa chỉ mạng: IPv4 giữ nguyên, IPv6 lấy 64 bit đầu', () => {
    expect(mangIp('203.113.77.5')).toBe('203.113.77.5');
    expect(mangIp('2001:0DB8:0001:0002:aaaa:bbbb:cccc:dddd')).toBe('2001:db8:1:2::/64');
    expect(mangIp('2001:db8:1:2::9')).toBe('2001:db8:1:2::/64');
    expect(mangIp('2001:db8::1')).toBe('2001:db8:0:0::/64');
    expect(mangIp('2001:db8:1:2::9')).not.toBe(mangIp('2001:db8:1:3::9'));
  });

  it('migrations/0003_lead_loc.sql khớp với bảng mà mã tự tạo', () => {
    const gon = (s: string) => s.replace(/--.*$/gm, '').replace(/\s+/g, ' ').trim();
    const sql = gon(readFileSync('migrations/0003_lead_loc.sql', 'utf8'));
    for (const cau of BANG_LEAD) expect(sql).toContain(gon(cau));
    expect(sql.split(';').filter((c) => c.trim()).length).toBe(BANG_LEAD.length);
  });
});

describe('trùng: cùng số, cùng tên', () => {
  it('gửi lần hai y hệt: vẫn ghi nhận, không đẩy Pancake, không báo tư vấn viên, không tạo cơ hội mới', async () => {
    const a = await gui(me);
    expect(a.pancake).toHaveLength(1);
    expect(a.zalo).toHaveLength(1);
    expect(a.thuSales).toHaveLength(1);
    expect(a.coHoi).toHaveLength(1);
    expect(a.json.results.loc.ketQua).toBe('moi');

    qua(5 * PHUT);
    const b = await gui(me);
    expect(b.status).toBe(200);
    expect(b.json.success).toBe(true);
    expect(b.json.results.loc.ketQua).toBe('trung');
    expect(b.pancake).toHaveLength(0);
    expect(b.zalo).toHaveLength(0);
    expect(b.thuSales).toHaveLength(0);
    expect(b.coHoi).toHaveLength(0);
    // Phần của phụ huynh vẫn chạy: GHL nhận thẻ, nhưng không đặt lại trạng thái New_Lead.
    expect(b.ghl).toHaveLength(1);
    expect(JSON.stringify(b.ghl[0].customFields)).not.toContain('New_Lead');
    expect(ketQua()).toEqual(['moi', 'trung']);
  });

  it('trả lời của lần trùng không có pancake.skipped hay pancake.error (trang quiz 16 câu coi hai dấu đó là gửi hỏng)', async () => {
    await gui(me);
    qua(5 * PHUT);
    const pk = (await gui(me)).json.results.pancake;
    expect(pk).toMatchObject({ status: 200, duplicate: true, trung: true });
    expect(pk.skipped).toBeUndefined();
    expect(pk.error).toBeUndefined();
  });

  it('không hết hạn: một năm sau gửi lại vẫn là trùng', async () => {
    await gui(me);
    qua(365 * 24 * GIO);
    const b = await gui(me);
    expect(b.json.results.loc.ketQua).toBe('trung');
    expect(b.pancake).toHaveLength(0);
  });

  it('viết khác kiểu (không dấu, hoa thường, +84, có dấu cách) vẫn là một người', async () => {
    await gui(me);
    qua(5 * PHUT);
    const b = await gui({ ...me, fullName: '  nguyen   thi LAN ', phone: '+84 938 417 265' });
    expect(b.json.results.loc.ketQua).toBe('trung');
    expect(b.pancake).toHaveLength(0);
  });

  it('điền form KHÁC mà không kể thêm gì: không đẩy Pancake, không báo, nhưng GHL vẫn nhận thẻ của form mới', async () => {
    await gui(me);
    qua(GIO);
    const b = await gui({ ...me, source: 'squeeze-checklist-cap3' });
    expect(b.json.results.loc.ketQua).toBe('trung');
    expect(b.pancake).toHaveLength(0);
    expect(b.zalo).toHaveLength(0);
    expect(b.ghl[0].tags).toContain('squeeze-checklist-cap3');
  });

  it('bấm đúp (hai lần gửi y hệt sát nhau): lần sau bỏ hẳn, không gọi dịch vụ nào', async () => {
    await gui(me);
    qua(2_000);
    const b = await gui(me);
    expect(b.status).toBe(200);
    expect(b.json).toEqual({ success: true });
    expect(b.goi).toBe(0);
    expect(ketQua()).toEqual(['moi', 'bam_dup']);
  });

  it('hai yêu cầu y hệt tới cùng lúc (trang gửi dự phòng hai đường): chỉ một yêu cầu được chuyển', async () => {
    const [a, b] = await Promise.all([gui(me), gui(me)]);
    expect(a.status).toBe(200);
    expect(b.status).toBe(200);
    expect(ketQua().sort()).toEqual(['bam_dup', 'moi']);
    expect(pancake.size).toBe(1);
    expect(ngoai.zalo).toHaveLength(1);
  });

  it('form chỉ có email: cùng email gửi lại thì không báo lần hai', async () => {
    const thu = { email: 'lan@example.com', source: 'blog-inline-subscribe' };
    expect((await gui(thu)).zalo).toHaveLength(1);
    qua(5 * PHUT);
    const b = await gui(thu);
    expect(b.json.results.loc.ketQua).toBe('trung');
    expect(b.zalo).toHaveLength(0);
    expect(b.ghl).toHaveLength(1);
  });
});

describe('công tắc CHUYEN_TIN_BO_SUNG', () => {
  afterEach(() => { NGUONG.CHUYEN_TIN_BO_SUNG = true; });

  it('tắt: người cũ gửi lại dù có điều mới cũng không đẩy Pancake, không báo tư vấn viên; người khác vẫn chuyển', async () => {
    NGUONG.CHUYEN_TIN_BO_SUNG = false;
    expect((await gui(me)).pancake).toHaveLength(1);
    qua(5 * PHUT);
    const b = await gui({ ...me, email: 'lan@example.com', note: 'Con thích bơi' });
    expect(b.status).toBe(200);
    expect(b.json.results.loc.ketQua).toBe('trung');
    expect(b.pancake).toHaveLength(0);
    expect(b.zalo).toHaveLength(0);
    expect(b.thuSales).toHaveLength(0);
    expect(nhatKy().at(-1)).toMatchObject({ ket_qua: 'trung', ly_do: 'tat_bo_sung' });
    // Phần của phụ huynh (GHL) vẫn chạy.
    expect(b.ghl).toHaveLength(1);
    qua(5 * PHUT);
    expect((await gui({ ...me, fullName: 'Trần Văn Bình' })).json.results.loc.ketQua).toBe('moi');
    expect((await gui({ ...me, phone: '0356780042' })).json.results.loc.ketQua).toBe('moi');
  });

  it('bật (mặc định): cùng lần gửi đó được chuyển như phần bổ sung', async () => {
    await gui(me);
    qua(5 * PHUT);
    const b = await gui({ ...me, email: 'lan@example.com', note: 'Con thích bơi' });
    expect(b.json.results.loc.ketQua).toBe('bo_sung');
    expect(b.zalo[0]).toContain('BỔ SUNG THÔNG TIN');
  });
});

describe('không trùng thì chuyển như thường', () => {
  it('khác số: đẩy Pancake', async () => {
    await gui(me);
    qua(5 * PHUT);
    const b = await gui({ ...me, phone: '0356780042' });
    expect(b.json.results.loc.ketQua).toBe('moi');
    expect(b.pancake[0].phone_number).toBe('0356780042');
    expect(b.zalo).toHaveLength(1);
    expect(b.zalo[0]).not.toContain('tên khác');
  });

  it('cùng số khác tên: gửi sang Pancake, tên mới được ghi vào hồ sơ đang có, và báo tư vấn viên', async () => {
    await gui(me);
    qua(5 * PHUT);
    const b = await gui({ ...me, fullName: 'Trần Văn Bình' });
    expect(b.json.results.loc.ketQua).toBe('moi');
    expect(b.pancake[0]).toMatchObject({ name: 'Trần Văn Bình', phone_number: '0938417265' });
    // Pancake giữ một hồ sơ cho mỗi số: lệnh thứ hai là vá hồ sơ cũ, thêm dòng tên mới.
    expect(b.pancake.at(-1)).toMatchObject({ id: 'r1', mo_ta_khach_hang: 'Cùng số, tên khác: Trần Văn Bình' });
    expect(pancake.get('0938417265').name).toBe('Nguyễn Thị Lan');
    expect(b.zalo[0]).toContain('LEAD MỚI TỪ WEBSITE');
    expect(b.zalo[0]).toContain('Trần Văn Bình');
    expect(b.zalo[0]).toContain('dưới tên khác');

    // Người đầu tiên gửi lại có điều mới: không bị gắn "tên khác". Dòng tên do máy thêm không tính là
    // ghi chú của sales, nên ghi chú mới vẫn vào được ô đang "trống", và dòng tên của người kia vẫn còn.
    qua(5 * PHUT);
    const c = await gui({ ...me, province: 'Cà Mau' });
    expect(c.json.results.loc.ketQua).toBe('bo_sung');
    expect(c.zalo[0]).not.toContain('tên khác');
    expect(pancake.get('0938417265').mo_ta_khach_hang).toBe('Khu vực: Cà Mau\nCùng số, tên khác: Trần Văn Bình');
    // Người thứ hai gửi lại y hệt: trùng, không ghi thêm dòng nào.
    qua(5 * PHUT);
    expect((await gui({ ...me, fullName: 'Trần Văn Bình' })).pancake).toHaveLength(0);
    // Người thứ ba cùng số: thêm đúng một dòng tên nữa, không đụng ghi chú đã có.
    qua(5 * PHUT);
    await gui({ ...me, fullName: 'Lê Thị Hoa' });
    expect(pancake.get('0938417265').mo_ta_khach_hang).toBe('Khu vực: Cà Mau\nCùng số, tên khác: Trần Văn Bình\nCùng số, tên khác: Lê Thị Hoa');
  });

  it('form có dấu nguồn (form-hung): dòng "tên khác" không làm rơi ghi chú ở bước 2 của người đầu tiên', async () => {
    const hung = { ...me, tags: ['form-hung'] };
    await gui({ ...hung, step: 'partial_capture' });
    expect(pancake.get('0938417265').mo_ta_khach_hang).toBe('Nguồn form: form-hung');
    qua(PHUT);
    await gui({ ...hung, fullName: 'Trần Văn Bình', step: 'partial_capture' });
    expect(pancake.get('0938417265').mo_ta_khach_hang).toBe('Nguồn form: form-hung\nCùng số, tên khác: Trần Văn Bình');
    qua(PHUT);
    const c = await gui({ ...hung, note: 'Con thích bơi' });
    expect(c.json.results.loc.ketQua).toBe('bo_sung');
    expect(pancake.get('0938417265').mo_ta_khach_hang).toBe('Con thích bơi\nNguồn form: form-hung\nCùng số, tên khác: Trần Văn Bình');
  });

  it('số đã có trong Pancake từ nguồn khác (kho lọc chưa biết): lần đầu vẫn vá ô trống như cũ, không thêm dòng tên', async () => {
    pancake.set('0938417265', { id: 'cu', name: 'Chị Lan Zalo', phone_number: ['0938417265'], mo_ta_khach_hang: 'Đã tư vấn 01/11' });
    const a = await gui({ ...me, email: 'lan@example.com', note: 'Hỏi học phí' });
    expect(a.json.results.loc.ketQua).toBe('moi');
    expect(a.pancake.at(-1)).toEqual({ id: 'cu', email: 'lan@example.com', dien_giai_nguon_mkt: 'lien-he-page (Organic)' });
    expect(pancake.get('0938417265').mo_ta_khach_hang).toBe('Đã tư vấn 01/11');
    expect(a.zalo[0]).not.toContain('tên khác');
  });

  it('phụ huynh cũ gửi lại có điều mới (đổi ngày hẹn): chuyển, và lời báo ghi rõ là bổ sung', async () => {
    await gui({ ...me, note: 'Muốn tham quan ngày 10/01' });
    qua(3 * 24 * GIO);
    const b = await gui({ ...me, note: 'Xin đổi sang ngày 17/01' });
    expect(b.json.results.loc.ketQua).toBe('bo_sung');
    expect(b.pancake.length).toBeGreaterThan(0);
    expect(b.zalo[0]).toContain('BỔ SUNG THÔNG TIN');
    expect(b.zalo[0]).toContain('Xin đổi sang ngày 17/01');
    expect(b.thuSales[0]).toMatch(/^\[HOC VIEN MOI\].*\(bo sung thong tin\)$/);
    qua(5 * PHUT);
    expect((await gui({ ...me, note: 'Xin đổi sang ngày 17/01' })).json.results.loc.ketQua).toBe('trung');
  });

  it('lead mới: lời báo vẫn là LEAD MỚI, đầu thư giữ nguyên', async () => {
    const a = await gui(me);
    expect(a.zalo[0]).toContain('LEAD MỚI TỪ WEBSITE');
    expect(a.thuSales[0]).toBe('[HOC VIEN MOI] Nguyễn Thị Lan - Chua chon - Lien lac ngay 0938417265');
  });
});

describe('form hai bước (tên + số trước)', () => {
  const b1 = { ...me, step: 'partial_capture', email: '', schoolLevel: 'lop-6', timestamp: '2026-12-31T03:00:00.000Z', utm_source: 'google', utm_medium: 'cpc', referrer: '', landing_page: '/lien-he/', hp: '' };
  const b2 = { ...b1, step: 'full_submit', childName: '', province: '', timestamp: '2026-12-31T03:00:09.000Z' };

  it('bước 2 có thêm email: vá Pancake, báo là bổ sung; GHL nhận lead mới', async () => {
    const a = await gui(b1);
    expect(a.pancake).toHaveLength(1);
    expect(a.zalo).toHaveLength(1);
    expect(a.ghl).toHaveLength(0);
    qua(20_000);
    const b = await gui({ ...b2, email: 'lan@example.com' });
    expect(b.json.results.loc.ketQua).toBe('bo_sung');
    expect(b.pancake.at(-1)).toMatchObject({ id: 'r1', email: 'lan@example.com' });
    expect(b.zalo[0]).toContain('BỔ SUNG THÔNG TIN');
    expect(JSON.stringify(b.ghl[0].customFields)).toContain('New_Lead');
    expect(b.coHoi).toHaveLength(1);
  });

  it('bước 2 không kể thêm gì: không đẩy Pancake lần hai, không báo lần hai, nhưng GHL vẫn nhận lead và cơ hội', async () => {
    const a = await gui(b1);
    expect(a.zalo).toHaveLength(1);
    qua(8_000);
    const b = await gui(b2);
    expect(b.json.results.loc.ketQua).toBe('trung');
    expect(b.pancake).toHaveLength(0);
    expect(b.zalo).toHaveLength(0);
    expect(b.thuSales).toHaveLength(0);
    expect(b.ghl).toHaveLength(1);
    expect(JSON.stringify(b.ghl[0].customFields)).toContain('New_Lead');
    expect(b.coHoi).toHaveLength(1);
    // Gửi bước 2 lần nữa thì hết cả cơ hội mới.
    qua(5 * PHUT);
    const c = await gui(b2);
    expect(c.coHoi).toHaveLength(0);
    expect(JSON.stringify(c.ghl[0].customFields)).not.toContain('New_Lead');
  });

  it('bấm "Bỏ qua" rất nhanh, bước 2 tới khi bước 1 còn đang chuyển: chờ bước 1 xong rồi mới xét, không báo hai lần', async () => {
    pancakeCham = 600;
    const p1 = gui(b1);
    await ngu(60);
    qua(1_000);
    const b = await gui(b2);
    await p1;
    expect(ketQua()).toEqual(['moi', 'trung']);
    expect(ngoai.zalo).toHaveLength(1);
    expect(ngoai.pancake).toHaveLength(1);
    expect(b.status).toBe(200);
  });

  it('quay lại bấm bước 1 lần nữa: không đẩy, không báo', async () => {
    await gui(b1);
    qua(3 * PHUT);
    const b = await gui({ ...b1, timestamp: '2026-12-31T03:03:00.000Z' });
    expect(b.json.results.loc.ketQua).toBe('trung');
    expect(b.goi).toBe(0);
  });

  it('bước 1 chỉ có email không tính là đã gửi: lần gửi đủ sau đó vẫn báo tư vấn viên', async () => {
    const a = await gui({ email: 'lan@example.com', source: 'blog-inline-subscribe', step: 'partial_capture' });
    expect(a.goi).toBe(0);
    qua(30_000);
    const b = await gui({ email: 'lan@example.com', source: 'blog-inline-subscribe' });
    expect(b.json.results.loc.ketQua).toBe('moi');
    expect(b.zalo).toHaveLength(1);
    expect(ketQua()).toEqual(['moi']);
  });

  it('khách đã đồng ý cookie: hành trình vào Pancake ở bước 2 đúng một lần; lần sau số trang đổi cũng không tính là tin mới', async () => {
    const giay = Math.floor(gio / 1000);
    const ck = (trang: number) => {
      let k: any = null;
      for (let i = 0; i < trang; i++) k = ghiLuotXem(k, { path: '/noi-tru/', params: new URLSearchParams(), referrer: '', giay: giay - 86400 + i });
      return 'va_cookie=yes; ' + setKhach(k).split(';')[0];
    };
    await gui(b1, { cookie: ck(3) });
    qua(10_000);
    const b = await gui(b2, { cookie: ck(3) });
    expect(b.json.results.loc.ketQua).toBe('bo_sung');
    expect(b.pancake.at(-1).mo_ta_khach_hang).toContain('Lần đầu ghé web');
    qua(2 * 24 * GIO);
    const c = await gui(b2, { cookie: ck(9) });
    expect(c.json.results.loc.ketQua).toBe('trung');
  });
});

describe('rác', () => {
  it('số ảo, không có email: trả 400 kèm lời nhắn, không chuyển đi đâu', async () => {
    const a = await gui({ ...me, phone: '0912345678' });
    expect(a.status).toBe(400);
    expect(a.json).toMatchObject({ success: false, code: 'so_ao', field: 'phone' });
    expect(a.goi).toBe(0);
    expect(nhatKy()).toEqual([{ ket_qua: 'so_ao', ly_do: 'day_so', nguon: 'lien-he-page', buoc: 'full' }]);
  });

  it('số sai dạng: vẫn trả 400 như trước, ghi riêng là số sai (không tính là rác)', async () => {
    const a = await gui({ ...me, phone: '12345' });
    expect(a.status).toBe(400);
    expect(a.json.error).toContain('10 số');
    expect(ketQua()).toEqual(['so_sai']);
  });

  it('số ảo nhưng có email thật: bỏ số, lead đi tiếp như lead chỉ có email (không vào Pancake)', async () => {
    const a = await gui({ ...me, phone: '0900000000', email: 'lan@example.com' });
    expect(a.status).toBe(200);
    expect(a.pancake).toHaveLength(0);
    expect(a.ghl[0].phone).toBe('');
  });

  it('số ảo kèm email tự dựng của form không hỏi email: từ chối, không tạo lead rỗng', async () => {
    const a = await gui({ full_name: 'Lê Thị Hoa', phone: '0912345678', email: '0912345678@no-email.truongvietanh.com', funnel_code: 'cong-vien-giao-duc' });
    expect(a.status).toBe(400);
    expect(a.goi).toBe(0);
  });

  it('số ảo kèm email cố định của hộp mời lúc rời trang: cũng từ chối', async () => {
    const a = await gui({ step: 'exit_intent', phone: '0900000000', email: 'exit-intent@truongvietanh.com', source: 'exit-intent', funnel_code: 'exit-intent' });
    expect(a.status).toBe(400);
    expect(a.json.code).toBe('so_ao');
    expect(a.goi).toBe(0);
  });

  it('tên gõ bừa: trả 400 để người thật sửa, không chuyển đi đâu', async () => {
    const a = await gui({ ...me, fullName: 'asdasd' });
    expect(a.status).toBe(400);
    expect(a.json).toMatchObject({ success: false, code: 'ten_rac', field: 'fullName' });
    expect(a.goi).toBe(0);
    // Trang gửi tên bằng khoá full_name cũng được kiểm.
    expect((await gui({ full_name: 'qwerty', phone: '0938417265', funnel_code: 'cong-vien-giao-duc' })).status).toBe(400);
  });

  it('chèn link vào tên hoặc ghi chú: trả "thành công" cho máy, không chuyển đi đâu', async () => {
    const a = await gui({ ...me, fullName: 'Mua ngay http://spam.example' });
    const b = await gui({ ...me, note: 'http://a.example http://b.example' });
    for (const r of [a, b]) {
      expect(r.status).toBe(200);
      expect(r.json).toEqual({ success: true });
      expect(r.goi).toBe(0);
    }
    expect(ketQua()).toEqual(['bot', 'bot']);
  });

  it('ô bẫy có chữ: như cũ, thêm một dòng nhật ký', async () => {
    const a = await gui({ ...me, hp: 'x' });
    expect(a.status).toBe(200);
    expect(a.goi).toBe(0);
    expect(nhatKy()[0]).toMatchObject({ ket_qua: 'bot', ly_do: 'bay_an' });
  });

  it('lead thử của smoke-test: nhận, không chuyển', async () => {
    const a = await gui({ step: 'full_submit', email: 'smoketest-1@example.com', phone: '0900000000', full_name: 'Smoke Test — delete me', funnel_code: 'smoke-test', source: 'smoke-test' });
    expect(a.status).toBe(200);
    expect(a.goi).toBe(0);
    expect(ketQua()).toEqual(['thu']);
  });
});

describe('gửi dồn dập thì chặn', () => {
  it(`một địa chỉ mạng gửi ${NGUONG.RAC_MOT_IP} lần rác trong 10 phút: lần sau bị chặn kể cả khi điền tử tế; nơi khác không sao; hết 10 phút thì tự mở`, async () => {
    for (let i = 0; i < NGUONG.RAC_MOT_IP; i++) expect((await gui({ ...me, fullName: 'asdasd' }, { ip: '9.9.9.9' })).status).toBe(400);
    const a = await gui(me, { ip: '9.9.9.9' });
    expect(a.status).toBe(429);
    expect(a.json.code).toBe('chan');
    expect(a.goi).toBe(0);
    expect((await gui(me, { ip: '2.2.2.2' })).status).toBe(200);
    // Người bị chặn thử lại nhiều lần cũng không kéo dài thời gian chặn.
    qua(9 * PHUT);
    expect((await gui({ ...me, phone: '0356780042' }, { ip: '9.9.9.9' })).status).toBe(429);
    qua(2 * PHUT);
    expect((await gui({ ...me, phone: '0356780042' }, { ip: '9.9.9.9' })).status).toBe(200);
  });

  it('gõ nhầm số (sai dạng) nhiều lần ở cùng một mạng không làm cả mạng bị chặn', async () => {
    for (let i = 0; i < NGUONG.RAC_MOT_IP + 3; i++) expect((await gui({ ...me, phone: '09123' }, { ip: '9.9.9.9' })).status).toBe(400);
    expect((await gui(me, { ip: '9.9.9.9' })).status).toBe(200);
  });

  it(`một nơi gửi rác dồn dập: mỗi đợt 10 phút chỉ ghi ${NGUONG.GHI_RAC_MOT_IP} dòng nhật ký đầu, vẫn bị chặn; nơi khác và đợt sau ghi bình thường`, async () => {
    for (let i = 0; i < NGUONG.GHI_RAC_MOT_IP + 25; i++) expect((await gui({ ...me, fullName: 'asdasd' }, { ip: '9.9.9.9' })).status).toBe(400);
    expect(nhatKy()).toHaveLength(NGUONG.GHI_RAC_MOT_IP);
    // Điền tử tế từ nơi đó vẫn bị chặn; lần bị chặn này cũng không ghi thêm dòng nào.
    const a = await gui(me, { ip: '9.9.9.9' });
    expect(a.status).toBe(429);
    expect(a.goi).toBe(0);
    expect(nhatKy()).toHaveLength(NGUONG.GHI_RAC_MOT_IP);
    // Nơi khác: ghi và chuyển như thường.
    expect((await gui({ ...me, fullName: 'asdasd' }, { ip: '2.2.2.2' })).status).toBe(400);
    expect((await gui(me, { ip: '2.2.2.2' })).pancake).toHaveLength(1);
    expect(nhatKy()).toHaveLength(NGUONG.GHI_RAC_MOT_IP + 2);
    // Sang đợt 10 phút sau: nơi gửi rác lại được ghi (và lại bị đếm để chặn).
    qua(10 * PHUT);
    for (let i = 0; i < NGUONG.RAC_MOT_IP; i++) await gui({ ...me, fullName: 'asdasd' }, { ip: '9.9.9.9' });
    expect(nhatKy()).toHaveLength(NGUONG.GHI_RAC_MOT_IP + 2 + NGUONG.RAC_MOT_IP);
    expect((await gui({ ...me, phone: '0356780042' }, { ip: '9.9.9.9' })).status).toBe(429);
  });

  it('lead thật không bao giờ bị bỏ ghi vì mức trần nhật ký: nơi đã chạm trần vẫn có dòng cho lead được chuyển', async () => {
    // Số sai dạng không tính là rác nên nơi này không bị chặn, nhưng vẫn ăn hết mức trần ghi của đợt.
    for (let i = 0; i < NGUONG.GHI_RAC_MOT_IP + 5; i++) await gui({ ...me, phone: '09123' }, { ip: '9.9.9.9' });
    expect(nhatKy()).toHaveLength(NGUONG.GHI_RAC_MOT_IP);
    const a = await gui(me, { ip: '9.9.9.9' });
    expect(a.pancake).toHaveLength(1);
    expect(nhatKy().at(-1)).toMatchObject({ ket_qua: 'moi' });
    qua(5 * PHUT);
    expect((await gui(me, { ip: '9.9.9.9' })).json.results.loc.ketQua).toBe('trung');
    expect(nhatKy().at(-1)).toMatchObject({ ket_qua: 'trung' });
  });

  it('IPv6: đổi đuôi trong cùng dải /64 vẫn bị tính là một nơi', async () => {
    for (let i = 0; i < NGUONG.RAC_MOT_IP; i++) await gui({ ...me, fullName: 'asdasd' }, { ip: '2001:db8:1:2::' + (i + 1) });
    expect((await gui(me, { ip: '2001:db8:1:2:ffff::9' })).status).toBe(429);
    expect((await gui(me, { ip: '2001:db8:1:3::9' })).status).toBe(200);
  });

  it(`một số điện thoại đổi tên liên tục: tên thứ ${NGUONG.TEN_MOT_SO + 1} trong 24 giờ bị chặn`, async () => {
    const ten = ['Nguyễn Thị Lan', 'Trần Văn Bình', 'Lê Thị Hoa', 'Phạm Văn Cường'];
    for (let i = 0; i < NGUONG.TEN_MOT_SO; i++) {
      expect((await gui({ ...me, fullName: ten[i] })).status).toBe(200);
      qua(PHUT);
    }
    const a = await gui({ ...me, fullName: ten[3] });
    expect(a.status).toBe(429);
    expect(a.goi).toBe(0);
    // Tên đã gửi rồi thì không bị chặn, chỉ tính là trùng.
    expect((await gui({ ...me, fullName: ten[0] })).json.results.loc.ketQua).toBe('trung');
    // Qua 24 giờ thì tên mới lại được nhận.
    qua(25 * GIO);
    expect((await gui({ ...me, fullName: ten[3] })).status).toBe(200);
  });

  it(`một người gửi lại có "tin mới" liên tục: chỉ ${NGUONG.CHUYEN_MOT_NGUOI} lần đầu trong 24 giờ được chuyển`, async () => {
    for (let i = 0; i < NGUONG.CHUYEN_MOT_NGUOI; i++) {
      const r = await gui({ ...me, note: 'ghi chú số ' + i });
      expect(r.json.results.loc.ketQua).toBe(i ? 'bo_sung' : 'moi');
      qua(10 * PHUT);
    }
    const a = await gui({ ...me, note: 'ghi chú nữa' });
    expect(a.json.results.loc.ketQua).toBe('trung');
    expect(a.zalo).toHaveLength(0);
    expect(nhatKy().at(-1)).toMatchObject({ ket_qua: 'trung', ly_do: 'qua_nhieu_lan' });
  });

  it(`một người gửi quá ${NGUONG.LAP_MOT_NGUOI} lần trong một giờ: các lần sau bỏ hẳn, vẫn trả "thành công"`, async () => {
    for (let i = 0; i < NGUONG.LAP_MOT_NGUOI; i++) {
      expect((await gui(me)).status).toBe(200);
      qua(2 * PHUT);
    }
    const a = await gui(me);
    expect(a.status).toBe(200);
    expect(a.json).toEqual({ success: true });
    expect(a.goi).toBe(0);
    expect(nhatKy().at(-1)).toMatchObject({ ket_qua: 'chan', ly_do: 'lap_lai' });
  });
});

describe('không được làm rơi lead thật', () => {
  it('Pancake hỏng ở lần đầu: lần gửi lại được chuyển tiếp, không bị coi là trùng', async () => {
    pancakeHong = true;
    const a = await gui(me);
    expect(a.status).toBe(200);
    expect(db.doc('SELECT trang_thai FROM lead_da_gui')[0].trang_thai).toBe('loi');
    pancakeHong = false;
    qua(10_000);
    const b = await gui(me);
    expect(b.json.results.loc.ketQua).toBe('gui_lai');
    expect(b.pancake).toHaveLength(1);
    expect(b.zalo).toHaveLength(1);
    expect(db.doc('SELECT trang_thai FROM lead_da_gui')[0].trang_thai).toBe('xong');
  });

  it('máy chủ chết giữa chừng (dòng kẹt ở "đang chuyển"): sau 90 giây lần gửi lại được chuyển', async () => {
    await gui(me);
    db.chay("UPDATE lead_da_gui SET trang_thai = 'dang'");
    qua(30_000);
    const b = await gui(me);
    expect(b.goi).toBe(0);
    qua(NGUONG.DANG_GUI_TOI_DA_MS);
    const c = await gui(me);
    expect(c.json.results.loc.ketQua).toBe('gui_lai');
    expect(c.zalo).toHaveLength(1);
  });

  it('kho D1 hỏng: lead vẫn đi đủ như trước khi có bộ lọc', async () => {
    const hong = { prepare() { throw new Error('D1 hỏng'); }, batch() { throw new Error('D1 hỏng'); } };
    const a = await gui(me, { env: { ANALYTICS_DB: hong } });
    const b = await gui(me, { env: { ANALYTICS_DB: hong } });
    for (const r of [a, b]) {
      expect(r.status).toBe(200);
      expect(r.zalo).toHaveLength(1);
    }
    expect(pancake.size).toBe(1);
  });

  it('kho D1 treo: quá hạn chờ thì bỏ qua bước lọc, lead vẫn đi', async () => {
    const treo = () => new Promise(() => {});
    const lenh: any = { bind: () => lenh, run: treo, all: treo, first: treo };
    const cu = NGUONG.CHO_KHO_MS;
    NGUONG.CHO_KHO_MS = 80;
    try {
      const a = await gui(me, { env: { ANALYTICS_DB: { prepare: () => lenh, batch: async () => [] } } });
      expect(a.status).toBe(200);
      expect(a.pancake).toHaveLength(1);
      expect(a.zalo).toHaveLength(1);
    } finally {
      NGUONG.CHO_KHO_MS = cu;
    }
  });

  it('không nối kho: lead vẫn đi đủ; số ảo và tên rác vẫn bị từ chối', async () => {
    const a = await gui(me, { env: { ANALYTICS_DB: undefined } });
    expect(a.pancake).toHaveLength(1);
    expect((await gui({ ...me, phone: '0987654321' }, { env: { ANALYTICS_DB: undefined } })).status).toBe(400);
    expect((await gui({ ...me, fullName: 'qwerty' }, { env: { ANALYTICS_DB: undefined } })).status).toBe(400);
  });
});

describe('kho và số liệu', () => {
  it('kho không chứa tên, số, email hay IP ở dạng đọc được', async () => {
    await gui({ ...me, email: 'lan.rieng@example.com', note: 'Ghi chú riêng tư' }, { ip: '203.113.77.5' });
    await gui({ ...me, fullName: 'asdasd' }, { ip: '203.113.77.5' });
    const tat = JSON.stringify([db.doc('SELECT * FROM lead_da_gui'), db.doc('SELECT * FROM lead_nhat_ky')]);
    for (const lo of ['0938417265', '938417265', 'Nguyễn', 'nguyen', 'Lan', 'lan.rieng', 'example.com', 'riêng tư', 'rieng tu', '203.113.77.5', 'asdasd']) expect(tat).not.toContain(lo);
    expect(tat).toContain('lien-he-page');
  });

  it('/api/analytics/lead-loc: cần khoá, trả số đếm theo ngày và theo kết quả', async () => {
    await gui(me);
    qua(5 * PHUT);
    await gui(me);
    await gui({ ...me, fullName: 'asdasd' });
    const env = { ANALYTICS_DB: db, ANALYTICS_API_KEY: 'khoa-thu' };
    const goi = (h: Record<string, string>) => (worker as any).fetch(new Request(O + '/api/analytics/lead-loc', { headers: h }), env, { waitUntil() {} });
    expect((await goi({})).status).toBe(401);
    const r = await goi({ Authorization: 'Bearer khoa-thu' });
    expect(r.status).toBe(200);
    const j = await r.json();
    expect(j.total).toEqual({ moi: 1, trung: 1, ten_rac: 1 });
    expect(j.days['2026-12-31']).toEqual({ moi: 1, trung: 1, ten_rac: 1 });
  });

  it('cron dọn nhật ký quá 90 ngày, giữ nguyên bảng đã gửi', async () => {
    await gui(me);
    qua((NGUONG.GIU_NHAT_KY_NGAY + 1) * 24 * GIO);
    await gui({ ...me, phone: '0356780042' });
    await donNhatKyLead({ ANALYTICS_DB: db }, gio);
    expect(nhatKy()).toHaveLength(1);
    expect(db.doc('SELECT COUNT(*) AS n FROM lead_da_gui')[0].n).toBe(2);
  });
});
