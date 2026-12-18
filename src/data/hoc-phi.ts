// Học phí và phí ăn — NGUỒN DUY NHẤT cho mọi trang.
//
// Trước 10/12/2026 bảng này nằm thẳng trong src/pages/hoc-phi.astro, nên trang nào muốn
// nhắc tới học phí đều phải chép tay con số — đó là cách các mốc học phí trên site lệch
// nhau. Trang mới cần số thì IMPORT từ đây, đừng chép lại.
//
// tien     = năm học 2026–2027 (nguồn Chính sách SP & DV 2026–2027, CV Major251008)
// tien2728 = năm học 2027–2028 (nguồn Thông báo số 10/2026/TB-VA ngày 12/10/2026)
// MỌI SỐ DẪN XUẤT (tổng, ví dụ, FAQ) tính trên tien = 2026–2027.

export interface MucHocPhi {
  lop: string;
  tien: number;
  tien2728: number;
}

export const HOC_PHI: MucHocPhi[] = [
  { lop: 'Lớp 1', tien: 109_857_000, tien2728: 118_998_000 },
  { lop: 'Lớp 2', tien: 112_957_000, tien2728: 121_998_000 },
  { lop: 'Lớp 3', tien: 116_457_000, tien2728: 125_998_000 },
  { lop: 'Lớp 4', tien: 119_757_000, tien2728: 129_998_000 },
  { lop: 'Lớp 5', tien: 122_557_000, tien2728: 132_998_000 },
  { lop: 'Lớp 6', tien: 125_757_000, tien2728: 135_998_000 },
  { lop: 'Lớp 7', tien: 128_757_000, tien2728: 139_998_000 },
  { lop: 'Lớp 8', tien: 132_757_000, tien2728: 143_998_000 },
  { lop: 'Lớp 9', tien: 136_257_000, tien2728: 147_998_000 },
  { lop: 'Lớp 10', tien: 137_257_000, tien2728: 148_998_000 },
  { lop: 'Lớp 11', tien: 142_557_000, tien2728: 153_998_000 },
  { lop: 'Lớp 12', tien: 164_757_000, tien2728: 177_998_000 },
];

// Phí ăn bán trú, năm học 2026–2027. Chưa có số công bố cho 2027–2028.
export const AN_TIEU_HOC = 19_836_000;
export const AN_TRUNG_HOC_TOI = 36_540_000; // khối 6–11, có ăn tối
export const AN_NOI_TRU_12 = 40_740_000; // lớp 12, nội trú toàn phần

// Nội trú thu khác nhau theo cơ sở — Bình Tân cao hơn Gò Vấp. Trang /noi-tru dùng chung.
export const NOI_TRU_GO_VAP = 2_500_000;
export const NOI_TRU_BINH_TAN = 3_200_000;
export const KIT_MIN = 800_000;
export const KIT_MAX = 2_800_000;

/** Khoảng học phí của một cấp, trả về [thấp nhất, cao nhất] theo năm học chỉ định. */
export function khoangHocPhi(
  lops: string[],
  nam: 'tien' | 'tien2728' = 'tien',
): [number, number] {
  const ds = HOC_PHI.filter((h) => lops.includes(h.lop)).map((h) => h[nam]);
  if (!ds.length) throw new Error('khoangHocPhi: không khớp lớp nào — ' + lops.join(', '));
  return [Math.min(...ds), Math.max(...ds)];
}

export const LOP_TIEU_HOC = ['Lớp 1', 'Lớp 2', 'Lớp 3', 'Lớp 4', 'Lớp 5'];
export const LOP_THCS = ['Lớp 6', 'Lớp 7', 'Lớp 8', 'Lớp 9'];
export const LOP_THPT = ['Lớp 10', 'Lớp 11', 'Lớp 12'];
