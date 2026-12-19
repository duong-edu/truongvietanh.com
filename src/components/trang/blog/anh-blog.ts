/**
 * Ảnh minh hoạ cho thẻ bài ở trang /blog/ (20/12/2026). Phần lớn bài trong CMS chưa có ảnh riêng, nên thẻ nào
 * thiếu ảnh thì lấy một ảnh thật của trường hợp với cấp học hoặc chủ đề của bài. Luật chọn: trong 12 thẻ liền nhau
 * (một lượt "Xem thêm") không có hai thẻ trùng ảnh, ảnh hợp chủ đề được ưu tiên, ảnh lâu chưa dùng được chọn trước.
 * Dùng cả lúc dựng trang lẫn trên trình duyệt (khi lọc, tìm) nên chỉ là JS thuần: không DOM, không fs.
 */
export type AnhBlog = { src: string; srcset?: string; w: number; h: number };

const CDN = 'https://media.truongvietanh.com/images/';
/** Ảnh trong public/images/tin-tuc có hai cỡ 560 và 1000 (cùng bộ ảnh khối "Tin tức theo tuổi" ở trang chủ). */
const tinTuc = (ten: string): AnhBlog => ({
  src: `/images/tin-tuc/${ten}-560.webp`,
  srcset: `/images/tin-tuc/${ten}-560.webp 560w, /images/tin-tuc/${ten}-1000.webp 1000w`,
  w: 1000,
  h: 660,
});
const haiCo = (goc: string, nho: number, lon: number, w: number, h: number): AnhBlog => ({
  src: `${goc}-${nho}.webp`,
  srcset: `${goc}-${nho}.webp ${nho}w, ${goc}-${lon}.webp ${lon}w`,
  w,
  h,
});

/** Kho ảnh. Không có 4 ảnh của khối "Ba mẹ thường xem tiếp" cuối trang blog (src/data/menu-xem-tiep.ts). */
export const KHO_ANH: Record<string, AnhBlog> = {
  'mn-vong-tron': tinTuc('3-4'),
  'mn-ban-tay': tinTuc('1-2'),
  'mn-thu-cong': tinTuc('5'),
  'mn-san-choi': haiCo('/images/co-so/mam-non', 640, 1120, 1120, 694),
  'th-ten-lua': tinTuc('6'),
  'th-gio-tay': { src: `${CDN}vui-ve-10.webp`, w: 1200, h: 800 },
  'th-poster': { src: `${CDN}vui-ve-06.webp`, w: 1200, h: 800 },
  'th-mo-hinh-nha': { src: '/images/steame/mo-hinh-nha-va-xe-800.webp', w: 800, h: 533 },
  'th-mo-hinh-cong-vien': { src: '/images/steame/mo-hinh-co-the-cong-vien-800.webp', w: 800, h: 533 },
  'th-mo-hinh-pho': { src: '/images/steame/mo-hinh-khu-pho-800.webp', w: 800, h: 533 },
  'th-che-tao': { src: '/images/steame/lop-hoc-che-tao-800.webp', w: 800, h: 533 },
  'cs-lop': haiCo('/images/cap-hoc/thcs', 480, 960, 960, 720),
  'cs-doc-sach': tinTuc('11'),
  'cs-clil': tinTuc('12-13'),
  'cs-mo-hinh': { src: `${CDN}du-an-04.webp`, w: 1200, h: 800 },
  'pt-singapore': tinTuc('16-17'),
  'pt-thu-vien': tinTuc('14'),
  'pt-tot-nghiep': haiCo('/images/cap-hoc/thpt', 480, 960, 960, 720),
  'pt-thay-tro': { src: `${CDN}giao-vien-15.webp`, w: 1200, h: 800 },
  'pt-nhom': { src: `${CDN}giao-vien-30.webp`, w: 1200, h: 800 },
  'pt-sach': { src: `${CDN}vui-ve-03.webp`, w: 1200, h: 800 },
  'ta-hung-bien': tinTuc('15'),
  'ta-thuyet-trinh': { src: `${CDN}thuyet-trinh-13.webp`, w: 1200, h: 800 },
  'ts-binh-tan': haiCo('/images/co-so/binh-tan', 640, 1120, 1120, 694),
  'ts-phu-huynh': { src: `${CDN}phu-huynh-05.webp`, w: 1200, h: 800 },
  'ts-tu-van': { src: `${CDN}phu-huynh-04.webp`, w: 1200, h: 801 },
  'ai-hoc-sinh': { src: '/images/chinh-sach-ai/hoc-sinh-dung-ai-co-giao-vien-kem.webp', w: 1200, h: 675 },
  'ai-giao-vien': { src: '/images/chinh-sach-ai/tap-huan-giao-vien-ai-soan-de-kiem-tra.webp', w: 1200, h: 675 },
  'gd-ban-go': { src: '/images/nguyen-tac/2-ban-go-1100.webp', w: 1100, h: 733 },
  'gd-thu-vien': { src: '/images/blog/dear-thu-vien-truong-viet-anh.webp', w: 1200, h: 800 },
  'ph-me-con': { src: `${CDN}phu-huynh-01.webp`, w: 1200, h: 800 },
  'ph-dap-tay': { src: `${CDN}phu-huynh-03.webp`, w: 1200, h: 800 },
  'ph-workshop': { src: '/images/tam-ly-hoc-duong/clb-tam-ly-workshop-me-and-we.webp', w: 1200, h: 800 },
  'ph-clb-tam-ly': { src: '/images/tam-ly-hoc-duong/clb-tam-ly-anh-nhom.webp', w: 1200, h: 800 },
  'tt-khai-giang': { src: '/images/nguyen-tac/6-khai-giang-1100.webp', w: 1100, h: 733 },
};

/** Ảnh hợp với từng cấp học / chủ đề (mã chuyên mục ở src/lib/bai-viet/danh-muc.mjs); "chung" dùng khi hết. */
export const NHOM_ANH: Record<string, string[]> = {
  'mam-non': ['mn-vong-tron', 'mn-ban-tay', 'mn-thu-cong', 'mn-san-choi'],
  'tieu-hoc': ['th-ten-lua', 'th-gio-tay', 'th-mo-hinh-nha', 'th-poster', 'th-che-tao', 'th-mo-hinh-cong-vien'],
  thcs: ['cs-lop', 'cs-doc-sach', 'cs-clil', 'cs-mo-hinh'],
  thpt: ['pt-singapore', 'pt-thu-vien', 'pt-tot-nghiep', 'pt-thay-tro', 'pt-nhom', 'pt-sach'],
  'tuyen-sinh': ['ts-binh-tan', 'ts-phu-huynh', 'ts-tu-van'],
  'noi-tru': ['pt-sach', 'pt-thu-vien', 'cs-lop'],
  'tieng-anh': ['pt-singapore', 'ta-hung-bien', 'cs-clil', 'ta-thuyet-trinh', 'pt-nhom'],
  'ai-cong-nghe': ['ai-hoc-sinh', 'ai-giao-vien', 'th-che-tao'],
  'giao-duc': ['gd-ban-go', 'gd-thu-vien', 'th-mo-hinh-pho', 'cs-doc-sach'],
  'phu-huynh': ['ph-dap-tay', 'ph-workshop', 'ph-clb-tam-ly', 'ph-me-con'],
  'tin-tuc': ['tt-khai-giang', 'th-poster', 'pt-tot-nghiep'],
  chung: [
    'gd-ban-go', 'th-mo-hinh-cong-vien', 'pt-thu-vien', 'th-ten-lua', 'cs-lop', 'ta-hung-bien',
    'th-mo-hinh-nha', 'gd-thu-vien', 'th-mo-hinh-pho', 'ts-binh-tan', 'cs-doc-sach', 'mn-san-choi',
  ],
};

/** Hết ảnh đúng nhóm thì mượn nhóm gần nhất (bài du học mượn ảnh học sinh lớn, không mượn ảnh mầm non). */
const NHOM_GAN: Record<string, string[]> = {
  'mam-non': ['tieu-hoc'],
  'tieu-hoc': ['mam-non', 'giao-duc'],
  thcs: ['thpt', 'giao-duc'],
  thpt: ['thcs', 'tieng-anh'],
  'tuyen-sinh': ['phu-huynh'],
  'noi-tru': ['thpt', 'thcs'],
  'tieng-anh': ['thpt', 'thcs'],
  'ai-cong-nghe': ['thcs', 'tieu-hoc'],
  'giao-duc': ['thcs', 'tieu-hoc'],
  'phu-huynh': ['tuyen-sinh', 'giao-duc'],
  'tin-tuc': ['tieu-hoc', 'thpt'],
};

export type TheCanAnh = { cap?: string; chude?: string; rieng?: boolean };

/**
 * Gán ảnh cho cả danh sách thẻ theo đúng thứ tự hiện. Trả về mã ảnh cho từng thẻ (null = thẻ có ảnh riêng).
 * `cam`: ảnh đã dùng ở chỗ khác trên trang (bài nổi bật, khối chủ đề), không đưa vào lưới.
 */
export function ganAnh(ds: TheCanAnh[], cam: string[] = [], cua = 12): (string | null)[] {
  const camSet = new Set(cam);
  const daGan: string[] = [];
  const lanCuoi = new Map<string, number>();
  const cu = (id: string) => lanCuoi.get(id) ?? -1;
  const anhCua = (nhom: string[]) => nhom.flatMap((n) => NHOM_ANH[n] ?? []);
  const chonTrong = (ung: string[], gan: Set<string>) =>
    ung.filter((id) => !gan.has(id)).reduce<string | null>((a, b) => (a === null || cu(b) < cu(a) ? b : a), null);

  return ds.map((t) => {
    if (t.rieng) return null;
    const goc = [t.cap, t.chude].filter((x): x is string => !!x);
    const tang: string[][] = [];
    const daCo = new Set<string>(camSet);
    for (const nhom of [anhCua(goc), anhCua(goc.flatMap((g) => NHOM_GAN[g] ?? [])), NHOM_ANH.chung]) {
      const moi = [...new Set(nhom)].filter((id) => !daCo.has(id));
      moi.forEach((id) => daCo.add(id));
      tang.push(moi);
    }
    const gan = new Set(daGan.slice(-(cua - 1)));
    let id: string | null = null;
    for (const ung of tang) if (!id) id = chonTrong(ung, gan);
    id ??= chonTrong(tang.flat(), new Set()) ?? 'gd-ban-go';
    daGan.push(id);
    lanCuoi.set(id, daGan.length);
    return id;
  });
}

/** Chữ thường, bỏ dấu tiếng Việt (đ → d) để tìm "hoc phi" vẫn ra "học phí". */
export const boDau = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
