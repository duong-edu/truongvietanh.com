/**
 * Core first-party behavioral telemetry & analytics export module for truongvietanh.com.
 * Imported by src/staging-worker.js and unit-tested by src/lib/telemetry-core.test.ts.
 *
 * Strictly zero-PII: strips query strings, never logs keystrokes/input values,
 * filters bots at edge, and pre-aggregates 50x100 heatmap grids + Sankey flow edges.
 */

const BOT_UA_RE = /bot|crawl|spider|slurp|lighthouse|pagespeed|gtmetrix|headless|pingdom|uptime|curl|wget|python-requests|go-http-client|facebookexternalhit|whatsapp|telegrambot|zalo/i;
const VALID_GRID_KINDS = new Set(['c', 'm', 'r', 'd']);
const VALID_EL_KINDS = new Set(['click', 'dead', 'rage', 'section', 'form_focus', 'form_step1', 'form_submit', 'form_err', 'form_contact']);
const VALID_DEVICES = new Set(['m', 't', 'd']);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const EXPORT_CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, X-API-Key, Content-Type',
  'Cache-Control': 'no-store',
};

export function isBotUserAgent(ua) {
  if (!ua || typeof ua !== 'string') return true;
  return BOT_UA_RE.test(ua);
}

/** Format timestamp (ms) into YYYY-MM-DD in Asia/Ho_Chi_Minh (+07:00). */
export function formatDayVN(ms = Date.now()) {
  const d = new Date(ms + 7 * 3600 * 1000);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function normalizePath(raw) {
  let s = String(raw || '/').split('?')[0].split('#')[0].trim().toLowerCase();
  if (!s.startsWith('/')) s = '/' + s;
  if (s.length > 1) s = s.replace(/\/+$/, '');
  return s.slice(0, 180) || '/';
}

export function scrubText(raw, maxLen = 80) {
  let s = String(raw || '').replace(/[\r\n\t]+/g, ' ').trim();
  if (/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(s)) {
    s = s.replace(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi, '[email]');
  }
  if (/\b0\d{8,10}\b/.test(s)) {
    s = s.replace(/\b0\d{8,10}\b/g, '[tel]');
  }
  return s.slice(0, maxLen);
}

function clampInt(val, lo, hi, fallback = 0) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  const r = Math.round(n);
  return r < lo ? lo : r > hi ? hi : r;
}

export function deriveSourceNode(utm, ref) {
  const s = scrubText(utm?.s || '', 50).toLowerCase();
  const m = scrubText(utm?.m || '', 50).toLowerCase();
  if (s) return m ? `src:${s}/${m}` : `src:${s}`;

  const r = scrubText(ref || 'direct', 80).toLowerCase();
  if (!r || r === 'direct' || r === 'internal') return 'src:direct';
  if (/(^|\.)google\./.test(r)) return 'src:google/organic';
  if (/(^|\.)bing\.com$/.test(r)) return 'src:bing/organic';
  if (/(^|\.)coccoc\.com$/.test(r)) return 'src:coccoc/organic';
  if (/(^|\.)(facebook\.com|fb\.com|messenger\.com)$/.test(r)) return 'src:facebook/social';
  if (/(^|\.)(tiktok\.com)$/.test(r)) return 'src:tiktok/social';
  if (/(^|\.)(youtube\.com|youtu\.be)$/.test(r)) return 'src:youtube/social';
  if (/(^|\.)(zalo\.me|chat\.zalo\.me)$/.test(r)) return 'src:zalo/social';
  if (/(^|\.)(instagram\.com|threads\.net)$/.test(r)) return 'src:instagram/social';
  return `src:${r}/referral`;
}

export function sanitizeTelemetryPayload(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const sid = String(raw.sid || '').replace(/[^a-f0-9]/gi, '').slice(0, 32);
  const vid = String(raw.vid || '').replace(/[^a-f0-9]/gi, '').slice(0, 32);
  if (sid.length < 8 || vid.length < 8) return null;

  const dev = VALID_DEVICES.has(raw.dev) ? raw.dev : 'd';
  const path = normalizePath(raw.path);
  const from = raw.from ? normalizePath(raw.from) : '';
  const ref = scrubText(raw.ref || 'direct', 80).toLowerCase() || 'direct';

  const utm = {
    s: scrubText(raw.utm?.s || '', 60).toLowerCase(),
    m: scrubText(raw.utm?.m || '', 60).toLowerCase(),
    c: scrubText(raw.utm?.c || '', 80).toLowerCase(),
    t: scrubText(raw.utm?.t || '', 80).toLowerCase(),
  };

  const grid = [];
  if (Array.isArray(raw.grid)) {
    const cap = Math.min(raw.grid.length, 160);
    for (let i = 0; i < cap; i++) {
      const item = raw.grid[i];
      if (!Array.isArray(item) || item.length < 4) continue;
      const kind = String(item[0]);
      if (!VALID_GRID_KINDS.has(kind)) continue;
      const gx = clampInt(item[1], 0, 49, -1);
      const gy = clampInt(item[2], 0, 99, -1);
      const cnt = clampInt(item[3], 1, 500, 0);
      if (gx < 0 || gy < 0 || cnt <= 0) continue;
      grid.push([kind, gx, gy, cnt]);
    }
  }

  const els = [];
  if (Array.isArray(raw.els)) {
    const cap = Math.min(raw.els.length, 60);
    for (let i = 0; i < cap; i++) {
      const item = raw.els[i];
      if (!item || typeof item !== 'object') continue;
      const kind = String(item.k || '');
      if (!VALID_EL_KINDS.has(kind)) continue;
      const selector = scrubText(item.s || '', 140);
      if (!selector) continue;
      const label = scrubText(item.l || '', 60);
      const cnt = clampInt(item.c, 1, 500, 1);
      const ms = clampInt(item.ms, 0, 1800000, 0);
      const rx = clampInt(item.rx, 0, 500000, 500);
      const ry = clampInt(item.ry, 0, 500000, 500);
      els.push({ k: kind, s: selector, l: label, c: cnt, ms, rx, ry });
    }
  }

  return {
    new_pv: raw.new_pv ? 1 : 0,
    exit: raw.exit ? 1 : 0,
    sid,
    vid,
    step: clampInt(raw.step, 1, 500, 1),
    path,
    from: from === path ? '' : from,
    ref,
    utm,
    dev,
    vw: clampInt(raw.vw, 0, 10000, 0),
    vh: clampInt(raw.vh, 0, 10000, 0),
    dh: clampInt(raw.dh, 0, 200000, 0),
    dwell: clampInt(raw.dwell, 0, 1800000, 0),
    scroll: clampInt(raw.scroll, 0, 100, 0),
    clicks: clampInt(raw.clicks, 0, 500, 0),
    rage: clampInt(raw.rage, 0, 100, 0),
    dead: clampInt(raw.dead, 0, 200, 0),
    conv: raw.conv ? 1 : 0,
    funnel: scrubText(raw.funnel || '', 60).toLowerCase(),
    grid,
    els,
  };
}

export function buildD1Statements(db, clean, meta = {}) {
  const nowMs = meta.nowMs || Date.now();
  const ts = Math.floor(nowMs / 1000);
  const day = meta.day || formatDayVN(nowMs);
  const country = scrubText(meta.country || '', 8).toUpperCase();
  const city = scrubText(meta.city || '', 60);
  const stmts = [];

  if (clean.new_pv === 1) {
    stmts.push(
      db.prepare(
        `INSERT INTO pv (ts, day, sid, vid, step, path, from_path, referrer, utm_source, utm_medium, utm_campaign, utm_content, device, vp_w, vp_h, doc_h, dwell_ms, max_scroll, clicks, rage_clicks, dead_clicks, converted, country, city)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        ts, day, clean.sid, clean.vid, clean.step, clean.path, clean.from, clean.ref,
        clean.utm.s, clean.utm.m, clean.utm.c, clean.utm.t, clean.dev,
        clean.vw, clean.vh, clean.dh, clean.dwell, clean.scroll,
        clean.clicks, clean.rage, clean.dead, clean.conv, country, city
      )
    );

    if (clean.step === 1) {
      const srcNode = deriveSourceNode(clean.utm, clean.ref);
      stmts.push(
        db.prepare(
          `INSERT INTO flow_edges (day, from_node, to_node, device, cnt) VALUES (?, ?, ?, ?, 1)
           ON CONFLICT(day, from_node, to_node, device) DO UPDATE SET cnt = cnt + 1`
        ).bind(day, srcNode, clean.path, clean.dev)
      );
    } else if (clean.from) {
      stmts.push(
        db.prepare(
          `INSERT INTO flow_edges (day, from_node, to_node, device, cnt) VALUES (?, ?, ?, ?, 1)
           ON CONFLICT(day, from_node, to_node, device) DO UPDATE SET cnt = cnt + 1`
        ).bind(day, clean.from, clean.path, clean.dev)
      );
    }
  } else {
    stmts.push(
      db.prepare(
        `UPDATE pv
         SET dwell_ms = MIN(1800000, dwell_ms + ?),
             max_scroll = MAX(max_scroll, ?),
             clicks = clicks + ?,
             rage_clicks = rage_clicks + ?,
             dead_clicks = dead_clicks + ?,
             converted = MAX(converted, ?),
             doc_h = CASE WHEN ? > doc_h THEN ? ELSE doc_h END
         WHERE id = (SELECT id FROM pv WHERE sid = ? AND step = ? ORDER BY id DESC LIMIT 1)`
      ).bind(
        clean.dwell, clean.scroll, clean.clicks, clean.rage, clean.dead,
        clean.conv, clean.dh, clean.dh, clean.sid, clean.step
      )
    );
  }

  if (clean.funnel) {
    stmts.push(
      db.prepare(
        `INSERT INTO flow_edges (day, from_node, to_node, device, cnt) VALUES (?, ?, ?, ?, 1)
         ON CONFLICT(day, from_node, to_node, device) DO UPDATE SET cnt = cnt + 1`
      ).bind(day, clean.path, `lead:${clean.funnel}`, clean.dev)
    );
  }

  for (const [kind, gx, gy, cnt] of clean.grid) {
    stmts.push(
      db.prepare(
        `INSERT INTO hm_grid (day, path, device, kind, gx, gy, cnt) VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(day, path, device, kind, gx, gy) DO UPDATE SET cnt = cnt + excluded.cnt`
      ).bind(day, clean.path, clean.dev, kind, gx, gy, cnt)
    );
  }

  for (const el of clean.els) {
    stmts.push(
      db.prepare(
        `INSERT INTO el_stats (day, path, device, kind, selector, label, cnt, sum_ms, sum_rx, sum_ry)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(day, path, device, kind, selector) DO UPDATE SET
           cnt = cnt + excluded.cnt,
           sum_ms = sum_ms + excluded.sum_ms,
           sum_rx = sum_rx + excluded.sum_rx,
           sum_ry = sum_ry + excluded.sum_ry,
           label = CASE WHEN el_stats.label = '' THEN excluded.label ELSE el_stats.label END`
      ).bind(day, clean.path, clean.dev, el.k, el.s, el.l, el.c, el.ms, el.rx, el.ry)
    );
  }

  return stmts;
}

export async function timingSafeEqualString(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !a || !b) return false;
  const enc = new TextEncoder();
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(a)),
    crypto.subtle.digest('SHA-256', enc.encode(b)),
  ]);
  const ba = new Uint8Array(ha);
  const bb = new Uint8Array(hb);
  if (typeof crypto.subtle.timingSafeEqual === 'function') {
    return crypto.subtle.timingSafeEqual(ba, bb);
  }
  let diff = 0;
  for (let i = 0; i < ba.length; i++) diff |= ba[i] ^ bb[i];
  return diff === 0;
}

function isAllowedIngestOrigin(request) {
  const origin = request.headers.get('origin') || '';
  if (!origin) return true; // sendBeacon in some browsers omits Origin or uses same-origin
  try {
    const h = new URL(origin).hostname.toLowerCase();
    return (
      h === 'truongvietanh.com' ||
      h === 'www.truongvietanh.com' ||
      h.endsWith('.truongvietanh.com') ||
      h.endsWith('.workers.dev') ||
      h === 'localhost' ||
      h === '127.0.0.1'
    );
  } catch {
    return false;
  }
}

export async function handleTelemetryIngest(request, env, ctx) {
  if (!env.ANALYTICS_DB) return new Response(null, { status: 204 });
  if (!isAllowedIngestOrigin(request)) return new Response(null, { status: 403 });

  const ua = request.headers.get('user-agent') || '';
  if (isBotUserAgent(ua)) return new Response(null, { status: 204 });

  const contentLen = Number(request.headers.get('content-length') || 0);
  if (contentLen > 36000) return new Response(null, { status: 413 });

  let rawText = '';
  try {
    rawText = await request.text();
  } catch {
    return new Response(null, { status: 400 });
  }
  if (!rawText || rawText.length > 36000) return new Response(null, { status: 204 });

  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return new Response(null, { status: 400 });
  }

  const clean = sanitizeTelemetryPayload(parsed);
  if (!clean) return new Response(null, { status: 204 });

  const cf = request.cf || {};
  const stmts = buildD1Statements(env.ANALYTICS_DB, clean, {
    country: cf.country || '',
    city: cf.city || '',
  });
  if (!stmts.length) return new Response(null, { status: 204 });

  const writePromise = env.ANALYTICS_DB.batch(stmts).catch((err) => {
    console.error('[analytics/ingest]', err?.message || err);
  });

  if (ctx && typeof ctx.waitUntil === 'function') {
    ctx.waitUntil(writePromise);
  } else {
    await writePromise;
  }

  return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
}

function parseDateRange(url) {
  const today = formatDayVN(Date.now());
  const defaultFrom = formatDayVN(Date.now() - 6 * 86400 * 1000);
  const rawFrom = url.searchParams.get('from') || defaultFrom;
  const rawTo = url.searchParams.get('to') || today;
  const from = DATE_RE.test(rawFrom) ? rawFrom : defaultFrom;
  const to = DATE_RE.test(rawTo) ? rawTo : today;
  return from <= to ? { from, to } : { from: to, to: from };
}

function jsonResp(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...EXPORT_CORS_HEADERS },
  });
}

export async function isAuthorizedExport(request, env) {
  const expected = env.ANALYTICS_API_KEY || '';
  if (!expected) return false;
  const auth = request.headers.get('authorization') || '';
  const bearer = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  const xKey = (request.headers.get('x-api-key') || '').trim();
  const provided = bearer || xKey;
  if (!provided) return false;
  return timingSafeEqualString(provided, expected);
}

export function buildAnalyticsCacheKey(endpoint, url, range, deviceFilter) {
  const qs = new URLSearchParams();
  qs.set('from', range.from);
  qs.set('to', range.to);
  qs.set('device', deviceFilter || 'all');
  if (endpoint === '/api/analytics/heatmap') {
    qs.set('path', normalizePath(url.searchParams.get('path') || '/'));
  }
  if (endpoint === '/api/analytics/flow') {
    qs.set('limit', String(clampInt(url.searchParams.get('limit'), 10, 500, 150)));
  } else if (endpoint === '/api/analytics/pages') {
    qs.set('limit', String(clampInt(url.searchParams.get('limit'), 1, 500, 200)));
  } else if (endpoint === '/api/analytics/sessions') {
    qs.set('limit', String(clampInt(url.searchParams.get('limit'), 1, 200, 50)));
  }
  return new Request(`https://analytics-cache.truongvietanh.internal${endpoint}?${qs.toString()}`, {
    method: 'GET',
  });
}

export async function handleAnalyticsExport(request, env, url, ctx = null) {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: EXPORT_CORS_HEADERS });
  }
  if (request.method !== 'GET') {
    return jsonResp({ error: 'Method not allowed' }, 405);
  }
  if (!env.ANALYTICS_DB) {
    return jsonResp({ error: 'ANALYTICS_DB binding not configured' }, 503);
  }
  if (!(await isAuthorizedExport(request, env))) {
    return jsonResp({ error: 'Unauthorized. Pass Authorization: Bearer <ANALYTICS_API_KEY> or X-API-Key header.' }, 401);
  }

  const { from, to } = parseDateRange(url);
  const db = env.ANALYTICS_DB;
  const endpoint = url.pathname.replace(/\/+$/, '');
  const deviceParam = url.searchParams.get('device') || 'all';
  const deviceFilter = VALID_DEVICES.has(deviceParam) ? deviceParam : null;
  const bypassCache = url.searchParams.get('nocache') === '1' || url.searchParams.get('fresh') === '1';
  const edgeCache = typeof caches !== 'undefined' && caches?.default ? caches.default : null;
  const cacheKey = edgeCache ? buildAnalyticsCacheKey(endpoint, url, { from, to }, deviceFilter) : null;
  const cacheTtl = to < formatDayVN(Date.now()) ? 3600 : 300;

  if (edgeCache && cacheKey && !bypassCache) {
    try {
      const hit = await edgeCache.match(cacheKey);
      if (hit) {
        return new Response(hit.body, {
          status: 200,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            ...EXPORT_CORS_HEADERS,
            'X-Analytics-Cache': 'HIT',
          },
        });
      }
    } catch {
      // Cache read error falls through safely to D1
    }
  }

  const cachedJsonResp = async (data) => {
    const body = JSON.stringify(data);
    if (edgeCache && cacheKey) {
      const cacheEntry = new Response(body, {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': `public, max-age=${cacheTtl}`,
        },
      });
      const putPromise = Promise.resolve(edgeCache.put(cacheKey, cacheEntry)).catch(() => {});
      if (ctx && typeof ctx.waitUntil === 'function') {
        ctx.waitUntil(putPromise);
      } else {
        await putPromise;
      }
    }
    return new Response(body, {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        ...EXPORT_CORS_HEADERS,
        'X-Analytics-Cache': bypassCache ? 'BYPASS' : 'MISS',
      },
    });
  };

  try {
    if (endpoint === '/api/analytics/overview') {
      const [summary, byDay, byDevice, topPages, topCities] = await Promise.all([
        db.prepare(
          `SELECT
             COUNT(*) AS pageviews,
             COUNT(DISTINCT sid) AS sessions,
             COUNT(DISTINCT vid) AS visitors,
             SUM(converted) AS conversions,
             ROUND(AVG(dwell_ms)) AS avg_dwell_ms,
             ROUND(AVG(max_scroll), 1) AS avg_scroll_pct,
             SUM(clicks) AS total_clicks,
             SUM(rage_clicks) AS rage_clicks,
             SUM(dead_clicks) AS dead_clicks
           FROM pv WHERE day >= ? AND day <= ?`
        ).bind(from, to).first(),
        db.prepare(
          `SELECT day, COUNT(*) AS pageviews, COUNT(DISTINCT sid) AS sessions,
                  COUNT(DISTINCT vid) AS visitors, SUM(converted) AS conversions
           FROM pv WHERE day >= ? AND day <= ?
           GROUP BY day ORDER BY day ASC`
        ).bind(from, to).all(),
        db.prepare(
          `SELECT device, COUNT(*) AS pageviews, COUNT(DISTINCT sid) AS sessions, SUM(converted) AS conversions
           FROM pv WHERE day >= ? AND day <= ?
           GROUP BY device ORDER BY sessions DESC`
        ).bind(from, to).all(),
        db.prepare(
          `SELECT path, COUNT(*) AS pageviews, COUNT(DISTINCT sid) AS sessions,
                  ROUND(AVG(dwell_ms)) AS avg_dwell_ms, ROUND(AVG(max_scroll), 1) AS avg_scroll_pct,
                  SUM(clicks) AS clicks, SUM(converted) AS conversions
           FROM pv WHERE day >= ? AND day <= ?
           GROUP BY path ORDER BY pageviews DESC LIMIT 30`
        ).bind(from, to).all(),
        db.prepare(
          `SELECT COALESCE(NULLIF(city, ''), 'Unknown') AS city, country, COUNT(DISTINCT sid) AS sessions
           FROM pv WHERE day >= ? AND day <= ? AND step = 1
           GROUP BY city, country ORDER BY sessions DESC LIMIT 20`
        ).bind(from, to).all(),
      ]);

      const sessions = Number(summary?.sessions || 0);
      const conversions = Number(summary?.conversions || 0);
      return cachedJsonResp({
        range: { from, to, timezone: 'Asia/Ho_Chi_Minh' },
        summary: {
          pageviews: Number(summary?.pageviews || 0),
          sessions,
          visitors: Number(summary?.visitors || 0),
          conversions,
          conversion_rate_pct: sessions > 0 ? Number(((conversions / sessions) * 100).toFixed(2)) : 0,
          avg_dwell_ms: Number(summary?.avg_dwell_ms || 0),
          avg_scroll_pct: Number(summary?.avg_scroll_pct || 0),
          total_clicks: Number(summary?.total_clicks || 0),
          rage_clicks: Number(summary?.rage_clicks || 0),
          dead_clicks: Number(summary?.dead_clicks || 0),
        },
        by_day: byDay.results || [],
        by_device: byDevice.results || [],
        top_pages: topPages.results || [],
        top_cities: topCities.results || [],
      });
    }

    if (endpoint === '/api/analytics/traffic') {
      const [bySource, byLanding, byDaySource] = await Promise.all([
        db.prepare(
          `SELECT
             COALESCE(NULLIF(utm_source, ''), referrer) AS source,
             utm_medium AS medium,
             utm_campaign AS campaign,
             utm_content AS content,
             COUNT(DISTINCT sid) AS sessions,
             COUNT(DISTINCT vid) AS visitors,
             SUM(converted) AS conversions
           FROM pv WHERE day >= ? AND day <= ? AND step = 1
           GROUP BY source, medium, campaign, content
           ORDER BY sessions DESC LIMIT 100`
        ).bind(from, to).all(),
        db.prepare(
          `SELECT
             path AS landing_page,
             COALESCE(NULLIF(utm_source, ''), referrer) AS source,
             COUNT(DISTINCT sid) AS sessions,
             ROUND(AVG(dwell_ms)) AS avg_dwell_ms,
             ROUND(AVG(max_scroll), 1) AS avg_scroll_pct,
             SUM(converted) AS conversions
           FROM pv WHERE day >= ? AND day <= ? AND step = 1
           GROUP BY landing_page, source
           ORDER BY sessions DESC LIMIT 100`
        ).bind(from, to).all(),
        db.prepare(
          `SELECT day, COALESCE(NULLIF(utm_source, ''), referrer) AS source, COUNT(DISTINCT sid) AS sessions
           FROM pv WHERE day >= ? AND day <= ? AND step = 1
           GROUP BY day, source ORDER BY day ASC, sessions DESC`
        ).bind(from, to).all(),
      ]);

      return cachedJsonResp({
        range: { from, to, timezone: 'Asia/Ho_Chi_Minh' },
        by_source: bySource.results || [],
        by_landing_page: byLanding.results || [],
        by_day_source: byDaySource.results || [],
      });
    }

    if (endpoint === '/api/analytics/flow') {
      const limit = clampInt(url.searchParams.get('limit'), 10, 500, 150);
      const edgesQuery = deviceFilter
        ? db.prepare(
            `SELECT from_node AS source, to_node AS target, SUM(cnt) AS value
             FROM flow_edges WHERE day >= ? AND day <= ? AND device = ?
             GROUP BY from_node, to_node ORDER BY value DESC LIMIT ?`
          ).bind(from, to, deviceFilter, limit)
        : db.prepare(
            `SELECT from_node AS source, to_node AS target, SUM(cnt) AS value
             FROM flow_edges WHERE day >= ? AND day <= ?
             GROUP BY from_node, to_node ORDER BY value DESC LIMIT ?`
          ).bind(from, to, limit);

      const journeyQuery = deviceFilter
        ? db.prepare(
            `SELECT sid, path, step, converted FROM pv
             WHERE day >= ? AND day <= ? AND device = ?
             ORDER BY sid, step ASC LIMIT 5000`
          ).bind(from, to, deviceFilter)
        : db.prepare(
            `SELECT sid, path, step, converted FROM pv
             WHERE day >= ? AND day <= ?
             ORDER BY sid, step ASC LIMIT 5000`
          ).bind(from, to);

      const [edgesRes, journeyRes] = await Promise.all([edgesQuery.all(), journeyQuery.all()]);
      const links = edgesRes.results || [];
      const nodeSet = new Set();
      for (const l of links) {
        nodeSet.add(l.source);
        nodeSet.add(l.target);
      }
      const nodes = Array.from(nodeSet).map((id) => ({
        id,
        group: id.startsWith('src:') ? 'source' : id.startsWith('lead:') ? 'conversion' : 'page',
      }));

      // Reconstruct top multi-step session journeys
      const bySid = new Map();
      for (const row of journeyRes.results || []) {
        let s = bySid.get(row.sid);
        if (!s) {
          s = { paths: [], conv: 0 };
          bySid.set(row.sid, s);
        }
        if (s.paths.length < 8) s.paths.push(row.path);
        if (row.converted) s.conv = 1;
      }
      const journeyCounts = new Map();
      for (const s of bySid.values()) {
        const key = s.paths.join(' -> ');
        const cur = journeyCounts.get(key) || { journey: key, steps: s.paths, sessions: 0, conversions: 0 };
        cur.sessions += 1;
        cur.conversions += s.conv;
        journeyCounts.set(key, cur);
      }
      const topPaths = Array.from(journeyCounts.values())
        .sort((a, b) => b.sessions - a.sessions)
        .slice(0, 40);

      return cachedJsonResp({
        range: { from, to, device: deviceFilter || 'all' },
        nodes,
        links,
        top_paths: topPaths,
      });
    }

    if (endpoint === '/api/analytics/heatmap') {
      const path = normalizePath(url.searchParams.get('path') || '/');
      const metaQ = deviceFilter
        ? db.prepare(
            `SELECT COUNT(*) AS pageviews, COUNT(DISTINCT sid) AS sessions,
                    ROUND(AVG(doc_h)) AS avg_doc_h, ROUND(AVG(vp_w)) AS avg_vp_w,
                    ROUND(AVG(dwell_ms)) AS avg_dwell_ms, ROUND(AVG(max_scroll), 1) AS avg_scroll_pct
             FROM pv WHERE day >= ? AND day <= ? AND path = ? AND device = ?`
          ).bind(from, to, path, deviceFilter)
        : db.prepare(
            `SELECT COUNT(*) AS pageviews, COUNT(DISTINCT sid) AS sessions,
                    ROUND(AVG(doc_h)) AS avg_doc_h, ROUND(AVG(vp_w)) AS avg_vp_w,
                    ROUND(AVG(dwell_ms)) AS avg_dwell_ms, ROUND(AVG(max_scroll), 1) AS avg_scroll_pct
             FROM pv WHERE day >= ? AND day <= ? AND path = ?`
          ).bind(from, to, path);

      const gridQ = deviceFilter
        ? db.prepare(
            `SELECT kind, gx, gy, SUM(cnt) AS cnt
             FROM hm_grid WHERE day >= ? AND day <= ? AND path = ? AND device = ?
             GROUP BY kind, gx, gy ORDER BY cnt DESC LIMIT 2500`
          ).bind(from, to, path, deviceFilter)
        : db.prepare(
            `SELECT kind, gx, gy, SUM(cnt) AS cnt
             FROM hm_grid WHERE day >= ? AND day <= ? AND path = ?
             GROUP BY kind, gx, gy ORDER BY cnt DESC LIMIT 2500`
          ).bind(from, to, path);

      const elsQ = deviceFilter
        ? db.prepare(
            `SELECT kind, selector, MAX(label) AS label, SUM(cnt) AS cnt,
                    SUM(sum_ms) AS total_ms,
                    ROUND(CAST(SUM(sum_rx) AS REAL) / SUM(cnt) / 10.0, 1) AS rx_pct,
                    ROUND(CAST(SUM(sum_ry) AS REAL) / SUM(cnt) / 10.0, 1) AS ry_pct
             FROM el_stats WHERE day >= ? AND day <= ? AND path = ? AND device = ?
             GROUP BY kind, selector ORDER BY cnt DESC LIMIT 250`
          ).bind(from, to, path, deviceFilter)
        : db.prepare(
            `SELECT kind, selector, MAX(label) AS label, SUM(cnt) AS cnt,
                    SUM(sum_ms) AS total_ms,
                    ROUND(CAST(SUM(sum_rx) AS REAL) / SUM(cnt) / 10.0, 1) AS rx_pct,
                    ROUND(CAST(SUM(sum_ry) AS REAL) / SUM(cnt) / 10.0, 1) AS ry_pct
             FROM el_stats WHERE day >= ? AND day <= ? AND path = ?
             GROUP BY kind, selector ORDER BY cnt DESC LIMIT 250`
          ).bind(from, to, path);

      const [metaRow, gridRes, elsRes] = await Promise.all([metaQ.first(), gridQ.all(), elsQ.all()]);

      const grid = { clicks: [], moves: [], rage: [], dead: [] };
      for (const r of gridRes.results || []) {
        const pt = {
          gx: r.gx,
          gy: r.gy,
          x_pct: Number(((r.gx + 0.5) * 2).toFixed(1)),
          y_pct: Number((r.gy + 0.5).toFixed(1)),
          cnt: r.cnt,
        };
        if (r.kind === 'c') grid.clicks.push(pt);
        else if (r.kind === 'm') grid.moves.push(pt);
        else if (r.kind === 'r') grid.rage.push(pt);
        else if (r.kind === 'd') grid.dead.push(pt);
      }

      const elements = { clicks: [], dead: [], rage: [] };
      const sections = [];
      const forms = [];
      for (const e of elsRes.results || []) {
        if (e.kind === 'click') elements.clicks.push({ selector: e.selector, label: e.label, cnt: e.cnt, rx_pct: e.rx_pct, ry_pct: e.ry_pct });
        else if (e.kind === 'dead') elements.dead.push({ selector: e.selector, label: e.label, cnt: e.cnt, rx_pct: e.rx_pct, ry_pct: e.ry_pct });
        else if (e.kind === 'rage') elements.rage.push({ selector: e.selector, label: e.label, cnt: e.cnt, rx_pct: e.rx_pct, ry_pct: e.ry_pct });
        else if (e.kind === 'section') sections.push({ selector: e.selector, label: e.label, views: e.cnt, total_dwell_ms: e.total_ms, avg_dwell_ms: e.cnt > 0 ? Math.round(e.total_ms / e.cnt) : 0 });
        else if (e.kind.startsWith('form_')) forms.push({ kind: e.kind, selector: e.selector, label: e.label, cnt: e.cnt });
      }

      return cachedJsonResp({
        range: { from, to, device: deviceFilter || 'all' },
        meta: {
          path,
          grid_cols: 50,
          grid_rows: 100,
          pageviews: Number(metaRow?.pageviews || 0),
          sessions: Number(metaRow?.sessions || 0),
          avg_doc_h: Number(metaRow?.avg_doc_h || 0),
          avg_vp_w: Number(metaRow?.avg_vp_w || 0),
          avg_dwell_ms: Number(metaRow?.avg_dwell_ms || 0),
          avg_scroll_pct: Number(metaRow?.avg_scroll_pct || 0),
        },
        grid,
        elements,
        sections,
        forms,
      });
    }

    // Mọi lượt gửi form và bấm liên hệ, gộp theo trang: một lần hỏi là đủ cho bảng Lead.
    if (endpoint === '/api/analytics/leads') {
      const rows = await db.prepare(
        `SELECT path, kind, selector, SUM(cnt) AS cnt FROM el_stats
         WHERE day >= ? AND day <= ? AND kind IN ('form_submit', 'form_contact')
         GROUP BY path, kind, selector ORDER BY cnt DESC LIMIT 1000`
      ).bind(from, to).all();
      return cachedJsonResp({ range: { from, to }, rows: rows.results || [] });
    }

    if (endpoint === '/api/analytics/pages') {
      const limit = clampInt(url.searchParams.get('limit'), 1, 500, 200);
      const rows = await db.prepare(
        `SELECT path, COUNT(*) AS pageviews, COUNT(DISTINCT sid) AS sessions,
                COUNT(DISTINCT vid) AS visitors,
                ROUND(AVG(dwell_ms)) AS avg_dwell_ms,
                ROUND(AVG(max_scroll), 1) AS avg_scroll_pct,
                SUM(clicks) AS clicks, SUM(rage_clicks) AS rage_clicks,
                SUM(dead_clicks) AS dead_clicks, SUM(converted) AS conversions
         FROM pv WHERE day >= ? AND day <= ?
         GROUP BY path ORDER BY pageviews DESC LIMIT ?`
      ).bind(from, to, limit).all();

      return cachedJsonResp({
        range: { from, to },
        pages: rows.results || [],
      });
    }

    // Số lượt ghé theo giờ trong ngày (giờ UTC, bên đọc tự đổi sang giờ của mình): để chọn giờ đăng bài.
    if (endpoint === '/api/analytics/hours') {
      const rows = await db.prepare(
        `SELECT CAST(strftime('%H', ts, 'unixepoch') AS INTEGER) AS hour, COUNT(DISTINCT sid) AS sessions
         FROM pv WHERE day >= ? AND day <= ?
         GROUP BY hour ORDER BY hour`
      ).bind(from, to).all();
      return cachedJsonResp({ range: { from, to }, hours: rows.results || [] });
    }

    if (endpoint === '/api/analytics/sessions') {
      const limit = clampInt(url.searchParams.get('limit'), 1, 200, 50);
      const sidsRes = await db.prepare(
        `SELECT sid, MIN(ts) AS start_ts, MIN(day) AS day, MIN(device) AS device,
                MAX(country) AS country, MAX(city) AS city, MAX(converted) AS converted
         FROM pv WHERE day >= ? AND day <= ?
         GROUP BY sid ORDER BY start_ts DESC LIMIT ?`
      ).bind(from, to, limit).all();

      const sessions = sidsRes.results || [];
      if (!sessions.length) return jsonResp({ range: { from, to }, sessions: [] });

      const placeholders = sessions.map(() => '?').join(',');
      const stepRows = await db.prepare(
        `SELECT sid, step, path, from_path, referrer, utm_source, utm_medium, utm_campaign,
                dwell_ms, max_scroll, clicks, rage_clicks, dead_clicks, converted
         FROM pv WHERE sid IN (${placeholders})
         ORDER BY sid, step ASC`
      ).bind(...sessions.map((s) => s.sid)).all();

      const stepsBySid = new Map();
      for (const r of stepRows.results || []) {
        if (!stepsBySid.has(r.sid)) stepsBySid.set(r.sid, []);
        stepsBySid.get(r.sid).push(r);
      }

      return cachedJsonResp({
        range: { from, to },
        sessions: sessions.map((s) => {
          const steps = stepsBySid.get(s.sid) || [];
          const first = steps[0] || {};
          return {
            sid: s.sid,
            day: s.day,
            device: s.device,
            country: s.country,
            city: s.city,
            source: deriveSourceNode({ s: first.utm_source, m: first.utm_medium }, first.referrer),
            utm_campaign: first.utm_campaign || '',
            converted: s.converted,
            steps: steps.map((st) => ({
              step: st.step,
              path: st.path,
              dwell_ms: st.dwell_ms,
              max_scroll: st.max_scroll,
              clicks: st.clicks,
              rage_clicks: st.rage_clicks,
              dead_clicks: st.dead_clicks,
            })),
          };
        }),
      });
    }

    return jsonResp({
      error: 'Unknown analytics endpoint',
      available: [
        '/api/analytics/overview',
        '/api/analytics/traffic',
        '/api/analytics/flow',
        '/api/analytics/heatmap?path=/&device=all',
        '/api/analytics/pages',
        '/api/analytics/leads',
        '/api/analytics/sessions',
      ],
    }, 404);
  } catch (err) {
    console.error('[analytics/export]', err?.message || err);
    return jsonResp({ error: 'Analytics query failed' }, 500);
  }
}

export async function pruneOldAnalytics(env) {
  if (!env.ANALYTICS_DB) return;
  const pvCutoff = formatDayVN(Date.now() - 180 * 86400 * 1000);
  const aggCutoff = formatDayVN(Date.now() - 365 * 86400 * 1000);
  await env.ANALYTICS_DB.batch([
    env.ANALYTICS_DB.prepare('DELETE FROM pv WHERE day < ?').bind(pvCutoff),
    env.ANALYTICS_DB.prepare('DELETE FROM hm_grid WHERE day < ?').bind(aggCutoff),
    env.ANALYTICS_DB.prepare('DELETE FROM el_stats WHERE day < ?').bind(aggCutoff),
    env.ANALYTICS_DB.prepare('DELETE FROM flow_edges WHERE day < ?').bind(aggCutoff),
  ]).catch((err) => console.error('[analytics/prune]', err?.message || err));
}
