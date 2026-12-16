/**
 * Tách ý định tìm kiếm cho các cặp bài blog từng tranh nhau một từ khoá (AEO #8).
 * Bài "top trường" phục vụ người cần DANH SÁCH; bài tư vấn phục vụ người còn PHÂN VÂN.
 * Chỉ đổi tiêu đề, mô tả và thêm link qua lại; địa chỉ và thân bài trong Directus giữ nguyên.
 */
import { REDIRECTS_MERGED_2026_12_16 } from './broken-blog-redirects.js';

export type BlogIntent = {
  /** H1, thẻ bài và schema. Bỏ trống = giữ tiêu đề trong CMS. */
  h1?: string;
  /** Thẻ <title>, tối đa 65 ký tự. */
  title?: string;
  /** Meta description và đoạn dẫn, tối đa 160 ký tự. */
  description?: string;
  /** Bài còn lại của cặp. */
  pair?: { lead: string; label: string; href: string };
};

export const BLOG_INTENT: Record<string, BlogIntent> = {
  'truong-thpt-tu-thuc-tphcm': {
    h1: 'Trường THPT tư thục và công lập khác nhau thế nào? 5 điều cần biết trước khi nộp hồ sơ lớp 10',
    title: 'THPT tư thục và công lập khác nhau thế nào? 5 điều cần biết',
    description:
      'THPT tư thục khác công lập ở đâu? 5 điều phụ huynh cần biết trước khi nộp hồ sơ lớp 10: học phí thật, tỉ lệ đậu đại học, môi trường học và cách cùng con chọn.',
    pair: {
      lead: 'Cần danh sách trường để so sánh?',
      label: 'Top 10 trường THPT tư thục TP.HCM',
      href: '/blog/top-truong-thpt-tu-thuc-tphcm/',
    },
  },
  'top-truong-thpt-tu-thuc-tphcm': {
    pair: {
      lead: 'Còn phân vân giữa trường công và trường tư?',
      label: 'THPT tư thục và công lập khác nhau thế nào',
      href: '/blog/truong-thpt-tu-thuc-tphcm/',
    },
  },
  'truong-thcs-tu-thuc-tphcm': {
    h1: 'Có nên cho con học trường THCS tư thục? 4 câu hỏi ba mẹ nên tự trả lời trước khi chọn',
    title: 'Có nên cho con học THCS tư thục? 4 câu hỏi nên tự trả lời',
    description:
      'Có nên cho con học trường tư cấp 2? Tự trả lời 4 câu hỏi trước khi đi xem trường: lý do thật sự, tài chính cho 4 năm, tính cách của con và thời gian theo sát con.',
    pair: {
      lead: 'Đã quyết định và cần danh sách trường?',
      label: 'Top 10 trường THCS tư thục TP.HCM',
      href: '/blog/top-truong-thcs-tu-thuc-tphcm/',
    },
  },
  'top-truong-thcs-tu-thuc-tphcm': {
    pair: {
      lead: 'Chưa chắc trường tư có hợp với con?',
      label: 'Có nên cho con học THCS tư thục',
      href: '/blog/truong-thcs-tu-thuc-tphcm/',
    },
  },
  'truong-tieu-hoc-tu-thuc-tphcm': {
    h1: 'Tiểu học tư thục hay công lập: khác nhau ở đâu, phụ huynh nên chọn thế nào?',
    title: 'Tiểu học tư thục hay công lập: khác gì, nên chọn thế nào?',
    pair: {
      lead: 'Cần danh sách trường để so sánh?',
      label: 'Top 8 trường tiểu học tư thục TP.HCM',
      href: '/blog/top-truong-tieu-hoc-tu-thuc-tphcm/',
    },
  },
  'top-truong-tieu-hoc-tu-thuc-tphcm': {
    pair: {
      lead: 'Còn phân vân giữa trường công và trường tư?',
      label: 'Tiểu học tư thục hay công lập',
      href: '/blog/truong-tieu-hoc-tu-thuc-tphcm/',
    },
  },
  'truong-mam-non-tu-thuc-tphcm': {
    h1: 'Chọn trường mầm non tư thục: 3 sai lầm ba mẹ thường mắc khi lần đầu chọn trường cho con',
    title: 'Chọn trường mầm non tư thục: 3 sai lầm ba mẹ thường mắc',
    pair: {
      lead: 'Cần danh sách trường để so sánh?',
      label: 'Top trường mầm non tư thục TP.HCM',
      href: '/blog/top-truong-mam-non-tu-thuc-tphcm/',
    },
  },
  'top-truong-mam-non-tu-thuc-tphcm': {
    pair: {
      lead: 'Lần đầu chọn trường cho con?',
      label: '3 sai lầm ba mẹ thường mắc',
      href: '/blog/truong-mam-non-tu-thuc-tphcm/',
    },
  },
  'top-truong-quoc-te-tphcm-2026-2027': {
    title: 'Top trường quốc tế TP.HCM 2026–2027: danh sách và cách chọn',
    pair: {
      lead: 'Chỉ cần xem học phí?',
      label: 'Bảng học phí trường quốc tế TP.HCM',
      href: '/blog/hoc-phi-truong-quoc-te-tphcm-2026-2027/',
    },
  },
  'hoc-phi-truong-quoc-te-tphcm-2026-2027': {
    pair: {
      lead: 'Muốn so sánh cả chương trình và cách chọn?',
      label: 'Top trường quốc tế TP.HCM',
      href: '/blog/top-truong-quoc-te-tphcm-2026-2027/',
    },
  },
};

/** Bài đã gộp (301) không hiện trong trang blog, danh mục và mục bài liên quan. */
export const isMergedPost = (post: { slug: string }) => `/blog/${post.slug}` in REDIRECTS_MERGED_2026_12_16;

/** Áp H1 và mô tả đã tách ý lên bài lấy từ CMS (dùng chung cho trang bài, trang blog và trang danh mục). */
export function applyBlogIntent<T extends { slug: string; title: string; excerpt?: string | null }>(post: T): T {
  const i = BLOG_INTENT[post.slug];
  if (!i) return post;
  return { ...post, title: i.h1 ?? post.title, excerpt: i.description ?? post.excerpt };
}
