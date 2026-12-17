/**
 * Bảng chuyển hướng 301 và viết lại liên kết nội bộ cho 26 URL 404 (Ticket AEO #25).
 * Mọi đích đều kết thúc bằng "/" để Worker/Astro trả thẳng HTTP 200 trong 1 bước.
 */
export const BROKEN_LINKS_2026_12_15 = {
  '/chi-phi-that-12-nam': '/blog/dau-tu-12-nam-truong-tu-het-bao-nhieu-roi/',
  '/blog/ban-do-su-menh-cua-hoc-sinh-thpt-la-gi': '/trung-hoc-pho-thong/',
  '/blog/be-nhut-nhat-di-hoc-mam-non-the-nao': '/blog/be-cham-noi-co-nen-di-hoc-mam-non-khong/',
  '/blog/chon-truong-lien-cap-cho-con': '/blog/chon-truong-cho-con-tphcm/',
  '/blog/chuan-bi-cho-be-vao-lop-1': '/blog/chuan-bi-gi-truoc-khi-vao-lop-1/',
  '/blog/chuan-bi-tam-ly-cho-be-vao-lop-la': '/blog/tien-tieu-hoc-la-gi/',
  '/blog/chuyen-cap-vao-lop-6': '/blog/3-dieu-con-can-truoc-khi-vao-lop-6/',
  '/blog/chuyen-truong-cho-con-thu-tuc-thoi-diem': '/blog/blog-lien-cap-vs-chuyen-truong/',
  '/blog/con-so-di-hoc-nguyen-nhan-va-cach-xu-ly': '/blog/tam-ly-tre-6-10-tuoi/',
  '/blog/hoat-dong-ngoai-khoa-o-tieu-hoc-co-can-thiet-khong': '/ngoai-khoa/',
  '/blog/hoc-phi-tieu-hoc-tu-thuc-gom-nhung-gi': '/blog/hoc-phi-truong-tieu-hoc-tu-thuc-tphcm/',
  '/blog/hoc-sinh-tieu-hoc-can-ky-nang-nao': '/blog/16-ky-nang-the-ky-21-la-gi/',
  '/blog/ky-nang-lanh-dao-o-thcs': '/trung-hoc-co-so/',
  '/blog/ky-nang-tu-hoc-o-tieu-hoc': '/blog/con-khong-tu-hoc-duoc-la-luoi-hay-thieu-nang-luc/',
  '/blog/lam-sao-chon-truong-thcs-phu-hop': '/chon-truong-thcs/',
  '/blog/lam-sao-chon-truong-tieu-hoc-phu-hop': '/blog/7-cau-hoi-chon-truong-tieu-hoc/',
  '/blog/lam-sao-de-con-bot-nghien-dien-thoai-o-tuoi-thcs': '/blog/tuoi-day-thi-va-chuyen-dong-hanh-cung-con-cap-2/',
  '/blog/lam-sao-giup-con-khong-so-tieng-anh': '/blog/con-mat-goc-tieng-anh-giua-cap-90-ngay/',
  '/blog/nen-chon-truong-mam-non-gan-nha-hay-phu-hop': '/blog/checklist-chon-truong-mam-non/',
  '/blog/nen-chon-truong-thpt-nao': '/blog/chon-truong-thpt-cho-con-lop-9/',
  '/blog/phu-huynh-dong-hanh-voi-truong-mam-non': '/blog/kinh-nghiem-tim-truong-mam-non-tot-phu-huynh-can-biet/',
  '/blog/song-ngu-vs-cong-lap-vs-quoc-te-tphcm': '/blog/chon-truong-cho-con-tphcm/',
  '/blog/thuc-don-van-dong-va-giac-ngu-o-mam-non': '/mam-non/',
  '/blog/tieng-anh-o-thcs-nen-hoc-ra-sao': '/blog/lo-trinh-ielts-6-0-o-thpt/',
  '/blog/tre-co-nang-khieu-nhung-thieu-ky-luat': '/blog/con-khong-tu-hoc-duoc-la-luoi-hay-thieu-nang-luc/',
  '/blog/truong-mam-non-tot-la-nhu-the-nao': '/blog/kinh-nghiem-tim-truong-mam-non-tot-phu-huynh-can-biet/',
};

/**
 * Trang gần như trùng nội dung, gộp về một trang (AEO #8, chủ site duyệt 16/12/2026).
 * Worker giữ nguyên ?utm khi chuyển hướng.
 */
export const REDIRECTS_MERGED_2026_12_16 = {
  // 17/12/2026: 3 trang cơ sở còn là ghi chú nháp ("campus page cần local trust…") và trùng trang cơ sở thật.
  '/co-so/go-vap-phan-huy-ich': '/co-so/lien-cap-go-vap/',
  '/co-so/mam-non-go-vap-le-duc-tho': '/co-so/mam-non-go-vap/',
  '/co-so/binh-tan-tinh-lo-10': '/co-so/lien-cap-binh-tan/',
  // 4 trang con tuyển sinh cũng là ghi chú nháp ("giảm ma sát ở giữa funnel…"); quy trình, hồ sơ, mốc
  // thời gian nay nằm ở /tuyen-sinh. Có nội dung thật thì bỏ dòng tương ứng.
  '/tuyen-sinh/quy-trinh-tuyen-sinh': '/tuyen-sinh/',
  '/tuyen-sinh/ho-so-nhap-hoc': '/tuyen-sinh/',
  '/tuyen-sinh/lich-tuyen-sinh': '/tuyen-sinh/',
  '/tuyen-sinh/dang-ky-tu-van': '/tuyen-sinh/',
  '/tuyen-sinh/trai-he': '/trai-he/',
  '/trai-he-2026': '/trai-he/',
  '/blog/hoc-phi-truong-tu-thuc-tphcm': '/blog/blog-hoc-phi-truong-tu-thuc-tphcm-2026/',
  // 17/12/2026: 1 lượt bấm trong 92 ngày, bài không trả lời "là gì"; trang giữ có sẵn mục "Trường song ngữ là gì?".
  '/blog/chuong-trinh-tieu-hoc-song-ngu-la-gi': '/blog/top-truong-song-ngu-tphcm-2026-2027/',
};

/**
 * Thay thế các liên kết nội bộ trỏ tới 26 URL đã hỏng thành URL sống tương ứng
 * (giữ nguyên tên miền nếu gốc dùng URL tuyệt đối và giữ nguyên query/hash nếu có).
 * selfPath: địa chỉ của chính bài đang dựng; gạch đầu dòng dẫn tới trang đã gộp vào bài này thì bỏ,
 * nếu không bài sẽ tự dẫn về mình.
 */
export function rewriteBrokenBlogLinks(html, selfPath = '') {
  if (!html || typeof html !== 'string') return html || '';
  const source = selfPath
    ? html.replace(/<li\b[^>]*>(?:(?!<\/?li\b)[\s\S])*<\/li>/gi, (li) => {
        const m = li.match(/\bhref\s*=\s*["'](?:https?:\/\/(?:www\.)?truongvietanh\.com)?(\/blog\/[a-z0-9-]+)\/?["'?#]/i);
        return m && REDIRECTS_MERGED_2026_12_16[m[1].toLowerCase()] === selfPath ? '' : li;
      })
    : html;
  return source.replace(
    /(<a\b[^>]*?\bhref\s*=\s*)(["'])(https?:\/\/(?:www\.)?truongvietanh\.com)?(\/(?:blog\/[a-z0-9-]+|chi-phi-that-12-nam))\/?([?#][^"']*)?\2/gi,
    (full, prefix, quote, origin, rawPath, suffix) => {
      const key = rawPath.toLowerCase();
      const target = BROKEN_LINKS_2026_12_15[key] || REDIRECTS_MERGED_2026_12_16[key];
      if (!target) return full;
      const base = origin ? 'https://truongvietanh.com' : '';
      return `${prefix}${quote}${base}${target}${suffix || ''}${quote}`;
    },
  );
}

/**
 * Link viết kiểu Markdown còn sót trong thân bài CMS, vd [bài riêng](/blog/abc/), đang hiện nguyên dấu ngoặc
 * cho người đọc: đổi thành link thật (chỉ link nội bộ). Bỏ luôn dấu ">" thừa ở đầu bài.
 */
export function renderStrayMarkdown(html) {
  if (!html || typeof html !== 'string') return html || '';
  return html
    .replace(/^(\s*<p[^>]*>\s*)(?:&gt;|>)\s+/i, '$1')
    .replace(
      /\[([^\[\]<>]{2,160})\]\(((?:https:\/\/truongvietanh\.com)?\/[a-z0-9/-]*)\)/gi,
      (_, text, href) => `<a href="${href}">${text}</a>`,
    );
}
