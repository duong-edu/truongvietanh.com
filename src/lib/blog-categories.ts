// Chuyên mục blog Trường Việt Anh — lớp vỏ TypeScript cho src/lib/bai-viet/danh-muc.mjs (nguồn duy nhất,
// worker cũng dùng file đó). Dùng ở: blog/[slug].astro, blog/index.astro, blog/danh-muc/[category].astro.
import { DANH_MUC, danhMucBai, doanDanhMuc, thongTinDanhMuc } from './bai-viet/danh-muc.mjs';

export interface CategoryInfo {
  slug: string;
  label: string;
  icon: string;
  description: string;
}

// PHẢI là array — các trang blog dùng .slice(), .map(), .reduce(), .filter()
// Phần tử đầu (index 0) = "tất cả" — bị bỏ qua bởi CATEGORIES.slice(1)
export const CATEGORIES: CategoryInfo[] = [
  { slug: 'tat-ca', label: 'Tất cả', icon: '📋', description: 'Tất cả bài viết từ Trường Việt Anh' },
  ...(DANH_MUC as CategoryInfo[]),
];

/** Thông tin chuyên mục theo mã; mã cũ (trước 19/12/2026) được đổi sang mã mới, mã lạ về "Tin tức & hoạt động". */
export function getCategoryBySlug(slug: string): CategoryInfo {
  return thongTinDanhMuc(slug) as CategoryInfo;
}

/** Đoán chuyên mục theo tên + tóm tắt (không có dữ liệu CMS). */
export function detectCategory(title: string = '', excerpt: string = ''): string {
  return doanDanhMuc(title) || doanDanhMuc(excerpt) || 'tin-tuc';
}

/** Chuyên mục cuối cùng của một bài CMS: mã trong CMS (cũ hoặc mới) + tên bài. */
export function resolveCategory(post: { category?: string | null; title?: string; excerpt?: string | null }): string {
  return danhMucBai({ category: post.category, title: post.title, excerpt: post.excerpt });
}
