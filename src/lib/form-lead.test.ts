// /api/lead: số quốc tế và dấu đếm riêng (form-hung, popup-hung). Mọi dịch vụ ngoài đều là giả.
import { describe, it, expect, vi, afterEach } from 'vitest';
import worker from '../staging-worker.js';
import { NHAN_FORM, NHAN_POPUP, THE_POPUP_CU } from './nhan-form.js';

const O = 'https://truongvietanh.com';
const ENV = { GHL_API_KEY: 'gia', PANCAKE_API_KEY: 'gia', ZALO_OA_TOKEN: 'gia', ZALO_SALES_USER_ID: 'gia' };

/** Gửi một lead. `cu` = lead đã có sẵn trong Pancake (mọi lần tạo mới trả "already exists"). */
async function gui(body: object, cu: any = null) {
  const out = { status: 0, pancake: [] as any[], ghl: [] as any[], zalo: [] as string[] };
  vi.stubGlobal('fetch', vi.fn(async (u: any, init: any = {}) => {
    const url = String(u);
    const json = (b: object, status = 200) => new Response(JSON.stringify(b), { status });
    if (url.includes('crm.pancake.vn')) {
      if (init.method !== 'POST') return json({ data: { entries: cu ? [cu] : [] } });
      const rec = JSON.parse(init.body).record;
      out.pancake.push(rec);
      if (cu && !rec.id) return json({ message: 'phone already exists' }, 422);
      return json({ data: { id: 'r1' } });
    }
    if (url.includes('/contacts/upsert')) out.ghl.push(JSON.parse(init.body));
    if (url.includes('openapi.zalo.me')) out.zalo.push(JSON.parse(init.body).message.text);
    return json({ contact: { id: 'c1' } });
  }));
  const req = new Request(O + '/api/lead', { method: 'POST', body: JSON.stringify(body) });
  const r = await (worker as any).fetch(req, ENV, { waitUntil() {} });
  out.status = r.status;
  return out;
}
const goc = { fullName: 'Thu Nghiem', phone: '0912345678', source: 'lien-he-page', page: O + '/lien-he/' };
afterEach(() => vi.unstubAllGlobals());

describe('số điện thoại nhiều nước', () => {
  it.each(['+61412345678', '+14155550123', '+420601123456', '+85512345678'])('nhận %s và gửi nguyên dạng quốc tế', async (phone) => {
    const r = await gui({ ...goc, phone });
    expect(r.status).toBe(200);
    expect(r.pancake[0].phone_number).toBe(phone);
    expect(r.ghl[0].phone).toBe(phone);
    expect(r.zalo[0]).toContain(phone);
  });
  it('số Việt Nam dạng +84 vẫn đổi về 0…', async () => {
    const r = await gui({ ...goc, phone: '+84 912 345 678' });
    expect(r.pancake[0].phone_number).toBe('0912345678');
  });
  it.each(['+12345', '0123456789', '12345', '+84123456789', '+123456789012345678'])('chỉ có số sai %s thì trả 400', async (phone) => {
    const r = await gui({ ...goc, phone });
    expect(r.status).toBe(400);
    expect(r.pancake).toHaveLength(0);
  });
});

describe('dấu đếm riêng', () => {
  it('form-hung tới GHL (tag), Pancake (ghi chú + nguồn) và Zalo; không đụng utm và người chạy', async () => {
    const r = await gui({ ...goc, tags: [NHAN_FORM], utm_source: 'facebook', utm_medium: 'cpc', utm_campaign: 'nt12', utm_pke_mkter: 'van.le' });
    expect(r.ghl[0].tags).toContain('form-hung');
    expect(r.ghl[0].tags).toContain('lien-he-page');
    expect(r.pancake[0]).toMatchObject({
      utm_source: 'facebook', utm_campaign: 'nt12', nguoi_chay: 'van.le',
      mo_ta_khach_hang: 'Nguồn form: form-hung',
      dien_giai_nguon_mkt: 'lien-he-page (Facebook Ads) · van.le · /lien-he/ · form-hung',
    });
    expect(r.zalo[0]).toContain('Nguồn form: form-hung');
  });
  it('bước 1 (tên + SĐT) đã mang dấu vào Pancake', async () => {
    const r = await gui({ ...goc, tags: [NHAN_FORM], step: 'partial_capture' });
    expect(r.pancake[0].mo_ta_khach_hang).toBe('Nguồn form: form-hung');
  });
  it('popup: nhận theo funnel, không điền utm_campaign', async () => {
    const r = await gui({ ...goc, source: NHAN_POPUP });
    expect(r.ghl[0].tags).toContain('popup-hung');
    expect(r.pancake[0]).toMatchObject({ utm_source: 'website', utm_campaign: '', mo_ta_khach_hang: 'Nguồn form: popup-hung' });
    expect(r.zalo[0]).toContain('Nguồn form: popup-hung');
  });
  // Bước 1 (tên + SĐT) không đi GHL, nên thẻ chỉ tới GHL ở lần gửi đủ.
  it('popup: kèm thẻ tour-truong của popup cũ', async () => {
    const r = await gui({ ...goc, source: NHAN_POPUP, tags: [NHAN_POPUP], step: 'full_submit' });
    expect(THE_POPUP_CU).toBe('tour-truong');
    expect(r.ghl[0].tags).toEqual(expect.arrayContaining(['popup-hung', 'tour-truong']));
    expect(r.ghl[0].tags.filter((t: string) => t === 'tour-truong')).toHaveLength(1);
  });
  it('bấm ảnh tư vấn viên rồi để lại số: so-hung kèm trang', async () => {
    const r = await gui({ ...goc, source: 'tu-van-noi', page: O + '/hoc-phi/?utm_source=facebook' });
    expect(r.pancake[0].mo_ta_khach_hang).toBe('Nguồn form: so-hung');
    expect(r.pancake[0].dien_giai_nguon_mkt).toContain('· /hoc-phi/ · so-hung');
  });
  it('bấm sư tử trước đó: lead mang leo-hung', async () => {
    const r = await gui({ ...goc, tags: [NHAN_FORM], va_dau: 'leo-hung' });
    expect(r.pancake[0].mo_ta_khach_hang).toBe('Nguồn form: leo-hung');
  });
  it('form-hung không mang thẻ tour-truong', async () => {
    const r = await gui({ ...goc, tags: [NHAN_FORM] });
    expect(r.ghl[0].tags).not.toContain('tour-truong');
  });
  it('form không bật dấu: lead y như trước', async () => {
    const r = await gui({ ...goc, source: 'noi-tru-pillar' });
    expect(r.ghl[0].tags).not.toContain('form-hung');
    expect(r.pancake[0].mo_ta_khach_hang).toBeUndefined();
    expect(r.pancake[0].dien_giai_nguon_mkt).toBe('noi-tru-pillar (Organic)');
    expect(r.zalo[0]).not.toContain('Nguồn form');
  });
  it('bước 2: ghi chú chỉ có dấu của bước 1 được thay bằng bản đầy đủ', async () => {
    const cu = { id: 'x', phone_number: ['0912345678'], mo_ta_khach_hang: 'Nguồn form: form-hung', dien_giai_nguon_mkt: 'lien-he-page (Organic) · form-hung' };
    const r = await gui({ ...goc, tags: [NHAN_FORM], note: 'Con thích bơi' }, cu);
    expect(r.pancake.at(-1)).toMatchObject({ id: 'x', mo_ta_khach_hang: 'Con thích bơi\nNguồn form: form-hung' });
    expect(r.pancake.at(-1).dien_giai_nguon_mkt).toBeUndefined();
  });
  it('lead đã có từ trước: giữ ghi chú cũ, ghi rõ là gửi lại, không sửa nguồn cũ', async () => {
    const cu = { id: 'x', phone_number: '0912345678', mo_ta_khach_hang: 'Đã tư vấn 01/11', dien_giai_nguon_mkt: 'quiz (Facebook Ads)' };
    const r = await gui({ ...goc, tags: [NHAN_FORM] }, cu);
    const patch = r.pancake.at(-1);
    expect(patch.mo_ta_khach_hang).toBe('Đã tư vấn 01/11\n---\nGửi lại qua form-hung (số đã có trong CRM)');
    expect(patch.dien_giai_nguon_mkt).toBeUndefined();
    expect(patch.utm_source).toBeUndefined();
  });
  it('lead cũ chưa có nguồn: điền nguồn nhưng không gắn dấu vào đó', async () => {
    const cu = { id: 'x', phone_number: '+61412345678' };
    const r = await gui({ ...goc, phone: '+61412345678', tags: [NHAN_FORM] }, cu);
    expect(r.pancake.at(-1)).toMatchObject({ dien_giai_nguon_mkt: 'lien-he-page (Organic)', mo_ta_khach_hang: 'Gửi lại qua form-hung (số đã có trong CRM)' });
  });
});
