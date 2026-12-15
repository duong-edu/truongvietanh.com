/**
 * Cổng nhận bài tự động từ phần mềm AEO (https://aeo.vietanh.org) cho truongvietanh.com
 * Endpoint: POST https://truongvietanh.com/api/aeo-webhook
 *
 * Bảo mật & hợp đồng:
 * - Xác thực chữ ký HMAC-SHA256 trên chuỗi thân thô:
 *     x-varank-signature = "sha256=" + hex(HMAC_SHA256(secret, timestamp + "." + rawBody))
 *   So sánh thời gian cố định; sai, thiếu, hoặc lệch giờ > 5 phút → 401.
 * - Sự kiện: ping, article.published, article.updated, article.deleted, article.list.
 * - Tải ảnh từ https://aeo.vietanh.org/api/media/* về R2 MEDIA_BUCKET (truongvietanh-media),
 *   phục vụ tại https://truongvietanh.com/media/aeo/<hash>.<ext>, giữ alt + thêm width/height,
 *   không tải trùng khi cập nhật bài.
 * - Lọc HTML theo danh sách cho phép (allowlist), chặn script/on* /javascript:/iframe lạ,
 *   chỉ cho phép iframe YouTube nhúng.
 * - Ghi Directus bảng `posts`, gọi GitHub repository_dispatch (`cms_content_updated`) có gộp lượt.
 */

const SITE_ORIGIN = 'https://truongvietanh.com';
const AEO_MEDIA_HOST = 'aeo.vietanh.org';
const AEO_MEDIA_PREFIX = '/api/media/';
const MAX_TIMESTAMP_SKEW_SEC = 300; // 5 phút
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const GITHUB_REPO = 'duong-edu/truongvietanh.com';
const GONE_MARKER_PREFIX = 'aeo/gone/';
const IMAGE_MAP_PREFIX = 'aeo/map/';

const ALLOWED_IMAGE_MIME = new Map([
  ['image/webp', 'webp'],
  ['image/jpeg', 'jpg'],
  ['image/jpg', 'jpg'],
  ['image/png', 'png'],
  ['image/gif', 'gif'],
  ['image/avif', 'avif'],
]);

const ALLOWED_TAGS = new Set([
  'p', 'br', 'hr',
  'h2', 'h3', 'h4', 'h5', 'h6',
  'ul', 'ol', 'li', 'dl', 'dt', 'dd',
  'blockquote', 'pre', 'code', 'div', 'span',
  'strong', 'b', 'em', 'i', 'u', 's', 'del', 'ins', 'mark', 'small', 'sub', 'sup', 'abbr', 'cite', 'q', 'time',
  'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'caption', 'colgroup', 'col',
  'a', 'figure', 'figcaption', 'picture', 'source', 'img', 'iframe',
]);

const VOID_TAGS = new Set(['br', 'hr', 'img', 'source', 'col']);

const STRIP_WITH_CONTENT_TAGS = [
  'script', 'style', 'noscript', 'object', 'embed', 'applet',
  'form', 'input', 'textarea', 'select', 'option', 'button',
  'svg', 'math', 'template', 'head', 'title', 'meta', 'link', 'base',
];

const YOUTUBE_EMBED_RE = /^https:\/\/(?:www\.)?(?:youtube\.com|youtube-nocookie\.com)\/embed\/[A-Za-z0-9_-]{6,64}(?:\?[A-Za-z0-9_=&%.-]*)?$/i;
const SAFE_HREF_RE = /^(?:https?:\/\/|\/(?!\/)|#|mailto:|tel:)/i;
const SAFE_IMG_SRC_RE = /^(?:https:\/\/|\/(?!\/))/i;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function toHex(buffer) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

export function timingSafeEqualHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const enc = new TextEncoder();
  const ba = enc.encode(a.toLowerCase());
  const bb = enc.encode(b.toLowerCase());
  if (ba.length !== bb.length || ba.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < ba.length; i++) {
    diff |= ba[i] ^ bb[i];
  }
  return diff === 0;
}

export async function computeAeoSignature(secret, timestamp, rawBody) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(`${timestamp}.${rawBody}`));
  return `sha256=${toHex(sigBuf)}`;
}

/**
 * Xác thực chữ ký HMAC-SHA256 của AEO trên thân thô.
 */
export async function verifyAeoSignature(rawBody, timestampHeader, signatureHeader, secret, nowSec = Math.floor(Date.now() / 1000)) {
  if (!secret || typeof secret !== 'string') {
    return { ok: false, status: 503, message: 'Chưa cấu hình khóa bí mật webhook (AEO_WEBHOOK_SECRET).' };
  }
  if (!timestampHeader || !signatureHeader) {
    return { ok: false, status: 401, message: 'Thiếu header xác thực x-varank-timestamp hoặc x-varank-signature.' };
  }
  const tsStr = String(timestampHeader).trim();
  if (!/^\d{9,12}$/.test(tsStr)) {
    return { ok: false, status: 401, message: 'Header x-varank-timestamp không hợp lệ.' };
  }
  const ts = Number(tsStr);
  if (!Number.isFinite(ts) || Math.abs(nowSec - ts) > MAX_TIMESTAMP_SKEW_SEC) {
    return { ok: false, status: 401, message: 'Chữ ký đã hết hạn hoặc lệch giờ quá 5 phút.' };
  }
  const sigStr = String(signatureHeader).trim();
  if (!/^sha256=[a-f0-9]{64}$/i.test(sigStr)) {
    return { ok: false, status: 401, message: 'Định dạng chữ ký x-varank-signature không hợp lệ.' };
  }
  const expected = await computeAeoSignature(secret, tsStr, rawBody);
  if (!timingSafeEqualHex(expected, sigStr)) {
    return { ok: false, status: 401, message: 'Chữ ký x-varank-signature không khớp.' };
  }
  return { ok: true };
}

/**
 * Đọc kích thước (width, height) trực tiếp từ header nhị phân PNG / GIF / WebP / JPEG.
 */
export function parseImageDimensions(bytes, contentType = '') {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (b.length < 16) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A, IHDR width@16..19, height@20..23 (big-endian)
  if (b.length >= 24 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) {
    const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
    const width = view.getUint32(16, false);
    const height = view.getUint32(20, false);
    if (width > 0 && height > 0) return { width, height };
  }

  // GIF: "GIF87a" / "GIF89a", width@6..7, height@8..9 (little-endian)
  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) {
    const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
    const width = view.getUint16(6, true);
    const height = view.getUint16(8, true);
    if (width > 0 && height > 0) return { width, height };
  }

  // WebP: "RIFF"...."WEBP"
  if (
    b.length >= 30 &&
    b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 &&
    b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50
  ) {
    const chunk = String.fromCharCode(b[12], b[13], b[14], b[15]);
    const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
    if (chunk === 'VP8X' && b.length >= 30) {
      const width = 1 + (b[24] | (b[25] << 8) | (b[26] << 16));
      const height = 1 + (b[27] | (b[28] << 8) | (b[29] << 16));
      if (width > 0 && height > 0) return { width, height };
    } else if (chunk === 'VP8 ' && b.length >= 30) {
      const width = view.getUint16(26, true) & 0x3fff;
      const height = view.getUint16(28, true) & 0x3fff;
      if (width > 0 && height > 0) return { width, height };
    } else if (chunk === 'VP8L' && b.length >= 25) {
      const bits = view.getUint32(21, true);
      const width = (bits & 0x3fff) + 1;
      const height = ((bits >> 14) & 0x3fff) + 1;
      if (width > 0 && height > 0) return { width, height };
    }
  }

  // JPEG: FF D8 ... SOF0/SOF1/SOF2 (FF C0..C2)
  if (b[0] === 0xff && b[1] === 0xd8) {
    const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
    let offset = 2;
    while (offset + 9 < b.length) {
      if (b[offset] !== 0xff) {
        offset++;
        continue;
      }
      while (offset < b.length && b[offset] === 0xff) offset++;
      if (offset >= b.length) break;
      const marker = b[offset++];
      if (marker === 0xd9 || marker === 0xda) break; // EOI / SOS
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
      if (offset + 2 > b.length) break;
      const segLen = view.getUint16(offset, false);
      if (segLen < 2 || offset + segLen > b.length) break;
      if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
        if (offset + 7 <= b.length) {
          const height = view.getUint16(offset + 3, false);
          const width = view.getUint16(offset + 5, false);
          if (width > 0 && height > 0) return { width, height };
        }
        break;
      }
      offset += segLen;
    }
  }

  return null;
}

function escapeAttr(val) {
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function unescapeAttr(val) {
  return String(val)
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function parseAttributes(attrString) {
  const attrs = new Map();
  if (!attrString) return attrs;
  const re = /([a-zA-Z_:][a-zA-Z0-9_.:-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m;
  while ((m = re.exec(attrString)) !== null) {
    const name = m[1].toLowerCase();
    // Chặn tuyệt đối mọi thuộc tính sự kiện on* và style/srcdoc
    if (name.startsWith('on') || name === 'style' || name === 'srcdoc' || name === 'formaction') continue;
    const rawVal = m[2] ?? m[3] ?? m[4] ?? '';
    attrs.set(name, unescapeAttr(rawVal).trim());
  }
  return attrs;
}

/**
 * Lọc HTML bài viết theo danh sách thẻ/thuộc tính cho phép (allowlist).
 * - Loại bỏ script, style, form, svg, sự kiện on*, javascript:, iframe ngoài YouTube.
 * - Hạ <h1> trong ruột bài thành <h2> (template đã có đúng 1 H1 là title).
 */
export function sanitizeAeoHtml(rawHtml) {
  if (!rawHtml || typeof rawHtml !== 'string') return '';
  let html = rawHtml;

  // 1. Gỡ HTML comments & các thẻ nguy hiểm cùng toàn bộ nội dung bên trong
  html = html.replace(/<!--[\s\S]*?-->/g, '');
  for (const bad of STRIP_WITH_CONTENT_TAGS) {
    const re = new RegExp(`<${bad}\\b[^>]*>[\\s\\S]*?<\\/${bad}>`, 'gi');
    html = html.replace(re, '');
    html = html.replace(new RegExp(`<${bad}\\b[^>]*\\/?>`, 'gi'), '');
  }

  // 2. Xử lý từng thẻ iframe (chỉ giữ YouTube embed hợp lệ qua placeholder an toàn, gỡ mọi iframe khác)
  const ytPlaceholders = [];
  html = html.replace(/<iframe\b([^>]*)>[\s\S]*?<\/iframe>/gi, (_, attrStr) => {
    const attrs = parseAttributes(attrStr);
    const src = attrs.get('src') || '';
    if (!YOUTUBE_EMBED_RE.test(src)) return '';
    const out = [
      `src="${escapeAttr(src)}"`,
      `title="${escapeAttr(attrs.get('title') || 'Video YouTube')}"`,
    ];
    const w = attrs.get('width');
    const h = attrs.get('height');
    if (w && /^\d{2,4}$/.test(w)) out.push(`width="${w}"`);
    if (h && /^\d{2,4}$/.test(h)) out.push(`height="${h}"`);
    out.push('loading="lazy"');
    out.push('allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"');
    out.push('allowfullscreen');
    out.push('referrerpolicy="strict-origin-when-cross-origin"');
    const token = `__AEO_YT_${ytPlaceholders.length}__`;
    ytPlaceholders.push(`<iframe ${out.join(' ')}></iframe>`);
    return token;
  });
  html = html.replace(/<\/?iframe\b[^>]*\/?>/gi, '');

  // 3. Lọc từng thẻ còn lại theo allowlist
  html = html.replace(/<(\/?)([a-zA-Z][a-zA-Z0-9-]*)([^>]*)>/g, (full, slash, rawTag, attrStr) => {
    let tag = rawTag.toLowerCase();
    // Hạ H1 trong ruột bài thành H2 để trang luôn chỉ có đúng 1 H1
    if (tag === 'h1') tag = 'h2';
    if (tag === 'iframe') return full; // đã lọc ở bước 2
    if (!ALLOWED_TAGS.has(tag)) return '';

    if (slash === '/') {
      return VOID_TAGS.has(tag) ? '' : `</${tag}>`;
    }

    const attrs = parseAttributes(attrStr);
    const kept = [];

    if (tag === 'a') {
      const href = attrs.get('href') || '';
      if (href && SAFE_HREF_RE.test(href)) {
        kept.push(`href="${escapeAttr(href)}"`);
      }
      const title = attrs.get('title');
      if (title) kept.push(`title="${escapeAttr(title)}"`);
      const target = attrs.get('target');
      if (target === '_blank') {
        kept.push('target="_blank"');
        kept.push('rel="noopener noreferrer"');
      } else {
        const rel = attrs.get('rel');
        if (rel && /^[a-z0-9\s-]+$/i.test(rel)) kept.push(`rel="${escapeAttr(rel)}"`);
      }
    } else if (tag === 'img') {
      const src = attrs.get('src') || '';
      if (!src || !SAFE_IMG_SRC_RE.test(src)) return '';
      kept.push(`src="${escapeAttr(src)}"`);
      kept.push(`alt="${escapeAttr(attrs.get('alt') || '')}"`);
      const title = attrs.get('title');
      if (title) kept.push(`title="${escapeAttr(title)}"`);
      const w = attrs.get('width');
      const h = attrs.get('height');
      if (w && /^\d{1,5}$/.test(w)) kept.push(`width="${w}"`);
      if (h && /^\d{1,5}$/.test(h)) kept.push(`height="${h}"`);
      const loading = attrs.get('loading');
      kept.push(`loading="${loading === 'eager' ? 'eager' : 'lazy'}"`);
      kept.push('decoding="async"');
    } else if (tag === 'source') {
      const srcset = attrs.get('srcset') || '';
      const type = attrs.get('type') || '';
      if (srcset && SAFE_IMG_SRC_RE.test(srcset)) kept.push(`srcset="${escapeAttr(srcset)}"`);
      if (type && /^image\/[a-z0-9.+-]+$/i.test(type)) kept.push(`type="${escapeAttr(type)}"`);
    } else if (tag === 'td' || tag === 'th') {
      for (const k of ['colspan', 'rowspan']) {
        const v = attrs.get(k);
        if (v && /^\d{1,3}$/.test(v)) kept.push(`${k}="${v}"`);
      }
      const scope = attrs.get('scope');
      if (scope && /^(row|col|rowgroup|colgroup)$/.test(scope)) kept.push(`scope="${scope}"`);
    } else if (tag === 'time') {
      const dt = attrs.get('datetime');
      if (dt && /^[\dT:Z.+-]{4,32}$/.test(dt)) kept.push(`datetime="${escapeAttr(dt)}"`);
    } else if (tag === 'h2' || tag === 'h3' || tag === 'h4' || tag === 'h5' || tag === 'h6') {
      const id = attrs.get('id');
      if (id && /^[a-zA-Z0-9_-]{1,80}$/.test(id)) kept.push(`id="${escapeAttr(id)}"`);
    } else if (tag === 'abbr') {
      const title = attrs.get('title');
      if (title) kept.push(`title="${escapeAttr(title)}"`);
    }

    const attrOut = kept.length ? ` ${kept.join(' ')}` : '';
    return `<${tag}${attrOut}>`;
  });

  // 4. Khôi phục các iframe YouTube đã được xác thực ở bước 2
  for (let i = 0; i < ytPlaceholders.length; i++) {
    html = html.replace(`__AEO_YT_${i}__`, ytPlaceholders[i]);
  }

  return html.trim();
}

export function isAllowedAeoMediaUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const u = new URL(rawUrl.trim());
    return u.protocol === 'https:' && u.hostname === AEO_MEDIA_HOST && u.pathname.startsWith(AEO_MEDIA_PREFIX);
  } catch {
    return false;
  }
}

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return toHex(buf);
}

/**
 * Tải một ảnh từ https://aeo.vietanh.org/api/media/... về R2 MEDIA_BUCKET,
 * chống trùng lặp qua khóa ánh xạ `aeo/map/<hash>.json`.
 */
export async function mirrorAeoImage(sourceUrl, env, fetchImpl = fetch) {
  const trimmed = String(sourceUrl || '').trim();
  if (!trimmed) return null;

  // Nếu ảnh đã nằm trên tên miền của trường (vd gửi lại khi sửa bài), giữ nguyên không tải lại
  try {
    const parsed = new URL(trimmed);
    if (parsed.hostname === 'truongvietanh.com' || parsed.hostname === 'media.truongvietanh.com') {
      return { url: trimmed, width: null, height: null, cached: true };
    }
  } catch {
    throw Object.assign(new Error('Đường dẫn ảnh không hợp lệ.'), { status: 400 });
  }

  if (!isAllowedAeoMediaUrl(trimmed)) {
    throw Object.assign(new Error('Chỉ chấp nhận tải ảnh từ https://aeo.vietanh.org/api/media/.'), { status: 400 });
  }

  if (!env.MEDIA_BUCKET) {
    throw Object.assign(new Error('Kho ảnh R2 (MEDIA_BUCKET) chưa được cấu hình.'), { status: 503 });
  }

  const hash = (await sha256Hex(trimmed)).slice(0, 32);
  const mapKey = `${IMAGE_MAP_PREFIX}${hash}.json`;

  // Không tải trùng nếu ảnh này đã được đồng bộ trước đó
  const existingMap = await env.MEDIA_BUCKET.get(mapKey);
  if (existingMap) {
    try {
      const meta = await existingMap.json();
      if (meta && meta.url) {
        return { url: meta.url, width: meta.width ?? null, height: meta.height ?? null, cached: true };
      }
    } catch {
      // Nếu map lỗi, tải lại bình thường
    }
  }

  const res = await fetchImpl(trimmed, {
    method: 'GET',
    redirect: 'follow',
    headers: { 'User-Agent': 'TruongVietAnh-AEO-Webhook/1.0' },
  });

  if (!res.ok) {
    throw Object.assign(new Error(`Không tải được ảnh từ AEO (HTTP ${res.status}).`), { status: res.status >= 500 ? 502 : 400 });
  }

  // Kiểm tra đích cuối sau redirect vẫn thuộc aeo.vietanh.org (nếu có URL trả về)
  if (res.url) {
    try {
      const finalUrl = new URL(res.url);
      if (finalUrl.protocol !== 'https:' || finalUrl.hostname !== AEO_MEDIA_HOST) {
        throw Object.assign(new Error('Ảnh chuyển hướng sang tên miền không được phép.'), { status: 400 });
      }
    } catch (err) {
      if (err.status) throw err;
    }
  }

  const rawContentType = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  const ext = ALLOWED_IMAGE_MIME.get(rawContentType);
  if (!ext) {
    throw Object.assign(
      new Error(`Định dạng tệp ảnh không được hỗ trợ (${rawContentType || 'không rõ'}). Chỉ nhận image/* an toàn (webp, jpg, png, gif, avif).`),
      { status: 400 },
    );
  }

  const declaredLen = Number(res.headers.get('content-length') || 0);
  if (declaredLen > MAX_IMAGE_BYTES) {
    throw Object.assign(new Error('Ảnh vượt quá giới hạn dung lượng 5 MB.'), { status: 413 });
  }

  const buf = new Uint8Array(await res.arrayBuffer());
  if (buf.byteLength === 0) {
    throw Object.assign(new Error('Tệp ảnh rỗng.'), { status: 400 });
  }
  if (buf.byteLength > MAX_IMAGE_BYTES) {
    throw Object.assign(new Error('Ảnh vượt quá giới hạn dung lượng 5 MB.'), { status: 413 });
  }

  const dims = parseImageDimensions(buf, rawContentType);
  const key = `aeo/${hash}.${ext}`;
  const publicUrl = `${SITE_ORIGIN}/media/${key}`;

  await env.MEDIA_BUCKET.put(key, buf, {
    httpMetadata: { contentType: rawContentType },
    customMetadata: {
      sourceUrl: trimmed.slice(0, 500),
      width: dims ? String(dims.width) : '',
      height: dims ? String(dims.height) : '',
    },
  });

  await env.MEDIA_BUCKET.put(
    mapKey,
    JSON.stringify({ url: publicUrl, width: dims?.width ?? null, height: dims?.height ?? null }),
    { httpMetadata: { contentType: 'application/json' } },
  );

  return { url: publicUrl, width: dims?.width ?? null, height: dims?.height ?? null, cached: false };
}

/**
 * Tìm và đồng bộ toàn bộ thẻ <img> trỏ tới https://aeo.vietanh.org/api/media/* trong HTML,
 * đổi src sang tên miền trường, giữ nguyên alt và bổ sung width/height.
 */
export async function mirrorHtmlImages(html, env, fetchImpl = fetch) {
  if (!html) return '';
  const imgTagRe = /<img\b([^>]*)>/gi;
  const matches = [...html.matchAll(imgTagRe)];
  if (!matches.length) return html;

  const urlCache = new Map();
  for (const m of matches) {
    const attrs = parseAttributes(m[1]);
    const src = attrs.get('src') || '';
    if (isAllowedAeoMediaUrl(src) && !urlCache.has(src)) {
      const mirrored = await mirrorAeoImage(src, env, fetchImpl);
      urlCache.set(src, mirrored);
    }
  }

  if (urlCache.size === 0) return html;

  return html.replace(imgTagRe, (full, attrStr) => {
    const attrs = parseAttributes(attrStr);
    const src = attrs.get('src') || '';
    const mirrored = urlCache.get(src);
    if (!mirrored) return full;

    attrs.set('src', mirrored.url);
    if (!attrs.has('alt')) attrs.set('alt', '');
    if (!attrs.get('width') && mirrored.width) attrs.set('width', String(mirrored.width));
    if (!attrs.get('height') && mirrored.height) attrs.set('height', String(mirrored.height));
    if (!attrs.get('loading')) attrs.set('loading', 'lazy');
    if (!attrs.get('decoding')) attrs.set('decoding', 'async');

    const parts = [];
    for (const [k, v] of attrs.entries()) {
      parts.push(`${k}="${escapeAttr(v)}"`);
    }
    return `<img ${parts.join(' ')}>`;
  });
}

/**
 * Đoán chuyên mục blog đồng bộ với src/lib/blog-categories.ts khi AEO không gửi `category`.
 */
export function detectBlogCategory(title = '', excerpt = '') {
  const text = `${title} ${excerpt}`.toLowerCase();
  if (/kỹ năng sống|an toàn|đuối nước|tự lập/.test(text)) return 'ky-nang-song';
  if (/chuyển cấp|vào lớp 1|vào lớp 6|vào lớp 10/.test(text)) return 'chuyen-cap';
  if (/du học|study abroad/.test(text)) return 'du-hoc';
  if (/học bổng/.test(text)) return 'hoc-bong';
  if (/tuyển sinh|đăng ký|nhập học|hồ sơ/.test(text)) return 'tuyen-sinh';
  if (/tiếng anh|song ngữ|english|ielts/.test(text)) return 'tieng-anh';
  if (/phụ huynh|cha mẹ|ba mẹ/.test(text)) return 'phu-huynh';
  if (/học sinh|học lực|thành tích/.test(text)) return 'hoc-sinh';
  if (/mầm non/.test(text)) return 'mam-non';
  if (/tiểu học/.test(text)) return 'tieu-hoc';
  if (/thcs|lớp 6|lớp 7|lớp 8|lớp 9/.test(text)) return 'thcs';
  if (/thpt|lớp 10|lớp 11|lớp 12/.test(text)) return 'thpt';
  if (/hoạt động|sự kiện|event|chương trình/.test(text)) return 'hoat-dong';
  if (/kinh nghiệm|bí quyết|tips|cách/.test(text)) return 'kinh-nghiem';
  if (/giáo dục|phương pháp|chương trình học/.test(text)) return 'giao-duc';
  return 'tin-tuc';
}

function getDirectusConfig(env) {
  const url = (env.DIRECTUS_URL || env.PUBLIC_DIRECTUS_URL || '').trim().replace(/\/+$/, '');
  const token = (env.DIRECTUS_API_TOKEN || env.DIRECTUS_TOKEN || '').trim();
  if (!url || !token) {
    throw Object.assign(new Error('Chưa cấu hình DIRECTUS_URL hoặc DIRECTUS_API_TOKEN trên Worker.'), { status: 503 });
  }
  return { url, token };
}

async function directusFetch(env, method, path, body, fetchImpl = fetch) {
  const { url, token } = getDirectusConfig(env);
  const res = await fetchImpl(`${url}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }

  if (!res.ok) {
    const errMsg = json?.errors?.[0]?.message || `Directus trả lỗi HTTP ${res.status}`;
    const status = res.status >= 500 || res.status === 429 ? 503 : res.status;
    throw Object.assign(new Error(errMsg), { status, directusStatus: res.status });
  }
  return json;
}

async function findPostByAeoId(env, aeoId, fetchImpl) {
  const qs = new URLSearchParams({
    'filter[aeo_id][_eq]': String(aeoId),
    fields: 'id,aeo_id,slug,title,status,category,published_at,featured_image',
    limit: '1',
  });
  const res = await directusFetch(env, 'GET', `/items/posts?${qs}`, undefined, fetchImpl);
  return res?.data?.[0] || null;
}

async function findPostBySlug(env, slug, fetchImpl) {
  const qs = new URLSearchParams({
    'filter[slug][_eq]': String(slug),
    fields: 'id,aeo_id,slug,title,status',
    limit: '1',
  });
  const res = await directusFetch(env, 'GET', `/items/posts?${qs}`, undefined, fetchImpl);
  return res?.data?.[0] || null;
}

/**
 * Kích hoạt GitHub repository_dispatch (`cms_content_updated`) để dựng lại web.
 * Gộp lượt dựng: nếu đã có 1 workflow deploy.yml đang ở trạng thái `queued`, bỏ qua không gửi trùng.
 */
export async function triggerSiteRebuild(env, reason, fetchImpl = fetch) {
  const token = (env.GITHUB_DISPATCH_TOKEN || '').trim();
  if (!token) return { dispatched: false, reason: 'missing_token' };

  const ghHeaders = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'TruongVietAnh-AEO-Webhook/1.0',
    'X-GitHub-Api-Version': '2022-11-28',
  };

  try {
    // Kiểm tra xem đã có lượt deploy nào đang xếp hàng chờ chạy chưa — nếu có thì gộp luôn vào lượt đó
    const runsRes = await fetchImpl(
      `https://api.github.com/repos/${GITHUB_REPO}/actions/workflows/deploy.yml/runs?status=queued&per_page=1`,
      { method: 'GET', headers: ghHeaders },
    );
    if (runsRes.ok) {
      const runsJson = await runsRes.json();
      if ((runsJson?.total_count || 0) > 0) {
        return { dispatched: false, coalesced: true };
      }
    }

    const dispRes = await fetchImpl(
      `https://api.github.com/repos/${GITHUB_REPO}/dispatches`,
      {
        method: 'POST',
        headers: { ...ghHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event_type: 'cms_content_updated',
          client_payload: { source: 'aeo-webhook', reason, at: new Date().toISOString() },
        }),
      },
    );
    return { dispatched: dispRes.ok, status: dispRes.status };
  } catch (err) {
    return { dispatched: false, error: err instanceof Error ? err.message : String(err) };
  }
}

function scheduleRebuild(env, ctx, reason, fetchImpl) {
  const task = triggerSiteRebuild(env, reason, fetchImpl);
  if (ctx && typeof ctx.waitUntil === 'function') {
    ctx.waitUntil(task);
    return null;
  }
  return task;
}

function normalizeSchemaArray(schema) {
  if (schema === undefined || schema === null) return null;
  if (!Array.isArray(schema)) {
    throw Object.assign(new Error('Trường schema phải là mảng JSON-LD.'), { status: 400 });
  }
  const clean = schema.filter((item) => item && typeof item === 'object' && !Array.isArray(item));
  return clean;
}

async function setGoneMarker(env, slug, aeoId) {
  if (!env.MEDIA_BUCKET || !slug) return;
  await env.MEDIA_BUCKET.put(
    `${GONE_MARKER_PREFIX}${slug}`,
    JSON.stringify({ slug, aeo_id: aeoId || null, deleted_at: new Date().toISOString() }),
    { httpMetadata: { contentType: 'application/json' } },
  );
}

async function clearGoneMarker(env, slug) {
  if (!env.MEDIA_BUCKET || !slug) return;
  try {
    await env.MEDIA_BUCKET.delete(`${GONE_MARKER_PREFIX}${slug}`);
  } catch {
    // Bỏ qua nếu không tồn tại
  }
}

/**
 * Kiểm tra bài đã bị gỡ (410 Gone) theo URL `/blog/<slug>` hoặc `/blog/<slug>/`.
 */
export async function checkAeoGoneResponse(pathname, env) {
  if (!env?.MEDIA_BUCKET) return null;
  const m = /^\/blog\/([a-z0-9-]+)\/?$/i.exec(pathname);
  if (!m) return null;
  const slug = m[1].toLowerCase();
  if (slug === 'danh-muc') return null;

  try {
    const marker = await env.MEDIA_BUCKET.head(`${GONE_MARKER_PREFIX}${slug}`);
    if (!marker) return null;
    return new Response(
      '<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Bài viết đã được gỡ bỏ | Trường Việt Anh</title></head><body><h1>410 — Bài viết đã được gỡ bỏ</h1><p>Bài viết này không còn tồn tại trên truongvietanh.com. <a href="/blog/">Xem các bài viết khác</a>.</p></body></html>',
      {
        status: 410,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'public, max-age=60',
          'X-Robots-Tag': 'noindex',
        },
      },
    );
  } catch {
    return null;
  }
}

/**
 * Xử lý POST /api/aeo-webhook
 */
export async function handleAeoWebhook(request, env, ctx, options = {}) {
  const fetchImpl = options.fetchImpl || fetch;
  const nowSec = options.nowSec ?? Math.floor(Date.now() / 1000);

  if (request.method !== 'POST') {
    return jsonResponse({ message: 'Chỉ hỗ trợ phương thức POST.' }, 405);
  }

  const rawBody = await request.text();
  const sigCheck = await verifyAeoSignature(
    rawBody,
    request.headers.get('x-varank-timestamp'),
    request.headers.get('x-varank-signature'),
    env.AEO_WEBHOOK_SECRET,
    nowSec,
  );
  if (!sigCheck.ok) {
    return jsonResponse({ message: sigCheck.message }, sigCheck.status);
  }

  let payload;
  try {
    payload = rawBody ? JSON.parse(rawBody) : {};
  } catch {
    return jsonResponse({ message: 'Thân yêu cầu không phải JSON hợp lệ.' }, 400);
  }

  const event = String(payload?.event || '').trim();
  if (!event) {
    return jsonResponse({ message: 'Thiếu trường event.' }, 400);
  }

  try {
    // 1. PING
    if (event === 'ping') {
      return jsonResponse({ ok: true, url: SITE_ORIGIN }, 200);
    }

    // 2. ARTICLE LIST
    if (event === 'article.list') {
      const all = [];
      let page = 1;
      const limit = 100;
      let includeAeoId = true;

      while (true) {
        const fields = includeAeoId
          ? 'id,aeo_id,slug,title,status,published_at'
          : 'id,slug,title,status,published_at';
        const qs = new URLSearchParams({
          fields,
          sort: '-published_at,-id',
          limit: String(limit),
          offset: String((page - 1) * limit),
        });
        let batch;
        try {
          const res = await directusFetch(env, 'GET', `/items/posts?${qs}`, undefined, fetchImpl);
          batch = res?.data || [];
        } catch (err) {
          if (includeAeoId && err.directusStatus === 403) {
            includeAeoId = false;
            continue;
          }
          throw err;
        }
        for (const p of batch) {
          if (!p.slug) continue;
          all.push({
            id: p.aeo_id ?? null,
            slug: p.slug,
            title: p.title || '',
            status: p.status || 'draft',
            url: `${SITE_ORIGIN}/blog/${p.slug}`,
            published_at: p.published_at || null,
          });
        }
        if (batch.length < limit) break;
        page++;
      }

      return jsonResponse(all, 200);
    }

    // 3. ARTICLE DELETED (gỡ mềm -> archived + 410 Gone)
    if (event === 'article.deleted') {
      const aeoId = String(payload.id || '').trim();
      if (!aeoId) {
        return jsonResponse({ message: 'Thiếu mã bài viết (id) cần gỡ.' }, 400);
      }
      const existing = await findPostByAeoId(env, aeoId, fetchImpl);
      if (!existing) {
        return jsonResponse({ ok: true, status: 'archived' }, 200);
      }

      await directusFetch(env, 'PATCH', `/items/posts/${existing.id}`, { status: 'archived' }, fetchImpl);
      await setGoneMarker(env, existing.slug, aeoId);
      const rebuildPromise = scheduleRebuild(env, ctx, `deleted:${existing.slug}`, fetchImpl);
      if (rebuildPromise) await rebuildPromise;

      return jsonResponse({ url: `${SITE_ORIGIN}/blog/${existing.slug}`, status: 'archived' }, 200);
    }

    // 4. ARTICLE PUBLISHED / ARTICLE UPDATED
    if (event === 'article.published' || event === 'article.updated') {
      const aeoId = String(payload.id || '').trim();
      const slug = String(payload.slug || '').trim().toLowerCase().replace(/^\/+|\/+$/g, '');
      const title = String(payload.title || '').trim();
      const status = payload.status === 'draft' ? 'draft' : payload.status === 'published' ? 'published' : null;

      if (!aeoId) return jsonResponse({ message: 'Thiếu mã bài viết (id).' }, 400);
      if (!slug || !SLUG_RE.test(slug)) {
        return jsonResponse({ message: 'Đường dẫn (slug) không hợp lệ (chỉ gồm chữ thường không dấu, số và dấu gạch ngang).' }, 400);
      }
      if (!title) return jsonResponse({ message: 'Thiếu tiêu đề bài viết (title).' }, 400);
      if (!status) return jsonResponse({ message: 'Trạng thái bài (status) chỉ chấp nhận "draft" hoặc "published".' }, 400);

      const existingById = await findPostByAeoId(env, aeoId, fetchImpl);
      if (event === 'article.updated' && !existingById) {
        return jsonResponse({ message: 'Không tìm thấy bài viết có mã id này để cập nhật.' }, 404);
      }

      // Kiểm tra xung đột slug với bài viết KHÁC (kể cả bài cũ không có aeo_id)
      const existingBySlug = await findPostBySlug(env, slug, fetchImpl);
      if (existingBySlug && (!existingById || String(existingBySlug.id) !== String(existingById.id))) {
        return jsonResponse(
          { message: `Đường dẫn "/blog/${slug}" đã thuộc về bài viết khác, không ghi đè.` },
          409,
        );
      }

      // Đồng bộ ảnh đại diện & ảnh trong nội dung HTML về R2 của trường
      let featuredImage = existingById?.featured_image ?? null;
      if (payload.header_image_url) {
        const mirroredHeader = await mirrorAeoImage(payload.header_image_url, env, fetchImpl);
        featuredImage = mirroredHeader?.url || null;
      }

      const sanitizedHtml = sanitizeAeoHtml(payload.html || '');
      const finalHtml = await mirrorHtmlImages(sanitizedHtml, env, fetchImpl);
      const schemaArr = normalizeSchemaArray(payload.schema);

      const excerpt = typeof payload.excerpt === 'string' ? payload.excerpt.trim() : null;
      const metaTitle = typeof payload.meta_title === 'string' && payload.meta_title.trim() ? payload.meta_title.trim() : title;
      const metaDescription = typeof payload.meta_description === 'string' && payload.meta_description.trim()
        ? payload.meta_description.trim()
        : (excerpt || '');

      const publishedAt =
        payload.published_at ||
        payload.publish_at ||
        existingById?.published_at ||
        (status === 'published' ? new Date().toISOString() : null);

      const category = existingById?.category || detectBlogCategory(title, excerpt || '');

      const record = {
        aeo_id: aeoId,
        slug,
        title,
        excerpt,
        meta_title: metaTitle,
        meta_description: metaDescription,
        content: finalHtml,
        featured_image: featuredImage,
        schema_json: schemaArr,
        status,
        published_at: publishedAt,
        category,
      };

      if (existingById) {
        await directusFetch(env, 'PATCH', `/items/posts/${existingById.id}`, record, fetchImpl);
        // Nếu đổi slug trên bài đã xuất bản, đánh dấu 410 cho slug cũ
        if (existingById.slug && existingById.slug !== slug && existingById.status === 'published') {
          await setGoneMarker(env, existingById.slug, aeoId);
        }
      } else {
        await directusFetch(env, 'POST', '/items/posts', record, fetchImpl);
      }

      if (status === 'published') {
        await clearGoneMarker(env, slug);
      }

      // Chỉ kích hoạt dựng lại web khi bài công khai hoặc vừa đổi trạng thái từ công khai sang nháp
      const affectsPublicSite = status === 'published' || existingById?.status === 'published';
      if (affectsPublicSite) {
        const rebuildPromise = scheduleRebuild(env, ctx, `${event}:${slug}`, fetchImpl);
        if (rebuildPromise) await rebuildPromise;
      }

      return jsonResponse({ url: `${SITE_ORIGIN}/blog/${slug}` }, 200);
    }

    return jsonResponse({ message: `Sự kiện "${event}" không được hỗ trợ.` }, 400);
  } catch (err) {
    const status = err?.status && err.status >= 400 && err.status < 600 ? err.status : 500;
    return jsonResponse(
      { message: err instanceof Error ? err.message : 'Lỗi máy chủ khi xử lý webhook AEO.' },
      status,
    );
  }
}
