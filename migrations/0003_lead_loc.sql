-- Lọc lead trước khi chuyển sang CRM: nhớ lần gửi đã chuyển (chống trùng) và nhật ký từng lần gửi
-- (đếm rác, chặn gửi dồn dập). Mã dùng hai bảng này: src/lib/loc-lead.js.
--
-- KHÔNG lưu tên, số điện thoại, email hay IP: các cột khoa, nd, so, tin, ip chỉ là dấu băm có khoá bí mật.
--
-- Worker tự tạo hai bảng này ở lần chạy đầu (CREATE … IF NOT EXISTS), nên KHÔNG cần chạy tay tệp này
-- trước khi triển khai. Tệp ở đây để `wrangler d1 migrations` và người đọc có cùng một bản mô tả;
-- src/lib/loc-lead.test.ts giữ cho nội dung ở đây khớp với BANG_LEAD trong mã.

-- 1. Mỗi dòng = một lần gửi (người gửi + bước + form + nội dung) đã nhận. KHÔNG hết hạn.
--    khoa       = dấu băm (số + tên); form không có số thì (email + tên)
--    nd         = dấu băm của cả lần gửi; hai lần gửi y hệt nhau trùng khoá chính
--    so         = dấu băm số điện thoại (hoặc email), để đếm một số đã gửi bao nhiêu tên khác nhau
--    tin        = các điều khách đã kể (mỗi điều một dấu băm ngắn), để biết lần sau có gì mới không
--    trang_thai = 'dang' đang chuyển · 'xong' đã chuyển · 'loi' chuyển hỏng · 'trung' không có gì mới
--    ts_truoc   = lần liền trước nhận đúng lần gửi này (bấm đúp cách nhau dưới 60 giây thì bỏ)
CREATE TABLE IF NOT EXISTS lead_da_gui (
  khoa TEXT NOT NULL,
  nd TEXT NOT NULL,
  so TEXT NOT NULL DEFAULT '',
  tin TEXT NOT NULL DEFAULT '',
  buoc TEXT NOT NULL DEFAULT 'full',
  nguon TEXT NOT NULL DEFAULT '',
  trang_thai TEXT NOT NULL DEFAULT 'dang',
  ts INTEGER NOT NULL,
  ts_dang INTEGER NOT NULL,
  ts_xong INTEGER NOT NULL DEFAULT 0,
  ts_truoc INTEGER NOT NULL DEFAULT 0,
  ts_cuoi INTEGER NOT NULL,
  lan INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (khoa, nd)
);

CREATE INDEX IF NOT EXISTS idx_lead_da_gui_so ON lead_da_gui(so, ts);

-- 2. Nhật ký: một dòng cho mỗi lần /api/lead nhận được, kể cả lần bị bỏ. Giữ 90 ngày (cron dọn).
--    ket_qua = 'moi' | 'bo_sung' | 'gui_lai' | 'trung' | 'bam_dup' | 'bot' | 'ten_rac' | 'so_ao' | 'so_sai' | 'chan' | 'thu'
CREATE TABLE IF NOT EXISTS lead_nhat_ky (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts INTEGER NOT NULL,
  day TEXT NOT NULL,
  ket_qua TEXT NOT NULL,
  ly_do TEXT NOT NULL DEFAULT '',
  nguon TEXT NOT NULL DEFAULT '',
  trang TEXT NOT NULL DEFAULT '',
  buoc TEXT NOT NULL DEFAULT '',
  khoa TEXT NOT NULL DEFAULT '',
  ip TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_lead_nhat_ky_ip ON lead_nhat_ky(ip, ts);
CREATE INDEX IF NOT EXISTS idx_lead_nhat_ky_khoa ON lead_nhat_ky(khoa, ts);
CREATE INDEX IF NOT EXISTS idx_lead_nhat_ky_day ON lead_nhat_ky(day, ket_qua);
