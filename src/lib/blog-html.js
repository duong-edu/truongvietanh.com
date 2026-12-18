/**
 * Chuẩn hoá thứ bậc thẻ tiêu đề H2–H6 trong nội dung HTML bài viết (giả định trang đã có 1 H1).
 * Sử dụng stack { orig, mapped } để hạ các cấp nhảy cóc (vd H2→H4→H5 thành H2→H3→H4)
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

/* ───────────── Làm sạch thân bài CMS cho mẫu blog mới (18/12/2026) ─────────────
 * Thân bài từ CMS có nhiều kiểu trình bày do nhiều đợt viết khác nhau: có bài kèm cả
 * thẻ <style> riêng (font Montserrat, nút cam, hộp gradient), mục lục riêng, khối
 * "Các bài khác trong cluster…" với nhãn "Bài 5 · L1 Tổng quan", nhãn "Câu trả lời
 * nhanh", "Tóm tắt nhanh (AI Overview)"… — toàn chữ nội bộ, người đọc không cần.
 * Hàm này GIỮ NGUYÊN nội dung chữ của bài, chỉ:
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

function textOf(html) {
  return String(html || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

// Emoji làm biểu tượng. Chừa ©®™ (cũng thuộc Extended_Pictographic) vì là ký hiệu pháp lý.
const EMOJI_RE = /(?:(?![©®™])[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}])(?:\u{FE0F}|\u{20E3}|[\u{1F3FB}-\u{1F3FF}]|\u{200D}(?:(?![©®™])\p{Extended_Pictographic})\u{FE0F}?)*\s?/gu;

export function stripEmoji(text) {
  return String(text || '').replace(EMOJI_RE, '').replace(/\uFE0F/g, '');
}

/** Bỏ emoji trong phần chữ (không đụng thuộc tính, <script>). */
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

  // Mục lục riêng của bài
  for (const cls of ['toc', 'toc-box', 'table-of-contents']) out = replaceBlocksByClass(out, cls, () => '');

  // Đầu bài kiểu "hero" lặp lại tác giả/ngày/thời gian đọc mà mẫu đã có
  for (const cls of ['hero-badge', 'hero-meta', 'read-time']) out = replaceBlocksByClass(out, cls, () => '');

  // Nhãn "Câu trả lời nhanh" và tương tự
  out = replaceBlocksByClass(out, 'label', (b) => (JARGON_LABEL_RE.test(stripEmoji(textOf(b.inner)).trim()) ? '' : `<${b.tag}${b.attrs}>${b.inner}</${b.tag}>`));
  out = out.replace(/Tóm tắt nhanh\s*\(AI Overview\)/gi, 'Tóm tắt').replace(/\s*\(AI Overview\)/gi, '');

  // Khối bài liên quan trong thân bài → nhấc link ra cho mẫu dựng ở cuối bài
  const relatedLinks = [];
  const takeLinks = (b) => {
    for (const a of b.inner.matchAll(/<a\b[^>]*href\s*=\s*"([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)) {
      const href = a[1];
      const titleHtml = (/<(?:div|span|strong|p)\b[^>]*class="[^"]*\btitle\b[^"]*"[^>]*>([\s\S]*?)<\/(?:div|span|strong|p)>/i.exec(a[2]) || /<strong\b[^>]*>([\s\S]*?)<\/strong>/i.exec(a[2]) || [null, a[2]])[1];
      const title = stripEmoji(textOf(titleHtml)).trim();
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
