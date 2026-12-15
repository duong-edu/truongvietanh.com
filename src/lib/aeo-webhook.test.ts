import { describe, expect, it, vi } from 'vitest';
import {
  checkAeoGoneResponse,
  computeAeoSignature,
  detectBlogCategory,
  handleAeoWebhook,
  mirrorAeoImage,
  mirrorHtmlImages,
  parseImageDimensions,
  sanitizeAeoHtml,
  triggerSiteRebuild,
  verifyAeoSignature,
} from './aeo-webhook.js';

// Tạo header PNG 1200x630 tối thiểu hợp lệ (24 bytes)
function makePngBytes(width = 1200, height = 630) {
  const b = new Uint8Array(24);
  b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  const v = new DataView(b.buffer);
  v.setUint32(16, width, false);
  v.setUint32(20, height, false);
  return b;
}

// Mock R2 bucket trong bộ nhớ
function createMockR2() {
  const store = new Map();
  return {
    store,
    async get(key) {
      if (!store.has(key)) return null;
      const entry = store.get(key);
      return {
        body: entry.body,
        async json() {
          return JSON.parse(typeof entry.body === 'string' ? entry.body : new TextDecoder().decode(entry.body));
        },
      };
    },
    async head(key) {
      return store.has(key) ? { key } : null;
    },
    async put(key, body, opts) {
      store.set(key, { body, opts });
    },
    async delete(key) {
      store.delete(key);
    },
  };
}

async function signedRequest(payloadObj, secret, tsSec = 1797300000, overrides = {}) {
  const raw = typeof payloadObj === 'string' ? payloadObj : JSON.stringify(payloadObj);
  const sig = overrides.signature ?? (await computeAeoSignature(secret, String(tsSec), raw));
  const headers = new Headers({ 'Content-Type': 'application/json' });
  if (overrides.timestamp !== null) headers.set('x-varank-timestamp', String(overrides.timestamp ?? tsSec));
  if (sig !== null) headers.set('x-varank-signature', sig);
  return new Request('https://truongvietanh.com/api/aeo-webhook', {
    method: overrides.method || 'POST',
    headers,
    body: overrides.method === 'GET' ? undefined : raw,
  });
}

describe('verifyAeoSignature', () => {
  const secret = 'test-secret-0123456789abcdef';
  const now = 1797300000;

  it('chấp nhận chữ ký HMAC-SHA256 hợp lệ trong khung 5 phút', async () => {
    const raw = '{"event":"ping"}';
    const sig = await computeAeoSignature(secret, String(now - 120), raw);
    const res = await verifyAeoSignature(raw, String(now - 120), sig, secret, now);
    expect(res.ok).toBe(true);
  });

  it('trả 401 khi thiếu header, sai chữ ký, hoặc lệch giờ quá 5 phút', async () => {
    const raw = '{"event":"ping"}';
    const sig = await computeAeoSignature(secret, String(now), raw);
    expect((await verifyAeoSignature(raw, null, sig, secret, now)).status).toBe(401);
    expect((await verifyAeoSignature(raw, String(now), null, secret, now)).status).toBe(401);
    expect((await verifyAeoSignature(raw, String(now), 'sha256=' + '0'.repeat(64), secret, now)).status).toBe(401);
    const oldSig = await computeAeoSignature(secret, String(now - 301), raw);
    expect((await verifyAeoSignature(raw, String(now - 301), oldSig, secret, now)).status).toBe(401);
  });
});

describe('sanitizeAeoHtml', () => {
  it('giữ thẻ bài viết hợp lệ + iframe YouTube, loại script, on*, javascript:, iframe lạ và hạ H1', () => {
    const dirty = [
      '<h1>Tiêu đề trùng</h1>',
      '<p onclick="alert(1)" style="color:red">Đoạn <strong>chuẩn</strong></p>',
      '<script>alert("xss")</script>',
      '<a href="javascript:alert(1)">Link bẩn</a>',
      '<a href="https://truongvietanh.com/hoc-phi" target="_blank">Học phí</a>',
      '<figure><img src="https://truongvietanh.com/media/aeo/a.png" alt="Ảnh lớp học" onerror="evil()" width="800" height="450"><figcaption>Chú thích</figcaption></figure>',
      '<iframe src="https://evil.example/phish"></iframe>',
      '<iframe src="https://www.youtube.com/embed/dQw4w9WgXcQ" title="Video trường" width="560" height="315"></iframe>',
      '<table><thead><tr><th>Cột</th></tr></thead><tbody><tr><td colspan="2">Giá trị</td></tr></tbody></table>',
    ].join('');

    const clean = sanitizeAeoHtml(dirty);
    expect(clean).not.toContain('<h1');
    expect(clean).toContain('<h2>Tiêu đề trùng</h2>');
    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('onclick');
    expect(clean).not.toContain('onerror');
    expect(clean).not.toContain('style=');
    expect(clean).not.toContain('javascript:');
    expect(clean).not.toContain('evil.example');
    expect(clean).toContain('rel="noopener noreferrer"');
    expect(clean).toContain('alt="Ảnh lớp học"');
    expect(clean).toContain('https://www.youtube.com/embed/dQw4w9WgXcQ');
    expect(clean).toContain('<td colspan="2">Giá trị</td>');
  });
});

describe('parseImageDimensions & mirrorAeoImage', () => {
  it('đọc đúng width/height từ PNG header', () => {
    expect(parseImageDimensions(makePngBytes(1200, 630), 'image/png')).toEqual({ width: 1200, height: 630 });
  });

  it('chỉ cho tải từ aeo.vietanh.org/api/media/, từ chối SVG/quá dung lượng và chống tải trùng khi cập nhật', async () => {
    const r2 = createMockR2();
    const env = { MEDIA_BUCKET: r2 };

    await expect(mirrorAeoImage('https://evil.com/api/media/x.png', env)).rejects.toThrow(/aeo\.vietanh\.org/);

    const svgFetch = vi.fn().mockResolvedValue(new Response('<svg/>', { status: 200, headers: { 'content-type': 'image/svg+xml' } }));
    await expect(mirrorAeoImage('https://aeo.vietanh.org/api/media/x.svg', env, svgFetch)).rejects.toThrow(/không được hỗ trợ/);

    const bigFetch = vi.fn().mockResolvedValue(
      new Response(new Uint8Array(10), { status: 200, headers: { 'content-type': 'image/png', 'content-length': String(6 * 1024 * 1024) } }),
    );
    await expect(mirrorAeoImage('https://aeo.vietanh.org/api/media/big.png', env, bigFetch)).rejects.toThrow(/5 MB/);

    const pngBytes = makePngBytes(1024, 576);
    const okFetch = vi.fn().mockResolvedValue(new Response(pngBytes, { status: 200, headers: { 'content-type': 'image/png' } }));
    const first = await mirrorAeoImage('https://aeo.vietanh.org/api/media/hero-1.png', env, okFetch);
    expect(first.url).toMatch(/^https:\/\/truongvietanh\.com\/media\/aeo\/[a-f0-9]+\.png$/);
    expect(first.width).toBe(1024);
    expect(first.height).toBe(576);
    expect(first.cached).toBe(false);
    expect(okFetch).toHaveBeenCalledTimes(1);

    // Gọi lại lần 2 (khi sửa bài): dùng bản đã lưu, KHÔNG tải lại
    const second = await mirrorAeoImage('https://aeo.vietanh.org/api/media/hero-1.png', env, okFetch);
    expect(second.url).toBe(first.url);
    expect(second.cached).toBe(true);
    expect(okFetch).toHaveBeenCalledTimes(1);

    // Đổi URL trong HTML, giữ alt, thêm width/height
    const htmlOut = await mirrorHtmlImages(
      '<p><img src="https://aeo.vietanh.org/api/media/hero-1.png" alt="Giờ học AI"></p>',
      env,
      okFetch,
    );
    expect(htmlOut).toContain(`src="${first.url}"`);
    expect(htmlOut).toContain('alt="Giờ học AI"');
    expect(htmlOut).toContain('width="1024"');
    expect(htmlOut).toContain('height="576"');
  });
});

describe('handleAeoWebhook — full lifecycle', () => {
  const secret = 'super-secret-aeo-key-9876543210';
  const now = 1797300000;

  function createEnvAndDb() {
    const r2 = createMockR2();
    const posts = [
      { id: 1, aeo_id: null, slug: 'bai-cu-khong-phai-aeo', title: 'Bài cũ', status: 'published', published_at: '2026-01-10T00:00:00Z' },
    ];
    let nextId = 2;
    let dispatchCount = 0;

    const fetchImpl = vi.fn(async (urlStr, init = {}) => {
      const url = new URL(urlStr);
      const method = (init.method || 'GET').toUpperCase();

      // Media download mock
      if (url.hostname === 'aeo.vietanh.org' && url.pathname.startsWith('/api/media/')) {
        return new Response(makePngBytes(1200, 630), { status: 200, headers: { 'content-type': 'image/png' } });
      }

      // GitHub dispatch & queued runs mock
      if (url.hostname === 'api.github.com') {
        if (method === 'GET' && url.pathname.includes('/runs')) {
          return new Response(JSON.stringify({ total_count: 0 }), { status: 200 });
        }
        if (method === 'POST' && url.pathname.endsWith('/dispatches')) {
          dispatchCount++;
          return new Response(null, { status: 204 });
        }
      }

      // Directus mock
      if (url.hostname === 'cms.example.com') {
        if (method === 'GET' && url.pathname === '/items/posts') {
          const aeoIdFilter = url.searchParams.get('filter[aeo_id][_eq]');
          const slugFilter = url.searchParams.get('filter[slug][_eq]');
          let result = [...posts];
          if (aeoIdFilter) result = result.filter((p) => p.aeo_id === aeoIdFilter);
          if (slugFilter) result = result.filter((p) => p.slug === slugFilter);
          return new Response(JSON.stringify({ data: result }), { status: 200 });
        }
        if (method === 'POST' && url.pathname === '/items/posts') {
          const body = JSON.parse(init.body);
          const created = { id: nextId++, ...body };
          posts.push(created);
          return new Response(JSON.stringify({ data: created }), { status: 200 });
        }
        if (method === 'PATCH' && url.pathname.startsWith('/items/posts/')) {
          const id = Number(url.pathname.split('/').pop());
          const body = JSON.parse(init.body);
          const idx = posts.findIndex((p) => p.id === id);
          if (idx === -1) return new Response(JSON.stringify({ errors: [{ message: 'Not found' }] }), { status: 404 });
          posts[idx] = { ...posts[idx], ...body };
          return new Response(JSON.stringify({ data: posts[idx] }), { status: 200 });
        }
      }

      return new Response('Not mocked', { status: 500 });
    });

    const env = {
      AEO_WEBHOOK_SECRET: secret,
      DIRECTUS_URL: 'https://cms.example.com',
      DIRECTUS_API_TOKEN: 'directus-tok',
      GITHUB_DISPATCH_TOKEN: 'gh-tok',
      MEDIA_BUCKET: r2,
    };

    return { env, posts, fetchImpl, getDispatchCount: () => dispatchCount };
  }

  it('ping ký đúng trả 200, ký sai trả 401', async () => {
    const { env, fetchImpl } = createEnvAndDb();
    const okReq = await signedRequest({ event: 'ping' }, secret, now);
    expect((await handleAeoWebhook(okReq, env, null, { fetchImpl, nowSec: now })).status).toBe(200);

    const badReq = await signedRequest({ event: 'ping' }, secret, now, { signature: 'sha256=' + 'a'.repeat(64) });
    expect((await handleAeoWebhook(badReq, env, null, { fetchImpl, nowSec: now })).status).toBe(401);
  });

  it('chặn ghi đè slug đã thuộc bài khác (409)', async () => {
    const { env, posts, fetchImpl } = createEnvAndDb();
    const req = await signedRequest({
      event: 'article.published',
      id: 'aeo-99',
      slug: 'bai-cu-khong-phai-aeo',
      title: 'Bài mới đụng slug',
      status: 'published',
      html: '<p>Nội dung</p>',
    }, secret, now);
    const res = await handleAeoWebhook(req, env, null, { fetchImpl, nowSec: now });
    expect(res.status).toBe(409);
    expect(posts).toHaveLength(1);
  });

  it('draft → published → updated 2 lần (không trùng) → list → deleted (archived + 410 Gone)', async () => {
    const { env, posts, fetchImpl, getDispatchCount } = createEnvAndDb();

    // 1. Đăng bài dạng draft (chưa kích hoạt rebuild công khai)
    const draftPayload = {
      event: 'article.published',
      id: 'aeo-101',
      slug: 'bai-thu-aeo-2026',
      title: 'Bài thử AEO 2026',
      excerpt: 'Tóm tắt tuyển sinh lớp 6.',
      meta_title: 'Meta Title Chính Xác Từ AEO',
      meta_description: 'Meta Description Chính Xác Từ AEO.',
      html: '<p>Đoạn mở đầu</p><img src="https://aeo.vietanh.org/api/media/img1.png" alt="Minh hoạ">',
      header_image_url: 'https://aeo.vietanh.org/api/media/cover1.png',
      schema: [{ '@context': 'https://schema.org', '@type': 'Article', headline: 'Bài thử AEO 2026' }],
      status: 'draft',
    };
    const rDraft = await handleAeoWebhook(await signedRequest(draftPayload, secret, now), env, null, { fetchImpl, nowSec: now });
    expect(rDraft.status).toBe(200);
    expect(await rDraft.json()).toEqual({ url: 'https://truongvietanh.com/blog/bai-thu-aeo-2026' });
    expect(posts).toHaveLength(2);
    expect(posts[1].status).toBe('draft');
    expect(posts[1].category).toBe('tuyen-sinh');
    expect(posts[1].featured_image).toMatch(/^https:\/\/truongvietanh\.com\/media\/aeo\//);
    expect(getDispatchCount()).toBe(0);

    // 2. Chuyển sang published + gửi article.updated 2 lần liên tiếp → vẫn đúng 1 bài
    const updatePayload = { ...draftPayload, event: 'article.updated', status: 'published', title: 'Bài thử AEO 2026 (bản chính)' };
    const rUp1 = await handleAeoWebhook(await signedRequest(updatePayload, secret, now), env, null, { fetchImpl, nowSec: now });
    const rUp2 = await handleAeoWebhook(await signedRequest(updatePayload, secret, now), env, null, { fetchImpl, nowSec: now });
    expect(rUp1.status).toBe(200);
    expect(rUp2.status).toBe(200);
    expect(posts).toHaveLength(2);
    expect(posts[1].status).toBe('published');
    expect(posts[1].meta_title).toBe('Meta Title Chính Xác Từ AEO');
    expect(getDispatchCount()).toBe(2);

    // 3. article.list trả cả bài cũ (id: null) lẫn bài AEO
    const rList = await handleAeoWebhook(await signedRequest({ event: 'article.list' }, secret, now), env, null, { fetchImpl, nowSec: now });
    expect(rList.status).toBe(200);
    const listData = await rList.json();
    expect(listData).toHaveLength(2);
    expect(listData.find((x) => x.slug === 'bai-cu-khong-phai-aeo').id).toBeNull();
    expect(listData.find((x) => x.slug === 'bai-thu-aeo-2026').id).toBe('aeo-101');

    // 4. article.deleted: chuyển sang archived (không xoá cứng) + trả 410 Gone cho địa chỉ cũ
    const rDel = await handleAeoWebhook(await signedRequest({ event: 'article.deleted', id: 'aeo-101' }, secret, now), env, null, { fetchImpl, nowSec: now });
    expect(rDel.status).toBe(200);
    expect(posts).toHaveLength(2);
    expect(posts[1].status).toBe('archived');

    const goneResp = await checkAeoGoneResponse('/blog/bai-thu-aeo-2026/', env);
    expect(goneResp).not.toBeNull();
    expect(goneResp.status).toBe(410);
  });

  it('gộp lượt dựng (coalesce) khi đã có deploy.yml đang queued trên GitHub', async () => {
    const fetchQueued = vi.fn().mockResolvedValue(new Response(JSON.stringify({ total_count: 1 }), { status: 200 }));
    const res = await triggerSiteRebuild({ GITHUB_DISPATCH_TOKEN: 'gh-tok' }, 'test', fetchQueued);
    expect(res).toEqual({ dispatched: false, coalesced: true });
    expect(fetchQueued).toHaveBeenCalledTimes(1);
  });

  it('đoán chuyên mục đúng khi AEO không gửi category', () => {
    expect(detectBlogCategory('Lộ trình luyện thi IELTS 6.0 cho học sinh THPT')).toBe('tieng-anh');
    expect(detectBlogCategory('Chính sách học bổng năm học 2026')).toBe('hoc-bong');
  });
});
