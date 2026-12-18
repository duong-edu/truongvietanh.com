import fs from 'node:fs';
import path from 'node:path';

/**
 * Thanh breadcrumb chung cho mọi trang chưa tự có (18/12/2026: 80 trang tuyển sinh, cơ sở, quảng cáo
 * thiếu breadcrumb). Chạy trên dist/ sau khi build, vì hơn 130 trang tự dựng <html> riêng.
 * Trang đã có breadcrumb riêng (hơn 15 kiểu khác nhau, có cái nằm trong ảnh bìa) thì lấy lại các mục
 * của nó, gỡ nó đi và vẽ bằng thanh chung, để cả site một kiểu (18/12/2026).
 */
const ORIGIN = 'https://truongvietanh.com';

export const TEN_DOAN = {
  'tuyen-sinh': 'Tuyển sinh',
  'mam-non': 'Mầm non',
  'tieu-hoc': 'Tiểu học',
  thcs: 'THCS',
  thpt: 'THPT',
  'co-so': 'Cơ sở',
  'mam-non-go-vap': 'Mầm non Gò Vấp',
  'tham-quan-truong': 'Tham quan trường',
  'tham-quan': 'Tham quan',
  'dang-ky-som': 'Đăng ký sớm',
  'chuong-trinh': 'Chương trình',
  'so-sanh': 'So sánh',
  checklist: 'Checklist chọn trường',
  'chuyen-cap': 'Chuyển cấp',
  livestream: 'Livestream',
  'trai-he': 'Trại hè',
  'an-toan': 'An toàn',
  'do-tuoi': 'Độ tuổi',
  'gan-day': 'Gần đây',
  'khu-vuc': 'Khu vực',
  'song-ngu': 'Song ngữ',
  'vao-lop-1': 'Vào lớp 1',
  'viet-anh': 'Việt Anh',
  'qua-tang': 'Quà tặng',
  'hoc-phi': 'Học phí',
};

// Tên riêng giữ chữ hoa khi đưa tên trang về kiểu viết thường như câu.
const TEN_RIENG = ['Trường Việt Anh', 'Việt Anh', 'Gò Vấp', 'Bình Tân', 'Cần Giuộc', 'Nhân Lễ', 'Thái Sơn', 'Long Hậu', 'Rạch Giá', 'Tân Phú', 'TP.HCM', 'TPHCM', 'Lion Camp', 'Oxford', 'Cambridge', 'Singapore', 'Montessori', 'Birmingham', 'Phan Huy Ích', 'Việt Nam', 'tiếng Anh', 'IELTS', 'STEAM'];

/** "Tham Quan Mầm Non Việt Anh" → "Tham quan mầm non Việt Anh"; tên đã viết kiểu câu thì để nguyên. */
export function chuanTen(ten) {
  const tu = ten.split(/\s+/);
  const hoa = tu.filter((w) => /^\p{Lu}\p{Ll}/u.test(w)).length;
  if (tu.length < 2 || hoa / tu.length < 0.6) return ten;
  let out = tu.map((w, i) => (i === 0 || !/^\p{Lu}\p{Ll}+[\p{P}]*$/u.test(w) ? w : w.toLowerCase())).join(' ');
  for (const r of TEN_RIENG)
    out = out.replace(new RegExp(r.replace(/[.]/g, '\\.'), 'giu'), (m, i) => (i === 0 ? m[0] + r.slice(1) : r));
  return out;
}

const escHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const decode = (s) =>
  String(s)
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();

/** Tên ngắn của một trang: theo bảng tên, rồi H1 ngắn, rồi phần đầu thẻ <title>. */
export function tenNgan(html, slug) {
  if (slug && TEN_DOAN[slug]) return TEN_DOAN[slug];
  const h1 = /<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(html);
  const t1 = h1 ? decode(h1[1]) : '';
  if (t1 && t1.length <= 42) return t1;
  const t = /<title>([\s\S]*?)<\/title>/i.exec(html);
  let tt = t ? decode(t[1]) : '';
  tt = tt.split(/\s[|–—·-]\s|:\s/)[0].trim();
  if (tt && tt.length <= 48) return tt;
  if (tt) return tt.slice(0, 45).replace(/\s+\S*$/, '') + '…';
  return slug || '';
}

/** Có thanh breadcrumb hiện trên trang (không tính dữ liệu ẩn cho Google). */
export function coBreadcrumb(html) {
  return /<[a-z]+\b[^>]*\b(?:class|aria-label)="[^"]*breadcrumb/i.test(html);
}

const MO_BC = /<(nav|div|ol|ul|p|section)\b[^>]*\b(?:class|aria-label)="[^"]*breadcrumb[^"]*"[^>]*>/i;

/** Tìm breadcrumb cũ đang hiện: vị trí và các mục [{name, href}]. Không có thì null. */
export function layBreadcrumbCu(html) {
  const m = MO_BC.exec(html);
  if (!m) return null;
  const tag = m[1].toLowerCase();
  const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'gi');
  re.lastIndex = m.index;
  let sau = 0, end = -1, x;
  while ((x = re.exec(html))) {
    sau += x[1] ? -1 : 1;
    if (sau === 0) { end = x.index + x[0].length; break; }
  }
  if (end === -1) return null;
  const trong = html.slice(m.index + m[0].length, end - tag.length - 3);
  const items = [];
  const reA = /<a\b[^>]*\bhref="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi;
  let a, cuoi = 0;
  while ((a = reA.exec(trong))) {
    const name = decode(a[2]);
    if (name) items.push({ name, href: a[1] });
    cuoi = a.index + a[0].length;
  }
  const du = decode(trong.slice(cuoi).replace(/<!--[\s\S]*?-->/g, '')).replace(/^[\s/›»>|·•\-–]+|[\s/›»>|·•\-–]+$/g, '').trim();
  if (du) items.push({ name: du, href: null });
  return { start: m.index, end, items };
}

/** Dựng chuỗi [{name, href}] từ địa chỉ trang. Đoạn giữa chỉ thành link khi có trang thật. */
export function dungDuong(pathname, html, docTrang) {
  const doan = pathname.split('/').filter(Boolean);
  const out = [{ name: 'Trang chủ', href: '/' }];
  for (let i = 0; i < doan.length; i++) {
    const href = '/' + doan.slice(0, i + 1).join('/') + '/';
    const cuoi = i === doan.length - 1;
    if (cuoi) out.push({ name: TEN_DOAN[doan[i]] || tenNgan(html, null) || doan[i], href });
    else {
      const trang = docTrang(href);
      if (trang) out.push({ name: tenNgan(trang, doan[i]), href });
    }
  }
  return out;
}

const CSS =
  '<style>.va-bc{background:#fff;border-bottom:1px solid #eef1f5}' +
  '.va-bc ol{max-width:1200px;margin:0 auto;padding:11px 1rem;list-style:none;display:flex;align-items:center;gap:8px;overflow:hidden;white-space:nowrap;font:500 13.5px/1.4 Inter,system-ui,sans-serif;color:#64748b}' +
  '.va-bc li{white-space:nowrap!important;margin:0;padding:0;font-size:inherit;line-height:inherit;display:flex;align-items:center;gap:8px;flex-shrink:0;min-width:0}' +
  '.va-bc li:last-child{flex-shrink:1}' +
  '.va-bc li+li::before{content:"";flex:none;width:5px;height:5px;border-right:1.5px solid #cbd5e1;border-top:1.5px solid #cbd5e1;transform:rotate(45deg);margin-right:3px}' +
  '.va-bc a,.va-bc span{font:inherit;letter-spacing:0}.va-bc [aria-current]{font-weight:600}' +
  '.va-bc a{color:#64748b;text-decoration:none;display:inline-flex;align-items:center;gap:6px;padding:4px 0;transition:color .15s}' +
  '.va-bc a:hover{color:#26275D;text-decoration:underline;text-underline-offset:3px}' +
  '.va-bc svg{width:14px;height:14px;flex:none}' +
  '.va-bc [aria-current]{display:block;color:#26275D;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap!important}' +
  '@media(max-width:640px){.va-bc ol{padding:9px 1rem;font-size:13px}.va-bc li:not(:first-child):not(:last-child) a{max-width:34vw;overflow:hidden;text-overflow:ellipsis;display:block}.va-bc .va-bc-home{display:none}}</style>';
const NHA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/></svg>';

export function veBreadcrumb(duong) {
  duong = duong.map((d) => ({ ...d, name: chuanTen(d.name) }));
  const li = duong
    .map((d, i) =>
      i === duong.length - 1
        ? `<li><span aria-current="page">${escHtml(d.name)}</span></li>`
        : i === 0
          ? `<li><a href="${d.href}">${NHA}<span class="va-bc-home">${escHtml(d.name)}</span></a></li>`
          : `<li><a href="${d.href}">${escHtml(d.name)}</a></li>`)
    .join('');
  return `${CSS}<nav class="va-bc" aria-label="Breadcrumb"><ol>${li}</ol></nav>`;
}

export function schemaBreadcrumb(duong) {
  duong = duong.map((d) => ({ ...d, name: chuanTen(d.name) }));
  return `<script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: duong.map((d, i) => ({ '@type': 'ListItem', position: i + 1, name: d.name, item: ORIGIN + d.href })),
  }).replace(/</g, '\\u003c')}</script>`;
}

/** Chèn ngay dưới header của web (</header> đầu tiên), không có thì đầu <main>, rồi đầu <body>. */
export function chenBreadcrumb(html, duong) {
  const bar = veBreadcrumb(duong);
  const sau = (re) => { const m = re.exec(html); return m ? m.index + m[0].length : -1; };
  let i = sau(/<\/header>/i);
  if (i === -1) { const n = /<nav\b[^>]*>/i.exec(html); if (n) { const c = html.indexOf('</nav>', n.index); if (c !== -1) i = c + 6; } }
  if (i === -1) i = sau(/<main\b[^>]*>/i);
  if (i === -1) i = sau(/<body\b[^>]*>/i);
  if (i === -1) return null;
  const out = html.slice(0, i) + bar + html.slice(i);
  return /"BreadcrumbList"/.test(html) ? out : out.replace('</head>', schemaBreadcrumb(duong) + '</head>');
}

export function breadcrumbTuDong(distDir) {
  const doc = (href) => {
    const f = path.join(distDir, decodeURIComponent(href), 'index.html');
    return fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null;
  };
  let them = 0, doi = 0;
  const boQua = [];
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name === 'index.html') {
        const rel = '/' + path.relative(distDir, dir).split(path.sep).join('/');
        if (rel === '/' || /^\/(404|admin|_)/.test(rel)) continue;
        const html = fs.readFileSync(p, 'utf8');
        // Trang noindex (quảng cáo, cảm ơn) giữ nguyên: không lên Google, thêm đường dẫn chỉ làm khách rời phễu.
        if (/__AEO_/.test(html)) continue; // khuôn bài AEO: máy chủ thay chỗ trống trong breadcrumb lúc chạy
        if (/<meta[^>]+name=["']robots["'][^>]+noindex/i.test(html) || /\/cam-on\/?$/.test(rel)) continue;
        const pathname = rel.endsWith('/') ? rel : rel + '/';
        let goc = html, duong = null;
        const cu = coBreadcrumb(html) ? layBreadcrumbCu(html) : null;
        if (coBreadcrumb(html) && !cu) { boQua.push(pathname); continue; }
        if (cu) {
          goc = html.slice(0, cu.start) + html.slice(cu.end);
          if (cu.items.length >= 2) {
            const laHome = (h) => /^(https?:\/\/[^/]+)?\/?$/.test(h || 'x');
            duong = cu.items.map((d) => ({ name: d.name, href: d.href || pathname }));
            if (laHome(cu.items[0].href)) duong[0] = { name: 'Trang chủ', href: '/' };
            else duong.unshift({ name: 'Trang chủ', href: '/' });
            duong[duong.length - 1].href = pathname;
            doi++;
          }
        }
        const out = chenBreadcrumb(goc, duong || dungDuong(pathname, goc, doc));
        if (out) { fs.writeFileSync(p, out); them++; } else boQua.push(pathname);
      }
    }
  };
  walk(distDir);
  return { them, doi, boQua };
}
