/**
 * Chủ đề ảnh của /hinh-anh/ (20/12/2026): gom album FotoOwl theo từ khóa trong tên gốc (bỏ dấu, so trọn từ).
 * Một album có thể thuộc nhiều chủ đề, album không khớp chủ đề nào vẫn nằm trong kho (chỉ không có nhãn).
 * Dùng chung cho 5 ô "Xem ảnh theo chủ đề" (đếm số album) và bộ lọc chủ đề trong kho album (KhoAlbum.astro).
 */
export type ChuDe = { ma: string; ten: string; tu: string[] };

export const CHU_DE: ChuDe[] = [
  {
    ma: 'khai-giang',
    ten: 'Khai giảng',
    tu: ['khai giang', 'chao mung lop 1', 'chao don'],
  },
  {
    ma: 'da-ngoai',
    ten: 'Dã ngoại, trải nghiệm',
    tu: ['da ngoai', 'trai nghiem', 'glamping', 'kham pha', 'workshop', 'water park', 'khoa he', 'lion camp', 'hon bo dap', 'van gogh', 'pizza lab'],
  },
  {
    ma: 'le-hoi',
    ten: 'Lễ hội, sự kiện',
    tu: [
      'trung thu', 'halloween', 'hoi xuan', 'hoi sach', 'giang sinh', 'nha giao', 'phu nu', 'tri an', 'tong ket', 'truong thanh',
      'graduation', 'le truyen thong', 'ngay hoi', 'phien cho', 'giao luu', 'game of thrones', 'backrooms', 'thien nguyen', 'ky yeu',
      'alumni', 'tang qua', 'lam qua', 'hop phu huynh', 'khai truong', 'ra mat', 'ghe tham',
    ],
  },
  {
    ma: 'the-thao',
    ten: 'Thể thao',
    tu: ['olympic', 'bong da', 'running', 'cuoc dua', 'giai chay', 'bjj', 'gymkids', 'go kids', 'boi', 'hoc vo', 'the thao'],
  },
  {
    ma: 'trong-lop',
    ten: 'Trong lớp học',
    tu: [
      'steam', 'steame', 'tiet hoc', 'lop hoc', 'hang ngay', 'moi ngay', 'tiet lam thay', 'contest', 'hung bien', 'tieng anh', 'scabble',
      'scrabble', 'test hoc sinh', 'cam tinh doan', 'giao duc gioi tinh', 'huong nghiep', 'phong van du khach', 'tam ly hoc duong',
      'tien tieu hoc', 'moi truong nhin', 'lon len cung sach', 'con duong hanh phuc', 'hinh anh dep', 'phong chong', 'tuyen truyen',
    ],
  },
];

export const boDau = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/\s+/g, ' ').trim();

const MAU = CHU_DE.map((c) => ({
  ma: c.ma,
  re: new RegExp(`(?:^|[^a-z0-9])(?:${c.tu.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?:[^a-z0-9]|$)`),
}));

/** Mã các chủ đề mà một album thuộc về, theo tên gốc của album.
 *  Album "Foundation ..." không kèm hoạt động nào khác là tuần đón học sinh đầu năm: xếp vào Khai giảng. */
export function chuDeCua(tenGoc: string): string[] {
  const s = boDau(tenGoc);
  const ra = MAU.filter((m) => m.re.test(s)).map((m) => m.ma);
  return ra.length === 0 && /fou?n?dation/.test(s) ? ['khai-giang'] : ra;
}

/** Số album của từng chủ đề. */
export function demChuDe(ten: string[]): Record<string, number> {
  const dem: Record<string, number> = Object.fromEntries(CHU_DE.map((c) => [c.ma, 0]));
  for (const t of ten) for (const ma of chuDeCua(t)) dem[ma]++;
  return dem;
}
