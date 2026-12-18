import fs from 'node:fs';
import path from 'node:path';

/**
 * Thanh breadcrumb chung cho mọi trang chưa tự có (18/12/2026: 80 trang tuyển sinh, cơ sở, quảng cáo
 * thiếu breadcrumb). Chạy trên dist/ sau khi build, vì hơn 130 trang tự dựng <html> riêng.
 * Trang nào đã có breadcrumb riêng (class/aria-label chứa "breadcrumb") thì giữ nguyên.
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
};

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

/** Dựng chuỗi [{name, href}] từ địa chỉ trang. Đoạn giữa chỉ thành link khi có trang thật. */
export function dungDuong(pathname, html, docTrang) {
  const doan = pathname.split('/').filter(Boolean);
  const out = [{ name: 'Trang chủ', href: '/' }];
  for (let i = 0; i < doan.length; i++) {
    const href = '/' + doan.slice(0, i + 1).join('/') + '/';
    const cuoi = i === doan.length - 1;
    if (cuoi) out.push({ name: tenNgan(html, null) || TEN_DOAN[doan[i]] || doan[i], href });
    else {
      const trang = docTrang(href);
      if (trang) out.push({ name: tenNgan(trang, doan[i]), href });
    }
  }
  return out;
}

const CSS =
  '<style>.va-bc{background:#fff;border-bottom:1px solid #eef1f5}.va-bc ol{max-width:1200px;margin:0 auto;padding:10px 1rem;list-style:none;display:flex;flex-wrap:nowrap;align-items:center;gap:6px;overflow:hidden;white-space:nowrap;font:500 14px/1.4 Inter,system-ui,sans-serif;color:#64748b}.va-bc li{display:flex;align-items:center;gap:6px;flex-shrink:0}.va-bc li:last-child{flex-shrink:1;min-width:0}.va-bc li+li::before{content:"";width:6px;height:6px;border-right:1.5px solid #94a3b8;border-top:1.5px solid #94a3b8;transform:rotate(45deg);margin-right:4px}.va-bc a{color:#26275D;text-decoration:none}.va-bc a:hover{text-decoration:underline}.va-bc [aria-current]{color:#475569;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}</style>';

export function veBreadcrumb(duong) {
  const li = duong
    .map((d, i) =>
      i === duong.length - 1
        ? `<li><span aria-current="page">${escHtml(d.name)}</span></li>`
        : `<li><a href="${d.href}">${escHtml(d.name)}</a></li>`)
    .join('');
  return `${CSS}<nav class="va-bc" aria-label="Breadcrumb"><ol>${li}</ol></nav>`;
}

export function schemaBreadcrumb(duong) {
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
  let them = 0;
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
        if (coBreadcrumb(html) || /<meta[^>]+name=["']robots["'][^>]+noindex/i.test(html) || /\/cam-on\/?$/.test(rel)) continue;
        const pathname = rel.endsWith('/') ? rel : rel + '/';
        const out = chenBreadcrumb(html, dungDuong(pathname, html, doc));
        if (out) { fs.writeFileSync(p, out); them++; } else boQua.push(pathname);
      }
    }
  };
  walk(distDir);
  return { them, boQua };
}
