import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  hasNoindexMeta,
  extractCanonicalHref,
  hasNonSelfCanonical,
  extractHtmlContentDate,
  resolveRealLastmod,
  findNoindexSitemapUrls,
  findNonSelfCanonicalSitemapUrls,
  pruneNoindexFromSitemapDir,
  decodeHtmlEntities,
  normalizeBlogTitle,
  writeStaticBlogManifest,
} from './sitemap-prune.mjs';

describe('sitemap-prune', () => {
  it('extracts real content lastmod dates from HTML JSON-LD or git date map', () => {
    const blogHtml = '<script type="application/ld+json">{"datePublished":"2026-06-01","dateModified":"2026-11-18T09:00:00Z"}</script>';
    expect(extractHtmlContentDate(blogHtml)).toBe('2026-11-18');

    const gitMap = new Map([
      ['src/pages/index.astro', '2026-12-07'],
      ['src/pages/hoc-phi.astro', '2026-11-22'],
    ]);
    expect(resolveRealLastmod('https://truongvietanh.com/', '<html></html>', gitMap)).toBe('2026-12-07');
    expect(resolveRealLastmod('https://truongvietanh.com/hoc-phi/', '<html></html>', gitMap)).toBe('2026-11-22');
    expect(resolveRealLastmod('https://truongvietanh.com/blog/test/', blogHtml, gitMap)).toBe('2026-11-18');
  });
  it('detects robots/googlebot noindex in either attribute order and ignores indexable pages', () => {
    expect(hasNoindexMeta('<html><head><meta name="robots" content="noindex, nofollow"></head></html>')).toBe(true);
    expect(hasNoindexMeta('<html><head><meta content="noindex" name="robots" /></head></html>')).toBe(true);
    expect(hasNoindexMeta('<html><head><meta name="googlebot" content="noindex"></head></html>')).toBe(true);
    expect(hasNoindexMeta('<html><head><meta name="robots" content="index, follow"></head></html>')).toBe(false);
    expect(hasNoindexMeta('<html><head><title>Normal Page</title></head><body>noindex text in body</body></html>')).toBe(false);
  });

  it('detects non-self and cross-domain canonicals while accepting self-canonicals regardless of trailing slash', () => {
    const selfHtml = '<head><link rel="canonical" href="https://truongvietanh.com/hoc-phi"></head>';
    expect(extractCanonicalHref(selfHtml)).toBe('https://truongvietanh.com/hoc-phi');
    expect(hasNonSelfCanonical(selfHtml, 'https://truongvietanh.com/hoc-phi/')).toBe(false);

    const otherPathHtml = '<head><link href="https://truongvietanh.com/mam-non" rel="canonical"></head>';
    expect(hasNonSelfCanonical(otherPathHtml, 'https://truongvietanh.com/mam-non-can-giuoc/')).toBe(true);

    const otherDomainHtml = '<head><link rel="canonical" href="https://truongthaison.com/"></head>';
    expect(hasNonSelfCanonical(otherDomainHtml, 'https://truongvietanh.com/truong-thai-son/')).toBe(true);
  });

  it('prunes noindex, redirect stubs, non-self canonical, and _redirects/worker 301 URLs from dist/sitemap-0.xml', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'va-sm-'));
    try {
      const dist = path.join(tmp, 'dist');
      fs.mkdirSync(path.join(tmp, 'public'), { recursive: true });
      fs.mkdirSync(path.join(tmp, 'src'), { recursive: true });
      for (const d of ['hoc-phi', 'checklist-cap3', 'cap-hoc', 'mam-non-can-giuoc', 'truong-thai-son', 'tuyen-sinh-thcs', 'tin-tuc']) {
        fs.mkdirSync(path.join(dist, d), { recursive: true });
      }

      fs.writeFileSync(path.join(tmp, 'public/_redirects'), '/tuyen-sinh-thcs/ /tuyen-sinh/thcs 301\n/tin-cu/* /blog/ 301\n');
      fs.writeFileSync(
        path.join(tmp, 'src/staging-worker.js'),
        `if (url.pathname === '/tin-tuc' || url.pathname === '/tin-tuc/') { return Response.redirect('https://truongvietanh.com/blog/', 301); }\nconst REDIRECTS_2026_09_09 = { '/ban-lanh-dao': '/doi-ngu/' };`
      );

      fs.writeFileSync(path.join(dist, 'index.html'), '<html><head><link rel="canonical" href="https://truongvietanh.com/"></head></html>');
      fs.writeFileSync(path.join(dist, 'hoc-phi/index.html'), '<html><head><link rel="canonical" href="https://truongvietanh.com/hoc-phi"></head></html>');
      fs.writeFileSync(path.join(dist, 'checklist-cap3/index.html'), '<html><head><meta name="robots" content="noindex, nofollow"></head></html>');
      fs.writeFileSync(path.join(dist, 'cap-hoc/index.html'), '<!doctype html><head><meta http-equiv="refresh" content="0;url=/chuong-trinh"><meta name="robots" content="noindex"></head>');
      fs.writeFileSync(path.join(dist, 'mam-non-can-giuoc/index.html'), '<html><head><link rel="canonical" href="https://truongvietanh.com/mam-non"></head></html>');
      fs.writeFileSync(path.join(dist, 'truong-thai-son/index.html'), '<html><head><link rel="canonical" href="https://truongthaison.com/"></head></html>');
      fs.writeFileSync(path.join(dist, 'tuyen-sinh-thcs/index.html'), '<html><head><link rel="canonical" href="https://truongvietanh.com/tuyen-sinh-thcs"></head></html>');
      fs.writeFileSync(path.join(dist, 'tin-tuc/index.html'), '<html><head><link rel="canonical" href="https://truongvietanh.com/tin-tuc"></head></html>');

      const xml =
        '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
        '<url><loc>https://truongvietanh.com/</loc></url>' +
        '<url><loc>https://truongvietanh.com/hoc-phi/</loc></url>' +
        '<url><loc>https://truongvietanh.com/checklist-cap3/</loc></url>' +
        '<url><loc>https://truongvietanh.com/cap-hoc/</loc></url>' +
        '<url><loc>https://truongvietanh.com/mam-non-can-giuoc/</loc></url>' +
        '<url><loc>https://truongvietanh.com/truong-thai-son/</loc></url>' +
        '<url><loc>https://truongvietanh.com/tuyen-sinh-thcs/</loc></url>' +
        '<url><loc>https://truongvietanh.com/tin-tuc/</loc></url>' +
        '</urlset>';
      fs.writeFileSync(path.join(dist, 'sitemap-0.xml'), xml);

      expect(findNoindexSitemapUrls(dist, xml)).toHaveLength(2);
      expect(findNonSelfCanonicalSitemapUrls(dist, xml)).toHaveLength(2);

      const { filesChecked, removedNoindex, removedNonCanonical, removedRedirected } = pruneNoindexFromSitemapDir(dist, tmp);
      expect(filesChecked).toBe(1);
      expect(removedNoindex).toHaveLength(2);
      expect(removedNonCanonical).toHaveLength(2);
      expect(removedRedirected).toEqual([
        'https://truongvietanh.com/tuyen-sinh-thcs/',
        'https://truongvietanh.com/tin-tuc/',
      ]);

      const afterXml = fs.readFileSync(path.join(dist, 'sitemap-0.xml'), 'utf8');
      expect(afterXml).toContain('https://truongvietanh.com/');
      expect(afterXml).toContain('https://truongvietanh.com/hoc-phi/');
      expect(afterXml).not.toContain('tuyen-sinh-thcs');
      expect(afterXml).not.toContain('tin-tuc');
      expect(findNoindexSitemapUrls(dist, afterXml)).toEqual([]);
      expect(findNonSelfCanonicalSitemapUrls(dist, afterXml)).toEqual([]);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }, 30_000); // đọc _redirects và worker thật: máy chậm khi chạy song song có thể quá 5 giây

  it('decodes HTML entities and fixes unbalanced opening quote in blog titles & static manifest (#29)', () => {
    expect(decodeHtmlEntities('Cửa sổ vàng&quot; &amp; trẻ &#39;A&#39; &#34;B&#34; &#x27;C&#x27;')).toBe(
      `Cửa sổ vàng" & trẻ 'A' "B" 'C'`,
    );
    expect(
      normalizeBlogTitle('Cửa sổ vàng&quot; học ngôn ngữ đóng lúc nào? Hai mốc tuổi', 'cua-so-vang-hoc-ngon-ngu-la-khi-nao'),
    ).toBe('"Cửa sổ vàng" học ngôn ngữ đóng lúc nào? Hai mốc tuổi');

    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'va-manifest-'));
    try {
      const slugDir = path.join(tmp, 'blog', 'cua-so-vang-hoc-ngon-ngu-la-khi-nao');
      fs.mkdirSync(slugDir, { recursive: true });
      fs.writeFileSync(
        path.join(slugDir, 'index.html'),
        '<html><body><h1>Cửa sổ vàng&quot; học ngôn ngữ đóng lúc nào? Hai mốc tuổi</h1><script type="application/ld+json">{"datePublished":"2026-12-01"}</script></body></html>',
      );
      const count = writeStaticBlogManifest(tmp);
      expect(count).toBe(1);
      const manifest = JSON.parse(fs.readFileSync(path.join(tmp, 'aeo-static-posts.json'), 'utf8'));
      expect(manifest[0].title).toBe('"Cửa sổ vàng" học ngôn ngữ đóng lúc nào? Hai mốc tuổi');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
