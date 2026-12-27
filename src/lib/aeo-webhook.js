/**
 * Cổng nhận bài tự động từ phần mềm AEO (https://aeo.vietanh.org) cho truongvietanh.com
 * Endpoint: POST https://truongvietanh.com/api/aeo-webhook
 *
 * Hỗ trợ 2 chế độ lưu trữ liền mạch:
 * - Chế độ R2-native (mặc định khi chưa cấu hình DIRECTUS_API_TOKEN):
 *   Lưu bài viết trực tiếp vào Cloudflare R2 MEDIA_BUCKET (`aeo/articles/*`),
 *   Worker render HTML chuẩn SEO ngay tại `/blog/<slug>`, tự ghép bài vào `/sitemap-0.xml`
 *   và `/blog/`, trả `410 Gone` ngay khi gỡ bài (`article.deleted`). Lên bài tức thì ~1 giây.
 * - Chế độ Directus (khi có DIRECTUS_URL + DIRECTUS_API_TOKEN):
 *   Ghi vào bảng `posts` của Directus và gọi GitHub `repository_dispatch` (`cms_content_updated`).
 *
 * Bảo mật & hợp đồng:
 * - Xác thực chữ ký HMAC-SHA256 trên chuỗi thân thô:
 *     x-varank-signature = "sha256=" + hex(HMAC_SHA256(secret, timestamp + "." + rawBody))
 *   So sánh thời gian cố định; sai, thiếu, hoặc lệch giờ > 5 phút → 401.
 * - Sự kiện: ping, article.published, article.updated, article.deleted, article.list.
 * - Tải ảnh từ https://aeo.vietanh.org/api/media/* về R2 MEDIA_BUCKET (`truongvietanh-media`),
 *   phục vụ tại https://truongvietanh.com/media/aeo/<hash>.<ext>, giữ alt + thêm width/height,
 *   không tải trùng khi cập nhật bài.
 * - Lọc HTML theo danh sách cho phép (allowlist), chặn script/on* /javascript:/iframe lạ,
 *   chỉ cho phép iframe YouTube nhúng.
 * - Chuyên mục, thẻ, mô tả ảnh: xem chú thích "HỢP ĐỒNG TRƯỜNG BÀI VIẾT" ngay trên handleAeoWebhook.
 *   Danh sách mã chuyên mục công khai ở GET /api/blog-categories.
 */

import { dungBaiViet, dienKhuon, theSchema, ngayVN, CHO, ANH_MAC_DINH, ROBOTS_BAI } from './bai-viet/khuon-bai.mjs';
import { DANH_MUC_CU, danhMucBai, danhSachChoAeo, doanDanhMuc, laDanhMuc, lamSachThe, thongTinDanhMuc } from './bai-viet/danh-muc.mjs';
import { dienKhuonThe, dungTrangThe, gomTheoThe, theDuIndex } from './bai-viet/trang-the.mjs';

const SITE_ORIGIN = 'https://truongvietanh.com';
const AEO_MEDIA_HOST = 'aeo.vietanh.org';
const AEO_MEDIA_PREFIX = '/api/media/';
const MAX_TIMESTAMP_SKEW_SEC = 300; // 5 phút
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const GITHUB_REPO = 'duong-edu/truongvietanh.com';
const GONE_MARKER_PREFIX = 'aeo/gone/';
const IMAGE_MAP_PREFIX = 'aeo/map/';
const ARTICLE_BY_ID_PREFIX = 'aeo/articles/by-id/';
const ARTICLE_BY_SLUG_PREFIX = 'aeo/articles/by-slug/';
const ARTICLE_INDEX_KEY = 'aeo/articles/index.json';

const MAX_IMAGE_ALT = 200;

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

function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAttr(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function decodeHtmlEntities(val) {
  return String(val ?? '')
    .replace(/&quot;|&#34;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&ndash;/gi, '–')
    .replace(/&mdash;/gi, '—')
    .replace(/&#(\d+);/g, (m, dec) => {
      const code = Number(dec);
      return Number.isInteger(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : m;
    })
    .replace(/&#x([0-9a-f]+);/gi, (m, hex) => {
      const code = parseInt(hex, 16);
      return Number.isInteger(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : m;
    })
    .replace(/&amp;/gi, '&');
}

function normalizeListTitle(rawTitle, slug = '') {
  let clean = decodeHtmlEntities(rawTitle).replace(/\s+/g, ' ').trim();
  if (slug === 'cua-so-vang-hoc-ngon-ngu-la-khi-nao' && /^Cửa sổ vàng"\s*/i.test(clean)) {
    clean = clean.replace(/^Cửa sổ vàng"\s*/i, '"Cửa sổ vàng" ');
  }
  return clean;
}

function unescapeAttr(val) {
  return String(val)
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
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
export function parseImageDimensions(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (b.length < 16) return null;

  if (b.length >= 24 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) {
    const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
    const width = view.getUint32(16, false);
    const height = view.getUint32(20, false);
    if (width > 0 && height > 0) return { width, height };
  }

  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) {
    const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
    const width = view.getUint16(6, true);
    const height = view.getUint16(8, true);
    if (width > 0 && height > 0) return { width, height };
  }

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
      if (marker === 0xd9 || marker === 0xda) break;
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

function parseAttributes(attrString) {
  const attrs = new Map();
  if (!attrString) return attrs;
  const re = /([a-zA-Z_:][a-zA-Z0-9_.:-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m;
  while ((m = re.exec(attrString)) !== null) {
    const name = m[1].toLowerCase();
    if (name.startsWith('on') || name === 'style' || name === 'srcdoc' || name === 'formaction') continue;
    const rawVal = m[2] ?? m[3] ?? m[4] ?? '';
    attrs.set(name, unescapeAttr(rawVal).trim());
  }
  return attrs;
}

/**
 * Lọc HTML bài viết theo danh sách thẻ/thuộc tính cho phép (allowlist).
 */
export function sanitizeAeoHtml(rawHtml) {
  if (!rawHtml || typeof rawHtml !== 'string') return '';
  let html = rawHtml;

  html = html.replace(/<!--[\s\S]*?-->/g, '');
  for (const bad of STRIP_WITH_CONTENT_TAGS) {
    html = html.replace(new RegExp(`<${bad}\\b[^>]*>[\\s\\S]*?<\\/${bad}>`, 'gi'), '');
    html = html.replace(new RegExp(`<${bad}\\b[^>]*\\/?>`, 'gi'), '');
  }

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

  html = html.replace(/<(\/?)([a-zA-Z][a-zA-Z0-9-]*)([^>]*)>/g, (full, slash, rawTag, attrStr) => {
    let tag = rawTag.toLowerCase();
    if (tag === 'h1') tag = 'h2';
    if (tag === 'iframe') return full;
    if (!ALLOWED_TAGS.has(tag)) return '';

    if (slash === '/') {
      return VOID_TAGS.has(tag) ? '' : `</${tag}>`;
    }

    const attrs = parseAttributes(attrStr);
    const kept = [];

    if (tag === 'a') {
      const href = attrs.get('href') || '';
      if (href && SAFE_HREF_RE.test(href)) kept.push(`href="${escapeAttr(href)}"`);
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

  const existingMap = await env.MEDIA_BUCKET.get(mapKey);
  if (existingMap) {
    try {
      const meta = await existingMap.json();
      if (meta && meta.url) {
        return { url: meta.url, width: meta.width ?? null, height: meta.height ?? null, cached: true };
      }
    } catch {
      // Map lỗi → tải lại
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

  const dims = parseImageDimensions(buf);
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
 * Đồng bộ toàn bộ thẻ <img> trỏ tới https://aeo.vietanh.org/api/media/* trong HTML.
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

/** Đoán chuyên mục (bộ 11 chuyên mục, src/lib/bai-viet/danh-muc.mjs): tên bài trước, rồi tóm tắt. */
export function detectBlogCategory(title = '', excerpt = '') {
  return doanDanhMuc(title) || doanDanhMuc(excerpt) || 'tin-tuc';
}

/** Mô tả ảnh (alt) AEO gửi: chuỗi một dòng, bỏ thẻ HTML, tối đa 200 ký tự. Rỗng → null. */
export function lamSachAlt(raw) {
  if (typeof raw !== 'string') return null;
  const s = raw.replace(/<[^>]*>/g, ' ').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  return s ? s.slice(0, MAX_IMAGE_ALT).trim() : null;
}

// =====================================================================
// LƯU TRỮ R2-NATIVE (PHƯƠNG ÁN B — KHÔNG CẦN DIRECTUS / GITHUB TOKEN)
// =====================================================================

function safeIdKey(aeoId) {
  return encodeURIComponent(String(aeoId).trim());
}

async function loadStaticPostsManifest(env) {
  if (!env?.ASSETS) return [];
  try {
    const res = await env.ASSETS.fetch(new Request(`${SITE_ORIGIN}/aeo-static-posts.json`));
    if (!res.ok) return [];
    const arr = await res.json();
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

async function r2ReadJson(env, key) {
  if (!env?.MEDIA_BUCKET) return null;
  const obj = await env.MEDIA_BUCKET.get(key);
  if (!obj) return null;
  try {
    return await obj.json();
  } catch {
    return null;
  }
}

async function r2WriteJson(env, key, data) {
  if (!env?.MEDIA_BUCKET) {
    throw Object.assign(new Error('Kho lưu trữ R2 (MEDIA_BUCKET) chưa được cấu hình.'), { status: 503 });
  }
  await env.MEDIA_BUCKET.put(key, JSON.stringify(data), {
    httpMetadata: { contentType: 'application/json; charset=utf-8' },
  });
}

async function r2ReadArticleIndex(env) {
  const arr = await r2ReadJson(env, ARTICLE_INDEX_KEY);
  return Array.isArray(arr) ? arr : [];
}

async function r2UpsertArticleIndex(env, article) {
  const list = await r2ReadArticleIndex(env);
  const summary = {
    id: article.aeo_id,
    slug: article.slug,
    title: article.title,
    excerpt: article.excerpt || '',
    featured_image: article.featured_image || null,
    status: article.status,
    category: article.category || 'tin-tuc',
    ...(article.category_source ? { category_source: article.category_source } : {}),
    tags: Array.isArray(article.tags) ? article.tags : [],
    published_at: article.published_at || null,
    updated_at: article.updated_at || article.published_at || new Date().toISOString(),
  };
  const idx = list.findIndex((x) => x && String(x.id) === String(article.aeo_id));
  if (idx >= 0) list[idx] = summary;
  else list.unshift(summary);
  await r2WriteJson(env, ARTICLE_INDEX_KEY, list);
  return list;
}

function hasDirectusWriteConfig(env) {
  return Boolean((env.DIRECTUS_URL || env.PUBLIC_DIRECTUS_URL || '').trim() && (env.DIRECTUS_API_TOKEN || env.DIRECTUS_TOKEN || '').trim());
}

async function directusFetch(env, method, path, body, fetchImpl = fetch) {
  const url = (env.DIRECTUS_URL || env.PUBLIC_DIRECTUS_URL || '').trim().replace(/\/+$/, '');
  const token = (env.DIRECTUS_API_TOKEN || env.DIRECTUS_TOKEN || '').trim();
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

async function findPostByAeoIdDirectus(env, aeoId, fetchImpl) {
  const qs = new URLSearchParams({
    'filter[aeo_id][_eq]': String(aeoId),
    fields: 'id,aeo_id,slug,title,status,category,published_at,featured_image',
    limit: '1',
  });
  const res = await directusFetch(env, 'GET', `/items/posts?${qs}`, undefined, fetchImpl);
  return res?.data?.[0] || null;
}

async function findPostBySlugDirectus(env, slug, fetchImpl) {
  const qs = new URLSearchParams({
    'filter[slug][_eq]': String(slug),
    fields: 'id,aeo_id,slug,title,status',
    limit: '1',
  });
  const res = await directusFetch(env, 'GET', `/items/posts?${qs}`, undefined, fetchImpl);
  return res?.data?.[0] || null;
}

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
  if (!(env.GITHUB_DISPATCH_TOKEN || '').trim()) return null;
  const task = triggerSiteRebuild(env, reason, fetchImpl);
  if (ctx && typeof ctx.waitUntil === 'function') {
    ctx.waitUntil(task);
    return null;
  }
  return task;
}

function normalizeSchemaArray(schema) {
  if (schema === undefined || schema === null) return [];
  if (!Array.isArray(schema)) {
    throw Object.assign(new Error('Trường schema phải là mảng JSON-LD.'), { status: 400 });
  }
  return schema.filter((item) => item && typeof item === 'object' && !Array.isArray(item));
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
    // Bỏ qua
  }
}

function buildGoneHtmlResponse() {
  return new Response(
    '<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Bài viết đã được gỡ bỏ | Trường Việt Anh</title></head><body><h1>410 — Bài viết đã được gỡ bỏ</h1><p>Bài viết này không còn tồn tại trên truongvietanh.com. <a href="/blog/">Xem các bài viết khác</a>.</p></body></html>',
    {
      status: 410,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'public, max-age=60',
        'X-Robots-Tag': 'noindex',
        'Strict-Transport-Security': 'max-age=31536000',
      },
    },
  );
}

export async function checkAeoGoneResponse(pathname, env) {
  if (!env?.MEDIA_BUCKET) return null;
  const m = /^\/blog\/([a-z0-9-]+)\/?$/i.exec(pathname);
  if (!m) return null;
  const slug = m[1].toLowerCase();
  if (slug === 'danh-muc') return null;

  try {
    const marker = await env.MEDIA_BUCKET.head(`${GONE_MARKER_PREFIX}${slug}`);
    if (!marker) return null;
    return buildGoneHtmlResponse();
  } catch {
    return null;
  }
}

// =====================================================================
// RENDER BÀI VIẾT AEO CHUẨN SEO + GHÉP SITEMAP & TRANG /blog/
// =====================================================================

/**
 * Chuyên mục của bài AEO: mã AEO gửi (đã kiểm khi nhận) thì giữ; bài cũ ghi mã cũ/tự đoán thì đoán lại theo
 * bộ chuyên mục mới. Trả { slug, label }.
 */
function danhMucCua(article) {
  const slug = danhMucBai({ category: article.category, title: article.title, excerpt: article.excerpt, tuAeo: article.category_source === 'aeo' });
  return { slug, label: thongTinDanhMuc(slug).label };
}

/** Ảnh thẻ bài liên quan: ảnh Directus thì lấy bản nhỏ, ảnh nơi khác giữ nguyên. */
function anhTheBai(url) {
  if (!url || typeof url !== 'string' || !/^https:\/\//i.test(url)) return null;
  return url.replace(/(\/assets\/[0-9a-f-]{20,})(?:\?[^"'\s]*)?$/i, '$1?width=480&height=270&fit=cover&format=webp&quality=72');
}

/**
 * Dựng HTML hoàn chỉnh cho một bài AEO bằng KHUÔN CHUNG với bài tĩnh
 * (src/lib/bai-viet/khuon-bai.mjs + dist/aeo-blog-shell/index.html).
 * @param {object} article bản ghi bài trong R2
 * @param {string} shellHtml HTML khuôn (dist/aeo-blog-shell/index.html); rỗng thì trả bản tối giản
 * @param {{ ungVien?: object[] }} [opts] các bài để chọn "Xem thêm" / "Bài viết liên quan"
 */
export function renderAeoArticleHtml(article, shellHtml, opts = {}) {
  const danhMuc = danhMucCua(article);
  const rong = Number(article.featured_image_width) || null;
  const cao = Number(article.featured_image_height) || null;
  const anh = article.featured_image
    ? { url: article.featured_image, width: rong || 1200, height: cao || 630, alt: article.featured_image_alt || article.title }
    : null;
  const bai = dungBaiViet({
    title: article.title,
    slug: article.slug,
    excerpt: article.excerpt,
    content: article.content,
    nguon: 'aeo',
    danhMuc,
    ngayDang: article.published_at || article.updated_at,
    ngayCapNhat: article.updated_at || article.published_at,
    anh,
    anhChiaSe: anh ? { url: anh.url, width: rong, height: cao } : ANH_MAC_DINH,
    seoTitle: article.meta_title || article.title,
    seoDesc: article.meta_description || article.excerpt || '',
    aeoSchemas: Array.isArray(article.schema_json) ? article.schema_json : [],
    ungVien: opts.ungVien || [],
    the: Array.isArray(article.tags) ? article.tags : [],
  });

  if (shellHtml && shellHtml.includes(CHO.main)) return dienKhuon(shellHtml, bai, article.title);

  // Bản tối giản khi không đọc được khuôn (môi trường thử, ASSETS lỗi): vẫn đủ thẻ SEO và nội dung.
  const s = bai.seo;
  const meta = [
    `<title>${escapeHtml(s.title)}</title>`,
    `<meta name="description" content="${escapeAttr(s.description)}">`,
    `<link rel="canonical" href="${escapeAttr(s.canonical)}">`,
    `<meta name="robots" content="${ROBOTS_BAI}">`,
    '<meta property="og:type" content="article">',
    `<meta property="og:title" content="${escapeAttr(s.title)}">`,
    `<meta property="og:description" content="${escapeAttr(s.description)}">`,
    `<meta property="og:url" content="${escapeAttr(s.canonical)}">`,
    `<meta property="og:image" content="${escapeAttr(s.ogImage)}">`,
    s.published ? `<meta property="article:published_time" content="${escapeAttr(s.published)}">` : '',
    s.modified ? `<meta property="article:modified_time" content="${escapeAttr(s.modified)}">` : '',
    `<meta property="article:section" content="${escapeAttr(s.section)}">`,
    '<meta name="twitter:card" content="summary_large_image">',
  ].join('');
  return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">${meta}${theSchema(bai.schemas)}</head><body class="bv-page">${bai.breadcrumbHtml}<main class="bv-main">${bai.mainHtml}</main>${bai.relatedHtml}</body></html>`;
}

/** Bài để chọn "Xem thêm"/"Bài viết liên quan" cho bài AEO: bài tĩnh (danh sách lúc build) + bài AEO đã đăng. */
const _baiTinhCache = new WeakMap();
async function layUngVienLienQuan(env) {
  const now = Date.now();
  let tinh = _baiTinhCache.get(env);
  if (!tinh || now - tinh.at > 10 * 60 * 1000) {
    tinh = { at: now, ds: await loadStaticPostsManifest(env) };
    _baiTinhCache.set(env, tinh);
  }
  const r2 = await r2ReadArticleIndex(env).catch(() => []);
  const nhan = (slug) => thongTinDanhMuc(slug).label;
  const out = [];
  const daCo = new Set();
  for (const a of r2) {
    if (!a || a.status !== 'published' || !a.slug || daCo.has(a.slug)) continue;
    daCo.add(a.slug);
    const cat = danhMucCua(a).slug;
    out.push({ slug: a.slug, title: normalizeListTitle(a.title, a.slug), excerpt: a.excerpt || '', category: cat, nhan: nhan(cat), tags: Array.isArray(a.tags) ? a.tags : [], aeo: true, published_at: a.published_at || a.updated_at, image: anhTheBai(a.featured_image) });
  }
  for (const p of tinh.ds) {
    if (!p || !p.slug || !p.title || p.noindex || daCo.has(p.slug)) continue;
    daCo.add(p.slug);
    const title = normalizeListTitle(p.title, p.slug);
    // Bài tĩnh: data-bv-cat đã là chuyên mục khuôn chọn lúc build; manifest cũ còn mã cũ thì đổi sang mã mới.
    const cat = laDanhMuc(p.category) ? p.category : danhMucBai({ category: p.category, title });
    out.push({ slug: p.slug, title, category: cat, nhan: nhan(cat), tags: Array.isArray(p.tags) ? p.tags : [], published_at: p.published_at, image: anhTheBai(p.image) });
  }
  return out;
}

// =====================================================================
// CHUYÊN MỤC & THẺ: 301 chuyên mục cũ, trang thẻ, danh sách chuyên mục cho AEO
// =====================================================================

/** /blog/danh-muc/<mã cũ>/ → URL chuyên mục mới (301). Mã còn dùng hoặc không phải trang chuyên mục → null. */
export function chuyenHuongDanhMucCu(pathname) {
  const m = /^\/blog\/danh-muc\/([a-z0-9-]+)\/?$/.exec(pathname);
  if (!m) return null;
  const moi = DANH_MUC_CU[m[1]];
  if (!moi || moi === m[1]) return null;
  return `${SITE_ORIGIN}/blog/danh-muc/${moi}/`;
}

/** GET /api/blog-categories: danh sách mã chuyên mục + luật thẻ, công khai, cache 1 giờ. */
export function handleBlogCategoriesApi(request) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return jsonResponse({ message: 'Chỉ hỗ trợ phương thức GET.' }, 405);
  }
  return new Response(request.method === 'HEAD' ? null : JSON.stringify(danhSachChoAeo(SITE_ORIGIN)), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
      'Access-Control-Allow-Origin': '*',
      'X-Robots-Tag': 'noindex',
    },
  });
}

/**
 * GET /blog/the/<mã>/: trang thẻ gom bài AEO + bài tĩnh cùng thẻ. Thẻ không có bài nào → null (rơi xuống 404).
 * Dưới 3 bài: noindex, follow (trang mỏng). Canonical luôn là chính nó (có dấu / cuối).
 */
export async function handleBlogTagRequest(request, env, url) {
  const m = /^\/blog\/the\/([a-z0-9-]+)(\/?)$/.exec(url.pathname);
  if (!m) return null;
  if (!m[2]) return Response.redirect(`${SITE_ORIGIN}/blog/the/${m[1]}/`, 301);
  const ds = await layUngVienLienQuan(env).catch(() => []);
  const nhom = gomTheoThe(ds);
  const the = nhom.get(m[1]);
  if (!the) return null;
  const khac = [...nhom.values()].filter((g) => g.bai.length >= 3).sort((a, b) => b.bai.length - a.bai.length);
  let shellHtml = '';
  if (env?.ASSETS) {
    try {
      const r = await env.ASSETS.fetch(new Request(`${SITE_ORIGIN}/aeo-the-shell/index.html`));
      shellHtml = r.ok ? await r.text() : '';
    } catch {
      shellHtml = '';
    }
  }
  const html = dienKhuonThe(shellHtml, dungTrangThe(the, khac));
  return new Response(request.method === 'HEAD' ? null : html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=60, s-maxage=30',
      'Strict-Transport-Security': 'max-age=31536000',
    },
  });
}

/** Trang chuyên mục tĩnh /blog/danh-muc/<mã>/: chèn thẻ bài AEO cùng chuyên mục lên đầu lưới. */
export async function injectAeoCardsIntoCategoryPage(response, env, catSlug) {
  if (!response?.ok || !env?.MEDIA_BUCKET) return response;
  const list = (await r2ReadArticleIndex(env)).filter((a) => a.status === 'published' && a.slug && danhMucCua(a).slug === catSlug);
  if (!list.length) return response;
  let html = await response.text();
  const marker = '<div class="ca-grid" id="caGrid">';
  const cards = [];
  for (const a of list) {
    if (html.includes(`href="/blog/${a.slug}"`) || html.includes(`href="/blog/${a.slug}/"`)) continue;
    const title = normalizeListTitle(a.title, a.slug);
    const ngay = ngayVN(a.published_at || a.updated_at);
    cards.push(
      `<a href="/blog/${escapeAttr(a.slug)}/" class="ca-card"><h2 class="ca-card__title">${escapeHtml(title)}</h2>` +
      (a.excerpt ? `<p class="ca-card__excerpt">${escapeHtml(a.excerpt)}</p>` : '') +
      `<div class="ca-card__footer"><time class="ca-card__date"${a.published_at ? ` datetime="${escapeAttr(a.published_at)}"` : ''}>${escapeHtml(ngay)}</time><span class="ca-card__read">Đọc →</span></div></a>`,
    );
  }
  if (cards.length && html.includes(marker)) {
    html = html.replace(marker, `${marker}${cards.join('')}`);
    html = html.replace('<div class="ca-empty" id="caEmpty">', '<div class="ca-empty" id="caEmpty" hidden>');
    html = html.replace(/<span class="ca-hero__count">(\d+) bài viết<\/span>/, (_, n) => `<span class="ca-hero__count">${Number(n) + cards.length} bài viết</span>`);
  }
  const headers = new Headers(response.headers);
  headers.delete('content-length');
  return new Response(html, { status: response.status, headers });
}

/**
 * Phục vụ GET /blog/<slug> cho bài do AEO lưu trong R2 (chỉ bài published mới hiện công khai).
 * Trả null nếu slug không phải bài AEO để Worker rơi xuống static ASSETS bình thường.
 */
export async function handleAeoBlogRequest(request, env, url) {
  if (!env?.MEDIA_BUCKET) return null;
  const m = /^\/blog\/([a-z0-9-]+)\/?$/i.exec(url.pathname);
  if (!m) return null;
  const slug = m[1].toLowerCase();
  if (slug === 'danh-muc') return null;

  // Đọc song song: phần lớn bài blog là bài tĩnh, hai lượt đọc R2 nối tiếp chỉ làm trang trả lời chậm thêm.
  const [gone, ptr] = await Promise.all([
    checkAeoGoneResponse(url.pathname, env),
    r2ReadJson(env, `${ARTICLE_BY_SLUG_PREFIX}${slug}.json`),
  ]);
  // 1. Bài đã bị gỡ → 410 Gone ngay lập tức
  if (gone) return gone;
  // 2. Bài AEO theo slug
  if (!ptr || !ptr.aeo_id) return null;

  if (ptr.status === 'archived') {
    return buildGoneHtmlResponse();
  }
  if (ptr.status !== 'published') {
    // Bản nháp (draft) không hiển thị công khai
    return new Response('Not Found', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }

  const article = await r2ReadJson(env, `${ARTICLE_BY_ID_PREFIX}${safeIdKey(ptr.aeo_id)}.json`);
  if (!article || article.status !== 'published') {
    return new Response('Not Found', { status: 404 });
  }

  const docKhuon = async () => {
    if (!env.ASSETS) return '';
    try {
      const shellRes = await env.ASSETS.fetch(new Request(`${SITE_ORIGIN}/aeo-blog-shell/index.html`));
      return shellRes.ok ? await shellRes.text() : '';
    } catch {
      return '';
    }
  };
  const [shellHtml, ungVien] = await Promise.all([docKhuon(), layUngVienLienQuan(env).catch(() => [])]);

  const html = renderAeoArticleHtml(article, shellHtml, { ungVien });
  return new Response(request.method === 'HEAD' ? null : html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=86400',
      'Strict-Transport-Security': 'max-age=31536000',
    },
  });
}

/**
 * Ghép tự động các bài AEO `published` (kèm `<lastmod>`) vào `/sitemap-0.xml`
 * và gỡ các bài AEO `draft`/`archived`.
 */
export async function mergeAeoIntoSitemapResponse(response, env) {
  if (!response?.ok || !env?.MEDIA_BUCKET) return response;
  const list = await r2ReadArticleIndex(env);
  // Trang thẻ đủ bài (≥ 3) cũng vào sitemap; trang thẻ mỏng thì không (đang noindex).
  const theIndex = theDuIndex(await layUngVienLienQuan(env).catch(() => []));
  if (!list.length && !theIndex.length) return response;

  let xml = await response.text();

  // Gỡ các bài AEO đang draft hoặc archived nếu có mặt
  const excludedSlugs = new Set(list.filter((a) => a.status !== 'published').map((a) => a.slug));
  if (excludedSlugs.size > 0) {
    xml = xml.replace(/<url>[\s\S]*?<\/url>/gi, (block) => {
      const m = block.match(/<loc>https:\/\/truongvietanh\.com\/blog\/([a-z0-9-]+)\/?<\/loc>/i);
      if (m && excludedSlugs.has(m[1].toLowerCase())) return '';
      return block;
    });
  }

  // Thêm các bài AEO published chưa có trong sitemap tĩnh
  const additions = [];
  for (const a of list) {
    if (a.status !== 'published' || !a.slug) continue;
    const loc = `${SITE_ORIGIN}/blog/${a.slug}/`;
    if (xml.includes(`<loc>${loc}</loc>`) || xml.includes(`<loc>${SITE_ORIGIN}/blog/${a.slug}</loc>`)) continue;
    const rawDate = String(a.updated_at || a.published_at || new Date().toISOString());
    const lastmod = /^\d{4}-\d{2}-\d{2}/.test(rawDate) ? rawDate.slice(0, 10) : new Date().toISOString().slice(0, 10);
    additions.push(`<url><loc>${loc}</loc><lastmod>${lastmod}</lastmod></url>`);
  }
  for (const g of theIndex) {
    const loc = `${SITE_ORIGIN}/blog/the/${g.ma}/`;
    if (xml.includes(`<loc>${loc}</loc>`)) continue;
    const moiNhat = String(g.bai[0]?.published_at || '');
    additions.push(`<url><loc>${loc}</loc>${/^\d{4}-\d{2}-\d{2}/.test(moiNhat) ? `<lastmod>${moiNhat.slice(0, 10)}</lastmod>` : ''}</url>`);
  }

  if (additions.length > 0 && xml.includes('</urlset>')) {
    xml = xml.replace('</urlset>', `${additions.join('')}</urlset>`);
  }

  const headers = new Headers(response.headers);
  headers.set('Cache-Control', 'public, max-age=60, s-maxage=30');
  headers.delete('content-length');
  return new Response(xml, { status: response.status, headers });
}

/**
 * Chèn thẻ bài viết AEO `published` lên đầu danh sách `/blog/` để người đọc thấy ngay.
 */
export async function injectAeoCardsIntoBlogIndex(response, env) {
  if (!response?.ok || !env?.MEDIA_BUCKET) return response;
  const list = (await r2ReadArticleIndex(env)).filter((a) => a.status === 'published' && a.slug);
  if (!list.length) return response;

  let html = await response.text();
  const marker = '<div class="bi-grid" id="biGrid">';
  if (!html.includes(marker)) {
    return new Response(html, { status: response.status, headers: response.headers });
  }

  const cards = [];
  for (const a of list) {
    if (html.includes(`href="/blog/${a.slug}"`) || html.includes(`href="/blog/${a.slug}/"`)) continue;
    const { slug: catSlug, label } = danhMucCua(a);
    const title = normalizeListTitle(a.title, a.slug);
    const anh = anhTheBai(a.featured_image);
    cards.push(
      `<a href="/blog/${escapeAttr(a.slug)}/" class="bi-card${anh ? ' bi-card--anh' : ''}" data-cat="${escapeAttr(catSlug)}" data-title="${escapeAttr(title.toLowerCase())}" data-excerpt="${escapeAttr(String(a.excerpt || '').toLowerCase())}">` +
      (anh ? `<img class="bi-card__img" src="${escapeAttr(anh)}" alt="" width="480" height="270" loading="lazy" decoding="async">` : '') +
      `<span class="bi-card__cat">${escapeHtml(label)}</span>` +
      `<h3 class="bi-card__title">${escapeHtml(title)}</h3>` +
      (a.excerpt ? `<p class="bi-card__excerpt">${escapeHtml(a.excerpt)}</p>` : '') +
      `<time class="bi-card__date"${a.published_at ? ` datetime="${escapeAttr(a.published_at)}"` : ''}>${escapeHtml(ngayVN(a.published_at || a.updated_at))}</time>` +
      `</a>`,
    );
  }

  if (cards.length > 0) {
    html = html.replace(marker, `${marker}${cards.join('')}`);
  }

  const headers = new Headers(response.headers);
  headers.delete('content-length');
  return new Response(html, { status: response.status, headers });
}

// =====================================================================
// HANDLER CHÍNH: POST /api/aeo-webhook
// =====================================================================

/*
 * HỢP ĐỒNG TRƯỜNG BÀI VIẾT (article.published / article.updated), cập nhật 19/12/2026:
 *   id, slug, title, status ("draft" | "published")       bắt buộc
 *   html, excerpt, meta_title, meta_description, schema, header_image_url, published_at, updated_at
 *   category            mã chuyên mục, PHẢI là một trong:
 *                         tuyen-sinh, mam-non, tieu-hoc, thcs, thpt, noi-tru, tieng-anh,
 *                         ai-cong-nghe, giao-duc, phu-huynh, tin-tuc
 *                       (lấy bản mới nhất ở GET /api/blog-categories). Mã khác/thiếu → site tự đoán theo tên bài.
 *                       Không gửi khi cập nhật → giữ mã AEO đã gửi lần trước.
 *   tags                mảng chuỗi, tối đa 6 thẻ, mỗi thẻ ≤ 40 ký tự (thẻ dài hơn bị bỏ, trùng bị gộp,
 *                       thẻ HTML bị gỡ). Mỗi thẻ có trang /blog/the/<mã-thẻ>/ (mã = bỏ dấu, nối bằng "-");
 *                       trang có dưới 3 bài là noindex. Không gửi khi cập nhật → giữ thẻ cũ; gửi [] → xoá thẻ.
 *   featured_image_alt  mô tả ảnh đại diện (alt), ≤ 200 ký tự. Thiếu → dùng tên bài.
 *                       Không gửi khi cập nhật → giữ mô tả cũ.
 * Chế độ Directus chỉ ghi category (bảng posts chưa có cột thẻ / alt).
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

  const useDirectus = hasDirectusWriteConfig(env);

  try {
    // 1. PING
    if (event === 'ping') {
      return jsonResponse({ ok: true, url: SITE_ORIGIN }, 200);
    }

    // 2. ARTICLE LIST
    if (event === 'article.list') {
      if (useDirectus) {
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
              title: normalizeListTitle(p.title || '', p.slug),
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

      // Chế độ R2-native: gộp bài AEO (có id) + toàn bộ bài cũ tĩnh từ aeo-static-posts.json (id: null)
      const aeoIndex = await r2ReadArticleIndex(env);
      const staticPosts = await loadStaticPostsManifest(env);
      const seenSlugs = new Set();
      const merged = [];

      for (const a of aeoIndex) {
        if (!a?.slug) continue;
        seenSlugs.add(a.slug);
        merged.push({
          id: a.id ?? null,
          slug: a.slug,
          title: normalizeListTitle(a.title || '', a.slug),
          status: a.status || 'draft',
          url: `${SITE_ORIGIN}/blog/${a.slug}`,
          published_at: a.published_at || null,
        });
      }

      for (const s of staticPosts) {
        if (!s?.slug || seenSlugs.has(s.slug)) continue;
        merged.push({
          id: null,
          slug: s.slug,
          title: normalizeListTitle(s.title || '', s.slug),
          status: 'published',
          url: `${SITE_ORIGIN}/blog/${s.slug}`,
          published_at: s.published_at || null,
        });
      }

      return jsonResponse(merged, 200);
    }

    // 3. ARTICLE DELETED (gỡ mềm → archived + 410 Gone, không xoá cứng)
    if (event === 'article.deleted') {
      const aeoId = String(payload.id || '').trim();
      if (!aeoId) {
        return jsonResponse({ message: 'Thiếu mã bài viết (id) cần gỡ.' }, 400);
      }

      if (useDirectus) {
        const existing = await findPostByAeoIdDirectus(env, aeoId, fetchImpl);
        if (!existing) return jsonResponse({ ok: true, status: 'archived' }, 200);
        await directusFetch(env, 'PATCH', `/items/posts/${existing.id}`, { status: 'archived' }, fetchImpl);
        await setGoneMarker(env, existing.slug, aeoId);
        const rebuildPromise = scheduleRebuild(env, ctx, `deleted:${existing.slug}`, fetchImpl);
        if (rebuildPromise) await rebuildPromise;
        return jsonResponse({ url: `${SITE_ORIGIN}/blog/${existing.slug}`, status: 'archived' }, 200);
      }

      // R2-native soft-archive
      const idKey = `${ARTICLE_BY_ID_PREFIX}${safeIdKey(aeoId)}.json`;
      const existing = await r2ReadJson(env, idKey);
      if (!existing) {
        return jsonResponse({ ok: true, status: 'archived' }, 200);
      }
      const archived = {
        ...existing,
        status: 'archived',
        updated_at: new Date().toISOString(),
      };
      await r2WriteJson(env, idKey, archived);
      await r2WriteJson(env, `${ARTICLE_BY_SLUG_PREFIX}${existing.slug}.json`, {
        aeo_id: aeoId,
        slug: existing.slug,
        status: 'archived',
        updated_at: archived.updated_at,
      });
      await r2UpsertArticleIndex(env, archived);
      await setGoneMarker(env, existing.slug, aeoId);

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

      let existingById = null;

      if (useDirectus) {
        existingById = await findPostByAeoIdDirectus(env, aeoId, fetchImpl);
        if (event === 'article.updated' && !existingById) {
          return jsonResponse({ message: 'Không tìm thấy bài viết có mã id này để cập nhật.' }, 404);
        }
        const existingBySlug = await findPostBySlugDirectus(env, slug, fetchImpl);
        if (existingBySlug && (!existingById || String(existingBySlug.id) !== String(existingById.id))) {
          return jsonResponse(
            { message: `Đường dẫn "/blog/${slug}" đã thuộc về bài viết khác, không ghi đè.` },
            409,
          );
        }
      } else {
        existingById = await r2ReadJson(env, `${ARTICLE_BY_ID_PREFIX}${safeIdKey(aeoId)}.json`);
        if (event === 'article.updated' && !existingById) {
          return jsonResponse({ message: 'Không tìm thấy bài viết có mã id này để cập nhật.' }, 404);
        }
        const slugOwner = await r2ReadJson(env, `${ARTICLE_BY_SLUG_PREFIX}${slug}.json`);
        if (slugOwner && String(slugOwner.aeo_id) !== aeoId) {
          return jsonResponse(
            { message: `Đường dẫn "/blog/${slug}" đã thuộc về bài viết khác, không ghi đè.` },
            409,
          );
        }
        // Chống đè slug bài blog cũ tĩnh (Directus)
        const staticPosts = await loadStaticPostsManifest(env);
        if (staticPosts.some((p) => p && p.slug === slug)) {
          return jsonResponse(
            { message: `Đường dẫn "/blog/${slug}" đã thuộc về bài viết có sẵn trên website, không ghi đè.` },
            409,
          );
        }
      }

      // Đồng bộ ảnh đại diện & ảnh trong nội dung HTML về R2 của trường
      let featuredImage = existingById?.featured_image ?? null;
      let featuredImageWidth = existingById?.featured_image_width ?? null;
      let featuredImageHeight = existingById?.featured_image_height ?? null;
      if (payload.header_image_url) {
        const mirroredHeader = await mirrorAeoImage(payload.header_image_url, env, fetchImpl);
        featuredImage = mirroredHeader?.url || null;
        if (mirroredHeader?.width) featuredImageWidth = mirroredHeader.width;
        if (mirroredHeader?.height) featuredImageHeight = mirroredHeader.height;
      }

      const sanitizedHtml = sanitizeAeoHtml(payload.html || '');
      const finalHtml = await mirrorHtmlImages(sanitizedHtml, env, fetchImpl);
      const schemaArr = normalizeSchemaArray(payload.schema);

      const excerpt = typeof payload.excerpt === 'string' ? payload.excerpt.trim() : null;
      const metaTitle = typeof payload.meta_title === 'string' && payload.meta_title.trim() ? payload.meta_title.trim() : title;
      const metaDescription = typeof payload.meta_description === 'string' && payload.meta_description.trim()
        ? payload.meta_description.trim()
        : (excerpt || '');

      const nowIso = new Date().toISOString();
      const publishedAt =
        payload.published_at ||
        payload.publish_at ||
        existingById?.published_at ||
        (status === 'published' ? nowIso : null);
      const updatedAt = payload.updated_at || nowIso;
      // Chuyên mục: AEO gửi mã hợp lệ → dùng; không thì giữ mã AEO gửi lần trước; không nữa thì đoán theo tên bài.
      const catAeo = typeof payload.category === 'string' ? payload.category.trim().toLowerCase() : '';
      let category;
      let categorySource = null;
      if (laDanhMuc(catAeo)) {
        category = catAeo;
        categorySource = 'aeo';
      } else if (existingById?.category_source === 'aeo' && laDanhMuc(existingById.category)) {
        category = existingById.category;
        categorySource = 'aeo';
      } else {
        category = danhMucBai({ title, excerpt });
      }
      const tags = Object.prototype.hasOwnProperty.call(payload, 'tags')
        ? lamSachThe(payload.tags)
        : (Array.isArray(existingById?.tags) ? existingById.tags : []);
      const featuredImageAlt = Object.prototype.hasOwnProperty.call(payload, 'featured_image_alt')
        ? lamSachAlt(payload.featured_image_alt)
        : (existingById?.featured_image_alt ?? null);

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

      if (useDirectus) {
        if (existingById) {
          await directusFetch(env, 'PATCH', `/items/posts/${existingById.id}`, record, fetchImpl);
          if (existingById.slug && existingById.slug !== slug && existingById.status === 'published') {
            await setGoneMarker(env, existingById.slug, aeoId);
          }
        } else {
          await directusFetch(env, 'POST', '/items/posts', record, fetchImpl);
        }
        if (status === 'published') await clearGoneMarker(env, slug);

        const affectsPublicSite = status === 'published' || existingById?.status === 'published';
        if (affectsPublicSite) {
          const rebuildPromise = scheduleRebuild(env, ctx, `${event}:${slug}`, fetchImpl);
          if (rebuildPromise) await rebuildPromise;
        }
      } else {
        const r2Record = {
          ...record,
          ...(categorySource ? { category_source: categorySource } : {}),
          tags,
          featured_image_alt: featuredImageAlt,
          featured_image_width: featuredImageWidth,
          featured_image_height: featuredImageHeight,
          updated_at: updatedAt,
        };
        await r2WriteJson(env, `${ARTICLE_BY_ID_PREFIX}${safeIdKey(aeoId)}.json`, r2Record);
        await r2WriteJson(env, `${ARTICLE_BY_SLUG_PREFIX}${slug}.json`, {
          aeo_id: aeoId,
          slug,
          status,
          updated_at: updatedAt,
        });
        // Nếu đổi slug trên bài đã xuất bản, đánh dấu 410 cho slug cũ
        if (existingById?.slug && existingById.slug !== slug) {
          await r2WriteJson(env, `${ARTICLE_BY_SLUG_PREFIX}${existingById.slug}.json`, {
            aeo_id: aeoId,
            slug: existingById.slug,
            status: 'archived',
            updated_at: updatedAt,
          });
          if (existingById.status === 'published') {
            await setGoneMarker(env, existingById.slug, aeoId);
          }
        }
        await r2UpsertArticleIndex(env, r2Record);
        if (status === 'published') await clearGoneMarker(env, slug);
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
