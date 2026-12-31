/*!
 * lead-form-2step.js — Trình xử lý dùng chung cho mọi form `LeadFormTwoStepEmailFirst.astro`.
 * Tách khỏi HTML inline (tiết kiệm ~15–30 KB HTML mỗi trang, trình duyệt cache dùng lại toàn site).
 */
(function () {
  'use strict';

  var LEAD_API_URL = '/api/lead';

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  function isValidPhone(phone) {
    var p = String(phone).replace(/[\s\-\.\(\)]/g, '').replace(/^\+?84/, '0');
    return /^0[35789][0-9]{8}$/.test(p);
  }

  // ───── Lọc rác ngay trên form ─────
  // Máy chủ mới là nơi quyết định (src/lib/loc-lead.js: soAo, tenRac). Form kiểm trước bằng CÙNG luật để
  // phụ huynh thấy lỗi ngay trên ô và sửa được, vì form này hiện "thành công" trước khi máy chủ trả lời.
  // SỬA LUẬT Ở ĐÂY THÌ SỬA CẢ BÊN MÁY CHỦ: src/lib/loc-lead.test.ts so hai bên trên cùng một bộ mẫu.
  function boDau(s) {
    return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
  }

  // Số di động Việt Nam (0xxxxxxxxx) không thể là số thật: 0900000000, 0912345678, 0909090909…
  function soAo(so) {
    var s = String(so || '');
    if (!/^0\d{9}$/.test(s)) return '';
    if (/(\d)\1{6}/.test(s)) return 'lap_so';
    if (/^(\d\d)\1{4}$/.test(s)) return 'lap_cap';
    var tien = 1;
    var lui = 1;
    for (var i = 1; i < s.length; i++) {
      var d = s.charCodeAt(i) - s.charCodeAt(i - 1);
      tien = d === 1 ? tien + 1 : 1;
      lui = d === -1 ? lui + 1 : 1;
      if (tien >= 7 || lui >= 7) return 'day_so';
    }
    return '';
  }

  // Mẫu \p{L} dựng lúc chạy: trình duyệt quá cũ không hiểu thì bỏ qua bước kiểm tên, form vẫn chạy.
  var RE_CHU = null;
  var RE_TU = null;
  var RE_BA = null;
  var RE_KY_HIEU = null;
  try {
    RE_CHU = new RegExp('\\p{L}', 'u');
    RE_TU = new RegExp('\\p{L}+', 'gu');
    RE_BA = new RegExp('(.)\\1\\1', 'u');
    RE_KY_HIEU = new RegExp('[^\\p{L}\\p{N}]+', 'gu');
  } catch (e) {}
  var RE_LINK = /https?:\/\/|www\.|<\s*\/?\s*[a-z][^>]*>|\[url|\bhref\s*=/i;
  function baPhim(hang) {
    var o = {};
    hang.forEach(function (h) {
      [h, h.split('').reverse().join('')].forEach(function (x) {
        for (var i = 0; i + 3 <= x.length; i++) o[x.slice(i, i + 3)] = 1;
      });
    });
    return o;
  }
  var PHIM_GIUA_DUOI = baPhim(['asdfghjkl', 'zxcvbnm']);
  var PHIM_TREN = baPhim(['qwertyuiop']);
  function demPhim(tu, bo) {
    var n = 0;
    for (var i = 0; i + 3 <= tu.length; i++) if (bo[tu.slice(i, i + 3)] === 1) n++;
    return n;
  }
  var TEN_GIA = ['abc', 'abcd', 'abcde', 'abcdef', 'xyz', 'abcxyz', 'abc xyz'];

  // Tên không phải tên người: '' (ổn), 'bot' (chèn link) hoặc 'rac' (gõ bừa: asdasd, ...., 123).
  function tenRac(ten) {
    var goc = String(ten == null ? '' : ten).trim();
    if (!goc || !RE_CHU) return '';
    if (RE_LINK.test(goc)) return 'bot';
    if (goc.length > 80) return 'rac';
    var khongDau = boDau(goc);
    var chu = khongDau.toLowerCase();
    if (!RE_CHU.test(chu)) return 'rac';
    var tu = chu.match(RE_TU) || [];
    for (var a = 0; a < tu.length; a++) if (RE_BA.test(tu[a]) && tu[a] !== 'iii') return 'rac';
    if (/[^\u0000-\u024f]/.test(tu.join(''))) return '';
    if (TEN_GIA.indexOf(tu.join(' ')) !== -1) return 'rac';
    if (tu.length === 1 && tu[0].length === 3 && (PHIM_GIUA_DUOI[tu[0]] === 1 || tu[0] === 'qwe' || tu[0] === 'ewq')) return 'rac';
    var tuGoc = khongDau.match(RE_TU) || [];
    for (var i = 0; i < tu.length; i++) {
      var t = tu[i];
      if (t.length < 4) continue;
      if (!/[aeiouy]/.test(t) && !(t.length <= 5 && tuGoc[i] === tuGoc[i].toUpperCase())) return 'rac';
      if (/[^aeiouy]{7}/.test(t)) return 'rac';
      if (/^([^aeiouy]{2})\1+$/.test(t)) return 'rac';
      if (demPhim(t, PHIM_GIUA_DUOI) >= 2 || demPhim(t, PHIM_TREN) >= 3 || /^(qwe|zxc)/.test(t)) return 'rac';
    }
    return '';
  }

  function chuanTen(ten) {
    var s = boDau(ten).toLowerCase();
    return (RE_KY_HIEU ? s.replace(RE_KY_HIEU, ' ') : s.replace(/\s+/g, ' ')).trim();
  }

  // Cho test so luật của form với luật của máy chủ.
  window.__vaKiemLead = { soAo: soAo, tenRac: tenRac, chuanTen: chuanTen };

  // ───── Nhớ "thiết bị này đã gửi đúng tên + số này rồi" ─────
  // Chỉ lưu một dấu băm và giờ gửi, không lưu tên hay số. Gửi lại thì máy chủ vẫn nhận và ghi nhận
  // (không đẩy sang CRM lần nữa); form chỉ đổi lời để phụ huynh biết trường đã có thông tin.
  var KHOA_DA_GUI = 'va_lead_da_gui';
  var NHO_DA_GUI_MS = 30 * 24 * 3600 * 1000;
  function dauNguoiGui(ten, so) {
    var p = String(so || '').replace(/[\s\-\.\(\)]/g, '').replace(/^\+?84/, '0');
    if (!p) return '';
    var chuoi = chuanTen(ten) + '|' + p;
    var h = 2166136261;
    for (var i = 0; i < chuoi.length; i++) {
      h ^= chuoi.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(36);
  }
  function daGhiNho(dau) {
    try {
      var o = JSON.parse(localStorage.getItem(KHOA_DA_GUI) || 'null');
      return !!(dau && o && o.k === dau && Date.now() - o.t < NHO_DA_GUI_MS);
    } catch (e) {
      return false;
    }
  }
  function ghiNho(dau) {
    try {
      if (dau) localStorage.setItem(KHOA_DA_GUI, JSON.stringify({ k: dau, t: Date.now() }));
    } catch (e) {}
  }

  // Số theo mã vùng đã chọn. Việt Nam: kiểm như cũ, gửi đúng chữ khách gõ (máy chủ tự chuẩn hoá).
  // Nước khác: 6–14 số, gửi dạng quốc tế "+<mã><số>" (bỏ số 0 đầu, trừ Ý).
  // Khách tự gõ "+..." hoặc "00..." thì theo số đó, không theo ô chọn.
  // `ao`: số Việt Nam đúng dạng nhưng là số ảo.
  function chuanSo(raw, ma) {
    var p = String(raw).replace(/[\s\-\.\(\)]/g, '').replace(/^00/, '+');
    var vn = p.charAt(0) === '+' ? p.indexOf('+84') === 0 : ma === '84';
    if (vn) return { dung: isValidPhone(p), ao: !!soAo(p.replace(/^\+?84/, '0')), so: String(raw) };
    if (p.charAt(0) === '+') return { dung: /^\+[1-9][0-9]{6,16}$/.test(p), so: p };
    var trong = ma === '39' ? p : p.replace(/^0/, '');
    return { dung: /^[0-9]{6,14}$/.test(trong), so: '+' + ma + trong };
  }

  function khungO(input) {
    return input.closest('.form-group') || input.parentElement;
  }

  function bindForm(form) {
    if (!form || form.dataset.vaFormBound === '1') return;
    form.dataset.vaFormBound = '1';

    var formIdWithFunnel = form.id || '';
    var funnelCode = form.getAttribute('data-funnel-code') || 'squeeze-landing';
    var isTuoi = form.getAttribute('data-tuoi') === '1';
    var phoneFirst = form.getAttribute('data-phone-first') === '1';
    // Form trong popup: gửi xong ở lại popup, không chuyển sang /cam-on.
    var oLai = form.getAttribute('data-o-lai') === '1';

    var utmData = Object.assign(
      {},
      window.__vaUTM ? window.__vaUTM() : {},
      {
        referrer: document.referrer || '',
        landing_page: window.location.pathname,
      }
    );

    // Bẫy bot: ô ẩn _hp_web; gửi kèm mọi lần gửi lead (utmData được ghép vào mọi payload). Máy chủ bỏ lead nếu ô có chữ.
    Object.defineProperty(utmData, 'hp', { enumerable: true, get: function () { var i = form.querySelector('input[name="_hp_web"]'); return i ? i.value : ''; } });

    // Dấu đếm riêng (src/lib/nhan-form.js), đi kèm mọi lần gửi. Không đụng utm_*.
    var nhan = form.getAttribute('data-nhan');
    if (nhan) utmData.tags = [nhan];

    // Ô ẩn của bộ chọn mã vùng (chon-ma-vung.js vẽ nút và bảng chọn).
    var maVung = form.querySelector('input[name="phone_cc"]');
    function maDangChon() {
      return (maVung && maVung.getAttribute('data-ma')) || '84';
    }
    function datLoi(input, thongBao) {
      var error = khungO(input).querySelector('.form-error');
      if (!error) return;
      error.textContent = thongBao;
      input.classList.toggle('error', !!thongBao);
      if (thongBao) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
    }
    if (maVung) maVung.addEventListener('change', function () {
      var so = form.querySelector('input[name="phone"]');
      if (!so) return;
      so.placeholder = maDangChon() === '84' ? '0912 345 678' : '';
      datLoi(so, '');
    });

    // Chữ ban đầu, để "Đăng ký khác" trả lại (nút gửi đã đổi thành "Đang gửi...").
    var nutGui = form.querySelector('.form-btn--submit');
    var chuNutGui = nutGui ? nutGui.textContent : '';
    var dongNhac = form.querySelector('.success-next-step');
    var chuDongNhac = dongNhac ? dongNhac.textContent : '';

    // Thiết bị này đã gửi đúng tên + số này rồi: đổi lời ở bước 2 và ở ô "thành công" cho phụ huynh biết
    // trường đã có thông tin. Vẫn gửi lên máy chủ như thường (máy chủ ghi nhận, không đẩy sang CRM lần nữa).
    var oXong = form.querySelector('[data-step="success"]');
    var tieuDeXong = oXong && oXong.querySelector('.form-step-title');
    var moTaXong = oXong && oXong.querySelector('.form-step-description');
    var oBuoc2 = form.querySelector('[data-step="2"]');
    var moTaBuoc2 = phoneFirst && oBuoc2 ? oBuoc2.querySelector('.form-step-description') : null;
    var chuGoc = [tieuDeXong, moTaXong, moTaBuoc2].map(function (el) { return el ? el.textContent : ''; });
    var daGuiRoi = false;
    var dauVuaGhi = ''; // dấu do chính lượt điền này ghi: không tính là "lần trước"
    function dauHienTai() {
      return dauNguoiGui(formData.parent_name, formData.phone);
    }
    function xetDaGui() {
      var dau = dauHienTai();
      daGuiRoi = !!dau && dau !== dauVuaGhi && daGhiNho(dau);
      if (tieuDeXong) tieuDeXong.textContent = daGuiRoi ? 'Trường đã nhận thông tin của anh/chị' : chuGoc[0];
      if (moTaXong) {
        moTaXong.textContent = daGuiRoi
          ? 'Anh/chị đã đăng ký trước đó nên không cần gửi lại. Tư vấn viên sẽ liên hệ theo số anh/chị đã để lại.'
          : chuGoc[1];
      }
      if (moTaBuoc2) {
        moTaBuoc2.textContent = daGuiRoi
          ? 'Trường đã nhận thông tin của anh/chị ở lần đăng ký trước, không cần gửi lại. Muốn bổ sung thì điền bên dưới.'
          : chuGoc[2];
      }
    }
    function nhoDaGui() {
      dauVuaGhi = dauHienTai();
      ghiNho(dauVuaGhi);
    }

    // Máy chủ từ chối rõ ràng (số ảo, tên gõ bừa, hoặc đang chặn vì gửi dồn dập): không được để phụ huynh
    // tưởng đã gửi xong. Quay về bước có ô tên + số và hiện lời của máy chủ ngay dưới ô.
    // Lỗi khác (mất mạng, máy chủ hỏng) giữ cách cũ.
    async function docTuChoi(res) {
      if (!res || (res.status !== 400 && res.status !== 429)) return null;
      try {
        var d = await res.json();
        return d && d.code && d.error ? d : null;
      } catch (e) {
        return null;
      }
    }
    function baoTuChoi(d) {
      var o = form.querySelector(d.field === 'fullName' ? 'input[name="parent_name"]' : 'input[name="phone"]');
      if (!o) return false;
      if (nutGui) {
        nutGui.classList.remove('form-btn--loading');
        nutGui.removeAttribute('aria-busy');
        nutGui.textContent = chuNutGui;
      }
      if (dongNhac) dongNhac.textContent = chuDongNhac;
      showStep(phoneFirst ? 1 : 2);
      datLoi(o, String(d.error));
      return true;
    }

    var currentStep = 1;
    var formData = {};
    var conversionSent = false;

    // Chạm nhanh hai lần: lần chạm sau rơi đúng vào nút của bước vừa hiện ra, nên bỏ qua trong 600ms.
    var lucDoiBuoc = -Infinity;
    function danhDauDoiBuoc() {
      lucDoiBuoc = performance.now();
    }
    function vuaDoiBuoc() {
      return performance.now() - lucDoiBuoc < 600;
    }

    function pushConversion(extra) {
      if (conversionSent || !window.dataLayer) return;
      conversionSent = true;
      window.dataLayer.push(
        Object.assign(
          {
            event: 'form_submit',
            form_id: formIdWithFunnel,
            funnel_code: funnelCode,
          },
          utmData,
          extra || {}
        )
      );
    }

    function showStep(stepNumber) {
      var target = String(stepNumber);
      form.querySelectorAll('[data-step]').forEach(function (step) {
        step.hidden = step.getAttribute('data-step') !== target;
      });
      currentStep = stepNumber;
      danhDauDoiBuoc();
    }

    function getStepInputs() {
      var contactSel = 'input[name="parent_name"], input[name="phone"]';
      var emailSel = 'input[name="email"]';
      if (currentStep === 1) {
        if (isTuoi) return [];
        return form.querySelectorAll(phoneFirst ? contactSel : emailSel);
      } else if (currentStep === 2) {
        if (phoneFirst) return form.querySelectorAll(emailSel);
        return form.querySelectorAll(
          isTuoi
            ? 'input[name="parent_name"], input[name="phone"], input[name="email"]'
            : contactSel
        );
      }
      return [];
    }

    function validateStep() {
      var inputs = getStepInputs();
      var isValid = true;

      inputs.forEach(function (input) {
        var errorMsg = '';

        if (input.name === 'email') {
          if (!input.value.trim()) {
            if (!phoneFirst) {
              errorMsg = 'Vui lòng nhập email';
              isValid = false;
            }
          } else if (!isValidEmail(input.value)) {
            errorMsg = 'Email không hợp lệ';
            isValid = false;
          }
        } else if (input.name === 'phone') {
          var so = input.value.trim() ? chuanSo(input.value, maDangChon()) : null;
          if (!so) {
            errorMsg = 'Vui lòng nhập số điện thoại';
            isValid = false;
          } else if (!so.dung) {
            errorMsg = 'Số điện thoại không hợp lệ';
            isValid = false;
          } else if (so.ao) {
            errorMsg = 'Số điện thoại chưa đúng. Vui lòng nhập số anh/chị đang dùng';
            isValid = false;
          }
        } else {
          if (!input.value.trim()) {
            errorMsg = 'Trường này bắt buộc';
            isValid = false;
          } else if (input.name === 'parent_name' && tenRac(input.value)) {
            errorMsg = 'Vui lòng nhập họ tên của anh/chị';
            isValid = false;
          }
        }

        datLoi(input, errorMsg);
      });

      return isValid;
    }

    function saveFormData() {
      form.querySelectorAll('input, select').forEach(function (input) {
        if (input.type === 'checkbox') {
          if (input.checked) formData[input.name] = true;
        } else if (input.name && !input.name.startsWith('_')) {
          formData[input.name] = input.value;
        }
      });
      if (formData.phone) formData.phone = chuanSo(formData.phone, maDangChon()).so;
    }

    form.querySelectorAll('[data-action="next-step"]').forEach(function (btn) {
      btn.addEventListener('click', async function (e) {
        e.preventDefault();
        if (vuaDoiBuoc() || !validateStep()) return;
        saveFormData();
        if (phoneFirst) xetDaGui();
        showStep(2);

        if (window.dataLayer) {
          window.dataLayer.push({
            event: 'form_step_complete',
            form_id: formIdWithFunnel,
            step: 1,
            email: formData.email,
          });
        }

        if (phoneFirst) {
          pushConversion({
            phone: formData.phone,
            lead_stage: 'phone_captured',
          });
        }

        // Đánh dấu lại sau khi mã đo lường chạy xong: máy chậm thì lần chạm sau vẫn bị chặn.
        danhDauDoiBuoc();

        try {
          var payload = Object.assign(
            {
              step: 'partial_capture',
              email: formData.email || '',
              schoolLevel: formData.school_level || '',
              source: funnelCode,
              page: window.location.href,
              timestamp: new Date().toISOString(),
            },
            phoneFirst ? { fullName: formData.parent_name || '', phone: formData.phone || '' } : {},
            utmData
          );
          var traLoi = await fetch(LEAD_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          if (phoneFirst && traLoi && traLoi.ok) {
            nhoDaGui();
          } else if (phoneFirst) {
            var tuChoi1 = await docTuChoi(traLoi);
            // Phụ huynh đã bấm gửi ở bước 2 thì để lần gửi đó tự xử lý câu trả lời của nó.
            if (tuChoi1 && currentStep === 2) baoTuChoi(tuChoi1);
          }
        } catch (err) {
          console.error('[LeadForm] Partial capture error:', err);
        }
      });
    });

    form.querySelectorAll('[data-action="pick-tuoi"]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        if (vuaDoiBuoc()) return;
        formData.tuoi_con = btn.getAttribute('data-tuoi');
        var show = form.querySelector('[data-tuoi-show]');
        if (show) show.textContent = formData.tuoi_con;
        showStep(2);
        if (window.dataLayer) {
          window.dataLayer.push({
            event: 'form_step_complete',
            form_id: formIdWithFunnel,
            step: 1,
            tuoi: formData.tuoi_con,
          });
        }
        danhDauDoiBuoc();
        var nm = form.querySelector('input[name="parent_name"]');
        if (nm) nm.focus();
      });
    });

    form.querySelectorAll('[data-action="prev-step"]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        if (vuaDoiBuoc()) return;
        showStep(1);
      });
    });

    form.querySelectorAll('[data-action="skip-step2"]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        if (vuaDoiBuoc()) return;
        var emailInput = form.querySelector('input[name="email"]');
        if (emailInput && emailInput.value.trim() && !isValidEmail(emailInput.value)) {
          emailInput.value = '';
          var err = emailInput.parentElement && emailInput.parentElement.querySelector('.form-error');
          if (err) err.textContent = '';
          emailInput.classList.remove('error');
        }
        if (form.requestSubmit) form.requestSubmit();
        else form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
      });
    });

    form.addEventListener('submit', async function (e) {
      e.preventDefault();

      if (currentStep === 1) {
        if (isTuoi) return;
        var nextBtn = form.querySelector('[data-action="next-step"]');
        if (nextBtn) nextBtn.click();
        return;
      }
      if (currentStep !== 2 || vuaDoiBuoc()) return;
      if (!validateStep()) return;

      saveFormData();
      // Form hỏi tên + số ở bước 1 đã xét từ bước đó; các kiểu form khác tới đây mới có tên + số.
      if (!phoneFirst) xetDaGui();

      var submitBtn = form.querySelector('.form-btn--submit');
      if (submitBtn) {
        submitBtn.classList.add('form-btn--loading');
        submitBtn.setAttribute('aria-busy', 'true');
        submitBtn.textContent = 'Đang gửi...';
      }

      pushConversion({
        email: formData.email,
        phone: formData.phone,
        child_name: formData.child_name,
        school_level: formData.school_level,
        lead_stage: 'form_completed',
      });

      if (phoneFirst && window.dataLayer) {
        window.dataLayer.push({
          event: 'form_lead_enriched',
          form_id: formIdWithFunnel,
          funnel_code: funnelCode,
          has_email: !!(formData.email || '').trim(),
          school_level: formData.school_level || '',
        });
      }

      if (!(formData.email || '').trim()) {
        var nextLine = form.querySelector('.success-next-step');
        if (nextLine) {
          nextLine.textContent =
            'Bước tiếp theo: Tư vấn viên gọi điện hoặc nhắn Zalo cho anh/chị trong 24 giờ làm việc';
        }
      }
      showStep('success');

      var tuChoi = null;
      try {
        var webhookPayload = Object.assign(
          {
            step: 'full_submit',
            fullName: formData.parent_name || '',
            email: formData.email || '',
            phone: formData.phone || '',
            childName: formData.child_name || '',
            schoolLevel: formData.school_level || '',
            province: formData.province || '',
            source: funnelCode,
            page: window.location.href,
            timestamp: new Date().toISOString(),
          },
          isTuoi
            ? {
                tuoi_con: formData.tuoi_con || '',
                note: 'Tuổi của con: ' + (formData.tuoi_con || ''),
                school_level: formData.school_level || 'mam-non',
                funnel_code: funnelCode,
              }
            : {},
          utmData
        );

        var response = await fetch(LEAD_API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(webhookPayload),
        });
        if (response.ok) {
          nhoDaGui();
        } else {
          console.error('Failed to submit form:', response.status);
          tuChoi = await docTuChoi(response);
        }
      } catch (error) {
        console.error('Error submitting form:', error);
      }
      if (tuChoi && baoTuChoi(tuChoi)) return;

      if (oLai) {
        // Trang /cam-on trước đây làm hai việc: ghi nhớ khách đã gửi, và có một lượt xem trang cho đo lường.
        try { localStorage.setItem('va_form_submitted', '1'); } catch (err) {}
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({
          event: 'virtual_page_view',
          page_path: '/cam-on',
          form_id: formIdWithFunnel,
          funnel_code: funnelCode,
        });
        var xong = form.querySelector('[data-step="success"]');
        if (xong) {
          xong.setAttribute('tabindex', '-1');
          xong.focus({ preventScroll: true });
        }
        return;
      }

      setTimeout(function () {
        try {
          var nm = (formData.parent_name || '').trim();
          var qs = new URLSearchParams();
          if (nm) qs.set('name', nm);
          var s = qs.toString();
          if (s) sessionStorage.setItem('va_qs:/cam-on', '?' + s);
          else sessionStorage.removeItem('va_qs:/cam-on');
          if ((formData.email || '').trim()) sessionStorage.removeItem('va_ty_noemail');
          else sessionStorage.setItem('va_ty_noemail', '1');
        } catch (err) {}
        window.location.href = '/cam-on?funnel=' + encodeURIComponent(funnelCode);
      }, daGuiRoi ? 4000 : 1500);
    });

    form.querySelectorAll('[data-action="reset-form"]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        if (vuaDoiBuoc()) return;
        form.reset();
        if (nutGui) {
          nutGui.classList.remove('form-btn--loading');
          nutGui.removeAttribute('aria-busy');
          nutGui.textContent = chuNutGui;
        }
        if (dongNhac) dongNhac.textContent = chuDongNhac;
        // Điền lại đúng tên + số vừa gửi thì tính là gửi lần hai.
        dauVuaGhi = '';
        formData = {};
        xetDaGui();
        // Ô ẩn không tự về mặc định khi reset.
        if (maVung) {
          maVung.value = 'VN';
          maVung.setAttribute('data-ma', '84');
          maVung.dispatchEvent(new Event('change', { bubbles: true }));
        }
        showStep(1);
        formData = {};
      });
    });

    form.querySelectorAll('.form-input').forEach(function (input) {
      input.addEventListener('focus', function () {
        datLoi(this, '');
      });
    });
  }

  function initAll() {
    document.querySelectorAll('form.lead-form[data-funnel-code]').forEach(bindForm);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll, { once: true });
  } else {
    initAll();
  }
})();
