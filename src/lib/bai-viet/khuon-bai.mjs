/**
 * Khuôn bài blog DÙNG CHUNG (18/12/2026): bài tĩnh (src/pages/blog/[slug].astro) và bài AEO
 * (worker điền vào dist/aeo-blog-shell/index.html lúc chạy) ra cùng một HTML, cùng một CSS
 * (src/styles/bai-viet.css), cùng schema. JS thuần: không DOM, không fs.
 *
 * Thứ bậc màu: chữ thân trên nền trắng để đọc; vàng nhạt cho câu trả lời đầu bài; navy nhạt cho
 * mục lục; navy đặc + nút vàng cho chỗ kêu gọi (thẻ giữa bài, form bên cạnh, dải cuối bài, lời mời).
 * Link trong bài màu xanh, link ra ngoài có dấu ↗.
 */
import { escapeHtml, chuCuaHtml, polishBlogBody, xuLyThanBai, veCauHoiDap } from './xu-ly-than-bai.mjs';
import { boGachDai } from '../bo-gach-dai.mjs';
import { ganCongCu } from '../cong-cu/ve.mjs';
import { veBreadcrumb, nutBreadcrumbList } from '../va-bc.mjs';
import { maThe } from './danh-muc.mjs';
import { veBuocTiep } from './buoc-tiep.mjs';

/** Robots của trang bài đang index: cho phép Google hiện ảnh xem trước cỡ lớn (Discover, ảnh trong kết quả). */
export const ROBOTS_BAI = 'index, follow, max-image-preview:large';

export const ORIGIN = 'https://truongvietanh.com';

/** Dữ liệu tác giả thật đang dùng trên site (không thêm điều chưa có). */
export const TAC_GIA = {
  ten: 'Nguyễn Mạnh Dương',
  id: 'https://nguyenmanhduong.com/#person',
  url: 'https://nguyenmanhduong.com',
  anh: '/nguyen-manh-duong-160.webp',
  chucDanh: 'Nhà sáng lập & Chủ tịch Hệ thống Giáo dục K-12 Việt Anh',
  tieuSu: 'Nhà sáng lập & Chủ tịch Hệ thống Giáo dục K-12 Việt Anh (từ 2011). 15 năm thiết kế môi trường học tập chủ động cho trẻ 0–18 tuổi.',
  sameAs: [
    'https://nguyenmanhduong.com',
    'https://www.facebook.com/nguyenmanhduong1101/',
    'https://www.youtube.com/@nguyenmanhduong1101',
    'https://www.linkedin.com/in/nguyenmanhduong',
  ],
};

export const TRUONG = {
  ten: 'Trường Việt Anh',
  id: `${ORIGIN}/#organization`,
  logo: `${ORIGIN}/logo-crest-80.webp`,
  hotline: '0916 961 409',
  tel: '0916961409',
  zalo: 'https://zalo.me/1678310120468101523',
};

/** Ảnh mặc định khi bài không có ảnh đại diện (kích thước thật của tệp). */
export const ANH_MAC_DINH = { url: 'https://media.truongvietanh.com/images/extra-giao-vien-va-hoc-sinh-2.webp', width: 800, height: 670 };

/**
 * Hỏi đáp chung về trường — hiện khi bài KHÔNG có hỏi đáp riêng. Chữ hiển thị và chữ schema
 * lấy từ cùng một mảng nên luôn trùng nhau (CLAUDE.md, mục FAQ). Giữa "và" và "Computing." là
 * &nbsp; để hai chữ không rời nhau trên điện thoại; schema giữ đúng ký tự U+00A0 đó.
 */
export const FAQ_CHUNG = [
  {
    id: 'faq-truong-viet-anh-day-chuong-trinh-gi',
    q: 'Trường Việt Anh dạy chương trình gì?',
    aHtml: '<p>Trường Việt Anh dạy 100% chương trình <a href="https://moet.gov.vn" target="_blank" rel="noopener" class="bv-ngoai">Bộ GD&amp;ĐT Việt Nam</a>, bổ trợ bằng học liệu Oxford International cho các môn Toán, Khoa học, ICT và&nbsp;Computing.</p>',
  },
  {
    id: 'faq-hoc-sinh-tot-nghiep-dat-ielts-bao-nhieu',
    q: 'Học sinh tốt nghiệp đạt IELTS bao nhiêu?',
    aHtml: '<p>Bảo hành đầu ra <a href="https://www.ielts.org" target="_blank" rel="noopener" class="bv-ngoai">IELTS</a> 6.0+ ghi trong hợp đồng. Không đạt trường kèm miễn phí cho đến khi đạt (theo điều kiện trong hợp đồng). Điều kiện gồm đi học đủ, dự đủ các buổi kèm bổ sung và làm hết bài tập giáo viên giao.</p>',
  },
  {
    id: 'faq-hoc-phi-truong-viet-anh-bao-nhieu',
    q: 'Học phí Trường Việt Anh bao nhiêu?',
    aHtml: '<p>Học phí liên cấp lớp 1–12 tại TP.HCM (cơ sở Gò Vấp và Bình Tân) là 109,9–164,8 triệu đồng/năm, tương đương 9,2–13,7 triệu đồng/tháng khi chia đều 12 tháng, chưa gồm tiền ăn và phí dịch vụ. Mầm non Việt Anh Gò Vấp 8,0–12,0 triệu đồng/tháng, đã gồm ăn. Các trường ở Tây Ninh và An Giang có biểu phí riêng, thấp hơn đáng kể. Học phí đã gồm giáo viên bản ngữ và 16 kỹ năng thế kỷ 21 theo <a href="https://www.weforum.org" target="_blank" rel="noopener" class="bv-ngoai">WEF</a>. Lớp Tăng cường tiếng Anh (tự chọn, tại cơ sở Phan Huy Ích, Gò Vấp) dùng thêm học liệu Oxford, Cambridge có bản quyền, đóng thêm 20 triệu đồng/năm. Xem chi tiết ở <a href="/hoc-phi/">bảng học phí 2026–2027</a>.</p>',
  },
  {
    id: 'faq-truong-co-bao-nhieu-co-so',
    q: 'Trường có bao nhiêu cơ sở?',
    aHtml: '<p>Năm học 2026–2027, Trường Việt Anh có <strong>2 cơ sở chính thức</strong> tại TP.HCM, cùng các trường cùng chủ đầu tư và trường do Việt Anh phụ trách vận hành:</p><ul><li><strong>Cơ sở chính thức (TP.HCM):</strong> Cơ sở Gò Vấp (160/72 Phan Huy Ích), Cơ sở Bình Tân.</li><li><strong>Cùng chủ đầu tư:</strong> Mầm non Việt Anh (Gò Vấp); Mầm non Nhân Lễ, Mầm non và Tiểu học Thái Sơn (Cần Giuộc, Tây Ninh).</li><li><strong>Do Việt Anh phụ trách vận hành:</strong> Mầm non và Tiểu học Mekong Xanh (Rạch Giá, An Giang).</li></ul>',
  },
  {
    id: 'faq-lam-sao-de-dang-ky-tuyen-sinh',
    q: 'Làm sao để đăng ký tuyển sinh?',
    aHtml: '<p>Phụ huynh có thể đăng ký tư vấn trên <a href="/tuyen-sinh/">trang tuyển sinh</a>, gọi hotline <a href="tel:0916961409">0916 961 409</a>, hoặc <a href="/dat-lich-tham-quan/">đặt lịch tham quan trường</a>.</p>',
  },
].map((f) => ({ ...f, a: chuCuaHtml(f.aHtml) }));

/* ───────────────────────── Ngày giờ ───────────────────────── */

function thoiDiem(val) {
  if (!val) return null;
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function isoDay(val) {
  const d = thoiDiem(val);
  return d ? d.toISOString() : '';
}

/** dd/mm/yyyy theo giờ Việt Nam (UTC+7, không đổi giờ mùa hè). */
export function ngayVN(val) {
  const d = thoiDiem(val);
  if (!d) return '';
  const vn = new Date(d.getTime() + 7 * 3600e3);
  const p = (n) => String(n).padStart(2, '0');
  return `${p(vn.getUTCDate())}/${p(vn.getUTCMonth() + 1)}/${vn.getUTCFullYear()}`;
}

/* ───────────────────────── Bài liên quan ───────────────────────── */

const TU_BO = new Set(['trường', 'những', 'không', 'tphcm', 'tp.hcm', 'được', 'thế', 'nào', 'của', 'cho', 'với', 'khi', 'phải', 'là', 'và', 'có', 'gì', 'con', 'cha', 'mẹ', 'phụ', 'huynh', 'năm', 'học', 'bao', 'nhiêu', 'nên', 'hay', 'một', 'các', 'này', 'để', 'từ', 'trong']);
const tachTu = (t) => String(t || '').toLowerCase().replace(/[^\p{L}\p{N}\s.]/gu, ' ').split(/\s+/).filter((w) => w && !TU_BO.has(w) && !/^\d{4}$/.test(w));
const capTu = (ws) => ws.slice(1).map((w, i) => `${ws[i]} ${w}`);

/**
 * Chọn bài liên quan: bài tác giả tự gắn trong thân bài trước, rồi bài cùng thẻ, cùng chuyên mục,
 * trùng nhiều cụm từ trong tên, cuối cùng bài mới. Dùng chung cho bài tĩnh và bài AEO.
 * @param {{ slug: string, title: string, category?: string, tags?: string[], curatedSlugs?: string[] }} bai
 * @param {{ slug: string, title: string, category?: string, tags?: string[], published_at?: string }[]} ungVien
 */
export function chonBaiLienQuan(bai, ungVien, soLuong = 8) {
  const khac = (ungVien || []).filter((p) => p && p.slug && p.title && p.slug !== bai.slug && !p.noindex);
  const curated = (bai.curatedSlugs || []).map((s) => khac.find((p) => p.slug === s)).filter(Boolean);
  const tu = new Set(tachTu(bai.title));
  const cap = new Set(capTu(tachTu(bai.title)));
  const the = new Set((bai.tags || []).map(maThe).filter(Boolean));
  const conLai = khac
    .filter((p) => !curated.includes(p))
    .map((p) => {
      const ws = tachTu(p.title);
      const chung = ws.filter((w) => tu.has(w)).length;
      const chungCap = capTu(ws).filter((b) => cap.has(b)).length;
      const cungMuc = bai.category && p.category === bai.category ? 1 : 0;
      const chungThe = the.size ? (p.tags || []).filter((t) => the.has(maThe(t))).length : 0;
      // Cùng thẻ nặng nhất, rồi cùng chuyên mục, rồi trùng chữ trong tên.
      return { p, diem: chungThe * 6 + cungMuc * 3 + chung + chungCap * 2, ngay: String(p.published_at || '') };
    })
    .sort((a, b) => b.diem - a.diem || (a.ngay < b.ngay ? 1 : a.ngay > b.ngay ? -1 : 0));
  return [...curated, ...conLai.map((x) => x.p)].slice(0, soLuong);
}

/** Ảnh Directus cỡ thẻ (480×270) từ một địa chỉ ảnh Directus bất kỳ; ảnh nơi khác giữ nguyên. */
export function anhThe(url) {
  if (!url) return '';
  return String(url).replace(/(\/assets\/[0-9a-f-]{20,})(?:\?[^"'\s]*)?$/i, '$1?width=480&height=270&fit=cover&format=webp&quality=72');
}

/* ───────────────────────── Biểu tượng ───────────────────────── */

const SVG_DT = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/></svg>';
const SVG_ZALO = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>';
const SVG_FB = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3z"/></svg>';
const SVG_LINK = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';
const SVG_CHEVRON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';

/* ───────────────────────── Các phần của bài ───────────────────────── */

/** Thẻ tư vấn giữa bài: nền navy, nút vàng. Ảnh thật cổng trường Gò Vấp (public/images/co-so). */
export function veTheTuVan() {
  return `<aside class="bv-tu-van" aria-label="Tham quan trường"><img class="bv-tu-van__anh" src="/images/co-so/go-vap-640.webp" alt="Cổng Trường Việt Anh cơ sở Gò Vấp" width="640" height="397" loading="lazy" decoding="async"><div class="bv-tu-van__chu"><p class="bv-tu-van__tieu-de">Đến xem trường một buổi sáng</p><p class="bv-tu-van__mo-ta">Ba mẹ thấy tận mắt lớp học, bữa trưa và cách thầy cô làm việc với con, rồi hỏi thẳng điều mình còn băn khoăn.</p><div class="bv-nut-hang"><a class="bv-nut bv-nut--vang" href="/dat-lich-tham-quan/" data-cta="blog-inline-tour">Đặt lịch tham quan</a><a class="bv-nut bv-nut--vien" href="tel:${TRUONG.tel}" data-cta="blog-inline-phone">${SVG_DT}${TRUONG.hotline}</a></div></div></aside>`;
}

export function veMucLuc(toc, kieu = 'ben') {
  if (!toc || toc.length < 3) return '';
  const ds = `<ol class="bv-toc__ds"${kieu === 'ben' ? ' id="bvTocList"' : ''}>${toc.map((h) => `<li><a href="#${escapeHtml(h.id)}">${escapeHtml(h.text)}</a></li>`).join('')}</ol>`;
  if (kieu === 'ben') return `<nav class="bv-toc" aria-label="Mục lục bài viết"><p class="bv-toc__tieu-de">Mục lục</p>${ds}</nav>`;
  return `<details class="bv-toc-m"><summary><span class="bv-toc-m__tieu-de">Mục lục</span><span class="bv-toc-m__so">${toc.length} mục</span>${SVG_CHEVRON}</summary>${ds}</details>`;
}

function veNguon(sources) {
  if (!sources || !sources.length) return '';
  const trung = (s) => String(s.label || '').trim().toLowerCase().replace(/^www\./, '') === String(s.domain || '').toLowerCase();
  const li = sources.map((s) => `<li><a href="${escapeHtml(s.href)}" target="_blank" rel="noopener" class="bv-ngoai">${escapeHtml(s.label)}</a>${trung(s) ? '' : `<span class="bv-nguon__mien">${escapeHtml(s.domain)}</span>`}</li>`).join('');
  return `<section class="bv-nguon" aria-labelledby="bvNguon"><h2 class="bv-nguon__tieu-de" id="bvNguon">Nguồn tham khảo</h2><ol class="bv-nguon__ds">${li}</ol></section>`;
}

function veChiaSe(url) {
  const u = encodeURIComponent(url);
  return `<div class="bv-chia-se" aria-label="Chia sẻ bài viết"><a class="bv-chia-se__nut" href="https://www.facebook.com/sharer/sharer.php?u=${u}" target="_blank" rel="noopener" aria-label="Chia sẻ lên Facebook">${SVG_FB}</a><a class="bv-chia-se__nut" href="https://zalo.me/share?url=${u}" target="_blank" rel="noopener" aria-label="Chia sẻ qua Zalo">${SVG_ZALO}</a><button type="button" class="bv-chia-se__nut" data-copy-link aria-label="Sao chép đường dẫn">${SVG_LINK}</button></div>`;
}

/** Thẻ của bài: link tới trang thẻ /blog/the/<mã>/. */
export function veThe(tags) {
  const ds = (tags || []).map((t) => ({ ten: String(t), ma: maThe(t) })).filter((t) => t.ma);
  if (!ds.length) return '';
  return `<nav class="bv-tags" aria-label="Thẻ bài viết"><span class="bv-tags__nhan">Thẻ:</span>${ds.map((t) => `<a class="bv-tags__the" href="/blog/the/${t.ma}/" rel="tag">${escapeHtml(t.ten)}</a>`).join('')}</nav>`;
}

function veTacGia() {
  return `<aside class="bv-tac-gia" aria-label="Tác giả"><img class="bv-tac-gia__anh" src="${TAC_GIA.anh}" alt="${TAC_GIA.ten}" width="72" height="72" loading="lazy" decoding="async"><div><p class="bv-tac-gia__ten notranslate" translate="no"><a href="${TAC_GIA.url}" target="_blank" rel="author noopener">${TAC_GIA.ten}</a></p><p class="bv-tac-gia__vai">${escapeHtml(TAC_GIA.tieuSu)}</p></div></aside>`;
}

function veHoiDapChung() {
  return `<section class="bv-faq-chung" aria-labelledby="bvFaqChung"><h2 class="bv-faq-chung__tieu-de" id="bvFaqChung">Câu hỏi thường gặp về Trường Việt Anh</h2><div class="bv-faq">${FAQ_CHUNG.map((f) => veCauHoiDap(f, 3)).join('')}</div></section>`;
}

/** Dải kêu gọi cuối bài: navy tràn ngang, nút vàng + nút viền trắng. */
export function veKetBai() {
  return `<section class="bv-ket" aria-labelledby="bvKet"><div class="bv-ket__trong"><div class="bv-ket__chu"><h2 class="bv-ket__tieu-de" id="bvKet">Gặp trực tiếp đội tuyển sinh Việt Anh</h2><p class="bv-ket__mo-ta">Ba mẹ đi một vòng trường cùng tư vấn viên, hỏi thẳng những điều bài viết chưa trả lời: lộ trình của con, học phí, xe đưa đón.</p><div class="bv-nut-hang"><a class="bv-nut bv-nut--vang" href="/dat-lich-tham-quan/" data-cta="blog-end-tour">Đặt lịch tham quan</a><a class="bv-nut bv-nut--vien" href="tel:${TRUONG.tel}" data-cta="blog-end-phone">${SVG_DT}${TRUONG.hotline}</a><a class="bv-nut bv-nut--vien" href="${TRUONG.zalo}" target="_blank" rel="noopener" data-cta="blog-end-zalo">${SVG_ZALO}Zalo</a></div></div><img class="bv-ket__anh" src="/images/cap-hoc/thcs-480.webp" alt="Giờ học nhóm của học sinh Trường Việt Anh" width="480" height="360" loading="lazy" decoding="async"></div></section>`;
}

/** Cột bên, dưới mục lục: vài bài nên đọc tiếp (cùng nguồn chọn với "Bài viết liên quan"). */
export function veGoiY(ds) {
  if (!ds || !ds.length) return '';
  // Bài chưa có ảnh thì dùng ảnh lớp học thật của trường (chỉ trang trí, nên alt rỗng)
  const thayThe = ['/images/cap-hoc/thpt-480.webp', '/images/cap-hoc/thcs-480.webp'];
  const muc = ds.slice(0, 4).map((p, i) => {
    const anh = `<img class="bv-goi-y__anh" src="${escapeHtml(p.image || thayThe[i % 2])}" alt="" width="96" height="64" loading="lazy" decoding="async">`;
    return `<li><a class="bv-goi-y__muc" href="/blog/${escapeHtml(p.slug)}/" data-cta="blog-side-goi-y">${anh}<span>${escapeHtml(p.title)}</span></a></li>`;
  }).join('');
  return `<nav class="bv-goi-y" aria-label="Bài nên đọc"><p class="bv-goi-y__tieu-de">Bài nên đọc</p><ul class="bv-goi-y__ds">${muc}</ul><div class="bv-loi"><a href="/test-tieng-anh" data-cta="blog-side-test">Test tiếng Anh cho con<span aria-hidden="true">→</span></a><a href="#tu-van" data-cta="blog-side-tu-van">Nhận tư vấn chọn trường<span aria-hidden="true">→</span></a></div></nav>`;
}

function veLienQuan(ds) {
  if (!ds || !ds.length) return '';
  const the = ds.map((p) => {
    const anh = p.image ? `<img class="bv-the__anh" src="${escapeHtml(p.image)}" alt="" width="480" height="270" loading="lazy" decoding="async">` : '';
    const ngay = ngayVN(p.published_at);
    return `<a class="bv-the${anh ? ' bv-the--anh' : ''}" href="/blog/${escapeHtml(p.slug)}/">${anh}<span class="bv-the__chu">${p.nhan ? `<span class="bv-the__cat">${escapeHtml(p.nhan)}</span>` : ''}<span class="bv-the__tieu-de">${escapeHtml(p.title)}</span>${ngay ? `<time class="bv-the__ngay" datetime="${isoDay(p.published_at)}">${ngay}</time>` : ''}</span></a>`;
  }).join('');
  return `<section class="bv-lien-quan" aria-labelledby="bvLienQuan"><div class="bv-lien-quan__trong"><h2 class="bv-lien-quan__tieu-de" id="bvLienQuan">Bài viết liên quan</h2><div class="bv-lien-quan__luoi">${the}</div></div></section>`;
}

/* ───────────────────────── Schema ───────────────────────── */

const NHOM_BAI = ['Article', 'BlogPosting', 'NewsArticle', 'TechArticle', 'Report'];
const loaiCua = (node) => (Array.isArray(node?.['@type']) ? node['@type'] : [node?.['@type']]).filter((t) => typeof t === 'string');
export const coLoai = (ds, loai) => (ds || []).some((n) => loaiCua(n).some((t) => loai.includes(t)));

/**
 * Ghép schema của AEO với schema khuôn: không phát trùng loại. FAQPage rỗng (AEO gửi khi bài không
 * có hỏi đáp) là dữ liệu lỗi, bỏ đi. Bài AEO đã có Article thì chỉ bù các trường còn thiếu.
 */
export function ghepSchema(aeo, cuaKhuon) {
  const sach = (Array.isArray(aeo) ? aeo : [])
    .filter((n) => n && typeof n === 'object' && !Array.isArray(n))
    .filter((n) => !(loaiCua(n).includes('FAQPage') && !(Array.isArray(n.mainEntity) ? n.mainEntity.length : n.mainEntity)))
    .map((n) => ({ ...n }));
  const out = [...sach];
  for (const node of cuaKhuon) {
    const t = loaiCua(node);
    const nhom = t.some((x) => NHOM_BAI.includes(x)) ? NHOM_BAI : t;
    const trung = sach.find((n) => loaiCua(n).some((x) => nhom.includes(x)));
    if (!trung) {
      out.push(node);
      continue;
    }
    if (nhom === NHOM_BAI) {
      for (const k of ['headline', 'description', 'image', 'datePublished', 'dateModified', 'author', 'publisher', 'mainEntityOfPage', 'url', 'inLanguage', 'articleSection', 'wordCount', 'keywords']) {
        if (trung[k] === undefined && node[k] !== undefined) trung[k] = node[k];
      }
      // Tác giả trong schema phải trùng tên đứng bài trên trang. AEO thường ghi tác giả là tổ chức;
      // khuôn hiện tên người viết nên đổi theo. AEO đã ghi đích danh một người thì giữ nguyên.
      const laNguoi = (a) => (Array.isArray(a) ? a : [a]).some((x) => x && loaiCua(x).includes('Person'));
      if (!laNguoi(trung.author) && node.author) trung.author = node.author;
    }
  }
  return out;
}

/* ───────────────────────── Dựng cả bài ───────────────────────── */

/**
 * @param {{
 *   title: string, slug: string, excerpt?: string|null, content: string, nguon?: 'cms'|'aeo',
 *   danhMuc: { slug: string, label: string },
 *   ngayDang?: string|null, ngayCapNhat?: string|null,
 *   anh?: { url: string, width?: number, height?: number, srcset?: string, sizes?: string, alt?: string, chuThich?: string }|null,
 *   anhChiaSe?: { url: string, width?: number, height?: number }|null,
 *   seoTitle?: string, seoDesc?: string, tuKhoa?: string[], the?: string[],
 *   aeoSchemas?: object[],
 *   ungVien?: object[], lienQuan?: object[],
 *   yDinh?: { lead: string, href: string, label: string }[],
 * }} p
 */
export function dungBaiViet(vao) {
  // Bài do worker dựng lúc chạy (AEO) không qua bước dọn sau khi build, nên dọn gạch dài ngay ở đây.
  const p = { ...vao };
  for (const k of ['title', 'excerpt', 'content', 'seoTitle', 'seoDesc']) if (p[k]) p[k] = boGachDai(p[k]);
  const title = String(p.title || '').trim();
  const slug = String(p.slug || '').trim();
  const url = `${ORIGIN}/blog/${slug}/`;
  const cat = p.danhMuc || { slug: 'tin-tuc', label: 'Tin tức' };
  const content = String(p.content || '');
  const tags = Array.isArray(p.the) ? p.the : [];

  const lienQuan = p.lienQuan || chonBaiLienQuan(
    {
      slug,
      title,
      category: cat.slug,
      tags,
      curatedSlugs: polishBlogBody(content).relatedLinks
        .map((l) => (/^(?:https?:\/\/(?:www\.)?truongvietanh\.com)?\/blog\/([^/?#]+)\/?$/i.exec(l.href) || [])[1])
        .filter(Boolean),
    },
    p.ungVien || [],
    8,
  );

  const than = xuLyThanBai(content, {
    title,
    slug,
    nguon: p.nguon || 'cms',
    related: lienQuan,
    chenGiuaBai: veTheTuVan(),
    anhDaiDien: p.anh?.url || null,
  });

  const aeoSchemas = Array.isArray(p.aeoSchemas) ? p.aeoSchemas : [];
  const aeoCoFaq = coLoai(aeoSchemas.filter((n) => Array.isArray(n?.mainEntity) && n.mainEntity.length), ['FAQPage']);
  const hienFaqChung = than.faq.length === 0 && !aeoCoFaq;

  // ── Đầu bài
  const ngayHien = p.ngayCapNhat || p.ngayDang;
  const meta = `<div class="bv-meta"><img class="bv-meta__anh" src="${TAC_GIA.anh}" alt="" width="40" height="40" decoding="async"><p class="bv-meta__chu"><a class="bv-meta__ten notranslate" translate="no" href="${TAC_GIA.url}" target="_blank" rel="author noopener">${TAC_GIA.ten}</a><span class="bv-meta__phu">${ngayHien ? `<span>Cập nhật <time datetime="${isoDay(ngayHien)}">${ngayVN(ngayHien)}</time></span><span class="bv-meta__cham" aria-hidden="true">·</span>` : ''}<span>${than.readMinutes} phút đọc</span></span></p></div>`;
  const dauBai = `<header class="bv-head"><a class="bv-cat" href="/blog/danh-muc/${escapeHtml(cat.slug)}/">${escapeHtml(cat.label)}</a><h1 class="bv-title">${escapeHtml(title)}</h1>${meta}</header>`;

  // ── Hộp trả lời nhanh: đoạn mở bài; không có thì đoạn tóm tắt (excerpt) nếu nó chưa lặp lại thân bài
  let traLoi = '';
  const nhanHtml = (nhan) => (nhan ? `<p class="bv-tra-loi__nhan">${escapeHtml(nhan)}</p>` : '');
  if (than.moDau) {
    traLoi = `<div class="bv-tra-loi">${nhanHtml(than.moDau.nhan)}${than.moDau.khoi ? `<div class="bv-tra-loi__noi-dung">${than.moDau.html}</div>` : `<p class="bv-tra-loi__noi-dung">${than.moDau.html}</p>`}</div>`;
  } else if (p.excerpt && p.excerpt.trim()) {
    const chuan = (t) => t.toLowerCase().replace(/\s+/g, ' ').trim();
    const ex = chuan(p.excerpt);
    if (!chuan(chuCuaHtml(than.html).slice(0, 900)).includes(ex.slice(0, 80))) {
      traLoi = `<div class="bv-tra-loi"><p class="bv-tra-loi__noi-dung">${escapeHtml(p.excerpt.trim())}</p></div>`;
    }
  }

  // ── Ảnh đại diện có chú thích
  let hero = '';
  if (than.hienAnhDaiDien && p.anh?.url) {
    const a = p.anh;
    // Không tự bịa chú thích: chỉ hiện khi bài có chú thích thật.
    const chuThich = (a.chuThich || '').trim();
    hero = `<figure class="bv-hero"><img src="${escapeHtml(a.url)}"${a.srcset ? ` srcset="${escapeHtml(a.srcset)}" sizes="${escapeHtml(a.sizes || '(max-width: 760px) 100vw, 720px')}"` : ''} alt="${escapeHtml(a.alt || title)}" width="${a.width || 1200}" height="${a.height || 630}" fetchpriority="high" decoding="async">${chuThich ? `<figcaption>${escapeHtml(chuThich)}</figcaption>` : ''}</figure>`;
  }

  const yDinh = (p.yDinh || []).map((l) => `<p class="bv-xem-them bv-xem-them--dau">${escapeHtml(l.lead)} <a href="${escapeHtml(l.href)}">${escapeHtml(l.label)}</a></p>`).join('');
  const body = ganCongCu(than.html.split('<!--bv-muc-luc-->').join(veMucLuc(than.toc, 'dien-thoai')), slug);

  const mainHtml = [
    dauBai,
    traLoi,
    hero,
    yDinh,
    `<div class="bv-body" id="blogArticleBody">${body}${veBuocTiep({ title, cat: cat.slug, tags }, body)}</div>`,
    veNguon(than.sources),
    veThe(tags),
    veChiaSe(url),
    veTacGia(),
    hienFaqChung ? veHoiDapChung() : '',
  ].join('');

  // ── Bài liên quan (bỏ những bài đã mời đọc ở dòng "Xem thêm" nếu vẫn còn đủ 3 thẻ)
  const conLai = lienQuan.filter((b) => !than.xemThem.includes(b.slug));
  const the = (conLai.length >= 3 ? conLai : lienQuan).slice(0, 6);

  // ── Breadcrumb
  const duong = [
    { name: 'Trang chủ', href: '/' },
    { name: 'Blog', href: '/blog/' },
    { name: cat.label, href: `/blog/danh-muc/${cat.slug}/` },
    { name: title, href: `/blog/${slug}/` },
  ];

  // ── Ảnh chia sẻ + schema
  const tuKhoa = p.tuKhoa && p.tuKhoa.length ? p.tuKhoa : tags;
  const anhCS = p.anhChiaSe || (p.anh ? { url: p.anh.url, width: p.anh.width, height: p.anh.height } : ANH_MAC_DINH);
  const ngayDangIso = isoDay(p.ngayDang || p.ngayCapNhat);
  const ngaySuaIso = isoDay(p.ngayCapNhat || p.ngayDang);
  const seoDesc = String(p.seoDesc || p.excerpt || '').trim();
  const baiViet = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    '@id': `${url}#article`,
    headline: title.length > 110 ? `${title.slice(0, 107).replace(/\s+\S*$/, '')}…` : title,
    description: seoDesc,
    image: { '@type': 'ImageObject', url: anhCS.url, ...(anhCS.width ? { width: anhCS.width } : {}), ...(anhCS.height ? { height: anhCS.height } : {}) },
    ...(ngayDangIso ? { datePublished: ngayDangIso } : {}),
    ...(ngaySuaIso ? { dateModified: ngaySuaIso } : {}),
    author: {
      '@type': 'Person',
      '@id': TAC_GIA.id,
      name: TAC_GIA.ten,
      url: TAC_GIA.url,
      image: `${ORIGIN}${TAC_GIA.anh}`,
      jobTitle: TAC_GIA.chucDanh,
      worksFor: { '@id': TRUONG.id },
      sameAs: TAC_GIA.sameAs,
    },
    publisher: {
      '@type': 'EducationalOrganization',
      '@id': TRUONG.id,
      name: TRUONG.ten,
      url: ORIGIN,
      logo: { '@type': 'ImageObject', url: TRUONG.logo, width: 80, height: 80 },
    },
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    url,
    inLanguage: 'vi-VN',
    articleSection: cat.label,
    wordCount: than.wordCount,
    ...(tuKhoa.length ? { keywords: tuKhoa.join(', ') } : {}),
    speakable: { '@type': 'SpeakableSpecification', cssSelector: ['.bv-title', '.bv-tra-loi'] },
  };
  // FAQPage chỉ cho hỏi đáp riêng của bài. Khối hỏi đáp chung của trường lặp trên nhiều bài nên không đánh dấu.
  const hoiDap = than.faq;
  const cuaKhuon = [baiViet, nutBreadcrumbList(duong)];
  if (hoiDap.length) {
    cuaKhuon.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      '@id': `${url}#faq`,
      mainEntity: hoiDap.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    });
  }

  return {
    url,
    seo: {
      title: p.seoTitle || title,
      description: seoDesc,
      canonical: url,
      ogImage: anhCS.url,
      ogImageWidth: anhCS.width || null,
      ogImageHeight: anhCS.height || null,
      published: ngayDangIso,
      modified: ngaySuaIso,
      section: cat.label,
      author: TAC_GIA.url,
    },
    schemas: ghepSchema(aeoSchemas, cuaKhuon),
    breadcrumbHtml: veBreadcrumb(duong),
    mainHtml,
    tocHtml: veMucLuc(than.toc, 'ben') + veGoiY(lienQuan),
    relatedHtml: veLienQuan(the),
    faqHienThi: hoiDap.length,
    tags,
    than,
  };
}

/* ───────────────────────── Điền khuôn AEO ───────────────────────── */

/** Chỗ trống trong dist/aeo-blog-shell/index.html (src/pages/aeo-blog-shell.astro). */
export const CHO = {
  title: '__AEO_SEO_TITLE__',
  desc: '__AEO_SEO_DESC__',
  canonical: '__AEO_CANONICAL__',
  ogImage: '__AEO_OG_IMAGE__',
  ogW: '__AEO_OG_W__',
  ogH: '__AEO_OG_H__',
  pub: '__AEO_PUB__',
  mod: '__AEO_MOD__',
  section: '__AEO_SECTION__',
  author: '__AEO_AUTHOR__',
  h1: '__AEO_H1__',
  breadcrumb: '<!--__AEO_BREADCRUMB__-->',
  main: '<!--__AEO_MAIN__-->',
  toc: '<!--__AEO_TOC__-->',
  related: '<!--__AEO_RELATED__-->',
  schemas: '<!--__AEO_SCHEMAS__-->',
};

const thayHet = (s, tim, thay) => s.split(tim).join(thay); // không diễn giải "$&", "$'" như String.replace

export function theSchema(ds) {
  return ds.map((n) => `<script type="application/ld+json">${JSON.stringify(n).replace(/</g, '\\u003c')}</script>`).join('\n    ');
}

/** Điền một bài đã dựng (dungBaiViet) vào HTML khuôn. */
export function dienKhuon(shellHtml, bai, h1 = '') {
  const s = bai.seo;
  const thuocTinh = (v) => escapeHtml(v ?? '');
  let html = shellHtml;
  // Thẻ meta không có giá trị thì bỏ hẳn thẻ, đừng để content=""
  for (const [cho, val] of [[CHO.ogW, s.ogImageWidth], [CHO.ogH, s.ogImageHeight], [CHO.pub, s.published], [CHO.mod, s.modified], [CHO.section, s.section], [CHO.author, s.author]]) {
    html = val ? thayHet(html, cho, thuocTinh(String(val))) : html.replace(new RegExp(`<meta\\b[^>]*content="${cho}"[^>]*>\\s*`, 'g'), '');
  }
  html = thayHet(html, CHO.title, escapeHtml(s.title));
  html = thayHet(html, CHO.desc, thuocTinh(s.description));
  html = thayHet(html, CHO.canonical, thuocTinh(s.canonical));
  html = thayHet(html, CHO.ogImage, thuocTinh(s.ogImage));
  html = thayHet(html, CHO.h1, escapeHtml(h1));
  html = html.replace(/<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i, `<meta name="robots" content="${ROBOTS_BAI}" />`);
  html = thayHet(html, CHO.schemas, '');
  const tags = theSchema(bai.schemas);
  const i = html.indexOf('</head>');
  if (i !== -1) html = `${html.slice(0, i)}    ${tags}\n  ${html.slice(i)}`;
  html = thayHet(html, CHO.breadcrumb, bai.breadcrumbHtml);
  html = thayHet(html, CHO.main, bai.mainHtml);
  html = thayHet(html, CHO.toc, bai.tocHtml);
  html = thayHet(html, CHO.related, bai.relatedHtml);
  return html.replace(/<!--__AEO_[A-Z_]+__-->/g, '');
}
