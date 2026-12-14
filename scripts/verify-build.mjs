#!/usr/bin/env node
/**
 * Kiểm chứng đầu ra `dist/` SAU KHI `npm run build` hoàn tất.
 * Dùng chung ở:
 *   - `.github/workflows/ci.yml` (thay cho bước cũ kiểm `/v2/demo` đã xoá)
 *   - `.github/workflows/deploy.yml` (chặn deploy nếu trang trụ bị rỗng/lỗi build)
 *   - Trên máy dev qua `npm run verify`
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  findNoindexSitemapUrls,
  findNonSelfCanonicalSitemapUrls,
  findRedirectedSitemapUrls,
} from '../src/lib/sitemap-prune.mjs';

const DIST = path.resolve(process.cwd(), 'dist');
const errors = [];

function mustExist(relPath, mustContain = []) {
  const full = path.join(DIST, relPath);
  if (!fs.existsSync(full)) {
    errors.push(`Thiếu file đầu ra bắt buộc: dist/${relPath}`);
    return '';
  }
  const content = fs.readFileSync(full, 'utf8');
  for (const needle of mustContain) {
    if (!content.includes(needle)) {
      errors.push(`dist/${relPath} thiếu nội dung bắt buộc: "${needle}"`);
    }
  }
  return content;
}

// 1. Các trang trụ & tài nguyên sống còn của phễu tuyển sinh
mustExist('index.html', ['Trường Việt Anh', 'lead-form']);
const hocPhiHtml = mustExist('hoc-phi/index.html', ['Học phí', 'gi-faq-item', 'FAQPage', 'lead-form']);
mustExist('tuyen-sinh/index.html', ['Tuyển']);
mustExist('noi-tru/index.html', ['lead-form']);
mustExist('cam-on/index.html', ['__vaQS']);
mustExist('checklist-cap3/index.html', ['va-utm']);
mustExist('sitemap-index.xml', ['sitemap']);
mustExist('js/va-utm.js', ['__vaUTM']);
mustExist('js/va-lang.min.js', ['__vaLang']);
mustExist('js/va-track.min.js', ['__vaTrack']);
mustExist('js/phone-vn.js');
mustExist('js/lead-form-2step.js', ['vaFormBound']);
mustExist('js/lead-form-2step.min.js', ['vaFormBound']);
mustExist('fonts/inter-vietnamese.woff2');
mustExist('fonts/montserrat-vietnamese.woff2');

// 2. Ràng buộc FAQ trên /hoc-phi (CLAUDE.md: số thẻ <details class="gi-faq-item"> phải khớp schema FAQPage)
if (hocPhiHtml) {
  const detailsCount = (hocPhiHtml.match(/<details[^>]*class="[^"]*gi-faq-item[^"]*"/g) || []).length;
  if (detailsCount < 5) {
    errors.push(`dist/hoc-phi/index.html chỉ có ${detailsCount} câu FAQ (< 5) — kiểm tra FaqAccordion.`);
  }
}

// 3. Ràng buộc /hinh-anh/ phải có >= 50 album (chặn lỗi trắng trang FotoOwl ngày 30/11/2026 ngay lúc build)
const hinhAnhHtml = mustExist('hinh-anh/index.html');
if (hinhAnhHtml) {
  const albumCount = (hinhAnhHtml.match(/album-card/g) || []).length;
  if (albumCount < 50) {
    errors.push(`dist/hinh-anh/index.html chỉ có ${albumCount} album-card (chờ >= 50) — xem src/lib/fotoowl.ts.`);
  }
}

// 4. Ràng buộc sitemap không được chứa URL noindex hoặc canonical không trỏ chính nó (AEO #1, #2)
for (const f of fs.readdirSync(DIST).filter((x) => /^sitemap-\d+\.xml$/i.test(x))) {
  const xml = fs.readFileSync(path.join(DIST, f), 'utf8');
  const leaked = findNoindexSitemapUrls(DIST, xml);
  if (leaked.length > 0) {
    errors.push(
      `dist/${f} chứa ${leaked.length} URL có meta noindex (vd: ${leaked.slice(0, 5).join(', ')}) — xem pruneNoindexFromSitemapDir trong astro.config.mjs.`
    );
  }
  const nonCan = findNonSelfCanonicalSitemapUrls(DIST, xml);
  if (nonCan.length > 0) {
    errors.push(
      `dist/${f} chứa ${nonCan.length} URL có canonical khác trang (vd: ${nonCan.slice(0, 5).map((x) => x.loc).join(', ')}) — xem pruneNoindexFromSitemapDir trong astro.config.mjs.`
    );
  }
  const redirected = findRedirectedSitemapUrls(process.cwd(), xml);
  if (redirected.length > 0) {
    errors.push(
      `dist/${f} chứa ${redirected.length} URL đang redirect 3xx (vd: ${redirected.slice(0, 5).join(', ')}) — xem pruneNoindexFromSitemapDir trong astro.config.mjs.`
    );
  }
}

if (errors.length > 0) {
  console.error('\n❌ Kiểm tra đầu ra dist/ THẤT BẠI:');
  for (const e of errors) console.error(`  • ${e}`);
  process.exit(1);
}

console.log('✓ dist/ build verification passed (trang chủ, /hoc-phi, /tuyen-sinh, /noi-tru, /cam-on, /hinh-anh, va-utm.js, sitemap)');
