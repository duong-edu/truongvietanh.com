import fs from 'node:fs';
import path from 'node:path';

function getHeadHtml(html) {
  if (!html || typeof html !== 'string') return '';
  const headEnd = html.indexOf('</head>');
  return headEnd !== -1 ? html.slice(0, headEnd) : html.slice(0, 16384);
}

/**
 * Kiểm tra xem HTML đã build có chứa thẻ <meta name="robots|googlebot" content="...noindex...">
 * (bất kể thứ tự thuộc tính hay xuống dòng) hay không.
 */
export function hasNoindexMeta(html) {
  const head = getHeadHtml(html);
  if (!head) return false;
  const metaTags = head.match(/<meta\b[^>]*>/gi) || [];
  for (const tag of metaTags) {
    if (/name\s*=\s*["']?(?:robots|googlebot)["']?/i.test(tag) && /content\s*=\s*["'][^"']*\bnoindex\b/i.test(tag)) {
      return true;
    }
  }
  return false;
}

/**
 * Trích href của <link rel="canonical" ...> trong <head> (hỗ trợ mọi thứ tự thuộc tính).
 */
export function extractCanonicalHref(html) {
  const head = getHeadHtml(html);
  if (!head) return null;
  const linkTags = head.match(/<link\b[^>]*>/gi) || [];
  for (const tag of linkTags) {
    if (/\brel\s*=\s*["']?canonical["']?/i.test(tag)) {
      const hm = tag.match(/\bhref\s*=\s*["']([^"']+)["']/i);
      if (hm) return hm[1].trim();
    }
  }
  return null;
}

function normalizeUrlForCompare(rawUrl) {
  try {
    const u = new URL(rawUrl);
    const host = u.hostname.toLowerCase();
    const pathname = decodeURIComponent(u.pathname).replace(/\/+$/, '') || '/';
    return `${u.protocol.toLowerCase()}//${host}${pathname}${u.search}`;
  } catch {
    return String(rawUrl || '').trim().replace(/\/+$/, '');
  }
}

/**
 * Trả về true nếu trang có thẻ canonical trỏ sang URL khác hoặc tên miền khác (không tự trỏ chính nó).
 */
export function hasNonSelfCanonical(html, locUrl) {
  const can = extractCanonicalHref(html);
  if (!can) return false;
  return normalizeUrlForCompare(can) !== normalizeUrlForCompare(locUrl);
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
 * Trả về danh sách các URL trong XML sitemap mà HTML có canonical trỏ đi nơi khác / domain khác.
 */
export function findNonSelfCanonicalSitemapUrls(distDir, xml) {
  const leaked = [];
  const locMatches = xml.matchAll(/<loc>([^<]+)<\/loc>/gi);
  for (const m of locMatches) {
    const loc = m[1].trim();
    const htmlFile = resolveBuiltHtmlPath(distDir, loc);
    if (!htmlFile) continue;
    const html = fs.readFileSync(htmlFile, 'utf8');
    if (hasNonSelfCanonical(html, loc)) {
      leaked.push({ loc, canonical: extractCanonicalHref(html) });
    }
  }
  return leaked;
}

/**
 * Lọc bỏ mọi <url> có HTML chứa noindex HOẶC canonical không trỏ chính nó khỏi tất cả tệp sitemap-*.xml trong distDir.
 */
export function pruneNoindexFromSitemapDir(distDir) {
  if (!fs.existsSync(distDir)) return { filesChecked: 0, removedUrls: [], removedNoindex: [], removedNonCanonical: [] };
  const xmlFiles = fs
    .readdirSync(distDir)
    .filter((f) => /^sitemap-\d+\.xml$/i.test(f));

  const removedNoindex = [];
  const removedNonCanonical = [];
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
        removedNoindex.push(loc);
        return '';
      }
      if (hasNonSelfCanonical(html, loc)) {
        removedNonCanonical.push(loc);
        return '';
      }
      return block;
    });
    if (updated !== original) {
      fs.writeFileSync(fullPath, updated, 'utf8');
    }
  }
  return {
    filesChecked: xmlFiles.length,
    removedUrls: [...removedNoindex, ...removedNonCanonical],
    removedNoindex,
    removedNonCanonical,
  };
}
