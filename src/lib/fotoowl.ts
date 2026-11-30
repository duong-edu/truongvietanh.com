// FotoOwl AI — thư viện ảnh sự kiện tại photos.truongvietanh.com
// Lấy danh sách album (event) công khai qua open API, dùng để nhúng vào /hinh-anh/.
// Ảnh vẫn được host trên FotoOwl; trang chỉ hiển thị ảnh bìa + link sang album.
//
// ⚠️ API CHỈ GỌI ĐƯỢC TỪ MẠNG VIỆT NAM. openapi.fotoowl.ai nằm sau Cloudflare và
// chặn IP datacenter, nên runner GitHub Actions gọi không ra dữ liệu. Trước
// 30/11/2026 trang /hinh-anh/ build trên CI ra MẢNG RỖNG → khối "Album Sự Kiện"
// biến mất, trang chỉ còn chữ (lỗi im lặng vì mọi thứ bọc trong try/catch).
// Nay danh sách album được chụp sẵn vào src/data/fotoowl-albums.json và dùng làm
// nguồn dự phòng. Cập nhật snapshot: `node scripts/cap-nhat-album-fotoowl.mjs`
// (chạy trên máy, mạng Việt Nam) rồi commit file JSON.

import snapshot from '../data/fotoowl-albums.json';

const FOTOOWL_DOMAIN = 'photos.truongvietanh.com';
const FOTOOWL_API = 'https://openapi.fotoowl.ai/open';
const FOTOOWL_STORAGE = 'https://storage.fotoowl.ai';
// Không để build treo khi API không trả lời (CI bị chặn thì fail nhanh rồi dùng snapshot).
const TIMEOUT_MS = 12000;
// Số album mới (chưa có trong snapshot) tối đa được đi lấy ảnh bìa trong một lần build.
const TOI_DA_ALBUM_MOI = 24;

export type FotoowlAlbum = {
  id: number;
  name: string;
  date: string | null;
  link: string;        // URL mở album trên FotoOwl (đã kèm access_key)
  cover: string | null; // ảnh bìa (thumbnail)
};

/** Danh sách album đã chụp sẵn — luôn có, không cần mạng. */
export const albumDaChup: FotoowlAlbum[] = (snapshot.album as FotoowlAlbum[]) || [];
/** Ngày chụp snapshot (YYYY-MM-DD). */
export const ngayChupAlbum: string = snapshot.capNhat || '';

function pickCover(ev: any): string | null {
  const c = ev?.cover_image_info ?? {};
  return (
    c.thumbnail_url ||
    c.path_dict?.thumbnail_url ||
    c.med_url ||
    c.path_dict?.med_url ||
    c.img_url ||
    c.path_dict?.img_url ||
    null
  );
}

function layJson(url: string): Promise<any> {
  return fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) }).then((res) =>
    res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))
  );
}

// Album thiếu ảnh bìa: lấy tấm ảnh đầu tiên bên trong album làm bìa.
async function fetchFirstImageCover(eventId: number, accessKey: string | null | undefined): Promise<string | null> {
  if (!accessKey) return null;
  try {
    const url = `${FOTOOWL_API}/event/image-list?event_id=${eventId}&page=0&page_size=1&order_by=2&order_asc=true&direct=true&access_key=${accessKey}&team_view=false`;
    const json = await layJson(url);
    const img = (json?.data?.image_list || [])[0];
    const path: string | undefined = img?.med_path || img?.low_path || img?.raw_path;
    if (!path) return null;
    return `${FOTOOWL_STORAGE}/cdn-cgi/image/height=480,quality=80,format=auto/${encodeURI(path)}`;
  } catch {
    return null;
  }
}

/** Gọi API lấy danh sách album. Trả [] nếu API không gọi được (CI bị chặn). */
async function layDanhSachTuApi(): Promise<any[]> {
  const all: any[] = [];
  try {
    // API trả tối đa 100/trang; gom hết các trang (hiện ~159 album).
    for (let page = 0; page < 12; page++) {
      const url = `${FOTOOWL_API}/access_event_list?domain_url=${FOTOOWL_DOMAIN}&page=${page}&page_size=100&sort_type=3`;
      const json = await layJson(url);
      const list: any[] = Array.isArray(json?.data) ? json.data : [];
      if (list.length === 0) break;
      all.push(...list);
      if (list.length < 100) break;
    }
  } catch {
    // Trả về những trang đã lấy được (thường là rỗng khi bị chặn ngay trang đầu).
  }
  return all;
}

export async function getFotoowlAlbums(): Promise<FotoowlAlbum[]> {
  const thoApi = await layDanhSachTuApi();

  const tuoi = thoApi
    // chỉ album công khai, không hỏi PIN
    .filter((ev) => !ev.event_ask_pin && ev.link && (ev.name || '').trim())
    .map((ev) => ({
      id: ev.event_id as number,
      name: (ev.name || '').trim(),
      date: ev.date || null,
      link: ev.link as string,
      cover: null as string | null,
      fallbackCover: pickCover(ev), // cover_image_info (nhiều cái 404 nên chỉ dùng dự phòng)
      accessKey: (ev.event_access_key as string) || null,
    }));

  // API không gọi được, hoặc trả thiếu bất thường (dưới một nửa snapshot) → dùng
  // bản chụp. Thà hiện album cũ còn hơn để trang trắng như trước 30/11/2026.
  if (tuoi.length === 0 || tuoi.length * 2 < albumDaChup.length) {
    if (albumDaChup.length > 0) {
      console.warn(
        `[fotoowl] API trả ${tuoi.length} album (snapshot có ${albumDaChup.length}) → dùng src/data/fotoowl-albums.json (chụp ${ngayChupAlbum}).`
      );
      return albumDaChup;
    }
    return [];
  }

  // Ảnh bìa: ưu tiên lấy lại từ snapshot (đã kiểm tải được) để build không phải
  // gọi thêm ~159 request. Album mới thì đi lấy tấm đầu trong album.
  const biaDaChup = new Map(albumDaChup.map((a) => [a.id, a.cover]));
  const moi = tuoi.filter((a) => !biaDaChup.get(a.id)).slice(0, TOI_DA_ALBUM_MOI);

  const CONCURRENCY = 8;
  for (let i = 0; i < moi.length; i += CONCURRENCY) {
    const batch = moi.slice(i, i + CONCURRENCY);
    await Promise.all(
      batch.map(async (a) => {
        a.cover = (await fetchFirstImageCover(a.id, a.accessKey)) || a.fallbackCover;
      })
    );
  }

  return tuoi.map(({ accessKey, fallbackCover, ...rest }) => ({
    ...rest,
    cover: rest.cover || biaDaChup.get(rest.id) || fallbackCover || null,
  }));
}
