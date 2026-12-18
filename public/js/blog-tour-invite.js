/* Lời mời tham quan trường trên trang bài blog (18/12/2026).
 * Không phải popup chắn màn hình: thẻ nhỏ góc phải (máy tính) / tấm dưới đáy, nằm trên thanh gọi (điện thoại).
 * Hiện khi đọc quá nửa bài HOẶC sau 40 giây; tối đa 1 lần / 7 ngày; không hiện nếu đã gửi form,
 * và chờ bảng cookie (.ck) đóng xong. Đóng bằng × / "Để sau" / Esc. Markup nằm sẵn trong HTML (#bpInvite). */
(function () {
  var el = document.getElementById('bpInvite');
  if (!el) return;
  var KEY = 'va_tour_invite', WEEK = 7 * 864e5, shown = false, armed = false;
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function dl(o) { try { (window.dataLayer = window.dataLayer || []).push(o); } catch (e) {} }
  function blocked() {
    if (ls('va_form_submitted')) return true;
    var last = +ls(KEY) || 0;
    return Date.now() - last < WEEK;
  }
  if (blocked()) return;

  // Gửi form trên trang (form tư vấn bên cạnh bài) → không mời nữa
  document.addEventListener('submit', function (e) {
    if (e.target && e.target.classList && e.target.classList.contains('lead-form')) ls('va_form_submitted', '1');
  }, true);

  function cookieOpen() {
    if (/(?:^|; )va_cookie=/.test(document.cookie)) return false;
    var ck = document.querySelector('.ck');
    return !!ck; // bảng cookie chưa trả lời: đang/ sắp hiện
  }

  function show() {
    if (shown || blocked()) return;
    if (cookieOpen()) { setTimeout(show, 2000); return; }
    shown = true;
    el.hidden = false;
    document.documentElement.classList.add('bp-invite-open');
    requestAnimationFrame(function () { el.classList.add('bp-invite--in'); });
    ls(KEY, String(Date.now()));
    dl({ event: 'tour_invite', action: 'show' });
    document.addEventListener('keydown', onKey);
  }
  function hide(action) {
    var hadFocus = el.contains(document.activeElement);
    el.classList.remove('bp-invite--in');
    el.hidden = true;
    document.documentElement.classList.remove('bp-invite-open');
    document.removeEventListener('keydown', onKey);
    if (hadFocus) { var h = document.querySelector('h1'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } }
    dl({ event: 'tour_invite', action: action });
  }
  function onKey(e) { if (e.key === 'Escape') hide('dismiss'); }

  el.addEventListener('click', function (e) {
    var t = e.target.closest('[data-invite]');
    if (!t) return;
    var a = t.getAttribute('data-invite');
    if (a === 'go') { dl({ event: 'tour_invite', action: 'click' }); dl({ event: 'cta_click', cta_text: 'Đặt lịch tham quan', cta_id: 'blog-tour-invite', page: 'blog_post' }); return; }
    hide('dismiss');
  });

  function arm() {
    if (armed) return;
    armed = true;
    var body = document.querySelector('.blog-article__body');
    setTimeout(show, 40000);
    if (!body) return;
    function onScroll() {
      var r = body.getBoundingClientRect();
      if (r.height && (window.innerHeight - r.top) / r.height >= 0.5) { window.removeEventListener('scroll', onScroll); show(); }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
  }
  // Không bao giờ hiện lúc trang mới vẽ: chỉ bắt đầu đếm sau khi trang tải xong + 5 giây.
  if (document.readyState === 'complete') setTimeout(arm, 5000);
  else window.addEventListener('load', function () { setTimeout(arm, 5000); });
})();
