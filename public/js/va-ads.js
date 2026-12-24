// Mã đo Google Ads, tải trễ (lần chạm/cuộn đầu tiên, hoặc 2,5 giây sau khi trang tải xong).
// Thay cho đoạn Cloudflare Google tag gateway chèn ở đầu trang. Khi Cloudflare còn chèn (/xv1z/) thì không làm gì.
(function (w, d) {
  if (!/(^|\.)truongvietanh\.com$/.test(location.hostname)) return;
  if (w.__vaAds || d.querySelector('script[src^="/xv1z/"]')) return;
  w.__vaAds = true;
  var ID = 'AW-17860551684';
  var events = ['pointerdown', 'touchstart', 'mousemove', 'keydown', 'scroll', 'wheel'];
  var opts = { passive: true, capture: true };
  var done = false;
  function load() {
    if (done) return;
    done = true;
    events.forEach(function (e) { w.removeEventListener(e, load, opts); });
    w.dataLayer = w.dataLayer || [];
    function gtag() { w.dataLayer.push(arguments); }
    gtag('js', new Date());
    gtag('config', ID);
    var s = d.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    d.head.appendChild(s);
  }
  events.forEach(function (e) { w.addEventListener(e, load, opts); });
  function later() { setTimeout(load, 2500); }
  if (d.readyState === 'complete') later();
  else w.addEventListener('load', later, { once: true });
})(window, document);
