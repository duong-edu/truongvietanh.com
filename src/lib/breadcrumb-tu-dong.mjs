import fs from 'node:fs';
import path from 'node:path';
import { chuanTen, veBreadcrumb, schemaBreadcrumb, CSS_VA_BC } from './va-bc.mjs';

// Phần vẽ + CSS nằm ở va-bc.mjs (JS thuần) để worker vẽ được breadcrumb cho bài AEO lúc chạy.
export { chuanTen, veBreadcrumb, schemaBreadcrumb };

/**
 * Thanh breadcrumb chung cho mọi trang chưa tự có (18/12/2026: 80 trang tuyển sinh, cơ sở, quảng cáo
 * thiếu breadcrumb). Chạy trên dist/ sau khi build, vì hơn 130 trang tự dựng <html> riêng.
 * Trang đã có breadcrumb riêng (hơn 15 kiểu khác nhau, có cái nằm trong ảnh bìa) thì lấy lại các mục
 * của nó, gỡ nó đi và vẽ bằng thanh chung, để cả site một kiểu (18/12/2026).
 */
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
          // Trang tự vẽ sẵn thanh này (khuôn bài blog) thì bỏ luôn khối CSS đi kèm, khỏi lặp hai lần.
          goc = (html.slice(0, cu.start) + html.slice(cu.end)).split(CSS_VA_BC).join('');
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
