/**
 * Cookie nhớ khách, CHỈ ghi khi khách đã bấm Đồng ý ở bảng cookie (va_cookie=yes).
 *
 * - `va_kh` do máy chủ ghi (HttpOnly): lần đầu đến từ đâu, quảng cáo đã bấm gần nhất, số lần ghé,
 *   số trang đã xem, chủ đề quan tâm. Không chứa tên, SĐT, email. Cookie do máy chủ ghi sống đủ hạn
 *   trên iPhone; cookie ghi bằng JavaScript bị Safari xoá sau 7 ngày.
 * - Khi khách gửi form, /api/lead đọc cookie này ngay trên request: lead quay lại sau vài ngày vẫn về
 *   đúng quảng cáo đã bấm (trong 30 ngày), và sales đọc được khách quan tâm gì. Form không phải sửa.
 * - Từ chối: xoá `va_kh`, không ghi gì nữa.
 * Giá trị trong cookie nằm ở máy khách nên coi như chữ khách tự gõ: luôn lọc và cắt ngắn khi đọc.
 */
const NGAY = 86400;
const HAN = 180 * NGAY;
const HAN_QUANG_CAO = 30; // ngày
const ngayVNam = (giay) => Math.floor((giay + 7 * 3600) / NGAY); // ngày theo giờ Việt Nam
const NGHI = 30 * 60; // 30 phút không xem gì thì lần sau tính là một lần ghé mới

const CHU_DE = [
  ['Học phí', /hoc-phi|chi-phi|hoc-bong/],
  ['Nội trú', /noi-tru|ban-tru/],
  ['Mầm non', /mam-non|nha-tre|tien-tieu-hoc/],
  ['Tiểu học', /tieu-hoc|lop-[1-5](?!\d)|lop1(?!\d)/],
  ['THCS', /thcs|trung-hoc-co-so|lop-[6-9](?!\d)|lop6/],
  ['THPT', /thpt|trung-hoc-pho-thong|lop-?1[0-2]|cap-?3/],
  ['Tiếng Anh', /ielts|tieng-anh|cambridge|song-ngu/],
  ['Trại hè', /trai-he/],
  ['Cơ sở', /^\/co-so|go-vap|binh-tan/],
  ['Tham quan trường', /tham-quan|school-tour|open-day|ngay-mo-cua/],
  ['Tuyển sinh', /^\/tuyen-sinh\/?$|ho-so|chuyen-truong/],
];
const TEN_CHU_DE = new Set(CHU_DE.map(([t]) => t));

const CLICK = [['Google Ads', /^(gclid|gbraid|wbraid|gclsrc)$/], ['Facebook', /^fbclid$/], ['TikTok', /^ttclid$/]];

const chu = (v, n = 80) => String(v ?? '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const so = (v, max) => Math.min(max, Math.max(0, Math.floor(Number(v)) || 0));

export function docCookie(header, ten) {
  for (const p of String(header || '').split(';')) {
    const i = p.indexOf('=');
    if (i > 0 && p.slice(0, i).trim() === ten) return p.slice(i + 1).trim();
  }
  return '';
}
export const daDongY = (header) => docCookie(header, 'va_cookie') === 'yes';

function maHoa(o) {
  const b = new TextEncoder().encode(JSON.stringify(o));
  let s = '';
  for (const x of b) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Đọc và lọc lại toàn bộ; hỏng hoặc bị sửa bậy thì coi như chưa có. */
export function docKhach(header) {
  const raw = docCookie(header, 'va_kh');
  if (!raw || raw.length > 3000) return null;
  try {
    const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(raw.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))));
    if (o?.v !== 1) return null;
    const t = {};
    for (const k of Object.keys(o.t || {})) if (TEN_CHU_DE.has(k)) t[k] = so(o.t[k], 999);
    return { v: 1, d: so(o.d, 99999), f: chu(o.f, 60), n: so(o.n, 9999), p: so(o.p, 99999), l: so(o.l, 1e11), t, ...(o.q ? { q: locQuangCao(o.q) } : {}) };
  } catch {
    return null;
  }
}

const locQuangCao = (q) => ({ s: chu(q.s), m: chu(q.m, 30), c: chu(q.c, 120), ct: chu(q.ct), te: chu(q.te), k: chu(q.k, 20), p: chu(q.p, 40), d: so(q.d, 99999) });

/** Lần chạm có trả tiền hoặc có gắn nhãn chiến dịch, lấy từ tham số trên link. */
export function quangCaoTuLink(params, ngay) {
  const g = (k) => params.get(k) || '';
  const s = g('utm_source');
  const co = s && !/^(direct|website|\(direct\))$/i.test(s);
  let k = '';
  for (const [ten, re] of CLICK) if ([...params.keys()].some((x) => re.test(x))) { k = ten; break; }
  if (!co && !k) return null;
  return locQuangCao({ s: co ? s : '', m: co ? g('utm_medium') : '', c: g('utm_campaign'), ct: g('utm_content'), te: g('utm_term'), k, p: g('pke_mkter') || g('utm_pke_mkter'), d: ngay });
}

export function nguonTuReferrer(ref) {
  let h = '';
  try { h = new URL(ref).hostname.replace(/^www\./, ''); } catch { return 'Vào thẳng'; }
  if (!h || /(^|\.)truongvietanh\.com$/.test(h)) return 'Vào thẳng';
  if (/(^|\.)(chatgpt\.com|openai\.com|perplexity\.ai|claude\.ai|gemini\.google\.com|copilot\.microsoft\.com)$/.test(h)) return 'Trợ lý AI';
  if (/(^|\.)google\./.test(h)) return 'Tìm trên Google';
  if (/(^|\.)(bing\.com|coccoc\.com|search\.yahoo\.com|duckduckgo\.com)$/.test(h)) return 'Tìm kiếm khác';
  if (/(^|\.)(facebook\.com|fb\.com|messenger\.com)$/.test(h)) return 'Facebook';
  if (/(^|\.)(zalo\.me|zaloapp\.com)$/.test(h)) return 'Zalo';
  if (/(^|\.)(youtube\.com|tiktok\.com|instagram\.com)$/.test(h)) return h.split('.').slice(-2)[0].replace(/^./, (c) => c.toUpperCase());
  return chu(h, 60);
}

/** Một lượt xem trang. `cu` là khách đọc từ cookie, null nếu mới. */
export function ghiLuotXem(cu, { path, params, referrer, giay }) {
  const ngay = ngayVNam(giay);
  const q = quangCaoTuLink(params, ngay);
  const o = cu ? { ...cu, t: { ...cu.t } } : { v: 1, d: ngay, f: q ? q.s || q.k : nguonTuReferrer(referrer), n: 0, p: 0, l: 0, t: {} };
  if (!o.n || giay - o.l > NGHI) o.n += 1;
  o.p += 1;
  o.l = giay;
  if (q) o.q = q;
  for (const [ten, re] of CHU_DE) if (re.test(path)) o.t[ten] = (o.t[ten] || 0) + 1;
  return o;
}

const duoi = (age) => `; Path=/; Max-Age=${age}; SameSite=Lax; Secure`;
export const setKhach = (o) => `va_kh=${maHoa(o)}${duoi(HAN)}; HttpOnly`;
export const xoaKhach = () => `va_kh=${duoi(0)}; HttpOnly`;
export const setLuaChon = (chon) => `va_cookie=${chon}${duoi(HAN)}`;

/** Gắn cookie vào một trang HTML sắp trả về. Không đồng ý thì trả nguyên. */
export function nhoLuotXem(response, request, url, giay = Math.floor(Date.now() / 1000)) {
  const ck = request.headers.get('Cookie') || '';
  if (request.method !== 'GET' || !daDongY(ck)) return response;
  if (response.status !== 200 && response.status !== 304) return response;
  const dest = request.headers.get('Sec-Fetch-Dest');
  if (dest ? dest !== 'document' : !(request.headers.get('Accept') || '').includes('text/html')) return response;
  if (/prefetch|prerender/.test((request.headers.get('Sec-Purpose') || '') + (request.headers.get('Purpose') || ''))) return response;
  const headers = new Headers(response.headers);
  headers.append('Set-Cookie', setKhach(ghiLuotXem(docKhach(ck), { path: url.pathname.toLowerCase(), params: url.searchParams, referrer: request.headers.get('Referer') || '', giay })));
  for (const c of giaHanQuangCao(ck, url.hostname)) headers.append('Set-Cookie', c);
  headers.set('Cache-Control', 'private, max-age=60'); // có cookie riêng của khách thì không để máy trung gian giữ bản chung
  const out = new Response(response.body, { status: response.status, headers });
  if (response.status !== 200 || typeof HTMLRewriter !== 'function') return out;
  return new HTMLRewriter().on('head', { element(el) { el.prepend(MA_DONG_Y, { html: true }); } }).transform(out);
}

/** POST /api/cookie {chon, utm, ref, path}: khách vừa bấm nút ở bảng cookie. */
export async function nhanLuaChon(request, url, giay = Math.floor(Date.now() / 1000)) {
  const origin = request.headers.get('Origin');
  if (origin && origin !== url.origin) return new Response(null, { status: 403 });
  let b;
  try { b = JSON.parse((await request.text()).slice(0, 4000)); } catch { return new Response(null, { status: 400 }); }
  if (b?.chon !== 'yes' && b?.chon !== 'no') return new Response(null, { status: 400 });
  const headers = new Headers({ 'Cache-Control': 'no-store' });
  headers.append('Set-Cookie', setLuaChon(b.chon));
  if (b.chon === 'no') headers.append('Set-Cookie', xoaKhach());
  else {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(b.utm || {})) if (k !== 'page_url' && typeof v === 'string') params.set(k, v);
    try { for (const [k, v] of new URL(b.utm?.page_url).searchParams) if (!params.has(k)) params.set(k, v); } catch { /* không có link */ }
    headers.append('Set-Cookie', setKhach(ghiLuotXem(docKhach(request.headers.get('Cookie')), { path: chu(b.path, 200).toLowerCase(), params, referrer: chu(b.ref, 500), giay })));
  }
  return new Response(null, { status: 204, headers });
}

const ngayVN = (d) => { const x = new Date(d * NGAY * 1000); return `${String(x.getUTCDate()).padStart(2, '0')}/${String(x.getUTCMonth() + 1).padStart(2, '0')}`; };

/**
 * Bổ sung cho lead (đối tượng sau normalizeFormData). Chỉ điền nguồn khi form không mang nguồn nào,
 * không bao giờ đè UTM thật của lần gửi này.
 */
export function boSungLead(data, header, giay = Math.floor(Date.now() / 1000)) {
  const kh = daDongY(header) ? docKhach(header) : null;
  if (!kh) return data;
  const ngay = ngayVNam(giay);
  const q = kh.q && ngay - kh.q.d <= HAN_QUANG_CAO ? kh.q : null;
  const trong = /^(|direct|website|\(direct\))$/i.test(String(data.utmSource || '').trim()) && !/[?&](gclid|gbraid|wbraid|gclsrc|fbclid|ttclid)=/i.test(data.page || '');
  if (q && trong) {
    if (q.s) Object.assign(data, { utmSource: q.s, utmMedium: q.m });
    else data.kenhDaNho = q.k;
    data.utmCampaign = data.utmCampaign || q.c;
    data.utmContent = data.utmContent || q.ct;
    data.utmTerm = data.utmTerm || q.te;
    data.pkeMkter = data.pkeMkter || q.p;
  }
  const quanTam = Object.entries(kh.t).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([t]) => t);
  data.hanhTrinh = [
    `Lần đầu ghé web ${ngayVN(kh.d)} (${kh.f || 'không rõ'})`,
    `${kh.n} lần ghé, ${kh.p} trang`,
    quanTam.length ? `Quan tâm: ${quanTam.join(', ')}` : '',
    q && trong ? `Đến qua link ngày ${ngayVN(q.d)}: ${[q.s || q.k, q.c].filter(Boolean).join(' / ')}` : '',
  ].filter(Boolean).join(' · ');
  return data;
}

/* ───────── Quảng cáo tối ưu hơn cho khách đã đồng ý ─────────
 * 1. Gia hạn cookie quảng cáo (_gcl_*, _fbp, _fbc, _ttp) bằng máy chủ: Safari xoá cookie do mã
 *    quảng cáo tự ghi sau 7 ngày, nên phụ huynh quay lại sau một tuần bị coi như khách mới.
 * 2. Email/SĐT khách gõ vào form được băm SHA-256 ngay trên máy khách rồi đặt vào dataLayer
 *    (`user_data` cho Google, `meta_user_data` cho Facebook). Thẻ chuyển đổi trong GTM đọc được
 *    thì Google/Facebook khớp lead với người đã bấm quảng cáo. Không gửi chữ gốc.
 * Khách chưa chọn: mọi thứ y như cũ. Khách từ chối: không có gì ở đây chạy.
 */
const COOKIE_QC = /^(_gcl_(aw|au|gb|dc|gs)|_fbp|_fbc|_ttp)$/;
const HAN_QC = 90 * NGAY;

export function giaHanQuangCao(header, hostname) {
  const out = [];
  const domain = /(^|\.)truongvietanh\.com$/.test(hostname) ? '; Domain=truongvietanh.com' : '';
  for (const p of String(header || '').split(';')) {
    const i = p.indexOf('=');
    const ten = p.slice(0, i).trim();
    const gt = p.slice(i + 1).trim();
    if (i > 0 && COOKIE_QC.test(ten) && /^[\w.\-~]{1,300}$/.test(gt)) out.push(`${ten}=${gt}; Path=/; Max-Age=${HAN_QC}; SameSite=Lax; Secure${domain}`);
  }
  return out;
}

/** Chạy trước GTM. Viết tay ES5 để chạy trên máy cũ. */
export const MA_DONG_Y = `<script>(function(w,d){var L=w.dataLayer=w.dataLayer||[];L.push({va_dong_y:true});var C=w.crypto&&w.crypto.subtle;if(!C||!w.TextEncoder)return;var K='va_ud',u={},da='';try{u=JSON.parse(sessionStorage.getItem(K)||'{}')}catch(e){}function h(s){return C.digest('SHA-256',new TextEncoder().encode(s)).then(function(b){var o='',a=new Uint8Array(b);for(var i=0;i<a.length;i++)o+=(a[i]+256).toString(16).slice(1);return o})}function day(){var k=(u.e||'')+(u.g||'');if(!k||k===da)return;da=k;var g={},m={};if(u.e){g.sha256_email_address=u.e;m.em=u.e}if(u.g){g.sha256_phone_number=u.g;m.ph=u.m}L.push({event:'va_user_data',user_data:g,meta_user_data:m});try{sessionStorage.setItem(K,JSON.stringify(u))}catch(e){}}function doc(t){if(!t||t.tagName!=='INPUT')return;var v=String(t.value||'').trim(),n=(t.type+' '+t.name+' '+t.id+' '+t.autocomplete).toLowerCase();if(/mail/.test(n)){v=v.toLowerCase();var p=v.split('@');if(p.length!==2||!/^[^\\s@]+$/.test(p[0])||!/^[^\\s@]+\\.[a-z]{2,}$/.test(p[1]))return;if(/^(gmail|googlemail)\\.com$/.test(p[1]))p[0]=p[0].replace(/\\./g,'');h(p.join('@')).then(function(x){u.e=x;day()})}else if(/tel|phone|sdt|dien/.test(n)){v=v.replace(/\\D/g,'');if(/^84\\d{9}$/.test(v))v='0'+v.slice(2);if(!/^0[35789]\\d{8}$/.test(v))return;Promise.all([h('+84'+v.slice(1)),h('84'+v.slice(1))]).then(function(x){u.g=x[0];u.m=x[1];day()})}}d.addEventListener('change',function(e){doc(e.target)},true);d.addEventListener('focusout',function(e){doc(e.target)},true);d.addEventListener('submit',function(e){var f=e.target.elements||[];for(var i=0;i<f.length;i++)doc(f[i])},true);day()})(window,document)</script>`;
