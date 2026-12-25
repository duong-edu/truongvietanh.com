/**
 * Bài được viết lại trong mã, đè lên thân bài và ảnh đầu bài lấy từ CMS. Tiêu đề và đường dẫn giữ
 * nguyên. Bản cũ vẫn nằm trong CMS: xoá mục ở đây là trang trở lại bản cũ.
 * Sửa bài này trong CMS sẽ không hiện ra web chừng nào mục còn ở đây.
 */
import noiTru from './bai-sua/truong-noi-tru-tphcm.html?raw';

export const BAI_SUA: Record<string, { content: string; featured_image: string; date_updated: string }> = {
  'truong-noi-tru-tphcm': {
    content: noiTru,
    featured_image: 'https://truongvietanh.com/images/trang/trang-con/noi-tru-phong-o-ban-hoc-1920.webp',
    date_updated: '2026-12-25T09:00:00.000Z',
  },
};

export function apBaiSua<T extends { slug: string }>(post: T): T {
  const sua = BAI_SUA[post.slug];
  return sua ? { ...post, ...sua } : post;
}
