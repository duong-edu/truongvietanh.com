/**
 * Chuyên mục và thẻ của blog (19/12/2026). MỘT nguồn dùng chung cho:
 *   - bài tĩnh (src/pages/blog/*, qua src/lib/blog-categories.ts) lúc build,
 *   - bài AEO và trang thẻ do worker dựng lúc chạy (src/lib/aeo-webhook.js),
 *   - GET /api/blog-categories để phần mềm AEO lấy đúng danh sách mã chuyên mục.
 * JS thuần: không DOM, không fs.
 *
 * Trước đây có 17 chuyên mục chồng nhau (Kinh nghiệm / Phụ huynh / Giáo dục / Học thuật…). Nay gộp
 * còn 11, đặt theo câu hỏi của phụ huynh. Địa chỉ chuyên mục cũ 301 sang chuyên mục mới
 * (DANH_MUC_CU, worker xử lý). Địa chỉ bài /blog/<slug>/ không đổi.
 */

export const DANH_MUC = [
  { slug: 'tuyen-sinh', label: 'Tuyển sinh & chọn trường', icon: '📝', description: 'Học phí, so sánh trường, hồ sơ nhập học và kinh nghiệm chọn trường cho con tại TP.HCM' },
  { slug: 'mam-non', label: 'Mầm non', icon: '🌱', description: 'Chọn trường mầm non, chuẩn bị cho bé đi học và phát triển của trẻ dưới 6 tuổi' },
  { slug: 'tieu-hoc', label: 'Tiểu học', icon: '✏️', description: 'Vào lớp 1, chọn trường tiểu học và nền tảng học tập lớp 1–5' },
  { slug: 'thcs', label: 'THCS', icon: '📐', description: 'Vào lớp 6, tự học và tuổi dậy thì ở cấp 2 (lớp 6–9)' },
  { slug: 'thpt', label: 'THPT & thi vào lớp 10', icon: '🎓', description: 'Thi vào lớp 10, chọn trường cấp 3, hướng nghiệp và xét tuyển đại học' },
  { slug: 'noi-tru', label: 'Nội trú', icon: '🏫', description: 'Đời sống nội trú, chi phí và khi nào nên cho con học nội trú' },
  { slug: 'tieng-anh', label: 'Tiếng Anh & du học', icon: '🌍', description: 'Lộ trình tiếng Anh, IELTS, học song ngữ và chuẩn bị du học' },
  { slug: 'ai-cong-nghe', label: 'AI & công nghệ', icon: '🤖', description: 'Con học AI, lập trình và dùng công nghệ đúng cách; quy định về AI trong trường học' },
  { slug: 'giao-duc', label: 'Phương pháp học', icon: '📚', description: 'Phương pháp giáo dục, cách học hiệu quả và ôn thi' },
  { slug: 'phu-huynh', label: 'Đồng hành cùng con', icon: '👨‍👩‍👧', description: 'Nuôi dạy con, tâm lý trẻ, kỹ năng sống và an toàn cho con' },
  { slug: 'tin-tuc', label: 'Tin tức & hoạt động', icon: '📰', description: 'Tin của Trường Việt Anh, hoạt động học sinh và chính sách giáo dục mới' },
];

export const DANH_MUC_MAC_DINH = 'tin-tuc';
const THEO_MA = new Map(DANH_MUC.map((c) => [c.slug, c]));

/** Mã chuyên mục cũ → mã mới (dùng cho 301 và cho bài còn ghi mã cũ). Mã giữ nguyên cũng ghi vào đây. */
export const DANH_MUC_CU = {
  'giao-duc': 'giao-duc',
  'tuyen-sinh': 'tuyen-sinh',
  'phu-huynh': 'phu-huynh',
  'hoc-sinh': 'phu-huynh',
  'tin-tuc': 'tin-tuc',
  'hoat-dong': 'tin-tuc',
  'kinh-nghiem': 'tuyen-sinh',
  'hoc-bong': 'tieng-anh',
  'tieng-anh': 'tieng-anh',
  'mam-non': 'mam-non',
  'tieu-hoc': 'tieu-hoc',
  'thcs': 'thcs',
  'thpt': 'thpt',
  'ky-nang-song': 'phu-huynh',
  'chuyen-cap': 'thpt',
  'hoc-thuat': 'giao-duc',
  'du-hoc': 'tieng-anh',
};

export const laDanhMuc = (slug) => THEO_MA.has(String(slug || ''));

/** Thông tin chuyên mục theo mã (mã cũ được đổi sang mã mới; mã lạ về "Tin tức & hoạt động"). */
export function thongTinDanhMuc(slug) {
  const s = String(slug || '');
  return THEO_MA.get(s) || THEO_MA.get(DANH_MUC_CU[s]) || THEO_MA.get(DANH_MUC_MAC_DINH);
}

/**
 * Luật đoán chuyên mục theo tên bài, xét theo thứ tự: chủ đề hẹp (nội trú, AI, du học) trước, rồi cấp học,
 * rồi văn bản chính sách, rồi chủ đề rộng. Viết theo 255 bài thật trên site (19/12/2026).
 */
const LUAT_DOAN = [
  ['noi-tru', /nội trú|ký túc/],
  ['ai-cong-nghe', /trí tuệ nhân tạo|chatgpt|lập trình|code\.org|khan academy|\bsteam?\b|robot/],
  ['tieng-anh', /du học|ielts|toefl|cambridge|học bổng/],
  ['thpt', /thpt|cấp 3|cấp ba|lớp 1[0-2]\b|lên 10|vào 10|thi tốt nghiệp|nguyện vọng|phân luồng|chọn nghề|chọn ngành|hướng nghiệp|định hướng nghề|đại học|sư phạm/],
  ['thcs', /thcs|cấp 2|cấp hai|lớp [6-9]\b|dậy thì|\bteen\b/],
  ['tieu-hoc', /tiểu học|cấp 1\b|cấp một|lớp [1-5]\b|lớp một/],
  ['mam-non', /mầm non|nhà trẻ|mẫu giáo|montessori/],
  ['tin-tuc', /thông tư|nghị định|quyết định \d|\bluật\b|sách giáo khoa|\bsgk\b|bộ gd/],
  ['tuyen-sinh', /tuyển sinh|học phí|so sánh|chọn trường|chuyển trường|đổi trường|trường tư|tư thục|trường quốc tế|trường công|công lập|liên cấp|nhập học|hồ sơ|khoản thu|thăm trường|không hợp trường|bao nhiêu tiền/],
  ['tieng-anh', /tiếng anh|song ngữ|english|ngôn ngữ|phát âm/],
  ['phu-huynh', /cha mẹ|ba mẹ|bố mẹ|phụ huynh|dạy con|nuôi dạy|nuôi con|tâm lý|kỹ năng|an toàn|xâm hại|cảm xúc|yêu sớm|hứng thú|tự lập|đồng hành/],
  ['giao-duc', /phương pháp|cách học|học tập|học hiệu quả|ôn thi|giáo dục|dạy học|tự học|trí nhớ|môn toán|học giỏi|tập trung|là gì|mindset|grit|đa trí tuệ/],
  ['tin-tuc', /việt anh|chúc mừng|sự kiện|khai giảng|trại hè|lớp học hè|ngoại khóa/],
];

/** Đoán chuyên mục từ một đoạn chữ; không khớp luật nào thì trả ''. "AI" chỉ tính khi viết hoa (tránh chữ "ai"). */
export function doanDanhMuc(text = '') {
  const goc = String(text || '');
  if (/\bAI\b/.test(goc)) return 'ai-cong-nghe';
  const t = goc.toLowerCase();
  for (const [slug, re] of LUAT_DOAN) if (re.test(t)) return slug;
  return '';
}

/**
 * Chuyên mục cuối cùng của một bài.
 * - `tuAeo`: mã do AEO gửi và đã kiểm là mã mới → dùng luôn.
 * - Mã chỉ có ở bộ mới (vd noi-tru) ghi trong CMS → người biên tập đã chọn, dùng luôn.
 * - Còn lại (mã cũ, trống): đoán theo tên bài, rồi tóm tắt; không đoán được thì đổi mã cũ sang mã mới.
 * @param {{ category?: string|null, title?: string, excerpt?: string|null, tuAeo?: boolean }} bai
 */
export function danhMucBai(bai = {}) {
  const ma = String(bai.category || '').trim();
  if (ma && laDanhMuc(ma) && (bai.tuAeo || !(ma in DANH_MUC_CU))) return ma;
  return doanDanhMuc(bai.title) || doanDanhMuc(bai.excerpt || '') || DANH_MUC_CU[ma] || DANH_MUC_MAC_DINH;
}

/* ───────────────────────── Thẻ (tag) ───────────────────────── */

export const THE_TOI_DA = 6;
export const THE_DAI_TOI_DA = 40;
/** Trang thẻ có ít hơn số bài này thì noindex (trang mỏng) và không vào sitemap. */
export const THE_NGUONG_INDEX = 3;

/** "Thi vào lớp 10" → "thi-vao-lop-10". Bỏ dấu tiếng Việt, đ → d. */
export function maThe(ten) {
  return String(ten || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');
}

/**
 * Làm sạch danh sách thẻ AEO gửi: chỉ nhận mảng chuỗi; bỏ thẻ HTML, ký tự điều khiển, dấu # đầu;
 * gộp khoảng trắng; bỏ thẻ rỗng hoặc dài quá 40 ký tự; bỏ trùng (theo mã thẻ); tối đa 6 thẻ.
 */
export function lamSachThe(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  const daCo = new Set();
  for (const x of raw) {
    if (typeof x !== 'string') continue;
    const ten = x
      .replace(/<[^>]*>/g, ' ')
      .replace(/[\u0000-\u001f\u007f<>"]/g, ' ')
      .replace(/^[\s#]+/, '')
      .replace(/\s+/g, ' ')
      .trim()
      .normalize('NFC');
    if (!ten || ten.length > THE_DAI_TOI_DA) continue;
    const ma = maThe(ten);
    if (!ma || daCo.has(ma)) continue;
    daCo.add(ma);
    out.push(ten);
    if (out.length >= THE_TOI_DA) break;
  }
  return out;
}

/**
 * Thẻ gợi ý cho bài tĩnh (CMS chưa có cột thẻ): bộ từ khóa cố định, đoán theo tên bài, tối đa 4 thẻ.
 * Bộ cố định để các bài cùng chủ đề gom về cùng một trang thẻ, không đẻ trang lẻ tẻ.
 */
const THE_GOI_Y = [
  ['Học phí', /học phí|chi phí|khoản thu|tốn bao nhiêu|hết bao nhiêu/],
  ['Chọn trường', /chọn trường|so sánh|\btop \d|trường nào|không hợp trường|thăm trường/],
  ['Chuyển trường', /chuyển trường|đổi trường/],
  ['Vào lớp 1', /vào lớp 1\b|trước lớp 1\b|tuyển sinh lớp 1\b|lớp một|tiền tiểu học/],
  ['Vào lớp 6', /vào lớp 6\b|tuyển sinh lớp 6\b|đầu lớp 6\b|lớp 5 lên|chênh lệch học phí lớp 6/],
  ['Thi vào lớp 10', /lớp 10\b|vào 10\b|lên 10\b/],
  ['IELTS', /ielts/],
  ['Song ngữ', /song ngữ/],
  ['Du học', /du học/],
  ['Nội trú', /nội trú/],
  ['Trường tư thục', /tư thục|trường tư\b/],
  ['Trường quốc tế', /trường quốc tế/],
  ['SGK 2026', /\bsgk\b|sách giáo khoa/],
  ['Tâm lý trẻ', /tâm lý|cảm xúc|dậy thì/],
  ['Kỹ năng sống', /kỹ năng sống|tự phục vụ|an toàn|xâm hại|tự lập/],
  ['Gò Vấp', /gò vấp/],
];

export function goiYThe(title = '') {
  const goc = String(title || '');
  const t = goc.toLowerCase();
  const out = [];
  if (/\bAI\b/.test(goc) || /trí tuệ nhân tạo|chatgpt/.test(t)) out.push('AI');
  for (const [ten, re] of THE_GOI_Y) if (re.test(t)) out.push(ten);
  return out.slice(0, 4);
}

/** Thẻ của một bài: thẻ có sẵn (đã làm sạch) nếu có, không thì thẻ gợi ý theo tên. */
export function theCuaBai(bai = {}) {
  const co = lamSachThe(bai.tags);
  return co.length ? co : goiYThe(bai.title);
}

/** Dữ liệu cho GET /api/blog-categories (để phần mềm AEO chọn đúng mã). */
export function danhSachChoAeo(origin = 'https://truongvietanh.com') {
  return {
    categories: DANH_MUC.map((c) => ({ slug: c.slug, label: c.label, description: c.description, url: `${origin}/blog/danh-muc/${c.slug}/` })),
    default_category: DANH_MUC_MAC_DINH,
    legacy_map: DANH_MUC_CU,
    tags: { max_items: THE_TOI_DA, max_length: THE_DAI_TOI_DA, url_pattern: `${origin}/blog/the/<tag-slug>/`, index_threshold: THE_NGUONG_INDEX },
  };
}
