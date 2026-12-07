/**
 * Bộ kiểm thử đầu-cuối (E2E) cho truongvietanh.com
 * Thay thế `tests/e2e/v2-demo.spec.ts` (vốn kiểm `/v2/demo` đã bị gỡ ở commit 011eff81).
 *
 * Bảo vệ các luồng sống còn của website & phễu tuyển sinh:
 *  1. Trang chủ (`/`): Hero, điều hướng, form nhận Brochure, không gãy script dùng chung.
 *  2. Trang trụ Học phí (`/hoc-phi`): bảng học phí, FaqAccordion đóng mặc định khớp schema FAQPage.
 *  3. Form lead 2 bước Email-trước (`/hoc-phi`): validate rỗng/sai định dạng, chuyển bước 1 → 2,
 *     gửi `partial_capture` kèm UTM tới `/api/lead`, bắn sự kiện `form_submit` vào `dataLayer` khi hoàn tất.
 *  4. Form lead 2 bước SĐT-trước (`/noi-tru`): validate SĐT di động VN, gửi `partial_capture` và
 *     bắn `form_submit` ngay ở bước 1 (theo quy ước 04/12/2026).
 *  5. Squeeze landing page (`/checklist-cap3`): nạp bộ thu UTM `window.__vaUTM` và hiển thị mockup.
 *  6. Trang cảm ơn (`/cam-on`): gỡ PII (`email`, `phone`, `name`) khỏi URL trước khi GTM đọc URL,
 *     nhưng vẫn chào đúng tên phụ huynh từ `window.__vaQS`.
 */
import { test, expect } from '@playwright/test';

test.describe('Critical pages & lead-capture flows', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('trang chủ (/) hiển thị Hero, form Brochure và không lỗi tài nguyên /js/', async ({ page }) => {
    const failedScripts: string[] = [];
    page.on('response', (res) => {
      if ((res.url().includes('/js/') || res.url().includes('/scripts/')) && res.status() >= 400) {
        failedScripts.push(`${res.status()} ${res.url()}`);
      }
    });

    await page.goto('/');

    await expect(page.locator('h1').first()).toBeVisible();
    expect(await page.locator('form.lead-form').count()).toBeGreaterThanOrEqual(1);

    const hasUtmHelper = await page.evaluate(() => typeof (window as any).__vaUTM === 'function');
    expect(hasUtmHelper).toBe(true);
    expect(failedScripts).toEqual([]);
  });

  test('trang trụ (/hoc-phi) hiển thị bảng học phí và FAQ gập khớp schema FAQPage', async ({ page }) => {
    await page.goto('/hoc-phi');

    await expect(page.locator('h1').first()).toContainText(/học phí/i);
    await expect(page.locator('table').first()).toBeVisible();

    const faqItems = page.locator('details.gi-faq-item');
    const faqCount = await faqItems.count();
    expect(faqCount).toBeGreaterThanOrEqual(5);

    // Quy ước CLAUDE.md (01/09/2026): FaqAccordion mặc định đóng, bấm mới mở
    await expect(faqItems.first()).not.toHaveAttribute('open', '');

    // Số câu hiển thị phải bằng số câu trong JSON-LD FAQPage
    const schemaFaqCount = await page.evaluate(() => {
      const scripts = Array.from(document.querySelectorAll('script[type="application/ld+json"]'));
      for (const s of scripts) {
        try {
          const parsed = JSON.parse(s.textContent || 'null');
          const arr = Array.isArray(parsed) ? parsed : [parsed];
          const faqNode = arr.find((item) => item && item['@type'] === 'FAQPage');
          if (faqNode && Array.isArray(faqNode.mainEntity)) return faqNode.mainEntity.length;
        } catch {}
      }
      return 0;
    });
    expect(schemaFaqCount).toBe(faqCount);
  });

  test('form 2 bước email-trước (/hoc-phi): báo lỗi khi email rỗng hoặc sai định dạng', async ({ page }) => {
    await page.goto('/hoc-phi');

    const form = page.locator('form.lead-form:not([data-phone-first])').first();
    const emailInput = form.locator('input[name="email"]');
    const nextBtn = form.locator('[data-action="next-step"]');

    await nextBtn.click();
    await expect(emailInput).toHaveClass(/error/);

    await emailInput.fill('email-khong-hop-le');
    await nextBtn.click();
    await expect(emailInput).toHaveClass(/error/);
    await expect(form.locator('[data-step="1"] .form-error')).toContainText(/hợp lệ/i);
  });

  test('form 2 bước email-trước (/hoc-phi): chuyển bước 1 → 2, gửi partial_capture kèm UTM và bắn form_submit ở bước 2', async ({ page }) => {
    const capturedPayloads: any[] = [];
    await page.route('**/api/lead', async (route) => {
      const raw = route.request().postData() || '{}';
      try {
        capturedPayloads.push(JSON.parse(raw));
      } catch {}
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
    });

    await page.goto('/hoc-phi?utm_source=google&utm_medium=cpc&utm_campaign=ci_e2e&pke_mkter=hung');

    const form = page.locator('form.lead-form:not([data-phone-first])').first();
    await form.locator('input[name="email"]').fill('phu-huynh-test@example.com');
    await form.locator('[data-action="next-step"]').click();

    const step1 = form.locator('[data-step="1"]');
    const step2 = form.locator('[data-step="2"]');
    await expect(step1).toBeHidden();
    await expect(step2).toBeVisible();

    await expect.poll(() => capturedPayloads.length).toBeGreaterThanOrEqual(1);
    const partial = capturedPayloads.find((p) => p.step === 'partial_capture');
    expect(partial).toBeDefined();
    expect(partial.email).toBe('phu-huynh-test@example.com');
    expect(partial.utm_source).toBe('google');
    expect(partial.pke_mkter).toBe('hung');

    await step2.locator('input[name="parent_name"]').fill('Nguyễn Văn Test');
    await step2.locator('input[name="phone"]').fill('0912345678');
    await step2.locator('button[type="submit"]').click();

    await expect(form.locator('[data-step="success"]')).toBeVisible();
    await expect.poll(() => capturedPayloads.some((p) => p.step === 'full_submit')).toBe(true);

    const events = await page.evaluate(() => (window as any).dataLayer || []);
    const submitEvent = events.find((e: any) => e.event === 'form_submit');
    expect(submitEvent).toBeDefined();
    expect(submitEvent.utm_source).toBe('google');
  });

  test('form 2 bước SĐT-trước (/noi-tru): validate SĐT VN và bắn form_submit ngay ở bước 1', async ({ page }) => {
    const capturedPayloads: any[] = [];
    await page.route('**/api/lead', async (route) => {
      const raw = route.request().postData() || '{}';
      try {
        capturedPayloads.push(JSON.parse(raw));
      } catch {}
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
    });

    await page.goto('/noi-tru?utm_source=facebook&utm_medium=paid');

    const form = page.locator('form.lead-form[data-phone-first="1"]').first();
    await form.locator('input[name="parent_name"]').fill('Trần Thị Phụ Huynh');
    await form.locator('input[name="phone"]').fill('12345');
    await form.locator('[data-action="next-step"]').click();
    await expect(form.locator('input[name="phone"]')).toHaveClass(/error/);

    await form.locator('input[name="phone"]').fill('0987654321');
    await form.locator('[data-action="next-step"]').click();

    await expect(form.locator('[data-step="2"]')).toBeVisible();
    await expect.poll(() => capturedPayloads.some((p) => p.step === 'partial_capture')).toBe(true);

    const events = await page.evaluate(() => (window as any).dataLayer || []);
    expect(events.some((e: any) => e.event === 'form_submit')).toBe(true);
  });

  test('squeeze page (/checklist-cap3) hiển thị ảnh mockup và gắn sẵn bộ thu UTM', async ({ page }) => {
    await page.goto('/checklist-cap3?utm_source=facebook&utm_campaign=cap3_2026');

    await expect(page.locator('h1').first()).toBeVisible();
    await expect(page.locator('img.mimg')).toBeVisible();

    const utm = await page.evaluate(() => (window as any).__vaUTM && (window as any).__vaUTM());
    expect(utm).toMatchObject({
      utm_source: 'facebook',
      utm_campaign: 'cap3_2026',
    });
  });

  test('trang cảm ơn (/cam-on) gỡ PII khỏi thanh địa chỉ nhưng vẫn chào đúng tên phụ huynh', async ({ page }) => {
    await page.goto('/cam-on?name=Anh%20Dương&phone=0909123456&email=test@truongvietanh.com');

    await expect(page.locator('#thankyou-text')).toContainText('Anh Dương');
    const currentSearch = await page.evaluate(() => window.location.search);
    expect(currentSearch).not.toContain('0909123456');
    expect(currentSearch).not.toContain('test@truongvietanh.com');
    expect(currentSearch).not.toContain('name=');
  });
});
