# Hướng dẫn dự án — truongvietanh.com

Astro static site, deploy lên Cloudflare Workers. **Deploy = push lên nhánh `main`** →
GitHub Actions tự build (cần secret Directus) + `wrangler deploy`. Không build/deploy tay
trừ khi có token Directus hợp lệ trong `.env` (token mặc định thường đã bị thu hồi).

## ⚠️ BẮT BUỘC: Landing page / form thu lead phải gắn UTM

Mọi trang có form gửi lead (`POST /api/lead`) PHẢI bắt UTM để phân biệt **lead quảng cáo
vs organic**. Khi TẠO hoặc SỬA bất kỳ landing page / form lead nào:

**1. Nạp bộ thu dùng chung rồi merge kết quả vào mọi body POST tới `/api/lead`.**
KHÔNG chép lại code UTM vào từng trang nữa — dùng `public/js/va-utm.js`:

```html
<script src="/js/va-utm.js" is:inline></script>   <!-- đặt TRƯỚC script dùng nó -->
```
```js
Object.assign(BODY_OBJECT, (window.__vaUTM ? window.__vaUTM() : {}))
```

`window.__vaUTM()` đọc UTM từ URL, giữ qua `sessionStorage` (bền khi F5 / form nhiều bước),
fallback `direct/none`, kèm `page_url` để worker bắt `fbclid`/`gclid` khi ads quên gắn UTM.
Nó cũng xử lý 2 lỗi mà bản inline cũ mắc phải (đã tái hiện trên production 27/07/2026):
- **Lần chạm mới ghi đè trọn bộ** — bản cũ lưu từng khoá rời nên `utm_content`/`utm_term`
  của quảng cáo trước còn dính vào lead của quảng cáo sau trong cùng phiên.
- **`pke_mkter` và `utm_pke_mkter` là một** — file UTM builder của team sinh ra `pke_mkter`
  (không tiền tố), link cũ dùng `utm_pke_mkter`; giữ cả hai thì worker ưu tiên nhầm cái cũ
  và ghi sai người chạy. Nay chỉ trả về đúng khoá `pke_mkter`.

Áp cho CẢ lệnh partial-capture (bước 1) LẪN submit chính, và cho `dataLayer.push` nếu có.

> Trang cũ còn giữ bản inline `window.__vaUTM||(window.__vaUTM=function(){…})` làm dự phòng:
> file dùng chung nạp được thì nó thắng, không nạp được thì bản inline vẫn chạy. Trang MỚI
> chỉ cần thẻ `<script src>` ở trên, không cần chép lại đoạn inline.

**2. `funnel_code` phải là mã RIÊNG cho mỗi trang** (vd `squeeze-hoc-bong-2026`). Đây là
thứ hiện ở cột "Diễn giải nguồn MKT" trong Pancake.

**3. KHÔNG cần sửa worker.** `src/staging-worker.js` (hàm `channelLabel`) tự phân loại
Google/Facebook/TikTok/Zalo/Organic từ `utm_source` + `fbclid`/`gclid` trong `page_url`,
rồi ghi `dien_giai_nguon_mkt = "<funnel> (<kênh>)"`.

**Trang mẫu tham chiếu (copy từ đây):** `src/pages/checklist-cap3.astro` — squeeze 2 bước,
UTM đầy đủ. Layout dùng chung đã tích hợp sẵn: `MamNonHookLayout`, `TraiHeLandingLayout`,
`DarkLPLayout`, component `LeadFormTwoStepEmailFirst*`.

**Tự kiểm sau khi tạo trang:** `grep -c "va-utm.js" <file>` phải ra ≥1 (trang cũ có thể thay
bằng `grep -c utm_pke_mkter <file>` ≥1). Nếu = 0 là quên gắn UTM.

> Lưu ý: "link UTM" (`?utm_source=...`) là URL đích khai báo khi set-up quảng cáo trên
> Facebook/Google, KHÔNG nằm trong code trang. Code trang chỉ ĐỌC UTM từ URL người dùng vào.

## Lọc lead ở máy chủ: trùng, rác, gửi dồn dập (31/12/2026)

`/api/lead` lọc lead trước khi chuyển sang CRM. Mã: `src/lib/loc-lead.js`; mọi ngưỡng nằm trong
`NGUONG` ở đầu tệp đó.

- **Trùng** = cùng số + cùng tên (form không có số: cùng email + cùng tên) đã chuyển rồi, và lần này
  không kể thêm điều gì mới. Vẫn trả "thành công", vẫn ghi nhận, vẫn gửi email tài liệu và gắn thẻ GHL,
  nhưng **không đẩy Pancake, không báo Zalo/email cho tư vấn viên, không tạo cơ hội mới**. Không hết hạn.
  Khác số, cùng số khác tên, hoặc cùng người nhưng có điều mới (email, khối lớp, ghi chú…) thì chuyển
  như thường; lời báo ghi "bổ sung thông tin" thay vì "lead mới". Muốn người cũ không bao giờ được chuyển
  lại, kể cả khi có điều mới: đặt `NGUONG.CHUYEN_TIN_BO_SUNG = false`.
- **Rác**: số ảo (`0900000000`, `0912345678`, `0909090909`…) và tên gõ bừa (`asdasd`, `....`) trả 400
  kèm `code` + `field`; chèn link hoặc ô bẫy có chữ thì trả "thành công" nhưng không chuyển đi đâu.
- **Gửi dồn dập**: chặn theo địa chỉ mạng, theo số điện thoại, theo từng người (xem `NGUONG`).
- **Kho**: hai bảng `lead_da_gui`, `lead_nhat_ky` trong D1 `ANALYTICS_DB`, worker tự tạo ở lần chạy đầu.
  Chỉ lưu dấu băm, không lưu tên, số, email hay IP. Kho hỏng hoặc chậm thì lead đi như trước khi có bộ lọc.
- **Số liệu**: `GET /api/analytics/lead-loc?from=YYYY-MM-DD&to=YYYY-MM-DD` (cùng khoá với `/api/analytics/*`).

Khi sửa form hoặc viết test:

- **Số thử phải là số không ảo** (vd `0938417265`). `0912345678`, `0987654321` bị từ chối.
- Luật số ảo và tên rác có **hai bản phải giống nhau**: `src/lib/loc-lead.js` (máy chủ) và
  `public/js/lead-form-2step.js` (form báo lỗi ngay trên ô). `src/lib/loc-lead.test.ts` so hai bản.
- Body gửi `/api/lead` có khoá mới chỉ mang tính kỹ thuật (mã phiên, token, tên trang…) thì thêm khoá đó
  vào `KHOA_BO` trong `loc-lead.js`. Không thêm thì lần gửi nào cũng bị coi là "có tin mới", hết lọc trùng.
- Lead có số mà không đẩy Pancake thì **đừng** trả `results.pancake.skipped`: `public/js/va-quiz16.js`
  coi dấu đó là gửi hỏng và báo lỗi cho phụ huynh.

## FAQ trên trang: gập lại, dùng component dùng chung

Chốt 01/09/2026. **Mọi khối FAQ dùng `src/components/FaqAccordion.astro`** — mặc định đóng,
bấm câu hỏi mới hiện câu trả lời. Trước đây quy ước ngược lại ("FAQ dùng h3 + p, KHÔNG dùng
`<details>`") nhưng nó chỉ nằm rải rác trong chú thích code, không có nguồn, và đã bỏ.

```astro
import FaqAccordion from '../components/FaqAccordion.astro';
...
<FaqAccordion faqs={faqs} />
```

Kiểu dáng nằm ở nhóm `.gi-faq-*` trong `src/styles/global.css`. Đừng chép CSS FAQ vào từng
trang nữa — sửa một chỗ là cả site đổi theo.

**Ràng buộc BẮT BUỘC — đây là lý do quy ước cũ tồn tại, đừng phá:**

1. Câu trả lời phải **nằm sẵn trong HTML do server dựng**, chỉ ẩn bằng CSS của `<details>`.
   **TUYỆT ĐỐI không nạp/không render câu trả lời bằng JS.** Làm vậy là nội dung biến mất
   khỏi HTML thô → bot và mô hình không đọc được → mất trắng phần AEO.
2. Trang phải tự sinh schema `FAQPage` từ **cùng một mảng `faqs`** mà component nhận, để chữ
   trong schema luôn trùng chữ hiển thị. Đây mới là thứ Google và các mô hình trích dẫn.
3. Mỗi câu nên có `id` (dạng `faq-...`) để link sâu được. Component đã tự mở đúng câu khi
   người đọc vào bằng link neo — script đó chỉ bật `open`, không sinh nội dung.

**Tự kiểm sau khi sửa FAQ:** số `<details class="gi-faq-item">` trong HTML trả về phải **bằng**
số câu trong schema `FAQPage`, và mỗi câu trả lời phải tìm thấy được trong HTML (nhớ giải mã
HTML entity trước khi so — câu có dấu ngoặc kép sẽ thành `&quot;`).

Ba trang trụ đang dùng: `/hoc-phi`, `/hoc-bong`, `/chinh-sach-ai`. Các trang khác còn FAQ mở
sẵn kiểu cũ (`/tuyen-sinh`, `/gioi-thieu`, `/chuong-trinh`, trang chủ, `blog/[slug]`) — đổi dần
khi có dịp đụng vào.

## Đa ngôn ngữ (bản 1 — máy dịch trên trình duyệt)

Dựng 01/10/2026. 8 ngôn ngữ: Việt (gốc), Anh, Hàn, Nhật, Trung, Pháp, Đức, Phần Lan.
**Nội dung gốc vẫn chỉ viết bằng tiếng Việt** — 7 ngôn ngữ kia do Google Translate dịch ngay
trên trình duyệt người xem. Toàn bộ nằm ở một file: `public/js/va-lang.js`.

- **Nút chọn ngôn ngữ**: đặt `<div data-va-lang></div>` + `<script src="/js/va-lang.min.js?v=3" is:inline defer></script>`
  (bản đọc/sửa là `public/js/va-lang.js`; mỗi khi sửa `va-lang.js` hoặc `lead-form-2step.js`, nhớ tạo lại file `.min.js` và tăng `?v=N` vì `/js/*` cache 30 ngày).
  Đã có sẵn trong `HeaderBase.astro` và `SiteHeader.astro`. Landing page không có header thì
  không có nút, nhưng vẫn tự dịch theo lựa chọn của khách (integration `va-lang` trong
  `astro.config.mjs` nạp script khi có cookie `googtrans`).
- **Link mở thẳng một ngôn ngữ**: `?lang=en|ko|ja|zh|fr|de|fi|vi`.
- **Tên riêng** (tên trường, cơ sở, đường): thêm vào mảng `GIU_NGUYEN` trong `va-lang.js`, nếu
  không máy dịch sẽ phá — "Gò Vấp" từng bị dịch sang tiếng Hàn thành "người dùng thuốc lá điện
  tử". **Tên người**: gắn `class="notranslate" translate="no"` ngay trên thẻ chứa tên.
- **Form lead**: mọi `<option>` phải có `value` (script đã tự chốt cho option thiếu), và **đừng
  lấy giá trị gửi `/api/lead` từ chữ hiển thị** (`textContent`) — chữ đó sẽ thành tiếng nước
  ngoài, dropdown Pancake không nhận và loại cả lead.
- **Giới hạn**: bot tìm kiếm và mô hình AI KHÔNG thấy bản dịch (không có URL `/en/`, không
  `hreflang`). Đây chỉ là lớp phục vụ người xem; muốn có SEO/AEO tiếng nước ngoài phải dựng
  trang dịch thật — chưa làm.

## 🛡️ BẮT BUỘC TRƯỚC KHI PUSH: Chống làm đỏ CI & giữ tốc độ Mobile < 2s (07/12/2026)

Từ tháng 07 → 12/2026, CI từng bị đỏ suốt 5 tháng chỉ vì một commit xoá `src/pages/v2/demo.astro`
mà quên cập nhật `.github/workflows/ci.yml`, `tests/e2e/` và `scripts/smoke-test.mjs`. Đồng thời
tốc độ mobile từng vọt lên **6,5 giây FCP** vì animation `opacity: 0` trên Hero, nạp 2 container GTM
chặn băng thông đầu trang và dùng ảnh PNG 2,5 MB trên landing page.

**Mọi người và AI Agent khi sửa code PHẢI tuân thủ 4 nguyên tắc sau:**

1. **Khi XOÁ, ĐỔI TÊN hoặc ẨN bất kỳ trang nào trong `src/pages/`:**
   - Bắt buộc chạy `npm run verify:fast` (mất < 1 giây, cũng đã tự chạy trong `npm run build` và `.githooks/pre-push`).
   - Script `scripts/check-ci-contracts.mjs` sẽ tự quét `tests/e2e/*.spec.ts`, `scripts/smoke-test.mjs`, `scripts/smoke-test.sh`, `.github/workflows/ci.yml` để báo ngay nếu còn bài kiểm thử nào trỏ tới trang vừa xoá.
   - Nếu trang từng chạy quảng cáo hoặc có backlink SEO, thêm redirect 301 vào bảng `REDIRECTS_*` trong `src/staging-worker.js` (**TUYỆT ĐỐI KHÔNG** thêm vào `public/_redirects` vì đã chạm trần 100 dynamic rules của Cloudflare — mã lỗi `100324`).

2. **Khi sửa giao diện chung (`BaseLayout`, header, form lead, trang trụ):**
   - Chạy trọn bộ kiểm chứng trên máy trước khi push:
     ```bash
     npm run verify
     ```
     (Chạy tuần tự: Unit test Vitest → Build Astro → `scripts/verify-build.mjs` → Playwright E2E Chromium tại `tests/e2e/critical-pages.spec.ts`).
   - **Cẩn thận thẻ HTML trong bảng Astro (`<table>`)**: viết biểu thức `{...}` lẫn thẻ `<strong>` thiếu đóng mở sẽ làm trình biên dịch sinh thẻ `<strong>` thừa khiến cả nửa dưới trang bị in đậm (đã xảy ra trên `/hoc-phi` ngày 29/11/2026).

3. **Giữ tốc độ tải Mobile dưới 2 giây (PageSpeed Mobile 95–99, 4G LCP < 1,5s):**
   - **KHÔNG** đặt `opacity: 0` cho `body` hay cho phần tử Hero màn hình đầu tiên (`.wp-hero`, `.gi-hero`, `.aio-answer`). Hiệu ứng `.reveal` chỉ dùng `IntersectionObserver` thuần (CẤM gọi `getBoundingClientRect()` gây forced reflow phá `content-visibility: auto`).
   - **KHÔNG** tắt `build.inlineStylesheets: 'always'` trong `astro.config.mjs`, **KHÔNG** thêm lại link Google Fonts ngoài vào `BaseLayout.astro` (font `Inter`/`Montserrat` đã tự phục vụ từ `public/fonts/*.woff2`).
   - **KHÔNG** nhúng trực tiếp snippet `<script>` tải `googletagmanager.com/gtm.js` chặn băng thông đầu `<head>`. Mọi layout/trang mới dùng helper `gtmHeadScript(...)` từ `src/lib/gtm-loader.ts` (khởi tạo đồng bộ `window.dataLayer` + `'gtm.start'` ở mili-giây 0, nhường `rAF + 50ms` sau tương tác đầu để giữ INP xanh và giãn 2 container GTM cách nhau 400ms).
   - **KHÔNG** dùng ảnh `.png`/`.jpg` nặng > 300 KB cho Hero/Mockup. Bắt buộc xuất `.webp` (< 180 KB) hoặc đặt ảnh trong `public/mockup-*.png` rồi chạy `npm run optimize:mockups` để sinh bản `.webp` tự động. Ảnh nền Hero mobile trang chủ (`public/hero-bg-home-mobile.webp`, ~5,3 KB) được nhúng inline trực tiếp trong `HeroSection.astro`.
   - **Khi sửa `public/js/va-lang.js`, `public/js/lead-form-2step.js` hoặc `public/js/phone-vn.js`:** `/js/*` đang cache 30 ngày (`public/_headers`), nên phải tạo lại file `.min.js` tương ứng (với `va-lang` / `lead-form-2step`) và tăng tham số `?v=N` ở thẻ `<script>`.
   - **Sau build, `src/lib/toi-uu-html.mjs` tự dọn HTML**: bỏ CSS nhúng mà trang không có class tương ứng, đổi ảnh hero nặng sang `public/hero/*.webp`, thêm `/` cho link nội bộ, hoãn snippet GTM tự dán (trừ trang cảm ơn). Class chỉ sinh ra lúc chạy phải xuất hiện nguyên tên (hoặc phần đầu kết thúc bằng `-`/`_`) trong HTML hay file `.js` của site, nếu không luật CSS của nó sẽ bị bỏ.
   - **KHÔNG** nâng `Cache-Control` của HTML vượt `s-maxage=30` (vẫn còn 108 trang con dùng `/_astro/*.js` theo hash).

4. **KHÔNG thêm lại route `hoc.truongvietanh.com/*` vào `wrangler.jsonc`:**
   - `hoc.truongvietanh.com` đã tách thành ứng dụng riêng (04/12/2026). Thêm lại sẽ chiếm route của app đó.

5. **Tài liệu bàn giao & Prompt mẫu cho dev/AI Agent mới:**
   - Xem trọn bộ tại [`docs/BAN-GIAO-DEV-VA-AGENT-2026-12.md`](./docs/BAN-GIAO-DEV-VA-AGENT-2026-12.md) và [`AGENTS.md`](./AGENTS.md).
