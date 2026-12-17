import { describe, it, expect, vi, afterEach } from 'vitest';
import worker from '../staging-worker.js';
import { ghiLuotXem, setKhach } from './khach-cookie.js';

const O = 'https://truongvietanh.com';
const giay = Math.floor(Date.now() / 1000);
const khach = 'va_cookie=yes; ' + setKhach(ghiLuotXem(null, { path: '/noi-tru/', params: new URLSearchParams('utm_source=google&utm_medium=cpc&utm_campaign=nt12'), referrer: '', giay: giay - 3 * 86400 })).split(';')[0];

/** Gửi form tới worker, mọi dịch vụ ngoài đều là giả. Trả về những gì Pancake nhận được. */
async function gui(body: object, cookie = '') {
  const nhan: any[] = [];
  vi.stubGlobal('fetch', vi.fn(async (u: any, init: any) => {
    if (String(u).includes('crm.pancake.vn') && init?.method === 'POST') nhan.push(JSON.parse(init.body).record);
    return new Response(JSON.stringify({ data: { id: 'r1' }, contact: { id: 'c1' } }), { status: 200 });
  }));
  const req = new Request(O + '/api/lead', { method: 'POST', body: JSON.stringify(body), headers: cookie ? { Cookie: cookie } : {} });
  const r = await (worker as any).fetch(req, { GHL_API_KEY: 'gia', PANCAKE_API_KEY: 'gia' }, { waitUntil() {} });
  expect(r.status).toBe(200);
  return nhan[0];
}
const form = { fullName: 'Thu Nghiem', phone: '0912345678', source: 'noi-tru-pillar', utm_source: 'direct', utm_medium: 'none', page_url: O + '/noi-tru/', note: 'Con thích bơi' };
afterEach(() => vi.unstubAllGlobals());

describe('/api/lead với cookie nhớ khách', () => {
  it('khách đã đồng ý, quay lại sau 3 ngày: CRM ghi Google Ads và hành trình, giữ ghi chú', async () => {
    const r = await gui(form, khach);
    expect(r).toMatchObject({ utm_source: 'google', utm_medium: 'paid', utm_campaign: 'nt12', dien_giai_nguon_mkt: 'noi-tru-pillar (Google Ads)' });
    expect(r.mo_ta_khach_hang).toMatch(/^Con thích bơi\nLần đầu ghé web .*Nội trú/);
  });
  it('không cookie: lead y như trước', async () => {
    const r = await gui(form);
    expect(r).toMatchObject({ utm_source: 'direct', dien_giai_nguon_mkt: 'noi-tru-pillar (Organic)', mo_ta_khach_hang: 'Con thích bơi' });
  });
  it('bước 1 chỉ có tên và SĐT: để trống ô ghi chú cho bước 2', async () => {
    const r = await gui({ ...form, note: '', step: 'partial_capture' }, khach);
    expect(r.dien_giai_nguon_mkt).toBe('noi-tru-pillar (Google Ads)');
    expect(r.mo_ta_khach_hang).toBeUndefined();
  });
});
