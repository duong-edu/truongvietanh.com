/**
 * Bỏ gạch ngang dài khỏi chữ hiện ra trên web (chủ trường yêu cầu 20/12/2026): thay bằng
 * dấu phẩy, hai chấm, hoặc bỏ hẳn tuỳ chỗ. Chạy trên HTML/JS đã dựng và trên bài blog lúc dựng khuôn,
 * nên bài trong CMS và bài viết mới cũng sạch mà không phải sửa từng nơi.
 *
 * Chỉ đụng gạch có khoảng trắng kề bên, nằm giữa hai chữ, hoặc đứng một mình; các lớp ký tự
 * trong biểu thức chính quy của script (kiểu [—–-]) giữ nguyên.
 */

const D = '\u2014';
const SP = '[ \\t\\u00a0]';

const NHAN = 'Bước|Tuần|Ngày|Giai đoạn|Tầng|Lớp|Phần|Mốc|Tháng|Buổi|Chặng|Cấp độ|Level|Step';
const THUONG_HIEU = `(?:Hệ thống )?(?:Trường )?(?:TH[- ]THCS[- ]THPT )?(?:Dân lập )?Việt Anh(?: School)?`;

const LUAT = [
  // Ô trống, giá trị giữ chỗ
  [new RegExp(`>(\\s*)${D}(\\s*)<`, 'g'), '>$1-$2<'],
  [new RegExp(`(["'])${D}\\1`, 'g'), '$1-$1'],
  // "— Chọn lớp —"
  [new RegExp(`>\\s*${D}\\s+([^<>${D}]{1,60}?)\\s+${D}\\s*<`, 'g'), '>$1<'],
  // Gạch mở đầu đoạn, dòng ghi tên người nói
  [new RegExp(`(<[a-z][^<>]*>)${D}\\s+`, 'gi'), '$1'],
  [new RegExp(`(<(?:p|cite|li|div|footer|figcaption|blockquote|td|option)\\b[^<>]*>|<br\\s*/?>)\\s*${D}\\s*`, 'gi'), '$1'],
  // Chuỗi trong dữ liệu mở đầu bằng gạch ("— Mẹ bạn Minh"). Phải dính ngoặc kép, để không đụng split(' — ').
  [new RegExp(`(["'\`“])${D}\\s+`, 'g'), '$1'],
  // Gạch treo cuối đoạn
  [new RegExp(`\\s*${D}\\s*(?=</(?:p|h[1-6]|li|div|title|td|th|option|cite|figcaption|blockquote|summary|button)>)`, 'gi'), ''],
  // Kề dấu câu khác thì bỏ
  [new RegExp(`([.!?…:;,])\\s*${D}\\s+`, 'g'), '$1 '],
  [new RegExp(`\\s+${D}\\s*(?=[.,;:!?)\\]])`, 'g'), ''],
  [new RegExp(`\\(\\s*${D}\\s+`, 'g'), '('],
  // Tên trang — tên trường
  [new RegExp(`\\s+${D}\\s+(?=${THUONG_HIEU}\\s*(?:["<|]|$))`, 'g'), ' | '],
  // Nhãn ngắn: "Bước 1 — …", "<strong>Toán</strong>—…", "404 — Không tìm thấy"
  [new RegExp(`((?:${NHAN}) [\\dIVX]+)\\s+${D}\\s+`, 'gi'), '$1: '],
  [new RegExp(`(</(?:strong|b)>)\\s*${D}\\s*`, 'gi'), '$1: '],
  [new RegExp(`((?:>|(?:content|title|alt|aria-label)=")\\s*[^<>${D}.!?"]{1,18}?)\\s+${D}\\s+(?=\\p{Lu})`, 'gu'), '$1: '],
  // Khoảng số viết dính
  [new RegExp(`(\\d)${D}(?=\\d)`, 'g'), '$1-'],
  // Còn lại: dấu phẩy
  [new RegExp(`${SP}+${D}\\s*(?=<|$)`, 'g'), ','],
  [new RegExp(`${SP}*\\r?\\n\\s*${D}${SP}*`, 'g'), ', '],
  [new RegExp(`${SP}+${D}${SP}*`, 'g'), ', '],
  [new RegExp(`${D}${SP}+`, 'g'), ', '],
  [new RegExp(`(?<=[\\p{L}\\p{M}\\d"'”’)%>])${D}(?=[\\p{L}\\d"'“‘(<])`, 'gu'), ', '],
];

// Gạch chỉ khoảng ("20 triệu – 30 triệu", "Thứ 2 – Thứ 7", "TH – THCS") thì là gạch vừa; còn lại là dấu ngắt câu.
const TRUOC_LA_KHOANG = /(?:\d|\d ?(?:%|đ|k|h|triệu|tỷ|đồng|tuổi|tháng|năm|giờ|phút)|Thứ (?:Hai|Ba|Tư|Năm|Sáu|Bảy)|Chủ [Nn]hật|\bTH|THCS|THPT|[Tt]iểu [Hh]ọc|[Tt]rung [Hh]ọc(?: [Cc]ơ [Ss]ở| [Pp]hổ [Tt]hông)?|[Mm]ầm [Nn]on|\bMN|\bK)(?:<\/(?:strong|b)>)?$/i;
const SAU_LA_KHOANG = /^(?:<(?:strong|b)>)?(?:\d|Thứ |Chủ [Nn]hật|CN\b|TH\b|THCS|THPT|[Tt]iểu [Hh]ọc|[Tt]rung [Hh]ọc|Lớp \d|K\d)/;

export function boGachDai(chuoi) {
  let s = String(chuoi ?? '');
  s = s.replace(/&mdash;|&#8212;|&#x2014;/gi, D);
  s = s.replace(/(?<=\S)[ \u00a0][–\u2014][ \u00a0](?=\S)/g, (m, i, goc) =>
    TRUOC_LA_KHOANG.test(goc.slice(Math.max(0, i - 24), i)) && SAU_LA_KHOANG.test(goc.slice(i + m.length, i + m.length + 24))
      ? ' – '
      : ` ${D} `);
  if (!s.includes(D)) return s;
  for (const [mau, thay] of LUAT) s = s.replace(mau, thay);
  return s;
}
