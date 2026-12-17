import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { applyBlogIntent, BLOG_INTENT, isMergedPost } from './blog-intent';
import { clampMetaDescription, clampTitle } from './seo-text';

const entries = Object.entries(BLOG_INTENT);

describe('BLOG_INTENT (#8)', () => {
  it('title, mô tả đúng độ dài, không bị cắt và không trùng nhau', () => {
    const titles = entries.flatMap(([, i]) => (i.title ? [i.title] : []));
    const descriptions = entries.flatMap(([, i]) => (i.description ? [i.description] : []));
    expect(new Set(titles).size).toBe(titles.length);
    expect(new Set(descriptions).size).toBe(descriptions.length);
    for (const t of titles) {
      expect(t.length).toBeGreaterThanOrEqual(25);
      expect(clampTitle(t)).toBe(t);
    }
    for (const d of descriptions) {
      expect(d.length).toBeGreaterThanOrEqual(70);
      expect(clampMetaDescription(d), d).toBe(d);
    }
  });

  it('link blog trỏ qua lại, link khác trỏ tới trang có thật', () => {
    for (const [slug, i] of entries) {
      for (const { href } of i.links ?? []) {
        const other = href.match(/^\/blog\/([^/]+)\/$/)?.[1];
        if (!other) {
          expect(existsSync(`src/pages${href.replace(/\/$/, '')}.astro`), href).toBe(true);
          continue;
        }
        expect(other).not.toBe(slug);
        expect(isMergedPost({ slug: other })).toBe(false);
        expect(BLOG_INTENT[other]?.links?.map((l) => l.href), `${other} → ${slug}`).toContain(`/blog/${slug}/`);
      }
    }
  });

  it('bài đã gộp không còn lớp phủ', () => {
    for (const [slug] of entries) expect(isMergedPost({ slug })).toBe(false);
  });

  it('title 5 bài tiểu học theo khu vực không cùng một khuôn', () => {
    const sets = ['go-vap', 'binh-thanh', 'tan-binh', 'binh-tan', 'tan-phu'].map(
      (k) => new Set(BLOG_INTENT[`tieu-hoc-${k}`].title!.toLowerCase().match(/[\p{L}\p{N}]+/gu)),
    );
    for (const [n, a] of sets.entries()) {
      for (const b of sets.slice(n + 1)) {
        const chung = [...a].filter((w) => b.has(w)).length;
        expect(chung / (a.size + b.size - chung)).toBeLessThan(0.7);
      }
    }
  });

  it('bài không nằm trong danh sách giữ nguyên', () => {
    const p = { slug: 'bai-khac', title: 'A', excerpt: 'B' };
    expect(applyBlogIntent(p)).toBe(p);
  });
});
