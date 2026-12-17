import { describe, expect, it } from 'vitest';
import { BROKEN_LINKS_2026_12_15, REDIRECTS_MERGED_2026_12_16, renderStrayMarkdown, rewriteBrokenBlogLinks } from './broken-blog-redirects.js';

describe('BROKEN_LINKS_2026_12_15 (#25)', () => {
  it('chứa đủ 26 URL, đích kết thúc bằng / và không tự chuyển hướng', () => {
    const entries = Object.entries(BROKEN_LINKS_2026_12_15);
    expect(entries).toHaveLength(26);
    for (const [src, dest] of entries) {
      expect(src.startsWith('/')).toBe(true);
      expect(src.endsWith('/')).toBe(false);
      expect(dest.startsWith('/')).toBe(true);
      expect(dest.endsWith('/')).toBe(true);
      expect(dest.replace(/\/$/, '')).not.toBe(src);
    }
  });

  it('rewriteBrokenBlogLinks viết lại link tương đối, tuyệt đối, có/không dấu / cuối', () => {
    const input = [
      '<p>Xem <a href="/blog/hoc-phi-tieu-hoc-tu-thuc-gom-nhung-gi">học phí</a></p>',
      '<p>Xem <a class="x" href="https://truongvietanh.com/blog/chuan-bi-cho-be-vao-lop-1/">lớp 1</a></p>',
      '<p>Xem <a href="/chi-phi-that-12-nam?utm_source=blog#bang">12 năm</a></p>',
      '<p>Giữ nguyên <a href="/blog/lo-trinh-ielts-6-0-o-thpt/">link sống</a></p>',
    ].join('\n');

    const out = rewriteBrokenBlogLinks(input);
    expect(out).toContain('href="/blog/hoc-phi-truong-tieu-hoc-tu-thuc-tphcm/"');
    expect(out).toContain('href="https://truongvietanh.com/blog/chuan-bi-gi-truoc-khi-vao-lop-1/"');
    expect(out).toContain('href="/blog/dau-tu-12-nam-truong-tu-het-bao-nhieu-roi/?utm_source=blog#bang"');
    expect(out).toContain('href="/blog/lo-trinh-ielts-6-0-o-thpt/"');
  });
});

describe('REDIRECTS_MERGED_2026_12_16 (#8)', () => {
  it('đích có dấu / cuối và không trỏ sang trang cũng bị gộp', () => {
    for (const dest of Object.values(REDIRECTS_MERGED_2026_12_16)) {
      expect(dest.endsWith('/')).toBe(true);
      expect(dest.replace(/\/$/, '') in REDIRECTS_MERGED_2026_12_16).toBe(false);
    }
  });
  it('viết lại link trong bài tới trang giữ', () => {
    expect(rewriteBrokenBlogLinks('<a href="/blog/hoc-phi-truong-tu-thuc-tphcm/">x</a>')).toContain(
      'href="/blog/blog-hoc-phi-truong-tu-thuc-tphcm-2026/"',
    );
  });
  it('bài giữ bỏ dòng dẫn tới trang đã gộp vào chính nó, không tự dẫn về mình', () => {
    const self = '/blog/top-truong-song-ngu-tphcm-2026-2027/';
    const html =
      '<ul><li><a href="https://truongvietanh.com/blog/chuong-trinh-tieu-hoc-song-ngu-la-gi">x</a>: ghi chú.</li><li><a href="/blog/khac/">y</a></li></ul>';
    expect(rewriteBrokenBlogLinks(html, self)).toBe('<ul><li><a href="/blog/khac/">y</a></li></ul>');
    expect(rewriteBrokenBlogLinks(html, '/blog/khac/')).toContain(`href="https://truongvietanh.com${self}"`);
  });
});

describe('renderStrayMarkdown', () => {
  it('đổi link nội bộ kiểu Markdown, bỏ dấu > đầu bài, không đụng ngoặc thường', () => {
    expect(renderStrayMarkdown('<p>&gt; Mở bài [bài riêng](/blog/abc-1/).</p>')).toBe(
      '<p>Mở bài <a href="/blog/abc-1/">bài riêng</a>.</p>',
    );
    const giu = '<p>Nguồn [1] (xem mục 2), [ngoài](https://example.com/a)</p>';
    expect(renderStrayMarkdown(giu)).toBe(giu);
  });
});
