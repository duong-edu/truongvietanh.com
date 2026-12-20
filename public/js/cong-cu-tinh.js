// Phép tính của các công cụ ở /cong-cu/ (ES module, dùng chung cho trình duyệt và test).

export const so = (v) => {
  const n = Number(String(v ?? '').trim().replace(',', '.'));
  return String(v ?? '').trim() === '' || !Number.isFinite(n) ? null : n;
};
const lamTron = (n, chu = 1) => Math.round((n + Number.EPSILON) * 10 ** chu) / 10 ** chu;
const diemHopLe = (n) => n != null && n >= 0 && n <= 10;

/** Tuổi vào lớp 1 là 6, tính theo năm: năm vào học = năm sinh + 6 (lớp 6: +11, lớp 10: +15). */
export function mocVaoLop(namSinh) {
  const y = so(namSinh);
  if (y == null || !Number.isInteger(y) || y < 2005 || y > 2035) return null;
  return [
    { lop: 'Vào lớp 1', nam: y + 6 },
    { lop: 'Vào lớp 6', nam: y + 11 },
    { lop: 'Vào lớp 10', nam: y + 15 },
    { lop: 'Vào lớp 12', nam: y + 17 },
  ];
}

/** Thông tư 22/2021: (tổng thường xuyên + 2 x giữa kỳ + 3 x cuối kỳ) / (số điểm thường xuyên + 5). */
export function diemHocKy(thuongXuyen, giuaKy, cuoiKy) {
  const tx = String(thuongXuyen ?? '').split(/[;\s]+|,(?=\s)/).map((s) => s.trim()).filter(Boolean).map(so);
  const gk = so(giuaKy);
  const ck = so(cuoiKy);
  if (!tx.length || !tx.every(diemHopLe) || !diemHopLe(gk) || !diemHopLe(ck)) return null;
  return lamTron((tx.reduce((a, b) => a + b, 0) + 2 * gk + 3 * ck) / (tx.length + 5));
}

/** Cả năm = (học kỳ 1 + 2 x học kỳ 2) / 3. */
export function diemCaNam(hk1, hk2) {
  const a = so(hk1);
  const b = so(hk2);
  return diemHopLe(a) && diemHopLe(b) ? lamTron((a + 2 * b) / 3) : null;
}

/** TP.HCM: Toán + Văn + Ngoại ngữ, hệ số 1, cộng điểm ưu tiên. */
export function diemLop10(toan, van, anh, uuTien) {
  const d = [toan, van, anh].map(so);
  const u = so(uuTien) ?? 0;
  if (!d.every(diemHopLe) || u < 0 || u > 5) return null;
  return lamTron(d[0] + d[1] + d[2] + u, 2);
}

/** Cộng chi phí một năm và nhiều năm. Các ô tiền tính bằng đồng. */
export function chiPhiNamHoc({ hocPhi, an, xe, soThang, khac, soNam, tang }) {
  const tien = (v) => Math.max(0, so(v) ?? 0);
  const thang = Math.min(12, Math.max(1, so(soThang) ?? 9));
  const mot = (tien(hocPhi) + tien(an) + tien(xe)) * thang + tien(khac);
  if (mot <= 0) return null;
  const nam = Math.min(12, Math.max(1, Math.round(so(soNam) ?? 1)));
  const k = 1 + Math.min(30, Math.max(0, so(tang) ?? 0)) / 100;
  let tong = 0;
  for (let i = 0; i < nam; i++) tong += mot * k ** i;
  return { motNam: Math.round(mot), moiThang: Math.round(mot / 12), nam, tong: Math.round(tong) };
}

/** Một câu cửu chương: bang 2..9, 0 là trộn. rnd cho phép test đưa số cố định. */
export function cauCuuChuong(bang, rnd = Math.random) {
  const b = Number(bang);
  const a = b >= 2 && b <= 9 ? b : 2 + Math.floor(rnd() * 8);
  const c = 1 + Math.floor(rnd() * 10);
  return { a, b: c, dap: a * c };
}

/** Còn bao nhiêu ngày tới ngày thi (tính theo ngày lịch) và mỗi tuần cần ôn mấy bài. */
export function demNguoc(ngayThi, soBai, homNay = new Date()) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(ngayThi ?? ''));
  if (!m) return null;
  const dich = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const nay = Date.UTC(homNay.getFullYear(), homNay.getMonth(), homNay.getDate());
  const ngay = Math.round((dich - nay) / 86400000);
  if (ngay < 0) return null;
  const n = so(soBai);
  // Còn từ 3 tuần trở lên thì chừa tuần cuối để làm đề.
  const tuanOn = Math.max(1, ngay >= 21 ? Math.floor(ngay / 7) - 1 : Math.ceil(ngay / 7));
  return { ngay, tuan: Math.floor(ngay / 7), le: ngay % 7, moiTuan: n && n > 0 ? Math.ceil(n / tuanOn) : null };
}

export const mmss = (giay) =>
  `${String(Math.floor(giay / 60)).padStart(2, '0')}:${String(Math.floor(giay % 60)).padStart(2, '0')}`;

export const dong = (n) => `${Math.round(n).toLocaleString('vi-VN')} đồng`;
