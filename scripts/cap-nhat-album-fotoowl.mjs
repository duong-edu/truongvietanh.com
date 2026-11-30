#!/usr/bin/env node
/**
 * Chụp lại danh sách album FotoOwl (photos.truongvietanh.com) vào
 * `src/data/fotoowl-albums.json`, để trang /hinh-anh/ dựng được mà KHÔNG phụ
 * thuộc việc gọi API lúc build.
 *
 *   node scripts/cap-nhat-album-fotoowl.mjs
 *
 * VÌ SAO CẦN: openapi.fotoowl.ai nằm sau Cloudflare. Gọi từ máy ở Việt Nam thì
 * được, nhưng runner GitHub Actions (IP datacenter) bị chặn → `getFotoowlAlbums()`
 * trả mảng rỗng → khối "Album Sự Kiện" biến mất khỏi /hinh-anh/ (đã xảy ra trên
 * production, phát hiện 30/11/2026). Snapshot này là nguồn dự phòng luôn có sẵn.
 *
 * CHẠY KHI NÀO: có album mới trên photos.truongvietanh.com (hoặc định kỳ).
 * Chạy TRÊN MÁY (mạng Việt Nam), rồi commit file JSON.
 */
import fs from 'node:fs';
import path from 'node:path';

const FOTOOWL_DOMAIN = 'photos.truongvietanh.com';
const FOTOOWL_API = 'https://openapi.fotoowl.ai/open';
const FOTOOWL_STORAGE = 'https://storage.fotoowl.ai';
const RA = path.join(process.cwd(), 'src/data/fotoowl-albums.json');

const anhBia = (duongDan) =>
  `${FOTOOWL_STORAGE}/cdn-cgi/image/height=480,quality=80,format=auto/${encodeURI(duongDan)}`;

async function lay(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} — ${url}`);
  return res.json();
}

// Gọi hàm `viec` cho từng phần tử, mỗi lần tối đa `songSong` request.
async function theoLo(ds, songSong, viec) {
  for (let i = 0; i < ds.length; i += songSong) {
    await Promise.all(ds.slice(i, i + songSong).map(viec));
  }
}

async function anhSong(url) {
  if (!url) return false;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
    if (!res.ok) return false;
    await res.arrayBuffer();
    return (res.headers.get('content-type') || '').startsWith('image/');
  } catch {
    return false;
  }
}

// 1. Danh sách album công khai
const tatCa = [];
for (let page = 0; page < 12; page++) {
  const json = await lay(
    `${FOTOOWL_API}/access_event_list?domain_url=${FOTOOWL_DOMAIN}&page=${page}&page_size=100&sort_type=3`
  );
  const list = Array.isArray(json?.data) ? json.data : [];
  if (list.length === 0) break;
  tatCa.push(...list);
  if (list.length < 100) break;
}

const album = tatCa
  .filter((ev) => !ev.event_ask_pin && ev.link && (ev.name || '').trim())
  .map((ev) => {
    const c = ev.cover_image_info || {};
    return {
      id: ev.event_id,
      name: ev.name.trim(),
      date: ev.date || null,
      link: ev.link,
      cover: null,
      // cover_image_info của FotoOwl nhiều cái 404 → chỉ dùng dự phòng
      _duPhong: c.thumbnail_url || c.path_dict?.thumbnail_url || c.med_url || c.img_url || null,
      _key: ev.event_access_key || null,
    };
  });

console.log(`API trả ${tatCa.length} album, công khai và có tên: ${album.length}`);

// 2. Ảnh bìa = tấm đầu tiên TRONG album (bền hơn cover_image_info)
await theoLo(album, 8, async (a) => {
  if (!a._key) return;
  try {
    const json = await lay(
      `${FOTOOWL_API}/event/image-list?event_id=${a.id}&page=0&page_size=1&order_by=2&order_asc=true&direct=true&access_key=${a._key}&team_view=false`
    );
    const img = (json?.data?.image_list || [])[0];
    const duongDan = img?.med_path || img?.low_path || img?.raw_path;
    if (duongDan) a.cover = anhBia(duongDan);
  } catch (e) {
    console.log(`  ! ${a.name}: ${e.message}`);
  }
});

// 3. Kiểm từng ảnh bìa có tải được không, không thì dùng cover_image_info
let dungDuPhong = 0;
let khongCoBia = 0;
await theoLo(album, 10, async (a) => {
  if (await anhSong(a.cover)) return;
  if (await anhSong(a._duPhong)) {
    a.cover = a._duPhong;
    dungDuPhong++;
    return;
  }
  a.cover = null;
  khongCoBia++;
  console.log(`  ! không có ảnh bìa: ${a.name}`);
});

const sach = album.map(({ _duPhong, _key, ...giu }) => giu);
fs.writeFileSync(
  RA,
  JSON.stringify({ capNhat: new Date().toISOString().slice(0, 10), album: sach }, null, 1) + '\n',
  'utf8'
);

console.log(
  `\nĐã ghi ${sach.length} album vào ${path.relative(process.cwd(), RA)}` +
    `\n  ảnh bìa lấy từ trong album: ${sach.length - dungDuPhong - khongCoBia}` +
    `\n  phải dùng cover_image_info: ${dungDuPhong}` +
    `\n  không có ảnh bìa (hiện 📷): ${khongCoBia}`
);
