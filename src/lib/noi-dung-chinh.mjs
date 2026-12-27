/**
 * Thẻ <main> phải bọc đúng phần nội dung của trang, không bọc menu và chân trang.
 *
 * Nhiều trang đặt đầu trang, nội dung và chân trang chung trong <main> của khung, có trang lại lồng
 * hai <main> hoặc không có cái nào. Sửa một chỗ lúc build, trên chuỗi HTML đã dựng: chỉ đổi đúng
 * những ký tự cần đổi, phần còn lại giữ nguyên.
 */
import { load } from 'cheerio';

const KHUNG = 'header.main-header, header.wp-header, footer.site-footer, footer.ad-foot, footer.sp-chat-footer';
// Đứng ngay sau đầu trang nhưng chưa phải nội dung
const PHU = 'script, style, noscript, template, link, nav.va-bc, .search-overlay, .reading-progress';

export function chuanHoaMain(html) {
  if (!html.includes('main-header') && !html.includes('wp-header')) return html;
  const $ = load(html, { sourceCodeLocationInfo: true });
  const mains = $('main').toArray();
  const bocKhung = mains.filter((m) => $(m).find(KHUNG).length);
  const dung = mains.find((m) => !bocKhung.includes(m));
  if (dung && !bocKhung.length) return html;

  const sua = []; // [từ, đến, chữ thay]
  if (!dung) {
    const header = $('header.main-header, header.wp-header').first();
    const anhEm = header.parent().contents().toArray();
    const sau = anhEm.slice(anhEm.indexOf(header[0]) + 1);
    const chan = sau.findIndex((e) => e.tagName === 'footer' || $(e).is('div.footer') || $(e).find(KHUNG).length);
    // Khuôn bài AEO chưa có nội dung, chỉ có dấu mốc <!--__AEO_…__--> để worker chèn vào
    const noiDung = (chan < 0 ? sau : sau.slice(0, chan)).filter((e) => e.sourceCodeLocation && (e.tagName || (e.type === 'comment' && e.data.startsWith('__'))));
    const laPhu = (e) => (e.type === 'comment' ? e.data.includes('BREADCRUMB') : $(e).is(PHU));
    while (noiDung.length && laPhu(noiDung[0])) noiDung.shift();
    while (noiDung.length && laPhu(noiDung.at(-1))) noiDung.pop();
    if (!noiDung.length) return html;
    const tu = noiDung[0].sourceCodeLocation.startOffset;
    const den = noiDung.at(-1).sourceCodeLocation.endOffset;
    sua.push([tu, tu, '<main id="main-content">'], [den, den, '</main>']);
  }

  for (const m of bocKhung) {
    const { startTag, endTag } = m.sourceCodeLocation;
    sua.push([startTag.startOffset + 1, startTag.startOffset + 5, 'div']);
    if (endTag) sua.push([endTag.startOffset + 2, endTag.startOffset + 6, 'div']);
  }

  // id="main-content" (đích của link "Bỏ qua đến nội dung chính") chỉ nằm trên <main> thật
  if (!dung || !dung.attribs.id || dung.attribs.id === 'main-content') {
    for (const e of $('[id="main-content"]').toArray()) {
      const o = e !== dung && e.sourceCodeLocation?.attrs?.id;
      if (o) sua.push([o.startOffset - 1, o.endOffset, '']);
    }
    if (dung && !dung.attribs.id) {
      const cuoiTen = dung.sourceCodeLocation.startTag.startOffset + 5;
      sua.push([cuoiTen, cuoiTen, ' id="main-content"']);
    }
  }

  return sua.sort((a, b) => b[0] - a[0]).reduce((s, [tu, den, chu]) => s.slice(0, tu) + chu + s.slice(den), html);
}
