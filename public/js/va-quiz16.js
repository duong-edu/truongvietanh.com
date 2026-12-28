/*!
 * va-quiz16.js — bộ chạy quiz "16 câu hỏi sẵn sàng vào lớp 1".
 * Dùng chung cho truongvietanh.com và truongthaison.com (file giống hệt nhau).
 * Chữ và điều khoản nằm ở src/data/quiz16-*.mjs, trang nhúng vào <script id="q16-config">.
 */
(function () {
  'use strict';

  var STORE_KEY = 'va_quiz16_school_ready_v1';
  var TTL = 30 * 24 * 60 * 60 * 1000;

  /* ---------- Tính kết quả: hàm thuần, kiểm bằng scripts/test-quiz16.mjs ---------- */
  function score(questions, domains, answers) {
    var total = 0, solid = 0, gaps = [], solidList = [];
    var byDomain = domains.map(function (d) { return { key: d.key, id: d.id, name: d.name, sum: 0, max: 0, solid: 0, count: 0 }; });
    questions.forEach(function (q, i) {
      var v = answers[q.code];
      var d = byDomain.filter(function (x) { return q.code.indexOf(x.key) === 0; })[0];
      d.sum += v; d.max += 2; d.count += 1; total += v;
      var item = { code: q.code, index: i + 1, value: v, star: !!q.tryNow };
      if (v === 2) { solid += 1; d.solid += 1; solidList.push(item); }
      else gaps.push(item);
    });
    byDomain.forEach(function (d) { d.pct = Math.round((d.sum / d.max) * 100); });
    gaps.sort(function (a, b) {
      return (a.value - b.value) || ((b.star ? 1 : 0) - (a.star ? 1 : 0)) || (a.index - b.index);
    });
    return { total: total, max: questions.length * 2, solid: solid, gapCount: questions.length - solid, domains: byDomain, gaps: gaps, solidList: solidList };
  }

  if (typeof window === 'undefined') { globalThis.__q16 = { score: score }; return; }
  window.__q16 = { score: score };

  var cfgEl = document.getElementById('q16-config');
  if (!cfgEl) return;
  var CFG = JSON.parse(cfgEl.textContent);
  var S = CFG.site, QS = CFG.questions, N = QS.length;
  var root = document.getElementById('q16');
  var intro = document.getElementById('q16-intro');
  var stage = document.getElementById('q16-stage');

  /* ---------- Lưu tiến độ (không bao giờ lưu tên, số điện thoại, cơ sở) ---------- */
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
      if (!s || s.v !== CFG.version || Date.now() - s.updated > TTL) return null;
      return s;
    } catch (e) { return null; }
  }
  function save() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({
        v: CFG.version, answers: state.answers, cur: state.cur, updated: Date.now(), utm: state.utm, unlocked: state.unlocked
      }));
    } catch (e) {}
  }
  function wipe() { try { localStorage.removeItem(STORE_KEY); } catch (e) {} }

  /* ---------- UTM ---------- */
  var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'pke_mkter'];
  var liveUtm = window.__vaUTM ? window.__vaUTM() : {};
  var saved = load();
  var state = { answers: {}, cur: 0, unlocked: false, utm: null, ref: null, phone: '', note: '' };
  if (saved) { state.answers = saved.answers || {}; state.cur = saved.cur || 0; state.unlocked = !!saved.unlocked; state.utm = saved.utm || null; }

  function realUtm(u) { return u && u.utm_source && u.utm_source !== 'direct'; }
  if (!state.utm && realUtm(liveUtm)) state.utm = pickUtm(liveUtm);
  function pickUtm(u) {
    var o = {};
    UTM_KEYS.forEach(function (k) { if (u && u[k]) o[k] = u[k]; });
    return o;
  }
  // UTM gửi đi: ưu tiên của lần vào này; quay lại không có UTM thì dùng UTM lần đầu đã lưu.
  function utm() {
    if (realUtm(liveUtm)) return pickUtm(liveUtm);
    if (realUtm(state.utm)) return state.utm;
    return pickUtm(liveUtm);
  }
  function withUtm(path, extra) {
    var p = new URLSearchParams();
    var u = utm();
    if (realUtm(u)) UTM_KEYS.forEach(function (k) { if (u[k]) p.set(k, u[k]); });
    Object.keys(extra || {}).forEach(function (k) { p.set(k, extra[k]); });
    var s = p.toString();
    return s ? path + '?' + s : path;
  }

  /* ---------- GTM: tuyệt đối không có dữ liệu cá nhân ---------- */
  function track(event, params) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(Object.assign({ event: event, quiz_id: CFG.quizId }, params || {}));
  }

  /* ---------- Tiện ích DOM ---------- */
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function $(sel) { return stage.querySelector(sel); }
  function on(sel, fn) { stage.querySelectorAll(sel).forEach(function (el) { el.addEventListener('click', function (e) { fn(el, e); }); }); }
  function show(html) {
    intro.hidden = true;
    stage.hidden = false;
    stage.innerHTML = html;
    var h = stage.querySelector('[data-focus]');
    if (h) h.focus({ preventScroll: true });
    var top = root.getBoundingClientRect().top + window.pageYOffset - 70;
    if (window.pageYOffset > top) window.scrollTo(0, Math.max(top, 0));
  }
  function domainOf(code) { return CFG.domains.filter(function (d) { return code.indexOf(d.key) === 0; })[0]; }
  function answeredCount() { return QS.filter(function (q) { return state.answers[q.code] !== undefined; }).length; }
  function result() { return score(QS, CFG.domains, state.answers); }

  /* ---------- Màn mở đầu ---------- */
  function showIntro() {
    stage.hidden = true; stage.innerHTML = ''; intro.hidden = false;
    var resume = document.getElementById('q16-resume');
    var start = document.getElementById('q16-start');
    var n = answeredCount();
    var mid = n > 0 && !state.unlocked;
    resume.hidden = !mid;
    start.hidden = mid;
    if (mid) document.getElementById('q16-resume-text').textContent = 'Bạn đang làm dở ở câu ' + Math.min(state.cur + 1, N) + '/' + N + '.';
  }

  function begin(resume) {
    track('quiz_start', Object.assign({ resume: !!resume }, utm()));
    if (!resume) { state.answers = {}; state.cur = 0; state.unlocked = false; state.ref = null; save(); }
    if (answeredCount() === N) return state.unlocked ? showResult() : showGate();
    showQuestion(state.cur);
  }

  /* ---------- Màn câu hỏi ---------- */
  var timer = null;
  function showQuestion(i) {
    clearTimeout(timer);
    state.cur = i; save();
    var q = QS[i], d = domainOf(q.code), di = CFG.domains.indexOf(d);
    var chosen = state.answers[q.code];
    var firstOfDomain = i > 0 && domainOf(QS[i - 1].code).key !== d.key;

    var segs = CFG.domains.map(function (dm) {
      var list = QS.filter(function (x) { return x.code.indexOf(dm.key) === 0; });
      var start = QS.indexOf(list[0]);
      var fill = Math.max(0, Math.min(1, (i + 1 - start) / list.length));
      return '<span class="q16-seg" style="flex:' + list.length + '"><i style="width:' + (fill * 100) + '%"></i></span>';
    }).join('');

    var opts = q.options.map(function (t, v) {
      return '<button type="button" class="q16-opt" data-v="' + v + '" aria-pressed="' + (chosen === v) + '">' + esc(t) + '</button>';
    }).join('');

    var needNext = !!q.tryNow || chosen !== undefined;
    show(
      '<div class="q16-card">' +
        '<div class="q16-bar" role="progressbar" aria-label="Tiến độ" aria-valuemin="1" aria-valuemax="' + N + '" aria-valuenow="' + (i + 1) + '">' + segs + '</div>' +
        '<p class="q16-meta"><strong>Câu ' + (i + 1) + '/' + N + '</strong><span>' + esc(d.name) + '</span></p>' +
        (firstOfDomain ? '<p class="q16-part">Phần ' + (di + 1) + '/' + CFG.domains.length + ' · ' + esc(d.name) + '</p>' : '') +
        '<h2 class="q16-q" tabindex="-1" data-focus>' + esc(q.q) + '</h2>' +
        (q.tryNow ? '<div class="q16-try"><p class="q16-try-h"><span aria-hidden="true">★</span> Thử ngay với con trong 1 phút</p><p>' + esc(q.tryNow) + '</p></div>' : '') +
        '<div class="q16-opts">' + opts + '</div>' +
        '<div class="q16-nav">' +
          (i > 0 ? '<button type="button" class="q16-link" id="q16-back">← Quay lại</button>' : '<span></span>') +
          (needNext ? '<button type="button" class="q16-btn" id="q16-next"' + (chosen === undefined ? ' disabled' : '') + '>' + (i === N - 1 ? 'Xem kết quả →' : 'Câu tiếp →') + '</button>' : '') +
        '</div>' +
      '</div>'
    );

    function next() {
      clearTimeout(timer);
      if (i + 1 < N) return showQuestion(i + 1);
      var r = result();
      var p = { solid_count: r.solid, total_raw: r.total, gap_count: r.gapCount };
      r.domains.forEach(function (x) { p['pct_' + x.id] = x.pct; });
      track('quiz_complete', p);
      return state.unlocked ? showResult() : showGate();
    }

    on('.q16-opt', function (el) {
      var v = Number(el.getAttribute('data-v'));
      state.answers[q.code] = v; save();
      stage.querySelectorAll('.q16-opt').forEach(function (b) { b.setAttribute('aria-pressed', String(b === el)); });
      track('quiz_answer', { question_id: q.code, question_index: i + 1, domain: d.id, answer_value: v, is_star: !!q.tryNow });
      var nb = $('#q16-next');
      if (nb) nb.disabled = false;
      clearTimeout(timer);
      if (!q.tryNow) timer = setTimeout(next, 300);
    });
    on('#q16-next', next);
    on('#q16-back', function () { showQuestion(i - 1); });
  }

  /* ---------- Biểu đồ 4 lĩnh vực ---------- */
  function chart(r) {
    return '<ul class="q16-chart">' + r.domains.map(function (d) {
      var label = d.name + ': ' + d.pct + '%, đã vững ' + d.solid + '/' + d.count + ' năng lực';
      return '<li><div class="q16-chart-h"><span>' + esc(d.name) + '</span><strong>' + d.pct + '%</strong></div>' +
        '<div class="q16-track" role="img" aria-label="' + esc(label) + '"><i style="width:' + d.pct + '%"></i></div>' +
        '<p>đã vững ' + d.solid + '/' + d.count + ' năng lực</p></li>';
    }).join('') + '</ul>';
  }
  function headline(r) {
    return r.gapCount === 0
      ? 'Con đã vững cả ' + N + '/' + N + ' năng lực.'
      : 'Con đã vững ' + r.solid + '/' + N + ' năng lực. Có ' + r.gapCount + ' năng lực con đang cần thêm thời gian.';
  }

  /* ---------- Cổng thu thông tin ---------- */
  function options(list, placeholder) {
    return '<option value="" disabled selected>' + placeholder + '</option>' + list.map(function (o) {
      return '<option value="' + esc(o[0]) + '">' + esc(o[1]) + '</option>';
    }).join('');
  }

  function showGate() {
    var r = result();
    var locked = r.domains.filter(function (d) { return d.count > d.solid; }).map(function (d) {
      return '<li><span>' + esc(d.name) + ' · ' + (d.count - d.solid) + ' năng lực đang tập</span><span class="q16-blur" aria-hidden="true"></span><span aria-hidden="true">🔒</span></li>';
    }).join('');
    var campus = S.fixedCampus ? '' :
      '<label>Cơ sở muốn học<select name="campus" required>' + options(S.campuses.map(function (c) { return [c.value || c.code, c.label]; }), 'Chọn cơ sở') + '</select></label>';

    show(
      '<div class="q16-card">' +
        '<h2 class="q16-h2" tabindex="-1" data-focus>' + esc(headline(r)) + '</h2>' +
        chart(r) +
        (locked ? '<ul class="q16-locked">' + locked + '</ul>' : '') +
        '<p class="q16-invite">' + esc(S.gateInvite) + '</p>' +
        '<form class="q16-form" id="q16-form" novalidate data-form-bg="light">' +
          '<h3>Xem kết quả đầy đủ và nhận bản PDF 16 câu</h3>' +
          '<label>Họ tên phụ huynh<input type="text" name="parent_name" autocomplete="name" required></label>' +
          '<label>Số điện thoại / Zalo<input type="tel" name="phone" autocomplete="tel" inputmode="tel" required></label>' +
          '<label>Năm sinh của con<select name="birth_year" required>' + options(S.birthYears.map(function (y) { return [y, y]; }), 'Chọn năm sinh') + '</select></label>' +
          campus +
          '<label>Khoá quan tâm<select name="course" required>' + options(S.courses.map(function (c) { return [c, c]; }), 'Chọn khoá') + '</select></label>' +
          '<input type="text" name="website" class="q16-hp" tabindex="-1" autocomplete="off" aria-hidden="true">' +
          '<label class="q16-consent"><input type="checkbox" name="consent" required><span>' + esc(S.consent) + ' <a href="' + esc(S.privacy) + '" target="_blank" rel="noopener">Chính sách bảo mật</a> ' + esc(S.consentAfter) + '</span></label>' +
          '<p class="q16-err" id="q16-err" role="alert" hidden></p>' +
          '<button type="submit" class="q16-btn q16-btn-lg" id="q16-submit">Xem kết quả đầy đủ →</button>' +
          '<p class="q16-note">' + esc(S.gateNote) + '</p>' +
        '</form>' +
      '</div>'
    );
    $('#q16-form').addEventListener('submit', submit);
  }

  function buildNote(r, course, campusLabel, birth) {
    var byCode = {};
    QS.forEach(function (q) { byCode[q.code] = q; });
    var priority = r.gaps.slice(0, 5).map(function (g) { return g.code + ' (' + byCode[g.code].short.toLowerCase() + ') ' + g.value; }).join(' · ');
    var pct = r.domains.map(function (d) { return d.key + ' ' + d.pct + '%'; }).join(' · ');
    var raw = r.domains.map(function (d) { return d.key + ' ' + d.sum + '/' + d.max; }).join(' · ');
    return [
      'Quiz 16 câu School Ready: vững ' + r.solid + '/' + N + ' (' + r.total + '/' + r.max + ').',
      pct + '.',
      'Ưu tiên tư vấn: ' + (priority || 'không có, con vững cả 16'),
      'Khoá quan tâm: ' + course + ' · Cơ sở: ' + campusLabel,
      'Năm sinh của con: ' + birth,
      'Lĩnh vực (tổng thô): ' + raw,
      'Câu đang tập: ' + (r.gaps.map(function (g) { return g.code + ':' + g.value; }).join(',') || 'không'),
      'Toàn bộ câu trả lời: ' + QS.map(function (q) { return q.code + ':' + state.answers[q.code]; }).join(','),
      'Tag: School Ready, Quiz16 · Đã tick đồng ý liên hệ tư vấn.'
    ].join('\n');
  }

  function submit(e) {
    e.preventDefault();
    var form = e.target, btn = $('#q16-submit'), err = $('#q16-err');
    err.hidden = true;
    function fail(msg, el) { err.textContent = msg; err.hidden = false; if (el) el.focus(); }

    var name = form.parent_name.value.trim();
    if (!name) return fail('Bạn cho trường biết họ tên phụ huynh nhé.', form.parent_name);
    var phone = (form.phone.value || '').replace(/[\s\-.()]/g, '').replace(/^\+?84/, '0');
    if (!/^0[35789][0-9]{8}$/.test(phone)) return fail('Số điện thoại chưa đúng. Bạn nhập số di động Việt Nam 10 số (ví dụ 0912 345 678).', form.phone);
    if (!form.birth_year.value) return fail('Bạn chọn năm sinh của con nhé.', form.birth_year);
    var campus = S.fixedCampus;
    if (!campus) {
      if (!form.campus.value) return fail('Bạn chọn cơ sở muốn học nhé.', form.campus);
      campus = S.campuses.filter(function (c) { return (c.value || c.code) === form.campus.value; })[0];
    }
    if (!form.course.value) return fail('Bạn chọn khoá quan tâm nhé.', form.course);
    if (!form.consent.checked) return fail('Bạn tick ô đồng ý để trường được phép liên hệ nhé.', form.consent);
    // Bẫy bot: ô ẩn có chữ thì không gửi gì.
    if (form.website.value) return;

    var r = result();
    var course = form.course.value, birth = form.birth_year.value;
    var note = buildNote(r, course, campus.code || campus.label, birth);
    var u = utm();
    var payload = Object.assign({
      fullName: name,
      phone: phone,
      school_level: 'mam-non',
      grade: '5-tuoi',
      source: S.funnel,
      funnel_code: S.funnel,
      co_so_ma: campus.code || '',
      note: note,
      tags: ['School Ready', 'Quiz16'],
      consent: true,
      submitted_at: new Date().toISOString()
    }, liveUtm, u, { page_url: location.href });

    btn.disabled = true;
    var label = btn.textContent;
    btn.textContent = 'Đang gửi…';

    post(payload).then(function (res) {
      state.unlocked = true; state.phone = phone; state.note = note;
      state.ref = res && res.results && res.results.pancake ? res.results.pancake.ref || null : null;
      save();
      var p = { form_name: 'quiz_school_ready', campus_code: campus.code || 'chua_chon', course_interest: course, child_birth_year: birth, solid_count: r.solid };
      track('lead_submit', p);
      track('form_submit', p);
      showResult(S.success);
    }).catch(function () {
      btn.disabled = false;
      btn.textContent = label;
      err.innerHTML = 'Chưa gửi được. Bạn thử lại, hoặc <a href="' + esc(S.zaloUrl) + '" target="_blank" rel="noopener">nhắn Zalo cho trường</a> / gọi <a href="tel:' + S.hotline.replace(/\s/g, '') + '">' + esc(S.hotline) + '</a>.';
      err.hidden = false;
    });
  }

  // Worker trả 200 cả khi CRM từ chối → phải đọc thêm kết quả Pancake, nếu lỗi thì báo cho phụ huynh.
  function post(payload) {
    return fetch(S.api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (j) {
        var pk = j && j.results && j.results.pancake;
        if (!j || j.success === false || (pk && (pk.error || pk.skipped))) throw new Error('crm');
        return j;
      });
  }

  /* ---------- Kết quả đầy đủ ---------- */
  var details = null;
  function showResult(notice) {
    if (details) return renderResult(notice);
    show('<div class="q16-card"><p tabindex="-1" data-focus>Đang mở kết quả…</p></div>');
    fetch(CFG.detailUrl).then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
      .then(function (d) { details = d; renderResult(notice); })
      .catch(function () {
        show('<div class="q16-card"><p tabindex="-1" data-focus>Chưa tải được phần gợi ý. Bạn xem lại mạng rồi bấm thử lại.</p><button type="button" class="q16-btn" id="q16-retry">Thử lại</button></div>');
        on('#q16-retry', function () { showResult(notice); });
      });
  }

  function renderResult(notice) {
    var r = result();
    var byCode = {};
    QS.forEach(function (q) { byCode[q.code] = q; });
    var msg = CFG.messages.filter(function (m) { return r.solid >= m.min; })[0].text;

    function card(g) {
      var q = byCode[g.code], d = details[g.code];
      return '<article class="q16-gap">' +
        '<p class="q16-tag">' + esc(domainOf(g.code).name) + ' · Câu ' + g.index + (g.star ? ' ★' : '') + '</p>' +
        '<h4>' + esc(q.q) + '</h4>' +
        '<p><strong>Bạn thấy:</strong> ' + esc(q.options[g.value]) + '</p>' +
        '<p><strong>Ở lớp 1:</strong> ' + esc(d.grade1) + '</p>' +
        '<p class="q16-action"><strong>Việc làm ngay tuần này:</strong> ' + esc(d.action) + '</p>' +
      '</article>';
    }

    var top = r.gaps.slice(0, 5), rest = r.gaps.slice(5);
    var gapsHtml = r.gapCount === 0
      ? '<p class="q16-full">' + esc(S.fullScore) + '</p>'
      : '<h3 class="q16-h3">Những năng lực con đang tập</h3>' + top.map(card).join('') +
        (rest.length ? '<details class="q16-more"><summary>Xem thêm ' + rest.length + ' năng lực con đang tập</summary>' + rest.map(card).join('') + '</details>' : '');
    var solidHtml = r.solid
      ? '<details class="q16-more"><summary>Xem ' + r.solid + ' năng lực con đã vững</summary><ul>' + r.solidList.map(function (s) { return '<li>' + esc(byCode[s.code].short) + '</li>'; }).join('') + '</ul></details>'
      : '';

    var cta = S.options.map(function (o) {
      return '<article class="q16-opt-card"><h4>' + esc(o.title) + '</h4><ul>' + o.points.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>' +
        '<button type="button" class="q16-btn" data-cta="' + o.id + '">' + esc(o.button) + '</button></article>';
    }).join('');

    var fee = S.feeLine + (S.openingDate ? ' Ngày khai giảng khoá thứ Bảy: ' + S.openingDate + '.' : '');

    show(
      '<div class="q16-card">' +
        (notice ? '<p class="q16-ok" role="status">' + esc(notice) + '</p>' : '') +
        '<h2 class="q16-h2" tabindex="-1" data-focus>' + esc(headline(r)) + '</h2>' +
        '<p>' + esc(msg) + '</p>' +
        '<p class="q16-note">' + esc(DISCLAIMER()) + '</p>' +
        chart(r) +
        gapsHtml + solidHtml +
        '<div class="q16-cta">' +
          (r.gapCount ? '<p class="q16-cta-intro">' + esc(S.ctaIntro) + '</p>' : '') +
          '<div class="q16-opt-grid">' + cta + '</div>' +
          (fee ? '<p class="q16-note">' + esc(fee) + '</p>' : '') +
          '<div id="q16-choice" role="status"></div>' +
        '</div>' +
        '<div class="q16-contact">' +
          '<p>' + esc(S.callbackLine) + '</p>' +
          '<a class="q16-btn" data-cta="zalo_oa" href="' + esc(S.zaloUrl) + '" target="_blank" rel="noopener">' + esc(S.zaloLabel) + '</a>' +
          '<p class="q16-note">' + esc(S.contactLine) + '</p>' +
          (S.pdfUrl ? '<a class="q16-btn q16-btn-ghost" data-cta="pdf_download" href="' + esc(S.pdfUrl) + '" download>Tải PDF 16 câu hỏi</a>' : '') +
          '<button type="button" class="q16-btn q16-btn-ghost" data-cta="share" id="q16-share">Chia sẻ cho bạn bè có con sắp vào lớp 1</button>' +
          '<p class="q16-note" id="q16-share-msg" role="status"></p>' +
          '<p><button type="button" class="q16-link" data-cta="retake" id="q16-retake">Làm lại từ đầu</button></p>' +
          (S.landing ? '<p><a data-cta="to_landing" href="' + esc(withUtm(S.landing, { src: 'quiz16' })) + '">Tìm hiểu chương trình School Ready →</a></p>' : '') +
        '</div>' +
      '</div>'
    );

    on('[data-cta]', function (el) {
      var id = el.getAttribute('data-cta');
      track('cta_click', { cta_id: id, solid_count: r.solid });
      if (id === 'option_a' || id === 'option_b') choose(id);
      if (id === 'share') share();
      if (id === 'retake') { wipe(); state.answers = {}; state.cur = 0; state.unlocked = false; state.ref = null; showIntro(); }
    });
  }
  function DISCLAIMER() { return CFG.disclaimer; }

  // Gửi bổ sung lựa chọn A/B. Sau khi tải lại trang thì không còn số điện thoại (cố ý không lưu)
  // → hỏi lại đúng một ô số.
  function choose(id) {
    var opt = S.options.filter(function (o) { return o.id === id; })[0];
    var box = $('#q16-choice');
    function send() {
      if (state.choosing === id) return; // bấm đúp cùng một lựa chọn: chỉ ghi một lần
      state.choosing = id;
      box.innerHTML = '<p>Đang ghi nhận…</p>';
      post({
        step: 'quiz_choice', phone: state.phone, choice: opt.choice, ref: state.ref, note: state.note,
        source: S.funnel, funnel_code: S.funnel, page_url: location.href
      }).then(function () {
        if (state.choosing !== id) return; // đã đổi sang lựa chọn khác: chờ kết quả của lựa chọn đó
        state.choosing = null;
        box.innerHTML = '<p class="q16-ok">' + esc(S.choiceDone) + '</p>';
      }).catch(function () {
        if (state.choosing !== id) return;
        state.choosing = null;
        box.innerHTML = '<p class="q16-err">Chưa ghi nhận được. Bạn bấm lại, hoặc <a href="' + esc(S.zaloUrl) + '" target="_blank" rel="noopener">nhắn Zalo</a> / gọi ' + esc(S.hotline) + '.</p>';
      });
    }
    if (state.phone) return send();
    box.innerHTML = '<form class="q16-form" novalidate><label>Nhập lại số điện thoại để trường ghi nhận đúng bạn<input type="tel" inputmode="tel" autocomplete="tel" name="phone"></label><p class="q16-err" hidden></p><button type="submit" class="q16-btn">Gửi lựa chọn</button></form>';
    box.querySelector('form').addEventListener('submit', function (e) {
      e.preventDefault();
      var phone = (e.target.phone.value || '').replace(/[\s\-.()]/g, '').replace(/^\+?84/, '0');
      if (!/^0[35789][0-9]{8}$/.test(phone)) {
        var p = box.querySelector('.q16-err'); p.textContent = 'Số điện thoại chưa đúng.'; p.hidden = false; return;
      }
      state.phone = phone;
      send();
    });
  }

  // Link chia sẻ chỉ có UTM cố định — không bao giờ mang kết quả hay dữ liệu cá nhân.
  function share() {
    var url = S.origin + S.path + '?utm_source=share&utm_medium=referral&utm_campaign=schoolready';
    var msg = $('#q16-share-msg');
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
      navigator.share({ title: document.title, text: S.shareText, url: url }).catch(function () {});
      return;
    }
    var done = function () { msg.textContent = 'Đã sao chép đường dẫn. Bạn dán vào Zalo để gửi bạn bè nhé.'; };
    var manual = function () { msg.textContent = url; };
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, manual); else manual();
  }

  /* ---------- Khởi động ---------- */
  document.getElementById('q16-start').addEventListener('click', function () { begin(false); });
  document.getElementById('q16-continue').addEventListener('click', function () { begin(true); });
  document.getElementById('q16-restart').addEventListener('click', function () { wipe(); begin(false); });
  document.querySelectorAll('a[data-q16-landing]').forEach(function (a) { a.setAttribute('href', withUtm(S.landing, { src: 'quiz16' })); });
  root.setAttribute('data-ready', '1');
  if (state.unlocked && answeredCount() === N) showResult(); else showIntro();
})();
