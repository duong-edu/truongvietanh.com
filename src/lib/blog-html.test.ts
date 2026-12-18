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

import { findBlockByClass, polishBlogBody, stripEmoji } from './blog-html.js';

describe('polishBlogBody — làm sạch thân bài CMS', () => {
  it('bỏ <style>, mục lục riêng, nhãn nội bộ và giữ nội dung', () => {
    const input = '<style>.x{color:red}</style><div class="tldr"><div class="tldr-title">💡 Tóm tắt nhanh (AI Overview)</div><p>Ý chính</p><span class="read-time">⏱ 10 phút</span></div>'
      + '<nav class="toc-box"><ol><li><a href="#a">A</a></li></ol></nav>'
      + '<div class="quick-answer"><div class="label">⚡ Câu trả lời nhanh</div><p>Trả lời.</p></div>';
    const { html } = polishBlogBody(input);
    expect(html).not.toContain('<style');
    expect(html).not.toContain('toc-box');
    expect(html).not.toContain('AI Overview');
    expect(html).not.toContain('Câu trả lời nhanh');
    expect(html).not.toContain('read-time');
    expect(html).toContain('<div class="tldr-title">Tóm tắt</div>');
    expect(html).toContain('<p>Trả lời.</p>');
    expect(html).toContain('<p>Ý chính</p>');
  });

  it('nhấc khối bài liên quan ra thành danh sách link, bỏ nhãn "Bài 5 · L1"', () => {
    const input = '<p>Thân</p><div class="related"><h3>📚 Các bài khác trong cluster Nội trú</h3><div class="related-grid">'
      + '<a href="/blog/a/" class="related-card"><div class="level">Bài 5 · L1 Tổng quan</div><div class="title">Bài A</div></a>'
      + '<a href="/blog/b/" class="related-card"><div class="level">Bài 6</div><div class="title">Bài B</div></a></div></div><p>Hết</p>';
    const { html, relatedLinks } = polishBlogBody(input);
    expect(html).toBe('<p>Thân</p><p>Hết</p>');
    expect(relatedLinks).toEqual([{ href: '/blog/a/', title: 'Bài A' }, { href: '/blog/b/', title: 'Bài B' }]);
  });

  it('bỏ emoji làm biểu tượng nhưng giữ ©®™ và thuộc tính', () => {
    expect(stripEmoji('💡 Một sự thật')).toBe('Một sự thật');
    expect(stripEmoji('Trường Việt Anh® ©2026')).toBe('Trường Việt Anh® ©2026');
    const { html } = polishBlogBody('<p class="highlight-title">✅ 5 năng lực</p><img alt="😀 ảnh"><span class="feature-icon">🔥</span><strong>A</strong>');
    expect(html).toBe('<p class="highlight-title">5 năng lực</p><img alt="😀 ảnh"><strong>A</strong>');
  });

  it('đổi chữ nội bộ "cluster" trong câu, không đụng link', () => {
    const { html } = polishBlogBody('<p>đọc các bài trong cùng cluster. <a href="/blog/cluster-x/">x</a></p>');
    expect(html).toBe('<p>đọc các bài cùng chủ đề. <a href="/blog/cluster-x/">x</a></p>');
  });

  it('không nhầm class "toc" với "toc-title" hay "label" thường', () => {
    const input = '<p class="toc-title">Giữ</p><div class="label">Nhãn thật</div>';
    expect(polishBlogBody(input).html).toBe(input);
    expect(findBlockByClass('<div class="a"><div class="a b">x</div></div>', 'b')?.inner).toBe('x');
  });
});
