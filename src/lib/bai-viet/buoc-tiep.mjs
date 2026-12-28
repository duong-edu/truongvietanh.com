/**
 * Bước tiếp của một bài blog (28/12/2026): cuối thân bài có MỘT link tới trang chính cùng chủ đề,
 * để người đọc xong biết đi đâu (thang DLN: mỗi trang một bước tiếp) và bài không đứng lẻ.
 * Xét tên bài và thẻ trước, chuyên mục sau. Đổi trang đích hay câu chữ thì đổi Ở ĐÂY.
 */
const DICH = {
  'noi-tru': ['/noi-tru/', 'Đang cân nhắc nội trú cho con?', 'Xem lịch một ngày và chi phí nội trú'],
  'du-hoc': ['/du-hoc/', 'Con định hướng du học?', 'Xem lộ trình du học 3 năm tại Trường Việt Anh'],
  'hoc-bong': ['/hoc-bong/', 'Gia đình muốn biết về học bổng?', 'Xem học bổng và ưu đãi học phí'],
  'hoc-phi': ['/hoc-phi/', 'Cần con số cụ thể cho gia đình mình?', 'Xem học phí Trường Việt Anh theo từng lớp'],
  'tuyen-sinh': ['/tuyen-sinh/', 'Cần làm hồ sơ cho con?', 'Xem quy trình tuyển sinh và nhập học'],
  'ky-luat': ['/chuong-trinh/ky-luat-tich-cuc/', 'Muốn dạy con mà không cần quát phạt?', 'Xem quy định hỗ trợ hành vi tích cực ở trường'],
  'tam-ly': ['/tamlyhocduong/', 'Con cần một người để nói chuyện?', 'Tìm hiểu phòng Tâm lý học đường'],
  'anh-tre-em': ['/tuyen-sinh/tieng-anh-tre-em/', 'Muốn con làm quen tiếng Anh từ nhỏ?', 'Xem lớp Tiếng Anh trẻ em, từ 4 tuổi'],
  ai: ['/tai-lieu-ai/', 'Muốn kèm con dùng AI ở nhà?', 'Tải ba tài liệu miễn phí'],
  'mam-non': ['/mam-non/', 'Đang tìm trường mầm non cho bé?', 'Xem Mầm non Việt Anh Gò Vấp'],
  'tieu-hoc': ['/tieu-hoc/', 'Con đang ở tuổi tiểu học?', 'Xem chương trình Tiểu học Việt Anh'],
  thcs: ['/trung-hoc-co-so/', 'Con sắp vào cấp 2?', 'Xem chương trình THCS Việt Anh'],
  thpt: ['/trung-hoc-pho-thong/', 'Con sắp vào cấp 3?', 'Xem chương trình THPT Việt Anh'],
  'chuong-trinh': ['/chuong-trinh/', 'Đang tìm chương trình học cho con?', 'Xem chương trình từ mầm non đến lớp 12'],
};

// Ranh giới chữ viết tay vì \b của JS coi chữ có dấu là dấu cách ("đai" sẽ bị tính là "ai").
const tu = (re) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${re})(?![\\p{L}\\p{N}])`, 'u');

const THEO_CHU = [
  ['noi-tru', tu('nội trú|bán trú|ký túc xá')],
  ['du-hoc', tu('du học|visa|canada')],
  ['hoc-bong', tu('học bổng')],
  ['hoc-phi', tu('học phí|chi phí|khoản thu|hoàn phí')],
  ['tuyen-sinh', tu('chuyển trường|đổi trường|chuyển cấp')],
  ['ky-luat', tu('kỷ luật|quát mắng|bắt nạt|bạo lực học đường')],
  ['tam-ly', tu('tâm lý|trầm cảm|lo âu|căng thẳng|stress')],
  ['ai', tu('ai|chatgpt|lập trình|code\\.org|trí tuệ nhân tạo|vibe coding')],
];
const THEO_CAP = [
  ['mam-non', tu('mầm non|mẫu giáo|nhà trẻ')],
  ['thpt', tu('thpt|cấp 3|lớp (?:9|10|11|12)|đại học|sư phạm|hướng nghiệp')],
  ['thcs', tu('thcs|cấp 2|lớp [6-8]')],
  ['tieu-hoc', tu('tiểu học|lớp [1-5]')],
];
const ANH = tu('tiếng anh|ielts|cambridge|song ngữ');
const ANH_NHO = tu('bé|trẻ em|mầm non|cambridge|starters|movers|flyers');
const CAP = new Set(['mam-non', 'tieu-hoc', 'thcs', 'thpt', 'noi-tru']);

/** @param {{ title?: string, cat?: string, tags?: string[] }} bai */
export function chonBuocTiep(bai) {
  const chu = `${bai.title || ''} | ${(bai.tags || []).join(' | ')}`.normalize('NFC').toLowerCase();
  const cat = bai.cat || '';
  const khop = (ds) => ds.find(([, re]) => re.test(chu))?.[0];
  let ma = khop(THEO_CHU);
  // Học phí mầm non tính theo tháng và nằm ở trang Mầm non, không nằm trong bảng học phí từng lớp.
  if (ma === 'hoc-phi' && THEO_CAP[0][1].test(chu)) ma = 'mam-non';
  if (!ma && (cat === 'tieng-anh' || ANH.test(chu)) && ANH_NHO.test(chu)) ma = 'anh-tre-em';
  if (!ma) ma = khop(THEO_CAP);
  if (!ma && cat === 'ai-cong-nghe') ma = 'ai';
  if (!ma && CAP.has(cat)) ma = cat;
  const [href, lead, label] = DICH[ma || 'chuong-trinh'];
  return { href, lead, label };
}

/** Thân bài đã có sẵn link tới đúng trang đó thì thôi, không mời hai lần. */
export function veBuocTiep(bai, thanHtml) {
  const { href, lead, label } = chonBuocTiep(bai);
  const da = new RegExp(`href="(?:https?://(?:www\\.)?truongvietanh\\.com)?${href.replace(/\/$/, '')}/?["#?]`);
  if (da.test(thanHtml || '')) return '';
  return `<p class="bv-xem-them bv-xem-them--tiep">${lead} <a href="${href}">${label}</a></p>`;
}
