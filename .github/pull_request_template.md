## Tóm tắt thay đổi
- 

## Checklist an toàn trước khi Merge
- [ ] Đã chạy `npm run verify:fast` (hoặc `npm run verify` nếu sửa layout/form/xoá trang) xanh trên máy
- [ ] Nếu tạo/sửa form lead: đã gắn `va-utm.js` (`window.__vaUTM()`) và có `funnel_code` riêng
- [ ] Nếu xoá/đổi tên trang: đã cập nhật E2E/smoke test và thêm 301 trong `src/staging-worker.js` (không thêm vào `public/_redirects`)
- [ ] Ảnh mới dùng trên mobile đã chuyển sang `.webp` (< 200 KB), không khoá `opacity: 0` ở màn hình đầu
