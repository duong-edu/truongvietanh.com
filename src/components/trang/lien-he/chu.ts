/**
 * Giữ các cụm không bị ngắt dòng giữa chừng trên trang Liên hệ: số điện thoại, "Thứ 2 – Thứ 7", khung giờ
 * "07:00 – 19:00", khoảng số "15–30 phút". Dấu cách thành dấu cách không ngắt (U+00A0); sau gạch nối chèn ký tự
 * nối từ (U+2060) vì trình duyệt vẫn được ngắt ngay sau dấu gạch. Chỉ dùng cho chữ hiển thị; dữ liệu cho máy tìm
 * kiếm (JSON-LD) giữ chữ gốc.
 */
const GACH = '\u00a0–\u2060\u00a0';

export const giuCum = (s: string): string =>
  s
    .replace(/(\d{4}) (\d{3}) (\d{3})/g, '$1\u00a0$2\u00a0$3')
    .replace(/Thứ (\d) – Thứ (\d)/g, `Thứ\u00a0$1${GACH}Thứ\u00a0$2`)
    .replace(/(\d{1,2}:\d{2}) – (\d{1,2}:\d{2})/g, `$1${GACH}$2`)
    .replace(/(\d)–(\d)/g, '$1\u2060–\u2060$2')
    .replace(/(\d) (phút|giờ|ngày|tháng|tuổi)/g, '$1\u00a0$2')
    .replace(/(tháng) – (\d)/g, '$1\u00a0– $2')
    .replace(/Chủ Nhật/g, 'Chủ\u00a0Nhật')
    .replace(/miễn phí/g, 'miễn\u00a0phí');

/** Địa chỉ: tên phường và các địa danh ngắn (Cần Giuộc, Tây Ninh, Rạch Giá…) không bị tách đôi khi xuống dòng. */
export const giuDiaChi = (s: string): string =>
  s
    .split(', ')
    .map((p) => (/^Phường /.test(p) || p.split(' ').length <= 2 ? p.replace(/ /g, '\u00a0') : p))
    .join(', ');
