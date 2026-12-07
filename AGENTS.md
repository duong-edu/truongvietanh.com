# AGENTS.md — Quy tắc bắt buộc cho mọi AI Coding Agent (Codex, Antigravity, Cursor, Claude, Copilot)

> **Đọc đầy đủ [`CLAUDE.md`](./CLAUDE.md) trước khi sửa bất kỳ file nào trong repo này.**
> Tệp `AGENTS.md` này đồng bộ hướng dẫn cho tất cả các công cụ AI khác ngoài Claude Code để không agent nào lặp lại lỗi làm sập CI, mất UTM hay làm chậm tốc độ mobile.

## 1. Lệnh kiểm chứng bắt buộc trước khi kết thúc việc / trước khi `git push`

- **Kiểm tra nhanh (< 1 giây — bắt buộc sau MỌI thay đổi):**
  ```bash
  npm run verify:fast
  ```
  Chạy 39+ unit tests (Vitest) + `scripts/check-ci-contracts.mjs` (đối chiếu đồng bộ giữa `src/pages/` với `tests/e2e/`, `scripts/smoke-test.*`, `.github/workflows/ci.yml`, `wrangler.jsonc`).

- **Kiểm tra toàn diện như GitHub CI (bắt buộc khi sửa layout, form, header, `ci.yml`, hoặc xoá/đổi tên trang):**
  ```bash
  npm run verify
  ```
  Chạy: Unit tests → Astro build → `scripts/verify-build.mjs` → Playwright E2E (`tests/e2e/critical-pages.spec.ts` trên Chromium).

> Máy dev chạy `npm install` / `npm ci` sẽ tự kích hoạt `.githooks/pre-push` để chặn lệnh `git push` nếu `npm run verify:fast` báo đỏ.

## 2. Sáu điều CẤM VI PHẠM (đã từng gây lỗi thật trên production)

1. **Xoá / đổi tên trang trong `src/pages/` mà không kiểm tra hợp đồng test & redirect:**
   - Phải cập nhật `tests/e2e/*.spec.ts`, `scripts/smoke-test.mjs`, `scripts/smoke-test.sh`, `.github/workflows/ci.yml` nếu có tham chiếu.
   - Mọi redirect 301 mới đặt trong `src/staging-worker.js` (`REDIRECTS_*`), **CẤM** thêm vào `public/_redirects` (đã kịch trần 100 dynamic rules của Cloudflare — lỗi `100324`).
2. **Quên gắn UTM cho form thu lead (`POST /api/lead`):**
   - Dùng `LeadFormTwoStepEmailFirst.astro` hoặc nạp `public/js/va-utm.js` + merge `window.__vaUTM()` vào cả `partial_capture`, `full_submit` lẫn `dataLayer.push`. Mỗi phễu phải có `funnel_code` riêng. Chi tiết xem [`CLAUDE.md`](./CLAUDE.md).
3. **Render câu trả lời FAQ bằng JS hoặc lệch schema `FAQPage`:**
   - Dùng `src/components/FaqAccordion.astro` (`<details class="gi-faq-item">` mặc định đóng, nội dung câu trả lời có sẵn trong HTML tĩnh từ server) và sinh JSON-LD `FAQPage` từ cùng một mảng `faqs`.
4. **Làm chậm tốc độ tải Mobile vượt quá 2 giây hoặc làm tụt PageSpeed (đã đạt 95–99):**
   - **CẤM** đặt `opacity: 0` trên `body` hoặc phần tử Hero màn hình đầu tiên (`.wp-hero`, `.gi-hero`, `.aio-answer`), và **CẤM** gọi `getBoundingClientRect()` lúc tải trang gây forced reflow phá `content-visibility: auto`.
   - **CẤM** tắt `build.inlineStylesheets: 'always'` trong `astro.config.mjs` hoặc thêm lại Google Fonts ngoài vào `BaseLayout.astro` (font đã self-host tại `public/fonts/*.woff2`).
   - **CẤM** chèn trực tiếp `<script>` tải `googletagmanager.com/gtm.js` chặn băng thông trong `<head>` — phải dùng `gtmHeadScript(...)` từ `src/lib/gtm-loader.ts`.
   - **CẤM** nhúng ảnh `.png`/`.jpg` nặng > 300 KB cho Hero/Mockup. Chạy `npm run optimize:mockups` để sinh `.webp` nhẹ (< 180 KB) trước khi dùng trên trang.
   - **Khi sửa `public/js/*.js`:** nhớ build lại `.min.js` (nếu có) và tăng `?v=N` ở thẻ `<script>` vì `/js/*` cache 30 ngày; đồng thời **KHÔNG** nâng `Cache-Control` của HTML vượt `s-maxage=30`.
5. **Làm lộ PII trên URL trang cảm ơn (`/cam-on`):**
   - Giữ nguyên cơ chế `stripUrlPii` của `BaseLayout.astro` (gỡ `name`, `email`, `phone` khỏi URL trước khi GTM đọc `location.href`, đọc tên qua `window.__vaQS`).
6. **Gắn lại route `hoc.truongvietanh.com/*` vào `wrangler.jsonc`:**
   - App `hoc.truongvietanh.com` đã tách riêng từ 04/12/2026 — tuyệt đối không thêm lại vào `routes`.

## 3. Tài liệu bàn giao gần nhất
Xem chi tiết bối cảnh kỹ thuật và lịch sử xử lý sự cố tại: [`docs/BAN-GIAO-DEV-VA-AGENT-2026-12.md`](./docs/BAN-GIAO-DEV-VA-AGENT-2026-12.md).
