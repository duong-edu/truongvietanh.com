/* Lời mời tham quan trường trên trang bài blog (18/12/2026).
 * Không phải popup chắn màn hình: thẻ navy nhỏ góc phải (máy tính) / tấm dưới đáy, nằm trên thanh gọi (điện thoại).
 * Hiện khi đọc quá nửa bài HOẶC sau 40 giây; tối đa 1 lần / 7 ngày; không hiện nếu đã gửi form,
 * và chờ bảng cookie (.ck) đóng xong. Đóng bằng × / "Để sau" / Esc. Markup nằm sẵn trong HTML (#bvInvite,
 * dựng ở src/lib/bai-viet/khuon-bai.mjs → veLoiMoi). Sửa file này xong phải dựng lại .min.js và tăng ?v=. */
(function () {
  var el = document.getElementById('bvInvite');
  if (!el) return;
  // Trang chủ (19/12/2026): hộp có form, hiện ngay khi khách lướt qua hết phần đầu trang (.wp-hero).
  var HET_DAU = el.getAttribute('data-trigger') === 'het-dau-trang';
  var KEY = 'va_tour_invite', WEEK = 7 * 864e5, shown = false, armed = false, nen = null;
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function dl(o) { try { (window.dataLayer = window.dataLayer || []).push(o); } catch (e) {} }
  // Xem thử: thêm ?xem-loi-moi vào địa chỉ để bỏ qua giới hạn 7 ngày / đã gửi form.
  var XEM_THU = /[?&]xem-loi-moi/.test(location.search);
  function blocked() {
    if (XEM_THU) return false;
    if (ls('va_form_submitted')) return true;
    var last = +ls(KEY) || 0;
    return Date.now() - last < WEEK;
  }
  if (blocked()) return;

  // Gửi form trên trang (form tư vấn bên cạnh bài) → không mời nữa
  document.addEventListener('submit', function (e) {
    if (e.target && e.target.classList && e.target.classList.contains('lead-form')) ls('va_form_submitted', '1');
  }, true);

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.lead-form [data-action="next-step"]');
    if (b) setTimeout(function () { var f = b.closest('.lead-form'); if (f && !f.querySelector('.form-input.error')) ls('va_form_submitted', '1'); }, 300);
  }, true);

  function cookieOpen() {
    if (/(?:^|; )va_cookie=/.test(document.cookie)) return false;
    var ck = document.querySelector('.ck');
    return !!ck; // bảng cookie chưa trả lời: đang/ sắp hiện
  }

  function show() {
    if (shown || blocked()) return;
    if (cookieOpen()) { setTimeout(show, 2000); return; }
    // Đang gõ vào form (form tư vấn bên cạnh bài) thì chờ, không chen ngang
    var ae = document.activeElement;
    if (ae && ae.closest && ae.closest('form')) { setTimeout(show, 4000); return; }
    shown = true;
    if (!nen) { nen = document.createElement('div'); nen.className = 'bv-invite-nen'; nen.addEventListener('click', function () { hide('dismiss'); }); el.parentNode.insertBefore(nen, el); }
    nen.hidden = false;
    el.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    document.documentElement.classList.add('bv-invite-open');
    requestAnimationFrame(function () { el.classList.add('bv-invite--in'); nen.classList.add('bv-invite-nen--in'); el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); });
    ls(KEY, String(Date.now()));
    dl({ event: 'tour_invite', action: 'show' });
    document.addEventListener('keydown', onKey);
  }
  function hide(action) {
    var hadFocus = el.contains(document.activeElement);
    el.classList.remove('bv-invite--in');
    el.hidden = true;
    if (nen) { nen.classList.remove('bv-invite-nen--in'); nen.hidden = true; }
    document.documentElement.style.overflow = '';
    document.documentElement.classList.remove('bv-invite-open');
    document.removeEventListener('keydown', onKey);
    if (hadFocus) { var h = document.querySelector('h1'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } }
    dl({ event: 'tour_invite', action: action });
  }
  function onKey(e) { if (e.key === 'Escape') hide('dismiss'); }

  el.addEventListener('click', function (e) {
    var t = e.target.closest('[data-invite]');
    if (!t) return;
    var a = t.getAttribute('data-invite');
    if (a === 'go') { dl({ event: 'tour_invite', action: 'click' }); dl({ event: 'cta_click', cta_text: 'Đặt lịch tham quan', cta_id: 'tour-invite', page: location.pathname }); return; }
    hide('dismiss');
  });

  function arm() {
    if (armed) return;
    armed = true;
    // Ảnh nhỏ của thẻ chỉ tải khi đã chắc sẽ có lúc mời (không tải cho người đã gửi form / vừa thấy lời mời)
    var img = el.querySelector('img[data-src]');
    if (img) { img.src = img.getAttribute('data-src'); img.removeAttribute('data-src'); }
    var body = document.querySelector('.bv-body') || document.querySelector('.blog-article__body');
    if (HET_DAU) {
      var dau = document.querySelector('.wp-hero') || document.querySelector('main section');
      var hetDau = function () { if (!dau || dau.getBoundingClientRect().bottom <= 0) { window.removeEventListener('scroll', hetDau); show(); } };
      window.addEventListener('scroll', hetDau, { passive: true });
      if (dau && dau.getBoundingClientRect().bottom <= 0) hetDau();
      return;
    }
    setTimeout(show, 40000);
    // Trang không phải bài blog (18/12/2026, cả site): hiện khi khách cuộn tới giữa trang.
    function onScroll() {
      var qua;
      if (body) { var r = body.getBoundingClientRect(); qua = r.height && (window.innerHeight - r.top) / r.height >= 0.5; }
      else { var h = document.documentElement.scrollHeight; qua = h > window.innerHeight * 1.5 && (window.scrollY + window.innerHeight) / h >= 0.5; }
      if (qua) { window.removeEventListener('scroll', onScroll); show(); }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
  }
  // Không bao giờ hiện lúc trang mới vẽ: chỉ bắt đầu đếm sau khi trang tải xong + 5 giây.
  var CHO = HET_DAU ? 800 : 5000;
  if (document.readyState === 'complete') setTimeout(arm, CHO);
  else window.addEventListener('load', function () { setTimeout(arm, CHO); });
})();
