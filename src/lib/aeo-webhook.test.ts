import { describe, expect, it, vi } from 'vitest';
import {
  checkAeoGoneResponse,
  computeAeoSignature,
  detectBlogCategory,
  handleAeoBlogRequest,
  handleAeoWebhook,
  handleBlogCategoriesApi,
  handleBlogTagRequest,
  injectAeoCardsIntoBlogIndex,
  injectAeoCardsIntoCategoryPage,
  mergeAeoIntoSitemapResponse,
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
    // Tên bài không gợi chuyên mục → đoán theo tóm tắt "tuyển sinh lớp 6" → THCS (cấp học xét trước tuyển sinh chung)
    expect(posts[1].category).toBe('thcs');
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

  it('đoán chuyên mục đúng khi AEO không gửi category (bộ 11 chuyên mục)', () => {
    expect(detectBlogCategory('Lộ trình luyện thi IELTS 6.0 cho học sinh THPT')).toBe('tieng-anh');
    expect(detectBlogCategory('Top 11 trường nội trú TPHCM 2026')).toBe('noi-tru');
    expect(detectBlogCategory('Không rõ chủ đề', 'Ôn thi vào lớp 10 môn Toán')).toBe('thpt');
    expect(detectBlogCategory('Một tiêu đề trống trơn')).toBe('tin-tuc');
  });
});

describe('handleAeoWebhook — chế độ R2-native (Phương án B, không cần Directus)', () => {
  const secret = 'r2-native-secret-1234567890abcdef';
  const now = 1797300000;

  function createR2Env(customStaticManifest) {
    const r2 = createMockR2();
    const staticManifest = customStaticManifest || [
      { slug: 'bai-cu-directus', title: 'Bài cũ Directus', published_at: '2026-04-01' },
    ];
    // Khuôn tối giản cùng chỗ trống với dist/aeo-blog-shell/index.html (src/pages/aeo-blog-shell.astro)
    const shellHtml =
      '<!doctype html><html lang="vi"><head><title>__AEO_SEO_TITLE__</title><meta name="description" content="__AEO_SEO_DESC__"><link rel="canonical" href="__AEO_CANONICAL__"><meta name="robots" content="noindex, nofollow"><meta property="og:url" content="__AEO_CANONICAL__"><meta property="og:image" content="__AEO_OG_IMAGE__"><meta property="og:image:width" content="__AEO_OG_W__"><meta property="og:image:height" content="__AEO_OG_H__"><meta property="article:published_time" content="__AEO_PUB__"><meta property="article:modified_time" content="__AEO_MOD__"><meta property="article:section" content="__AEO_SECTION__"><meta property="article:author" content="__AEO_AUTHOR__"></head><body><!--__AEO_BREADCRUMB__--><div class="bv-grid"><article class="bv-main"><!--__AEO_MAIN__--></article><!--__AEO_RELATED__--><aside class="bv-side"><!--__AEO_TOC__--></aside></div></body></html>';

    const env = {
      AEO_WEBHOOK_SECRET: secret,
      MEDIA_BUCKET: r2,
      ASSETS: {
        async fetch(req) {
          const u = new URL(req.url);
          if (u.pathname === '/aeo-static-posts.json') {
            return new Response(JSON.stringify(staticManifest), { status: 200 });
          }
          if (u.pathname === '/aeo-blog-shell/index.html') {
            return new Response(shellHtml, { status: 200, headers: { 'content-type': 'text/html' } });
          }
          return new Response('Not Found', { status: 404 });
        },
      },
    };

    const fetchImpl = vi.fn(async (urlStr) => {
      const u = new URL(urlStr);
      if (u.hostname === 'aeo.vietanh.org' && u.pathname.startsWith('/api/media/')) {
        return new Response(makePngBytes(1200, 630), { status: 200, headers: { 'content-type': 'image/png' } });
      }
      return new Response('Unexpected fetch', { status: 500 });
    });

    return { env, fetchImpl };
  }

  it('draft ẩn 404 → published render đủ SEO/JSON-LD tách thẻ/sitemap/blog → updated 2 lần → 409 trùng bài cũ → deleted 410 & gỡ sitemap', async () => {
    const { env, fetchImpl } = createR2Env();

    // 1. Trùng slug bài cũ Directus → 409
    const rConflict = await handleAeoWebhook(
      await signedRequest({
        event: 'article.published',
        id: 'r2-bad',
        slug: 'bai-cu-directus',
        title: 'Đụng bài cũ',
        status: 'published',
        html: '<p>Test</p>',
      }, secret, now),
      env,
      null,
      { fetchImpl, nowSec: now },
    );
    expect(rConflict.status).toBe(409);

    // 2. Đăng dạng draft → không hiện công khai (404), không vào sitemap
    const basePayload = {
      event: 'article.published',
      id: 'r2-101',
      slug: 'bai-test-r2-aeo',
      title: 'H1 Chuẩn Từ AEO',
      excerpt: 'Đoạn mô tả ngắn về tuyển sinh.',
      meta_title: 'Meta Title Chính Xác Của AEO',
      meta_description: 'Meta Description Chính Xác Của AEO Không Bị Viết Lại.',
      html: '<h2>Mục 1</h2><p>Nội dung chuẩn</p><img src="https://aeo.vietanh.org/api/media/in-body.png" alt="Ảnh minh hoạ">',
      header_image_url: 'https://aeo.vietanh.org/api/media/cover.png',
      schema: [
        { '@context': 'https://schema.org', '@type': 'Article', headline: 'H1 Chuẩn Từ AEO' },
        { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: [] },
      ],
      status: 'draft',
      published_at: '2026-12-15T07:00:00Z',
    };
    const rDraft = await handleAeoWebhook(await signedRequest(basePayload, secret, now), env, null, { fetchImpl, nowSec: now });
    expect(rDraft.status).toBe(200);
    expect(await rDraft.json()).toEqual({ url: 'https://truongvietanh.com/blog/bai-test-r2-aeo' });

    const draftPage = await handleAeoBlogRequest(new Request('https://truongvietanh.com/blog/bai-test-r2-aeo'), env, new URL('https://truongvietanh.com/blog/bai-test-r2-aeo'));
    expect(draftPage.status).toBe(404);

    // 3. Chuyển sang published + gửi article.updated 2 lần → vẫn đúng 1 bài & ảnh không tải lại
    const pubPayload = { ...basePayload, event: 'article.updated', status: 'published' };
    expect((await handleAeoWebhook(await signedRequest(pubPayload, secret, now), env, null, { fetchImpl, nowSec: now })).status).toBe(200);
    expect((await handleAeoWebhook(await signedRequest(pubPayload, secret, now), env, null, { fetchImpl, nowSec: now })).status).toBe(200);
    expect(fetchImpl).toHaveBeenCalledTimes(2); // chỉ tải cover + in-body đúng 1 lần

    // Kiểm trang bài viết render đủ chuẩn SEO
    const pubPage = await handleAeoBlogRequest(new Request('https://truongvietanh.com/blog/bai-test-r2-aeo'), env, new URL('https://truongvietanh.com/blog/bai-test-r2-aeo'));
    expect(pubPage.status).toBe(200);
    const html = await pubPage.text();
    expect(html).toContain('<title>Meta Title Chính Xác Của AEO</title>');
    expect(html).toContain('content="Meta Description Chính Xác Của AEO Không Bị Viết Lại."');
    expect(html).toContain('<meta name="robots" content="index, follow, max-image-preview:large" />');
    expect(html).toContain('<h1 class="bv-title">H1 Chuẩn Từ AEO</h1>');
    expect(html).not.toContain('__AEO_');
    expect(html).toContain('<nav class="va-bc" aria-label="Breadcrumb">');
    expect(html).toContain('<link rel="canonical" href="https://truongvietanh.com/blog/bai-test-r2-aeo/">');
    expect(html).toContain('<meta property="article:section" content="Tuyển sinh &amp; chọn trường">');
    expect(html).toContain('https://truongvietanh.com/media/aeo/');
    expect(html).toContain('width="1200"');
    expect(html).toContain('height="630"');
    // Tách từng phần tử schema thành thẻ ld+json riêng, KHÔNG chèn trùng BlogPosting vì AEO đã có Article.
    // FAQPage rỗng của AEO bị bỏ; bài không có hỏi đáp nên khuôn hiện hỏi đáp chung nhưng không đánh dấu FAQPage.
    const ldBlocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    expect(ldBlocks.map((b) => b['@type'])).toEqual(['Article', 'BreadcrumbList']);
    expect(ldBlocks[0].author['@type']).toBe('Person');
    expect(ldBlocks[0].image.width).toBe(1200);
    expect(html).toContain('<details class="bv-faq__item"'); // khối hỏi đáp chung vẫn hiện cho người đọc

    // Kiểm sitemap-0.xml có URL bài mới kèm lastmod
    const baseSitemap = new Response('<?xml version="1.0"?><urlset><url><loc>https://truongvietanh.com/</loc><lastmod>2026-12-07</lastmod></url></urlset>', { status: 200 });
    const mergedSm = await (await mergeAeoIntoSitemapResponse(baseSitemap, env)).text();
    // lastmod là ngày cập nhật (lúc nhận webhook), nên so với hôm nay, không ghi cứng ngày
    const today = new Date().toISOString().slice(0, 10);
    expect(mergedSm).toContain(`<loc>https://truongvietanh.com/blog/bai-test-r2-aeo/</loc><lastmod>${today}</lastmod>`);

    // Kiểm /blog/ chèn thẻ bài AEO mới
    const blogHtml = await (await injectAeoCardsIntoBlogIndex(new Response('<div class="bi-grid" id="biGrid"></div>', { status: 200 }), env)).text();
    expect(blogHtml).toContain('href="/blog/bai-test-r2-aeo/"');
    expect(blogHtml).toContain('<span class="bi-card__cat">Tuyển sinh &amp; chọn trường</span>');

    // Kiểm article.list trả cả bài AEO (id='r2-101') và bài cũ tĩnh (id=null), không trùng
    const listResp = await handleAeoWebhook(await signedRequest({ event: 'article.list' }, secret, now), env, null, { fetchImpl, nowSec: now });
    const list = await listResp.json();
    expect(list).toHaveLength(2);
    expect(list.find((x) => x.slug === 'bai-test-r2-aeo').id).toBe('r2-101');
    expect(list.find((x) => x.slug === 'bai-cu-directus').id).toBeNull();

    // 4. article.deleted → archived, 410 Gone, biến mất khỏi sitemap
    const delResp = await handleAeoWebhook(await signedRequest({ event: 'article.deleted', id: 'r2-101' }, secret, now), env, null, { fetchImpl, nowSec: now });
    expect(delResp.status).toBe(200);

    const gonePage = await handleAeoBlogRequest(new Request('https://truongvietanh.com/blog/bai-test-r2-aeo'), env, new URL('https://truongvietanh.com/blog/bai-test-r2-aeo'));
    expect(gonePage.status).toBe(410);

    const afterDelSm = await (await mergeAeoIntoSitemapResponse(
      new Response('<?xml version="1.0"?><urlset><url><loc>https://truongvietanh.com/blog/bai-test-r2-aeo/</loc></url></urlset>', { status: 200 }),
      env,
    )).text();
    expect(afterDelSm).not.toContain('bai-test-r2-aeo');
  });

  it('nhận category/tags/featured_image_alt từ AEO; trang thẻ gom cả bài tĩnh, dưới 3 bài thì noindex; sitemap chỉ thẻ đủ bài', async () => {
    const { env, fetchImpl } = createR2Env([
      { slug: 'tinh-1', title: 'Học phí nội trú 1', published_at: '2026-10-01', category: 'noi-tru', tags: ['Học phí', 'Nội trú'] },
      { slug: 'tinh-2', title: 'Học phí nội trú 2', published_at: '2026-10-02', category: 'hoc-thuat', tags: ['Học phí'] },
      { slug: 'tinh-an', title: 'Bài ẩn', published_at: '2026-10-03', tags: ['Học phí'], noindex: true },
    ]);
    const payload = {
      event: 'article.published',
      id: 'r2-the-1',
      slug: 'bai-co-the',
      title: 'Một tiêu đề bất kỳ',
      excerpt: 'Tóm tắt.',
      html: '<p>Nội dung</p>',
      header_image_url: 'https://aeo.vietanh.org/api/media/cover-the.png',
      featured_image_alt: '  Học sinh <b>nội trú</b> ăn tối  ',
      category: 'noi-tru',
      tags: ['Học phí', 'học phí', 'Nội trú', '<i>IELTS</i>', 'x'.repeat(41), 'A', 'B', 'C', 'D'],
      status: 'published',
      published_at: '2026-12-01T00:00:00Z',
    };
    expect((await handleAeoWebhook(await signedRequest(payload, secret, now), env, null, { fetchImpl, nowSec: now })).status).toBe(200);
    const rec = JSON.parse(env.MEDIA_BUCKET.store.get('aeo/articles/by-id/r2-the-1.json').body);
    expect(rec.category).toBe('noi-tru');
    expect(rec.category_source).toBe('aeo');
    expect(rec.tags).toEqual(['Học phí', 'Nội trú', 'IELTS', 'A', 'B', 'C']);
    expect(rec.featured_image_alt).toBe('Học sinh nội trú ăn tối');
    const idx = JSON.parse(env.MEDIA_BUCKET.store.get('aeo/articles/index.json').body);
    expect(idx[0].tags).toEqual(rec.tags);

    // Cập nhật không gửi category/tags/alt → giữ nguyên; category lạ → bỏ qua
    const up = { ...payload, event: 'article.updated', category: 'khong-co' };
    delete up.tags;
    delete up.featured_image_alt;
    expect((await handleAeoWebhook(await signedRequest(up, secret, now), env, null, { fetchImpl, nowSec: now })).status).toBe(200);
    const rec2 = JSON.parse(env.MEDIA_BUCKET.store.get('aeo/articles/by-id/r2-the-1.json').body);
    expect(rec2.category).toBe('noi-tru');
    expect(rec2.tags).toEqual(rec.tags);
    expect(rec2.featured_image_alt).toBe('Học sinh nội trú ăn tối');

    // Trang bài: alt ảnh đại diện, link thẻ, chuyên mục Nội trú
    const u = new URL('https://truongvietanh.com/blog/bai-co-the/');
    const html = await (await handleAeoBlogRequest(new Request(u), env, u)).text();
    expect(html).toContain('alt="Học sinh nội trú ăn tối"');
    expect(html).toContain('<a class="bv-tags__the" href="/blog/the/hoc-phi/" rel="tag">Học phí</a>');
    expect(html).toContain('<a class="bv-cat" href="/blog/danh-muc/noi-tru/">Nội trú</a>');

    // Trang thẻ: "Học phí" có 3 bài (1 AEO + 2 tĩnh, bỏ bài noindex) → index; "IELTS" có 1 bài → noindex
    const tu = new URL('https://truongvietanh.com/blog/the/hoc-phi/');
    const tagResp = await handleBlogTagRequest(new Request(tu), env, tu);
    expect(tagResp.status).toBe(200);
    const tagHtml = await tagResp.text();
    expect(tagHtml).toContain('<meta name="robots" content="index, follow">');
    expect(tagHtml).toContain('<link rel="canonical" href="https://truongvietanh.com/blog/the/hoc-phi/">');
    expect(tagHtml).toContain('href="/blog/bai-co-the/"');
    expect(tagHtml).toContain('href="/blog/tinh-2/"');
    expect(tagHtml).not.toContain('tinh-an');
    const iu = new URL('https://truongvietanh.com/blog/the/ielts/');
    expect(await (await handleBlogTagRequest(new Request(iu), env, iu)).text()).toContain('<meta name="robots" content="noindex, follow">');
    const khongCo = new URL('https://truongvietanh.com/blog/the/khong-co-the-nay/');
    expect(await handleBlogTagRequest(new Request(khongCo), env, khongCo)).toBeNull();
    const thieuGach = new URL('https://truongvietanh.com/blog/the/hoc-phi');
    expect((await handleBlogTagRequest(new Request(thieuGach), env, thieuGach)).status).toBe(301);

    const sm = await (await mergeAeoIntoSitemapResponse(new Response('<?xml version="1.0"?><urlset></urlset>', { status: 200 }), env)).text();
    expect(sm).toContain('<loc>https://truongvietanh.com/blog/the/hoc-phi/</loc>');
    expect(sm).not.toContain('/blog/the/ielts/');
    expect(sm).not.toContain('/blog/the/noi-tru/');

    // Trang chuyên mục tĩnh nhận thẻ bài AEO cùng chuyên mục
    const catHtml = await (await injectAeoCardsIntoCategoryPage(
      new Response('<span class="ca-hero__count">0 bài viết</span><div class="ca-empty" id="caEmpty"></div><div class="ca-grid" id="caGrid"></div>', { status: 200 }),
      env,
      'noi-tru',
    )).text();
    expect(catHtml).toContain('href="/blog/bai-co-the/"');
    expect(catHtml).toContain('id="caEmpty" hidden');
    expect(catHtml).toContain('1 bài viết');
  });

  it('GET /api/blog-categories trả danh sách mã chuyên mục, cache công khai', async () => {
    const res = handleBlogCategoriesApi(new Request('https://truongvietanh.com/api/blog-categories'));
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toContain('max-age=3600');
    const data = await res.json();
    expect(data.categories).toHaveLength(11);
    expect(data.categories[0]).toMatchObject({ slug: 'tuyen-sinh', url: 'https://truongvietanh.com/blog/danh-muc/tuyen-sinh/' });
    expect(data.legacy_map['hoc-thuat']).toBe('giao-duc');
    expect(handleBlogCategoriesApi(new Request('https://truongvietanh.com/api/blog-categories', { method: 'POST' })).status).toBe(405);
  });

  it('article.list giải mã thực thể HTML trong title (#29)', async () => {
    const { env, fetchImpl } = createR2Env([
      {
        slug: 'cua-so-vang-hoc-ngon-ngu-la-khi-nao',
        title: 'Cửa sổ vàng&quot; học ngôn ngữ &amp; &#39;hai mốc tuổi&#39;',
        published_at: '2026-12-01',
      },
    ]);
    const listResp = await handleAeoWebhook(await signedRequest({ event: 'article.list' }, secret, now), env, null, { fetchImpl, nowSec: now });
    expect(listResp.status).toBe(200);
    const list = await listResp.json();
    expect(list[0].title).toBe('"Cửa sổ vàng" học ngôn ngữ & \'hai mốc tuổi\'');
  });
});
