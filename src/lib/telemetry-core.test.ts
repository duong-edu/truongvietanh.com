import { describe, it, expect } from 'vitest';
import {
  isBotUserAgent,
  formatDayVN,
  normalizePath,
  scrubText,
  deriveSourceNode,
  sanitizeTelemetryPayload,
  buildD1Statements,
  timingSafeEqualString,
  handleTelemetryIngest,
  handleAnalyticsExport,
  buildAnalyticsCacheKey,
} from './telemetry-core.js';

function createMockDb() {
  const executed = [];
  const db = {
    executed,
    prepare(sql) {
      return {
        sql,
        params: [],
        bind(...args) {
          this.params = args;
          return this;
        },
        async first() {
          return { pageviews: 12, sessions: 5, visitors: 4, conversions: 1, avg_dwell_ms: 42000, avg_scroll_pct: 68.5, total_clicks: 18, rage_clicks: 0, dead_clicks: 2 };
        },
        async all() {
          return { results: [] };
        },
      };
    },
    async batch(stmts) {
      executed.push(...stmts);
      return stmts.map(() => ({ success: true }));
    },
  };
  return db;
}

describe('telemetry-core', () => {
  it('filters crawlers/bots and allows real browsers', () => {
    expect(isBotUserAgent('Mozilla/5.0 (compatible; Googlebot/2.1)')).toBe(true);
    expect(isBotUserAgent('Chrome-Lighthouse')).toBe(true);
    expect(isBotUserAgent('curl/8.4.0')).toBe(true);
    expect(isBotUserAgent('')).toBe(true);
    expect(
      isBotUserAgent(
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1'
      )
    ).toBe(false);
  });

  it('normalizes paths stripping query PII and trailing slashes', () => {
    expect(normalizePath('/cam-on/?name=Nguyen&phone=0901234567#top')).toBe('/cam-on');
    expect(normalizePath('/Hoc-Phi///')).toBe('/hoc-phi');
    expect(normalizePath('/')).toBe('/');
    expect(normalizePath('')).toBe('/');
  });

  it('scrubs emails and Vietnamese phone numbers from text labels', () => {
    expect(scrubText('Liên hệ a@b.com hoặc 0916961409 ngay')).toBe('Liên hệ [email] hoặc [tel] ngay');
    expect(scrubText('  Đặt lịch\n\ttham quan  ')).toBe('Đặt lịch tham quan');
  });

  it('formats YYYY-MM-DD in Asia/Ho_Chi_Minh (+07:00)', () => {
    // 2026-12-12T18:00:00Z is 2026-12-13 01:00:00 in VN
    const ms = Date.UTC(2026, 11, 12, 18, 0, 0);
    expect(formatDayVN(ms)).toBe('2026-12-13');
  });

  it('derives clean Sankey source nodes from UTM and referrer', () => {
    expect(deriveSourceNode({ s: 'facebook', m: 'cpc' }, 'l.facebook.com')).toBe('src:facebook/cpc');
    expect(deriveSourceNode({ s: '', m: '' }, 'www.google.com.vn')).toBe('src:google/organic');
    expect(deriveSourceNode({ s: '', m: '' }, 'm.facebook.com')).toBe('src:facebook/social');
    expect(deriveSourceNode({ s: '', m: '' }, 'direct')).toBe('src:direct');
    expect(deriveSourceNode({ s: '', m: '' }, 'vnexpress.net')).toBe('src:vnexpress.net/referral');
  });

  it('sanitizes payloads, drops invalid entries, and caps sizes safely', () => {
    expect(sanitizeTelemetryPayload(null)).toBeNull();
    expect(sanitizeTelemetryPayload({ sid: '123', vid: '456' })).toBeNull();

    const oversizedGrid = Array.from({ length: 220 }, (_, i) => ['m', i % 50, i % 100, 2]);
    oversizedGrid.push(['bad', 1, 1, 1]);
    oversizedGrid.push(['c', 999, 1, 1]);

    const clean = sanitizeTelemetryPayload({
      new_pv: 1,
      sid: 'abcdef0123456789',
      vid: '1234567890abcdef',
      step: 2,
      path: '/hoc-phi/?email=test@va.vn',
      from: '/hoc-phi/',
      dev: 'm',
      dwell: 999999999,
      scroll: 140,
      grid: oversizedGrid,
      els: [
        { k: 'click', s: 'a.btn-cta', l: 'Gửi tới ph@gmail.com', c: 1, ms: 0, rx: 450, ry: 300 },
        { k: 'invalid_kind', s: 'div', l: 'x', c: 1 },
      ],
    });

    expect(clean).not.toBeNull();
    expect(clean.path).toBe('/hoc-phi');
    expect(clean.from).toBe(''); // self-transition removed
    expect(clean.dwell).toBe(1800000);
    expect(clean.scroll).toBe(100);
    expect(clean.grid.length).toBe(160);
    expect(clean.els).toHaveLength(1);
    expect(clean.els[0].l).toBe('Gửi tới [email]');
  });

  it('builds INSERT + flow_edges + grid + element statements for new pageviews and UPDATE for deltas', () => {
    const db = createMockDb();
    const first = sanitizeTelemetryPayload({
      new_pv: 1,
      sid: 'aaaa1111bbbb2222',
      vid: 'cccc3333dddd4444',
      step: 1,
      path: '/',
      ref: 'google.com',
      utm: { s: 'google', m: 'cpc', c: 'tuyen-sinh-2026', t: 'hero' },
      dev: 'd',
      dwell: 5200,
      scroll: 45,
      clicks: 1,
      grid: [['c', 25, 12, 1], ['m', 10, 5, 4]],
      els: [{ k: 'click', s: 'a.hero-cta', l: 'Đặt lịch tham quan', c: 1, ms: 0, rx: 510, ry: 480 }],
    });
    const stmts1 = buildD1Statements(db, first, { day: '2026-12-13', country: 'VN', city: 'Ho Chi Minh City' });
    expect(stmts1.length).toBe(5); // pv + flow_edges(src) + 2 hm_grid + 1 el_stats
    expect(stmts1[0].sql).toContain('INSERT INTO pv');
    expect(stmts1[1].sql).toContain('INSERT INTO flow_edges');
    expect(stmts1[1].params[1]).toBe('src:google/cpc');
    expect(stmts1[1].params[2]).toBe('/');

    const delta = sanitizeTelemetryPayload({
      new_pv: 0,
      sid: 'aaaa1111bbbb2222',
      vid: 'cccc3333dddd4444',
      step: 1,
      path: '/',
      dev: 'd',
      dwell: 12000,
      scroll: 85,
      conv: 1,
      funnel: 'home-brochure',
      grid: [],
      els: [],
    });
    const stmts2 = buildD1Statements(db, delta, { day: '2026-12-13' });
    expect(stmts2.length).toBe(2); // UPDATE pv + flow_edges(lead:home-brochure)
    expect(stmts2[0].sql).toContain('UPDATE pv');
    expect(stmts2[1].params[2]).toBe('lead:home-brochure');
  });

  it('validates API key in timing-safe manner and guards export endpoints', async () => {
    expect(await timingSafeEqualString('secret-123', 'secret-123')).toBe(true);
    expect(await timingSafeEqualString('secret-123', 'secret-124')).toBe(false);
    expect(await timingSafeEqualString('', '')).toBe(false);

    const db = createMockDb();
    const env = { ANALYTICS_DB: db, ANALYTICS_API_KEY: 'va_test_key_999' };

    const unauthReq = new Request('https://truongvietanh.com/api/analytics/overview');
    const unauthRes = await handleAnalyticsExport(unauthReq, env, new URL(unauthReq.url));
    expect(unauthRes.status).toBe(401);

    const authReq = new Request('https://truongvietanh.com/api/analytics/overview?from=2026-12-01&to=2026-12-13', {
      headers: { Authorization: 'Bearer va_test_key_999' },
    });
    const authRes = await handleAnalyticsExport(authReq, env, new URL(authReq.url));
    expect(authRes.status).toBe(200);
    const json = await authRes.json();
    expect(json.summary.pageviews).toBe(12);
    expect(json.summary.conversion_rate_pct).toBe(20);
  });

  it('xuất số lượt ghé theo giờ, và chỉ cho người có khóa', async () => {
    const env = { ANALYTICS_DB: createMockDb(), ANALYTICS_API_KEY: 'va_test_key_999' };
    const url = 'https://truongvietanh.com/api/analytics/hours?from=2026-12-01&to=2026-12-13';
    const khongKhoa = new Request(url);
    expect((await handleAnalyticsExport(khongKhoa, env, new URL(url))).status).toBe(401);
    const coKhoa = new Request(url, { headers: { Authorization: 'Bearer va_test_key_999' } });
    const res = await handleAnalyticsExport(coKhoa, env, new URL(url));
    expect(res.status).toBe(200);
    expect((await res.json()).hours).toEqual([]);
  });

  it('ingests telemetry via handleTelemetryIngest and writes to D1 via waitUntil', async () => {
    const db = createMockDb();
    const pending = [];
    const ctx = { waitUntil: (p) => pending.push(p) };
    const req = new Request('https://truongvietanh.com/api/t', {
      method: 'POST',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36',
        Origin: 'https://truongvietanh.com',
      },
      body: JSON.stringify({
        new_pv: 1,
        sid: '1111222233334444',
        vid: '5555666677778888',
        step: 1,
        path: '/doi-ngu',
        dev: 'd',
        grid: [['c', 20, 15, 1]],
        els: [],
      }),
    });
    const res = await handleTelemetryIngest(req, { ANALYTICS_DB: db }, ctx);
    expect(res.status).toBe(204);
    await Promise.all(pending);
    expect(db.executed.length).toBe(3); // pv + flow_edges + hm_grid
  });

  it('caches authorized /api/analytics/* responses with proper TTL, auth guard, and nocache bypass', async () => {
    const store = new Map();
    const putControls = [];
    const origCaches = (globalThis as any).caches;
    (globalThis as any).caches = {
      default: {
        async match(req: Request) {
          const hit = store.get(req.url);
          return hit ? hit.clone() : undefined;
        },
        async put(req: Request, resp: Response) {
          putControls.push(resp.headers.get('Cache-Control'));
          store.set(req.url, resp.clone());
        },
      },
    };

    try {
      let queryCount = 0;
      const db = {
        prepare(sql: string) {
          return {
            sql,
            bind() { return this; },
            async first() {
              queryCount += 1;
              return { pageviews: 9, sessions: 3, visitors: 3, conversions: 1, avg_dwell_ms: 15000, avg_scroll_pct: 50, total_clicks: 4, rage_clicks: 0, dead_clicks: 0 };
            },
            async all() {
              queryCount += 1;
              return { results: [] };
            },
          };
        },
      };
      const env = { ANALYTICS_DB: db, ANALYTICS_API_KEY: 'va_cache_test_key' };

      // Historical range -> TTL 3600
      const histUrl = 'https://truongvietanh.com/api/analytics/overview?from=2026-12-01&to=2026-12-10';
      const r1 = await handleAnalyticsExport(
        new Request(histUrl, { headers: { Authorization: 'Bearer va_cache_test_key' } }),
        env,
        new URL(histUrl),
      );
      expect(r1.status).toBe(200);
      expect(r1.headers.get('X-Analytics-Cache')).toBe('MISS');
      expect(putControls[0]).toBe('public, max-age=3600');
      const queriesAfterMiss = queryCount;
      expect(queriesAfterMiss).toBeGreaterThan(0);

      // 2nd call hits cache -> 0 extra D1 queries
      const r2 = await handleAnalyticsExport(
        new Request(histUrl, { headers: { Authorization: 'Bearer va_cache_test_key' } }),
        env,
        new URL(histUrl),
      );
      expect(r2.status).toBe(200);
      expect(r2.headers.get('X-Analytics-Cache')).toBe('HIT');
      expect(queryCount).toBe(queriesAfterMiss);

      // Unauthorized call still gets 401 even when cache is warm
      const rUnauth = await handleAnalyticsExport(new Request(histUrl), env, new URL(histUrl));
      expect(rUnauth.status).toBe(401);

      // nocache=1 bypasses cache
      const bypassUrl = `${histUrl}&nocache=1`;
      const rBypass = await handleAnalyticsExport(
        new Request(bypassUrl, { headers: { Authorization: 'Bearer va_cache_test_key' } }),
        env,
        new URL(bypassUrl),
      );
      expect(rBypass.status).toBe(200);
      expect(rBypass.headers.get('X-Analytics-Cache')).toBe('BYPASS');
      expect(queryCount).toBeGreaterThan(queriesAfterMiss);

      // Range including today -> TTL 300
      const today = formatDayVN(Date.now());
      const liveUrl = `https://truongvietanh.com/api/analytics/overview?from=${today}&to=${today}`;
      const rLive = await handleAnalyticsExport(
        new Request(liveUrl, { headers: { Authorization: 'Bearer va_cache_test_key' } }),
        env,
        new URL(liveUrl),
      );
      expect(rLive.status).toBe(200);
      expect(putControls[putControls.length - 1]).toBe('public, max-age=300');

      // Cache key normalizes heatmap path and ignores unrelated query params
      const k1 = buildAnalyticsCacheKey('/api/analytics/heatmap', new URL('https://truongvietanh.com/api/analytics/heatmap?path=/Hoc-Phi/&foo=1'), { from: '2026-12-01', to: '2026-12-10' }, 'd');
      const k2 = buildAnalyticsCacheKey('/api/analytics/heatmap', new URL('https://truongvietanh.com/api/analytics/heatmap?path=/hoc-phi&bar=2'), { from: '2026-12-01', to: '2026-12-10' }, 'd');
      expect(k1.url).toBe(k2.url);
    } finally {
      (globalThis as any).caches = origCaches;
    }
  });
});
