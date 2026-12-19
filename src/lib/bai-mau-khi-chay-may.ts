/**
 * Chỉ dùng khi chạy trên máy (astro dev) mà máy chưa có khoá CMS: đọc danh sách bài mẫu từ tệp cục bộ
 * src/data/bai-mau-may.local.json (không đưa lên git, xem .gitignore). Bản build thật luôn đọc CMS;
 * tệp không có thì glob trả rỗng, không lỗi.
 */
const tep = import.meta.glob('../data/bai-mau-may.local.json', { eager: true, import: 'default' });

export function baiMauKhiChayMay<T>(): T[] {
  if (!import.meta.env.DEV) return [];
  const v = Object.values(tep)[0];
  return Array.isArray(v) ? (v as T[]) : [];
}
