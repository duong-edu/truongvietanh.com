import { describe, expect, it } from 'vitest';
import { pancakeCounts } from './pancake-counts.js';

const tra = (n) => ({ json: async () => ({ data: { new: { total_entries: n }, nurturing: { total_entries: n + 1 }, converted: { total_entries: n + 2 }, cancel: { total_entries: 9 } } }) });

describe('pancakeCounts', () => {
  it('đếm theo ngày giờ Việt Nam, chỉ trả con số', async () => {
    const goi = [];
    const r = await pancakeCounts({
      workspaceId: '1', apiKey: 'k', from: '2026-12-21', to: '2026-12-27',
      fetcher: async (url) => { const f = JSON.parse(new URL(url).searchParams.get('filter')).fields; goi.push(f); return tra(f.length > 1 ? 1 : 10); },
    });
    expect(r.status).toBe(200);
    expect(r.body.all).toEqual({ new: 10, nurturing: 11, converted: 12 });
    expect(r.body.web).toEqual({ new: 1, nurturing: 2, converted: 3 });
    expect(Object.keys(r.body)).toEqual(['from', 'to', 'all', 'web', 'allNoAd', 'webNoAd']);
    expect(goi[2].some((x) => x.field_name === 'ad_id' && x.type === '$having_no_value')).toBe(true);
    expect(goi[0][0].value).toEqual(['2026-12-20T17:00:00.000Z', '2026-12-27T16:59:59.999Z']);
    expect(JSON.stringify(r.body)).not.toContain('"k"');
  });

  it('ngày sai hoặc Pancake trả lạ thì báo lỗi', async () => {
    expect((await pancakeCounts({ workspaceId: '1', apiKey: 'k', from: 'x', to: '2026-12-27' })).status).toBe(400);
    const r = await pancakeCounts({ workspaceId: '1', apiKey: 'k', from: '2026-12-21', to: '2026-12-27', fetcher: async () => ({ json: async () => ({ success: false }) }) });
    expect(r.status).toBe(502);
  });
});
