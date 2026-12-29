/**
 * Bài được viết lại trong mã, đè lên thân bài và ảnh đầu bài lấy từ CMS. Tiêu đề và đường dẫn giữ
 * nguyên. Bản cũ vẫn nằm trong CMS: xoá mục ở đây là trang trở lại bản cũ.
 * Sửa bài này trong CMS sẽ không hiện ra web chừng nào mục còn ở đây.
 */
import noiTru from './bai-sua/truong-noi-tru-tphcm.html?raw';
import { schoolFacts } from '../data/school-facts';
import { AN_NOI_TRU_12, AN_TIEU_HOC, AN_TRUNG_HOC_TOI, HOC_PHI, NOI_TRU_BINH_TAN, NOI_TRU_GO_VAP, khoangHocPhi } from '../data/hoc-phi';
import { giaiMa } from './bai-viet/xu-ly-than-bai.mjs';
import { ngayVN } from './bai-viet/khuon-bai.mjs';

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

/* ───────────── Sai sự thật: sửa đúng cụm chữ, bỏ đúng mục ───────────── */

const CO_SO = schoolFacts.coSoNgan;
/** Học phí thấp nhất và cao nhất của lớp 1–12, năm 2026–2027 (triệu đồng). */
const trieu = (n: number) => (n / 1_000_000).toFixed(1).replace('.', ',');
const [HP_MIN, HP_MAX] = khoangHocPhi(HOC_PHI.map((h) => h.lop)).map(trieu);
/** Lời tả link sai: bài đích không dẫn nghiên cứu hay số liệu nào về sĩ số. */
const DOC_THEM: [string, string] = ['đào sâu bằng chứng về sĩ số.', 'góc nhìn của người sáng lập về việc theo sát từng trẻ.'];
/** Điều kiện bảo hành IELTS phải đi kèm mỗi lần nêu cam kết (school-facts.ts). */
const [DI_HOC, DU_BUOI_KEM, LAM_BAI] = schoolFacts.ieltsWarranty.conditions;
const DIEU_KIEN_IELTS = `${DI_HOC}, ${DU_BUOI_KEM} và ${LAM_BAI}`;
/** Tiền ở nội trú cho một năm học khoảng 10 tháng (cùng cách tính với trang /hoc-phi), triệu đồng. */
const [NOI_TRU_NAM_MIN, NOI_TRU_NAM_MAX] = [NOI_TRU_GO_VAP, NOI_TRU_BINH_TAN].map((t) => Math.round(t / 100_000));

/**
 * [chữ đang hiện trên web, chữ mới]. Khớp theo chữ người đọc thấy (xem chuanHoa), nên bản trong kho bài
 * còn gạch dài, &nbsp;, xuống dòng hay thẻ in đậm vẫn khớp. Áp cho thân bài, tóm tắt và mô tả.
 */
export const CUM_SUA: Record<string, [string, string][]> = {
  // 28/12/2026: chỉ có 2 cơ sở chính thức (src/data/school-facts.ts).
  'bang-dai-hoc-top-68-du-hoc-ban-phan': [
    ['một trong 6 cơ sở của Việt Anh tại TP.HCM, Tây Ninh và An Giang', `một trong ${schoolFacts.campuses} cơ sở chính thức của Việt Anh tại TP.HCM`],
    // IELTS chỉ ghi "6.0+" kèm điều kiện bảo hành; không đăng tỷ lệ đỗ đại học; học phí theo hoc-phi.ts.
    [
      'Cam kết đầu ra IELTS 6.0–8.0 (trung bình 6.5) được ký kết bằng văn bản với từng học sinh.',
      `Bảo hành đầu ra IELTS ${schoolFacts.ielts} ghi trong hợp đồng ký với từng học sinh, kèm điều kiện ${DIEU_KIEN_IELTS}.`,
    ],
    ['cam kết đầu ra 6.0–8.0 có văn bản ký kết', `bảo hành đầu ra IELTS ${schoolFacts.ielts} theo điều kiện trong hợp đồng`],
    ['99% học sinh Việt Anh đỗ đại học theo nguyện vọng. Trong đó có những em', 'Có những em'],
    [
      'Học phí tại Việt Anh từ khoảng 5–12 triệu đồng/tháng, bằng khoảng 1/3 so với trường quốc tế.',
      `Học phí lớp 1 đến 12 tại Việt Anh năm học 2026–2027 từ ${HP_MIN} đến ${HP_MAX} triệu đồng/năm, chưa gồm tiền ăn và phí dịch vụ, bằng khoảng một nửa đến một phần sáu mức trường quốc tế, tùy trường đem so.`,
    ],
    // Trường không có chương trình tích hợp hay chương trình nước ngoài (trang Công khai, /hoc-phi).
    [
      'Chương trình tại Việt Anh tích hợp chương trình quốc gia với phương pháp giảng dạy theo chuẩn Oxford (OIC) và Academic English, học sinh vẫn thi THPT quốc gia bình thường và 99% đỗ đại học theo nguyện vọng.',
      'Việt Anh dạy 100% chương trình GDPT 2018 của Bộ Giáo dục và Đào tạo, học sinh vẫn thi THPT quốc gia bình thường.',
    ],
  ],
  '7-cau-hoi-truoc-khi-chon-truong-cap-3-thoi-dai-ai': [
    ['IELTS 6.0–8.0', `IELTS ${schoolFacts.ielts}`],
    ['Chương trình giáo dục phổ thông 2018 và Oxford International Curriculum mà trường đang dạy', 'Chương trình giáo dục phổ thông 2018 mà trường đang dạy'],
  ],
  'chuyen-truong-lop-9-11-bon-nhom-hoc-sinh': [['IELTS 6.0–8.0', `IELTS ${schoolFacts.ielts}`]],
  'top-truong-thpt-tu-thuc-tphcm': [['Tỉ lệ đậu Đại học 99%', 'Đầu ra đại học']],
  // Đợt #54 (truy vấn "truongnoitru tphcm", hạng 5.9, 0 lượt bấm): bài danh sách trả lời ngay đầu bài và nêu rõ
  // phần của Việt Anh bằng số công bố (src/data/hoc-phi.ts, trang /noi-tru). Không thêm số của trường khác.
  'top-truong-noi-tru-tphcm': [
    [
      'Việc gửi gắm con vào một môi trường sống tập thể cần sự cân nhắc kỹ lưỡng về cả cơ sở vật chất lẫn chương trình.',
      'Việc gửi gắm con vào một môi trường sống tập thể cần sự cân nhắc kỹ lưỡng về cả cơ sở vật chất lẫn chương trình. ' +
        'Trả lời nhanh: ở TPHCM, trường nội trú cấp 2, cấp 3 gồm Việt Anh, Nguyễn Khuyến, Hồng Đức, Quốc Trí, Trần Cao Vân, ESH, Thanh Bình, Anh Quốc, Phú Nhuận, Marie Curie và Ngôi Sao. ' +
        'Chọn theo bốn điều: kỷ luật, tiếng Anh, ngân sách và vị trí. ' +
        `Riêng nội trú Việt Anh nhận từ lớp 6 tại Gò Vấp và Bình Tân, tiền ở ${trieu(NOI_TRU_GO_VAP)} triệu đồng/tháng ở Gò Vấp và ${trieu(NOI_TRU_BINH_TAN)} triệu đồng/tháng ở Bình Tân, tự học 19:30 đến 21:30 có giáo viên kèm.`,
    ],
    [
      'Phù hợp với: gia đình muốn con giỏi tiếng Anh, hướng tới đại học trong nước hoặc nước ngoài.',
      'Phù hợp với: gia đình muốn con giỏi tiếng Anh, hướng tới đại học trong nước hoặc nước ngoài. ' +
        `Nội trú nhận từ lớp 6 đến lớp 12 tại Gò Vấp và Bình Tân, tiền ở ${trieu(NOI_TRU_GO_VAP)} triệu đồng/tháng (Gò Vấp) và ${trieu(NOI_TRU_BINH_TAN)} triệu đồng/tháng (Bình Tân), ăn tối khoảng 50.000 đồng/bữa. ` +
        'Mỗi tối tự học 19:30 đến 21:30 có giáo viên kèm bài về nhà, tắt đèn 21:45, học sinh về nhà cuối tuần. Xem lịch từng giờ và quy định điện thoại tại <a href="/noi-tru/">trang nội trú Việt Anh</a>.',
    ],
  ],
  // Mô tả còn "học bổng 20-50%" (không có mức đó); nội trú nhận ở cả hai cơ sở. Mục học bổng: MUC_THAY bên dưới.
  'tuyen-sinh': [
    ['hồ sơ đơn giản, học bổng 20-50%, đăng ký', 'hồ sơ đơn giản, đăng ký'],
    ['tại cơ sở Gò Vấp, từ lớp 6 trở lên', 'tại cơ sở Gò Vấp và Bình Tân, từ lớp 6 trở lên'],
    // Giờ đón khách theo school-facts.ts.
    ['Thứ 2-6, 8h-17h', 'Thứ 2 đến Thứ 7, 07:00 đến 19:00'],
  ],
  'dau-tu-12-nam-truong-tu-het-bao-nhieu-roi': [
    ['nội trú 23.500.000đ/năm', `nội trú khoảng ${NOI_TRU_NAM_MIN} đến ${NOI_TRU_NAM_MAX} triệu đồng mỗi năm học, chưa gồm tiền ăn,`],
  ],
  // Ở Việt Anh tiền ăn không nằm trong tiền ở nội trú, cũng không có sẵn trong bán trú.
  'hoc-phi-truong-noi-tru-tphcm': [
    ['rồi giật mình khi tính tổng.', 'rồi giật mình khi tính tổng. Tại Việt Anh, tiền ăn tính riêng.'],
    ['. Nhưng nếu con muốn đồ ăn vặt thêm', ' (tại Việt Anh, tiền ăn tính riêng). Nhưng nếu con muốn đồ ăn vặt thêm'],
  ],
  // Câu gốc nói cả Mầm non; mầm non Gò Vấp đóng theo tháng đã gồm ăn (/hoc-phi), nên chỉ nói từ lớp 1.
  'co-so-vat-chat': [['phát sinh thêm phí bán trú riêng.', 'phát sinh thêm phí bán trú riêng. Từ lớp 1, tiền ăn tính riêng.']],
  'hoc-phi-truong-quoc-te-tphcm-2026-2027': [
    ['có 6 cơ sở tại TP.HCM, Tây Ninh và An Giang', `có ${CO_SO}`],
    // Trung bình 12 lớp là 129,1 triệu chứ không phải 120: nêu khoảng thật. Khớp phân biệt hoa thường nên có hai dòng.
    ['trung bình khoảng 120 triệu đồng/năm', `từ ${HP_MIN} đến ${HP_MAX} triệu đồng/năm`],
    ['Trung bình khoảng 120 triệu đồng/năm', `Từ ${HP_MIN} đến ${HP_MAX} triệu đồng/năm`],
    // Tiền ăn và tiền ở lấy theo bảng phí (hoc-phi.ts), câu cũ ghi "20–25 triệu" là thấp hơn thật.
    [
      'tiền ăn (khoảng 20–25 triệu/năm) và ký túc xá nội trú THCS/THPT (khoảng 20–25 triệu/năm)',
      `tiền ăn bán trú (${trieu(AN_TIEU_HOC)} triệu/năm ở tiểu học, ${trieu(AN_TRUNG_HOC_TOI)} triệu/năm từ lớp 6 đến 11, ${trieu(AN_NOI_TRU_12)} triệu ở lớp 12 nội trú) và tiền ở nội trú (${trieu(NOI_TRU_GO_VAP)} triệu/tháng tại Gò Vấp, ${trieu(NOI_TRU_BINH_TAN)} triệu/tháng tại Bình Tân)`,
    ],
  ],
  'blog-truong-mam-non-song-ngu-la-gi': [
    [
      'mức trung bình năm học 2026–2027 vào khoảng 120 triệu đồng/năm, chưa gồm tiền ăn (khoảng 20–25 triệu/năm)',
      `học phí lớp 1 đến 12 năm học 2026–2027 từ ${HP_MIN} đến ${HP_MAX} triệu đồng/năm, chưa gồm tiền ăn bán trú (${trieu(AN_TIEU_HOC)} triệu/năm ở tiểu học, ${trieu(AN_TRUNG_HOC_TOI)} triệu/năm từ lớp 6 đến 11)`,
    ],
  ],
  // Mầm non Việt Anh Gò Vấp là trường cùng chủ đầu tư, không nằm trong 2 cơ sở chính thức.
  'mam-non-go-vap': [['hiện có 6 cơ sở', `hiện có ${CO_SO} và các trường cùng chủ đầu tư`]],
  'so-sanh-viet-anh-khai-nguyen': [['tổng cộng 6 cơ sở ở TP.HCM, Tây Ninh, An Giang', `đây là ${schoolFacts.campuses} cơ sở chính thức của trường`]],
  'so-sanh-viet-anh-nam-viet': [['6 cơ sở tại TP.HCM, Tây Ninh, An Giang', CO_SO]],
  'so-sanh-viet-anh-va-pathway-tue-duc': [['6 cơ sở tại TP.HCM, Tây Ninh và An Giang', CO_SO]],
  'so-sanh-viet-anh-va-viet-my-vas': [['6 cơ sở tại TP.HCM, Tây Ninh và An Giang', CO_SO]],
  'tieu-hoc-binh-tan': [['hiện có 6 cơ sở.', `hiện có ${CO_SO}.`]],
  'tieu-hoc-go-vap': [['hiện có 6 cơ sở.', `hiện có ${CO_SO}.`], DOC_THEM],
  'tieu-hoc-binh-thanh': [DOC_THEM],
  // Câu mời "tại đây" không có link nào.
  // 28/12/2026: trường dạy 100% chương trình của Bộ; tiếng Anh tăng cường khoảng 40% (trang Công khai, /hoc-phi).
  'chuong-trinh-dao-tao': [
    ['Xem chi tiết lộ trình liên cấp tại đây!', ''],
    [
      'Chương trình đào tạo Việt Anh kết hợp Bộ GDĐT + Cambridge + PDR từ Mầm non đến THPT. IELTS 6.0+ khi tốt nghiệp.',
      'Chương trình đào tạo Việt Anh: chương trình của Bộ GDĐT, tiếng Anh tăng cường và PDR từ Mầm non đến THPT.',
    ],
    ['phương pháp giảng dạy quốc tế (Cambridge Framework) và', 'phương pháp giảng dạy quốc tế và'],
    ['tích hợp cả hai, để học sinh', 'giữ chương trình của Bộ làm gốc và tăng cường tiếng Anh, để học sinh'],
    ['3 mô hình đào tạo phù hợp mọi nhu cầu gia đình', 'Tiếng Anh tăng cường và lớp tự chọn'],
  ],
  'chon-truong-cho-con-tphcm': [
    [
      'kết hợp Oxford International Curriculum và tiếng Anh tăng cường chiếm khoảng 40% thời lượng, do giáo viên bản ngữ trực tiếp giảng dạy.',
      'tiếng Anh tăng cường chiếm khoảng 40% thời lượng, do giáo viên bản ngữ trực tiếp giảng dạy. Cơ sở Gò Vấp có thêm lớp Oxford International Curriculum tự chọn.',
    ],
  ],
  'tieu-hoc-tan-binh': [
    ['hiện có 6 cơ sở; ở TP.HCM, hai cơ sở có tiểu học là Gò Vấp và Bình Tân', `hiện có ${CO_SO}, là Gò Vấp và Bình Tân, đều có tiểu học`],
  ],
  'tieu-hoc-tan-phu': [['hiện có 6 cơ sở; ở TP.HCM có hai cơ sở dạy tiểu học', `hiện có ${CO_SO}, nơi nào cũng dạy tiểu học`]],
  'top-truong-quoc-te-tphcm-2026-2027': [
    // Oxford International Curriculum là lớp tự chọn đóng thêm, chỉ ở Phan Huy Ích (/hoc-phi).
    [
      'dạy chương trình Bộ GD-ĐT kết hợp Oxford International Curriculum và tiếng Anh với giáo viên bản ngữ,',
      'dạy chương trình Bộ GD-ĐT và tiếng Anh với giáo viên bản ngữ, có lớp Oxford International Curriculum tự chọn ở Gò Vấp,',
    ],
    ['hiện có 6 cơ sở đang hoạt động', `hiện có ${schoolFacts.campuses} cơ sở chính thức, cùng các trường cùng chủ đầu tư và trường do Việt Anh phụ trách vận hành`],
  ],
  'top-truong-song-ngu-tphcm-2026-2027': [
    ['Hệ thống có 6 cơ sở tại TP.HCM, Tây Ninh và An Giang.', `Trường Việt Anh có ${schoolFacts.coSoVua}.`],
    ['tại 6 cơ sở ở TP.HCM, Tây Ninh và An Giang', `tại ${schoolFacts.campuses} cơ sở chính thức ở TP.HCM`],
    ['GDPT 2018 + Oxford International Curriculum', 'GDPT 2018, tiếng Anh tăng cường'],
    [
      'Trường dạy chương trình GDPT 2018 kết hợp Oxford International Curriculum và tiếng Anh tăng cường với giáo viên bản ngữ, tại 2 cơ sở chính thức ở TP.HCM.',
      'Trường dạy chương trình GDPT 2018 và tiếng Anh tăng cường với giáo viên bản ngữ tại 2 cơ sở chính thức ở TP.HCM. Cơ sở Gò Vấp có thêm lớp Oxford International Curriculum tự chọn, đóng thêm 20 triệu đồng/năm.',
    ],
  ],
  // Thông tư 15/2026: hồ sơ chuyển trường không còn học bạ.
  'co-nen-chuyen-truong-giua-nam': [
    [
      'Điểm và nhận xét đã có được chuyển theo học bạ sang trường mới.',
      'Điểm và nhận xét đã có được chuyển sang trường mới theo bảng tổng hợp kết quả đánh giá rèn luyện và học tập (Thông tư 15/2026/TT-BGDĐT).',
    ],
  ],
};

// Đợt #54 (truy vấn "truongnoitru tphcm", hạng 5.9, 0 lượt bấm): bài danh sách phải trả lời ngay đầu bài và
// nêu rõ phần của Việt Anh bằng số công bố (src/data/hoc-phi.ts, trang /noi-tru). Số của trường khác không thêm.
CUM_SUA['top-truong-noi-tru-tphcm'] = [
  [
    'Việc gửi gắm con vào một môi trường sống tập thể cần sự cân nhắc kỹ lưỡng về cả cơ sở vật chất lẫn chương trình.',
    'Việc gửi gắm con vào một môi trường sống tập thể cần sự cân nhắc kỹ lưỡng về cả cơ sở vật chất lẫn chương trình. ' +
      'Trả lời nhanh: ở TPHCM, trường nội trú cấp 2, cấp 3 gồm Việt Anh, Nguyễn Khuyến, Hồng Đức, Quốc Trí, Trần Cao Vân, ESH, Thanh Bình, Anh Quốc, Phú Nhuận, Marie Curie và Ngôi Sao. ' +
      'Chọn theo bốn điều: kỷ luật, tiếng Anh, ngân sách và vị trí. ' +
      `Riêng nội trú Việt Anh nhận từ lớp 6 tại Gò Vấp và Bình Tân, tiền ở ${trieu(NOI_TRU_GO_VAP)} triệu đồng/tháng ở Gò Vấp và ${trieu(NOI_TRU_BINH_TAN)} triệu đồng/tháng ở Bình Tân, tự học 19:30 đến 21:30 có giáo viên kèm.`,
  ],
  [
    'Phù hợp với: gia đình muốn con giỏi tiếng Anh, hướng tới đại học trong nước hoặc nước ngoài.',
    'Phù hợp với: gia đình muốn con giỏi tiếng Anh, hướng tới đại học trong nước hoặc nước ngoài. ' +
      `Nội trú nhận từ lớp 6 đến lớp 12 tại Gò Vấp và Bình Tân, tiền ở ${trieu(NOI_TRU_GO_VAP)} triệu đồng/tháng (Gò Vấp) và ${trieu(NOI_TRU_BINH_TAN)} triệu đồng/tháng (Bình Tân), ăn tối khoảng 50.000 đồng/bữa. ` +
      'Mỗi tối tự học 19:30 đến 21:30 có giáo viên kèm bài về nhà, tắt đèn 21:45, học sinh về nhà cuối tuần. Xem lịch từng giờ và quy định điện thoại tại <a href="/noi-tru/">trang nội trú Việt Anh</a>.',
  ],
];

/** Mục H2 bỏ hẳn (ghi tên mục, không ghi số). Các mục có số còn lại được đánh số lại. */
export const MUC_BO: Record<string, string[]> = {
  // 28/12/2026: cả ba ví dụ kể chuyện đỗ đại học 2027 và hè 2027 như đã xảy ra.
  'sgk-thong-nhat-2026-thpt': ['Ba ví dụ thực tế từ Trường Việt Anh'],
  // Hai bài đăng tháng 4 và 5/2026 mà kể điểm số, kỳ thi sau đó như đã có thật.
  'sgk-thong-nhat-2026-tieu-hoc': ['Ba ví dụ thực tế từ phụ huynh Việt Anh'],
  'sgk-thong-nhat-2026-thcs': ['Ba ví dụ minh họa từ hệ thống Trường Việt Anh'],
};

/** Mục H2 thay ruột: [tên mục, ruột mới]. Giữ nguyên tiêu đề nên id và mục lục không đổi. */
export const MUC_THAY: Record<string, [string, string][]> = {
  // 28/12/2026: ba "mô hình" (Cambridge, 50% tiếng Anh) không có trong học phí công bố. Tên mục đã đổi ở CUM_SUA.
  'chuong-trinh-dao-tao': [
    [
      'Tiếng Anh tăng cường và lớp tự chọn',
      '<p>Trường Việt Anh dạy chương trình giáo dục phổ thông 2018 của Bộ Giáo dục và Đào tạo, tiếng Anh tăng cường khoảng 40% thời lượng, có giáo viên bản ngữ. Lớp Tăng cường tiếng Anh (tự chọn, lớp 1 đến 12, tại cơ sở Phan Huy Ích, Gò Vấp) dùng thêm học liệu Oxford, Cambridge và đóng thêm 20 triệu đồng mỗi năm. Xem <a href="/hoc-phi/">bảng học phí 2026–2027</a>.</p>',
    ],
  ],
  // 28/12/2026: cả mục không khớp /hoc-bong và /hoc-phi (học bổng theo giải, điểm trung bình, IELTS, giảm theo ngày
  // đăng ký đã qua, tặng đồng phục và sách, miễn tiền xe). Không chép mức vào bài: dẫn sang hai trang gốc.
  'tuyen-sinh': [
    [
      'Chính sách học bổng & ưu đãi 2026',
      '<p>Từ năm học 2026–2027, Trường Việt Anh có bốn ưu đãi học phí và năm học bổng. Mức và điều kiện xem ở trang <a href="/hoc-bong/">Học bổng &amp; ưu đãi học phí</a>; học phí từng lớp và các khoản thu riêng xem ở trang <a href="/hoc-phi/">Học phí</a>.</p>',
    ],
  ],
};

/** Thân bài ghi đã kiểm lại số liệu mà ngày đầu trang còn cũ hơn: đặt ngày theo mốc đó. */
export const NGAY_KIEM_LAI: Record<string, { ngay: string; khiCo: string }> = {
  'hoc-phi-truong-hong-ha-go-vap': { ngay: '2026-09-24T09:00:00.000Z', khiCo: 'kiểm lại 24/09/2026' },
};

/* ───────────── Khớp theo chữ hiện trên web ───────────── */

const THE_KHOI = /^(?:p|br|li|ul|ol|h[1-6]|div|section|article|aside|nav|table|thead|tbody|tr|td|th|blockquote|details|summary|figure|figcaption|hr)$/i;
const MANH =
  /<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1\s*>|<\/?([a-zA-Z][\w:-]*)(?:[^>"']|"[^"]*"|'[^']*')*>|(\[)(?=[^\[\]<>]{2,160}\]\((?:https:\/\/truongvietanh\.com)?\/[a-z0-9/-]*\))|(\]\((?:https:\/\/truongvietanh\.com)?\/[a-z0-9/-]*\))|&(?:#\d+|#x[0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]*);|[\s\S][\u0300-\u036f]*/gu;

/**
 * Chữ người đọc thấy của một đoạn HTML, kèm vị trí trong HTML gốc của từng ký tự. Bỏ thẻ, giải mã
 * &…;, coi gạch dài/ngắn và hai chấm như dấu phẩy (boGachDai đổi gạch lúc hiển thị), gộp khoảng trắng,
 * bỏ khoảng trắng trước dấu phẩy, bỏ emoji và cú pháp link Markdown còn sót.
 */
export function chuanHoa(goc: string): { chu: string; dau: number[]; cuoi: number[] } {
  const ra: string[] = [];
  const dau: number[] = [];
  const cuoi: number[] = [];
  const cat = (n: number) => { ra.length = n; dau.length = n; cuoi.length = n; };
  const cuoiChu = () => { let k = ra.length - 1; while (k >= 0 && ra[k] === ' ') k--; return k; };
  const them = (c: string, a: number, b: number) => {
    for (let i = 0; i < c.length; i++) { ra.push(c[i]); dau.push(a); cuoi.push(b); }
  };
  const nhan = (ky: string, a: number, b: number) => {
    if (/\s/.test(ky)) { if (ra.length && ra[ra.length - 1] !== ' ') them(' ', a, b); return; }
    if (/[\u00ad\u200b-\u200d\ufe0f\ufeff]/.test(ky) || (/\p{Extended_Pictographic}/u.test(ky) && !'©®™'.includes(ky))) return;
    const c = /[\u2013\u2014\u2015:|]/.test(ky) ? ',' : /[\u201c\u201d]/.test(ky) ? '"' : /[\u2018\u2019]/.test(ky) ? "'" : ky;
    const k = cuoiChu();
    if (c === ',') {
      // gạch đứng ngay sau dấu câu thì trang web cũng bỏ
      if (k >= 0 && '.!?;,…('.includes(ra[k])) return;
      cat(k + 1);
    } else if (k >= 0 && ra[k] === ',' && '.!?;)'.includes(c)) cat(k);
    them(c, a, b);
  };
  for (const m of goc.matchAll(MANH)) {
    const manh = m[0];
    const a = m.index;
    const b = a + manh.length;
    if (m[3] || m[4]) continue;
    if (manh.length > 1 && manh[0] === '<') {
      if (m[1] || THE_KHOI.test(m[2] || '')) nhan(' ', a, b);
      continue;
    }
    const chu = manh.length > 1 && manh[0] === '&' ? giaiMa(manh) : manh.normalize('NFC');
    for (const ky of chu) nhan(ky, a, b);
  }
  return { chu: ra.join(''), dau, cuoi };
}

const THE_RONG = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);

/** Chữ mới thay vào một đoạn HTML: thẻ đóng/mở lẻ trong đoạn bị thay được giữ lại để HTML vẫn cân. */
function giuThe(doan: string, moi: string): string {
  const mo: { ten: string; the: string }[] = [];
  let dongLe = '';
  for (const m of doan.matchAll(/<(\/?)([a-zA-Z][\w:-]*)\b(?:[^>"']|"[^"]*"|'[^']*')*?(\/?)>/g)) {
    const ten = m[2].toLowerCase();
    if (THE_RONG.has(ten) || m[3]) continue;
    if (!m[1]) mo.push({ ten, the: m[0] });
    else if (mo.at(-1)?.ten === ten) mo.pop();
    else dongLe += m[0];
  }
  return dongLe + moi + mo.map((x) => x.the).join('');
}

/** Thay mọi chỗ người đọc thấy là `cu` bằng `moi`. Trả null nếu không có chỗ nào. */
export function suaCum(html: string, cu: string, moi: string): string | null {
  const n = chuanHoa(html);
  const can = chuanHoa(cu).chu.trim();
  const cho: number[] = [];
  for (let i = n.chu.indexOf(can); can && i >= 0; i = n.chu.indexOf(can, i + can.length)) cho.push(i);
  if (!cho.length) return null;
  return cho.reduceRight((h, i) => {
    const a = n.dau[i];
    const b = n.cuoi[i + can.length - 1];
    return h.slice(0, a) + giuThe(h.slice(a, b), moi) + h.slice(b);
  }, html);
}

/** Đoạn thô gần giống chỗ cần tìm, để đọc trong log build khi luật không khớp. */
export function doanGan(html: string, can: string): string {
  const n = chuanHoa(html);
  const t = chuanHoa(can).chu.trim();
  for (let dai = t.length - 1; dai >= 6; dai--) {
    for (const mau of [t.slice(0, dai), t.slice(-dai)]) {
      const i = n.chu.indexOf(mau);
      if (i >= 0) return html.slice(Math.max(0, n.dau[i] - 100), n.dau[i] + 260);
    }
  }
  return '(không có đoạn gần giống)';
}

/* ───────────── Cây thẻ gọn: tìm và cắt theo khối ───────────── */

export type Nut = { ten: string; lop: string; dau: number; trong: number; dong: number; cuoi: number; cha: Nut | null; con: Nut[] };

const TU_DONG_P = new Set(['p', 'div', 'ul', 'ol', 'dl', 'table', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'section', 'article', 'aside', 'figure', 'pre', 'hr', 'header', 'footer', 'nav', 'details', 'main']);

export function phanTich(html: string): Nut {
  const goc: Nut = { ten: '#goc', lop: '', dau: 0, trong: 0, dong: html.length, cuoi: html.length, cha: null, con: [] };
  let cur = goc;
  const dongNut = (n: Nut, dong: number, cuoi: number) => { n.dong = dong; n.cuoi = cuoi; };
  const re = /<!--[\s\S]*?-->|<(script|style|template|textarea)\b(?:[^>"']|"[^"]*"|'[^']*')*>[\s\S]*?<\/\1\s*>|<(\/?)([a-zA-Z][\w:-]*)\b((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>/g;
  for (const m of html.matchAll(re)) {
    if (!m[3]) continue;
    const a = m.index;
    const b = a + m[0].length;
    const ten = m[3].toLowerCase();
    if (m[2]) {
      let n: Nut | null = cur;
      while (n && n !== goc && n.ten !== ten) n = n.cha;
      if (!n || n === goc) continue;
      for (let x = cur; x !== n; x = x.cha as Nut) dongNut(x, a, a);
      dongNut(n, a, b);
      cur = n.cha as Nut;
      continue;
    }
    if ((cur.ten === 'p' && TU_DONG_P.has(ten)) || (ten === 'li' && cur.ten === 'li')) {
      dongNut(cur, a, a);
      cur = cur.cha as Nut;
    }
    const lop = /\bclass\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(m[4]);
    const nut: Nut = { ten, lop: lop?.[1] ?? lop?.[2] ?? '', dau: a, trong: b, dong: html.length, cuoi: html.length, cha: cur, con: [] };
    cur.con.push(nut);
    if (THE_RONG.has(ten) || m[5]) dongNut(nut, b, b);
    else cur = nut;
  }
  return goc;
}

export const chuNut = (html: string, n: Nut) => chuanHoa(html.slice(n.trong, n.dong)).chu.trim();
export const laTrong = (s: string) => !s.replace(/<!--[\s\S]*?-->/g, '').trim();
/** Bỏ số thứ tự đầu tiêu đề hay câu hỏi ("7. ", "1. 1. ", "Câu 2: "). */
export const boSo = (t: string) => t.replace(/^(?:\s*(?:câu\s*)?\d{1,2}\s*[.),](?=\s))+/i, '').trim();

export type TieuDe = { nut: Nut; cap: number; chu: string };

/** Tiêu đề theo thứ bậc trang web sẽ hiện (cùng cách tính với normalizeHeadingHierarchy). */
export function cacTieuDe(html: string, goc: Nut): TieuDe[] {
  const ds: TieuDe[] = [];
  const chong = [{ goc: 1, moi: 1 }];
  const duyet = (n: Nut) => {
    const m = /^h([1-6])$/.exec(n.ten);
    if (m) {
      const cap = Math.max(2, Number(m[1]));
      while (chong.length > 1 && chong[chong.length - 1].goc >= cap) chong.pop();
      const moi = Math.min(cap, chong[chong.length - 1].moi + 1);
      chong.push({ goc: cap, moi });
      ds.push({ nut: n, cap: moi, chu: chuNut(html, n) });
    }
    n.con.forEach(duyet);
  };
  duyet(goc);
  return ds;
}

export function timMuc(html: string, goc: Nut, ten: string): TieuDe | undefined {
  const can = boSo(chuanHoa(ten).chu.trim());
  return cacTieuDe(html, goc).find((t) => t.cap === 2 && boSo(t.chu) === can);
}

/** Khối đứng ngoài mục bài: bài liên quan, chữ ký, nguồn, thanh bên. */
const LOP_NGOAI_MUC = /related|doc-them|read-more|cta-block|author|signature|va-cta|sources/i;

/** Vị trí một mục H2: tiêu đề `h`, khối chứa nó và chỗ mục kết thúc. Trả null nếu không có mục đó. */
function viTriMuc(html: string, ten: string): { goc: Nut; h: Nut; cha: Nut; het: number } | null {
  const goc = phanTich(html);
  const muc = timMuc(html, goc, ten);
  if (!muc) return null;
  const cap = new Map(cacTieuDe(html, goc).map((t) => [t.nut, t.cap]));
  const h = muc.nut;
  const cha = h.cha as Nut;
  const sau = cha.con.slice(cha.con.indexOf(h) + 1);
  const laNeoRong = (n: Nut) => (n.ten === 'a' || n.ten === 'span') && n.trong === n.dong;
  const ke = sau.findIndex((n) => {
    const dauTien = n.con.find((x) => !laNeoRong(x));
    return (cap.get(n) ?? 9) <= 2 || n.ten === 'aside' || n.ten === 'nav' || LOP_NGOAI_MUC.test(n.lop) || (!!dauTien && (cap.get(dauTien) ?? 9) <= 2);
  });
  let het = ke < 0 ? cha.dong : sau[ke].dau;
  // neo rỗng đứng sát trước mục kế thuộc về mục kế
  for (let i = ke - 1; i >= 0 && laNeoRong(sau[i]); i--) het = sau[i].dau;
  return { goc, h, cha, het };
}

/** Thay nội dung một mục H2, giữ tiêu đề. Trả null nếu không có mục đó. */
export function thayMuc(html: string, ten: string, moi: string): string | null {
  const v = viTriMuc(html, ten);
  return v ? html.slice(0, v.h.cuoi) + moi + html.slice(v.het) : null;
}

/** Bỏ cả mục H2 (tiêu đề và nội dung tới mục kế). Trả null nếu không có mục đó. */
export function boMuc(html: string, ten: string): string | null {
  const v = viTriMuc(html, ten);
  if (!v) return null;
  const { goc, h, cha, het } = v;
  // mục nằm trọn trong một khối bọc riêng thì bỏ luôn khối
  if (cha !== goc && laTrong(html.slice(cha.trong, h.dau)) && laTrong(html.slice(het, cha.dong))) return html.slice(0, cha.dau) + html.slice(cha.cuoi);
  return html.slice(0, h.dau) + html.slice(het);
}

/** Đánh lại số "N." của các mục H2 cho liên tục sau khi bỏ mục. */
export function danhSoLai(html: string): string {
  const ds = cacTieuDe(html, phanTich(html)).filter((t) => t.cap === 2 && /^\d{1,2}\s*[.)]\s/.test(t.chu));
  return ds.reduceRight((h, t, i) => {
    const trong = h
      .slice(t.nut.trong, t.nut.dong)
      .replace(/^((?:\s|<[^>]*>|&nbsp;)*)\d{1,2}\s*[.)](?:\s*\d{1,2}\s*[.)](?=\s))?/, (_m, truoc) => `${truoc}${i + 1}.`);
    return h.slice(0, t.nut.trong) + trong + h.slice(t.nut.dong);
  }, html);
}

/* ───────────── Áp lên bài ───────────── */

export type BaiCms = { slug: string; content?: string | null; excerpt?: string | null; meta_description?: string | null; date_updated?: string | null };

export const NGAY_SUA = '2026-12-28T09:00:00.000Z';
/** Ngày cập nhật sau khi sửa; không lùi ngày đã mới hơn. */
export const ngayMoi = (cu: string | null | undefined, moi: string) => (cu && Date.parse(cu) > Date.parse(moi) ? cu : moi);
export const TRUONG_CHU = ['content', 'excerpt', 'meta_description'] as const;

function apDoan<T extends BaiCms>(post: T): T {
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
  return moi;
}

function apCum<T extends BaiCms>(post: T): T {
  let moi = post;
  for (const [cu, thay] of CUM_SUA[post.slug] || []) {
    let khop = false;
    for (const k of TRUONG_CHU) {
      const ra = moi[k] ? suaCum(moi[k] as string, cu, thay) : null;
      if (ra === null) continue;
      khop = true;
      moi = { ...moi, [k]: ra.trim() };
    }
    if (!khop) console.warn(`[bai-sua] ${post.slug}: không còn khớp ${JSON.stringify(cu)}`, JSON.stringify(doanGan(String(post.content || ''), cu)));
  }
  return moi;
}

function apMucBo<T extends BaiCms>(post: T): T {
  let content = String(post.content || '');
  let boDuoc = false;
  for (const ten of MUC_BO[post.slug] || []) {
    const ra = boMuc(content, ten);
    if (ra === null) {
      console.warn(`[bai-sua] ${post.slug}: không thấy mục cần bỏ ${JSON.stringify(ten)}`, JSON.stringify(doanGan(content, ten)));
      continue;
    }
    content = ra;
    boDuoc = true;
  }
  return boDuoc ? { ...post, content: danhSoLai(content) } : post;
}

function apMucThay<T extends BaiCms>(post: T): T {
  let content = String(post.content || '');
  let thayDuoc = false;
  for (const [ten, moi] of MUC_THAY[post.slug] || []) {
    const ra = thayMuc(content, ten, moi);
    if (ra === null) {
      console.warn(`[bai-sua] ${post.slug}: không thấy mục cần thay ${JSON.stringify(ten)}`, JSON.stringify(doanGan(content, ten)));
      continue;
    }
    content = ra;
    thayDuoc = true;
  }
  return thayDuoc ? { ...post, content } : post;
}

function apKiemLai<T extends BaiCms>(post: T): T {
  const k = NGAY_KIEM_LAI[post.slug];
  if (!k) return post;
  if (!chuanHoa(String(post.content || '')).chu.includes(chuanHoa(k.khiCo).chu.trim())) {
    console.warn(`[bai-sua] ${post.slug}: không còn khớp ${JSON.stringify(k.khiCo)}`);
    return post;
  }
  return { ...post, date_updated: ngayMoi(post.date_updated, k.ngay) };
}

export function apBaiSua<T extends BaiCms>(post: T): T {
  const sua = BAI_SUA[post.slug];
  if (sua) return { ...post, ...sua };
  const moi = apMucThay(apMucBo(apCum(apDoan(post))));
  return apKiemLai(moi === post ? post : { ...moi, date_updated: ngayMoi(post.date_updated, NGAY_SUA) });
}

/**
 * Dòng "Cập nhật lần cuối: dd/mm/yyyy" cuối thân bài phải trùng ngày ở đầu trang. Chạy sau cùng, sau apBaiSua
 * (và apBaiGon): bước nào đổi date_updated thì dòng này đổi theo, bài không đổi ngày thì giữ nguyên.
 * Chỉ đổi lần xuất hiện cuối (dòng ký tên của bài), không đụng ngày trích từ nguồn khác.
 */
export function apNgayCuoiBai<T extends BaiCms>(post: T, goc: BaiCms): T {
  const ngay = ngayVN(post.date_updated);
  if (!post.content || !ngay || post.date_updated === goc.date_updated) return post;
  const n = chuanHoa(post.content);
  const m = [...n.chu.matchAll(/Cập nhật lần cuối, ?(\d{1,2}\/\d{1,2}\/\d{4})/g)].at(-1);
  if (!m) return post;
  const dau = m.index + m[0].length - m[1].length;
  const content = post.content.slice(0, n.dau[dau]) + ngay + post.content.slice(n.cuoi[dau + m[1].length - 1]);
  return { ...post, content };
}
