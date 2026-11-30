import { describe, it, expect, vi, afterEach } from 'vitest';
import { getFotoowlAlbums, albumDaChup } from './fotoowl';

// Trang /hinh-anh/ từng trắng trơn trên production (30/11/2026) vì API FotoOwl
// không gọi được từ runner GitHub Actions và hàm cũ trả mảng rỗng. Bộ test này
// giữ cho điều đó không tái diễn: hết mạng thì vẫn phải có album từ snapshot.

/** Giả lập API trả về đúng danh sách album trong snapshot (phân trang 100/trang). */
function apiTraVe(soAlbum: number) {
  const nguon = albumDaChup.slice(0, soAlbum).map((a) => ({
    event_id: a.id,
    name: a.name,
    date: a.date,
    link: a.link,
    event_ask_pin: false,
    event_access_key: 'key-test',
    cover_image_info: {},
  }));
  return vi.fn(async (url: string) => {
    if (url.includes('/access_event_list')) {
      const page = Number(new URL(url).searchParams.get('page') || 0);
      return {
        ok: true,
        json: async () => ({ ok: true, data: nguon.slice(page * 100, page * 100 + 100) }),
      } as unknown as Response;
    }
    if (url.includes('/event/image-list')) {
      // Album rỗng (snapshot cũng không có bìa) → UI hiện ô 📷.
      return { ok: true, json: async () => ({ ok: true, data: { image_list: [] } }) } as unknown as Response;
    }
    throw new Error(`test không mong đợi gọi: ${url}`);
  });
}

afterEach(() => vi.unstubAllGlobals());

describe('snapshot album FotoOwl', () => {
  it('có đủ album, mỗi album có tên, link và ảnh bìa', () => {
    expect(albumDaChup.length).toBeGreaterThanOrEqual(150);
    for (const a of albumDaChup) {
      expect(a.name.length).toBeGreaterThan(0);
      expect(a.link).toMatch(/^https:\/\/photos\.truongvietanh\.com\/gallery\/\d+\?access_key=/);
    }
    const coBia = albumDaChup.filter((a) => a.cover).length;
    // Cho phép vài album rỗng không có ảnh bìa (UI hiện ô 📷).
    expect(coBia / albumDaChup.length).toBeGreaterThan(0.95);
  });
});

describe('getFotoowlAlbums', () => {
  it('API bị chặn (như trên GitHub Actions) → vẫn trả album từ snapshot', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('fetch failed');
      })
    );
    const albums = await getFotoowlAlbums();
    expect(albums.length).toBe(albumDaChup.length);
    expect(albums.filter((a) => a.cover).length).toBeGreaterThan(150);
  });

  it('API trả 403 → vẫn trả album từ snapshot', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 403 }) as unknown as Response));
    const albums = await getFotoowlAlbums();
    expect(albums.length).toBe(albumDaChup.length);
  });

  it('API trả thiếu bất thường (dưới nửa snapshot) → dùng snapshot', async () => {
    vi.stubGlobal('fetch', apiTraVe(5));
    const albums = await getFotoowlAlbums();
    expect(albums.length).toBe(albumDaChup.length);
  });

  it('API trả đủ → dùng dữ liệu tươi, ảnh bìa lấy lại từ snapshot (không gọi thêm)', async () => {
    const fetchGia = apiTraVe(albumDaChup.length);
    vi.stubGlobal('fetch', fetchGia);
    const albums = await getFotoowlAlbums();
    expect(albums.length).toBe(albumDaChup.length);
    expect(albums.filter((a) => a.cover).length).toBeGreaterThan(150);
    // Build không được gọi lại image-list cho 159 album như bản cũ: chỉ những
    // album mà snapshot chưa có ảnh bìa mới phải đi lấy.
    const thieuBia = albumDaChup.filter((a) => !a.cover).length;
    const goiImageList = fetchGia.mock.calls.filter(([url]) => String(url).includes('/event/image-list'));
    expect(goiImageList.length).toBeLessThanOrEqual(thieuBia);
  });
});
