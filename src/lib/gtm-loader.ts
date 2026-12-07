/**
 * Trình nạp Google Tag Manager không chặn hiển thị đầu tiên (non-blocking mobile CWV).
 *
 * Nguyên tắc an toàn 100% cho đo lường quảng cáo (GA4 / Google Ads / FB Pixel / TikTok Pixel):
 * 1. Khởi tạo `window.dataLayer` và đẩy mốc `'gtm.start'` NGAY LẬP TỨC (đồng bộ trong <head>)
 *    để mọi sự kiện `dataLayer.push(...)` (UTM, partial_capture, form_submit, web_vital)
 *    đều được ghi nhận đầy đủ theo đúng thứ tự thời gian từ mili-giây 0.
 * 2. Hoãn việc tải file ngoài `gtm.js` (~826 KB JS) cho tới:
 *    - Ngay lập tức (0ms) khi người dùng chạm/cuộn/nhấp/gõ phím lần đầu, HOẶC
 *    - 800ms sau sự kiện `window.load` (khi CSS + ảnh Hero đã vẽ xong, thanh tải trình duyệt
 *      di động đã tắt), HOẶC
 *    - Tối đa 2.500ms kể từ lúc mở trang (phòng mạng 3G yếu vẫn bắn page_view đầy đủ).
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';

const vaUtmRaw = readFileSync(path.resolve(process.cwd(), 'public/js/va-utm.js'), 'utf8');
// Rút gọn chú thích & khoảng trắng thừa để giảm ~2,5 KB HTML mỗi trang nhưng giữ nguyên dấu nhận diện va-utm.js
export const vaUtmInlineJs =
  '/* va-utm.js */' +
  vaUtmRaw
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|\s)\/\/[^\n]*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
export const vaUtmFallbackJs = `if(!window.__vaUTM){${vaUtmInlineJs}}`;

export function gtmHeadScript(containerIds: string[] = ['GTM-TMPPWX29']): string {
  const idsJson = JSON.stringify(containerIds);
  return `(function(w,d,ids){w.dataLayer=w.dataLayer||[];var t=new Date().getTime();for(var k=0;k<ids.length;k++){w.dataLayer.push({'gtm.start':t,event:'gtm.js'});}var loaded=false;function load(){if(loaded)return;loaded=true;evs.forEach(function(e){w.removeEventListener(e,load,opts);});for(var i=0;i<ids.length;i++){var s=d.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtm.js?id='+ids[i];d.head.appendChild(s);}}var evs=['pointerdown','touchstart','keydown','scroll','focusin'];var opts={passive:true,capture:true};evs.forEach(function(e){w.addEventListener(e,load,opts);});if(d.readyState==='complete'){setTimeout(load,800);}else{w.addEventListener('load',function(){setTimeout(load,800);},{once:true});setTimeout(load,2500);}})(window,document,${idsJson});`;
}
