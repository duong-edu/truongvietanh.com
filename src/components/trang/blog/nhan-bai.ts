/**
 * Nhãn "cấp học · chủ đề" của một bài ở trang /blog/ (20/12/2026). Mỗi bài chỉ có MỘT chuyên mục
 * (resolveCategory). Nhãn thêm vế còn thiếu, lấy từ chính tên bài:
 *   - chuyên mục là cấp học (mầm non, tiểu học, THCS, THPT) → tìm thêm chủ đề trong tên bài;
 *   - chuyên mục là chủ đề → tìm thêm cấp học, chỉ khi tên bài nêu đúng MỘT cấp học.
 * Không đoán được thì để trống, không gán bừa.
 */
import { doanDanhMuc } from '../../../lib/bai-viet/danh-muc.mjs';

export const CAP_HOC = [
  { ma: 'mam-non', ten: 'Mầm non' },
  { ma: 'tieu-hoc', ten: 'Tiểu học' },
  { ma: 'thcs', ten: 'THCS' },
  { ma: 'thpt', ten: 'THPT' },
];
const LA_CAP = new Set(CAP_HOC.map((c) => c.ma));
export const laCapHoc = (ma: string) => LA_CAP.has(ma);
export const tenCap = (ma: string) => CAP_HOC.find((c) => c.ma === ma)?.ten ?? '';

/** Cụm chữ nêu thẳng một cấp học. "lớp 1" không bắt nhầm "lớp 10". */
const DAU_HIEU_CAP: [string, string][] = [
  ['mam-non', 'mầm non|nhà trẻ|mẫu giáo'],
  ['tieu-hoc', 'tiểu học|cấp 1(?!\\d)|cấp một|lớp [1-5](?![\\d,–-])|lớp một'],
  ['thcs', 'thcs|cấp 2(?!\\d)|cấp hai|lớp [6-9](?![\\d,–-])|dậy thì'],
  ['thpt', 'thpt|cấp 3(?!\\d)|cấp ba|lớp 1[0-2](?!\\d)|lên 10(?!\\d)|vào 10(?!\\d)'],
];

export function nhanBai(tieuDe: string, danhMuc: string): { cap: string; chude: string } {
  const thuong = tieuDe.toLowerCase();
  let cap = '';
  let chude = '';
  if (LA_CAP.has(danhMuc)) {
    cap = danhMuc;
    let bo = tieuDe;
    for (const [, re] of DAU_HIEU_CAP) bo = bo.replace(new RegExp(re, 'gi'), ' ');
    const doan = doanDanhMuc(bo);
    if (doan && !LA_CAP.has(doan)) chude = doan;
  } else {
    chude = danhMuc;
    const co = DAU_HIEU_CAP.filter(([, re]) => new RegExp(re, 'i').test(thuong)).map(([ma]) => ma);
    if (co.length === 1) cap = co[0];
  }
  return { cap, chude };
}
