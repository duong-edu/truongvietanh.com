# Bàn Giao Kỹ Thuật Cho Toàn Bộ Dev & AI Agent (07/12/2026)

> **Dành cho:** Anh Dương, Alex, Lê, Hoàng, Hùng và mọi thành viên / AI Agent (Claude Code, `claude.ai/code`, Cursor, Codex, Antigravity) đang cùng chỉnh sửa `truongvietanh.com`.

---

## 1. Chuyện gì đã xảy ra & vì sao phải đồng bộ lần này?

### 1.1. CI trên GitHub đỏ suốt 5 tháng (08/07 → 06/12/2026)
- Ngày 08/07/2026, commit `011eff81` xoá trang nháp `src/pages/v2/demo.astro` (đúng chủ trương vì dữ liệu seed cũ làm sập build).
- Tuy nhiên **3 nơi vẫn còn gọi cứng `/v2/demo`**:
  1. `.github/workflows/ci.yml` (bước `Verify v2 demo page built`)
  2. `tests/e2e/v2-demo.spec.ts` (8 bài kiểm thử trình duyệt)
  3. `scripts/smoke-test.mjs` (mục kiểm tra V2 demo)
- Do `deploy.yml` chạy độc lập với `ci.yml`, web vẫn lên production bình thường nhưng:
  - Toàn bộ bước kiểm thử trình duyệt Playwright E2E bị bỏ qua suốt 5 tháng.
  - Mỗi lần bất kỳ ai (kể cả anh Dương sửa `/hoc-phi` ngày 29/11) đẩy code lên `main`, GitHub đều gửi email báo đỏ gây hoang mang không biết code mình vừa sửa có làm hỏng web hay không.

### 1.2. Tốc độ tải trang trên điện thoại rất chậm (~6,5 giây mới hiện trang chủ)
Đo thực tế bằng Chrome Mobile giả lập 4G trên trang chủ `truongvietanh.com` trước khi sửa:
- **FCP / LCP = 6.472 ms (~6,5 giây màn hình trắng)**, thanh tải trình duyệt quay **21,6 giây** (64 requests).
- **4 nguyên nhân gốc rễ:**
  1. `BaseLayout.astro` đặt `body { animation: pageIn }` (`from { opacity: 0 }`) cộng thêm JS cuối trang gắn `.reveal { opacity: 0 }` lên **cả khối Hero màn hình đầu tiên** — trình duyệt tải xong HTML vẫn tự giấu trang đi chờ tải và thực thi xong hàng MB script.
  2. Nạp đồng thời **2 container Google Tag Manager** (`GTM-TMPPWX29` + `GTM-KPL2NSR9` → kéo theo GA4, Google Ads, Facebook Pixel, TikTok Pixel > 826 KB JS nén / > 2 MB giải nén) và `<script src="/js/va-utm.js">` chặn render ngay đầu thẻ `<head>`, tranh băng thông 4G với CSS và ảnh Hero.
  3. Ảnh nền Hero các trang trụ (`.gi-hero` như `/hoc-phi`, `/gioi-thieu`) tải file `banner-chinh.jpg` nặng **610 KB** từ domain phụ; **20 trang squeeze landing** (`/checklist-cap3`, `/50-truong-dh-xet-ielts`, v.v.) tải thẳng file `mockup-*.png` nặng **2,2 MB – 2,56 MB / ảnh**.
  4. *(Đã xem xét nhưng KHÔNG đổi)* Cache HTML ở biên Cloudflare chỉ 30 giây. Không tăng được vì mỗi lần build CSS/JS trong `/_astro/` đổi tên theo hash, cache HTML lâu sẽ trả HTML cũ trỏ tới CSS đã bị xoá → vỡ giao diện sau deploy.

---

## 2. Những gì đã được khắc phục trong đợt này

1. **Khôi phục xanh toàn bộ CI & bộ kiểm thử E2E thật:**
   - Đổi bước kiểm tra trong `.github/workflows/ci.yml` và bổ sung vào `.github/workflows/deploy.yml` bằng script `node scripts/verify-build.mjs` (kiểm tra trang chủ, `/hoc-phi`, `/tuyen-sinh`, `/noi-tru`, `/cam-on`, `/hinh-anh` >= 50 album, `va-utm.js`, `sitemap-index.xml`).
   - Gỡ `tests/e2e/v2-demo.spec.ts` (trang `/v2/demo` đã xoá) và thay bằng `tests/e2e/critical-pages.spec.ts` kiểm thử thực tế 7 luồng sống còn: Trang chủ, `/hoc-phi` + khớp số câu FAQ với JSON-LD `FAQPage`, form 2 bước Email-trước (validate + `partial_capture` + UTM + `form_submit` vào `dataLayer`), form 2 bước SĐT-trước (`/noi-tru`), Squeeze page (`/checklist-cap3`), và gỡ PII trên URL `/cam-on`.
   - Sửa `playwright.config.ts` dùng máy chủ tĩnh nội bộ `scripts/serve-dist.mjs` (cổng `4322`, không còn treo vì `npx serve` hỏi tương tác `(y)`) và tự dùng Google Chrome có sẵn trên máy dev nếu chưa tải Chromium rời.
   - Bọc lệnh Astro qua `scripts/astro-cli.mjs` để `npm run dev` / `npm run build` chạy mượt trên **cả macOS, Linux lẫn Windows**.

2. **Tối ưu tốc độ Mobile về dưới 2 giây (an toàn 100% cho SEO/AEO và Tracking Ads):**
   - Gỡ `pageIn` (`opacity: 0` trên `body`), loại trừ phần tử màn hình đầu khỏi `.reveal`, tách pha đọc/ghi trong `BaseLayout.astro` tránh forced layout, thêm `content-visibility: auto` cho 10 section dưới fold của trang chủ và `footer.site-footer`, và thu hẹp `text-wrap: balance` trong `src/styles/chong-mo-coi-chu.css` (bỏ `div, span, a, button` cấu trúc để không phải tính lại layout hàng nghìn khối).
   - Giữ chỗ cố định cho `[data-va-lang]` và thêm `@font-face` `Inter Fallback` khớp metric giúp triệt tiêu nhảy khung hình (`CLS = 0`).
   - Inline rút gọn `public/js/va-utm.js` (~760 byte) và tách CSS/JS lặp lại của `LeadFormTwoStepEmailFirst.astro` ra file dùng chung `public/js/lead-form-2step.js` (giảm ~30 KB HTML trên trang chủ và `/hoc-phi`, có canh 200 OK trong `verify-build.mjs` và `smoke-test.sh`).
   - Chuyển nạp GTM sang `src/lib/gtm-loader.ts`: `window.dataLayer` và `'gtm.start'` vẫn chạy đồng bộ ở mili-giây `0`, còn file nặng `gtm.js` tải ngay khi người dùng chạm/cuộn màn hình hoặc `800ms` sau `window.load` (tối đa `2.500ms`). Mọi sự kiện đẩy vào `dataLayer` trước đó vẫn được GTM xử lý khi nạp xong.
     - ⚠️ **Đánh đổi cần anh Dương biết:** khách thoát trang trong ~1–2,5 giây đầu (chưa chạm màn hình) sẽ không được GA4/Pixel ghi `page_view` → số lượt xem trang trên GA4/Facebook/TikTok có thể giảm nhẹ so với trước (lead và form_submit không bị ảnh hưởng). Đo thử 07/12: nếu tải GTM ngay, LCP trang chủ trên 4G là 1,6–2,5s (chưa cộng TTFB thật ~0,5s) → không giữ được mốc dưới 2s.
   - Tạo ảnh Hero bản mobile `760px` (`hero-bg-home-mobile.webp` **14,2 KB**, `hero-banner-chinh-mobile.webp` **14,5 KB**), nén `banner-chinh.jpg` (610 KB) thành `/hero-banner-chinh.webp` (**42,5 KB**), sinh 30 file `public/mockup-*.webp` cỡ `640px` (~52–93 KB, **tiết kiệm 62,0 MB**, giữ nguyên toàn bộ `.png` gốc), gỡ render-blocking Google Fonts & preload ảnh mockup trên 20 trang squeeze, và thay toàn bộ ảnh Zalo ngoài (`page.zalo.me`) bằng SVG inline.
   - Tăng cache biên cho ảnh tĩnh (`.webp/.png/.jpg/logo`: `s-maxage=604800`) và gỡ dòng `Cache-Control` chung ở `/*` trong `public/_headers` (trước đây nó gộp với rule ảnh, sinh header trùng lặp). **Giữ nguyên** cache HTML `s-maxage=30` (lý do ở mục 1.2.4).
   - **Kết quả đo trung vị 5 lượt (Chrome iPhone 13, mạng 4G, CPU chậm 3x):** Trang chủ `LCP = 0,96s · CLS = 0`, `/hoc-phi` `LCP = 0,78s · CLS = 0`, `/checklist-cap3` `LCP = 1,31s · CLS = 0` (cộng thêm ~0,3–0,5s TTFB thật ngoài Internet vẫn chắc chắn **dưới 2 giây**).

---

## 3. Cơ chế tự động bảo vệ trên máy mọi Dev (Không cần nhớ thủ công!)

Chỉ cần mỗi thành viên chạy:
```bash
git pull
npm install
```
Hệ thống sẽ **tự động kích hoạt 3 lớp bảo vệ** trên máy đó:

| Lớp bảo vệ | Cơ chế hoạt động | Tác dụng |
|---|---|---|
| **1. Tự động dạy AI Agent** | Cặp file [`CLAUDE.md`](../CLAUDE.md) + [`AGENTS.md`](../AGENTS.md) ở thư mục gốc | Claude Code, `claude.ai/code`, Codex, Cursor, Antigravity tự động đọc mỗi khi mở project — không cần dặn lại bằng miệng. |
| **2. Chặn ngay lúc `npm run build` & `git push`** | `.githooks/pre-push` + `scripts/check-ci-contracts.mjs` | Nếu ai xoá/đổi tên trang mà còn bài test E2E / smoke test / `ci.yml` trỏ vào, hoặc lỡ thêm lại `hoc.truongvietanh.com` vào `wrangler.jsonc`, lệnh `build`/`push` sẽ dừng lại trong **0,2 giây** và chỉ rõ tên file + dòng cần sửa. |
| **3. Chặn trước khi Deploy trên GitHub** | `verify-build.mjs` trong cả `ci.yml` và `deploy.yml` | Đảm bảo không bao giờ deploy bản build thiếu trang trụ, mất form lead, hoặc `/hinh-anh` bị trắng album. |

### Bảng lệnh chuẩn hàng ngày cho Dev
- `npm run verify:fast` — Kiểm tra nhanh Unit test + Hợp đồng CI (**< 1 giây**, tự chạy khi `git push`).
- `npm run verify` — Chạy trọn bộ giống hệt GitHub CI trên máy (**Unit test + Build + Verify dist + Playwright E2E**).
- `npm run optimize:mockups` — Tự động nén mọi ảnh `public/mockup-*.png` nặng (> 300 KB) sang `.webp`.

---

## 4. 📋 ĐOẠN LỆNH COPY-PASTE CẬP NHẬT CON AI AGENT ĐANG MỞ DỞ

> Nếu bạn đang có một cửa sổ chat Claude Code / Cursor / Codex / Antigravity mở sẵn từ trước (chưa đọc lại repo sau khi `git pull`), chỉ cần **copy nguyên khung dưới đây dán cho nó** một lần duy nhất:

```text
Hãy chạy `git pull && npm install`, sau đó đọc kỹ lại toàn bộ `CLAUDE.md` và `AGENTS.md` vừa được cập nhật ở thư mục gốc trước khi làm bất kỳ việc gì tiếp theo.

Ghi nhớ các quy tắc bắt buộc mới của repo truongvietanh.com:
1. Trước khi báo hoàn thành hoặc git push: bắt buộc chạy `npm run verify:fast` (và chạy `npm run verify` nếu có sửa layout, header, form lead, hoặc xoá/đổi tên trang trong `src/pages/`).
2. Nếu xoá hoặc ẩn trang trong `src/pages/`: phải cập nhật `tests/e2e/`, `scripts/smoke-test.*` và thêm redirect 301 vào `src/staging-worker.js` (CẤM thêm vào `public/_redirects`).
3. Giữ tốc độ mobile < 2s: KHÔNG đặt `opacity: 0` trên `body`/Hero màn hình đầu; nạp GTM qua `gtmHeadScript` trong `src/lib/gtm-loader.ts`; ảnh Hero/Mockup mới phải dùng `.webp` (< 200 KB, chạy `npm run optimize:mockups` nếu thêm `mockup-*.png`).
4. KHÔNG thêm lại route `hoc.truongvietanh.com/*` vào `wrangler.jsonc`.
```
