/**
 * Thanh breadcrumb chung của site (nav.va-bc): phần vẽ + CSS, JS thuần (không fs, không DOM).
 * Dùng ở hai nơi:
 *   - src/lib/breadcrumb-tu-dong.mjs: chèn vào mọi trang tĩnh sau khi build.
 *   - Khuôn bài AEO (src/lib/bai-viet/khuon-bai.mjs): worker vẽ lúc chạy, vì lúc build chưa biết tên bài.
 * Đổi kiểu ở đây là cả site đổi theo, kể cả bài AEO.
 */

const ORIGIN = 'https://truongvietanh.com';

// Tên riêng giữ chữ hoa khi đưa tên trang về kiểu viết thường như câu.
const TEN_RIENG = ['Trường Việt Anh', 'Việt Anh', 'Gò Vấp', 'Bình Tân', 'Cần Giuộc', 'Nhân Lễ', 'Thái Sơn', 'Long Hậu', 'Mekong Xanh', 'Rạch Giá', 'Tân Phú', 'TP.HCM', 'TPHCM', 'Lion Camp', 'Oxford', 'Cambridge', 'Singapore', 'Montessori', 'Birmingham', 'Phan Huy Ích', 'Việt Nam', 'tiếng Anh', 'IELTS', 'STEAM'];

/** "Tham Quan Mầm Non Việt Anh" → "Tham quan mầm non Việt Anh"; tên đã viết kiểu câu thì để nguyên. */
export function chuanTen(ten) {
  const tu = ten.split(/\s+/);
  const hoa = tu.filter((w) => /^\p{Lu}\p{Ll}/u.test(w)).length;
  if (tu.length < 2 || hoa / tu.length < 0.6) return ten;
  let out = tu.map((w, i) => (i === 0 || !/^\p{Lu}\p{Ll}+[\p{P}]*$/u.test(w) ? w : w.toLowerCase())).join(' ');
  for (const r of TEN_RIENG)
    out = out.replace(new RegExp(r.replace(/[.]/g, '\\.'), 'giu'), (m, i) => (i === 0 ? m[0] + r.slice(1) : r));
  return out;
}

const escHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const CSS_VA_BC =
  '<style>.va-bc{background:#fff;border-bottom:1px solid #eef1f5}' +
  '.va-bc ol{max-width:1200px;margin:0 auto;padding:1px 1rem;list-style:none;display:flex;align-items:center;gap:8px;overflow:hidden;white-space:nowrap;font:500 13.5px/1.4 Inter,system-ui,sans-serif;color:#64748b}' +
  '.va-bc li{white-space:nowrap!important;margin:0;padding:0;font-size:inherit;line-height:inherit;display:flex;align-items:center;gap:8px;flex-shrink:0;min-width:0}' +
  '.va-bc li:last-child{flex-shrink:1}' +
  '.va-bc li+li::before{content:"";flex:none;width:5px;height:5px;border-right:1.5px solid #cbd5e1;border-top:1.5px solid #cbd5e1;transform:rotate(45deg);margin-right:3px}' +
  '.va-bc a,.va-bc span{font:inherit;letter-spacing:0}.va-bc [aria-current]{font-weight:600}' +
  '.va-bc a{color:#64748b;text-decoration:none;display:inline-flex;align-items:center;gap:6px;min-height:44px;transition:color .15s}' +
  '.va-bc a:hover{color:#26275D;text-decoration:underline;text-underline-offset:3px}' +
  '.va-bc svg{width:14px;height:14px;flex:none}' +
  '.va-bc [aria-current]{display:block;color:#26275D;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap!important}' +
  '@media(max-width:640px){.va-bc ol{padding:0 1rem;font-size:13px}.va-bc li:not(:first-child):not(:last-child) a{max-width:34vw;min-width:44px;overflow:hidden;text-overflow:ellipsis;display:block;line-height:44px}.va-bc li:first-child a{justify-content:center;width:44px;margin:0 -14px 0 -15px}.va-bc .va-bc-home{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}}</style>';

const NHA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/></svg>';

/** [{name, href}] → <style> + <nav class="va-bc">. Mục cuối là trang đang xem (không có link). */
export function veBreadcrumb(duong) {
  duong = duong.map((d) => ({ ...d, name: chuanTen(d.name) }));
  const li = duong
    .map((d, i) =>
      i === duong.length - 1
        ? `<li><span aria-current="page">${escHtml(d.name)}</span></li>`
        : i === 0
          ? `<li><a href="${d.href}">${NHA}<span class="va-bc-home">${escHtml(d.name)}</span></a></li>`
          : `<li><a href="${d.href}">${escHtml(d.name)}</a></li>`)
    .join('');
  return `${CSS_VA_BC}<nav class="va-bc" aria-label="Breadcrumb"><ol>${li}</ol></nav>`;
}

/** Nút BreadcrumbList (đối tượng) cùng tên với thanh đang hiện. */
export function nutBreadcrumbList(duong) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: duong.map((d, i) => ({ '@type': 'ListItem', position: i + 1, name: chuanTen(d.name), item: ORIGIN + d.href })),
  };
}

export function schemaBreadcrumb(duong) {
  return `<script type="application/ld+json">${JSON.stringify(nutBreadcrumbList(duong)).replace(/</g, '\\u003c')}</script>`;
}
