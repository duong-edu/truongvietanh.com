/**
 * Trang thẻ /blog/the/<mã>/ (19/12/2026). Worker dựng lúc chạy từ bài AEO (R2) + bài tĩnh
 * (aeo-static-posts.json), điền vào dist/aeo-the-shell/index.html (src/pages/aeo-the-shell.astro):
 * cùng khung trang và cùng kiểu thẻ bài với trang chuyên mục (src/styles/blog-danh-muc.css).
 * Trang có ít hơn THE_NGUONG_INDEX bài là trang mỏng: noindex, không vào sitemap.
 * JS thuần: không DOM, không fs.
 */
import { boGachDai } from '../bo-gach-dai.mjs';
import { escapeHtml } from './xu-ly-than-bai.mjs';
import { veBreadcrumb, nutBreadcrumbList } from '../va-bc.mjs';
import { ORIGIN, ngayVN, isoDay, theSchema } from './khuon-bai.mjs';
import { MO_TA_THE } from './mo-ta-the.mjs';
import { DANH_MUC, maThe, thongTinDanhMuc, THE_NGUONG_INDEX } from './danh-muc.mjs';

/** Chỗ trống trong dist/aeo-the-shell/index.html. Bắt đầu bằng __AEO_ để các bước sau build nhận ra đây là khuôn. */
export const CHO_THE = {
  title: '__AEO_THE_TITLE__',
  desc: '__AEO_THE_DESC__',
  canonical: '__AEO_THE_CANONICAL__',
  breadcrumb: '<!--__AEO_THE_BREADCRUMB__-->',
  main: '<!--__AEO_THE_MAIN__-->',
};

export const robotsTrangThe = (soBai) => (soBai >= THE_NGUONG_INDEX ? 'index, follow' : 'noindex, follow');

/**
 * Gom bài theo thẻ. Tên hiện của thẻ = cách viết gặp nhiều nhất (hoà thì cách gặp trước).
 * @param {{ slug: string, title: string, tags?: string[] }[]} ds
 * @returns {Map<string, { ma: string, ten: string, bai: object[] }>}
 */
export function gomTheoThe(ds) {
  const out = new Map();
  for (const b of ds || []) {
    if (!b || !b.slug || b.noindex) continue;
    const daCo = new Set();
    for (const t of b.tags || []) {
      const ma = maThe(t);
      if (!ma || daCo.has(ma)) continue;
      daCo.add(ma);
      if (!out.has(ma)) out.set(ma, { ma, ten: String(t), bai: [], dem: new Map() });
      const g = out.get(ma);
      g.bai.push(b);
      g.dem.set(String(t), (g.dem.get(String(t)) || 0) + 1);
    }
  }
  for (const g of out.values()) {
    let tot = 0;
    for (const [ten, n] of g.dem) if (n > tot) { tot = n; g.ten = ten; }
    delete g.dem;
    g.bai.sort((a, b) => String(b.published_at || '').localeCompare(String(a.published_at || '')));
  }
  return out;
}

/** Các trang thẻ đủ bài để lập chỉ mục (dùng cho sitemap). */
export function theDuIndex(ds) {
  return [...gomTheoThe(ds).values()].filter((g) => g.bai.length >= THE_NGUONG_INDEX);
}

function veThe(b) {
  const nhan = thongTinDanhMuc(b.category).label;
  const ngay = ngayVN(b.published_at);
  return `<a href="/blog/${escapeHtml(b.slug)}/" class="ca-card"><span class="ca-card__cat">${escapeHtml(nhan)}</span><h2 class="ca-card__title">${escapeHtml(b.title)}</h2>${b.excerpt ? `<p class="ca-card__excerpt">${escapeHtml(b.excerpt)}</p>` : ''}<div class="ca-card__footer">${ngay ? `<time class="ca-card__date" datetime="${isoDay(b.published_at)}">${ngay}</time>` : '<span></span>'}<span class="ca-card__read">Đọc →</span></div></a>`;
}

function veMoTa(the) {
  const m = MO_TA_THE[the.ma];
  if (!m) return '';
  const link = m.link.map(([href, ten]) => `<a href="${href}">${escapeHtml(ten)}</a>`).join('');
  const dauTien = the.bai[0];
  const goiDoc = dauTien
    ? `<p>Chưa biết bắt đầu từ đâu thì đọc bài mới nhất của thẻ: <a href="/blog/${escapeHtml(dauTien.slug)}/">${escapeHtml(dauTien.title)}</a>. Cần hỏi riêng về trường hợp của con, ba mẹ có thể đặt lịch tham quan để trao đổi trực tiếp với đội tuyển sinh.</p>`
    : '';
  return `<section class="ca-mota"><div class="ca-container"><h2 class="ca-related__title">Về chủ đề ${escapeHtml(the.ten)}</h2>${m.doan.map((d) => `<p>${escapeHtml(d)}</p>`).join('')}${goiDoc}<p class="ca-mota__link">${link}</p></div></section>`;
}

/**
 * Dựng trang một thẻ.
 * @param {{ ma: string, ten: string, bai: object[] }} the nhóm bài của thẻ (gomTheoThe)
 * @param {{ ma: string, ten: string, bai: object[] }[]} [theKhac] các thẻ khác để gợi ý (chỉ thẻ đủ bài)
 */
export function dungTrangThe(the, theKhac = []) {
  const url = `${ORIGIN}/blog/the/${the.ma}/`;
  const n = the.bai.length;
  const duong = [
    { name: 'Trang chủ', href: '/' },
    { name: 'Blog', href: '/blog/' },
    { name: `Thẻ: ${the.ten}`, href: `/blog/the/${the.ma}/` },
  ];
  const dau = `${the.ten}: ${n} bài viết cho phụ huynh`;
  // Thẻ tên dài thì bỏ chữ "Blog" để title không bị Google cắt.
  const title = `${dau} | ${dau.length <= 40 ? 'Blog Trường Việt Anh' : 'Trường Việt Anh'}`;
  const desc = `Tổng hợp ${n} bài viết về ${the.ten} trên Blog Trường Việt Anh, viết cho phụ huynh đang chọn trường và đồng hành cùng con.`;

  const goiY = theKhac.filter((t) => t.ma !== the.ma).slice(0, 12);
  const mainHtml = [
    `<section class="ca-hero"><div class="ca-container"><p class="ca-hero__desc">Thẻ</p><h1 class="ca-hero__title">${escapeHtml(the.ten)}</h1><span class="ca-hero__count">${n} bài viết</span></div></section>`,
    `<section class="ca-posts"><div class="ca-container"><div class="ca-grid" id="caGrid">${the.bai.map(veThe).join('')}</div></div></section>`,
    veMoTa(the),
    `<section class="ca-related"><div class="ca-container">`,
    goiY.length
      ? `<h2 class="ca-related__title">Thẻ khác</h2><div class="ca-related__grid ca-the-khac">${goiY.map((t) => `<a href="/blog/the/${t.ma}/" class="ca-related__card">${escapeHtml(t.ten)}</a>`).join('')}</div><h2 class="ca-related__title ca-related__title--sau">Chuyên mục</h2>`
      : `<h2 class="ca-related__title">Chuyên mục</h2>`,
    `<div class="ca-related__grid">${DANH_MUC.map((c) => `<a href="/blog/danh-muc/${c.slug}/" class="ca-related__card">${escapeHtml(c.label)}</a>`).join('')}<a href="/blog/" class="ca-related__card ca-related__card--all">Tất cả bài viết</a></div>`,
    `</div></section>`,
  ].join('');

  const schemas = [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      '@id': `${url}#trang`,
      name: `${the.ten} — Blog Trường Việt Anh`,
      description: desc,
      url,
      inLanguage: 'vi-VN',
      isPartOf: { '@type': 'Blog', name: 'Blog Trường Việt Anh', url: `${ORIGIN}/blog/` },
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: n,
        itemListElement: the.bai.slice(0, 50).map((b, i) => ({ '@type': 'ListItem', position: i + 1, url: `${ORIGIN}/blog/${b.slug}/`, name: b.title })),
      },
    },
    (() => {
      const bc = nutBreadcrumbList(duong);
      const cuoi = bc.itemListElement?.[bc.itemListElement.length - 1];
      if (cuoi) cuoi.name = duong[2].name;
      return bc;
    })(),
  ];

  // veBreadcrumb đưa tên kiểu "Thẻ: Học Phí" về chữ thường; tên thẻ giữ đúng cách viết (khớp schema).
  const breadcrumbHtml = veBreadcrumb(duong).replace(/<span aria-current="page">[^<]*<\/span>/, `<span aria-current="page">${escapeHtml(duong[2].name)}</span>`);
  return { url, robots: robotsTrangThe(n), title, desc, breadcrumbHtml, mainHtml, schemas };
}

const thayHet = (s, tim, thay) => s.split(tim).join(thay);

/** Điền trang thẻ vào khuôn; không có khuôn thì trả bản tối giản vẫn đủ thẻ SEO. */
export function dienKhuonThe(shellHtml, trang) {
  // Trang thẻ do worker dựng lúc khách mở, không qua bước dọn sau khi build.
  return boGachDai(dienKhuonTho(shellHtml, trang));
}

function dienKhuonTho(shellHtml, trang) {
  if (!shellHtml || !shellHtml.includes(CHO_THE.main)) {
    return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(trang.title)}</title><meta name="description" content="${escapeHtml(trang.desc)}"><link rel="canonical" href="${trang.url}"><meta name="robots" content="${trang.robots}">${theSchema(trang.schemas)}</head><body class="ca-page">${trang.breadcrumbHtml}<main>${trang.mainHtml}</main></body></html>`;
  }
  let html = shellHtml;
  html = thayHet(html, CHO_THE.title, escapeHtml(trang.title));
  html = thayHet(html, CHO_THE.desc, escapeHtml(trang.desc));
  html = thayHet(html, CHO_THE.canonical, trang.url);
  html = html.replace(/<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i, `<meta name="robots" content="${trang.robots}" />`);
  const i = html.indexOf('</head>');
  if (i !== -1) html = `${html.slice(0, i)}    ${theSchema(trang.schemas)}\n  ${html.slice(i)}`;
  html = thayHet(html, CHO_THE.breadcrumb, trang.breadcrumbHtml);
  html = thayHet(html, CHO_THE.main, trang.mainHtml);
  return html.replace(/<!--__AEO_THE_[A-Z_]+__-->/g, '');
}
