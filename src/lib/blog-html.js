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
