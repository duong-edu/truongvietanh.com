/**
 * Dữ liệu trang /chuong-trinh (dựng lại 20/12/2026 theo bộ khung trang menu).
 * Mọi dữ kiện lấy từ trang cũ hoặc từ chính trang đích (mam-non, tieu-hoc, thcs, thpt, school-ready...),
 * không thêm số mới. Cam kết IELTS luôn đi kèm điều kiện (xem schoolFacts.ieltsWarranty).
 */
import { schoolFacts } from '../../../data/school-facts';
import { mnFacts } from '../../../data/mam-non-govap-facts';

export type CapHoc = {
  id: string;
  ten: string;
  tenDai: string;
  tuoi: string;
  href: string;
  anh: string;
  alt: string;
  y: string;
  diem: string[];
};

const dieuKien = schoolFacts.ieltsWarranty.conditions;
// "con đi học đủ, dự đủ các buổi kèm bổ sung và làm hết bài tập giáo viên giao"
export const DIEU_KIEN_IELTS = `con ${dieuKien[0]}, ${dieuKien[1]} và ${dieuKien[2]}`;

// Mốc tuổi, lớp không được gãy giữa chừng ("Lớp 10 /–12"): khoảng trắng thành khoảng trắng dính,
// sau gạch nối thêm dấu nối vô hình (U+2060) vì trình duyệt vẫn cho xuống dòng ngay sau dấu gạch.
const lien = (s: string) => s.replace(/ /g, '\u00a0').replace(/–/g, '–\u2060');

export const CAP_HOC: CapHoc[] = [
  {
    id: 'mam-non',
    ten: 'Mầm non',
    tenDai: 'Mầm non',
    tuoi: lien(mnFacts.ageRange),
    href: '/mam-non/',
    anh: 'mam-non',
    alt: 'Bé mầm non Việt Anh vẽ pháo hoa bằng màu nước',
    y: 'Học qua chơi, không ép học trước lớp 1',
    diem: [
      'Tiếng Anh từ sớm cùng giáo viên bản ngữ',
      'Cô quan sát và hỗ trợ từng bé theo nhịp riêng',
      'Không bài tập về nhà',
    ],
  },
  {
    id: 'tieu-hoc',
    ten: 'Tiểu học',
    tenDai: 'Tiểu học',
    tuoi: lien('Lớp 1–5'),
    href: '/tieu-hoc/',
    anh: 'tieu-hoc',
    alt: 'Học sinh tiểu học Việt Anh giơ cao sản phẩm tự làm trong tiết STEAME',
    y: 'Biết cách học, tự giác và làm chủ bản thân từ lớp 1',
    diem: [
      'Chương trình Bộ GD&ĐT kết hợp học liệu Oxford',
      '16 kỹ năng thế kỷ 21 theo khung WEF',
      'STEAM, Coding và dự án sáng tạo',
    ],
  },
  {
    id: 'thcs',
    ten: 'THCS',
    tenDai: 'Trung học cơ sở',
    tuoi: lien('Lớp 6–9'),
    href: '/thcs/',
    anh: 'thcs',
    alt: 'Học sinh THCS Việt Anh trò chuyện trong lớp ở cuộc thi tiếng Anh',
    y: 'Dẫn dắt tuổi dậy thì: không kiểm soát, không bỏ lỏng',
    diem: [
      'Leader in Me: 7 thói quen của Franklin Covey',
      'Thuyết trình, phản biện song ngữ',
      'Hướng nghiệp từ lớp 8',
    ],
  },
  {
    id: 'thpt',
    ten: 'THPT',
    tenDai: 'Trung học phổ thông',
    tuoi: lien('Lớp 10–12'),
    href: '/thpt/',
    anh: 'thpt',
    alt: 'Học sinh THPT Việt Anh mặc áo tốt nghiệp trong lễ trưởng thành 2026',
    y: 'Ba năm để hiểu mình và chọn đúng con đường',
    diem: [
      // Cam kết IELTS và điều kiện nằm ở dải lộ trình tiếng Anh ngay bên dưới, không nhắc lại ở đây.
      // school-facts: không hạ "cam kết" xuống thành "mục tiêu"; nêu cam kết thì phải kèm điều kiện, nên ở đây chỉ nêu việc luyện.
      'Luyện IELTS chuyên sâu',
      'Hướng nghiệp 1-\u20601, định hướng đại học và du học từ lớp 10',
      'Kỹ năng khởi nghiệp và kỹ năng số',
    ],
  },
];

export type ChuongTrinh = { ten: string; tuoi: string; mo: string; href: string; anh: string; alt: string; w: number; h: number };

const MEDIA = 'https://media.truongvietanh.com/images';

// Xếp theo tuổi, nhỏ trước. Ảnh nhỏ (≤ 560px) khi trường có sẵn; ảnh trên media chỉ có một cỡ 1200px.
export const CHUONG_TRINH: ChuongTrinh[] = [
  {
    ten: 'School Ready', tuoi: lien('Lớp Lá'), href: '/school-ready/',
    mo: 'Không dạy trước lớp 1. Chuẩn bị 16 năng lực để con vào lớp 1 tự tin, tự lập.',
    anh: '/images/tin-tuc/3-4-560.webp', alt: 'Lớp Lá ngồi vòng tròn trong giờ sinh hoạt buổi sáng', w: 560, h: 370,
  },
  {
    ten: 'Tiếng Anh Trẻ Em', tuoi: lien('4–12 tuổi'), href: '/tuyen-sinh/tieng-anh-tre-em/',
    mo: 'Phương pháp Cambridge, giáo viên bản ngữ, lớp nhỏ.',
    anh: '/images/tin-tuc/11-560.webp', alt: 'Cô giáo bản ngữ đọc sách cùng nhóm học sinh', w: 560, h: 370,
  },
  {
    ten: 'Toán Tư Duy', tuoi: lien('4–15 tuổi'), href: '/toan-tu-duy/',
    mo: 'Toán tư duy Singapore (SAM): hiểu bản chất, không học thuộc công thức.',
    anh: `${MEDIA}/thuyet-trinh-04.webp`, alt: 'Học sinh lên bảng trình bày bài giải, cô giáo đứng cạnh theo dõi', w: 1200, h: 800,
  },
  {
    ten: 'STEAM-E', tuoi: lien('5–10 tuổi'), href: '/steame/',
    mo: 'Lớp dự án cuối tuần: con tự làm 1–3 dự án giải quyết một vấn đề đời sống có thật.',
    anh: '/images/tin-tuc/7-10-560.webp', alt: 'Học sinh tiểu học làm mô hình trong lớp STEAM-E', w: 560, h: 370,
  },
  {
    ten: 'Trại hè Lion Camp', tuoi: lien('Lớp 1–12'), href: '/trai-he/',
    mo: 'Trại hè 6 tuần, tiểu học, THCS và THPT mỗi cấp một chương trình riêng.',
    anh: `${MEDIA}/vui-ve-06.webp`, alt: 'Học sinh tiểu học khoe tranh vẽ chung ở trại hè', w: 1200, h: 800,
  },
  {
    ten: 'Nội trú', tuoi: lien('Lớp 6–12'), href: '/noi-tru/',
    mo: 'Ở lại trường tại Gò Vấp và Bình Tân, mỗi tối có giáo viên kèm bài.',
    anh: '/images/tin-tuc/14-560.webp', alt: 'Ba học sinh THCS đọc sách cùng nhau trong thư viện', w: 560, h: 370,
  },
  {
    ten: 'Giải Mã Tiềm Năng', tuoi: 'THPT', href: '/giai-ma-tiem-nang/',
    mo: 'Đánh giá khoa học và tư vấn 1-\u20601 để con hiểu mình trước khi chọn ngành.',
    anh: `${MEDIA}/giao-vien-15.webp`, alt: 'Cô giáo và học sinh đập tay sau buổi trao đổi riêng', w: 1200, h: 800,
  },
  {
    ten: 'Du học', tuoi: 'THPT', href: '/du-hoc/',
    mo: 'Chuẩn bị hồ sơ, bài luận, học bổng và visa cho học sinh muốn đi du học.',
    anh: '/images/tin-tuc/12-13-560.webp', alt: 'Học sinh thuyết trình bằng tiếng Anh trước lớp', w: 560, h: 370,
  },
  {
    ten: 'Kỷ luật tích cực', tuoi: lien('Mọi cấp'), href: '/chuong-trinh/ky-luat-tich-cuc/',
    mo: 'Dạy hành vi đúng trước, khắc phục khi sai, đồng hành khi lặp lại. Không dùng hình phạt thể chất.',
    anh: '/images/tin-tuc/1-2-560.webp', alt: 'Cô giáo mầm non trò chuyện với cả lớp', w: 560, h: 370,
  },
];

/** Hỏi đáp: chữ trên trang và FAQPage lấy chung một nguồn này nên luôn khớp nhau. */
export const HOI_DAP: { hoi: string; dap: string }[] = [
  {
    hoi: 'Trường Việt Anh có những chương trình học nào?',
    dap: '4 cấp học liên tục: Mầm non (12 tháng đến 6 tuổi), Tiểu học (lớp 1–5), THCS (lớp 6–9) và THPT (lớp 10–12). Học sinh có thể học xuyên suốt trong cùng hệ thống từ 1 đến 18 tuổi, không bị gián đoạn khi chuyển cấp. Bên cạnh đó có School Ready cho lớp Lá, Tiếng Anh Trẻ Em, Toán Tư Duy, STEAM-E, trại hè Lion Camp, nội trú từ lớp 6 và tư vấn du học.',
  },
  {
    hoi: 'Chương trình tiếng Anh có liên tục giữa các cấp không?',
    dap: `Có. Lộ trình nối tiếp nhau: Immersion cùng giáo viên bản ngữ ở Mầm non, học liệu Oxford ở Tiểu học, Academic English với mục tiêu B1–B2 ở THCS, luyện IELTS chuyên sâu ở THPT. Đầu ra THPT có cam kết IELTS ${schoolFacts.ielts} ghi trong hợp đồng: chưa đạt thì trường kèm miễn phí đến khi đạt, với điều kiện ${DIEU_KIEN_IELTS}.`,
  },
  {
    hoi: 'Học sinh có thể chuyển cấp trong nội bộ không?',
    dap: 'Có. Học sinh chuyển cấp nội bộ được ưu tiên xét tuyển, không cần thi đầu vào lại. Hồ sơ học tập, kế hoạch phát triển cá nhân và đánh giá tiếng Anh được chuyển giao liên tục giữa các cấp.',
  },
  {
    hoi: 'Học phí các cấp học tại Trường Việt Anh là bao nhiêu?',
    dap: 'Học phí liên cấp lớp 1–12 tại TP.HCM (cơ sở Gò Vấp và Bình Tân) là 109,9–164,8 triệu đồng/năm, tương đương 9,2–13,7 triệu đồng/tháng khi chia đều 12 tháng. Đây là học phí chương trình chính khoá, tiền ăn và phí dịch vụ tính riêng. Mầm non Việt Anh Gò Vấp 8,0–12,0 triệu đồng/tháng, đã gồm ăn. Các trường ở Tây Ninh và An Giang có biểu phí riêng, thấp hơn đáng kể. Anh chị em ruột cùng đang học trong hệ thống được giảm 50% cho con thứ hai và 25% cho con thứ ba. <a href="/hoc-phi/">Xem bảng học phí từng khối lớp</a>.',
  },
  {
    hoi: 'Trường có nhận học sinh chuyển trường giữa năm không?',
    dap: 'Có. Trường nhận học sinh ở tất cả các cấp, vào bất kỳ thời điểm nào trong năm nếu còn chỗ. Học sinh mới làm bài kiểm tra đầu vào tiếng Anh để xếp lớp phù hợp và có chương trình hỗ trợ hoà nhập trong 4 tuần đầu. <a href="/tuyen-sinh/">Xem quy trình tuyển sinh từng cấp</a>.',
  },
  {
    hoi: 'Học liên cấp có lợi gì so với học nhiều trường?',
    dap: 'Con không bị gián đoạn khi chuyển cấp, tiếng Anh tiến bộ liên tục, giáo viên nắm rõ lộ trình từng em, ba mẹ không phải tìm trường mới mỗi 3–4 năm.',
  },
  {
    hoi: 'Làm thế nào để đăng ký tham quan trường?',
    dap: 'Điền form trên trang này hoặc gọi <a href="tel:0916961409">0916 961 409</a>. Buổi tham quan miễn phí, không ràng buộc: ba mẹ thăm cơ sở, gặp giáo viên và tìm hiểu chương trình từng cấp trong 60–90 phút. Trường đón khách Thứ 2 – Thứ 7, 07:00 – 19:00.',
  },
];

/** Bỏ thẻ HTML để đưa câu trả lời vào FAQPage (chữ giữ nguyên như trên trang). */
export const chuTron = (html: string) => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
