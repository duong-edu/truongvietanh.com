import { describe, expect, it } from 'vitest';
import { applyBlogIntent, BLOG_INTENT } from './blog-intent';

describe('BLOG_INTENT (#8)', () => {
  it('title, mô tả đúng độ dài và không trùng nhau', () => {
    const titles = Object.values(BLOG_INTENT).flatMap((i) => (i.title ? [i.title] : []));
    expect(new Set(titles).size).toBe(titles.length);
    for (const t of titles) expect(t.length).toBeLessThanOrEqual(65);
    for (const i of Object.values(BLOG_INTENT)) if (i.description) expect(i.description.length).toBeLessThanOrEqual(165);
  });

  it('link trong cặp trỏ qua lại, không trỏ về chính mình', () => {
    for (const [slug, i] of Object.entries(BLOG_INTENT)) {
      const other = i.pair!.href.match(/^\/blog\/([^/]+)\/$/)![1];
      expect(other).not.toBe(slug);
      expect(BLOG_INTENT[other].pair!.href).toBe(`/blog/${slug}/`);
    }
  });

  it('bài không nằm trong danh sách giữ nguyên', () => {
    const p = { slug: 'bai-khac', title: 'A', excerpt: 'B' };
    expect(applyBlogIntent(p)).toBe(p);
  });
});
