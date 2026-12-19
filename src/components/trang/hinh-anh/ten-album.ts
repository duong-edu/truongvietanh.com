/**
 * Làm gọn tên album FotoOwl để hiện trên /hinh-anh/ (tên gốc trên photos.truongvietanh.com giữ nguyên).
 *   - Mã cơ sở VAGV, VABT thành nhãn riêng "Gò Vấp", "Bình Tân" (hiện cạnh ngày); VAPN bỏ, không gắn nhãn
 *     (Phú Nhuận không thuộc 2 cơ sở chính thức trong school-facts.ts); VAMN, "MN Việt Anh" thành "Mầm non Việt Anh".
 *   - Mã ngày ở đầu và ngày đủ năm ở cuối tên bỏ đi, vì ngày đã hiện riêng.
 *   - Đoạn viết HOA toàn bộ về viết hoa đầu câu, giữ từ viết tắt (STEM, IELTS, THCS…) và tên riêng (Việt Anh, Gò Vấp…).
 *   - "TiH" thành "Tiểu học"; sửa 2 lỗi gõ có sẵn trong tên ("Foudation", "Gò Gấp").
 */
const NHAN_CO_SO: Record<string, string> = { VAGV: 'Gò Vấp', VABT: 'Bình Tân' };

const VIET_TAT = new Set([
  'AI', 'BJJ', 'CLB', 'CNCH', 'ECO', 'EXP', 'IELTS', 'MGIS', 'MN', 'PCCC', 'PCT', 'SAM', 'S.A.M', 'SM',
  'STEM', 'STEAM', 'STEAME', 'THCS', 'THPT', 'TIH', 'TiH', 'TIM', 'TP.HCM',
]);

const TEN_RIENG: [RegExp, string][] = (
  [
    ['việt anh', 'Việt Anh'],
    ['việt nam', 'Việt Nam'],
    ['gò vấp', 'Gò Vấp'],
    ['bình tân', 'Bình Tân'],
    ['singapore', 'Singapore'],
    ['olympic', 'Olympic'],
    ['van gogh', 'Van Gogh'],
    ['pizza lab', 'Pizza Lab'],
    ['tim exp', 'TIM EXP'],
    ['lion camp', 'Lion Camp'],
  ] as const
).map(([a, b]) => [new RegExp(`(?<!\\p{L})${a}(?!\\p{L})`, 'giu'), b]);

const chuCai = (w: string) => w.replace(/[^\p{L}]/gu, '');
const laVietTat = (w: string) => VIET_TAT.has(w.replace(/[,.:;!?"()]+$/u, ''));
const laHoa = (w: string) => {
  const c = chuCai(w);
  return c.length >= 2 && c === c.toUpperCase() && c !== c.toLowerCase();
};
const hoaChuDau = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);

/** Một đoạn (giữa các dấu " - ", " | "): viết HOA toàn bộ thì về viết hoa đầu câu; từ HOA lẻ (OLYMPIC) thì viết hoa chữ đầu. */
function chuanHoaDoan(doan: string): string {
  const tu = doan.split(' ');
  const xet = tu.filter((w) => chuCai(w).length >= 2 && !laVietTat(w));
  const toanHoa = xet.length > 0 && xet.every(laHoa) && (xet.length >= 2 || chuCai(xet[0]).length >= 4);
  if (toanHoa) {
    const thuong = tu.map((w) => (laVietTat(w) ? w : w.toLowerCase())).join(' ');
    return /^\p{L}/u.test(thuong) ? hoaChuDau(thuong) : thuong;
  }
  return tu.map((w) => (laHoa(w) && !laVietTat(w) && chuCai(w).length >= 4 ? hoaChuDau(w.toLowerCase()) : w)).join(' ');
}

export function lamTenAlbum(goc: string): { ten: string; coSo: string } {
  let s = goc.normalize('NFC').replace(/\s+/g, ' ').trim();
  s = s.replace(/^G?\d{6,8}\s*-\s*/, '').replace(/^\d{4}-\d{2}-\d{2}\s+/, '');
  s = s.replace(/\s*[-–|]?\s*(?:\d{4}-\d{2}-\d{2}|\d{1,2}[/-]\d{1,2}[/-]\d{4})$/, '');

  let coSo = '';
  let mamNon = false;
  const boMa = (doan: string) =>
    doan.replace(/(?<![\p{L}\d])(VAGV|VABT|VAPN|VAMN)(?![\p{L}\d])/gu, (ma) => {
      if (NHAN_CO_SO[ma] && !coSo) coSo = NHAN_CO_SO[ma];
      if (ma === 'VAMN') mamNon = true;
      return ' ';
    });

  /* Tách đoạn trước rồi mới bỏ mã: đoạn chỉ có mã thành rỗng, bỏ luôn dấu ngăn đứng trước nó */
  const phan = s.split(/(\s+[-–]\s+|\s*\|\s*)/);
  let ra = '';
  for (let i = 0; i < phan.length; i += 2) {
    const doan = boMa(phan[i]).replace(/\s+/g, ' ').trim();
    if (!doan) continue;
    if (ra) ra += phan[i - 1].includes('|') ? ' | ' : ' - ';
    ra += chuanHoaDoan(doan);
  }

  for (const [re, dung] of TEN_RIENG) ra = ra.replace(re, dung);
  ra = ra
    .replace(/(?<!\p{L})(?:TiH|TIH)(?!\p{L})/gu, 'Tiểu học')
    .replace(/(?<!\p{L})foudation(?!\p{L})/giu, 'Foundation')
    .replace(/Gò Gấp/g, 'Gò Vấp')
    .replace(/^MN Việt Anh(?!\p{L})/u, 'Mầm non Việt Anh');
  if (mamNon && !/mầm non/iu.test(ra)) ra = `Mầm non Việt Anh - ${ra}`;
  if (/^\p{Ll}/u.test(ra)) ra = hoaChuDau(ra);
  if (ra.length > 80) ra = `${ra.slice(0, ra.lastIndexOf(' ', 78))}…`;
  if (!ra) ra = goc.trim();

  if (coSo && ra.includes(coSo)) coSo = '';
  return { ten: ra, coSo };
}
