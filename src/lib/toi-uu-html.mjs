/**
 * Dọn HTML SAU KHI build (chạy ở hook astro:build:done, xem astro.config.mjs).
 *
 * Mục tiêu: điện thoại tải ít hơn, trình duyệt tính kiểu dáng ít hơn, KHÔNG đổi hình thức trang
 * và KHÔNG đổi chữ, title, meta. Mỗi việc là một hàm thuần để viết test riêng:
 *
 * 1. purgeCss         : bỏ luật CSS nhúng mà trang đó không có class/id tương ứng.
 *                       (CSS vẫn nhúng trong HTML như CLAUDE.md yêu cầu, chỉ bớt phần thừa.)
 *                       Riêng site-shared.min.css (BaseLayout tải không chặn): phần dùng cho màn hình
 *                       đầu tiên được nhúng thêm ngay trước thẻ <link>. Thiếu nó, điện thoại vẽ hero
 *                       bằng kiểu máy tính rồi nhảy sang kiểu điện thoại khi tệp về tới.
 * 2. deferRawGtm      : trang tự dán snippet GTM gốc ở đầu <head> → nạp gtm.js ngay sau sự kiện load
 *                       (chậm nhất 3 giây). Trang cảm ơn giữ nguyên snippet gốc để không hụt chuyển đổi.
 * 3. unblockGoogleFonts: <link> Google Fonts chặn hiển thị → nạp không chặn (cùng phông, cùng độ đậm).
 * 4. slashInternalLinks: link nội bộ '/x' → '/x/' khi dist/x/index.html có thật. Thiếu '/' thì
 *                       Cloudflare trả 307 rồi mới 200: mỗi lần khách bấm link mất thêm một vòng mạng.
 * 5. swapHeavyHeroes    : ảnh nền hero .jpg 460–610 KB trên media.truongvietanh.com → bản .webp 40–70 KB
 *                       cùng kích thước trong public/hero/. Ảnh chia sẻ (og:image, JSON-LD) giữ bản .jpg.
 *    preloadHero        : ảnh nền hero khai trong CSS nên trình duyệt thấy muộn → preload trong <head>.
 * 6. dropDuplicateScripts, dropComments: bản va-utm nhúng lặp, thẻ script trùng, chú thích HTML.
 * 7. splitFirstScreen : (trang chủ) đầu trang chỉ mang CSS cho màn hình đầu, bản đầy đủ đặt sau </main>,
 *    điện thoại vẽ ảnh đầu trang sớm hơn chừng 0,15s (đo giả lập 4G, 20/12/2026).
 */
import fs from 'node:fs';
import { chuanHoaMain } from './noi-dung-chinh.mjs';
import { taiTruocAnhDau } from './tai-truoc-anh-dau.mjs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import postcss from 'postcss';
import { transformSync } from 'esbuild';
import { collectRedirectSourcePaths } from './sitemap-prune.mjs';

/** Khối phải giữ nguyên khi sửa phần HTML xung quanh. */
const BLOCK_RE = /<!--[\s\S]*?-->|<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>|<textarea\b[\s\S]*?<\/textarea>|<pre\b[\s\S]*?<\/pre>/gi;
const STYLE_RE = /^(<style\b[^>]*>)([\s\S]*)(<\/style>)$/i;

/** Class do Google Translate hoặc trình duyệt thêm lúc chạy, không có trong HTML lẫn JS của trang. */
const ALWAYS_KEEP = /^(goog|VIpgJd|skiptranslate|notranslate|translated)/;

export function isThankYouPath(pathname) {
  return /cam-on|thank-you/i.test(pathname);
}

/* ───────────── 1. CSS không dùng ───────────── */

/** Mọi "từ" có thể là tên class/id. Rộng tay có chủ ý: thà giữ thừa còn hơn bỏ nhầm. */
export function collectTokens(text, into = new Set()) {
  for (const m of text.matchAll(/[\w\u00a0-\uffff-]+/g)) into.add(m[0]);
  return into;
}

function tokenIndex(...sets) {
  const all = new Set();
  for (const s of sets) for (const t of s) all.add(t);
  // Tên ghép lúc chạy ('bi-' + x, `btn--${x}`): giữ mọi class bắt đầu bằng phần ghép đó.
  const prefixes = [...all].filter((t) => t.length >= 3 && /[-_]$/.test(t) && /^[a-zA-Z]/.test(t));
  const memo = new Map();
  return (name) => {
    if (all.has(name) || ALWAYS_KEEP.test(name)) return true;
    let hit = memo.get(name);
    if (hit === undefined) memo.set(name, (hit = prefixes.some((p) => name.startsWith(p))));
    return hit;
  };
}

/** Class/id BẮT BUỘC phải có thì selector mới khớp. Trả null khi không chắc (giữ luật). */
export function requiredNames(selector) {
  if (selector.includes('\\')) return null;
  let s = selector.replace(/\[[^\]]*\]/g, '');
  // Bỏ phần trong ngoặc của :not() :is() :where() :has()... — không coi là bắt buộc
  for (let prev = ''; prev !== s; ) {
    prev = s;
    s = s.replace(/\([^()]*\)/g, '');
  }
  return [...s.matchAll(/[.#](-?[_a-zA-Z\u00a0-\uffff][\w\u00a0-\uffff-]*)/g)].map((m) => m[1]);
}

export function purgeCss(css, has, extraUsage = '') {
  const root = postcss.parse(css);
  let removed = 0;
  root.walkRules((rule) => {
    if (rule.parent?.type === 'atrule' && /keyframes$/i.test(rule.parent.name)) return;
    const keep = rule.selectors.filter((sel) => {
      const names = requiredNames(sel);
      return names === null || names.every(has);
    });
    if (keep.length === rule.selectors.length) return;
    removed++;
    if (keep.length) rule.selectors = keep;
    else rule.remove();
  });
  // Animation không còn luật nào gọi tới
  let usage = extraUsage;
  root.walkDecls(/animation|^--/i, (d) => { usage += ' ' + d.value; });
  const used = collectTokens(usage);
  root.walkAtRules(/keyframes$/i, (at) => {
    if (!used.has(at.params.trim().replace(/["']/g, '')) && !has(at.params.trim())) at.remove();
  });
  // @media/@supports rỗng sau khi lọc (lặp từ trong ra ngoài)
  for (let again = true; again; ) {
    again = false;
    root.walkAtRules(/^(media|supports|container)$/i, (at) => {
      if (at.nodes && !at.nodes.some((n) => n.type !== 'comment')) { at.remove(); again = true; }
    });
  }
  return { css: root.toString(), removed };
}

const SHARED_LINK_RE = /<link\b[^>]*href="\/styles\/site-shared\.min\.css/i;
const FIRST_SCREEN_RE = /^(gi-(hero|h1$|container|trust-badges|badge|last-updated|form|body|toc|main|section$)|aio-answer|zalo-float|back-to-top|mobile-sticky-cta|skip-to-content)/;

/** Phần của site-shared quyết định hình dạng màn hình đầu tiên. */
export function firstScreenCss(sharedCss) {
  const root = postcss.parse(sharedCss);
  root.walkRules((rule) => {
    const ok = rule.selectors.some((sel) => {
      const names = requiredNames(sel);
      return names?.every((n) => FIRST_SCREEN_RE.test(n));
    });
    if (!ok || /:(hover|focus|active)/.test(rule.selector)) rule.remove();
  });
  root.walkAtRules((at) => { if (at.nodes && !at.nodes.length) at.remove(); });
  return root.toString();
}

/**
 * Nhúng vào NGAY TRƯỚC thẻ <link>: tệp đầy đủ về sau vẫn đứng sau khối này và trước CSS riêng của
 * trang, nên kết quả cuối cùng y hệt như khi chỉ có thẻ <link>.
 */
export function inlineFirstScreen(html, css) {
  return css ? html.replace(SHARED_LINK_RE, (link) => `<style>${css}</style>${link}`) : html;
}

/* ───────────── 2. GTM ───────────── */

const RAW_GTM_RE = /\(function\(w,d,s,l,i\)\{\s*w\[l\]=w\[l\]\|\|\[\];\s*w\[l\]\.push\(\{'gtm\.start':\s*new Date\(\)\.getTime\(\),\s*event:'gtm\.js'\}\);[\s\S]{0,320}?insertBefore\(j,f\);?\s*\}\)\(window,document,'script','dataLayer','(GTM-[A-Z0-9]+)'\);?/g;

export function gtmAfterLoadScript(id) {
  return `(function(w,d,i){w.dataLayer=w.dataLayer||[];w.dataLayer.push({'gtm.start':new Date().getTime(),event:'gtm.js'});var t,x;function n(){if(x)return;x=1;clearTimeout(t);var j=d.createElement('script');j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i;d.head.appendChild(j);}if(d.readyState==='complete')n();else{w.addEventListener('load',function(){setTimeout(n,0);},{once:true});t=setTimeout(n,3000);}})(window,document,'${id}');`;
}

export function deferRawGtm(html) {
  return html.replace(RAW_GTM_RE, (_, id) => gtmAfterLoadScript(id));
}

/* ───────────── 3. Google Fonts ───────────── */

export function unblockGoogleFonts(html) {
  return html.replace(/<noscript>[\s\S]*?<\/noscript>|<link\b[^>]*\bhref="(https:\/\/fonts\.googleapis\.com\/css[^"]*)"[^>]*>/gi, (tag, href) => {
    if (!href || !/\brel="stylesheet"/i.test(tag) || /\b(media|onload)=/i.test(tag)) return tag;
    return `<link rel="preload" as="style" href="${href}" onload="this.onload=null;this.rel='stylesheet'"><noscript><link rel="stylesheet" href="${href}"></noscript>`;
  });
}

/* ───────────── 4. Link nội bộ thiếu dấu / ───────────── */

export function slashInternalLinks(html, isPage) {
  return html.replace(
    /(<a\b[^>]*?\shref=")((?:https:\/\/truongvietanh\.com)?)(\/[^"#?\s]*[^"#?\s/])((?:[?#][^"]*)?")/gi,
    (all, head, origin, pathname, tail) => (isPage(pathname) ? `${head}${origin}${pathname}/${tail}` : all),
  );
}

/* ───────────── 5. Ảnh nền hero ───────────── */

const MEDIA = 'https://media.truongvietanh.com/images/';
const HEAVY_HEROES = new Map([
  ...['banner-chinh', 'mam-non-banner-chinh-1', 'tieu-hoc-banner-chinh-1', 'thcs-banner-chinh-1', 'thpt-banner-chinh-1'].map(
    (n) => [`${MEDIA}Block%20Hero%20_%20BG%20-%20website/${n}.jpg`, `/hero/${n}.webp`],
  ),
  [`${MEDIA}extra-big-img3-scaled.webp`, '/hero/extra-big-img3-scaled.webp'],
]);

/** Chỉ thay ở url(...) và <img src>; không đụng thẻ meta, JSON-LD, link. */
export function swapHeavyHeroes(html) {
  return html.replace(/(url\(\s*["']?|<img\b[^>]*?\ssrc=")(https:\/\/media\.truongvietanh\.com\/[^"')]+)/g, (all, head, url) => {
    const local = HEAVY_HEROES.get(url);
    return local ? head + local : all;
  });
}

const preloadTag = (href, media = '') => `<link rel="preload" as="image" href="${href}"${media && ` media="${media}"`} fetchpriority="high">`;
const addToHead = (html, tags) => html.replace(/<meta\s+name="viewport"[^>]*>/i, (m) => m + tags);

/** Trang có hero dùng một ảnh trong public/hero/ làm nền (style="..." hoặc CSS của trang). */
export function preloadSwappedHero(html, css) {
  if (/<link\b[^>]*rel="preload"[^>]*as="image"/i.test(html)) return html;
  let href = /<[a-z]+\b[^>]*\sclass="[^"]*hero[^"]*"[^>]*\sstyle="[^"]*url\(["']?(\/hero\/[\w-]+\.webp)/i.exec(html)?.[1];
  if (!href) {
    postcss.parse(css).walkDecls(/^background(-image)?$/i, (d) => {
      if (href || !/hero/i.test(d.parent?.selector ?? '') || d.parent.parent?.type === 'atrule') return;
      href = /url\(["']?(\/hero\/[\w-]+\.webp)/.exec(d.value)?.[1];
    });
  }
  return href ? addToHead(html, preloadTag(href)) : html;
}

const GI_HERO = ['/hero-banner-chinh.webp', '/hero-banner-chinh-mobile.webp'];

export function preloadGiHero(html, css) {
  if (!/\sclass="(?:[^"]*\s)?gi-hero[\s"]/.test(html)) return html;
  if (/<link\b[^>]*rel="preload"[^>]*hero-banner-chinh/i.test(html)) return html;
  // Chỉ preload khi nền .gi-hero đúng là ảnh chung; trang nào tự đặt nền khác thì thôi.
  const urls = [];
  postcss.parse(css).walkRules((rule) => {
    if (!rule.selectors.some((s) => /\.gi-hero(?![\w-])(?![^,]*[\s>+~:])/.test(s) || /\.gi-hero--/.test(s))) return;
    rule.walkDecls(/^background(-image)?$/i, (d) => { urls.push(d.value.match(/url\(["']?([^"')]+)/)?.[1] ?? 'khong-anh'); });
  });
  if (urls.length !== 2 || !GI_HERO.every((u) => urls.includes(u))) return html;
  return addToHead(html, preloadTag(GI_HERO[1], '(max-width: 768px)') + preloadTag(GI_HERO[0], '(min-width: 769px)'));
}

/* ───────────── 6. Mã lặp, chú thích ───────────── */

export function dropDuplicateScripts(html) {
  const inlineUtm = '<script>/* va-utm.js */';
  const first = html.indexOf(inlineUtm);
  const seen = new Set();
  return html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (tag, attrs, body, at) => {
    if (first >= 0 && at > first) {
      // Bản va-utm đầu trang đã chạy thì bản dự phòng và bản tải rời phía sau không còn việc gì làm
      if (!attrs.trim() && body.startsWith('if(!window.__vaUTM){/* va-utm.js */') && body.endsWith('}')) return '';
      if (!body.trim() && /^\s*src="\/js\/va-utm\.js"\s*$/.test(attrs)) return '';
    }
    const src = /\bsrc="(\/js\/lead-form-2step\.min\.js[^"]*)"/.exec(attrs)?.[1];
    if (src) {
      if (seen.has(src)) return '';
      seen.add(src);
    }
    return tag;
  });
}

export function dropComments(html) {
  return html.replace(BLOCK_RE, (m) => (m.startsWith('<!--') && !/^<!--(\[if|<!|__)/i.test(m) ? '' : m));
}

/* ───────────── 7. Tách CSS màn hình đầu (trang chủ) ───────────── */

/**
 * Khối <style> lớn nhất trong <head> được thay bằng phần chỉ áp cho nội dung trước .page-flow;
 * bản ĐẦY ĐỦ đặt ngay sau </main> (vẫn nhúng trong HTML). Bản đầy đủ đứng sau nên kết quả cuối
 * cùng y hệt. Thiếu mốc nào thì để nguyên.
 */
export function splitFirstScreen(html, minSize = 40000) {
  const headEnd = html.indexOf('</head>');
  const cut = html.indexOf('class="page-flow"');
  // </main> đầu tiên sau .page-flow: trang chủ có hai lớp <main>, lớp ngoài bọc cả chân trang và thanh nút đáy
  const mainEnd = html.indexOf('</main>', cut);
  if (headEnd < 0 || cut < 0 || mainEnd < 0) return html;
  const styles = [...html.slice(0, headEnd).matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)];
  const big = styles.sort((a, b) => b[1].length - a[1].length)[0];
  if (!big || big[1].length < minSize) return html;
  const first = html.slice(headEnd, cut).replace(/<style\b[\s\S]*?<\/style>/gi, ' ');
  const has = tokenIndex(collectTokens(first));
  const critical = minify(purgeCss(big[1], has, big[1].match(/animation[^;}"]*/g)?.join(' ') ?? '').css);
  const end = mainEnd + '</main>'.length;
  return (
    html.slice(0, big.index) + '<style>' + critical + '</style>' +
    html.slice(big.index + big[0].length, end) + big[0] + html.slice(end)
  );
}

/* ───────────── Ghép lại ───────────── */

const minCache = new Map();
function minify(css) {
  const key = createHash('sha1').update(css).digest('hex');
  let out = minCache.get(key);
  if (out === undefined) {
    out = transformSync(css, { loader: 'css', minifyWhitespace: true, charset: 'utf8', logLevel: 'silent' }).code.trim();
    minCache.set(key, out);
  }
  return out;
}

export function optimizeHtml(html, { pathname, isPage, jsTokens = new Set(), firstScreen = '' }) {
  let out = inlineFirstScreen(chuanHoaMain(html), firstScreen);
  if (!isThankYouPath(pathname)) out = deferRawGtm(out);
  out = unblockGoogleFonts(out);
  out = swapHeavyHeroes(out);
  out = slashInternalLinks(out, isPage);
  out = dropDuplicateScripts(out);
  out = dropComments(out);

  const withoutCss = out.replace(/<style\b[\s\S]*?<\/style>/gi, ' ');
  const has = tokenIndex(collectTokens(withoutCss), jsTokens);
  // Keyframes có thể khai ở khối <style> này mà dùng ở khối khác hoặc trong style="..."
  const animationUse = (out.match(/animation[^;}"]*/g) ?? []).join(' ');
  let allCss = '';
  // CSS nằm trong thân bài blog để nguyên: script "phút đọc" đếm chữ bằng textContent, tính cả chữ trong
  // <style>, nên bỏ bớt CSS ở đó sẽ làm số phút đang hiện trên trang đổi theo.
  const blogBody = pathname.startsWith('/blog/') ? out.indexOf('id="blogArticleBody"') : -1;
  out = out.replace(BLOCK_RE, (block, at) => {
    const m = STYLE_RE.exec(block);
    if (!m || (blogBody >= 0 && at > blogBody)) return block;
    try {
      const css = minify(purgeCss(m[2], has, animationUse).css);
      allCss += css;
      return m[1] + css + m[3];
    } catch {
      allCss += ' ';
      return block; // CSS lạ (cú pháp hỏng từ CMS...) thì để nguyên
    }
  });
  try { out = preloadSwappedHero(preloadGiHero(out, allCss), allCss); } catch { /* để nguyên */ }
  if (pathname === '/') {
    try { out = splitFirstScreen(out); } catch { /* để nguyên */ }
  }
  return taiTruocAnhDau(out);
}

function walk(dir, test, acc = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, test, acc);
    else if (test(e.name)) acc.push(p);
  }
  return acc;
}

/** Chạy trên cả thư mục dist/. Trả về số liệu để in ra log build. */
export function optimizeDist(distDir, rootDir) {
  const redirects = collectRedirectSourcePaths(rootDir);
  const pageMemo = new Map();
  const isPage = (p) => {
    let ok = pageMemo.get(p);
    if (ok === undefined) {
      ok = !/\.[a-z0-9]{2,5}$/i.test(p) && !redirects.has(p.toLowerCase()) && !redirects.has(p) && fs.existsSync(path.join(distDir, p, 'index.html'));
      pageMemo.set(p, ok);
    }
    return ok;
  };
  const jsTokens = new Set();
  for (const d of ['js', '_astro', 'scripts']) {
    const full = path.join(distDir, d);
    if (fs.existsSync(full)) for (const f of walk(full, (n) => n.endsWith('.js'))) collectTokens(fs.readFileSync(f, 'utf8'), jsTokens);
  }
  const sharedFile = path.join(distDir, 'styles', 'site-shared.min.css');
  const firstScreen = fs.existsSync(sharedFile) ? firstScreenCss(fs.readFileSync(sharedFile, 'utf8')) : '';

  const stats = { pages: 0, before: 0, after: 0 };
  for (const file of walk(distDir, (n) => n.endsWith('.html'))) {
    const pathname = '/' + path.relative(distDir, file).replace(/\\/g, '/').replace(/index\.html$/, '');
    // Khuôn bài AEO: worker chèn nội dung và dấu mốc lúc chạy, lúc build chưa biết có class nào
    if (pathname === '/aeo-blog-shell/' || pathname === '/aeo-the-shell/') {
      // Riêng <main> thì vẫn đặt lại: bài AEO đăng cũng không được bọc menu và chân trang
      fs.writeFileSync(file, chuanHoaMain(fs.readFileSync(file, 'utf8')));
      continue;
    }
    const html = fs.readFileSync(file, 'utf8');
    if (!/<\/head>/i.test(html)) continue;
    const out = optimizeHtml(html, { pathname, isPage, jsTokens, firstScreen });
    stats.pages++;
    stats.before += Buffer.byteLength(html);
    stats.after += Buffer.byteLength(out);
    if (out !== html) fs.writeFileSync(file, out);
  }
  return stats;
}
