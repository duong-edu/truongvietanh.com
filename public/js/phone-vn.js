/*!
 * phone-vn.js — Hiển thị prefix quốc gia "🇻🇳 +84" cho mọi ô điện thoại,
 * bật bàn phím số trên mobile. KHÔNG đổi dữ liệu gửi đi (giá trị submit giữ nguyên),
 * KHÔNG reparent input (không phá validation .form-error / CSS child-combinator).
 * Tối ưu 07/12/2026: bỏ qua ô đang nằm trong khối [hidden] để KHÔNG gây forced reflow
 * lúc tải trang, và tách pha đọc/ghi trong requestAnimationFrame.
 * 17/12/2026: chỉ đo vị trí ô khi ô sắp vào màn hình (IntersectionObserver). Trước đó mọi ô
 * được đo ngay lúc tải, buộc trình duyệt dựng bố cục cả những khối đang content-visibility:auto
 * (đo trên /noi-tru, CPU chậm x4: 430–600ms chặn luồng chính).
 */
(function () {
  var SEL = 'input[type="tel"], input[name="phone"], input[name="parent_phone"], input[name="sdt"]';
  var PREFIX = '🇻🇳 +84';
  var FALLBACK_PAD = 68;
  var rafId = 0;

  function isTreeHidden(el) {
    return !!(el.closest && el.closest('[hidden], .exit-popup:not(.is-open)'));
  }

  // Ô đang ở trong hoặc sát màn hình. Không có IntersectionObserver thì coi như mọi ô đều gần.
  var io = 'IntersectionObserver' in window
    ? new IntersectionObserver(function (entries) {
        var cameNear = false;
        for (var i = 0; i < entries.length; i++) {
          entries[i].target.__vnPhoneNear = entries[i].isIntersecting;
          if (entries[i].isIntersecting) cameNear = true;
        }
        if (cameNear) scheduleEnhance();
      }, { rootMargin: '800px 0px' })
    : null;

  function isNear(input) {
    if (!io) return true;
    if (!input.__vnPhoneSeen) {
      input.__vnPhoneSeen = true;
      io.observe(input);
    }
    return input.__vnPhoneNear || document.activeElement === input;
  }

  function enhanceInputs(list) {
    var visible = [];
    for (var i = 0; i < list.length; i++) {
      var input = list[i];
      // Form dùng chung đã có ô chọn mã vùng riêng (OSoDienThoai.astro): không chèn thêm "+84".
      if (input.hasAttribute('data-ma-vung')) continue;
      if (!input.__vnPhoneAttrs) {
        input.__vnPhoneAttrs = true;
        input.setAttribute('inputmode', 'numeric');
        input.setAttribute('autocomplete', 'tel');
        var ph = input.getAttribute('placeholder') || '';
        if (!ph || /^s[ốo]\s*đi[eê]?n\s*tho[ạa]i$/i.test(ph.trim()) || /điện thoại/i.test(ph)) {
          input.setAttribute('placeholder', '0912 345 678');
        }
      }
      if (isNear(input) && !isTreeHidden(input)) visible.push(input);
    }
    if (!visible.length) return;

    // Pha 1 (ĐỌC): kiểm tra trạng thái hiển thị + computedStyle của parent/input trước mọi thao tác GHI
    var jobs = [];
    for (var j = 0; j < visible.length; j++) {
      var inp = visible[j];
      var parent = inp.parentElement;
      if (!parent) continue;
      if (inp.offsetParent === null && inp.offsetWidth === 0) continue;
      var needRel = !inp.__vnPhone && window.getComputedStyle(parent).position === 'static';
      var basePad = parseFloat(window.getComputedStyle(inp).paddingLeft) || 0;
      jobs.push({
        input: inp,
        parent: parent,
        needCreate: !inp.__vnPhone,
        needRel: needRel,
        basePad: basePad,
        // Thẻ cha sắp thành relative: vị trí phải tính từ chính nó, không từ khối xa hơn (nhãn +84 từng rơi khỏi ô ở /noi-tru).
        left: inp.offsetLeft - (needRel ? parent.offsetLeft + parent.clientLeft : 0),
        top: inp.offsetTop - (needRel ? parent.offsetTop + parent.clientTop : 0),
        height: inp.offsetHeight
      });
    }
    if (!jobs.length) return;

    // Pha 2 (GHI): gắn prefix + đặt vị trí
    var created = [];
    for (var k = 0; k < jobs.length; k++) {
      var job = jobs[k];
      var pfx = job.input.__vnPhonePfx;
      if (job.needCreate) {
        job.input.__vnPhone = true;
        if (job.needRel) job.parent.style.position = 'relative';
        pfx = document.createElement('span');
        pfx.className = 'vn-phone-cc';
        pfx.textContent = PREFIX;
        pfx.setAttribute('aria-hidden', 'true');
        pfx.style.cssText =
          'position:absolute;display:flex;align-items:center;pointer-events:none;' +
          'white-space:nowrap;z-index:3;font-family:inherit;font-size:inherit;' +
          'line-height:normal;color:#475569;left:' + (job.left + 12) + 'px;top:' +
          job.top + 'px;height:' + job.height + 'px';
        job.parent.appendChild(pfx);
        job.input.__vnPhonePfx = pfx;
        if (job.basePad < FALLBACK_PAD) {
          job.input.style.setProperty('padding-left', FALLBACK_PAD + 'px', 'important');
        }
        created.push(job);
      } else if (pfx) {
        pfx.style.left = (job.left + 12) + 'px';
        pfx.style.top = job.top + 'px';
        pfx.style.height = job.height + 'px';
      }
    }

    // Pha 3 (cân lại padding theo độ rộng thật ở frame tiếp theo, không reflow đồng bộ)
    if (created.length && window.requestAnimationFrame) {
      window.requestAnimationFrame(function () {
        var widths = [];
        for (var m = 0; m < created.length; m++) {
          var p = created[m].input.__vnPhonePfx;
          widths.push(p ? p.offsetWidth : 0);
        }
        for (var n = 0; n < created.length; n++) {
          var need = widths[n] ? widths[n] + 18 : 0;
          if (need > FALLBACK_PAD) {
            created[n].input.style.setProperty('padding-left', need + 'px', 'important');
          }
        }
      });
    }
  }

  function scheduleEnhance() {
    if (rafId) return;
    var run = function () {
      rafId = 0;
      enhanceInputs(document.querySelectorAll(SEL));
    };
    if (window.requestAnimationFrame) rafId = window.requestAnimationFrame(run);
    else rafId = setTimeout(run, 16);
  }

  function injectFormCss() {
    if (document.getElementById('vn-forms-square')) return;
    var l = document.createElement('link');
    l.id = 'vn-forms-square';
    l.rel = 'stylesheet';
    l.href = '/css/forms-square.css';
    (document.head || document.documentElement).appendChild(l);
  }

  function watchDom() {
    if (!window.MutationObserver || !document.body) return;
    var pending = false;
    var mo = new MutationObserver(function (records) {
      var relevant = false;
      for (var i = 0; i < records.length; i++) {
        var r = records[i];
        var t = r.target;
        if (t && t.classList && t.classList.contains('vn-phone-cc')) continue;
        if (t && t.__vnPhone && r.attributeName === 'style') continue;
        if (r.type === 'attributes' && r.attributeName === 'hidden') { relevant = true; break; }
        if (r.type === 'childList' && r.addedNodes && r.addedNodes.length) {
          for (var j = 0; j < r.addedNodes.length; j++) {
            var nd = r.addedNodes[j];
            if (nd.nodeType === 1 && ((nd.matches && nd.matches(SEL)) || (nd.querySelector && nd.querySelector(SEL)))) {
              relevant = true;
              break;
            }
          }
          if (relevant) break;
        }
      }
      if (!relevant || pending) return;
      pending = true;
      setTimeout(function () { pending = false; scheduleEnhance(); }, 40);
    });
    mo.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['hidden']
    });
  }

  function init() {
    injectFormCss();
    scheduleEnhance();
    watchDom();
    document.addEventListener('focusin', function (e) {
      if (e.target && e.target.matches && e.target.matches(SEL)) scheduleEnhance();
    }, { passive: true });
    document.addEventListener('click', function (e) {
      if (e.target && e.target.closest && e.target.closest('form, [data-action]')) {
        setTimeout(scheduleEnhance, 60);
      }
    }, { capture: true, passive: true });
    window.addEventListener('resize', scheduleEnhance, { passive: true });
  }

  if (document.readyState !== 'loading') init();
  else document.addEventListener('DOMContentLoaded', init);
})();
