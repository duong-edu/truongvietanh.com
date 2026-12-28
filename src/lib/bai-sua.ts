/**
 * Bài được viết lại trong mã, đè lên thân bài và ảnh đầu bài lấy từ CMS. Tiêu đề và đường dẫn giữ
 * nguyên. Bản cũ vẫn nằm trong CMS: xoá mục ở đây là trang trở lại bản cũ.
 * Sửa bài này trong CMS sẽ không hiện ra web chừng nào mục còn ở đây.
 */
import noiTru from './bai-sua/truong-noi-tru-tphcm.html?raw';

export const BAI_SUA: Record<string, { content: string; featured_image: string; date_updated: string }> = {
  'truong-noi-tru-tphcm': {
    content: noiTru,
    featured_image: 'https://truongvietanh.com/images/trang/trang-con/noi-tru-phong-o-ban-hoc-1920.webp',
    date_updated: '2026-12-25T09:00:00.000Z',
  },
};

/**
 * Sửa đúng vài đoạn trong bài (không thay cả bài): quy định đổi thì bài đang dẫn quy định cũ phải đổi theo.
 * 28/12/2026: Thông tư 15/2026/TT-BGDĐT (hiệu lực 10/5/2026) thay Thông tư 28/2020, 32/2020 và Quyết định
 * 51/2002; thủ tục chuyển trường nay nộp đơn cho trường MỚI trước, hồ sơ không còn học bạ hay giấy chuyển trường.
 * Luật khớp theo bản gốc trong kho bài (còn gạch dài, chưa qua boGachDai), không theo trang đã dựng.
 * Mỗi luật phải khớp: lệch thì build in cảnh báo (bài trong CMS đã đổi, cần xem lại).
 */
type Luat = [RegExp, string];
const DIEU_LE = 'Điều lệ trường tiểu học, trung học cơ sở, trung học phổ thông ban hành kèm <strong>Thông tư 15/2026/TT-BGDĐT</strong> (hiệu lực từ 10/5/2026)';
const NGUON_MOI = 'Bộ Giáo dục và Đào tạo, Thông tư 15/2026/TT-BGDĐT (Điều lệ trường tiểu học, THCS, THPT và trường phổ thông có nhiều cấp học), hiệu lực từ 10/5/2026.';
const CAN_CU: Luat = [
  /Về (?:thủ tục, hồ sơ chuyển trường|căn cứ pháp lý, thủ tục chuyển trường) ở bậc trung học[\s\S]*?28\/2020\/TT-BGDĐT(?:<\/strong>)?\s*\./,
  `Về căn cứ pháp lý, thủ tục chuyển trường thực hiện theo ${DIEU_LE}.`,
];
const NGUON: Luat = [/Bộ\s+Giáo\s+dục\s+và\s+Đào\s+tạo\s*[,—–]\s*Thông\s+tư\s+32\/2020\/TT-BGDĐT[\s\S]{0,200}?trường\s+tiểu\s+học\)\s*\./, NGUON_MOI];

export const DOAN_SUA: Record<string, Luat[]> = {
  '7-cau-hoi-nen-hoi-truong-thcs': [
    [/Thông tư 32\/2020\/TT-BGDĐT, Điều lệ trường THCS, THPT/, 'Thông tư 15/2026/TT-BGDĐT, Điều lệ trường tiểu học, THCS, THPT (hiệu lực từ 10/5/2026)'],
  ],
  'co-nen-chuyen-truong-giua-nam': [CAN_CU, NGUON],
  'con-nhan-hoc-sinh-thang-9-chuyen-truong-sau-khai-giang': [
    [
      /Hồ sơ gồm đơn xin chuyển trường, học bạ, giấy khai sinh sao y và giấy chuyển trường do trường cũ cấp\./,
      'Hồ sơ gồm đơn xin chuyển trường và bảng tổng hợp kết quả đánh giá rèn luyện, học tập; đơn nộp cho trường mới trước.',
    ],
    [/Bốn thứ cơ bản, và thứ tự làm quan trọng hơn danh sách\./, 'Theo Thông tư 15/2026/TT-BGDĐT (hiệu lực từ 10/5/2026), hồ sơ gồm ba thứ, và thứ tự nộp đã đổi.'],
    [
      /<table\b(?:(?!<\/table>)[\s\S])*?Theo mẫu, nộp tại trường cũ[\s\S]*?<\/table>/,
      '<table><thead><tr><th>Giấy tờ</th><th>Lấy ở đâu</th></tr></thead><tbody><tr><td>Đơn xin chuyển trường (bản giấy hoặc điện tử)</td><td>Gia đình điền, nộp cho trường mới</td></tr><tr><td>Bảng tổng hợp kết quả đánh giá rèn luyện và học tập</td><td>Trường cũ trả sau khi nhận đơn</td></tr><tr><td>Kế hoạch giáo dục cá nhân (học sinh khuyết tật, nếu có)</td><td>Trường cũ trả cùng hồ sơ</td></tr></tbody></table>',
    ],
    [
      /<p\b[^>]*>\s*Trình tự nên làm:[\s\S]*?<\/p>/,
      '<p>Trình tự theo quy định: <strong>nộp đơn cho trường mới trước</strong>, qua Cổng dịch vụ công (cổng lỗi thì nộp trực tiếp, trực tuyến hoặc qua bưu điện). Trường mới trả lời trong tối đa 5 ngày làm việc nếu chuyển trong cùng tỉnh, thành phố, 8 ngày nếu từ nơi khác. Được đồng ý rồi mới gửi đơn cho trường cũ; trường cũ trả hồ sơ trong tối đa 3 ngày làm việc. Nhận đủ hồ sơ, trường mới trao đổi, khảo sát và xếp lớp trong tối đa 5 ngày làm việc.</p>',
    ],
    CAN_CU,
    NGUON,
    [
      /Không\. Việc chuyển trường là quyền của gia đình và được quy định trong Điều lệ trường học\./g,
      'Không. Khi trường mới đã đồng ý và gia đình gửi đơn, trường cũ phải trả hồ sơ trong tối đa 3 ngày làm việc (Thông tư 15/2026/TT-BGDĐT).',
    ],
  ],
  'chuan-bi-gi-truoc-khi-vao-lop-1': [
    [
      /Điều 33 Điều lệ trường tiểu học(<\/strong>)? ban hành kèm Thông tư 28\/2020\/TT-BGDĐT/,
      'khoản 1 Điều 31 Điều lệ trường phổ thông$1 ban hành kèm Thông tư 15/2026/TT-BGDĐT',
    ],
    [
      /Thông\s+tư\s+28\/2020\/TT-BGDĐT[\s\S]{0,90}?Điều\s+33\s*[,—–][\s\S]{0,140}?lớp\s+1\s+muộn\s*\./,
      'Thông tư 15/2026/TT-BGDĐT ban hành Điều lệ trường tiểu học, THCS, THPT, Điều 31, tuổi học sinh và các trường hợp vào lớp 1 muộn.',
    ],
  ],
};

/** Áp luật sửa đoạn lên một đoạn chữ; trả về cả những luật không khớp chỗ nào. */
export function suaDoan(slug: string, chu: string) {
  const truot: RegExp[] = [];
  let out = chu;
  for (const [re, moi] of DOAN_SUA[slug] || []) {
    re.lastIndex = 0;
    if (!re.test(out)) truot.push(re);
    re.lastIndex = 0;
    out = out.replace(re, moi);
  }
  return { chu: out, truot };
}

type BaiCms = { slug: string; content?: string | null; excerpt?: string | null; date_updated?: string | null };

export function apBaiSua<T extends BaiCms>(post: T): T {
  const sua = BAI_SUA[post.slug];
  if (sua) return { ...post, ...sua };
  if (!DOAN_SUA[post.slug]) return post;
  // Khối trả lời nhanh có khi lấy từ đoạn tóm tắt, nên sửa cả hai chỗ.
  const content = String(post.content || '');
  const excerpt = String(post.excerpt || '');
  const { truot } = suaDoan(post.slug, `${content}\n${excerpt}`);
  if (truot.length) {
    // In kèm đoạn gốc quanh chỗ còn dẫn quy định cũ để biết bản trong kho bài viết thế nào.
    const goc = [...content.matchAll(/2020/g)].slice(-3).map((m) => content.slice(Math.max(0, m.index - 220), m.index + 120));
    console.warn(`[bai-sua] ${post.slug}: ${truot.length} đoạn cần sửa không còn khớp`, truot.map(String), JSON.stringify(goc));
  }
  const moi = { ...post, content: suaDoan(post.slug, content).chu, excerpt: excerpt ? suaDoan(post.slug, excerpt).chu : post.excerpt };
  if (moi.content === content && moi.excerpt === post.excerpt) return post;
  return { ...moi, date_updated: '2026-12-28T09:00:00.000Z' };
}
