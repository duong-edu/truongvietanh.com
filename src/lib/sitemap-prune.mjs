import fs from 'node:fs';
import path from 'node:path';

/**
 * Kiểm tra xem HTML đã build có chứa thẻ <meta name="robots|googlebot" content="...noindex...">
 * (bất kể thứ tự thuộc tính hay xuống dòng) hay không.
 */
export function hasNoindexMeta(html) {
  if (!html || typeof html !== 'string') return false;
  const headEnd = html.indexOf('</head>');
  const head = headEnd !== -1 ? html.slice(0, headEnd) : html.slice(0, 16384);
  const metaTags = head.match(/<meta\b[^>]*>/gi) || [];
  for (const tag of metaTags) {
    if (/name\s*=\s*["']?(?:robots|googlebot)["']?/i.test(tag) && /content\s*=\s*["'][^"']*\bnoindex\b/i.test(tag)) {
      return true;
    }
  }
  return false;
}

/**
 * Quy đổi URL <loc> trong sitemap (vd https://truongvietanh.com/checklist-cap3/)
 * thành đường dẫn tệp HTML tương ứng trong dist/.
 */
export function resolveBuiltHtmlPath(distDir, locUrl) {
  let pathname = '/';
  try {
    pathname = new URL(locUrl).pathname;
  } catch {
    pathname = String(locUrl || '/');
  }
  const clean = decodeURIComponent(pathname).replace(/^\/+|\/+$/g, '');
  const candidates = clean
    ? [path.join(distDir, clean, 'index.html'), path.join(distDir, `${clean}.html`)]
    : [path.join(distDir, 'index.html')];

  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return null;
}

/**
 * Trả về danh sách các URL trong nội dung XML sitemap mà HTML build ra có noindex.
 */
export function findNoindexSitemapUrls(distDir, xml) {
  const leaked = [];
  const locMatches = xml.matchAll(/<loc>([^<]+)<\/loc>/gi);
  for (const m of locMatches) {
    const loc = m[1].trim();
    const htmlFile = resolveBuiltHtmlPath(distDir, loc);
    if (!htmlFile) continue;
    const html = fs.readFileSync(htmlFile, 'utf8');
    if (hasNoindexMeta(html)) {
      leaked.push(loc);
    }
  }
  return leaked;
}

/**
 * Lọc bỏ mọi <url> có HTML chứa noindex khỏi tất cả tệp sitemap-*.xml (trừ sitemap-index.xml) trong distDir.
 */
export function pruneNoindexFromSitemapDir(distDir) {
  if (!fs.existsSync(distDir)) return { filesChecked: 0, removedUrls: [] };
  const xmlFiles = fs
    .readdirSync(distDir)
    .filter((f) => /^sitemap-\d+\.xml$/i.test(f));

  const removedUrls = [];
  for (const file of xmlFiles) {
    const fullPath = path.join(distDir, file);
    const original = fs.readFileSync(fullPath, 'utf8');
    const updated = original.replace(/<url>[\s\S]*?<\/url>/gi, (block) => {
      const m = block.match(/<loc>([^<]+)<\/loc>/i);
      if (!m) return block;
      const loc = m[1].trim();
      const htmlFile = resolveBuiltHtmlPath(distDir, loc);
      if (!htmlFile) return block;
      const html = fs.readFileSync(htmlFile, 'utf8');
      if (hasNoindexMeta(html)) {
        removedUrls.push(loc);
        return '';
      }
      return block;
    });
    if (updated !== original) {
      fs.writeFileSync(fullPath, updated, 'utf8');
    }
  }
  return { filesChecked: xmlFiles.length, removedUrls };
}
