import { describe, it, expect, vi } from 'vitest';
import worker, { laBanNhap } from '../staging-worker.js';

const env = () => ({
  ASSETS: { fetch: vi.fn(async () => new Response('<html>trang</html>', { headers: { 'content-type': 'text/html' } })) },
});
const ctx = { waitUntil() {}, passThroughOnException() {} };

describe('bản nháp ở *.workers.dev', () => {
  it('nhận đúng địa chỉ bản nháp', () => {
    expect(laBanNhap('pr-12-truongvietanh-com.abc.workers.dev')).toBe(true);
    expect(laBanNhap('truongvietanh.com')).toBe(false);
  });

  it('form không gửi thật, trả thành công giả', async () => {
    const e = env();
    const res = await worker.fetch(
      new Request('https://pr-1-truongvietanh-com.abc.workers.dev/api/lead', { method: 'POST', body: '{}' }),
      e,
      ctx,
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true, banNhap: true });
    expect(res.headers.get('x-robots-tag')).toContain('noindex');
  });

  it('cổng nhận bài AEO bị chặn ở bản nháp', async () => {
    const res = await worker.fetch(
      new Request('https://pr-1-truongvietanh-com.abc.workers.dev/api/aeo-webhook', { method: 'POST', body: '{}' }),
      env(),
      ctx,
    );
    expect(res.status).toBe(403);
  });
});
