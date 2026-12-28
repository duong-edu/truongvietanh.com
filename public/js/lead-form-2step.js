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

  // Số theo mã vùng đã chọn. Việt Nam: kiểm như cũ, gửi đúng chữ khách gõ (máy chủ tự chuẩn hoá).
  // Nước khác: 6–14 số, gửi dạng quốc tế "+<mã><số>" (bỏ số 0 đầu, trừ Ý).
  // Khách tự gõ "+..." hoặc "00..." thì theo số đó, không theo ô chọn.
  function chuanSo(raw, ma) {
    var p = String(raw).replace(/[\s\-\.\(\)]/g, '').replace(/^00/, '+');
    var vn = p.charAt(0) === '+' ? p.indexOf('+84') === 0 : ma === '84';
    if (vn) return { dung: isValidPhone(p), so: String(raw) };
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
          if (!input.value.trim()) {
            errorMsg = 'Vui lòng nhập số điện thoại';
            isValid = false;
          } else if (!chuanSo(input.value, maDangChon()).dung) {
            errorMsg = 'Số điện thoại không hợp lệ';
            isValid = false;
          }
        } else {
          if (!input.value.trim()) {
            errorMsg = 'Trường này bắt buộc';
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
          await fetch(LEAD_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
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
        if (!response.ok) console.error('Failed to submit form:', response.status);
      } catch (error) {
        console.error('Error submitting form:', error);
      }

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
      }, 1500);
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
