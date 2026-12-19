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

  function bindForm(form) {
    if (!form || form.dataset.vaFormBound === '1') return;
    form.dataset.vaFormBound = '1';

    var formIdWithFunnel = form.id || '';
    var funnelCode = form.getAttribute('data-funnel-code') || 'squeeze-landing';
    var isTuoi = form.getAttribute('data-tuoi') === '1';
    var phoneFirst = form.getAttribute('data-phone-first') === '1';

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

    var currentStep = 1;
    var formData = {};
    var conversionSent = false;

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
        var error = input.parentElement && input.parentElement.querySelector('.form-error');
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
          } else if (!isValidPhone(input.value)) {
            errorMsg = 'Số điện thoại không hợp lệ';
            isValid = false;
          }
        } else {
          if (!input.value.trim()) {
            errorMsg = 'Trường này bắt buộc';
            isValid = false;
          }
        }

        if (error) {
          error.textContent = errorMsg;
          input.classList.toggle('error', !!errorMsg);
        }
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
    }

    form.querySelectorAll('[data-action="next-step"]').forEach(function (btn) {
      btn.addEventListener('click', async function (e) {
        e.preventDefault();
        if (!validateStep()) return;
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
        var nm = form.querySelector('input[name="parent_name"]');
        if (nm) nm.focus();
      });
    });

    form.querySelectorAll('[data-action="prev-step"]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        showStep(1);
      });
    });

    form.querySelectorAll('[data-action="skip-step2"]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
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
      if (currentStep !== 2) return;
      if (!validateStep()) return;

      saveFormData();

      var submitBtn = form.querySelector('.form-btn--submit');
      if (submitBtn) {
        submitBtn.classList.add('form-btn--loading');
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
        form.reset();
        showStep(1);
        formData = {};
      });
    });

    form.querySelectorAll('.form-input').forEach(function (input) {
      input.addEventListener('focus', function () {
        var error = this.parentElement && this.parentElement.querySelector('.form-error');
        if (error) {
          error.textContent = '';
          this.classList.remove('error');
        }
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
