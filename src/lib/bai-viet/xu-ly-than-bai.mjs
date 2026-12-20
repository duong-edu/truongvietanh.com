/**
 * Bộ xử lý thân bài DÙNG CHUNG cho hai đường hiển thị bài blog (18/12/2026):
 *   1. Bài tĩnh: src/pages/blog/[slug].astro dựng bài Directus lúc build.
 *   2. Bài AEO: worker dựng lúc chạy (src/lib/aeo-webhook.js → khuon-bai.mjs).
 * JS thuần: không DOM, không fs — chạy được cả trong Astro lẫn Cloudflare Worker.
 *
 * Nhận HTML thô + ngữ cảnh, trả HTML đã chuẩn hoá cùng các phần khuôn bài cần dựng quanh nó:
 * đoạn trả lời nhanh, mục lục, hỏi đáp (để dựng FAQPage), nguồn tham khảo, số chữ, phút đọc.
 * Mọi việc làm ở đây là làm trên HTML do server trả về — crawler và mô hình AI không chạy JS vẫn
 * thấy đủ (mục lục có neo, câu trả lời hỏi đáp nằm sẵn trong <details>).
 */
import { rewriteBrokenBlogLinks, renderStrayMarkdown } from '../broken-blog-redirects.js';

const ORIGIN = 'https://truongvietanh.com';
const HOST_NOI_BO = /^(?:www\.)?truongvietanh\.com$/i;
/** Trang của chính trường/tác giả hoặc kênh nhắn tin: mở tab mới nhưng không tính là nguồn tham khảo. */
const HOST_KHONG_LA_NGUON = /(?:^|\.)(?:truongvietanh\.com|vietanh\.org|nguyenmanhduong\.com|zalo\.me|facebook\.com|fb\.com|fb\.me|m\.me|messenger\.com|instagram\.com|tiktok\.com)$/i;
/** Đường dẫn nội bộ không phải trang (không thêm "/" cuối). */
const DUONG_KHONG_PHAI_TRANG = /^\/(?:api|go|media|js|_astro|images|styles|fonts|cdn-cgi)\//i;

/* ───────────────────────── Tiện ích chữ ───────────────────────── */

export function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const TEN_KY_TU = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', ndash: '–', mdash: '—', hellip: '…',
  laquo: '«', raquo: '»', ldquo: '“', rdquo: '”', lsquo: '‘', rsquo: '’', middot: '·', copy: '©', reg: '®', trade: '™',
};

/** Giải mã thực thể HTML (giữ U+00A0 của &nbsp; — chữ schema phải trùng chữ hiển thị). */
export function giaiMa(s) {
  return String(s ?? '').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') {
      const c = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isInteger(c) && c > 0 && c <= 0x10ffff ? String.fromCodePoint(c) : m;
    }
    return TEN_KY_TU[e.toLowerCase()] ?? m;
  });
}

/** Chữ thuần của một đoạn HTML: bỏ thẻ, giải mã, gộp khoảng trắng ASCII (giữ U+00A0). */
export function chuCuaHtml(html) {
  return giaiMa(
    String(html || '')
      .replace(/<(script|style|template)\b[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/[ \t\r\n\f\v]+/g, ' ')
    .trim();
}

export function demChu(text) {
  const t = String(text || '').trim();
  return t ? t.split(/\s+/).length : 0;
}

export function slugifyVi(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80)
    .replace(/-+$/, '');
}

function layThuocTinh(attrs, ten) {
  const m = new RegExp(`\\s${ten}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'=<>\`]+))`, 'i').exec(attrs);
  return m ? (m[1] ?? m[2] ?? m[3] ?? '') : null;
}

function datThuocTinh(attrs, ten, giaTri) {
  const re = new RegExp(`\\s${ten}\\s*=\\s*(?:"[^"]*"|'[^']*'|[^\\s"'=<>\`]+)`, 'i');
  if (giaTri === null) return attrs.replace(re, '');
  const moi = ` ${ten}="${giaTri}"`;
  return re.test(attrs) ? attrs.replace(re, moi) : attrs.replace(/\s*\/?$/, (duoi) => moi + duoi);
}

function themClass(attrs, cls) {
  const cu = layThuocTinh(attrs, 'class');
  if (cu === null) return datThuocTinh(attrs, 'class', cls);
  if (cu.split(/\s+/).includes(cls)) return attrs;
  return datThuocTinh(attrs, 'class', `${cu} ${cls}`.trim());
}

/* ─────────────────── Thứ bậc tiêu đề (chuyển từ blog-html.js) ─────────────────── */

/**
 * Chuẩn hoá thứ bậc thẻ tiêu đề H2–H6 (giả định trang đã có 1 H1).
 * Dùng stack { orig, mapped } để hạ các cấp nhảy cóc (vd H2→H4→H5 thành H2→H3→H4)
 * đồng thời giữ đúng quan hệ anh-chị-em cùng bậc (H2→H4→H4 thành H2→H3→H3).
 */
export function normalizeHeadingHierarchy(html) {
  if (!html || typeof html !== 'string') return html || '';
  const stack = [{ orig: 1, mapped: 1 }];
  return html.replace(/<h([1-6])\b([^>]*)>([\s\S]*?)<\/h\1>/gi, (_, lvlStr, attrs, inner) => {
    const orig = Math.max(2, Number(lvlStr));
    while (stack.length > 1 && stack[stack.length - 1].orig >= orig) {
      stack.pop();
    }
    const parentMapped = stack[stack.length - 1].mapped;
    const mapped = Math.min(orig, parentMapped + 1);
    stack.push({ orig, mapped });
    return `<h${mapped}${attrs}>${inner}</h${mapped}>`;
  });
}

/* ───────────── Làm sạch thân bài CMS (chuyển từ blog-html.js + cleanContent của [slug].astro) ─────────────
 * Thân bài từ CMS có nhiều kiểu trình bày do nhiều đợt viết khác nhau: có bài kèm cả
 * thẻ <style> riêng (font Montserrat, nút cam, hộp gradient), mục lục riêng, khối
 * "Các bài khác trong cluster…" với nhãn "Bài 5 · L1 Tổng quan", nhãn "Câu trả lời
 * nhanh", "Tóm tắt nhanh (AI Overview)"… — toàn chữ nội bộ, người đọc không cần.
 * GIỮ NGUYÊN nội dung chữ của bài, chỉ:
 *   1. bỏ <style> nhúng trong thân bài (mẫu blog lo kiểu dáng thống nhất),
 *   2. bỏ mục lục riêng của bài (mẫu đã có mục lục, tránh hai mục lục),
 *   3. bỏ nhãn nội bộ, đổi "Tóm tắt nhanh (AI Overview)" thành "Tóm tắt",
 *   4. nhấc khối bài liên quan trong thân bài ra để mẫu hiển thị ở cuối bài (không mất link),
 *   5. bỏ emoji dùng làm biểu tượng (không đụng ©, ®, ™).
 */

const BLOCK_TAGS = 'div|nav|section|aside|span|p|ul|ol|blockquote';

function hasClass(attrs, cls) {
  const m = /\sclass\s*=\s*"([^"]*)"/i.exec(attrs) || /\sclass\s*=\s*'([^']*)'/i.exec(attrs);
  return !!m && m[1].split(/\s+/).includes(cls);
}

/** Tìm khối đầu tiên (từ vị trí `from`) có class `cls`, trả {start, end, tag, attrs, inner}. */
export function findBlockByClass(html, cls, from = 0) {
  const openRe = new RegExp(`<(${BLOCK_TAGS})\\b([^>]*)>`, 'gi');
  openRe.lastIndex = from;
  let m;
  while ((m = openRe.exec(html)) !== null) {
    if (!hasClass(m[2], cls)) continue;
    const tag = m[1].toLowerCase();
    const tagRe = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'gi');
    tagRe.lastIndex = m.index + m[0].length;
    let depth = 1;
    let t;
    while ((t = tagRe.exec(html)) !== null) {
      depth += t[1] ? -1 : 1;
      if (depth === 0) {
        return {
          start: m.index,
          end: t.index + t[0].length,
          tag,
          attrs: m[2],
          inner: html.slice(m.index + m[0].length, t.index),
        };
      }
    }
    return null; // thẻ không đóng — không đụng
  }
  return null;
}

/** Thay mọi khối có class `cls` bằng kết quả `fn(block)` (chuỗi rỗng = xoá). */
export function replaceBlocksByClass(html, cls, fn) {
  let out = html;
  let from = 0;
  for (let guard = 0; guard < 200; guard++) {
    const b = findBlockByClass(out, cls, from);
    if (!b) break;
    const rep = fn(b);
    out = out.slice(0, b.start) + rep + out.slice(b.end);
    from = b.start + rep.length;
  }
  return out;
}

// Emoji làm biểu tượng. Chừa ©®™ (cũng thuộc Extended_Pictographic) vì là ký hiệu pháp lý.
const EMOJI_RE = /(?:(?![©®™])[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}])(?:\u{FE0F}|\u{20E3}|[\u{1F3FB}-\u{1F3FF}]|\u{200D}(?:(?![©®™])\p{Extended_Pictographic})\u{FE0F}?)*\s?/gu;

export function stripEmoji(text) {
  return String(text || '').replace(EMOJI_RE, '').replace(/\uFE0F/g, '');
}

/** Bỏ emoji và chữ nội bộ "cluster" trong phần chữ (không đụng thuộc tính, <script>). */
function stripEmojiInHtml(html) {
  return html
    .split(/(<script\b[\s\S]*?<\/script>|<[^>]+>)/i)
    .map((part) => (part.startsWith('<') ? part : stripEmoji(part).replace(/(?:trong\s+)?(?:cùng\s+)?cluster\b/gi, 'cùng chủ đề')))
    .join('');
}

// Nhãn nội bộ do công cụ viết bài để lại — người đọc không cần.
const JARGON_LABEL_RE = /^(?:⚡\s*)?(?:câu trả lời nhanh|trả lời nhanh|quick answer|tl;?dr|ai overview)\s*:?$/i;

/**
 * @param {string} html thân bài từ CMS
 * @returns {{ html: string, relatedLinks: { href: string, title: string }[] }}
 */
export function polishBlogBody(html) {
  if (!html || typeof html !== 'string') return { html: html || '', relatedLinks: [] };
  let out = html.replace(/<style\b[\s\S]*?<\/style>\s*/gi, '');

  // Đợt bài cũ (va-*) tự mang dòng tác giả, nút chia sẻ và hộp tiểu sử: khuôn bài đã có đủ, giữ lại là lặp
  // và ảnh chân dung hiện nguyên cỡ gốc. Lời trích của tác giả giữ nguyên chữ, chỉ bỏ ảnh.
  for (const cls of ['va-meta', 'va-share', 'va-author-bio']) out = replaceBlocksByClass(out, cls, () => '');
  out = replaceBlocksByClass(out, 'va-author-head', (b) => `<${b.tag}${b.attrs}>${b.inner.replace(/<img\b[^>]*>\s*/gi, '')}</${b.tag}>`);

  // Mục lục riêng của bài
  for (const cls of ['toc', 'toc-box', 'table-of-contents']) out = replaceBlocksByClass(out, cls, () => '');

  // Đầu bài kiểu "hero" lặp lại tác giả/ngày/thời gian đọc mà mẫu đã có
  for (const cls of ['hero-badge', 'hero-meta', 'read-time']) out = replaceBlocksByClass(out, cls, () => '');

  // Nhãn "Câu trả lời nhanh" và tương tự
  out = replaceBlocksByClass(out, 'label', (b) => (JARGON_LABEL_RE.test(stripEmoji(chuCuaHtml(b.inner)).trim()) ? '' : `<${b.tag}${b.attrs}>${b.inner}</${b.tag}>`));
  out = out.replace(/Tóm tắt nhanh\s*\(AI Overview\)/gi, 'Tóm tắt').replace(/\s*\(AI Overview\)/gi, '');

  // Khối bài liên quan trong thân bài → nhấc link ra cho mẫu dựng ở cuối bài
  const relatedLinks = [];
  const takeLinks = (b) => {
    for (const a of b.inner.matchAll(/<a\b[^>]*href\s*=\s*"([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)) {
      const href = a[1];
      const titleHtml = (/<(?:div|span|strong|p)\b[^>]*class="[^"]*\btitle\b[^"]*"[^>]*>([\s\S]*?)<\/(?:div|span|strong|p)>/i.exec(a[2]) || /<strong\b[^>]*>([\s\S]*?)<\/strong>/i.exec(a[2]) || [null, a[2]])[1];
      const title = stripEmoji(chuCuaHtml(titleHtml)).trim();
      if (href && title && !relatedLinks.some((l) => l.href === href)) relatedLinks.push({ href, title });
    }
    return '';
  };
  out = replaceBlocksByClass(out, 'related', takeLinks);
  out = replaceBlocksByClass(out, 'related-grid', takeLinks);

  out = stripEmojiInHtml(out);
  // Ô biểu tượng rỗng sau khi bỏ emoji
  out = out.replace(/<(span|div)\b[^>]*class="[^"]*\b(?:feature-icon|icon)\b[^"]*"[^>]*>\s*<\/\1>/gi, '');
  // Gạch trang trí "─── … ───"
  out = out.replace(/─{2,}\s?/g, '');

  return { html: out, relatedLinks };
}

/** Lỗi cũ trong nội dung Directus (số điện thoại mẫu, Zalo sai, địa chỉ cũ, bảng viết kiểu Markdown). */
export function donNoiDungCms(html) {
  if (!html) return '';
  return String(html)
    // Mẫu đã có khối kêu gọi cuối bài
    .replace(/<h2[^>]*>\s*Bước Tiếp Theo\s*<\/h2>[\s\S]*?(?=<h2|$)/i, '')
    .replace(/0909\.?xxx\.?xxx/g, '0916 961 409')
    .replace(/href="tel:0909[^"]*"/g, 'href="tel:0916961409"')
    .replace(/zalo\.me\/truongvietanh/g, 'zalo.me/1678310120468101523')
    .replace(/zalo\.me\/0916961409/g, 'zalo.me/1678310120468101523')
    .replace(/\b20011\b/g, '2011')
    // Ngoặc kép thẳng nằm trong alt làm vỡ thẻ ảnh (bài "trẻ nghịch đất").
    .replace(/thấy "bẩn" là/g, 'thấy “bẩn” là')
    .replace(/269A\s*Nguyễn\s*Trọng\s*Tuyển[^<,\n"]{0,120}(Hồ\s*Chí\s*Minh|HCM|TPHCM)/gi, '160/72 Phan Huy Ích, phường An Hội Tây, Thành phố Hồ Chí Minh')
    .replace(/269A\s*Nguyễn\s*Trọng\s*Tuyển[^<"\n]{0,80}/gi, '160/72 Phan Huy Ích, phường An Hội Tây, Thành phố Hồ Chí Minh')
    .replace(/(<p>)?\|([^\n]+)\|\s*\n\s*\|[-\s|]+\|\s*\n((?:\s*\|[^\n]+\|\s*\n?)+)(<\/p>)?/g, (_m, _p1, headerRow, bodyRows) => {
      const headers = headerRow.split('|').map((h) => h.trim()).filter(Boolean);
      const rows = bodyRows.trim().split('\n').map((row) => row.split('|').map((c) => c.trim()).filter(Boolean));
      let out = '<table><thead><tr>';
      headers.forEach((h) => { out += `<th>${h}</th>`; });
      out += '</tr></thead><tbody>';
      rows.forEach((cols) => {
        out += '<tr>';
        cols.forEach((c) => { out += `<td>${c}</td>`; });
        out += '</tr>';
      });
      return `${out}</tbody></table>`;
    });
}

/* ───────────────────── Tách HTML thành các nút cấp ngoài ───────────────────── */

const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
const DONG_P = new Set(['p', 'div', 'ul', 'ol', 'dl', 'table', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'section', 'article', 'aside', 'figure', 'pre', 'hr', 'header', 'footer', 'nav', 'details', 'main', 'address']);
const TOKEN_RE = /<!--[\s\S]*?-->|<(script|style|template|textarea|pre)\b(?:[^>"']|"[^"]*"|'[^']*')*>[\s\S]*?<\/\1\s*>|<(\/?)([a-zA-Z][a-zA-Z0-9:-]*)\b(?:[^>"']|"[^"]*"|'[^']*')*?(\/?)>/g;

/**
 * Tách `html` (từ vị trí `from`) thành các nút cùng cấp. Dừng khi gặp thẻ đóng của phần tử cha.
 * Mỗi nút: { tag, start, end, html, openEnd?, closeStart?, trang? } — `trang` là chữ trắng giữa các thẻ.
 * Chịu được HTML viết thiếu thẻ đóng </p>, </li> như trình duyệt.
 */
export function tachNut(html, from = 0) {
  const nodes = [];
  const stack = [];
  let cur = null;
  let last = from;
  const re = new RegExp(TOKEN_RE.source, 'g');
  re.lastIndex = from;
  const pushText = (a, b) => {
    if (b <= a) return;
    const t = html.slice(a, b);
    nodes.push({ tag: '#text', start: a, end: b, html: t, trang: !t.trim() });
  };
  const dongNut = (end, closeStart) => {
    cur.end = end;
    cur.closeStart = closeStart;
    cur.html = html.slice(cur.start, end);
    nodes.push(cur);
    cur = null;
  };
  let m;
  while ((m = re.exec(html)) !== null) {
    const a = m.index;
    const b = re.lastIndex;
    if (!stack.length && a > last) pushText(last, a);
    last = b;
    if (m[0].startsWith('<!--')) {
      if (!stack.length) nodes.push({ tag: '#comment', start: a, end: b, html: m[0] });
      continue;
    }
    if (m[1]) {
      if (!stack.length) nodes.push({ tag: m[1].toLowerCase(), start: a, end: b, html: m[0], openEnd: a + m[0].indexOf('>') + 1, closeStart: b - `</${m[1]}>`.length });
      continue;
    }
    const tag = m[3].toLowerCase();
    if (m[2] === '/') {
      if (VOID_TAGS.has(tag)) continue;
      const idx = stack.lastIndexOf(tag);
      if (idx === -1) {
        if (!stack.length) return { nodes, end: a };
        continue; // thẻ đóng lạc, bỏ qua
      }
      stack.length = idx;
      if (!stack.length) dongNut(b, a);
      continue;
    }
    // Thẻ mở: trình duyệt tự đóng <p> khi gặp khối mới, <li> khi gặp <li> kế tiếp
    if (stack.length && stack[stack.length - 1] === 'p' && DONG_P.has(tag)) {
      stack.pop();
      if (!stack.length) dongNut(a, a);
    }
    if ((tag === 'li' || tag === 'dt' || tag === 'dd') && stack[stack.length - 1] === tag) stack.pop();
    const tuDong = m[4] === '/' || VOID_TAGS.has(tag);
    if (!stack.length) {
      if (tuDong) {
        nodes.push({ tag, start: a, end: b, html: m[0], openEnd: b, closeStart: b });
        continue;
      }
      cur = { tag, start: a, openEnd: b };
    }
    if (!tuDong) stack.push(tag);
  }
  if (cur) dongNut(html.length, html.length);
  else if (last < html.length) pushText(last, html.length);
  return { nodes, end: html.length };
}

const noiDung = (n) => (n.openEnd != null && n.closeStart != null ? n.html.slice(n.openEnd - n.start, n.closeStart - n.start) : '');
const theMo = (n) => (n.openEnd != null ? n.html.slice(0, n.openEnd - n.start) : '');
const laNutThat = (n) => !n.trang && n.tag !== '#comment';
const ghep = (nodes) => nodes.map((n) => n.html).join('');

/** Thân bài nằm gọn trong 1 khối bọc (div.article-content…) thì làm việc với phần bên trong. */
function timGoc(html) {
  let truoc = '';
  let sau = '';
  let trong = html;
  for (let d = 0; d < 4; d++) {
    const that = tachNut(trong).nodes.filter(laNutThat);
    const tong = that.reduce((s, n) => s + n.html.length, 0) || 1;
    const boc = that.find((n) => /^(div|section|article|main)$/.test(n.tag) && n.html.length / tong > 0.8);
    if (!boc || boc.closeStart == null) break;
    // Đừng chui vào khối có vai trò riêng (hỏi đáp, kêu gọi, tóm tắt): đó là nội dung, không phải vỏ.
    if (/class="[^"]*\b(?:faq|cta|tldr|quick-answer|related|bv-)/i.test(theMo(boc))) break;
    truoc += trong.slice(0, boc.openEnd);
    sau = trong.slice(boc.closeStart) + sau;
    trong = trong.slice(boc.openEnd, boc.closeStart);
  }
  return { truoc, trong, sau };
}

/* ───────────────────────── Nhận diện khối ───────────────────────── */

const FAQ_RE = /câu hỏi (?:thường|hay) gặp|thường được hỏi|(?:^|\s)faqs?(?:\s|:|$)|hỏi\s*[-–&]?\s*đáp|giải đáp thắc mắc|thắc mắc thường gặp/i;
const TOM_TAT_RE = /^(?:những điểm chính|điểm chính|ý chính|nội dung chính|tóm tắt(?: nhanh)?(?: bài viết)?|tóm lược|trả lời nhanh|câu trả lời nhanh|key takeaways|tl;?dr)\s*:?$/i;
const CLASS_TOM_TAT_RE = /class="[^"]*\b(?:tldr|quick-answer|key-takeaways|tom-tat|summary-box|tldr-box)\b/i;
const NGUON_RE = /^(?:nguồn tham khảo|tài liệu tham khảo|nguồn(?: dữ liệu)?|tham khảo)\s*:?$/i;

/** Nút là một H2 hoặc một khối bọc mở đầu bằng H2 → trả {id, text} của H2 đó. */
function h2CuaNut(n) {
  if (n.tag === 'h2') return { id: layThuocTinh(theMo(n), 'id'), text: chuCuaHtml(noiDung(n)) };
  if (/^(section|div|article)$/.test(n.tag) && !/class="[^"]*\b(?:cta|related|author|signature)/i.test(theMo(n))) {
    const trong = noiDung(n).replace(/^(?:\s|<!--[\s\S]*?-->|<(?:a|span)\b[^>]*>\s*<\/(?:a|span)>)*/, '');
    const m = /^<h2\b([^>]*)>([\s\S]*?)<\/h2>/i.exec(trong);
    if (m) return { id: layThuocTinh(m[1], 'id'), text: chuCuaHtml(m[2]) };
  }
  return null;
}

function laKhoiTomTat(n) {
  if (!/^(div|section|aside|blockquote)$/.test(n.tag)) return false;
  if (CLASS_TOM_TAT_RE.test(theMo(n))) return true;
  const m = /^\s*<(?:div|p|strong|h[2-4]|span)\b[^>]*>([\s\S]*?)<\/(?:div|p|strong|h[2-4]|span)>/i.exec(noiDung(n));
  return !!m && TOM_TAT_RE.test(chuCuaHtml(m[1]));
}

/** Bỏ dòng nhãn đầu khối tóm tắt ("Tóm tắt", "Điểm chính"…) vì khuôn bài đã có nhãn riêng. */
function boNhanDau(html) {
  return html.replace(/^\s*<(div|p|strong|h[2-4]|span)\b[^>]*>([\s\S]*?)<\/\1>\s*/i, (all, _t, inner) => (TOM_TAT_RE.test(chuCuaHtml(inner)) ? '' : all));
}

/* ───────────────────────── Hỏi đáp ───────────────────────── */

const SO_THU_TU_RE = /^\s*(?:(?:câu|q)\s*\d*\s*[:.)]\s*|\d{1,2}\s*[.)]\s+)/i;

/** Lấy các cặp hỏi–đáp trong một dãy nút; trả { items, tu, den } (chỉ số nút đầu/cuối bị thay). */
function layCapHoiDap(nodes, capH) {
  const that = nodes.map((n, i) => ({ n, i })).filter(({ n }) => laNutThat(n));
  const kq = (items) => (items.length >= 2 ? { items, tu: items[0].tu, den: items[items.length - 1].den } : null);

  // 1. <details><summary>Hỏi</summary>Đáp</details>
  const det = that.filter(({ n }) => n.tag === 'details');
  if (det.length >= 2) {
    const items = det.map(({ n, i }) => {
      const t = noiDung(n);
      const s = /<summary\b[^>]*>([\s\S]*?)<\/summary>/i.exec(t);
      return s ? { q: s[1], a: t.slice(s.index + s[0].length), tu: i, den: i } : null;
    }).filter(Boolean);
    const r = kq(items);
    if (r) return r;
  }

  // 2. Khối có .q và .a (kiểu cũ của CMS)
  const qa = that.filter(({ n }) => /^(div|li|section|article)$/.test(n.tag)).map(({ n, i }) => {
    const t = noiDung(n);
    const q = findBlockByClass(t, 'q');
    const a = q && findBlockByClass(t, 'a', q.end);
    return q && a ? { q: q.inner, a: a.inner, tu: i, den: i } : null;
  }).filter(Boolean);
  if (qa.length >= 2) return kq(qa);

  // 3. <div class="faq-item"><h3>Hỏi</h3><p>Đáp</p></div>
  const boc = that.filter(({ n }) => n.tag === 'div').map(({ n, i }) => {
    const t = noiDung(n);
    const h = /^\s*<h([3-6])\b[^>]*>([\s\S]*?)<\/h\1>/i.exec(t);
    const a = h ? t.slice(h.index + h[0].length) : '';
    return h && chuCuaHtml(a) ? { q: h[2], a, tu: i, den: i } : null;
  }).filter(Boolean);
  if (boc.length >= 2) return kq(boc);

  // 4. Tiêu đề hỏi (h3/h4…) + các khối trả lời tới tiêu đề kế tiếp
  const laTieuDeHoi = (n) => /^h[3-6]$/.test(n.tag) && Number(n.tag[1]) > capH;
  const laTieuDe = (n) => /^h[1-6]$/.test(n.tag);
  let items = [];
  for (let k = 0; k < that.length; k++) {
    const { n, i } = that[k];
    if (!laTieuDeHoi(n)) continue;
    const tl = [];
    for (let j = k + 1; j < that.length && !laTieuDe(that[j].n); j++) tl.push(that[j]);
    if (!tl.length) continue;
    items.push({ q: noiDung(n), tl, tu: i });
  }
  // 5. Đoạn in đậm kết thúc bằng dấu hỏi + đoạn trả lời
  if (items.length < 2) {
    items = [];
    const laHoiDam = (n) => n.tag === 'p' && /^\s*<(strong|b)\b[^>]*>[\s\S]*?<\/\1>\s*$/i.test(noiDung(n)) && /\?\s*$/.test(chuCuaHtml(noiDung(n)));
    for (let k = 0; k < that.length; k++) {
      const { n, i } = that[k];
      if (!laHoiDam(n)) continue;
      const tl = [];
      for (let j = k + 1; j < that.length && !laTieuDe(that[j].n) && !laHoiDam(that[j].n); j++) tl.push(that[j]);
      if (!tl.length) continue;
      items.push({ q: noiDung(n), tl, tu: i });
    }
  }
  if (items.length >= 2) {
    // Câu cuối không được nuốt đoạn kết bài: lấy tối đa bằng câu dài nhất phía trước.
    const toiDa = Math.max(1, ...items.slice(0, -1).map((x) => x.tl.length));
    const cuoi = items[items.length - 1];
    cuoi.tl = cuoi.tl.slice(0, toiDa);
    return kq(items.map((x) => ({ q: x.q, a: ghep(nodes.slice(x.tl[0].i, x.tl[x.tl.length - 1].i + 1)), tu: x.tu, den: x.tl[x.tl.length - 1].i })));
  }

  // 6. Một khối bọc chứa các câu (div.faq-list…) → tìm bên trong
  const boc1 = that.filter(({ n }) => /^(div|section|ul|ol|dl)$/.test(n.tag));
  for (const { n, i } of boc1) {
    const con = tachNut(n.html, n.openEnd - n.start).nodes;
    const r = layCapHoiDap(con, capH);
    if (r) return { items: r.items, tu: i, den: i };
  }
  return null;
}

/** Vẽ một câu hỏi đáp gập (câu trả lời nằm sẵn trong HTML, chỉ ẩn bằng <details>). */
export function veCauHoiDap({ id, q, aHtml }, capH = 3) {
  const h = Math.min(6, Math.max(2, capH));
  return `<details class="bv-faq__item" id="${escapeHtml(id)}"><summary class="bv-faq__q"><h${h} class="bv-faq__h">${escapeHtml(q)}</h${h}></summary><div class="bv-faq__a">${aHtml}</div></details>`;
}

function idDuyNhat(goc, daDung) {
  let id = goc || 'muc';
  let n = 2;
  while (daDung.has(id)) id = `${goc || 'muc'}-${n++}`;
  daDung.add(id);
  return id;
}

/** Tìm mục hỏi đáp đầu tiên có ≥ 2 câu, đổi thành MỘT khối gập. Trả { html, faq }. */
function xuLyHoiDap(html, daDung) {
  const reH = /<h([2-4])\b([^>]*)>([\s\S]*?)<\/h\1>/gi;
  let m;
  while ((m = reH.exec(html)) !== null) {
    if (!FAQ_RE.test(chuCuaHtml(m[3]))) continue;
    const capH = Number(m[1]);
    const sauTieuDe = m.index + m[0].length;
    const { nodes: tatCa } = tachNut(html, sauTieuDe);
    // Phạm vi mục hỏi đáp: tới tiêu đề cùng cấp hoặc cao hơn
    let het = tatCa.length;
    for (let i = 0; i < tatCa.length; i++) {
      const n = tatCa[i];
      if (/^h[1-6]$/.test(n.tag) && Number(n.tag[1]) <= capH) { het = i; break; }
      if (capH === 2 && h2CuaNut(n)) { het = i; break; }
    }
    const nodes = tatCa.slice(0, het);
    const r = layCapHoiDap(nodes, capH);
    if (!r) continue;
    const faq = [];
    const khoi = r.items.map((it) => {
      const q = chuCuaHtml(it.q).replace(SO_THU_TU_RE, '').trim();
      const aHtml = it.a.trim();
      const a = chuCuaHtml(aHtml);
      if (q.length < 6 || a.length < 12) return '';
      const id = idDuyNhat(`faq-${slugifyVi(q).slice(0, 60)}`, daDung);
      faq.push({ id, q, a, aHtml });
      return veCauHoiDap({ id, q, aHtml }, capH + 1);
    }).join('');
    if (faq.length < 2) continue;
    const a = nodes[r.tu].start;
    const b = nodes[r.den].end;
    return { html: `${html.slice(0, a)}<div class="bv-faq">${khoi}</div>${html.slice(b)}`, faq };
  }
  return { html, faq: [] };
}

/* ───────────────────────── Liên kết ───────────────────────── */

function phanLoaiLink(href) {
  const h = String(href || '').trim();
  if (!h || h.startsWith('#') || /^(?:mailto|tel|sms|javascript|data):/i.test(h)) return { loai: 'khac' };
  if (h.startsWith('/') && !h.startsWith('//')) return { loai: 'noi-bo', duong: h };
  let u;
  try {
    u = new URL(h.startsWith('//') ? `https:${h}` : h);
  } catch {
    return { loai: h.includes(':') ? 'khac' : 'noi-bo', duong: h };
  }
  if (!/^https?:$/.test(u.protocol)) return { loai: 'khac' };
  if (HOST_NOI_BO.test(u.hostname)) return { loai: 'noi-bo', duong: u.pathname + u.search + u.hash, tuyetDoi: true };
  return { loai: 'ngoai', host: u.hostname.replace(/^www\./i, ''), url: u };
}

/** Link nội bộ '/x' thiếu '/' cuối: Cloudflare trả 307 rồi mới 200, mất một vòng mạng mỗi lần bấm. */
function themGachCuoi(href) {
  return href.replace(/^((?:https?:\/\/(?:www\.)?truongvietanh\.com)?)(\/[^?#]*)/i, (all, goc, duong) => {
    if (duong.endsWith('/') || /\.[a-z0-9]{2,5}$/i.test(duong) || DUONG_KHONG_PHAI_TRANG.test(duong)) return all;
    return `${goc}${duong}/`;
  });
}

const CHU_LINK_CHUNG = /^(?:tại đây|ở đây|xem thêm|xem|link|nguồn|đây|chi tiết|bấm vào đây|click)$/i;

function xuLyLink(html) {
  const nguon = [];
  const daCo = new Set();
  const blogNoiBo = new Set();
  const out = html.replace(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi, (all, attrs, inner) => {
    const href = giaiMa(layThuocTinh(attrs, 'href') || '');
    const p = phanLoaiLink(href);
    if (p.loai === 'noi-bo') {
      const blog = /^\/blog\/([a-z0-9-]+)\/?(?:[?#]|$)/i.exec(p.duong || '');
      if (blog) blogNoiBo.add(blog[1].toLowerCase());
      let a = attrs;
      // Link nội bộ mở cùng tab (giữ người đọc đi tiếp trong site)
      if ((layThuocTinh(a, 'target') || '').toLowerCase() === '_blank') {
        a = datThuocTinh(a, 'target', null);
        const rel = (layThuocTinh(a, 'rel') || '').split(/\s+/).filter((r) => r && !/^(?:noopener|noreferrer)$/i.test(r));
        a = datThuocTinh(a, 'rel', rel.length ? rel.join(' ') : null);
      }
      const rawHref = layThuocTinh(a, 'href');
      const moi = themGachCuoi(rawHref || '');
      if (rawHref && moi !== rawHref) a = datThuocTinh(a, 'href', moi);
      return `<a${a}>${inner}</a>`;
    }
    if (p.loai !== 'ngoai') return all;
    let a = datThuocTinh(attrs, 'target', '_blank');
    const rel = new Set((layThuocTinh(a, 'rel') || '').split(/\s+/).filter(Boolean).map((r) => r.toLowerCase()));
    rel.add('noopener');
    a = datThuocTinh(a, 'rel', [...rel].join(' '));
    if (!/<img\b/i.test(inner)) a = themClass(a, 'bv-ngoai');
    if (!HOST_KHONG_LA_NGUON.test(p.host)) {
      const khoa = href.replace(/#.*$/, '');
      if (!daCo.has(khoa)) {
        daCo.add(khoa);
        const chu = chuCuaHtml(inner);
        const nhan = chu.length >= 4 && !CHU_LINK_CHUNG.test(chu) ? chu.slice(0, 140) : p.host;
        nguon.push({ href: khoa, label: nhan, domain: p.host });
      }
    }
    return `<a${a}>${inner}</a>`;
  });
  return { html: out, nguon, blogNoiBo };
}

/* ───────────────────────── Ảnh, bảng, khung nhúng ───────────────────────── */

function xuLyAnh(html, tieuDe, coAnhDaiDien) {
  let thu = 0;
  return html.replace(/<img\b([^>]*?)\s*\/?>/gi, (all, attrs) => {
    let a = attrs;
    const alt = layThuocTinh(a, 'alt');
    if (alt === null || !alt.trim()) a = datThuocTinh(a, 'alt', escapeHtml(tieuDe));
    if (thu === 0 && !coAnhDaiDien) {
      // Ảnh đầu bài thường là ảnh lớn nhất màn hình đầu: tải ngay, không đợi cuộn
      a = datThuocTinh(a, 'loading', null);
      a = datThuocTinh(a, 'fetchpriority', null);
    } else {
      a = datThuocTinh(a, 'loading', 'lazy');
    }
    a = datThuocTinh(a, 'decoding', 'async');
    thu++;
    return `<img${a}>`;
  });
}

function xuLyBang(html) {
  return html
    .replace(/<div class="blog-table-wrap">\s*(<table\b[\s\S]*?<\/table>)\s*<\/div>/gi, '$1')
    .replace(/<table\b[\s\S]*?<\/table>/gi, (t) => `<div class="bv-bang">${t}</div>`)
    .replace(/<iframe\b(?![^>]*\sloading=)([^>]*)>/gi, '<iframe loading="lazy"$1>');
}

/* ───────────────────────── Tiêu đề, mục lục ───────────────────────── */

/** Gắn id cho H2/H3 (bỏ dấu, duy nhất) + bỏ số thứ tự gõ trùng "1. 1. ". */
function ganIdTieuDe(html, daDung) {
  return html.replace(/<h([23])\b([^>]*)>([\s\S]*?)<\/h\1>/gi, (all, lvl, attrs, inner) => {
    const trong = inner.replace(/^(\s*(?:<[^>]+>\s*)*)(\d{1,2})\s*[.)]\s*\2\s*[.)]\s*/, '$1$2. ');
    const chu = chuCuaHtml(trong);
    if (!chu) return all;
    const coSan = layThuocTinh(attrs, 'id');
    let id;
    if (coSan && !daDung.has(coSan)) {
      id = coSan;
      daDung.add(id);
    } else {
      id = idDuyNhat(slugifyVi(chu) || 'muc', daDung);
    }
    return `<h${lvl}${datThuocTinh(attrs, 'id', id)}>${trong}</h${lvl}>`;
  });
}

const boSoDau = (t) => t.replace(/^\s*(?:\d{1,2}|[IVX]{1,4})\s*[.):–-]\s+/, '').trim();

/* ───────────────────────── Đoạn mở đầu ───────────────────────── */

const CAU_HOI_RE = /\?|(?:^|\s)(?:là gì|có nên|nên chọn|nên cho|bao nhiêu|khi nào|thế nào|ra sao|ở đâu|tại sao|vì sao|có phải|có cần|làm sao|mấy tuổi|có tốt|có đáng)(?:$|[\s,.:;!])/i;

/** Tiêu đề dạng câu hỏi thì hộp mở đầu là "Trả lời nhanh". */
export function laTieuDeHoi(tieuDe) {
  return CAU_HOI_RE.test(String(tieuDe || ''));
}

/* ───────────────────────── Chỗ chèn giữa bài ───────────────────────── */

/**
 * Bài có `n` mục H2 nội dung → chèn trước mục thứ t (t = 1..n-1, tức là sau t mục).
 * Thẻ tư vấn ở giữa bài; 1 dòng "Xem thêm" (bài 3–5 mục) hoặc 2 dòng (từ 6 mục) rải về hai phía,
 * cố không đặt sát nhau để người đọc không gặp ba chỗ ngắt liền mạch.
 */
export function chonViTriChen(n, coTheGiua) {
  const c = coTheGiua ? Math.max(1, Math.min(n - 1, Math.round(n / 2))) : -1;
  const soDong = n >= 6 ? 2 : 1;
  const dich = coTheGiua
    ? soDong === 2 ? [n / 4, (3 * n) / 4] : [n >= 5 ? n / 4 : (3 * n) / 4]
    : soDong === 2 ? [n / 3, (2 * n) / 3] : [n / 2];
  const ds = [];
  const tatCa = Array.from({ length: Math.max(0, n - 1) }, (_, k) => k + 1);
  for (const muc of dich) {
    const daDung = [c, ...ds].filter((x) => x >= 1);
    const xa = new Set(daDung.flatMap((x) => [x - 1, x, x + 1]));
    let ung = tatCa.filter((t) => !xa.has(t));
    if (!ung.length) ung = tatCa.filter((t) => !daDung.includes(t));
    if (!ung.length) continue;
    ung.sort((a, b) => Math.abs(a - muc) - Math.abs(b - muc) || a - b);
    ds.push(ung[0]);
  }
  return { c, ds: ds.sort((a, b) => a - b) };
}

/* ───────────────────────── Hàm chính ───────────────────────── */

/**
 * @param {string} html HTML thô của thân bài
 * @param {{
 *   title: string, slug: string, nguon?: 'cms'|'aeo', origin?: string,
 *   related?: { title: string, slug: string }[],
 *   chenGiuaBai?: string,   // thẻ tư vấn giữa bài (HTML), chèn quanh giữa bài
 *   anhDaiDien?: string|null,
 * }} ctx
 */
export function xuLyThanBai(html, ctx = {}) {
  const title = String(ctx.title || '').trim();
  const slug = String(ctx.slug || '').trim();
  const daDung = new Set(['blogArticleBody']);

  // 1. Dọn trước
  let s = String(html || '');
  if (ctx.nguon === 'cms') s = donNoiDungCms(s);
  s = s.replace(/<h1\b[^>]*>[\s\S]*?<\/h1>\s*/i, ''); // khuôn đã có H1
  s = rewriteBrokenBlogLinks(s, slug ? `/blog/${slug}/` : '');
  s = renderStrayMarkdown(s);
  const { html: sach, relatedLinks } = polishBlogBody(s);
  s = normalizeHeadingHierarchy(sach);

  // Ảnh đại diện của mẫu chỉ hiện khi thân bài chưa tự có ảnh ở đầu
  const anh = ctx.anhDaiDien || '';
  const hienAnhDaiDien = !!anh && !/<img\b/i.test(s.slice(0, 1500)) && !s.includes(anh);

  // 2. Tiêu đề, ảnh, bảng, link
  s = ganIdTieuDe(s, daDung);
  s = xuLyAnh(s, title, hienAnhDaiDien);
  s = xuLyBang(s);
  const lk = xuLyLink(s);
  s = lk.html;

  // 3. Hỏi đáp → một khối gập
  const hd = xuLyHoiDap(s, daDung);
  s = hd.html;

  // 4. Làm việc theo nút cấp ngoài của phần ruột bài
  const goc = timGoc(s);
  let nodes = tachNut(goc.trong).nodes;
  const that = () => nodes.filter(laNutThat);

  // 4a. Đoạn mở đầu → hộp trả lời nhanh (nằm trên ảnh đại diện)
  let moDau = null;
  const dau = that()[0];
  if (dau && dau.tag === 'p' && !/<img\b/i.test(dau.html)) {
    const n = demChu(chuCuaHtml(dau.html));
    if (n >= 12 && n <= 90) {
      moDau = { html: noiDung(dau).trim(), nhan: laTieuDeHoi(title) ? 'Trả lời nhanh' : '' };
      nodes = nodes.filter((x) => x !== dau);
    }
  }
  // Bài mở bằng một đoạn trích không ghi người nói: đó là tóm tắt. Đưa lên làm hộp trả lời nhanh,
  // để không thành hai khối vàng nói cùng một ý (hộp từ excerpt + đoạn trích).
  if (!moDau && dau && dau.tag === 'blockquote') {
    const trong = boNhanDau(noiDung(dau)).trim();
    const chu = chuCuaHtml(trong);
    const n = demChu(chu);
    if (n >= 12 && n <= 140 && !/<(?:cite|footer|img)\b/i.test(trong) && !/^["“][\s\S]*["”][.!?]?$/.test(chu)) {
      moDau = { html: trong, nhan: laTieuDeHoi(title) ? 'Trả lời nhanh' : '', khoi: true };
      nodes = nodes.filter((x) => x !== dau);
    }
  }
  if (!moDau && dau) {
    const h2 = h2CuaNut(dau);
    if ((h2 && TOM_TAT_RE.test(h2.text) && dau.tag === 'h2') || laKhoiTomTat(dau)) {
      if (dau.tag === 'h2') {
        // H2 "Tóm tắt" + các khối tới H2 kế tiếp
        const ds = [];
        for (const x of nodes.slice(nodes.indexOf(dau) + 1)) {
          if (laNutThat(x) && (h2CuaNut(x) || /^h[1-2]$/.test(x.tag))) break;
          ds.push(x);
        }
        const trong = ghep(ds).trim();
        if (chuCuaHtml(trong)) {
          moDau = { html: trong, nhan: laTieuDeHoi(title) ? 'Trả lời nhanh' : 'Tóm tắt', khoi: true };
          nodes = nodes.filter((x) => x !== dau && !ds.includes(x));
        }
      } else {
        const trong = boNhanDau(noiDung(dau)).trim();
        if (chuCuaHtml(trong)) {
          moDau = { html: trong, nhan: laTieuDeHoi(title) ? 'Trả lời nhanh' : 'Tóm tắt', khoi: true };
          nodes = nodes.filter((x) => x !== dau);
        }
      }
    }
  }

  // 4b. Khối tóm tắt/điểm chính còn trong bài → tô nổi
  {
    const moi = [];
    let daBoc = false;
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      if (!laNutThat(n)) { moi.push(n); continue; }
      if (laKhoiTomTat(n)) {
        moi.push({ ...n, html: n.html.replace(/^<([a-z0-9]+)\b([^>]*)>/i, (_, t, at) => `<${t}${themClass(at, 'bv-tom-tat')}>`) });
        continue;
      }
      if (!daBoc && n.tag === 'h2' && TOM_TAT_RE.test(chuCuaHtml(noiDung(n)))) {
        const ds = [n];
        let j = i + 1;
        for (; j < nodes.length; j++) {
          const x = nodes[j];
          if (laNutThat(x) && (h2CuaNut(x) || /^h[1-2]$/.test(x.tag))) break;
          ds.push(x);
        }
        moi.push({ tag: 'section', html: `<section class="bv-tom-tat">${ghep(ds)}</section>`, tomTat: true, h2: h2CuaNut(n) });
        daBoc = true;
        i = j - 1;
        continue;
      }
      moi.push(n);
    }
    nodes = moi;
  }

  // 4c. Ranh giới các mục H2: mục lục + chỗ chèn
  const ranh = [];
  nodes.forEach((n, i) => {
    if (!laNutThat(n)) return;
    const h = n.tomTat ? n.h2 : h2CuaNut(n);
    if (!h) return;
    const loai = n.tomTat || TOM_TAT_RE.test(h.text) ? 'tom-tat' : FAQ_RE.test(h.text) ? 'faq' : NGUON_RE.test(h.text) ? 'nguon' : 'noi-dung';
    ranh.push({ i, id: h.id, text: h.text, loai });
  });
  const viTriFaq = ranh.find((r) => r.loai === 'faq' || r.loai === 'nguon');
  const noiDungH2 = ranh.filter((r) => r.loai === 'noi-dung' && (!viTriFaq || r.i < viTriFaq.i));

  let toc = ranh.filter((r) => r.id && (r.loai === 'noi-dung' || r.loai === 'faq')).map((r) => ({ id: r.id, text: boSoDau(r.text) }));
  if (toc.length < 3) {
    // Khung bài lạ (H2 nằm sâu trong nhiều lớp bọc): vẫn lấy đủ H2 cho mục lục
    const tatCa = [...s.matchAll(/<h2\b([^>]*)>([\s\S]*?)<\/h2>/gi)]
      .map((m) => ({ id: layThuocTinh(m[1], 'id'), text: chuCuaHtml(m[2]) }))
      .filter((h) => h.id && h.text && !TOM_TAT_RE.test(h.text) && !NGUON_RE.test(h.text));
    if (tatCa.length > toc.length) toc = tatCa.map((h) => ({ id: h.id, text: boSoDau(h.text) }));
  }

  // 4d. Chèn: dấu mục lục điện thoại, "Xem thêm", thẻ tư vấn giữa bài
  const chen = new Map(); // chỉ số nút → HTML chèn TRƯỚC nút đó
  const themChen = (i, h) => chen.set(i, (chen.get(i) || '') + h);

  if (toc.length >= 3) {
    const dauTien = noiDungH2[0] || ranh.find((r) => r.loai !== 'tom-tat');
    if (dauTien) {
      const truoc = nodes.slice(0, dauTien.i).filter(laNutThat);
      const tomTatDau = truoc.length && truoc.every((x) => x.tomTat || laKhoiTomTat(x));
      if (truoc.length <= 3 || tomTatDau) themChen(dauTien.i, '<!--bv-muc-luc-->');
      else themChen(nodes.indexOf(truoc[1]) + 1, '<!--bv-muc-luc-->');
    } else {
      themChen(0, '<!--bv-muc-luc-->');
    }
  }

  const lienQuan = (ctx.related || []).filter((r) => r && r.slug && r.title && r.slug !== slug && !lk.blogNoiBo.has(String(r.slug).toLowerCase()));
  const daXemThem = [];
  const veXemThem = (bai) => `<p class="bv-xem-them"><span class="bv-xem-them__nhan">Xem thêm:</span> <a href="/blog/${escapeHtml(bai.slug)}/">${escapeHtml(bai.title)}</a></p>`;
  const n = noiDungH2.length;
  const giuaBai = String(ctx.chenGiuaBai || '');
  let daChenGiua = false;
  if (n >= 3) {
    const { c, ds } = chonViTriChen(n, !!giuaBai);
    for (const t of ds) {
      const bai = lienQuan[daXemThem.length];
      if (!bai) break;
      themChen(noiDungH2[t].i, veXemThem(bai));
      daXemThem.push(bai.slug);
    }
    if (c >= 1) {
      themChen(noiDungH2[c].i, giuaBai);
      daChenGiua = true;
    }
  }
  if (giuaBai && !daChenGiua) {
    // Bài ít mục H2: đặt trước một đoạn văn ở khoảng 45% bài
    const ung = nodes.map((x, i) => ({ x, i })).filter(({ x }) => laNutThat(x) && /^(p|h2|h3|section)$/.test(x.tag));
    const gioiHan = viTriFaq ? viTriFaq.i : nodes.length;
    const truocFaq = ung.filter(({ i }) => i < gioiHan);
    if (truocFaq.length >= 6) {
      themChen(truocFaq[Math.floor(truocFaq.length * 0.45)].i, giuaBai);
      daChenGiua = true;
    }
  }

  const ruot = nodes.map((x, i) => (chen.get(i) || '') + x.html).join('');
  const body = (goc.truoc + ruot + goc.sau).trim();

  // 5. Nguồn tham khảo: chỉ dựng khi bài chưa tự có mục nguồn
  const coMucNguon = [...body.matchAll(/<h[2-4]\b[^>]*>([\s\S]*?)<\/h[2-4]>/gi)].some((m) => NGUON_RE.test(chuCuaHtml(m[1])));
  const sources = coMucNguon ? [] : lk.nguon;

  const chuToanBai = `${moDau ? chuCuaHtml(moDau.html) : ''} ${chuCuaHtml(body)}`.trim();
  const wordCount = demChu(chuToanBai);
  const readMinutes = Math.max(1, Math.round(wordCount / 230));

  return {
    html: body,
    moDau,
    toc: toc.length >= 3 ? toc : [],
    faq: hd.faq.map(({ id, q, a }) => ({ id, q, a })),
    sources,
    wordCount,
    readMinutes,
    relatedLinks,
    xemThem: daXemThem,
    hienAnhDaiDien,
    coTheGiuaBai: daChenGiua,
  };
}
