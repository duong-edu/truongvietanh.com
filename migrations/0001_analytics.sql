-- First-party behavioral telemetry schema for truongvietanh.com
-- Zero-PII: stores anonymous session flows, pre-aggregated 50x100 heatmap grids,
-- element-anchored click/hover/section/form funnel metrics, and traffic->flow edges.

-- 1. Pageviews & session journey steps (1 row per page visit)
CREATE TABLE IF NOT EXISTS pv (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts INTEGER NOT NULL,
  day TEXT NOT NULL,
  sid TEXT NOT NULL,
  vid TEXT NOT NULL,
  step INTEGER NOT NULL DEFAULT 1,
  path TEXT NOT NULL,
  from_path TEXT NOT NULL DEFAULT '',
  referrer TEXT NOT NULL DEFAULT 'direct',
  utm_source TEXT NOT NULL DEFAULT '',
  utm_medium TEXT NOT NULL DEFAULT '',
  utm_campaign TEXT NOT NULL DEFAULT '',
  utm_content TEXT NOT NULL DEFAULT '',
  device TEXT NOT NULL DEFAULT 'd',
  vp_w INTEGER NOT NULL DEFAULT 0,
  vp_h INTEGER NOT NULL DEFAULT 0,
  doc_h INTEGER NOT NULL DEFAULT 0,
  dwell_ms INTEGER NOT NULL DEFAULT 0,
  max_scroll INTEGER NOT NULL DEFAULT 0,
  clicks INTEGER NOT NULL DEFAULT 0,
  rage_clicks INTEGER NOT NULL DEFAULT 0,
  dead_clicks INTEGER NOT NULL DEFAULT 0,
  converted INTEGER NOT NULL DEFAULT 0,
  country TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_pv_day_path ON pv(day, path);
CREATE INDEX IF NOT EXISTS idx_pv_day_sid ON pv(day, sid, step);
CREATE INDEX IF NOT EXISTS idx_pv_day_source ON pv(day, utm_source, utm_medium, utm_campaign);

-- 2. Pre-aggregated 50x100 normalized heatmap grid (click / mousemove / rage / dead)
-- kind: 'c' = click, 'm' = mouse move/hover attention (desktop), 'r' = rage click, 'd' = dead click
CREATE TABLE IF NOT EXISTS hm_grid (
  day TEXT NOT NULL,
  path TEXT NOT NULL,
  device TEXT NOT NULL,
  kind TEXT NOT NULL,
  gx INTEGER NOT NULL,
  gy INTEGER NOT NULL,
  cnt INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (day, path, device, kind, gx, gy)
);

CREATE INDEX IF NOT EXISTS idx_hm_lookup ON hm_grid(path, device, day, kind);

-- 3. Element-anchored metrics (responsive-safe clicks, dead/rage clicks, section dwell, non-PII form funnel)
-- kind: 'click' | 'dead' | 'rage' | 'section' | 'form_focus' | 'form_step1' | 'form_submit' | 'form_err'
CREATE TABLE IF NOT EXISTS el_stats (
  day TEXT NOT NULL,
  path TEXT NOT NULL,
  device TEXT NOT NULL,
  kind TEXT NOT NULL,
  selector TEXT NOT NULL,
  label TEXT NOT NULL DEFAULT '',
  cnt INTEGER NOT NULL DEFAULT 1,
  sum_ms INTEGER NOT NULL DEFAULT 0,
  sum_rx INTEGER NOT NULL DEFAULT 0,
  sum_ry INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, path, device, kind, selector)
);

CREATE INDEX IF NOT EXISTS idx_el_lookup ON el_stats(path, device, day, kind);

-- 4. Pre-aggregated Traffic & User Flow Sankey edges (source -> landing -> next_page -> conversion/exit)
CREATE TABLE IF NOT EXISTS flow_edges (
  day TEXT NOT NULL,
  from_node TEXT NOT NULL,
  to_node TEXT NOT NULL,
  device TEXT NOT NULL,
  cnt INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (day, from_node, to_node, device)
);

CREATE INDEX IF NOT EXISTS idx_flow_day ON flow_edges(day, device);
