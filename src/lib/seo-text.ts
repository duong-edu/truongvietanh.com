/**
 * Helpers chuẩn hoá độ dài thẻ <title> (≤ 65 ký tự) và <meta name="description"> (≤ 160 ký tự)
 * ở mức layout/build để không trang nào (kể cả bài viết CMS dài) bị Google cắt cụt hoặc dính
 * cảnh báo AEO #9 (`title_long` / `meta_long`).
 */

const BRAND_SUFFIX_RE = /\s*(?:\||—|–|-|·)\s*(?:Trường\s+Việt\s+Anh|Hệ\s+thống\s+Việt\s+Anh(?:\s+từ\s+2011)?|Việt\s+Anh)\s*$/i;
const TRAILING_PUNCT_RE = /[\s,.;:!?|·—–\-&/(\[]+$/;

function normalizeWhitespace(raw: string): string {
  return String(raw || '').replace(/\s+/g, ' ').trim();
}

export function clampTitle(raw: string, maxLen = 65): string {
  let text = normalizeWhitespace(raw);
  if (text.length <= maxLen) return text;

  // 1. Ưu tiên bỏ hậu tố tên trường ở cuối nếu phần lõi vẫn đủ dài & rõ nghĩa (≥ 25 ký tự)
  const stripped = text.replace(BRAND_SUFFIX_RE, '').trim();
  if (stripped.length >= 25 && stripped.length <= maxLen) {
    return stripped;
  }
  if (stripped.length >= 25 && stripped.length < text.length) {
    text = stripped;
  }

  // 2. Cắt theo ranh giới từ ≤ maxLen, dọn dấu câu treo ở cuối
  const slice = text.slice(0, maxLen + 1);
  const lastSpace = slice.lastIndexOf(' ');
  const cut = lastSpace >= 25 ? slice.slice(0, lastSpace) : text.slice(0, maxLen);
  return cut.replace(TRAILING_PUNCT_RE, '').trim();
}

export function clampMetaDescription(raw: string, maxLen = 160): string {
  const text = normalizeWhitespace(raw);
  if (text.length <= maxLen) return text;

  // 1. Ưu tiên dừng đúng cuối câu hoàn chỉnh (., !, ?) trong khoảng 100..maxLen
  const head = text.slice(0, maxLen);
  const sentenceEnd = Math.max(head.lastIndexOf('. '), head.lastIndexOf('! '), head.lastIndexOf('? '));
  if (sentenceEnd >= 100) {
    return head.slice(0, sentenceEnd + 1).trim();
  }
  if (/[.!?]$/.test(head) && head.length >= 100) {
    return head.trim();
  }

  // 2. Fallback: cắt theo ranh giới từ ≤ maxLen - 1 rồi gắn dấu ba chấm "…"
  const budget = maxLen - 1;
  const slice = text.slice(0, budget + 1);
  const lastSpace = slice.lastIndexOf(' ');
  const cut = lastSpace >= 80 ? slice.slice(0, lastSpace) : text.slice(0, budget);
  return `${cut.replace(TRAILING_PUNCT_RE, '').trim()}…`;
}
