import { describe, expect, it } from 'vitest';
import {
  deferRawGtm,
  dropComments,
  dropDuplicateScripts,
  firstScreenCss,
  optimizeHtml,
  preloadGiHero,
  preloadSwappedHero,
  purgeCss,
  requiredNames,
  slashInternalLinks,
  splitFirstScreen,
  swapHeavyHeroes,
  unblockGoogleFonts,
} from './toi-uu-html.mjs';

const RAW_GTM = `<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','GTM-TMPPWX29');</script>`;
const page = (body: string, head = '') => `<!doctype html><html><head><meta name="viewport" content="x">${head}</head><body>${body}</body></html>`;
const opt = (html: string, pathname = '/x/', jsTokens = new Set<string>()) => optimizeHtml(html, { pathname, isPage: () => false, jsTokens });

describe('purgeCss', () => {
  const has = (n: string) => ['co', 'a'].includes(n);
  it('bỏ luật không khớp, giữ luật khớp và luật theo thẻ', () => {
    expect(purgeCss('h1{color:red}.co{x:1}.khong{x:1}.a .khong,.a .co{x:2}', has).css).toBe('h1{color:red}.co{x:1}.a .co{x:2}');
  });
  it(':not(), :is() và selector thuộc tính không bị coi là class bắt buộc', () => {
    expect(requiredNames('.a:not(.b):is(.c,.d)[class*="x.y"] .e')).toEqual(['a', 'e']);
    expect(requiredNames('.md\\:flex')).toBeNull();
  });
  it('bỏ @media rỗng và keyframes không ai gọi', () => {
    const css = '@keyframes k1{to{x:1}}@keyframes k2{to{x:1}}.co{animation:k1 1s}@media print{.khong{x:1}}';
    expect(purgeCss(css, has).css).toBe('@keyframes k1{to{x:1}}.co{animation:k1 1s}');
  });
});

describe('optimizeHtml', () => {
  it('giữ class chỉ xuất hiện trong JS, kể cả tên ghép lúc chạy', () => {
    const html = page(`<div class="co"></div><script>el.classList.add('is-open');x.className='the-'+n</script>`, '<style>.co.is-open{x:1}.the-do{x:1}.bo-di{x:1}</style>');
    const out = opt(html);
    expect(out).toContain('.co.is-open{x:1}.the-do{x:1}');
    expect(out).not.toContain('.bo-di');
    expect(opt(html, '/x/', new Set(['bo-di']))).toContain('.bo-di');
  });
  it('nhúng phần màn hình đầu của site-shared ngay trước thẻ link, giữ nguyên thẻ link', () => {
    const shared = '.gi-hero{x:1}.gi-hero:hover{x:2}.gi-related-grid{x:1}@media (max-width:768px){.gi-h1{x:1}.gi-related-grid{x:2}body{x:3}}@media print{.gi-related-grid{x:1}}';
    const first = firstScreenCss(shared);
    expect(first).toBe('.gi-hero{x:1}@media (max-width:768px){.gi-h1{x:1}body{x:3}}');
    const link = '<link rel="preload" as="style" href="/styles/site-shared.min.css?v=2" onload="x">';
    const out = optimizeHtml(page('<p class="gi-hero">', `${link}<style>.gi-hero{x:9}</style>`), { pathname: '/x/', isPage: () => false, firstScreen: first });
    expect(out).toContain(`<style>.gi-hero{x:1}@media(max-width:768px){body{x:3}}</style>${link}<style>.gi-hero{x:9}</style>`);
  });
  it('để nguyên CSS trong thân bài blog (script đếm phút đọc tính cả chữ này)', () => {
    const html = page('<div id="blogArticleBody"><style>.khong { x: 1 }</style></div>', '<style>.khong{x:1}</style>');
    expect(opt(html, '/blog/a/')).toBe(page('<div id="blogArticleBody"><style>.khong { x: 1 }</style></div>', '<style></style>'));
  });
  it('không đụng CSS hỏng', () => {
    const html = page('', '<style>.x{a:b</style>');
    expect(opt(html)).toContain('<style>');
  });
  it('trang cảm ơn giữ nguyên snippet GTM', () => {
    expect(opt(page('', RAW_GTM), '/a/cam-on/')).toContain(RAW_GTM);
    expect(opt(page('', RAW_GTM), '/a/')).not.toContain('insertBefore(j,f)');
  });
});

describe('các bước sửa HTML', () => {
  it('GTM gốc chuyển sang nạp sau load, vẫn khởi tạo dataLayer ngay', () => {
    const out = deferRawGtm(RAW_GTM);
    expect(out).toContain("'gtm.start'");
    expect(out).toContain("'GTM-TMPPWX29')");
    expect(out).toContain("addEventListener('load'");
    expect(() => new Function(out.replace(/<\/?script>/g, ''))).not.toThrow();
  });
  it('Google Fonts thành không chặn, bản trong noscript và bản đã hoãn giữ nguyên', () => {
    const l = '<link href="https://fonts.googleapis.com/css2?family=Inter&display=swap" rel="stylesheet" />';
    const out = unblockGoogleFonts(l);
    expect(out).toContain('rel="preload" as="style"');
    expect(out).toContain('<noscript><link rel="stylesheet"');
    expect(unblockGoogleFonts(out)).toBe(out);
  });
  it("thêm '/' cho link tới trang có thật, chừa tệp, neo, trang lạ", () => {
    const is = (p: string) => p === '/hoc-phi';
    expect(slashInternalLinks('<a class="x" href="/hoc-phi#faq">', is)).toBe('<a class="x" href="/hoc-phi/#faq">');
    expect(slashInternalLinks('<a href="https://truongvietanh.com/hoc-phi?a=1">', is)).toBe('<a href="https://truongvietanh.com/hoc-phi/?a=1">');
    for (const s of ['<a href="/la">', '<a href="/hoc-phi/">', '<a href="#x">', '<link href="/hoc-phi">', '<a data-href="/hoc-phi">']) expect(slashInternalLinks(s, is)).toBe(s);
  });
  it('bỏ bản va-utm lặp và thẻ script trùng khi đầu trang đã có', () => {
    const utm = '(function () {})();';
    const form = `<script>if(!window.__vaUTM){/* va-utm.js */${utm}}</script><script src="/js/lead-form-2step.min.js?v=3" defer></script>`;
    const out = dropDuplicateScripts(`<script>/* va-utm.js */${utm}</script>${form}${form}<script src="/js/va-utm.js"></script>`);
    expect(out).toBe(`<script>/* va-utm.js */${utm}</script><script src="/js/lead-form-2step.min.js?v=3" defer></script>`);
    expect(dropDuplicateScripts(form)).toBe(form);
  });
  it('bỏ chú thích HTML nhưng không đụng script, style, dấu mốc', () => {
    expect(dropComments('a<!-- x -->b<script>"<!-- y -->"</script><!--[if IE]>z<![endif]--><!--__MOC__-->')).toBe('ab<script>"<!-- y -->"</script><!--[if IE]>z<![endif]--><!--__MOC__-->');
  });
  it('preload ảnh .gi-hero chỉ khi trang dùng đúng ảnh chung', () => {
    const css = ".gi-hero{background-image:url('/hero-banner-chinh.webp')}@media (max-width:768px){.gi-hero{background-image:url('/hero-banner-chinh-mobile.webp')}}";
    const html = page('<section class="gi-hero">');
    expect(preloadGiHero(html, css)).toContain('href="/hero-banner-chinh-mobile.webp" media="(max-width: 768px)"');
    expect(preloadGiHero(html, css + '.gi-hero{background:red}')).toBe(html);
    expect(preloadGiHero(html, css + '.gi-hero--rieng{background-image:url(/x.webp)}')).toBe(html);
    expect(preloadGiHero(page('<p>'), css)).not.toContain('preload');
  });
  it('đổi ảnh nền hero nặng sang bản webp, chừa ảnh chia sẻ, rồi preload', () => {
    const jpg = 'https://media.truongvietanh.com/images/Block%20Hero%20_%20BG%20-%20website/banner-chinh.jpg';
    const meta = `<meta property="og:image" content="${jpg}">`;
    const out = swapHeavyHeroes(page(`<div class="hero-bg" style="background-image:url(${jpg})"></div><img alt="" src="${jpg}">`, meta));
    expect(out).toContain(meta);
    expect(out).toContain('style="background-image:url(/hero/banner-chinh.webp)"');
    expect(out).toContain('<img alt="" src="/hero/banner-chinh.webp">');
    const tag = '<link rel="preload" as="image" href="/hero/banner-chinh.webp" fetchpriority="high">';
    expect(preloadSwappedHero(out, '')).toContain(tag);
    expect(preloadSwappedHero(page('<section class="pp-hero">'), '.pp-hero{background:red,url(/hero/banner-chinh.webp) center}')).toContain(tag);
    expect(preloadSwappedHero(page('<p>'), '.khac{background:url(/hero/banner-chinh.webp)}')).not.toContain('preload');
  });
});

describe('splitFirstScreen', () => {
  const css = '.dau{a:1}.duoi{a:2}p{a:3}';
  const html = page('<main><main><div class="dau"></div><div class="page-flow"><div class="duoi"></div></div></main><footer></footer></main>', `<style>${css}</style>`);
  it('đầu trang giữ CSS màn hình đầu, bản đầy đủ đứng sau </main> trong, trước chân trang', () => {
    const out = splitFirstScreen(html, 1);
    const head = out.slice(0, out.indexOf('</head>'));
    expect(head).toContain('.dau{');
    expect(head).not.toContain('.duoi');
    expect(out).toContain(`</main><style>${css}</style><footer>`);
  });
  it('trang không có mốc .page-flow thì để nguyên', () => {
    const khac = html.replace('page-flow', 'khac');
    expect(splitFirstScreen(khac, 1)).toBe(khac);
  });
});
