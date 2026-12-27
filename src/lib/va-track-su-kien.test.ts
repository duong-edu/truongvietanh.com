import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Các trang quảng cáo và tải tài liệu báo "lead_submitted". Bộ đếm không nghe tên đó thì lead bị ghi
// cho trang /cam-on, trang thật hiện 0 người điền.
describe('bộ đếm nghe đủ sự kiện gửi form', () => {
  for (const tep of ['public/js/va-track.js', 'public/js/va-track.min.js']) {
    it(tep, () => {
      const ma = readFileSync(tep, 'utf8');
      for (const ten of ['form_submit', 'lead_submitted']) expect(ma).toMatch(new RegExp(`===\\s*['"]${ten}['"]`));
    });
  }
  it('còn trang dùng lead_submitted để báo', () => {
    expect(readdirSync('src/pages').some((f) => f.endsWith('.astro') && readFileSync(`src/pages/${f}`, 'utf8').includes("'lead_submitted'"))).toBe(true);
  });
});
