import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  hasNoindexMeta,
  findNoindexSitemapUrls,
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

  it('prunes noindex and static redirect stub URLs from dist/sitemap-0.xml', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'va-sm-'));
    try {
      fs.mkdirSync(path.join(tmp, 'hoc-phi'), { recursive: true });
      fs.mkdirSync(path.join(tmp, 'checklist-cap3'), { recursive: true });
      fs.mkdirSync(path.join(tmp, 'cap-hoc'), { recursive: true });

      fs.writeFileSync(path.join(tmp, 'index.html'), '<html><head><title>Home</title></head></html>');
      fs.writeFileSync(path.join(tmp, 'hoc-phi/index.html'), '<html><head><meta name="robots" content="index, follow"></head></html>');
      fs.writeFileSync(path.join(tmp, 'checklist-cap3/index.html'), '<html><head><meta name="robots" content="noindex, nofollow"></head></html>');
      fs.writeFileSync(path.join(tmp, 'cap-hoc/index.html'), '<!doctype html><head><meta http-equiv="refresh" content="0;url=/chuong-trinh"><meta name="robots" content="noindex"></head>');

      const xml =
        '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
        '<url><loc>https://truongvietanh.com/</loc></url>' +
        '<url><loc>https://truongvietanh.com/hoc-phi/</loc></url>' +
        '<url><loc>https://truongvietanh.com/checklist-cap3/</loc></url>' +
        '<url><loc>https://truongvietanh.com/cap-hoc/</loc></url>' +
        '</urlset>';
      fs.writeFileSync(path.join(tmp, 'sitemap-0.xml'), xml);

      const before = findNoindexSitemapUrls(tmp, xml);
      expect(before).toEqual([
        'https://truongvietanh.com/checklist-cap3/',
        'https://truongvietanh.com/cap-hoc/',
      ]);

      const { filesChecked, removedUrls } = pruneNoindexFromSitemapDir(tmp);
      expect(filesChecked).toBe(1);
      expect(removedUrls).toHaveLength(2);

      const afterXml = fs.readFileSync(path.join(tmp, 'sitemap-0.xml'), 'utf8');
      expect(afterXml).toContain('https://truongvietanh.com/');
      expect(afterXml).toContain('https://truongvietanh.com/hoc-phi/');
      expect(afterXml).not.toContain('checklist-cap3');
      expect(afterXml).not.toContain('cap-hoc');
      expect(findNoindexSitemapUrls(tmp, afterXml)).toEqual([]);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
