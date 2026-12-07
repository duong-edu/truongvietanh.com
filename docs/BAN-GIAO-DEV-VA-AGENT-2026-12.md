# Bàn Giao Kỹ Thuật & Prompt Chuẩn CI/CD Cho Dev & AI Agent (07/12/2026)

> **Dành cho:** Anh Dương, Alex, Lê, Hoàng, Hùng và mọi thành viên / AI Agent (Claude Code, `claude.ai/code`, Cursor, Codex, Antigravity) làm việc trên repo `truongvietanh.com`.

---

## 1. Tóm tắt Trước / Sau (đợt khắc phục 07/12/2026)

| Hạng mục | Trước (`06/12`) | Sau (`07/12`, đã lên `main` & live) |
|---|---|---|
| **GitHub Actions CI (`main`)** | Đỏ 5 tháng liên tiếp (lỗi `/v2/demo` đã xoá từ tháng 7, bỏ qua toàn bộ E2E) | **Xanh 100%** (39 unit tests + build + kiểm tra hợp đồng CI + 7 bài E2E Chromium trên `ubuntu-24.04`) |
| **Deploy to Production** | Không chạy test trước khi deploy | Tự chạy `npm test` + `scripts/verify-build.mjs` trước khi đẩy Cloudflare Workers + Smoke test sau deploy |
| **Google PageSpeed Mobile (`/`)** | **64 / 100** (`LCP 9,8s`, `Speed Index 7,9s`, `TBT 210ms`, 4 khung đầu trắng) | **95–99 / 100** (`FCP 1,1s`, `Speed Index 1,1s`, `CLS 0,016`, `A11y/BP/SEO = 100/100/100`, hiện đủ ngay khung hình 1) |
| **Tốc độ mở thực tế Mobile 4G** | Trang chủ `~6,5s` (load `21,6s`) | Trang chủ **`1,50s`**, `/hoc-phi/` **`0,95s`**, `/checklist-cap3/` **`1,27s`** |

---

## 2. Những thay đổi kỹ thuật cốt lõi (để dev sau KHÔNG ghi đè nhầm)

1. **Hệ thống CI/CD & kiểm thử tự động:**
   - Gỡ `tests/e2e/v2-demo.spec.ts` (trang `/v2/demo` đã xoá từ tháng 7), thay bằng `tests/e2e/critical-pages.spec.ts` (7 bài kiểm thử: `/`, `/hoc-phi` + FAQ đóng khớp JSON-LD `FAQPage`, form 2 bước email-trước + UTM + `dataLayer`, form SĐT-trước `/noi-tru`, `/checklist-cap3`, `/cam-on` gỡ PII URL).
   - `.github/workflows/ci.yml` chốt runner `ubuntu-24.04` (tương thích Playwright `1.59.1`), dùng `node scripts/verify-build.mjs` và `node scripts/check-ci-contracts.mjs`.
   - `.github/workflows/deploy.yml` chạy `npm test` + `node scripts/verify-build.mjs` trước khi deploy Cloudflare Workers.
   - `scripts/astro-cli.mjs` + `scripts/serve-dist.mjs` + `playwright.config.ts` hỗ trợ chạy mượt trên cả Windows, macOS và Linux.

2. **Kiến trúc giữ tốc độ Mobile `< 2s` & PageSpeed `95–99`:**
   - **`astro.config.mjs`:** bật `build.inlineStylesheets: 'always'` — loại bỏ toàn bộ 4 file CSS chặn hiển thị (`render-blocking`) và lỗi redirect `%40` của `index@_@astro.css`.
   - **`HeroSection.astro`:** chuyển ảnh nền Hero sang `<picture><img>`, nhúng thẳng ảnh mobile `public/hero-bg-home-mobile.webp` (~5,3 KB) dạng `data:image/webp;base64,...` để triệt tiêu hoàn toàn chờ mạng LCP trên mobile; desktop (`>= 769px`) vẫn tải `/hero-bg-home.webp` độ phân giải đầy đủ.
   - **Self-host Fonts (`public/fonts/*.woff2`):** tự phục vụ `Inter` + `Montserrat` (bản tiếng Việt & Latin) ngay trên `truongvietanh.com/fonts/` (`Cache-Control: 1 năm immutable`) kèm fallback khớp metric — không còn gọi Google Fonts ngoài trên `BaseLayout`.
   - **Triệt tiêu Forced Reflow & tối ưu INP:** `BaseLayout.astro` dùng `IntersectionObserver` thuần cho `.reveal` (bỏ `getBoundingClientRect()`), bỏ hiệu ứng `shimmer` chạy nền ở ảnh lazy, nhúng sẵn CSS form vuông (`#vn-forms-square`) & nút ngôn ngữ (`#va-lang-css`), thêm bộ đo `INP` đẩy lên `dataLayer`. `public/js/phone-vn.js` bỏ qua input trong `[hidden]` và tách pha đọc/ghi trong `rAF`.
   - **Tài nguyên JS & Cache:** nén `public/js/va-lang.min.js` và `public/js/lead-form-2step.min.js`, thêm logo mobile `public/logo-vietanh-280.webp`, nén 30 ảnh `public/mockup-*.webp` (tiết kiệm 62 MB), nâng cache `/js/*` & ảnh lên 30 ngày (`public/_headers`, dùng `?v=3` để bust cache khi sửa JS). **Giữ nguyên** HTML `s-maxage=30` vì còn 108 trang con dùng `/_astro/*.js` theo hash.
   - **Nạp GTM an toàn (`src/lib/gtm-loader.ts`):** khởi tạo `window.dataLayer` + `'gtm.start'` đồng bộ ở `0ms`; nạp `gtm.js` sau `rAF + 50ms` khi có tương tác đầu tiên (bảo vệ INP) và giãn 2 container cách nhau `400ms`, hoặc tự nạp sau `6,5s` khi trang đã ổn định.

3. **Lưu ý ngoài repo (trên Cloudflare Dashboard):**
   - Toàn bộ cảnh báo từ code repo đã sạch 100%. Nếu muốn khoá cứng PageSpeed Mobile `98–100` mọi lượt đo, admin Cloudflare kiểm tra tắt **Cloudflare Zaraz** (hiện đang chạy hàm rỗng) và bỏ trùng **Google Tag Gateway (`/xv1z/` — 178 KiB)** nếu mã `AW-17860551684` đã chạy trong GTM.

---

## 3. Quy trình bắt buộc cho mọi Dev (3 bước, tự động chống lỗi)

1. **Làm 1 lần trên máy cá nhân sau khi pull bản mới:**
   ```bash
   git pull && npm install
   ```
   *(Tự động kích hoạt `.githooks/pre-push` chặn đẩy code lỗi và cập nhật sẵn quy tắc trong `CLAUDE.md` + `AGENTS.md`.)*
2. **Kiểm tra trước khi push:**
   - Sửa nội dung / sửa nhỏ: `npm run verify:fast` (< 1 giây — chạy 39 unit tests + kiểm tra hợp đồng CI).
   - Sửa layout, header, form lead, CI, hoặc xoá/đổi tên trang: `npm run verify` (chạy trọn bộ Unit test + Build + Verify dist + Playwright E2E giống hệt GitHub CI).
3. **Khi sửa `public/js/va-lang.js` hoặc `public/js/lead-form-2step.js`:**
   - Tạo lại bản `.min.js` tương ứng và tăng `?v=N` trong thẻ `<script>` (vì `/js/*` cache 30 ngày).
   - Khi thêm ảnh `public/mockup-*.png`: chạy `npm run optimize:mockups` để tự sinh `.webp` nhẹ.

---

## 4. 📋 PROMPT BÀN GIAO CHUẨN (copy-paste cho mọi session AI / dev lần sau)

> Dán nguyên khung dưới đây vào **mọi cửa sổ chat AI mới hoặc đang chat dở** (Claude Code, Codex, Cursor, Antigravity, `claude.ai/code`) trước khi chỉnh sửa `truongvietanh.com` — đảm bảo CI/CD luôn xanh và tốc độ mobile không bao giờ bị tụt lại:

```text
Trước khi chỉnh sửa repo `truongvietanh.com`, hãy làm đúng quy trình chuẩn CI/CD & tối ưu hiệu năng sau:

1. Đồng bộ & đọc quy tắc:
   - Chạy `git status` (cất gọn việc đang dở nếu có), cập nhật mới nhất từ `origin/main` và chạy `npm install` (để bật hook `.githooks/pre-push`).
   - Đọc đầy đủ `AGENTS.md`, `CLAUDE.md` và `docs/BAN-GIAO-DEV-VA-AGENT-2026-12.md`.

2. Quy tắc CI/CD (TUYỆT ĐỐI không làm đỏ lại CI):
   - Khi xoá, ẩn hoặc đổi tên bất kỳ trang nào trong `src/pages/`: phải cập nhật đồng bộ `tests/e2e/`, `scripts/smoke-test.mjs`, `scripts/smoke-test.sh`, `.github/workflows/ci.yml`, `scripts/verify-build.mjs`.
   - Redirect 301 mới đặt trong `src/staging-worker.js` (`REDIRECTS_*`), CẤM thêm vào `public/_redirects` (đã kịch trần 100 dynamic rules của Cloudflare — lỗi 100324).
   - KHÔNG đổi runner CI khỏi `ubuntu-24.04` (nếu chưa nâng Playwright tương ứng) và KHÔNG thêm lại route `hoc.truongvietanh.com/*` vào `wrangler.jsonc`.

3. Quy tắc giữ PageSpeed Mobile 95+ & tốc độ < 2s:
   - CẤM đặt `opacity: 0` trên `body` hoặc Hero màn hình đầu (`.wp-hero`, `.gi-hero`, `.aio-answer`); CẤM gọi `getBoundingClientRect()` lúc tải trang gây forced reflow.
   - GIỮ NGUYÊN `build.inlineStylesheets: 'always'` trong `astro.config.mjs`, font self-host tại `public/fonts/*.woff2`, ảnh Hero mobile inline trong `HeroSection.astro`, và nạp GTM qua `gtmHeadScript(...)` trong `src/lib/gtm-loader.ts`.
   - Ảnh Hero/Mockup mới phải là `.webp` < 180 KB (chạy `npm run optimize:mockups` nếu thêm `mockup-*.png`).
   - Nếu sửa `public/js/va-lang.js`, `public/js/lead-form-2step.js` hoặc `public/js/phone-vn.js`: nhớ build lại file `.min.js` (nếu có) và tăng `?v=N` ở thẻ `<script>` vì `/js/*` cache 30 ngày.
   - KHÔNG nâng cache HTML vượt `s-maxage=30`, KHÔNG làm hỏng `stripUrlPii` trên `/cam-on`, KHÔNG bỏ UTM (`window.__vaUTM()`) của form lead và giữ FAQ dùng `FaqAccordion.astro` khớp schema `FAQPage`.

4. Bắt buộc kiểm chứng trước khi kết thúc / push:
   - Sửa nhỏ: chạy `npm run verify:fast` (bắt buộc xanh).
   - Sửa layout, header, form, CI, worker hoặc xoá/đổi tên trang: chạy `npm run verify` (bắt buộc xanh toàn bộ unit test + build + verify-build + Playwright E2E) và nhớ revert các file audit tự sinh (`public/sitemap-*.csv`, `src/data/sitemap-audit.json`) nếu không nằm trong phạm vi task.

Xác nhận đã nắm đủ quy tắc trên rồi thực hiện yêu cầu tiếp theo.
```
