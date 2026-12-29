/* va-track.js — First-party zero-PII behavioral telemetry for truongvietanh.com
 * Collects: traffic attribution (UTM + referrer), session user flow, 50x100 click/hover
 * heatmap grids, responsive-safe element stats, section dwell time, and non-PII form funnel.
 * NEVER records keystrokes or input values. Zero forced reflow on load. */
(function (w, d) {
  if (w.__vaTrack) return;
  w.__vaTrack = 1;

  var nav = w.navigator || {};
  var ua = nav.userAgent || '';
  if (!w.__vaTrackForce) {
    if (nav.webdriver || /bot|crawl|spider|slurp|lighthouse|pagespeed|gtmetrix|headless|pingdom|uptime/i.test(ua)) {
      return;
    }
  }

  function randHex(bytes) {
    var arr = new Uint8Array(bytes);
    if (w.crypto && w.crypto.getRandomValues) {
      w.crypto.getRandomValues(arr);
    } else {
      for (var i = 0; i < bytes; i++) arr[i] = Math.floor(Math.random() * 256);
    }
    var out = '';
    for (var j = 0; j < arr.length; j++) out += (arr[j] + 256).toString(16).slice(1);
    return out;
  }

  function normPath(p) {
    var s = String(p || '/').split('?')[0].split('#')[0].trim().toLowerCase();
    if (!s.startsWith('/')) s = '/' + s;
    if (s.length > 1) s = s.replace(/\/+$/, '');
    return s.slice(0, 180) || '/';
  }

  function extRefHost() {
    try {
      if (!d.referrer) return 'direct';
      var u = new URL(d.referrer);
      var h = (u.hostname || '').toLowerCase().replace(/^www\./, '');
      var cur = (w.location.hostname || '').toLowerCase().replace(/^www\./, '');
      if (!h || h === cur) return 'direct';
      return h.slice(0, 80);
    } catch (_) {
      return 'direct';
    }
  }

  function deviceType() {
    var vw = w.innerWidth || 1024;
    if (vw < 768) return 'm';
    if (vw < 1024) return 't';
    return 'd';
  }

  function safeStorage(store, op, key, val) {
    try {
      if (op === 'get') return store.getItem(key);
      if (op === 'set') store.setItem(key, val);
    } catch (_) {}
    return null;
  }

  function clamp(n, lo, hi) {
    return n < lo ? lo : n > hi ? hi : n;
  }

  function cssPart(el) {
    if (!el || el.nodeType !== 1) return '';
    var tag = el.tagName.toLowerCase();
    if (el.id && /^[a-zA-Z][\w-]{0,40}$/.test(el.id)) return tag + '#' + el.id;
    var trk = el.getAttribute && el.getAttribute('data-track');
    if (trk) return tag + '[data-track="' + trk.slice(0, 32).replace(/"/g, '') + '"]';
    if ((tag === 'input' || tag === 'select' || tag === 'textarea') && el.name) {
      return tag + '[name="' + String(el.name).slice(0, 24).replace(/"/g, '') + '"]';
    }
    var cls = '';
    if (typeof el.className === 'string' && el.className.trim()) {
      var parts = el.className.trim().split(/\s+/).filter(function (c) {
        return c && !c.startsWith('astro-') && !c.startsWith('is-') && c.length <= 28;
      });
      if (parts.length) cls = '.' + parts.slice(0, 2).join('.');
    }
    return tag + cls;
  }

  function stableSelector(el) {
    var segs = [];
    var cur = el;
    var depth = 0;
    while (cur && cur.nodeType === 1 && depth < 4) {
      var tag = cur.tagName.toLowerCase();
      if (tag === 'html' || tag === 'body') break;
      var p = cssPart(cur);
      if (p.indexOf('#') !== -1) {
        segs.unshift(p);
        break;
      }
      if (cur.parentElement && depth < 2) {
        var sibs = cur.parentElement.children;
        var idx = 0;
        var same = 0;
        for (var i = 0; i < sibs.length; i++) {
          if (sibs[i].tagName === cur.tagName) {
            same++;
            if (sibs[i] === cur) idx = same;
          }
        }
        if (same > 1 && idx > 0) p += ':nth-of-type(' + idx + ')';
      }
      segs.unshift(p);
      cur = cur.parentElement;
      depth++;
    }
    return segs.join(' > ').slice(0, 140) || 'unknown';
  }

  // Strictly NEVER read .value of inputs/textareas/selects
  function safeLabel(el) {
    if (!el || el.nodeType !== 1) return '';
    var tag = el.tagName.toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') {
      var nm = el.getAttribute('name') || el.getAttribute('type') || tag;
      return ('field:' + nm).slice(0, 48);
    }
    var txt = (el.getAttribute('aria-label') || el.getAttribute('title') || el.textContent || '')
      .replace(/\s+/g, ' ')
      .trim();
    // Strip anything resembling email or phone number just in case
    if (/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(txt)) return 'email_link';
    if (/\b0\d{8,10}\b/.test(txt) && txt.length > 24) txt = txt.replace(/\b0\d{8,10}\b/g, '[tel]');
    return txt.slice(0, 60);
  }

  function start() {
    var now = Date.now();
    var path = normPath(w.location.pathname);
    var vid = safeStorage(w.localStorage, 'get', 'va_t_vid');
    if (!vid || !/^[a-f0-9]{16}$/.test(vid)) {
      vid = randHex(8);
      safeStorage(w.localStorage, 'set', 'va_t_vid', vid);
    }

    var sid = safeStorage(w.sessionStorage, 'get', 'va_t_sid');
    var lastTs = parseInt(safeStorage(w.sessionStorage, 'get', 'va_t_ts') || '0', 10);
    var step = parseInt(safeStorage(w.sessionStorage, 'get', 'va_t_step') || '0', 10);
    var prevPath = safeStorage(w.sessionStorage, 'get', 'va_t_prev') || '';

    if (!sid || !/^[a-f0-9]{16}$/.test(sid) || (lastTs && now - lastTs > 1800000)) {
      sid = randHex(8);
      step = 0;
      prevPath = '';
      safeStorage(w.sessionStorage, 'set', 'va_t_sid', sid);
    }
    step += 1;
    safeStorage(w.sessionStorage, 'set', 'va_t_step', String(step));
    safeStorage(w.sessionStorage, 'set', 'va_t_prev', path);
    safeStorage(w.sessionStorage, 'set', 'va_t_ts', String(now));

    var fromPath = prevPath && prevPath !== path ? normPath(prevPath) : '';
    var ref = step === 1 ? extRefHost() : 'internal';
    var utm = typeof w.__vaUTM === 'function' ? (w.__vaUTM() || {}) : {};
    var dev = deviceType();

    // State accumulators (flushed as deltas)
    var pvSent = false;
    var activeSince = d.visibilityState === 'hidden' ? 0 : Date.now();
    var dwellBuf = 0;
    var maxScroll = 0;
    var clickDelta = 0;
    var rageDelta = 0;
    var deadDelta = 0;
    var daTinh = Number(safeStorage(w.sessionStorage, 'get', 'va_t_conv') || 0);
    var converted = /\/cam-on$/.test(path) && Date.now() - daTinh > 120000 ? 1 : 0;
    var convFunnel = converted ? 'thank_you_page' : '';

    var gridMap = Object.create(null); // "kind:gx:gy" -> count
    var elMap = Object.create(null);   // "kind|selector" -> { k, s, l, c, ms, rx, ry }
    var focusedFields = Object.create(null);
    var recentClicks = [];
    var moveCells = 0;
    var lastMoveTs = 0;
    var lastMoveX = -999;
    var lastMoveY = -999;
    var lastScrollTs = 0;
    var secVisible = Object.create(null); // selector -> { t0, label }

    function addGrid(kind, gx, gy) {
      var key = kind + ':' + gx + ':' + gy;
      gridMap[key] = (gridMap[key] || 0) + 1;
    }

    function addEl(kind, sel, label, ms, rx, ry) {
      var key = kind + '|' + sel;
      var cur = elMap[key];
      if (!cur) {
        if (Object.keys(elMap).length >= 60) return;
        cur = elMap[key] = { k: kind, s: sel, l: label || '', c: 0, ms: 0, rx: 0, ry: 0 };
      }
      cur.c += 1;
      cur.ms += ms || 0;
      cur.rx += rx || 0;
      cur.ry += ry || 0;
    }

    function updateScroll() {
      var docEl = d.documentElement;
      var docH = Math.max(docEl.scrollHeight || 0, d.body ? d.body.scrollHeight : 0, w.innerHeight || 1);
      var y = (w.scrollY || w.pageYOffset || 0) + (w.innerHeight || 0);
      var pct = clamp(Math.round((y / docH) * 100), 0, 100);
      if (pct > maxScroll) maxScroll = pct;
    }

    // 1. Click + Rage Click + Dead Click (passive, zero load-time layout reads)
    d.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || t.nodeType !== 1) return;
      var ts = Date.now();
      // Chỉ chụp toạ độ ngay lúc bấm; mọi phép đọc bố cục (scrollHeight, getBoundingClientRect,
      // getComputedStyle) dời sang sau khung vẽ kế tiếp để không kéo dài INP.
      var cx = e.clientX || 0;
      var cy = e.clientY || 0;
      var px = e.pageX || 0;
      var py = e.pageY || 0;
      var lh = t.closest('a[href^="tel:"]') ? 'goi-hung'
        : t.closest('a[href*="zalo.me"]') ? 'zalo-hung'
        : t.closest('a[href*="m.me/"]') ? 'mess-hung'
        : t.closest('[data-track="tvn-mo"]') ? 'so-hung'
        : t.closest('[data-track^="leo-"]') ? 'leo-hung' : '';
      var interactive = t.closest('a,button,summary,input,select,textarea,label,[role="button"],[role="tab"],[tabindex],video,iframe,[data-track]');

      var ghiClick = function () {
        safeStorage(w.sessionStorage, 'set', 'va_t_ts', String(ts));

        var docW = Math.max(d.documentElement.scrollWidth || 0, w.innerWidth || 1);
        var docH = Math.max(d.documentElement.scrollHeight || 0, d.body ? d.body.scrollHeight : 0, w.innerHeight || 1);
        var gx = clamp(Math.floor((px / docW) * 50), 0, 49);
        var gy = clamp(Math.floor((py / docH) * 100), 0, 99);

        var target = interactive || t;
        var sel = stableSelector(target);
        var lbl = safeLabel(target);

        // Liên hệ ngoài form (gọi, Zalo, Messenger, ảnh tư vấn viên, chú sư tử): ghi riêng kèm nguồn quảng cáo.
        if (lh) {
          var nguon = [utm.utm_source, utm.utm_medium, utm.utm_campaign].map(function (x) { return String(x || '').slice(0, 30); }).join('/');
          addEl('form_contact', 'contact:' + lh + '|' + nguon, lh, 0, 500, 500);
          flush(false);
        }

        var rx = 500;
        var ry = 500;
        try {
          var r = target.getBoundingClientRect();
          if (r.width > 0 && r.height > 0) {
            rx = clamp(Math.round(((cx - r.left) / r.width) * 1000), 0, 1000);
            ry = clamp(Math.round(((cy - r.top) / r.height) * 1000), 0, 1000);
          }
        } catch (_) {}

        clickDelta += 1;
        addGrid('c', gx, gy);
        addEl('click', sel, lbl, 0, rx, ry);

        // Rage click detection (>= 3 clicks within 1s and 40px radius)
        recentClicks.push({ t: ts, x: cx, y: cy });
        if (recentClicks.length > 6) recentClicks.shift();
        var near = 0;
        for (var i = recentClicks.length - 1; i >= 0; i--) {
          var rc = recentClicks[i];
          if (ts - rc.t > 1000) break;
          var dx = cx - rc.x;
          var dy = cy - rc.y;
          if (dx * dx + dy * dy <= 1600) near++;
        }
        if (near === 3) {
          rageDelta += 1;
          addGrid('r', gx, gy);
          addEl('rage', sel, lbl, 0, rx, ry);
        }

        // Dead click detection (non-interactive target without pointer cursor)
        if (!interactive) {
          var curStyle = '';
          try { curStyle = w.getComputedStyle(t).cursor || ''; } catch (_) {}
          if (curStyle !== 'pointer') {
            deadDelta += 1;
            addGrid('d', gx, gy);
            addEl('dead', sel, lbl, 0, rx, ry);
          }
        }
      };

      // Bấm sư tử rồi mới để lại thông tin thì lead mang dấu leo-hung (va-utm.js gửi kèm): ghi ngay, chỉ là một lần ghi bộ nhớ.
      if (lh === 'leo-hung') safeStorage(w.sessionStorage, 'set', 'va_dau', lh);

      // Chờ khung vẽ kế tiếp rồi mới đọc bố cục. Trang đang rời đi thì ghi luôn kẻo mất.
      var xong = false;
      var chay = function () { if (xong) return; xong = true; ghiClick(); };
      if (typeof w.requestAnimationFrame === 'function') {
        w.requestAnimationFrame(function () { w.setTimeout(chay, 0); });
        w.setTimeout(chay, 300);
      } else {
        w.setTimeout(chay, 0);
      }
    }, { passive: true, capture: true });

    // 2. Throttled Desktop Mouse Move / Hover Attention Heatmap (bucketed in browser)
    var finePtr = false;
    try { finePtr = w.matchMedia && w.matchMedia('(pointer: fine)').matches; } catch (_) {}
    if (dev === 'd' && finePtr) {
      d.addEventListener('pointermove', function (e) {
        if (e.pointerType && e.pointerType !== 'mouse') return;
        var ts = Date.now();
        if (ts - lastMoveTs < 250) return;
        var dx = (e.clientX || 0) - lastMoveX;
        var dy = (e.clientY || 0) - lastMoveY;
        if (dx * dx + dy * dy < 144) return; // >= 12px movement
        lastMoveTs = ts;
        lastMoveX = e.clientX || 0;
        lastMoveY = e.clientY || 0;
        if (moveCells >= 120) return;
        var docW = Math.max(d.documentElement.scrollWidth || 0, w.innerWidth || 1);
        var docH = Math.max(d.documentElement.scrollHeight || 0, d.body ? d.body.scrollHeight : 0, w.innerHeight || 1);
        var gx = clamp(Math.floor(((e.pageX || 0) / docW) * 50), 0, 49);
        var gy = clamp(Math.floor(((e.pageY || 0) / docH) * 100), 0, 99);
        var key = 'm:' + gx + ':' + gy;
        if (!gridMap[key]) moveCells++;
        gridMap[key] = (gridMap[key] || 0) + 1;
      }, { passive: true });
    }

    // 3. Throttled Scroll Depth
    w.addEventListener('scroll', function () {
      var ts = Date.now();
      if (ts - lastScrollTs < 250) return;
      lastScrollTs = ts;
      updateScroll();
    }, { passive: true });

    // 4. Section Dwell Time via IntersectionObserver (zero forced reflow)
    if (typeof w.IntersectionObserver === 'function') {
      var secs = d.querySelectorAll('main > section, section[id], footer');
      if (secs.length) {
        var secLimit = Math.min(secs.length, 24);
        var io = new w.IntersectionObserver(function (entries) {
          var ts = Date.now();
          for (var i = 0; i < entries.length; i++) {
            var en = entries[i];
            var sel = en.target.getAttribute('data-va-sec');
            if (!sel) continue;
            if (en.isIntersecting) {
              if (!secVisible[sel]) {
                var h = en.target.querySelector('h1,h2,h3');
                secVisible[sel] = { t0: ts, label: h ? safeLabel(h) : sel };
              }
            } else if (secVisible[sel]) {
              var dt = clamp(ts - secVisible[sel].t0, 0, 600000);
              if (dt >= 400) addEl('section', sel, secVisible[sel].label, dt, 500, 500);
              delete secVisible[sel];
            }
          }
        }, { threshold: 0.35 });

        for (var k = 0; k < secLimit; k++) {
          var sEl = secs[k];
          var sSel = stableSelector(sEl);
          sEl.setAttribute('data-va-sec', sSel);
          io.observe(sEl);
        }
      }
    }

    // 5. Non-PII Form Funnel Telemetry (focus + dataLayer lead steps, NEVER keystrokes or values)
    d.addEventListener('focusin', function (e) {
      var t = e.target;
      if (!t || !t.matches || !t.matches('input,textarea,select')) return;
      if (t.type === 'hidden') return;
      var form = t.closest('form');
      var fSel = (form ? stableSelector(form) : 'form') + ' ' + cssPart(t);
      if (focusedFields[fSel]) return;
      focusedFields[fSel] = 1;
      addEl('form_focus', fSel.slice(0, 140), safeLabel(t), 0, 500, 500);
    }, { passive: true });

    d.addEventListener('invalid', function (e) {
      var t = e.target;
      if (!t || !t.matches || !t.matches('input,textarea,select')) return;
      var form = t.closest('form');
      var fSel = (form ? stableSelector(form) : 'form') + ' ' + cssPart(t);
      addEl('form_err', fSel.slice(0, 140), safeLabel(t), 0, 500, 500);
    }, { passive: true, capture: true });

    // Hook dataLayer.push non-destructively to catch lead funnel events
    function inspectDlEvent(item) {
      if (!item || typeof item !== 'object') return;
      var ev = String(item.event || '');
      if (ev === 'partial_capture' || ev === 'lead_step1') {
        var fc1 = String(item.funnel_code || item.form_id || 'lead_form').slice(0, 60);
        addEl('form_step1', 'funnel:' + fc1, fc1, 0, 500, 500);
      } else if (ev === 'form_submit' || ev === 'generate_lead' || ev === 'full_submit' || ev === 'lead_submitted') {
        var fc2 = String(item.funnel_code || item.form_id || 'lead_form').slice(0, 60);
        converted = 1;
        convFunnel = fc2;
        safeStorage(w.sessionStorage, 'set', 'va_t_conv', String(Date.now()));
        addEl('form_submit', 'funnel:' + fc2, fc2, 0, 500, 500);
        flush(false);
      }
    }
    w.dataLayer = w.dataLayer || [];
    for (var di = 0; di < w.dataLayer.length; di++) inspectDlEvent(w.dataLayer[di]);
    var origPush = w.dataLayer.push;
    if (typeof origPush === 'function' && !origPush.__vaWrapped) {
      var wrappedPush = function () {
        for (var a = 0; a < arguments.length; a++) inspectDlEvent(arguments[a]);
        return origPush.apply(w.dataLayer, arguments);
      };
      wrappedPush.__vaWrapped = 1;
      w.dataLayer.push = wrappedPush;
    }

    function snapshotDwell(ts) {
      if (activeSince > 0) {
        dwellBuf += clamp(ts - activeSince, 0, 600000);
        activeSince = d.visibilityState === 'hidden' ? 0 : ts;
      }
      var keys = Object.keys(secVisible);
      for (var i = 0; i < keys.length; i++) {
        var sKey = keys[i];
        var sv = secVisible[sKey];
        var dt = clamp(ts - sv.t0, 0, 600000);
        if (dt >= 400) addEl('section', sKey, sv.label, dt, 500, 500);
        sv.t0 = ts;
      }
    }

    function flush(isExit) {
      var ts = Date.now();
      snapshotDwell(ts);
      updateScroll();

      var gridArr = [];
      var gKeys = Object.keys(gridMap);
      for (var i = 0; i < gKeys.length; i++) {
        var p = gKeys[i].split(':');
        gridArr.push([p[0], parseInt(p[1], 10), parseInt(p[2], 10), gridMap[gKeys[i]]]);
      }

      var elArr = [];
      var eKeys = Object.keys(elMap);
      for (var j = 0; j < eKeys.length; j++) elArr.push(elMap[eKeys[j]]);

      var hasDelta = !pvSent || dwellBuf >= 500 || clickDelta > 0 || gridArr.length > 0 || elArr.length > 0 || (isExit && converted);
      if (!hasDelta) return;

      var docH = Math.max(d.documentElement.scrollHeight || 0, d.body ? d.body.scrollHeight : 0, w.innerHeight || 0);
      var payload = {
        v: 1,
        new_pv: pvSent ? 0 : 1,
        exit: isExit ? 1 : 0,
        sid: sid,
        vid: vid,
        step: step,
        path: path,
        from: fromPath,
        ref: ref,
        utm: {
          s: String(utm.utm_source || '').slice(0, 60),
          m: String(utm.utm_medium || '').slice(0, 60),
          c: String(utm.utm_campaign || '').slice(0, 80),
          t: String(utm.utm_content || '').slice(0, 80),
        },
        dev: dev,
        vw: w.innerWidth || 0,
        vh: w.innerHeight || 0,
        dh: docH,
        dwell: dwellBuf,
        scroll: maxScroll,
        clicks: clickDelta,
        rage: rageDelta,
        dead: deadDelta,
        conv: converted,
        funnel: convFunnel,
        grid: gridArr,
        els: elArr,
      };

      // Reset deltas before sending
      pvSent = true;
      dwellBuf = 0;
      clickDelta = 0;
      rageDelta = 0;
      deadDelta = 0;
      convFunnel = '';
      gridMap = Object.create(null);
      elMap = Object.create(null);
      moveCells = 0;

      var body = JSON.stringify(payload);
      if (nav.sendBeacon) {
        try {
          var blob = new Blob([body], { type: 'text/plain;charset=UTF-8' });
          if (nav.sendBeacon('/api/t', blob)) return;
        } catch (_) {}
      }
      try {
        w.fetch('/api/t', { method: 'POST', body: body, keepalive: true, headers: { 'Content-Type': 'text/plain;charset=UTF-8' } });
      } catch (_) {}
    }

    d.addEventListener('visibilitychange', function () {
      var ts = Date.now();
      if (d.visibilityState === 'hidden') {
        flush(true);
        activeSince = 0;
      } else {
        activeSince = ts;
      }
    });

    w.addEventListener('pagehide', function () { flush(true); });

    // Heartbeat after 8s so even abrupt mobile tab kills record pageview + flow cleanly
    w.setTimeout(function () { if (!pvSent) flush(false); }, 8000);
    // Periodic flush every 30s for long reading sessions
    w.setInterval(function () { if (d.visibilityState === 'visible') flush(false); }, 30000);
  }

  function boot() {
    if (typeof w.requestIdleCallback === 'function') {
      w.requestIdleCallback(start, { timeout: 1800 });
    } else {
      w.setTimeout(start, 900);
    }
  }

  // Trang được trình duyệt dựng sẵn (prerender, 19/12/2026) mà khách chưa mở: chưa đếm gì, chờ khách mở thật.
  function ready() {
    if (d.readyState === 'complete') boot();
    else w.addEventListener('load', boot, { once: true });
  }
  if (d.prerendering) d.addEventListener('prerenderingchange', ready, { once: true });
  else ready();
})(window, document);
