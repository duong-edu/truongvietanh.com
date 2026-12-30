/**
 * Lớp phủ tiêu đề, mô tả và link qua lại cho bài blog (AEO #8, đợt 2 ngày 17/12/2026).
 * 1. Tách ý các bài từng tranh nhau một từ khoá: mỗi bài trả lời một câu hỏi riêng.
 * 2. Viết lại title và mô tả cho bài hiện nhiều mà ít người bấm, hoặc title bị cắt giữa chừng ở 65 ký tự.
 * Địa chỉ và thân bài trong Directus giữ nguyên. Mọi con số ở đây lấy từ chính thân bài;
 * sửa số trong Directus thì sửa cả ở đây.
 */
import { REDIRECTS_MERGED_2026_12_16 } from './broken-blog-redirects.js';

type IntentLink = { lead: string; label: string; href: string };

export type BlogIntent = {
  /** H1, thẻ bài và schema. Bỏ trống = giữ tiêu đề trong CMS. */
  h1?: string;
  /** Thẻ <title>, tối đa 65 ký tự. */
  title?: string;
  /** Meta description và đoạn dẫn, tối đa 160 ký tự (dài hơn bị clampMetaDescription cắt mất câu cuối). */
  description?: string;
  /** Link dưới đoạn dẫn. Link sang bài blog khác thì bài đó phải có link ngược lại. */
  links?: IntentLink[];
};

export const BLOG_INTENT: Record<string, BlogIntent> = {
  // ── Trường tư theo cấp: bài "top trường" cho người cần danh sách, bài tư vấn cho người còn phân vân ──
  'truong-thpt-tu-thuc-tphcm': {
    h1: 'Trường THPT tư thục và công lập khác nhau thế nào? 5 điều cần biết trước khi nộp hồ sơ lớp 10',
    title: 'THPT tư thục và công lập khác nhau thế nào? 5 điều cần biết',
    description:
      'THPT tư thục khác công lập ở đâu? 5 điều phụ huynh cần biết trước khi nộp hồ sơ lớp 10: học phí thật, tỉ lệ đậu đại học, môi trường học và cách cùng con chọn.',
    links: [
      { lead: 'Cần danh sách trường để so sánh?', label: 'Top 10 trường THPT tư thục TP.HCM', href: '/blog/top-truong-thpt-tu-thuc-tphcm/' },
      { lead: 'Con còn học tiểu học?', label: 'Tiểu học tư thục hay công lập', href: '/blog/truong-tieu-hoc-tu-thuc-tphcm/' },
    ],
  },
  'top-truong-thpt-tu-thuc-tphcm': {
    h1: 'Top 10 Trường THPT Tư Thục TPHCM 2026: Thế Mạnh Từng Trường Và Cách Chọn',
    title: 'Top 10 Trường THPT Tư Thục TPHCM 2026: Thế Mạnh Từng Trường',
    links: [
      { lead: 'Còn phân vân giữa trường công và trường tư?', label: 'THPT tư thục và công lập khác nhau thế nào', href: '/blog/truong-thpt-tu-thuc-tphcm/' },
      { lead: 'Tìm trường cho con vào lớp 6?', label: 'Top 10 trường THCS tư thục TP.HCM', href: '/blog/top-truong-thcs-tu-thuc-tphcm/' },
    ],
  },
  'truong-thcs-tu-thuc-tphcm': {
    h1: 'Có nên cho con học trường THCS tư thục? 4 câu hỏi ba mẹ nên tự trả lời trước khi chọn',
    title: 'Có nên cho con học THCS tư thục? 4 câu hỏi nên tự trả lời',
    description:
      'Có nên cho con học trường tư cấp 2? 4 câu hỏi nên tự trả lời trước khi đi xem trường: lý do thật sự, tài chính 4 năm, tính cách con và thời gian theo sát con.',
    links: [
      { lead: 'Đã quyết định và cần danh sách trường?', label: 'Top 10 trường THCS tư thục TP.HCM', href: '/blog/top-truong-thcs-tu-thuc-tphcm/' },
    ],
  },
  'top-truong-thcs-tu-thuc-tphcm': {
    // Phụ huynh gõ "trường cấp 2 tư thục" (≥2.000 lượt hiện/3 tháng) nhiều hơn "THCS", nên tên bài có cả hai.
    h1: 'Top 10 Trường Cấp 2 (THCS) Tư Thục TPHCM 2026: Đánh Giá Theo 5 Tiêu Chí',
    title: 'Top 10 Trường Cấp 2 Tư Thục TPHCM 2026: Đánh Giá 5 Tiêu Chí',
    description:
      '10 trường cấp 2 tư thục TPHCM: Việt Anh, Nguyễn Khuyến, Hồng Đức, Ngô Thời Nhiệm, Trần Cao Vân, Quốc Trí... So theo chương trình, ngoại ngữ, ngoại khoá.',
    links: [
      { lead: 'Chưa chắc trường tư có hợp với con?', label: 'Có nên cho con học THCS tư thục', href: '/blog/truong-thcs-tu-thuc-tphcm/' },
      { lead: 'Tìm trường cho con vào lớp 10?', label: 'Top 10 trường THPT tư thục TP.HCM', href: '/blog/top-truong-thpt-tu-thuc-tphcm/' },
      { lead: 'Tìm trường cho con vào lớp 1?', label: 'Top trường tiểu học tư thục TP.HCM', href: '/blog/top-truong-tieu-hoc-tu-thuc-tphcm/' },
    ],
  },
  'truong-tieu-hoc-tu-thuc-tphcm': {
    h1: 'Trường tư thục là gì? Tiểu học tư thục khác công lập ở đâu, nên chọn thế nào?',
    title: 'Trường tư thục là gì? Tiểu học tư khác công lập thế nào',
    description:
      'Trường tư thục do nhà đầu tư bỏ vốn và bảo đảm điều kiện hoạt động (Luật Giáo dục 2019). Tiểu học tư khác công lập ở 4 điểm, chọn theo đâu?',
    links: [
      { lead: 'Muốn xem cách học ở cấp 1?', label: 'Tiểu học Việt Anh', href: '/tieu-hoc/' },
      { lead: 'Cần danh sách trường để so sánh?', label: 'Top trường tiểu học tư thục TP.HCM', href: '/blog/top-truong-tieu-hoc-tu-thuc-tphcm/' },
      { lead: 'Con sắp vào lớp 10?', label: 'THPT tư thục và công lập khác nhau thế nào', href: '/blog/truong-thpt-tu-thuc-tphcm/' },
    ],
  },
  'top-truong-tieu-hoc-tu-thuc-tphcm': {
    // Danh sách trong bài có 6 trường và 2 nhóm trường, nên không ghi "Top 8 trường".
    h1: 'Top Trường Tiểu Học (Cấp 1) Tư Thục TPHCM 2026: Chọn Theo Tính Cách Và Nhu Cầu Của Con',
    title: 'Top Trường Tiểu Học (Cấp 1) Tư Thục TPHCM 2026: Chọn Theo Con',
    description:
      'Trường tiểu học tư thục TPHCM 2026: Việt Anh, Ngô Thời Nhiệm, Ruby School, Thanh Bình, Nguyễn Tri Phương... Nên chọn nơi nào khi con hiếu động hay nhút nhát?',
    links: [
      { lead: 'Còn phân vân giữa trường công và trường tư?', label: 'Tiểu học tư thục hay công lập', href: '/blog/truong-tieu-hoc-tu-thuc-tphcm/' },
      { lead: 'Tìm trường cho con vào lớp 6?', label: 'Top 10 trường THCS tư thục TP.HCM', href: '/blog/top-truong-thcs-tu-thuc-tphcm/' },
    ],
  },
  'truong-mam-non-tu-thuc-tphcm': {
    h1: 'Chọn trường mầm non tư thục: 3 sai lầm ba mẹ thường mắc khi lần đầu chọn trường cho con',
    title: 'Chọn trường mầm non tư thục: 3 sai lầm ba mẹ thường mắc',
    links: [
      { lead: 'Cần danh sách trường để so sánh?', label: 'Top trường mầm non tư thục TP.HCM', href: '/blog/top-truong-mam-non-tu-thuc-tphcm/' },
    ],
  },
  'top-truong-mam-non-tu-thuc-tphcm': {
    links: [
      { lead: 'Lần đầu chọn trường cho con?', label: '3 sai lầm ba mẹ thường mắc', href: '/blog/truong-mam-non-tu-thuc-tphcm/' },
      { lead: 'Muốn xem giờ học và mức phí của một trường?', label: 'Mầm non Việt Anh Gò Vấp', href: '/mam-non/' },
    ],
  },

  // ── Quốc tế, song ngữ ──
  'top-truong-quoc-te-tphcm-2026-2027': {
    title: 'Top trường quốc tế TP.HCM 2026–2027: danh sách và cách chọn',
    links: [
      { lead: 'Chỉ cần xem học phí?', label: 'Bảng học phí trường quốc tế TP.HCM', href: '/blog/hoc-phi-truong-quoc-te-tphcm-2026-2027/' },
      { lead: 'Muốn đối chiếu với trường liên cấp song ngữ?', label: 'Bảng học phí Trường Việt Anh', href: '/hoc-phi/' },
    ],
  },
  'hoc-phi-truong-quoc-te-tphcm-2026-2027': {
    links: [
      { lead: 'Muốn so sánh cả chương trình và cách chọn?', label: 'Top trường quốc tế TP.HCM', href: '/blog/top-truong-quoc-te-tphcm-2026-2027/' },
      { lead: 'Muốn đối chiếu với trường liên cấp song ngữ?', label: 'Bảng học phí Trường Việt Anh', href: '/hoc-phi/' },
    ],
  },
  'top-truong-song-ngu-tphcm-2026-2027': {
    // Bảng trong bài chỉ có hai hệ thống công bố học phí (Việt Anh, VAS), nên không gọi là "top".
    h1: 'Trường song ngữ ở TP.HCM 2026–2027: là gì, học phí bao nhiêu, chọn theo tiêu chí nào?',
    title: 'Trường song ngữ TP.HCM 2026–2027: là gì, học phí bao nhiêu?',
    description:
      'Trường song ngữ dạy chương trình Việt Nam kèm tiếng Anh tăng cường, con vẫn thi tốt nghiệp THPT. Học phí 2026–2027 của Việt Anh, VAS và 5 tiêu chí chọn trường.',
    links: [
      { lead: 'Còn phân vân giữa ba loại trường?', label: 'Công lập, song ngữ hay quốc tế', href: '/blog/chon-truong-cho-con-tphcm/' },
      { lead: 'Con đang ở tuổi mầm non?', label: 'Trường mầm non song ngữ là gì', href: '/blog/blog-truong-mam-non-song-ngu-la-gi/' },
    ],
  },
  'chon-truong-cho-con-tphcm': {
    h1: 'Chọn trường cho con ở TP.HCM: công lập, song ngữ hay quốc tế?',
    title: 'Công lập, song ngữ hay quốc tế: chọn trường nào ở TP.HCM?',
    links: [
      { lead: 'Đã nghiêng về song ngữ?', label: 'Học phí và 5 tiêu chí chọn trường song ngữ TP.HCM', href: '/blog/top-truong-song-ngu-tphcm-2026-2027/' },
    ],
  },
  'blog-truong-mam-non-song-ngu-la-gi': {
    title: 'Trường mầm non song ngữ là gì, học phí gồm những khoản nào?',
    links: [
      { lead: 'Tìm trường cho con từ lớp 1 trở lên?', label: 'Trường song ngữ TP.HCM: học phí và tiêu chí chọn', href: '/blog/top-truong-song-ngu-tphcm-2026-2027/' },
    ],
  },

  // ── Nội trú, học phí: bài blog so sánh hoặc bóc tách, trang chính của trường giữ ý riêng ──
  'top-truong-noi-tru-tphcm': {
    h1: 'Top 11 Trường Nội Trú TPHCM Tốt Nhất 2026: Thế Mạnh Từng Trường, Cách Chọn Theo Nhu Cầu',
    title: 'Top 11 Trường Nội Trú TPHCM Tốt Nhất 2026: Chọn Theo Nhu Cầu',
    description:
      'Trường nội trú TPHCM nào phù hợp? 11 trường cấp 2, cấp 3: Việt Anh, Nguyễn Khuyến, Hồng Đức, Quốc Trí, ESH... Chọn theo kỷ luật, tiếng Anh, ngân sách.',
    links: [
      { lead: 'Muốn biết một ngày nội trú và chi phí ở Trường Việt Anh?', label: 'Nội trú Trường Việt Anh, lớp 6–12', href: '/noi-tru/' },
      { lead: 'Chưa chắc con đã sẵn sàng ở nội trú?', label: 'Khi nào nên cho con học nội trú, khi nào chưa', href: '/blog/truong-noi-tru-tphcm/' },
    ],
  },
  'tong-chi-phi-mot-nam-hoc-viet-anh': {
    h1: 'Ngoài học phí, một năm học ở Trường Việt Anh còn tốn những khoản nào?',
    title: 'Ngoài học phí, một năm học Trường Việt Anh tốn thêm những gì?',
    description:
      'Ngoài học phí 109,9–164,8 triệu, một năm ở Việt Anh còn tiền ăn, tài liệu, dã ngoại, bảo hiểm; năm đầu thêm 7,4–8,4 triệu. Bảng cộng đủ cho lớp 1, 6, 10, 12.',
    links: [
      { lead: 'Chỉ cần xem học phí từng khối lớp?', label: 'Bảng học phí Trường Việt Anh 2026–2027', href: '/hoc-phi/' },
    ],
  },

  // ── Tiểu học tư thục theo khu vực: mỗi bài nêu điều riêng của nơi đó (số liệu QĐ 1883/QĐ-SGDĐT trong bài) ──
  'tieu-hoc-go-vap': {
    h1: '5 trường tiểu học tư thục ở Gò Vấp: chỉ tiêu lớp 1, học phí và cách chọn',
    title: '5 trường tiểu học tư thục ở Gò Vấp: chỉ tiêu lớp 1, học phí',
    description:
      'Bảng 5 trường tiểu học tư thục ở Gò Vấp năm 2026–2027: phường, chỉ tiêu lớp 1, học phí của 3 trường đã công bố, kèm tuyến lớp 1 công lập theo 6 phường mới.',
    links: [
      { lead: 'Nhà gần Bình Thạnh?', label: 'Hai trường tư có chỉ tiêu lớp 1 ở Bình Thạnh', href: '/blog/tieu-hoc-binh-thanh/' },
      { lead: 'Nhà gần Tân Bình?', label: 'Bốn trường tư có chỉ tiêu lớp 1 ở Tân Bình', href: '/blog/tieu-hoc-tan-binh/' },
    ],
  },
  'tieu-hoc-binh-thanh': {
    h1: 'Trường tiểu học tư thục ở Bình Thạnh: hai trường có chỉ tiêu lớp 1, đều ở phường Thạnh Mỹ Tây',
    title: 'Tiểu học tư thục Bình Thạnh: 2 trường có chỉ tiêu lớp 1',
    description:
      'Theo quyết định của Sở năm 2026, ở Bình Thạnh có Vinschool Central Park và Anh Quốc được giao chỉ tiêu lớp 1, đều tại Thạnh Mỹ Tây. Nhà ở xa nên tính sao?',
    links: [
      { lead: 'Nhà gần Gò Vấp?', label: '5 trường tiểu học tư thục ở Gò Vấp', href: '/blog/tieu-hoc-go-vap/' },
    ],
  },
  'tieu-hoc-tan-binh': {
    h1: 'Trường tiểu học tư thục ở Tân Bình: 4 trường, mỗi nơi chỉ nhận 14 đến 36 em lớp 1',
    title: 'Tiểu học tư thục Tân Bình: 4 trường, chỉ 14–36 suất lớp 1',
    description:
      'Thái Bình Dương, Thanh Bình, Việt Mỹ, Tesla mỗi nơi có 14–36 chỉ tiêu lớp 1 năm 2026, nên hỏi lịch nhận hồ sơ từ đầu năm. Kèm tuyến công lập 6 phường mới.',
    links: [
      { lead: 'Nhà gần Gò Vấp?', label: '5 trường tiểu học tư thục ở Gò Vấp', href: '/blog/tieu-hoc-go-vap/' },
    ],
  },
  'tieu-hoc-binh-tan': {
    h1: 'Trường tiểu học tư thục ở Bình Tân: chỉ tiêu lớp 1, chi phí cả năm và chuyện đường xa',
    title: 'Trường tiểu học ở Bình Tân: trường tư nào tuyển lớp 1?',
    description:
      'Chỉ tiêu lớp 1 năm 2026 ở Bình Tân: Ngô Thời Nhiệm 280, Trí Tuệ Việt 120, Chu Văn An 60. Kèm chi phí cả năm ở Việt Anh Tân Tạo và tuyến công lập 5 phường.',
    links: [
      { lead: 'Nhà gần Tân Phú?', label: 'Trường tư nào ở Tân Phú được tuyển lớp 1', href: '/blog/tieu-hoc-tan-phu/' },
    ],
  },
  'tieu-hoc-tan-phu': {
    h1: 'Trường tiểu học tư thục ở Tân Phú: trường nào thật sự được tuyển lớp 1?',
    title: 'Tiểu học tư thục Tân Phú: trường nào thật sự tuyển lớp 1?',
    description:
      'Ở Tân Phú năm 2026, Quốc tế Canada, Nam Úc, Hòa Bình, Tre Việt có chỉ tiêu lớp 1. Ba trường khác có chữ "Tiểu học" trong tên nhưng không được giao lớp 1.',
    links: [
      { lead: 'Nhà gần Bình Tân?', label: 'Trường tiểu học tư thục ở Bình Tân', href: '/blog/tieu-hoc-binh-tan/' },
    ],
  },

  // ── Hiện nhiều, ít người bấm: title và mô tả nói thẳng câu trả lời có trong bài ──
  'hoc-phi-truong-thpt-tu-thuc-tphcm': {
    // Bài chia theo 3 mức, không có bảng từng trường.
    h1: 'Học Phí Trường THPT Tư Thục TPHCM 2026: 3 Mức Học Phí Và Tổng Chi Phí 3 Năm Cấp 3',
    title: 'Học Phí Trường THPT Tư Thục TPHCM 2026: 3 Mức, Chi Phí 3 Năm',
    description:
      'Học phí THPT tư thục TPHCM 2026: 2–5, 5–10 hoặc 10–15+ triệu/tháng. Với mức 7 triệu, cộng bán trú, sách, dã ngoại, luyện thi là khoảng 337 triệu cho 3 năm.',
  },
  'hoc-phi-truong-mam-non-tu-thuc-tphcm': {
    title: 'Học phí mầm non tư thục TPHCM 2026: bao nhiêu một tháng?',
    description:
      'Học phí mầm non tư thục TPHCM 2026: 2–4, 4–8 hoặc 8–15+ triệu/tháng. Mỗi mức gồm gì, khoản dễ bị quên (ăn sáng, xe, ngoại khóa) và cách chọn vừa sức.',
    links: [
      { lead: 'Muốn xem giờ học và mức phí của một trường?', label: 'Mầm non Việt Anh Gò Vấp', href: '/mam-non/' },
    ],
  },
  'tong-chi-phi-that-hoc-truong-cong': {
    title: 'Học trường công một năm tốn bao nhiêu? Bảng tính tự điền',
    description:
      'Học phí chỉ là phần nhỏ: học thêm phổ biến 10–40 triệu, trung tâm tiếng Anh 15–40 triệu mỗi năm. Bảng tính để gia đình tự cộng đủ chi phí học trường công.',
  },
  'blog-lien-cap-vs-chuyen-truong': {
    h1: 'Học liên cấp hay chuyển trường giữa chừng: khi nào chuyển là hợp lý?',
    title: 'Học liên cấp hay chuyển trường: khi nào chuyển là hợp lý?',
    description:
      'Chuyển trường ít xáo trộn nhất vào hè hoặc lúc lên lớp 6, lớp 10. Ba cái giá khi chuyển giữa năm, ba việc nên làm trước và điều trường liên cấp giúp con tránh.',
    links: [
      { lead: 'Đã quyết định chuyển?', label: 'Thủ tục chuyển trường giữa năm học', href: '/blog/chuyen-truong-giua-nam-hoc/' },
    ],
  },
  'chuyen-truong-giua-nam-hoc': {
    title: 'Chuyển trường giữa học kỳ được không? Thủ tục, hồ sơ mới',
    description:
      'Theo Thông tư 15/2026, hồ sơ chuyển trường còn 3 loại giấy và không còn khung thời gian cứng. Thủ tục từng bước và cách giúp con theo kịp bài.',
    links: [
      { lead: 'Còn phân vân có nên chuyển?', label: 'Học liên cấp hay chuyển trường', href: '/blog/blog-lien-cap-vs-chuyen-truong/' },
    ],
  },
  'khong-hoc-mam-non-co-vao-lop-1-duoc-khong': {
    title: 'Không học mầm non có vào lớp 1 được không? Được, cần chuẩn bị gì',
    description:
      'Được. Trẻ đủ 6 tuổi tính theo năm vẫn vào lớp 1 dù chưa học mầm non. Cần chuẩn bị 4 việc: tự phục vụ, chịu được cảm xúc, tập trung 15–20 phút, ngủ đủ giấc.',
    links: [
      { lead: 'Cần biết tháng nào làm việc gì?', label: 'Lịch 12 tháng chuẩn bị cho con vào lớp 1', href: '/blog/chuan-bi-gi-truoc-khi-vao-lop-1/' },
    ],
  },
  'chuan-bi-gi-truoc-khi-vao-lop-1': {
    title: 'Chuẩn bị gì cho bé vào lớp 1? Checklist và lịch 12 tháng',
    description:
      'Bé vào lớp 1 cần chuẩn bị gì? Danh sách việc cần làm: tự phục vụ, cảm xúc, cầm bút, tập trung 15–20 phút, ngủ đủ giấc. Có lịch từng tháng và cách đăng ký lớp 1.',
    links: [
      { lead: 'Con chưa từng đi mẫu giáo?', label: 'Không học mầm non có vào lớp 1 được không', href: '/blog/khong-hoc-mam-non-co-vao-lop-1-duoc-khong/' },
    ],
  },
  'day-con-dung-ai-dung-cach': {
    h1: 'Dạy con dùng AI đúng cách: quy tắc đèn giao thông và 5 việc cha mẹ nên làm',
    title: 'Dạy con dùng AI đúng cách: quy tắc đèn giao thông và 5 việc',
    description:
      'Đèn đỏ con tự làm, đèn vàng làm trước rồi mới hỏi AI, đèn xanh dùng thoải mái. Quy tắc dễ nhớ và 5 việc cha mẹ làm ngay tuần này để con không lệ thuộc AI.',
    links: [
      { lead: 'Muốn đọc kỹ nghiên cứu?', label: 'Dùng AI sai cách, điểm thi giảm 20%', href: '/blog/cho-con-dung-ai-sai-cach-diem-thi-giam-20/' },
    ],
  },
  'cho-con-dung-ai-sai-cach-diem-thi-giam-20': {
    h1: 'Cho con dùng AI sai cách, điểm thi có thể giảm 20%: nghiên cứu 26.000 học sinh nói gì?',
    title: 'Dùng AI làm bài tập, điểm thi giảm 20%: nghiên cứu nói gì?',
    description:
      'Nghiên cứu 26.000 học sinh Trung Quốc: dùng AI, điểm bài tập tăng 18% nhưng điểm thi giảm 20%. Nhóm dùng AI để hiểu bài thì không giảm. Khác nhau ở đâu?',
    links: [
      { lead: 'Cần cách làm ở nhà?', label: 'Dạy con dùng AI đúng cách', href: '/blog/day-con-dung-ai-dung-cach/' },
    ],
  },
  'con-dung-chatgpt-lam-bai-tap': {
    title: 'Con dùng ChatGPT làm bài tập được không? Thang A0–A4',
    description:
      'Được, nếu đề bài cho phép (mức A2 trở lên); bài kiểm tra, bài thi thì không. Giải thích thang A0–A4 và 4 việc cha mẹ làm ở nhà để con vẫn tự học.',
  },
  'ai-lam-ho-bai-dau-hieu-va-cach-sua': {
    title: 'AI làm hộ bài: dấu hiệu nhận biết và cách sửa cho con',
    description:
      'Con để AI làm hộ bài tập? Các dấu hiệu cha mẹ dễ nhận ra ở nhà và cách sửa từng bước để con tự làm bài, dùng AI để hiểu bài chứ không chép.',
  },
  'ai-o-truong-tieu-hoc-man-hinh': {
    title: 'AI ở trường tiểu học: con dùng đến đâu, 5 câu nên hỏi trường',
    description:
      'Trẻ tiểu học không nên dùng ChatGPT một mình; UNESCO đề xuất ngưỡng 13 tuổi. Ở trường, AI nên nằm trong tay cô. 5 câu hỏi để biết trường có quản AI kỹ không.',
  },
  'may-tiet-tieng-anh-mot-tuan-la-du': {
    title: 'Mấy tiết tiếng Anh một tuần là đủ? Số tiết từ lớp 3 đến lớp 12',
    description:
      'Chương trình phổ thông có 4 tiết tiếng Anh mỗi tuần ở lớp 3–5 và 3 tiết ở lớp 6–12, cộng khoảng 796 giờ. Vì sao đủ giờ mà nhiều em vẫn chưa đạt bậc B2?',
  },
  'lop-may-thi-cambridge-starters-movers-flyers': {
    title: 'Lớp mấy thi Cambridge Starters, Movers, Flyers? Tuổi, lệ phí',
    description:
      'Không có lớp quy định: thường 7–8 tuổi thi Starters, 8–11 Movers, 9–12 Flyers, lệ phí 850.000–1.550.000 đồng. Nên thi khi đề mẫu đạt 4–5 khiên mỗi kỹ năng.',
  },
  'cach-tinh-diem-tuyen-sinh-lop-10': {
    title: 'Cách tính điểm tuyển sinh lớp 10: công thức, đặt nguyện vọng',
    description:
      'Điểm xét tuyển lớp 10 = Văn + Toán + Ngoại ngữ + điểm ưu tiên; TP.HCM tính cả ba môn hệ số 1. Ba chỗ hay tính sai và cách đặt ba nguyện vọng cho an toàn.',
  },
  'thi-tuyen-sinh-lop-10-bi-kip-rinh-diem-cao-toan-van-anh': {
    h1: 'Ôn thi vào lớp 10 đều cả ba môn Toán, Văn, Anh: 6 việc nên làm',
    title: 'Cách ôn thi vào lớp 10 đều cả Toán, Văn, Anh: 6 việc nên làm',
    description:
      'Ôn thi lớp 10 ba môn Toán, Văn, Anh: xem môn nào yếu để chia giờ, cách ôn riêng từng môn, xen kẽ các môn trong ngày và luyện đề theo đúng lịch thi thật.',
  },
  'chon-truong-thpt-cho-con-lop-9': {
    h1: 'Chọn trường THPT cho con lớp 9: 4 điều cần cân nhắc cùng lúc',
    title: 'Chọn trường THPT cho con lớp 9: 4 điều cần cân nhắc',
    description:
      'Chọn trường THPT cho con lớp 9 theo bốn điều: học thuật, hướng đi sau lớp 12, môi trường và chi phí ba năm. Kèm bảng việc nào con quyết, việc nào cha mẹ quyết.',
  },
  'con-lop-10-11-hoc-trong-mo-ho': {
    h1: 'Con lớp 10, 11 học trong mơ hồ, không biết học để làm gì: 5 dấu hiệu và cách gỡ',
    title: 'Con lớp 10, 11 không biết học để làm gì: 5 dấu hiệu, cách gỡ',
  },
  '3-dieu-con-can-truoc-khi-vao-lop-6': {
    title: '3 điều con cần có trước khi vào lớp 6 và cách rèn trong hè',
    description:
      'Trước lớp 6, con cần tự quản lý thời gian và đồ dùng, tự đọc đề và kiểm tra bài, sẵn sàng với nhiều thầy cô mới. Việc nên làm và 3 việc nên tránh trong hè.',
  },
  'dear-la-gi-gio-doc-sach-moi-ngay': {
    title: 'DEAR là gì? Giờ đọc sách mỗi ngày ở trường và cách làm ở nhà',
    description:
      'DEAR là viết tắt của Drop Everything And Read: cả trường dừng mọi việc để đọc sách 15–30 phút mỗi ngày, không chấm điểm. Ở nhà có thể bắt đầu từ 10 phút.',
  },
  '4-bi-kip-de-tap-trung-tot-hon': {
    title: '4 bí kíp để tập trung tốt hơn khi học: học ngắn, nghỉ đều',
    description:
      'Giúp con tập trung khi học: cất điện thoại trước giờ học, học 25–45 phút rồi nghỉ 5–10 phút, đặt mục tiêu cụ thể cho mỗi buổi và đọc sách liền mạch hằng ngày.',
  },
  'cach-de-hoc-gioi-10-buoc-tao-hung-thu-trong-hoc-tap': {
    title: '10 bước tạo hứng thú trong học tập để con tự muốn học',
    description:
      'Con chỉ học khi bị nhắc? 10 bước tạo hứng thú học tập: nối bài học với sở thích, cho con đặt câu hỏi và tự chọn, ghi nhận nỗ lực chứ không chỉ điểm số.',
  },
  'cach-hoc-gioi-toan': {
    h1: 'Cách học giỏi Toán: 6 cách xây dựng tư duy toán học cho con từ sớm',
    title: 'Cách học giỏi Toán: 6 cách xây tư duy toán cho con từ sớm',
    description:
      'Con sợ Toán thường do cách tiếp cận chứ không do môn học. 6 cách gỡ: gắn Toán với việc hằng ngày, hỏi "vì sao", cho con thử sai, học qua trò chơi, khen nỗ lực.',
  },
  '7-dieu-phu-huynh-can-biet-sgk-thong-nhat-2026': {
    title: 'Sách giáo khoa thống nhất 2026–2027: 7 điều phụ huynh cần biết',
    description:
      'Từ năm học 2026–2027 cả nước dùng một bộ sách "Kết nối tri thức với cuộc sống" (Quyết định 3588). Vì sao đổi, sách cũ dùng được không, 6 việc nên làm ngay.',
  },
  // ── Hiện nhiều mà ít người bấm, đợt 3: title chung chung hoặc bị cắt giữa câu ──
  'khong-dau-lop-10-nen-hoc-truong-gi': {
    title: 'Không đậu lớp 10 nên học trường gì? 4 hướng vẫn lên được đại học',
    description:
      'Không đậu lớp 10 công lập, con còn 4 hướng: nguyện vọng bổ sung, giáo dục thường xuyên, trường nghề, trường tư. Cách chọn và việc cần làm trước trong tuần này.',
  },
  'phan-luong-sau-thcs-la-gi': {
    title: 'Phân Luồng Sau THCS Là Gì? Các Hướng Đi Sau Lớp 9',
    description:
      'Phân luồng sau THCS là gì? Hiểu đúng phân luồng học sinh, các luồng đi sau lớp 9 (GDTX, học nghề, tư thục, mô hình 9+) và cách giúp con học lên cao.',
  },
  'bang-dai-hoc-top-68-du-hoc-ban-phan': {
    title: 'Du học bán phần là gì? Điều kiện và cách chuẩn bị từ lớp 6',
    description:
      'Du học bán phần là học 2–3 năm đầu ở Việt Nam rồi chuyển tiếp sang trường đối tác nhận bằng. Cần IELTS từ 6.0, tư duy độc lập và thói quen tự quản lý.',
  },
  'kinh-nghiem-lam-bai-thi-mon-toan': {
    title: 'Hiểu bài mà thi Toán vẫn mất điểm? 7 kinh nghiệm làm bài',
    description:
      'Câu chắc làm trước, câu khó làm sau, viết đủ từng bước để giữ điểm thành phần. 7 kinh nghiệm làm bài thi Toán và cách chữa lỗi hiểu bài nhưng hay tính sai.',
  },
  'bi-quyet-hoc-gioi-cho-hoc-sinh-lop-10': {
    title: 'Lớp 9 học giỏi, lên lớp 10 đuối? 7 cách học cho con theo kịp',
    description:
      'Đầu lớp 10 điểm tụt là chuyện thường gặp. 7 cách học giỏi lớp 10: tự học 30–60 phút mỗi tối, hiểu bản chất, học nhóm đúng cách, và phần việc của cha mẹ.',
  },
  'thoi-gian-hoc-bai-tot-nhat-va-phuong-phap-hoc-tap-nho-bai-lau': {
    title: 'Học bài lúc mấy giờ dễ nhớ nhất? Cách tìm giờ vàng của con',
    description:
      'Sáng hay tối đều được, miễn là lúc con tỉnh táo nhất. Cách tìm khung giờ đó, học 45–50 phút nghỉ 10 phút, và lịch ôn sau 1 ngày, vài ngày, 1 tuần để nhớ lâu.',
  },
  'phuong-phap-lay-hoc-sinh-lam-trung-tam': {
    title: 'Lấy học sinh làm trung tâm là gì? Đặc điểm và cách nhận biết',
    description:
      'Lấy học sinh làm trung tâm là dạy theo nhu cầu và cách học của từng em, giáo viên hướng dẫn. 4 đặc điểm, khác gì lớp truyền thống, dấu hiệu khi đi thăm lớp.',
  },
  'cach-hoc-gioi-mon-toan-lop-10-hieu-qua': {
    title: 'Mất gốc Toán, lên lớp 10 học lại kịp không? 6 cách học',
    description:
      'Học lại kịp nếu lấp lỗ hổng từ gốc. 6 cách học Toán lớp 10: ôn lại phần yếu ở cấp 2, hiểu công thức, luyện từ dễ đến khó, giữ một cuốn sổ ghi lỗi sai.',
  },
  // ── Cụm nội trú: mọi bài về nội trú dẫn về trang chính /noi-tru/ (18/12/2026) ──
  'hoc-phi-truong-noi-tru-tphcm': {
    links: [{ lead: 'Muốn xem một ngày ở nội trú và chi phí ở của một trường cụ thể?', label: 'Trường nội trú Việt Anh TP.HCM, lớp 6–12', href: '/noi-tru/' }],
  },
  'truong-noi-tru-tphcm': {
    h1: 'Trường Nội Trú TPHCM: Khi Nào Nên Cho Con Học, Khi Nào Chưa?',
    title: 'Trường Nội Trú TPHCM: Khi Nào Nên Cho Con Học, Khi Nào Chưa?',
    description: 'Trường nội trú TPHCM là gì, có nên cho con học? 4 dấu hiệu con sẵn sàng, 3 lúc nên hoãn, lịch một ngày nội trú và tiền ở mỗi tháng tại Gò Vấp, Bình Tân.',
    links: [
      { lead: 'Đang tìm trường nội trú cấp 2, cấp 3 cho con?', label: 'Nội trú Trường Việt Anh tại Gò Vấp và Bình Tân', href: '/noi-tru/' },
      { lead: 'Đã quyết định cho con ở nội trú và cần danh sách trường?', label: 'Top 11 trường nội trú TPHCM', href: '/blog/top-truong-noi-tru-tphcm/' },
    ],
  },
  'dang-ky-truong-noi-tru-tphcm-2026': {
    links: [{ lead: 'Muốn đi xem phòng ở và lịch một ngày trước khi đăng ký?', label: 'Trường nội trú TP.HCM: tham quan và đăng ký tại Việt Anh', href: '/noi-tru/' }],
  },
  'nhung-uu-diem-cua-giao-duc-truong-noi-tru': {
    links: [{ lead: 'Xem nội trú thật vận hành ra sao ở một trường TP.HCM:', label: 'Nội trú Việt Anh, lớp 6–12', href: '/noi-tru/' }],
  },
  'van-hoa-tu-lap-qua-lop-hoc-truong-noi-tru': {
    links: [{ lead: 'Con lớp 6 có quá nhỏ để ở nội trú không?', label: 'Trường nội trú Việt Anh trả lời từng câu', href: '/noi-tru/' }],
  },
  'cha-me-giu-ket-noi-voi-con-o-noi-tru': {
    links: [{ lead: 'Bố mẹ giữ liên lạc với con ở nội trú Việt Anh thế nào?', label: 'Lịch một ngày và cách trường báo tin cho gia đình', href: '/noi-tru/' }],
  },
  'che-do-hoc-noi-tru-tai-cac-truong-cong-lap': {
    links: [{ lead: 'Muốn so với nội trú ở trường tư tại TP.HCM?', label: 'Nội trú Trường Việt Anh, lớp 6–12', href: '/noi-tru/' }],
  },
  'gioi-thieu-cac-truong-noi-tru-nuoc-ngoai': {
    links: [{ lead: 'Muốn con quen nội trú trong nước trước khi đi du học?', label: 'Trường nội trú tại TP.HCM, lớp 6–12', href: '/noi-tru/' }],
  },
  // ── Đợt 21/12/2026: title theo đúng câu người đọc gõ (Search Console 28 ngày) ──
  'tien-tieu-hoc-la-gi': {
    title: 'Tiền tiểu học là gì? Học gì và chuẩn bị ra sao trước lớp 1',
    description:
      'Tiền tiểu học là giai đoạn trước lớp 1, khi trẻ xây ngôn ngữ, thói quen và tự lập qua học mà chơi. Ba mẹ nên bắt đầu từ đâu và tránh điều gì.',
  },
  'day-hoc-theo-nhom-va-du-an-pbl': {
    title: 'Học theo nhóm và dạy học dự án (PBL): cách làm đúng',
    description:
      'Vì sao học theo nhóm hay rơi vào cảnh một bạn làm hết, dạy học dự án (PBL) khác ở đâu và cách nhận ra một dự án thật.',
  },
  'day-hoc-tich-hop-va-clil-la-gi': {
    title: 'Dạy học tích hợp và CLIL là gì? Khác nhau và ví dụ trong lớp',
    description:
      'Dạy học tích hợp là gì, CLIL là gì? CLIL là học nội dung môn học bằng ngoại ngữ, khác dạy học tích hợp ở đâu và ba mẹ nhận ra trong lớp thế nào.',
  },
  'code-org-la-gi': {
    title: 'Code.org là gì? Nay là CodeAI, cách học lập trình miễn phí',
    description:
      'Code.org là nền tảng học lập trình miễn phí cho trẻ, nay đổi tên thành CodeAI. Cách đăng ký, khóa học chia theo độ tuổi và nên cho con bắt đầu từ đâu.',
    links: [
      { lead: 'Đang phân vân giữa các nền tảng miễn phí và lớp học thật?', label: 'Khan Academy, Code.org hay lớp học thật', href: '/blog/khan-academy-vs-code-org-vs-lop-hoc-that/' },
    ],
  },
  'khan-academy-vs-code-org-vs-lop-hoc-that': {
    links: [
      { lead: 'Muốn biết Code.org là gì, con mấy tuổi học được gì và bắt đầu thế nào?', label: 'Code.org là gì? Hướng dẫn cho phụ huynh', href: '/blog/code-org-la-gi/' },
    ],
  },
  'so-sanh-viet-anh-ngo-thoi-nhiem': {
    title: 'Học phí Ngô Thời Nhiệm 2026–2027 so với Việt Anh',
    links: [
      { lead: 'Cần học phí từng lớp?', label: 'Bảng học phí Trường Việt Anh', href: '/hoc-phi/' },
    ],
  },
  'tu-hoc-o-cap-2-bat-dau-tu-dau': {
    title: 'Tự học ở cấp 2: bắt đầu từ đâu khi con còn phải nhắc?',
  },
  'truong-quoc-te-viet-anh-6-buoc-giup-hoc-tieng-anh-hieu-qua': {
    title: 'Cách học tiếng Anh hiệu quả cho người mới bắt đầu: 6 bước',
  },
  'phuong-phap-day-hoc-truc-quan': {
    h1: 'Trực quan là gì? Phương pháp dạy học trực quan, ví dụ và cách dùng đúng',
    title: 'Trực quan là gì? Phương pháp dạy học trực quan và ví dụ',
    description:
      'Trực quan là quan sát trực tiếp sự vật thay vì chỉ nghe mô tả. Trong dạy học: vật thật, hình ảnh, mô hình, sơ đồ. Có mấy loại và bốn nguyên tắc dùng đúng.',
  },
  'grit-ben-bi-la-gi-duckworth-noi-gi': {
    title: 'Grit là gì? Nghĩa tiếng Việt là bền bỉ, Duckworth nói gì',
    description:
      'Grit nghĩa là sự bền bỉ: đam mê cộng kiên trì cho mục tiêu dài hạn, theo Angela Duckworth. Phần còn đúng, phần bị phản biện và cách rèn grit cho con.',
    links: [
      { lead: 'Muốn biết Việt Anh ghi nhận sự bền bỉ của học sinh thế nào?', label: 'Học bổng GRIT của Trường Việt Anh', href: '/hoc-bong/' },
    ],
  },
  'thuyet-da-tri-tue-gardner-la-gi': {
    title: 'Thuyết đa trí tuệ của Gardner là gì? 8 loại trí tuệ',
    description:
      'Thuyết đa trí tuệ của Howard Gardner là gì? Xem 8 loại trí tuệ, vì sao không phải phong cách học, điểm bị phê bình và cách cha mẹ dùng đúng.',
  },
  'tro-choi-cho-tre-mam-non-theo-do-tuoi': {
    title: 'Trò chơi cho trẻ mầm non theo độ tuổi: 2, 3, 4, 5 tuổi chơi gì?',
    description:
      'Trẻ mầm non 2–5 tuổi chơi gì? Trò chơi vận động và trò chơi dân gian chia theo từng tuổi, chơi được cả khi nhà chật, kèm mức vận động mỗi ngày WHO khuyến nghị.',
  },
  'tam-ly-tre-2-5-tuoi': {
    title: 'Tâm lý trẻ 2 tuổi đến 5 tuổi: đặc điểm từng năm',
    description:
      'Tâm lý trẻ 2 tuổi, 2,5 tuổi đến 5 tuổi: mốc từng năm theo CDC 2022, vì sao con ăn vạ, khóc khi mới đi học và khi nào nên gặp chuyên gia.',
  },
  'hoc-phi-truong-nguyen-khuyen-noi-tru': {
    title: 'Học phí Nguyễn Khuyến 2026–2027: nội trú từ 10,99 triệu/tháng',
  },
  'cam-nang-kinh-nghiem-cho-be-di-nha-tre-lan-dau-danh-cho-phu-huynh': {
    title: 'Cách chuẩn bị cho bé đi nhà trẻ lần đầu, từng bước',
  },
  // ── Tỉ lệ click thấp: tiêu đề và mô tả AEO đề xuất, chủ web duyệt 27/12/2026 ──
  'phu-huynh-quan-tam-den-ket-qua-hoc-tap-hon-niem-vui-cua-tre': {
    title: 'Áp lực điểm số là gì? Cha mẹ cân bằng điểm và niềm vui',
    description:
      'Áp lực điểm số là gì và ảnh hưởng thế nào đến con? Xem 6 cách giúp cha mẹ cân bằng kết quả học tập với niềm vui của con, kèm giải đáp thắc mắc thường gặp.',
  },
  'tam-ly-tre-6-10-tuoi': {
    // Chỉ đổi title và mô tả, giữ H1 của CMS (việc #61).
    title: 'Tâm lý trẻ lớp 1 đến lớp 5 (6–10 tuổi): đặc điểm từng lớp',
    description:
      'Tâm lý trẻ 6 tuổi đến 10 tuổi qua từng lớp 1–5: vì sao con hay so sánh với bạn, đừng dán nhãn tính cách, và 4 việc cha mẹ nên làm mỗi ngày.',
  },
  'quyet-dinh-2422-giao-duc-ai-tom-tat-cho-phu-huynh': {
    title: 'Quyết định 2422/QĐ-BGDĐT về giáo dục AI: Phụ huynh cần biết',
    description:
      'Quyết định 2422/QĐ-BGDĐT: học sinh lớp 1–12 học tối thiểu 12 tiết AI/năm từ 2026–2027. Có thi không, tốn phí không, học gì? Tóm tắt 5 phút cho phụ huynh.',
  },
  'doc-bang-diem-cua-con-the-nao': {
    title: 'Cách đọc bảng điểm của con: điểm số đo được gì?',
    description:
      'Cách đọc bảng điểm của con: điểm số đo được gì, không đo được gì. Hướng dẫn đọc bảng điểm tiểu học theo Thông tư 27, học bạ THCS–THPT theo Thông tư 22.',
  },
  '7-cau-hoi-nen-hoi-truong-thcs': {
    title: '7 câu hỏi nên hỏi trường THCS: sĩ số, học phí, quy trình',
    description:
      '7 câu hỏi nên hỏi trường THCS khi đi tham quan: sĩ số thật, học phí trọn gói, cách trường xử lý khi con tụt lại. Kèm cách nhận ra câu trả lời cho có.',
  },
  'ky-nang-song-chia-khoa-then-chot-dan-den-thanh-cong': {
    title: 'Kỹ năng sống là gì? 6 kỹ năng quan trọng cho con',
    description:
      'Kỹ năng sống là gì và vì sao quan trọng không kém kiến thức? Tìm hiểu 6 kỹ năng cần trang bị cho con và cách cha mẹ nuôi dưỡng tại nhà.',
  },
  'khoan-thu-dau-nam-2026-2027-tphcm': {
    title: 'Khoản thu đầu năm học 2026-2027 TP.HCM: mức trần tiểu học',
    description:
      'Hướng dẫn các khoản thu đầu năm học 2026-2027 TP.HCM: bảng mức trần mầm non, tiểu học, 3 nhóm khoản thu và quyền của phụ huynh. Khoản nào có trần?',
  },
  'growth-mindset-tu-duy-phat-trien-la-gi': {
    title: 'Growth mindset là gì? Dweck nói gì, nghiên cứu sửa gì',
    description:
      'Growth mindset (tư duy phát triển) của Carol Dweck là gì, khác fixed mindset ra sao, nghiên cứu 2018–2019 nói gì và cha mẹ dạy con thế nào cho đúng.',
  },
  'bi-quyet-on-thi-lop-10-hieu-qua': {
    title: 'Cách ôn thi vào lớp 10 hiệu quả: khung 3 giai đoạn',
    description:
      'Cách ôn thi vào 10 hiệu quả: khung 3 giai đoạn, sổ lỗi sai, chiến thuật riêng cho Văn, Toán, Anh và cách ba mẹ đồng hành để con tăng điểm.',
  },
  // ── Đợt 28/12/2026: thêm 6 bài ít người bấm. Chỉ đổi title và mô tả (giữ H1 của CMS); mọi ý đã đối chiếu với chữ trên trang ──
  'co-nen-chuyen-truong-giua-nam': {
    title: 'Có nên chuyển trường giữa năm cho con? Khi nào nên chờ',
    description:
      'Trừ chuyện an toàn, chỉ nên chuyển khi con khó khăn kéo dài trên 4 đến 6 tuần dù đã trao đổi với trường. Xem 5 dấu hiệu và 4 tình huống nên chờ.',
  },
  'so-sanh-viet-anh-va-pathway-tue-duc': {
    title: 'Học phí Pathway Tuệ Đức và Việt Anh lớp 6-12, 2026-2027',
    description:
      'Lớp 6: Pathway Tuệ Đức cơ sở Phước Bình 104,5 triệu, Việt Anh 125,8 triệu/năm, chưa gồm ăn. Xem học phí đến lớp 12 và cách đọc bảng phí nhiều cơ sở.',
  },
  'truong-tieu-hoc-tu-thuc-quan-12': {
    title: 'Trường tiểu học tư thục Quận 12: 5 tiêu chí chọn cho con',
    description:
      'Xét theo thứ tự: quãng đường, sĩ số, chương trình, tổng chi phí cả năm và cách trường xử lý khi con gặp khó. Có 4 bước tự kiểm chứng từng trường.',
  },
  'truong-hoc-ung-dung-ai-tieu-chi-danh-gia': {
    // Trang này dùng đoạn tóm tắt làm đoạn mở đầu dưới H1, nên mô tả cũng hiện trên trang.
    title: 'Trường học ứng dụng AI: 7 tiêu chí nhận ra trường làm thật',
    description:
      'Con dùng AI ở tiết nào, giáo viên được đào tạo ra sao, AI đặt câu hỏi hay đưa đáp án? 7 tiêu chí và bảng đối chiếu để mang theo khi đi thăm trường.',
  },
  'so-sanh-viet-anh-nam-viet': {
    title: 'Học phí trường Nam Việt 2026-2027 so với Việt Anh Gò Vấp',
    description:
      'Lớp 1: Nam Việt hệ Song ngữ Cambridge khoảng 9,9 triệu/tháng, Việt Anh 109,9 triệu/năm. Xem học phí lớp 1 đến 12, hệ chương trình Bộ và chuyện nội trú.',
  },
  'sgk-thong-nhat-2026-thpt': {
    // Trang này dùng đoạn tóm tắt làm đoạn mở đầu dưới H1, nên mô tả cũng hiện trên trang.
    title: 'SGK thống nhất 2026 cấp THPT: lớp 12 cần chuẩn bị gì?',
    description:
      'Sách giáo khoa thống nhất tác động khác nhau đến từng khối, lớp 12 chịu nặng nhất. Xem bảng 4 nhóm học sinh, chiến lược 4Đ và các mốc ôn thi 2027.',
  },
  // ── Đợt #46: 5 bài tỉ lệ click thấp. Chỉ đổi title và mô tả, giữ H1 của CMS ──
  'con-mat-goc-tieng-anh-giua-cap-90-ngay': {
    title: 'Con mất gốc tiếng Anh giữa cấp: lộ trình 90 ngày',
    description:
      'Con mất gốc tiếng Anh giữa cấp? Cách tìm đúng lỗ hổng từ vựng nền và lộ trình 90 ngày chia 3 chặng để vá nền, kèm việc cha mẹ nên và không nên làm.',
  },
  'cam-con-yeu-som-phu-huynh-co-the-gat-trai-dang': {
    title: 'Hiệu ứng trái cấm: vì sao cấm con yêu sớm phản tác dụng',
    description:
      'Hiệu ứng trái cấm khiến con ngừng kể, không ngừng yêu. Xem 5 nguyên tắc đồng hành khi con rung động tuổi mới lớn, giữ an toàn mà không mất kết nối.',
  },
  'du-hoc-can-ielts-may-diem-visa-va-truong': {
    title: 'Du học cần IELTS bao nhiêu? B2 tương đương 5.5–6.5',
    description:
      'Du học cần IELTS bao nhiêu điểm? Visa Anh đòi CEFR B2 (IELTS 5.5–6.5), trường thường đòi cao hơn. Xem điểm visa và điểm trường khác nhau thế nào.',
  },
  'ai-trong-giao-duc-viet-nam-2026-toan-canh': {
    title: 'AI trong giáo dục Việt Nam 2026: 12 tiết/năm và việc cần làm',
    description:
      'AI trong giáo dục Việt Nam 2026: QĐ 2422 bắt buộc 12 tiết AI/năm lớp 1–12. Xem chính sách, số liệu, rủi ro và 5 việc phụ huynh nên làm cho con.',
  },
  'so-sanh-khung-ai-bo-gddt-unesco-viet-anh': {
    title: 'Quan điểm UNESCO về trọng tâm phát triển AI là gì?',
    description:
      'Theo UNESCO, trọng tâm hàng đầu khi phát triển và ứng dụng AI là con người, đạo đức đi trước kỹ thuật. So sánh với khung 12 tiết của Bộ GDĐT.',
  },
  'tuoi-day-thi-va-chuyen-dong-hanh-cung-con-cap-2': {
    // Mô tả cũ hứa nói về cảm xúc, ý này chỉ có một câu trong mục hỏi đáp (mục sẽ bỏ khi bỏ đoạn chép).
    description:
      'Tuổi teen càng bị ép càng đóng lại. Đồng hành cùng con cấp 2 bằng dẫn dắt có lý lẽ, giúp con hiểu vùng ảnh hưởng của mình, đặt mục tiêu và làm chủ quyết định.',
  },
};

/** Bài đã gộp (301) không hiện trong trang blog, danh mục và mục bài liên quan. */
export const isMergedPost = (post: { slug: string }) => `/blog/${post.slug}` in REDIRECTS_MERGED_2026_12_16;

/** Áp H1 và mô tả đã tách ý lên bài lấy từ CMS (dùng chung cho trang bài, trang blog và trang danh mục). */
export function applyBlogIntent<T extends { slug: string; title: string; excerpt?: string | null }>(post: T): T {
  const i = BLOG_INTENT[post.slug];
  if (!i) return post;
  return { ...post, title: i.h1 ?? post.title, excerpt: i.description ?? post.excerpt };
}
