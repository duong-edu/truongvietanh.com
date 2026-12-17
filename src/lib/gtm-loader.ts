/**
 * Trình nạp Google Tag Manager không chặn hiển thị đầu tiên (non-blocking mobile CWV).
 *
 * Nguyên tắc an toàn 100% cho đo lường quảng cáo (GA4 / Google Ads / FB Pixel / TikTok Pixel):
 * 1. Khởi tạo `window.dataLayer` và đẩy mốc `'gtm.start'` NGAY LẬP TỨC (đồng bộ trong <head>)
 *    để mọi sự kiện `dataLayer.push(...)` (UTM, partial_capture, form_submit, web_vital)
 *    đều được ghi nhận đầy đủ theo đúng thứ tự thời gian từ mili-giây 0.
 * 2. Hoãn việc tải file ngoài `gtm.js` (~826 KB JS) cho tới:
 *    - Sau nhịp vẽ phản hồi (rAF + 50ms) khi người dùng có tương tác đầu tiên (chạm/di chuột/cuộn/nhấp/gõ phím)
 *      để không bao giờ làm chậm INP của cú chạm đầu tiên, và nạp lần lượt từng container cách nhau 400ms, HOẶC
 *    - 6.500ms sau sự kiện `window.load` (khi toàn bộ trang đã vẽ & ổn định hoàn toàn,
 *      nhưng khách đọc thụ động vẫn bắn đủ page_view).
 *
 * Khách đã bấm Từ chối ở bảng cookie (va_cookie=no): không nạp GTM, và đặt sẵn __vaTrack để va-track.js tự thôi.
 * Trang nào không đi qua hàm này thì src/staging-worker.js chặn giúp.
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
  return `(function(w,d,ids){w.dataLayer=w.dataLayer||[];if(/(?:^|; )va_cookie=no/.test(d.cookie)){w.__vaTrack=1;return;}var t=new Date().getTime();for(var k=0;k<ids.length;k++){w.dataLayer.push({'gtm.start':t,event:'gtm.js'});}var loaded=false,tm;function inject(i){if(i>=ids.length)return;var s=d.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtm.js?id='+ids[i];d.head.appendChild(s);if(i+1<ids.length)setTimeout(function(){inject(i+1);},400);}function load(fromUi){if(loaded)return;loaded=true;if(tm)clearTimeout(tm);evs.forEach(function(e){w.removeEventListener(e,onUi,opts);});if(fromUi&&w.requestAnimationFrame){w.requestAnimationFrame(function(){setTimeout(function(){inject(0);},50);});}else{inject(0);}}function onUi(){load(true);}var evs=['pointerdown','touchstart','mousemove','keydown','scroll','wheel','focusin'];var opts={passive:true,capture:true};evs.forEach(function(e){w.addEventListener(e,onUi,opts);});function arm(){tm=setTimeout(function(){load(false);},6500);}if(d.readyState==='complete'){arm();}else{w.addEventListener('load',arm,{once:true});}})(window,document,${idsJson});`;
}
