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

/* Khách đã trả lời bảng cookie (bảng nằm ở đáy, có bài thử riêng ở cuối tệp) */
const daChonCookie = async ({ context, baseURL }: { context: import('@playwright/test').BrowserContext; baseURL?: string }) => {
  await context.addCookies([{ name: 'va_cookie', value: 'no', url: baseURL! }]);
};

test.describe('Critical pages & lead-capture flows', () => {
  test.beforeEach(daChonCookie);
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

  // 18/12/2026: mọi form mặc định hỏi họ tên + SĐT trước, email sau và không bắt buộc.
  test('form mặc định SĐT-trước (/hoc-phi): báo lỗi khi thiếu tên hoặc SĐT sai', async ({ page }) => {
    await page.goto('/hoc-phi');
    // 23/12/2026: form nằm trong bài, bấm lớp của con thì ô họ tên và điện thoại mới mở.
    await page.getByRole('button', { name: 'Lớp 6', exact: true }).click();
    const form = page.locator('form.lead-form[data-phone-first]').first();
    const nextBtn = form.locator('[data-action="next-step"]');
    await nextBtn.click();
    await expect(form.locator('input[name="phone"]')).toHaveClass(/error/);
    await form.locator('input[name="parent_name"]').fill('Nguyễn Văn Test');
    await form.locator('input[name="phone"]').fill('12345');
    await nextBtn.click();
    await expect(form.locator('input[name="phone"]')).toHaveClass(/error/);
  });

  test('form mặc định SĐT-trước (/hoc-phi): bước 1 gửi partial_capture kèm UTM, bước 2 bỏ trống email vẫn gửi được', async ({ page }) => {
    const capturedPayloads: any[] = [];
    await page.route('**/api/lead', async (route) => {
      const raw = route.request().postData() || '{}';
      try { capturedPayloads.push(JSON.parse(raw)); } catch {}
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
    });
    await page.goto('/hoc-phi?utm_source=google&utm_medium=cpc&utm_campaign=ci_e2e&pke_mkter=hung');
    await page.getByRole('button', { name: 'Lớp 6', exact: true }).click();
    const form = page.locator('form.lead-form[data-phone-first]').first();
    await form.locator('input[name="parent_name"]').fill('Nguyễn Văn Test');
    await form.locator('input[name="phone"]').fill('0912345678');
    await form.locator('[data-action="next-step"]').click();
    await expect(form.locator('[data-step="2"]')).toBeVisible();
    await expect.poll(() => capturedPayloads.some((p) => p.step === 'partial_capture')).toBe(true);
    const partial = capturedPayloads.find((p) => p.step === 'partial_capture');
    expect(partial.utm_source).toBe('google');
    expect(partial.pke_mkter).toBe('hung');
    expect(partial.schoolLevel).toBe('lop-6');
    const events = await page.evaluate(() => (window as any).dataLayer || []);
    expect(events.some((e: any) => e.event === 'form_submit')).toBe(true);
  });

  // Form nằm trong bài: hộp mời tham quan không được che lên lúc khách đang chọn lớp.
  test('bấm nút trong banner (/hoc-phi) tới form thì hộp mời tham quan không chen ngang', async ({ page }) => {
    await page.goto('/hoc-phi');
    await page.locator('.tc-dau a[href="#dang-ky"]').click();
    await expect(page.locator('.dk-con')).toBeInViewport();
    await page.mouse.wheel(0, 80);
    await page.waitForTimeout(800);
    await expect(page.locator('#bvInvite')).toBeHidden();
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
    await page.getByRole('button', { name: 'Lớp 10', exact: true }).click();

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

// 20/12/2026: popup gửi xong ở lại popup; form trên trang vẫn chuyển sang /cam-on; ô số chọn được mã vùng.
test.describe('Popup và ô chọn mã vùng', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  // Không gửi lead thật, không bắn pixel quảng cáo trong lúc kiểm.
  test.beforeEach(daChonCookie);
  test.beforeEach(async ({ page }) => {
    await page.route(/googletagmanager|google-analytics|facebook\.(net|com)|tiktok|zzcdn/, (route) => route.abort());
    await page.route('**/api/lead', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: '{"success":true}' }),
    );
  });

  test('popup: gửi xong ở lại popup, vẫn có sự kiện đo lường và cờ đã gửi', async ({ page }) => {
    const gui: any[] = [];
    page.on('request', (r) => { if (r.url().includes('/api/lead')) gui.push(r.postDataJSON()); });
    await page.goto('/?xem-loi-moi');
    const popup = page.locator('#bvInvite');
    await expect(async () => {
      // Trang chủ có dải chọn lớp nên popup đợi tới giữa trang, và không mở khi dải đó đang trên màn hình
      await page.mouse.wheel(0, 2000);
      await expect(popup).toBeVisible({ timeout: 500 });
    }).toPass();

    // Chọn mã vùng ngay trong popup: bảng chọn không được đóng popup.
    await popup.locator('[data-cc-nut]:visible').click();
    const bang = popup.locator('dialog.cc-hop[open]');
    await expect(bang).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(bang).toBeHidden();
    await expect(popup).toBeVisible();

    await popup.locator('input[name="parent_name"]:visible').fill('Kiểm thử');
    await popup.locator('input[name="phone"]:visible').fill('0912345678');
    await popup.locator('[data-action="next-step"]').click();
    // Chạm nhanh hai lần: lệnh gửi ngay sau khi đổi bước phải bị bỏ qua.
    await popup.locator('.form-btn--submit').click();
    await expect(popup.locator('[data-step="success"]')).toBeHidden();
    await page.waitForTimeout(700);
    await popup.locator('.form-btn--submit').click();
    await expect(popup.locator('[data-step="success"]')).toBeVisible();
    await page.waitForTimeout(2200); // form thường chuyển trang sau 1,5 giây

    expect(new URL(page.url()).pathname).toBe('/');
    await expect(popup).toBeVisible();
    const suKien = await page.evaluate(() => (window as any).dataLayer.map((e: any) => e && e.event));
    expect(suKien).toContain('form_submit');
    expect(suKien).toContain('virtual_page_view');
    expect(await page.evaluate(() => localStorage.getItem('va_form_submitted'))).toBe('1');
    expect(gui.at(-1)).toMatchObject({ step: 'full_submit', source: 'popup-hung', tags: ['popup-hung'] });

    // Đăng ký thêm (ví dụ con thứ hai): nút gửi phải dùng lại được.
    await popup.locator('[data-action="reset-form"]').click();
    const nutGui = popup.locator('.form-btn--submit');
    await expect(nutGui).not.toHaveClass(/form-btn--loading/);
    await expect(nutGui).not.toHaveText('Đang gửi...');
  });

  test('form trên trang: chọn Úc bằng bàn phím, gửi +61 và vẫn chuyển sang /cam-on', async ({ page }) => {
    const gui: any[] = [];
    page.on('request', (r) => { if (r.url().includes('/api/lead')) gui.push(r.postDataJSON()); });
    await page.goto('/noi-tru');
    await page.getByRole('button', { name: 'Lớp 10', exact: true }).click();
    const form = page.locator('form.lead-form[data-phone-first]').first();
    await form.locator('input[name="parent_name"]').fill('Kiểm thử');

    await form.locator('[data-cc-nut]').focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.type('uc');
    await page.keyboard.press('Enter');
    await expect(form.locator('[data-cc-nut]')).toContainText('+61');
    await expect(form.locator('input[name="phone"]')).toBeFocused();

    await page.keyboard.type('0412 345 678');
    await form.locator('[data-action="next-step"]').click();
    await page.waitForTimeout(700);
    await form.locator('.form-btn--submit').click();
    await page.waitForURL(/\/cam-on/);
    expect(gui.at(-1)).toMatchObject({ step: 'full_submit', phone: '+61412345678' });
  });
});

test.describe('Bảng cookie', () => {
  test('Lựa chọn → Lưu: công tắc tắt sẵn, ghi "no" và không hỏi lại', async ({ page, context }) => {
    await page.route('**/api/cookie', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
    await page.goto('/hoc-phi');
    const bang = page.locator('#ck-bang');
    await expect(bang).toBeVisible();
    await bang.locator('[data-ck="chon"]').click();
    await expect(bang.locator('.ck__tat')).not.toBeChecked();
    await bang.locator('[data-ck="chon"]').click();
    await expect(bang).toBeHidden();
    expect((await context.cookies()).find((c) => c.name === 'va_cookie')?.value).toBe('no');
  });

  test('khách đang điền form thì bảng không chen ngang', async ({ page }) => {
    // Bấm vào ô ngay khi trang dựng xong: máy chậm thì bảng (hẹn 1,5 giây) đã hiện trước lúc bài thử kịp bấm
    await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => document.querySelector<HTMLElement>('form.lead-form input[name="parent_name"]')?.focus()));
    await page.goto('/dat-lich-tham-quan'); // trang có form mở sẵn
    await expect(page.locator('form.lead-form input[name="parent_name"]').first()).toBeFocused();
    await page.waitForTimeout(2500);
    await expect(page.locator('#ck-bang')).toBeHidden();
  });
});
