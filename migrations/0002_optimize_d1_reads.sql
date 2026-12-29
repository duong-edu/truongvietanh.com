-- Optimize D1 rows_read on truongvietanh-analytics (reduce full table/range scans by 90-99%)

-- 1. Heartbeat UPDATE pv (eliminates full SCAN pv on every delta flush) + /api/analytics/sessions
CREATE INDEX IF NOT EXISTS idx_pv_sid_step_id ON pv(sid, step, id DESC);

-- 2. /api/analytics/heatmap metadata queries (path + device + day range, and path + day range)
CREATE INDEX IF NOT EXISTS idx_pv_path_device_day ON pv(path, device, day);
CREATE INDEX IF NOT EXISTS idx_pv_path_day ON pv(path, day);

-- 3. /api/analytics/overview (topCities) & /api/analytics/traffic (all filter step = 1)
CREATE INDEX IF NOT EXISTS idx_pv_step_day ON pv(step, day);

-- 4. /api/analytics/leads covering index (kind IN ('form_submit','form_contact') + day range)
CREATE INDEX IF NOT EXISTS idx_el_kind_day_path ON el_stats(kind, day, path, selector, cnt);

ANALYZE;
