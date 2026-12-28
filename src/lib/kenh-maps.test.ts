import { describe, it, expect, vi, afterEach } from 'vitest';
import worker from '../staging-worker.js';

/** Link website trên hồ sơ Google Maps không được ghi nhầm thành quảng cáo. Mọi dịch vụ ngoài đều là giả. */
async function gui(them: object) {
  const nhan: any[] = [];
  vi.stubGlobal('fetch', vi.fn(async (u: any, init: any) => {
    if (String(u).includes('crm.pancake.vn') && init?.method === 'POST') nhan.push(JSON.parse(init.body).record);
    return new Response(JSON.stringify({ data: { id: 'r1' }, contact: { id: 'c1' } }), { status: 200 });
  }));
  const body = { fullName: 'Thu Nghiem', phone: '0912345678', source: 'co-so-go-vap', page_url: 'https://truongvietanh.com/co-so/lien-cap-go-vap/', ...them };
  const r = await (worker as any).fetch(new Request('https://truongvietanh.com/api/lead', { method: 'POST', body: JSON.stringify(body) }), { GHL_API_KEY: 'gia', PANCAKE_API_KEY: 'gia' }, { waitUntil() {} });
  expect(r.status).toBe(200);
  return nhan[0];
}
afterEach(() => vi.unstubAllGlobals());

describe('kênh của lead đến từ Google', () => {
  it('link hồ sơ Maps ghi Google Maps, không phải Google Ads', async () => {
    const r = await gui({ utm_source: 'google-maps', utm_medium: 'organic', utm_campaign: 'ho-so-go-vap' });
    expect(r).toMatchObject({ utm_medium: 'organic', dien_giai_nguon_mkt: 'co-so-go-vap (Google Maps)' });
  });
  it('google + organic là khách tự tìm', async () => {
    const r = await gui({ utm_source: 'google', utm_medium: 'organic' });
    expect(r.dien_giai_nguon_mkt).toBe('co-so-go-vap (Organic)');
  });
  it('quảng cáo Google vẫn ghi Google Ads', async () => {
    expect((await gui({ utm_source: 'google', utm_medium: 'cpc' })).dien_giai_nguon_mkt).toBe('co-so-go-vap (Google Ads)');
    expect((await gui({ utm_source: 'google', utm_medium: 'organic', page_url: 'https://truongvietanh.com/?gclid=abc' })).dien_giai_nguon_mkt).toBe('co-so-go-vap (Google Ads)');
  });
});
