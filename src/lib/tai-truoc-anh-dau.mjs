/**
 * Báo trước cho trình duyệt tải ảnh đầu trang (ảnh LCP).
 *
 * Ảnh này đã có fetchpriority="high" nhưng thẻ nằm sau hơn 100 KB CSS nhúng trong <head>, mạng điện thoại
 * yếu thì gần một giây sau mới thấy để mà tải. Thêm <link rel="preload"> ngay đầu <head>, chép đúng điều
 * kiện của <picture> để mỗi màn chỉ tải đúng một tệp. Gặp dáng <picture> lạ thì để nguyên, không đoán.
 */
import { load } from 'cheerio';

const the = (thuocTinh) =>
  `<link rel="preload" as="image"${Object.entries(thuocTinh)
    .filter(([, v]) => v)
    .map(([k, v]) => ` ${k}="${String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"`)
    .join('')} fetchpriority="high">`;

export function taiTruocAnhDau(html) {
  if (!html.includes('fetchpriority="high"') || /<link\b[^>]*rel="preload"[^>]*as="image"|<link\b[^>]*as="image"[^>]*rel="preload"/i.test(html)) return html;
  // Phải đứng SAU dòng khai khổ màn hình: đứng trước thì điện thoại còn tưởng mình rộng 980px,
  // khớp điều kiện của máy tính và tải thừa ảnh lớn.
  const moc = /<meta\s+name="viewport"[^>]*>/i.exec(html);
  if (!moc) return html;
  const $ = load(html);
  const anh = $('img[fetchpriority="high"]').first();
  if (!anh.length || anh.attr('loading') === 'lazy') return html;

  const nguon = anh.parent('picture').children('source').toArray().map((s) => s.attribs);
  const chinh = { href: anh.attr('srcset') ? '' : anh.attr('src'), imagesrcset: anh.attr('srcset'), imagesizes: anh.attr('srcset') ? anh.attr('sizes') : '' };
  let ds;
  if (!nguon.length) ds = [chinh];
  else if (nguon.length === 1) {
    const s = nguon[0];
    const rieng = { media: s.media, type: s.type, href: /\s\d+[wx]/.test(s.srcset) ? '' : s.srcset, imagesrcset: /\s\d+[wx]/.test(s.srcset) ? s.srcset : '', imagesizes: s.sizes ?? anh.attr('sizes') };
    // Có điều kiện màn hình: ảnh trong <img> dành cho phần còn lại. Không có (chỉ đổi định dạng): tải bản <source>.
    ds = s.media ? [rieng, { ...chinh, media: `not all and ${s.media}` }] : [rieng];
  } else if (nguon.length === 2 && nguon.map((s) => s.media).sort().join('|') === '(max-width: 900px)|(min-width: 901px)') {
    // DauCon, DauBan: AVIF riêng cho điện thoại và cho máy tính. Hai điều kiện loại trừ nhau nên mỗi màn tải đúng một tệp.
    ds = nguon.map((s) => ({ media: s.media, type: s.type, imagesrcset: s.srcset, imagesizes: s.sizes ?? anh.attr('sizes') }));
  } else return html;

  const cuoi = moc.index + moc[0].length;
  return html.slice(0, cuoi) + ds.map(the).join('') + html.slice(cuoi);
}
