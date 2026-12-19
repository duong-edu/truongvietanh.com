import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

function getHeadHtml(html) {
  if (!html || typeof html !== 'string') return '';
  const headEnd = html.indexOf('</head>');
  return headEnd !== -1 ? html.slice(0, headEnd) : html.slice(0, 16384);
}

export function normalizePathname(raw) {
  let p = String(raw || '/').split('?')[0].split('#')[0].trim().toLowerCase();
  if (!p.startsWith('/')) p = '/' + p;
  if (p.length > 1) p = p.replace(/\/+$/, '');
  return p || '/';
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
 * Thu thập tất cả đường dẫn nguồn đang bị redirect 3xx từ public/_redirects và src/staging-worker.js.
 */
export function collectRedirectSourcePaths(rootDir) {
  const sources = new Set();
  if (!rootDir) return sources;

  const redirectsFile = path.join(rootDir, 'public', '_redirects');
  if (fs.existsSync(redirectsFile)) {
    const lines = fs.readFileSync(redirectsFile, 'utf8').split(/\r?\n/);
    for (const raw of lines) {
      const line = raw.trim();
      if (!line || line.startsWith('#')) continue;
      const parts = line.split(/\s+/);
      if (parts.length < 2) continue;
      const [src, dest, code] = parts;
      if (!src.startsWith('/') || src.includes('*') || src.includes(':')) continue;
      if (code && !/^30[12378]$/.test(code)) continue;
      const normSrc = normalizePathname(src);
      const normDest = dest.startsWith('/') ? normalizePathname(dest) : dest;
      if (normSrc !== normDest) sources.add(normSrc);
    }
  }

  const workerFile = path.join(rootDir, 'src', 'staging-worker.js');
  if (fs.existsSync(workerFile)) {
    // Bảng trang đã gộp nằm ở tệp riêng, worker import vào.
    const mergedFile = path.join(rootDir, 'src', 'lib', 'broken-blog-redirects.js');
    const src = fs.readFileSync(workerFile, 'utf8') + (fs.existsSync(mergedFile) ? '\n' + fs.readFileSync(mergedFile, 'utf8') : '');
    // 1. Các bảng object REDIRECTS_* / LEGACY_404_REDIRECTS_* với cặp '/nguon': '/dich'
    const mapBlocks = src.matchAll(/(?:LEGACY_404_REDIRECTS|REDIRECTS)_\w+\s*=\s*\{([\s\S]*?)\};/g);
    for (const block of mapBlocks) {
      const entries = block[1].matchAll(/['"](\/[^'"]+)['"]\s*:\s*['"]([^'"]+)['"]/g);
      for (const e of entries) {
        const s = normalizePathname(e[1]);
        const d = e[2].startsWith('/') ? normalizePathname(e[2]) : e[2];
        if (s !== d) sources.add(s);
      }
    }
    // 2. Các nhánh if (url.pathname === '/x' ...) return Response.redirect(..., 301|302)
    const ifBlocks = src.matchAll(/if\s*\(([^)]*url\.pathname\s*===\s*['"]\/[^'"]+['"][^)]*)\)\s*\{([^}]{0,400})\}/g);
    for (const m of ifBlocks) {
      if (!/Response\.redirect\s*\(/.test(m[2])) continue;
      const paths = m[1].matchAll(/url\.pathname\s*===\s*['"](\/[^'"]+)['"]/g);
      for (const p of paths) sources.add(normalizePathname(p[1]));
    }
  }

  return sources;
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

function getLocPathname(locUrl) {
  try {
    return normalizePathname(decodeURIComponent(new URL(locUrl).pathname));
  } catch {
    return normalizePathname(locUrl);
  }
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
 * Trả về danh sách các URL trong XML sitemap đang trùng với luật redirect 3xx trong _redirects hoặc staging-worker.js.
 */
export function findRedirectedSitemapUrls(rootDir, xml) {
  const redirects = collectRedirectSourcePaths(rootDir);
  if (redirects.size === 0) return [];
  const leaked = [];
  const locMatches = xml.matchAll(/<loc>([^<]+)<\/loc>/gi);
  for (const m of locMatches) {
    const loc = m[1].trim();
    if (redirects.has(getLocPathname(loc))) {
      leaked.push(loc);
    }
  }
  return leaked;
}

/**
 * Trích ngày sửa đổi thật (YYYY-MM-DD) từ JSON-LD dateModified/datePublished
 * hoặc meta article:modified_time trong HTML đã build (phủ toàn bộ bài blog Directus).
 */
export function extractHtmlContentDate(html) {
  if (!html || typeof html !== 'string') return null;
  const patterns = [
    /"dateModified"\s*:\s*"(\d{4}-\d{2}-\d{2})/i,
    /<meta\b[^>]*property=["']article:modified_time["'][^>]*content=["'](\d{4}-\d{2}-\d{2})/i,
    /"datePublished"\s*:\s*"(\d{4}-\d{2}-\d{2})/i,
    /<meta\b[^>]*property=["']article:published_time["'][^>]*content=["'](\d{4}-\d{2}-\d{2})/i,
  ];
  for (const re of patterns) {
    const m = html.match(re);
    if (m) return m[1];
  }
  return null;
}

/**
 * Xây bản đồ ngày commit git gần nhất (YYYY-MM-DD) cho mọi tệp trong src/pages/ chỉ bằng 1 lệnh git log.
 */
export function buildGitPageDateMap(rootDir) {
  const map = new Map();
  if (!rootDir) return map;
  try {
    const out = execFileSync(
      'git',
      ['log', '--format=DATE:%cs', '--name-only', '--', 'src/pages'],
      { cwd: rootDir, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }
    );
    let currentDate = '';
    for (const raw of out.split(/\r?\n/)) {
      const line = raw.trim();
      if (!line) continue;
      if (line.startsWith('DATE:')) {
        currentDate = line.slice(5).trim();
        continue;
      }
      const norm = line.replace(/\\/g, '/');
      if (currentDate && !map.has(norm)) {
        map.set(norm, currentDate);
      }
    }
  } catch {
    // Môi trường không có git: trả map rỗng, chỉ dùng ngày trong HTML nếu có
  }
  return map;
}

/**
 * Tìm ngày lastmod thật cho một URL từ HTML đã build hoặc lịch sử git của tệp nguồn src/pages/.
 */
export function resolveRealLastmod(locUrl, html, gitDateMap) {
  const fromHtml = extractHtmlContentDate(html);
  if (fromHtml) return fromHtml;
  if (!gitDateMap || gitDateMap.size === 0) return null;

  const p = getLocPathname(locUrl);
  const rel = p === '/' ? '' : p.replace(/^\/+/, '');
  const candidates = rel
    ? [
        `src/pages/${rel}.astro`,
        `src/pages/${rel}/index.astro`,
        `src/pages/${rel}.md`,
        `src/pages/${rel}.mdx`,
        `src/pages/${rel}.html`,
      ]
    : ['src/pages/index.astro', 'src/pages/index.html'];

  for (const c of candidates) {
    if (gitDateMap.has(c)) return gitDateMap.get(c);
  }
  if (rel.startsWith('blog/') && gitDateMap.has('src/pages/blog/[slug].astro')) {
    return gitDateMap.get('src/pages/blog/[slug].astro');
  }
  if (gitDateMap.has('src/pages/[...slug].astro')) {
    return gitDateMap.get('src/pages/[...slug].astro');
  }
  return null;
}

/**
 * Lọc bỏ mọi <url> bị noindex, canonical khác trang, hoặc có luật redirect 3xx
 * và bổ sung thẻ <lastmod> thật (YYYY-MM-DD) cho các URL còn lại trong sitemap-*.xml.
 */
export function pruneNoindexFromSitemapDir(distDir, rootDir = process.cwd()) {
  if (!fs.existsSync(distDir)) {
    return {
      filesChecked: 0,
      removedUrls: [],
      removedNoindex: [],
      removedNonCanonical: [],
      removedRedirected: [],
      lastmodAdded: 0,
    };
  }
  const xmlFiles = fs
    .readdirSync(distDir)
    .filter((f) => /^sitemap-\d+\.xml$/i.test(f));

  const redirectSources = collectRedirectSourcePaths(rootDir);
  const gitDateMap = buildGitPageDateMap(rootDir);
  const removedNoindex = [];
  const removedNonCanonical = [];
  const removedRedirected = [];
  let lastmodAdded = 0;

  for (const file of xmlFiles) {
    const fullPath = path.join(distDir, file);
    const original = fs.readFileSync(fullPath, 'utf8');
    const updated = original.replace(/<url>[\s\S]*?<\/url>/gi, (block) => {
      const m = block.match(/<loc>([^<]+)<\/loc>/i);
      if (!m) return block;
      const loc = m[1].trim();
      if (redirectSources.has(getLocPathname(loc))) {
        removedRedirected.push(loc);
        return '';
      }
      const htmlFile = resolveBuiltHtmlPath(distDir, loc);
      const html = htmlFile ? fs.readFileSync(htmlFile, 'utf8') : '';
      if (html && hasNoindexMeta(html)) {
        removedNoindex.push(loc);
        return '';
      }
      if (html && hasNonSelfCanonical(html, loc)) {
        removedNonCanonical.push(loc);
        return '';
      }
      if (!/<lastmod>/i.test(block)) {
        const lastmod = resolveRealLastmod(loc, html, gitDateMap);
        if (lastmod) {
          lastmodAdded++;
          return block.replace(/<\/url>/i, `<lastmod>${lastmod}</lastmod></url>`);
        }
      }
      return block;
    });
    if (updated !== original) {
      fs.writeFileSync(fullPath, updated, 'utf8');
    }
  }
  return {
    filesChecked: xmlFiles.length,
    removedUrls: [...removedNoindex, ...removedNonCanonical, ...removedRedirected],
    removedNoindex,
    removedNonCanonical,
    removedRedirected,
    lastmodAdded,
  };
}

const NAMED_HTML_ENTITIES = {
  quot: '"',
  amp: '&',
  apos: "'",
  lt: '<',
  gt: '>',
  nbsp: ' ',
  ndash: '–',
  mdash: '—',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
};

/**
 * Giải mã thực thể HTML đặt trong tiêu đề (vd &quot;, &amp;, &#39;, &#34;, &#x27;).
 */
export function decodeHtmlEntities(str) {
  if (!str || typeof str !== 'string') return '';
  return str
    .replace(/&([a-z]+);/gi, (m, name) => NAMED_HTML_ENTITIES[name.toLowerCase()] ?? m)
    .replace(/&#(\d+);/g, (m, dec) => {
      const code = Number(dec);
      return Number.isInteger(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : m;
    })
    .replace(/&#x([0-9a-f]+);/gi, (m, hex) => {
      const code = parseInt(hex, 16);
      return Number.isInteger(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : m;
    });
}

/**
 * Chuẩn hoá tiêu đề bài viết blog (giải mã thực thể HTML + vá thiếu dấu ngoặc mở đã biết).
 */
export function normalizeBlogTitle(title, slug = '') {
  let clean = decodeHtmlEntities(String(title || ''))
    .replace(/\s+/g, ' ')
    .trim();
  if (slug === 'cua-so-vang-hoc-ngon-ngu-la-khi-nao' && /^Cửa sổ vàng"\s*/i.test(clean)) {
    clean = clean.replace(/^Cửa sổ vàng"\s*/i, '"Cửa sổ vàng" ');
  }
  return clean;
}

/**
 * Xuất danh sách bài blog tĩnh đã build (`dist/blog/<slug>/index.html`, trừ `danh-muc`)
 * ra `dist/aeo-static-posts.json` để Worker cổng AEO kiểm tra trùng slug (409) và
 * trả đầy đủ bài cũ (id: null) cho sự kiện `article.list`.
 */
export function writeStaticBlogManifest(distDir) {
  const blogDir = path.join(distDir, 'blog');
  const items = [];
  if (fs.existsSync(blogDir)) {
    for (const entry of fs.readdirSync(blogDir, { withFileTypes: true })) {
      if (!entry.isDirectory() || entry.name === 'danh-muc') continue;
      const htmlPath = path.join(blogDir, entry.name, 'index.html');
      if (!fs.existsSync(htmlPath)) continue;
      const html = fs.readFileSync(htmlPath, 'utf8');
      const h1 = (html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] || '')
        .replace(/<[^>]+>/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      const rawTitle =
        h1 ||
        (html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || '')
          .replace(/\s+/g, ' ')
          .trim();
      const title = normalizeBlogTitle(rawTitle, entry.name);
      const publishedAt = extractHtmlContentDate(html) || null;
      // Thêm cho bài AEO chọn "Xem thêm"/"Bài viết liên quan" (khuôn bài chung, 18/12/2026):
      // chuyên mục (data-bv-cat do khuôn ghi), ảnh đại diện (bỏ ảnh mặc định), cờ noindex.
      const category = html.match(/\bdata-bv-cat="([a-z0-9-]+)"/i)?.[1] || null;
      const og = html.match(/<meta\s+property="og:image"\s+content="([^"]+)"/i)?.[1] || '';
      const image = og && !/extra-giao-vien-va-hoc-sinh-2\.webp/i.test(og) ? og.replace(/&amp;/g, '&') : null;
      const noindex = /<meta[^>]+name=["']robots["'][^>]+noindex/i.test(html);
      // Thẻ bài (khuôn ghi <a class="bv-tags__the" rel="tag">) → trang thẻ /blog/the/<mã>/ của worker gom cả bài tĩnh.
      const tags = [...html.matchAll(/<a class="bv-tags__the"[^>]*>([^<]*)<\/a>/g)]
        .map((m) => m[1].replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim())
        .filter(Boolean);
      items.push({
        slug: entry.name,
        title,
        published_at: publishedAt,
        ...(category ? { category } : {}),
        ...(image ? { image } : {}),
        ...(noindex ? { noindex: true } : {}),
        ...(tags.length ? { tags } : {}),
      });
    }
  }
  items.sort((a, b) => String(b.published_at || '').localeCompare(String(a.published_at || '')));
  fs.writeFileSync(path.join(distDir, 'aeo-static-posts.json'), JSON.stringify(items), 'utf8');
  return items.length;
}
