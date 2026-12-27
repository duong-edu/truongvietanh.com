// Các ô "Con sắp vào lớp mấy?" (DangKyCon), kèm học phí của đúng lớp đó để khách thấy trước khi để lại số.
// Số lấy từ hoc-phi.ts, không chép tay. Mầm non chưa có trong bảng nên không hiện số.
import { HOC_PHI } from './hoc-phi';

export const dong = (n: number) => `${n.toLocaleString('vi-VN')} đ`;

export const LOP_CHON: { v: string; ten: string; doc?: string; gia?: [string, string][] }[] = [
  { v: 'mam-non', ten: 'Mầm non' },
  ...HOC_PHI.map((h, i) => ({
    v: `lop-${i + 1}`,
    ten: String(i + 1),
    doc: h.lop,
    gia: [
      ['Năm học 2026–2027', dong(h.tien)],
      ['Năm học 2027–2028', dong(h.tien2728)],
    ] as [string, string][],
  })),
];
