import { describe, expect, it } from 'vitest';
import { chuanHoaMain } from './noi-dung-chinh.mjs';

const DAU = '<header class="main-header"><a>menu</a></header><div class="search-overlay"></div>';
const CHAN = '<footer class="site-footer">chân</footer>';
const trang = (than: string) => `<!doctype html><html><head><title>t</title></head><body>\r\n${than}\r\n</body></html>`;

describe('chuanHoaMain', () => {
  it('main bọc cả đầu và chân trang thì đổi thành div, main mới chỉ bọc nội dung', () => {
    const out = chuanHoaMain(trang(`<main id="main-content"><div>${DAU}<section>Một</section>\r\n<section>Hai</section>${CHAN}</div></main>`));
    expect(out).toBe(trang(`<div><div>${DAU}<main id="main-content"><section>Một</section>\r\n<section>Hai</section></main>${CHAN}</div></div>`));
  });
  it('đã có main bên trong thì giữ nó, chuyển id sang, bỏ lớp ngoài', () => {
    const out = chuanHoaMain(trang(`<main id="main-content"><div>${DAU}<main class="ccu">x</main>${CHAN}</div></main>`));
    expect(out).toBe(trang(`<div><div>${DAU}<main id="main-content" class="ccu">x</main>${CHAN}</div></div>`));
  });
  it('id main-content đặt trùng trên bài viết thì chỉ còn ở main', () => {
    const out = chuanHoaMain(trang(`<main id="main-content">${DAU}<article class="gi" id="main-content">x</article>${CHAN}</main>`));
    expect(out.match(/id="main-content"/g)).toHaveLength(1);
    expect(out).toContain('<main id="main-content"><article class="gi">x</article></main>');
  });
  it('trang chưa có main thì thêm quanh nội dung, không gồm chân trang', () => {
    const out = chuanHoaMain(trang(`${DAU}<section>x</section>${CHAN}<div class="nut-day"></div>`));
    expect(out).toContain(`<main id="main-content"><section>x</section></main>${CHAN}`);
  });
  it('trang đã đúng hoặc không có đầu trang chung thì để nguyên', () => {
    const dung = trang(`${DAU}<main>x</main>${CHAN}`);
    expect(chuanHoaMain(dung)).toBe(dung);
    const rieng = trang('<main><header>riêng</header><p>x</p></main>');
    expect(chuanHoaMain(rieng)).toBe(rieng);
  });
  it('khuôn bài AEO: main bọc các dấu mốc nội dung, không bọc menu và chân trang', () => {
    const out = chuanHoaMain(trang(`<main id="main-content">${DAU}<!--__AEO_BREADCRUMB__--> <!--__AEO_MAIN__--> <!--__AEO_RELATED__-->${CHAN}</main>`));
    expect(out).toContain('<!--__AEO_BREADCRUMB__--> <main id="main-content"><!--__AEO_MAIN__--> <!--__AEO_RELATED__--></main><footer');
  });
});
