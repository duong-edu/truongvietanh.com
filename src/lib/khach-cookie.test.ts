import { describe, it, expect } from 'vitest';
import { docKhach, nhoLuotXem, nhanLuaChon, boSungLead, nguonTuReferrer } from './khach-cookie.js';

const G0 = Date.UTC(2026, 11, 1, 3) / 1000;
const O = 'https://truongvietanh.com';
const giu = (r: Response) => r.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
const xem = (path: string, cookie: string, giay: number, them: Record<string, string> = {}) => {
  const u = new URL(path, O);
  return nhoLuotXem(new Response('<html>', { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=30' } }), new Request(u, { headers: { Cookie: cookie, Accept: 'text/html', ...them } }), u, giay);
};
const chon = (body: object, cookie = '', origin = O) =>
  nhanLuaChon(new Request(O + '/api/cookie', { method: 'POST', body: JSON.stringify(body), headers: { Origin: origin, Cookie: cookie } }), new URL(O + '/api/cookie'), G0);
const lead = (them = {}) => ({ utmSource: 'direct', utmMedium: 'none', utmCampaign: '', utmContent: '', utmTerm: '', pkeMkter: '', page: O + '/noi-tru/', ...them }) as any;

describe('cookie nhớ khách', () => {
  it('chưa đồng ý hoặc từ chối thì không ghi gì, giữ nguyên cache chung', () => {
    for (const c of ['', 'va_cookie=no']) {
      const r = xem('/hoc-phi/', c, G0);
      expect(r.headers.getSetCookie()).toEqual([]);
      expect(r.headers.get('Cache-Control')).toContain('s-maxage=30');
    }
  });

  it('đồng ý: máy chủ ghi cookie HttpOnly, không để cache chung giữ', async () => {
    const r = await chon({ chon: 'yes', utm: { utm_source: 'google', utm_medium: 'cpc', utm_campaign: 'noi-tru-12' }, path: '/noi-tru/' });
    expect(r.status).toBe(204);
    const [a, b] = r.headers.getSetCookie();
    expect(a).toMatch(/^va_cookie=yes;.*Max-Age=15552000/);
    expect(a).not.toContain('HttpOnly');
    expect(b).toMatch(/^va_kh=.*HttpOnly/);
    expect(xem('/', giu(r), G0 + 5).headers.get('Cache-Control')).toBe('private, max-age=60');
  });

  it('quay lại sau 5 ngày rồi đăng ký: lead về đúng quảng cáo, có hành trình', async () => {
    const r = await chon({ chon: 'yes', utm: { utm_source: 'google', utm_medium: 'cpc', utm_campaign: 'noi-tru-12', pke_mkter: 'van.le' }, path: '/noi-tru/' });
    let c = giu(r);
    c = 'va_cookie=yes; ' + giu(xem('/hoc-phi/', c, G0 + 60));
    c = 'va_cookie=yes; ' + giu(xem('/noi-tru/', c, G0 + 5 * 86400));
    const d = boSungLead(lead(), c, G0 + 5 * 86400 + 30);
    expect(d).toMatchObject({ utmSource: 'google', utmMedium: 'cpc', utmCampaign: 'noi-tru-12', pkeMkter: 'van.le' });
    expect(d.hanhTrinh).toBe('Lần đầu ghé web 01/12 (google) · 2 lần ghé, 3 trang · Quan tâm: Nội trú, Học phí · Đến qua link ngày 01/12: google / noi-tru-12');
  });

  it('không đè UTM thật của lần gửi này; quá 30 ngày thì thôi tính quảng cáo', async () => {
    const c = giu(await chon({ chon: 'yes', utm: { utm_source: 'google' }, path: '/' }));
    expect(boSungLead(lead({ utmSource: 'facebook', utmMedium: 'paid' }), c, G0).utmSource).toBe('facebook');
    expect(boSungLead(lead({ page: O + '/?fbclid=1' }), c, G0).utmSource).toBe('direct');
    expect(boSungLead(lead(), c, G0 + 31 * 86400).utmSource).toBe('direct');
  });

  it('link chỉ có gclid/fbclid vẫn nhớ được kênh', async () => {
    const c = giu(await chon({ chon: 'yes', utm: { utm_source: 'direct', page_url: O + '/hoc-phi/?gclid=abc' }, path: '/hoc-phi/' }));
    const d = boSungLead(lead(), c, G0);
    expect(d.kenhDaNho).toBe('Google Ads');
    expect(d.utmSource).toBe('direct');
  });

  it('từ chối thì xoá; trang khác nguồn không gọi được', async () => {
    const r = await chon({ chon: 'no' }, 'va_cookie=yes; va_kh=x');
    expect(r.headers.getSetCookie()[1]).toMatch(/^va_kh=;.*Max-Age=0/);
    expect((await chon({ chon: 'yes' }, '', 'https://la.example')).status).toBe(403);
    expect((await chon({ chon: 'gi do' })).status).toBe(400);
  });

  it('cookie hỏng, bị sửa hoặc khách chưa đồng ý thì lead giữ nguyên', () => {
    const doc = btoa(JSON.stringify({ v: 1, d: 1, f: '<script>\n', n: -4, p: 'x', l: 1, t: { '<b>': 9, 'Học phí': 2 } }).replace(/[^\x00-\x7f]/g, ''));
    expect(docKhach('va_kh=' + doc)).toMatchObject({ f: 'script', n: 0, p: 0, t: {} });
    expect(boSungLead(lead(), 'va_cookie=yes; va_kh=%%%')).toEqual(lead());
    expect(boSungLead(lead(), 'va_kh=' + doc)).toEqual(lead());
  });

  it('không đếm ảnh, tệp và lần tải trước; không đếm bot lạ không xin HTML', () => {
    for (const h of [{ 'Sec-Fetch-Dest': 'empty' }, { 'Sec-Purpose': 'prefetch' }] as Record<string, string>[])
      expect(xem('/', 'va_cookie=yes', G0, h).headers.getSetCookie()).toEqual([]);
  });

  it('ngày tính theo giờ Việt Nam', () => {
    const r = xem('/', 'va_cookie=yes', Date.UTC(2026, 11, 1, 19) / 1000); // 2 giờ sáng 02/12 ở Việt Nam
    expect(boSungLead(lead(), 'va_cookie=yes; ' + giu(r), G0).hanhTrinh).toContain('02/12');
  });

  it('đọc nguồn từ trang dẫn tới', () => {
    expect(nguonTuReferrer('https://www.google.com.vn/')).toBe('Tìm trên Google');
    expect(nguonTuReferrer('https://l.facebook.com/x')).toBe('Facebook');
    expect(nguonTuReferrer('https://gemini.google.com/')).toBe('Trợ lý AI');
    expect(nguonTuReferrer('')).toBe('Vào thẳng');
  });
});
