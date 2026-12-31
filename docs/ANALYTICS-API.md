# First-Party Behavioral Telemetry & Export API (`truongvietanh.com`)

Hệ thống đo lường **first-party (không PII, không keystroke logging)** chạy trực tiếp trên Cloudflare Worker + Cloudflare D1 (`truongvietanh-analytics`, khu vực APAC), tự động phủ 100% các trang tĩnh và landing page trên `truongvietanh.com`.

## 1. Kiến trúc thu thập
- **Client tracker:** [`public/js/va-track.js`](../public/js/va-track.js) / [`public/js/va-track.min.js`](../public/js/va-track.min.js) (`~3.5 KB` Brotli, `defer`, khởi chạy trong `requestIdleCallback` sau `window.load`).
- **Tự động gắn toàn site:** Gắn trong `BaseLayout.astro` + tự động tiêm một lần duy nhất qua `HTMLRewriter` ở [`src/staging-worker.js`](../src/staging-worker.js) cho tất cả các trang HTML 200 OK còn lại (các landing layout riêng và 109 trang độc lập).
- **Endpoint nhận dữ liệu:** `POST https://truongvietanh.com/api/t` (gửi qua `navigator.sendBeacon`, lọc bot ở Edge, ghi batch vào D1 qua `ctx.waitUntil` → trả `204` trong ~1 ms).
- **An toàn dữ liệu (Zero-PII):**
  - Không bao giờ đọc `.value` của ô input/textarea/select hay ghi phím gõ.
  - Bỏ toàn bộ query string khỏi `path`, tự che email/SĐT nếu xuất hiện trong text nút bấm.
  - Tự động dọn dữ liệu `pv` quá 180 ngày và bảng tổng hợp quá 365 ngày trong cron Worker.

## 2. Xác thực Export API
Tất cả endpoint `/api/analytics/*` yêu cầu header:
```http
Authorization: Bearer <ANALYTICS_API_KEY>
```
hoặc:
```http
X-API-Key: <ANALYTICS_API_KEY>
```
Secret `ANALYTICS_API_KEY` được lưu trong Cloudflare Worker Secrets (không lưu trong git). Để đổi khóa mới:
```bash
npx wrangler secret put ANALYTICS_API_KEY -c wrangler.jsonc
```

## 3. Danh sách 7 Export API (JSON + CORS sẵn sàng cho Dashboard / AI / BI)

Tham số chung:
- `from=YYYY-MM-DD` (mặc định: 7 ngày trước theo giờ Việt Nam `UTC+7`)
- `to=YYYY-MM-DD` (mặc định: hôm nay theo giờ Việt Nam `UTC+7`)
- `device=all|d|m|t` (`d` = Desktop, `m` = Mobile, `t` = Tablet)

### 3.1. Tổng quan KPI
```http
GET https://truongvietanh.com/api/analytics/overview?from=2026-12-01&to=2026-12-13
```
Trả về: `summary` (`pageviews`, `sessions`, `visitors`, `conversions`, `conversion_rate_pct`, `avg_dwell_ms`, `avg_scroll_pct`, `total_clicks`, `rage_clicks`, `dead_clicks`), `by_day`, `by_device`, `top_pages`, `top_cities`.

### 3.2. Biểu đồ nguồn Traffic đổ về
```http
GET https://truongvietanh.com/api/analytics/traffic?from=2026-12-01&to=2026-12-13
```
Trả về:
- `by_source`: gom theo `source`, `medium`, `campaign`, `content` → `sessions`, `visitors`, `conversions`.
- `by_landing_page`: nguồn nào đổ về trang đích nào, ở lại bao lâu, cuộn bao nhiêu %, chuyển đổi bao nhiêu.
- `by_day_source`: chuỗi thời gian theo ngày × nguồn để vẽ biểu đồ cột/vùng xếp chồng.

### 3.3. Biểu đồ Luồng người dùng (Sankey / User Flow)
```http
GET https://truongvietanh.com/api/analytics/flow?from=2026-12-01&to=2026-12-13&device=all
```
Trả về định dạng chuẩn cho **ECharts / D3 Sankey / Recharts / Mermaid**:
- `nodes`: `[{ id, group: "source" | "page" | "conversion" }]`
- `links`: `[{ source: "src:facebook/cpc", target: "/hoc-phi", value: 142 }, { source: "/hoc-phi", target: "/cam-on", value: 19 }]`
- `top_paths`: danh sách các hành trình nhiều bước phổ biến nhất (`"/ -> /hoc-phi -> /cam-on"`).

### 3.4. Dữ liệu Heatmap theo từng trang
```http
GET https://truongvietanh.com/api/analytics/heatmap?path=/&device=d&from=2026-12-01&to=2026-12-13
```
Trả về đầy đủ 4 lớp dữ liệu để dựng Heatmap chuẩn cả Desktop lẫn Mobile:
- `meta`: `{ path, grid_cols: 50, grid_rows: 100, pageviews, sessions, avg_doc_h, avg_vp_w, avg_dwell_ms, avg_scroll_pct }`
- `grid`: 4 ma trận tọa độ đã chuẩn hóa `%` (`clicks`, `moves` [di chuột Desktop], `rage`, `dead`), mỗi điểm dạng `{ gx, gy, x_pct, y_pct, cnt }`.
- `elements`: top phần tử bị bấm nhiều nhất (`clicks`), bấm nhầm không tương tác (`dead`), bấm liên tục bực bội (`rage`) kèm CSS `selector`, `label`, và tọa độ tương đối trong phần tử `(rx_pct, ry_pct)` (không bị lệch khi responsive).
- `sections`: thời gian dừng đọc trung bình (`avg_dwell_ms`) theo từng section trên trang (dùng vẽ Scroll/Attention Map cho cả Mobile).
- `forms`: phễu tương tác form không PII (`form_focus` → `form_step1` → `form_err` → `form_submit`).

### 3.5. Xếp hạng toàn bộ các trang
```http
GET https://truongvietanh.com/api/analytics/pages?from=2026-12-01&to=2026-12-13&limit=200
```

### 3.6. Hành trình chi tiết từng phiên ẩn danh
```http
GET https://truongvietanh.com/api/analytics/sessions?from=2026-12-01&to=2026-12-13&limit=50
```

### 3.7. Lọc lead: bao nhiêu lần gửi được chuyển, trùng, rác, bị chặn
```http
GET https://truongvietanh.com/api/analytics/lead-loc?from=2026-12-01&to=2026-12-31
```
Đếm theo ngày (giờ Việt Nam) từng kết quả của `/api/lead`: `moi` (lead mới, đã chuyển), `bo_sung` (người cũ
gửi thêm thông tin, đã chuyển), `gui_lai` (lần trước chuyển hỏng, nay chuyển lại), `trung` (gửi lại, không có
gì mới: ghi nhận, không đẩy CRM), `bam_dup` (bấm đúp), `bot`, `ten_rac`, `so_ao`, `so_sai`, `chan`, `thu`.
Chỉ có con số, không có tên hay số điện thoại. Bỏ trống `from`/`to` thì lấy 30 ngày gần nhất.
Luật lọc: xem mục "Lọc lead ở máy chủ" trong [`CLAUDE.md`](../CLAUDE.md).

## 4. Ví dụ gọi nhanh từ app ngoài / AI / curl
```bash
curl -H "Authorization: Bearer <ANALYTICS_API_KEY>" \
  "https://truongvietanh.com/api/analytics/heatmap?path=/&device=d"
```

Quy đổi điểm lưới `grid.clicks` / `grid.moves` sang tọa độ pixel trên ảnh chụp trang kích thước `W × H`:
```js
const x = (pt.x_pct / 100) * W;
const y = (pt.y_pct / 100) * H;
const weight = pt.cnt;
```
