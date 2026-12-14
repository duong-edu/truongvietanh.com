import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  hasNoindexMeta,
  extractCanonicalHref,
  hasNonSelfCanonical,
  findNoindexSitemapUrls,
  findNonSelfCanonicalSitemapUrls,
  pruneNoindexFromSitemapDir,
} from './sitemap-prune.mjs';

describe('sitemap-prune', () => {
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

  it('prunes noindex, redirect stubs, and non-self canonical URLs from dist/sitemap-0.xml', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'va-sm-'));
    try {
      for (const d of ['hoc-phi', 'checklist-cap3', 'cap-hoc', 'mam-non-can-giuoc', 'truong-thai-son']) {
        fs.mkdirSync(path.join(tmp, d), { recursive: true });
      }

      fs.writeFileSync(path.join(tmp, 'index.html'), '<html><head><link rel="canonical" href="https://truongvietanh.com/"></head></html>');
      fs.writeFileSync(path.join(tmp, 'hoc-phi/index.html'), '<html><head><link rel="canonical" href="https://truongvietanh.com/hoc-phi"></head></html>');
      fs.writeFileSync(path.join(tmp, 'checklist-cap3/index.html'), '<html><head><meta name="robots" content="noindex, nofollow"></head></html>');
      fs.writeFileSync(path.join(tmp, 'cap-hoc/index.html'), '<!doctype html><head><meta http-equiv="refresh" content="0;url=/chuong-trinh"><meta name="robots" content="noindex"></head>');
      fs.writeFileSync(path.join(tmp, 'mam-non-can-giuoc/index.html'), '<html><head><link rel="canonical" href="https://truongvietanh.com/mam-non"></head></html>');
      fs.writeFileSync(path.join(tmp, 'truong-thai-son/index.html'), '<html><head><link rel="canonical" href="https://truongthaison.com/"></head></html>');

      const xml =
        '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
        '<url><loc>https://truongvietanh.com/</loc></url>' +
        '<url><loc>https://truongvietanh.com/hoc-phi/</loc></url>' +
        '<url><loc>https://truongvietanh.com/checklist-cap3/</loc></url>' +
        '<url><loc>https://truongvietanh.com/cap-hoc/</loc></url>' +
        '<url><loc>https://truongvietanh.com/mam-non-can-giuoc/</loc></url>' +
        '<url><loc>https://truongvietanh.com/truong-thai-son/</loc></url>' +
        '</urlset>';
      fs.writeFileSync(path.join(tmp, 'sitemap-0.xml'), xml);

      expect(findNoindexSitemapUrls(tmp, xml)).toHaveLength(2);
      expect(findNonSelfCanonicalSitemapUrls(tmp, xml)).toHaveLength(2);

      const { filesChecked, removedNoindex, removedNonCanonical } = pruneNoindexFromSitemapDir(tmp);
      expect(filesChecked).toBe(1);
      expect(removedNoindex).toHaveLength(2);
      expect(removedNonCanonical).toHaveLength(2);

      const afterXml = fs.readFileSync(path.join(tmp, 'sitemap-0.xml'), 'utf8');
      expect(afterXml).toContain('https://truongvietanh.com/');
      expect(afterXml).toContain('https://truongvietanh.com/hoc-phi/');
      expect(afterXml).not.toContain('checklist-cap3');
      expect(afterXml).not.toContain('cap-hoc');
      expect(afterXml).not.toContain('mam-non-can-giuoc');
      expect(afterXml).not.toContain('truong-thai-son');
      expect(findNoindexSitemapUrls(tmp, afterXml)).toEqual([]);
      expect(findNonSelfCanonicalSitemapUrls(tmp, afterXml)).toEqual([]);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
