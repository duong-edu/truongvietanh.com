import { describe, expect, it } from 'vitest';
import { normalizeHeadingHierarchy } from './blog-html.js';

describe('normalizeHeadingHierarchy (#10)', () => {
  it('hạ bậc các heading nhảy cấp như h2->h4 hoặc h1->h3 về đúng thứ bậc', () => {
    const input = '<h2>Mục lớn</h2><h4>Bảng chi phí</h4><h4>Ghi chú</h4><h5>Chi tiết</h5>';
    const out = normalizeHeadingHierarchy(input);
    expect(out).toBe('<h2>Mục lớn</h2><h3>Bảng chi phí</h3><h3>Ghi chú</h3><h4>Chi tiết</h4>');
  });

  it('giữ nguyên thuộc tính thẻ và cấu trúc hợp lệ', () => {
    const input = '<h2 class="x" id="a">A</h2><h3>B</h3><h2>C</h2><h3>D</h3>';
    expect(normalizeHeadingHierarchy(input)).toBe(input);
  });
});
