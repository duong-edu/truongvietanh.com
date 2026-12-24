/* Popup mời tham quan, form nằm ngay trong hộp (20/12/2026).
 * Hiện khi khách vừa kéo trang (chừng 60px kể từ chỗ đang đứng), tối đa 1 lần mỗi lượt xem.
 * Riêng trang con có form nằm trong bài (.dk-con: Học phí, Học bổng, Nội trú, Cơ sở...): chờ khách kéo qua GIỮA trang mới
 * hiện (chủ trường duyệt 22/12/2026), và không bao giờ hiện khi dải form đang trên màn hình hay khách đã bấm chọn lớp.
 * Khách đóng (× / bấm nền / Esc): nghỉ 24 giờ trên MỌI trang (NGHI_SAU_DONG).
 * Đã hiện mà khách bỏ sang trang khác, chưa đóng: coi như đã xem, nghỉ 30 phút (NGHI_SAU_HIEN).
 * Đã gửi form (bất kỳ form nào): không hiện nữa.
 * Markup: src/components/LoiMoiThamQuan.astro (#bvInvite). Xem thử, bỏ qua mọi giới hạn trên: thêm ?xem-loi-moi.
 * dataLayer: {event:'tour_invite', action:'show' | 'dismiss' | 'submit' | 'close_after_submit', popup:'popup-hung'}.
 * Sửa file này xong phải dựng lại .min.js (npx esbuild <file> --minify --outfile=<file>.min.js) và tăng ?v=. */
(function () {
  var el = document.getElementById('bvInvite');
  if (!el) return;
  var nen = document.querySelector('[data-lmp-nen]');
  var MA = el.getAttribute('data-ma') || '';
  var DA_GUI = 'va_form_submitted', NGUONG = 60;
  // Đổi thời gian nghỉ ở hai dòng này.
  var NGHI_SAU_DONG = 24 * 60 * 60 * 1000; // khách đã đóng
  var NGHI_SAU_HIEN = 30 * 60 * 1000;      // đã hiện, chưa đóng
  var LUC_DONG = 'va_popup_dong', LUC_HIEN = 'va_popup_hien';
  var XEM_THU = /[?&]xem-loi-moi/.test(location.search);
  var goc = window.pageYOffset, choDen = 0, onDinh = false, khachCuon = false;
  var daHien = false, dangMo = false, daGuiOPopup = false, truoc = null;
  var doc = document.documentElement;
  // Trang có form riêng trong bài: không chen hộp mời lên form, chờ tới giữa trang.
  var DAI_FORM = document.querySelector('.dk-con');
  var CHO_GIUA = !!DAI_FORM;
  function quaGiua() { return window.pageYOffset >= Math.max(doc.scrollHeight - window.innerHeight, 1) * 0.5; }

  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function dl(action, them) {
    try {
      var o = { event: 'tour_invite', action: action, popup: MA };
      for (var k in them) o[k] = them[k];
      (window.dataLayer = window.dataLayer || []).push(o);
    } catch (e) {}
  }
  function daGui() { return !XEM_THU && !!ls(DA_GUI); }
  function conTrong(khoa, han) { var t = +ls(khoa) || 0; return t > 0 && Date.now() - t < han; }
  function dangNghi() { return !XEM_THU && (conTrong(LUC_DONG, NGHI_SAU_DONG) || conTrong(LUC_HIEN, NGHI_SAU_HIEN)); }

  /* ── Ghi nhớ khách đã gửi form ─────────────────────────────────────────── */
  function ghiDaGui(form) {
    ls(DA_GUI, '1');
    if (form && el.contains(form) && !daGuiOPopup) { daGuiOPopup = true; dl('submit'); }
  }
  // Form chung của site: chỉ tính khi đã qua bước 1 (SĐT đã gửi đi) hoặc tới bước cảm ơn, không tính lần nhập sai.
  function kiem(form, chon) {
    setTimeout(function () { if (form.querySelector(chon)) ghiDaGui(form); }, 0);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.lead-form [data-action="next-step"]');
    if (b) kiem(b.closest('.lead-form'), '[data-step="1"][hidden]');
  }, true);
  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (f && f.classList && f.classList.contains('lead-form')) kiem(f, '[data-step="success"]:not([hidden])');
  }, true);
  // Form viết riêng của từng trang: thấy có lần gọi /api/lead là khách đã gửi.
  try {
    new PerformanceObserver(function (ds) {
      ds.getEntries().forEach(function (r) { if (/\/api\/lead(\?|$)/.test(r.name)) ls(DA_GUI, '1'); });
    }).observe({ type: 'resource' });
  } catch (e) {}

  if (daGui() || dangNghi()) return;

  /* ── Mở ────────────────────────────────────────────────────────────────── */
  // Đang gõ, đang mở hộp khác hay menu thì không chen ngang (lần kéo sau thử lại).
  function dangBan() {
    var a = document.activeElement;
    if (a && a.matches && a.matches('input,textarea,select,[contenteditable="true"]')) return true;
    if (DAI_FORM) {
      var k = DAI_FORM.getBoundingClientRect();
      if ((k.bottom > 0 && k.top < window.innerHeight) || DAI_FORM.querySelector('[aria-pressed="true"]')) return true;
    }
    if (document.querySelector('.tvn--mo, dialog[open], .exit-popup.is-open')) return true;
    return doc.style.overflow === 'hidden' || document.body.style.overflow === 'hidden';
  }
  function thoiCho() {
    window.removeEventListener('scroll', khiCuon);
    ['wheel', 'touchmove', 'keydown'].forEach(function (t) { window.removeEventListener(t, ghiCuon); });
  }
  function mo() {
    // Hỏi lại lúc sắp mở: tab khác (hoặc trang cũ lấy lại bằng nút Back) có thể vừa đóng
    if (daHien || daGui() || dangNghi()) { thoiCho(); return; }
    if (dangBan()) return;
    daHien = true; dangMo = true;
    thoiCho();
    truoc = document.activeElement;
    var anh = el.querySelector('img[data-src]');
    if (anh) {
      anh.srcset = anh.getAttribute('data-srcset') || '';
      anh.src = anh.getAttribute('data-src');
      anh.removeAttribute('data-src');
    }
    if (nen) nen.hidden = false;
    el.hidden = false;
    // Giữ chỗ thanh cuộn để trang phía sau không nhảy ngang khi khoá cuộn
    if (window.innerWidth > doc.clientWidth) doc.style.scrollbarGutter = 'stable';
    doc.style.overflow = 'hidden';
    doc.classList.add('bv-invite-open');
    void el.offsetWidth;
    el.classList.add('lmp--in');
    if (nen) nen.classList.add('lmp-nen--in');
    el.focus({ preventScroll: true });
    ls(LUC_HIEN, String(Date.now()));
    ls(LUC_DONG, '0');
    document.addEventListener('keydown', phim);
    document.addEventListener('focusin', giuTam);
    dl('show');
  }

  /* ── Đóng ──────────────────────────────────────────────────────────────── */
  function dong(cach) {
    if (!dangMo) return;
    dangMo = false;
    ls(LUC_DONG, String(Date.now()));
    ls(LUC_HIEN, '0');
    document.removeEventListener('keydown', phim);
    document.removeEventListener('focusin', giuTam);
    el.classList.remove('lmp--in');
    el.hidden = true;
    if (nen) { nen.classList.remove('lmp-nen--in'); nen.hidden = true; }
    doc.style.overflow = '';
    doc.style.scrollbarGutter = '';
    doc.classList.remove('bv-invite-open');
    if (truoc && truoc !== document.body && truoc.isConnected && truoc.focus) truoc.focus({ preventScroll: true });
    else if (document.activeElement && el.contains(document.activeElement)) document.activeElement.blur();
    dl(daGuiOPopup ? 'close_after_submit' : 'dismiss', { close_method: cach });
  }

  /* ── Bàn phím: Esc đóng, Tab đi vòng trong hộp ─────────────────────────── */
  function cacO() {
    return Array.prototype.filter.call(
      el.querySelectorAll('button,a[href],input:not([type="hidden"]),select,textarea,[tabindex]'),
      function (n) { return !n.disabled && n.getAttribute('tabindex') !== '-1' && n.getClientRects().length; });
  }
  function phim(e) {
    if (e.defaultPrevented) return;
    if (e.key === 'Escape') { dong('esc'); return; }
    if (e.key !== 'Tab') return;
    var o = cacO();
    if (!o.length) return;
    var a = document.activeElement, dau = o[0], cuoi = o[o.length - 1];
    if (e.shiftKey && (a === dau || a === el || !el.contains(a))) { e.preventDefault(); cuoi.focus(); }
    else if (!e.shiftKey && (a === cuoi || !el.contains(a))) { e.preventDefault(); dau.focus(); }
  }
  function giuTam(e) { if (!el.contains(e.target)) el.focus({ preventScroll: true }); }

  el.addEventListener('click', function (e) {
    if (e.target.closest('[data-invite="close"]')) dong('x');
  });
  if (nen) nen.addEventListener('click', function () { dong('backdrop'); });

  /* ── Chờ khách kéo trang ───────────────────────────────────────────────── */
  // Không tính lần trang tự nhảy (nhớ vị trí cũ, neo #..., bấm link trong trang, nút lên đầu trang).
  function ghiCuon() { khachCuon = true; }
  function khiCuon() {
    if (Date.now() < choDen) { goc = window.pageYOffset; return; }
    if (!onDinh && !khachCuon) return;
    if (CHO_GIUA ? quaGiua() : Math.abs(window.pageYOffset - goc) >= NGUONG) mo();
  }
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('a[href*="#"], .back-to-top')) choDen = Date.now() + 1500;
  }, true);
  window.addEventListener('scroll', khiCuon, { passive: true });
  ['wheel', 'touchmove', 'keydown'].forEach(function (t) { window.addEventListener(t, ghiCuon, { passive: true }); });
  function sanSang() {
    setTimeout(function () { if (!khachCuon) goc = window.pageYOffset; onDinh = true; }, 300);
  }
  if (document.readyState === 'complete') sanSang();
  else window.addEventListener('load', sanSang);
})();
