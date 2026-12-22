// Số căn cho chân dung ở trang /doi-ngu: mỗi ảnh lệch có độ phóng (--tcdn-z) và điểm neo (--tcdn-o) riêng để gương mặt
// nằm giữa khung 3:4. Ảnh thẻ cắt quá sát thì thu nhỏ (z < 1) và tô phần hở bằng đúng màu nền của ảnh (--tcdn-nen).
// Tệp ảnh giữ nguyên, chỉ đổi cách đặt trong khung. Đổi ảnh của ai thì xoá dòng của người đó rồi căn lại.
// 22/12/2026: số do máy dò vị trí mặt tính ra, vài ảnh thẻ chỉnh tay (xem ghi chú trong src/pages/doi-ngu.astro).
export const CAN_ANH: Record<string, string> = {
  '/jack-william-davis.jpg': '--tcdn-z:1.12;--tcdn-o:0% 6%',
  '/le-mai-tuong-vy.jpg': '--tcdn-z:1.087;--tcdn-o:0% 33%',
  '/le-vo-nhu-tinh.jpg': '--tcdn-z:1.079;--tcdn-o:100% 28%',
  '/nguyen-hoang-vu.jpg': '--tcdn-z:1.095;--tcdn-o:0% 6%',
  '/nguyen-ngoc-han.jpg': '--tcdn-z:1.12;--tcdn-o:100% 31%',
  '/nguyen-thanh-ngan.jpg': '--tcdn-z:0.88;--tcdn-o:50% 100%;--tcdn-nen:#fefefe',
  '/nguyen-thi-ngoc-tuyen.jpg': '--tcdn-z:0.86;--tcdn-o:50% 100%;--tcdn-nen:#ffffff',
  '/nguyen-thi-thuy-hai.jpg': '--tcdn-z:0.85;--tcdn-o:50% 100%;--tcdn-nen:#81b6db',
  '/nguyen-vu-tram-anh.jpg': '--tcdn-z:1.07;--tcdn-o:81% 100%',
  '/nguyen-vu-uyen-chi.jpg': '--tcdn-z:1.08;--tcdn-o:0% 0%',
  '/pham-le-nhu-y.jpg': '--tcdn-z:0.8;--tcdn-o:50% 100%;--tcdn-nen:#f7f7f9',
  '/pham-ngoc-son.webp': '--tcdn-z:1.079;--tcdn-o:100% 26%',
  '/tran-hoang.jpg': '--tcdn-z:1.087;--tcdn-o:100% 34%',
  '/tran-thi-tho.jpg': '--tcdn-z:1.088;--tcdn-o:100% 32%',
  '/vo-van-thi.jpg': '--tcdn-z:0.86;--tcdn-o:25% 100%;--tcdn-nen:#ffffff',
};
