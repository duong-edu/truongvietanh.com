/**
 * Dữ liệu trang /chuong-trinh (dựng lại lần 3 ngày 20–21/12/2026; bản gọn kiểu CellphoneS ngày 21/12: thẻ nhỏ, dải lướt ngang).
 * Mọi câu chữ lấy từ bản đang chạy của trang này hoặc của chính trang đích (school-ready, toan-tu-duy, chinh-sach-ai,
 * noi-tru, du-hoc...), chỉ cắt gọt; không viết câu mới, không thêm số mới (chủ trường, 20/12/2026). Cam kết IELTS luôn đi kèm điều kiện (xem schoolFacts.ieltsWarranty).
 * Ảnh là ảnh thật của trường (photos.truongvietanh.com và bộ ảnh Drive "Hình ảnh Background"), lưu ở /images/trang/chuong-trinh/.
 */
import { schoolFacts } from '../../../data/school-facts';
import { mnFacts } from '../../../data/mam-non-govap-facts';

export const ANH = '/images/trang/chuong-trinh';

// Ảnh LCP của màn đầu: ô lớn của bộ ghép ảnh (album Ngày hội lãnh đạo THCS & THPT 2026), bản máy tính 1000px và
// bản điện thoại 600px. Trang truyền đúng hai tệp này cho preloadImage/preloadImageMobile của KhungTrang.
export const ANH_DAU = `${ANH}/hoc-sinh-dan-chuong-trinh-ngay-hoi-lanh-dao-1000.webp`;
export const ANH_DAU_DT = `${ANH}/hoc-sinh-dan-chuong-trinh-ngay-hoi-lanh-dao-600.webp`;

export type CapHoc = {
  id: string;
  ten: string;
  tenDai: string;
  tuoi: string;
  href: string;
  /** Tên tệp ảnh (không đuôi): có bản -400 và -600 (3:2, mầm non 4:3) trong thư mục ANH. */
  anh: string;
  alt: string;
  /** Dòng hiện sẵn trên thẻ; các dòng còn lại (them) nằm trong khối gập "Đọc thêm". */
  y: string;
  them: { chu: string; href?: string }[];
};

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
    anh: 'cap-mam-non',
    alt: 'Bé gái mầm non mặc đồng phục vàng mỉm cười trong giờ làm thủ công',
    y: 'Học qua vui chơi, không bài tập về nhà',
    them: [
      { chu: 'Tiếng Anh Immersion 100% với giáo viên bản ngữ' },
      { chu: 'Phương pháp PDR: Plan – Do – Review', href: '/he-thong-pdr/' },
      { chu: 'Sĩ số 15–20 bé/lớp, 2 GV + trợ giảng' },
    ],
  },
  {
    id: 'tieu-hoc',
    ten: 'Tiểu học',
    tenDai: 'Tiểu học',
    tuoi: lien('Lớp 1–5'),
    href: '/tieu-hoc/',
    anh: 'cap-tieu-hoc',
    alt: 'Nữ sinh tiểu học mặc đồng phục xanh cười tươi trong giờ tự giới thiệu bằng tiếng Anh',
    y: 'Tiếng Anh tăng cường khoảng 40% thời lượng',
    them: [
      { chu: 'Chương trình Bộ GD&ĐT, lớp tăng cường thêm học liệu Oxford, Cambridge' },
      { chu: '16 kỹ năng thế kỷ 21 theo chuẩn WEF' },
      { chu: 'STEAM: Coding, Robotics, dự án sáng tạo' },
    ],
  },
  {
    id: 'thcs',
    ten: 'THCS',
    tenDai: 'Trung học cơ sở',
    tuoi: lien('Lớp 6–9'),
    href: '/thcs/',
    anh: 'cap-thcs',
    alt: 'Nữ sinh trung học cơ sở mặc đồng phục xanh thuyết trình tiếng Anh trước bảng trắng',
    y: 'Leader in Me: 7 thói quen Franklin Covey',
    them: [
      { chu: 'Mục tiêu IELTS B1–B2 đầu ra lớp 9' },
      { chu: 'Thuyết trình, phản biện song ngữ' },
      { chu: 'Hướng nghiệp sớm từ lớp 8' },
    ],
  },
  {
    id: 'thpt',
    ten: 'THPT',
    tenDai: 'Trung học phổ thông',
    tuoi: lien('Lớp 10–12'),
    href: '/thpt/',
    anh: 'cap-thpt',
    alt: 'Nam sinh trung học phổ thông cười, cầm micro trong ngày hội hướng nghiệp',
    y: 'Định hướng đại học và du học từ lớp 10',
    them: [
      { chu: 'Bảo hành đầu ra IELTS 6.0+ ghi trong hợp đồng. Không đạt trường kèm miễn phí cho đến khi đạt (theo điều kiện trong hợp đồng)' },
      { chu: 'Hướng nghiệp 1-1, hỗ trợ hồ sơ du học' },
      { chu: 'Kỹ năng khởi nghiệp, Digital Literacy' },
    ],
  },
];

/**
 * Thẻ của dải "Chương trình riêng" (một dải thẻ lướt ngang). o = mã ngắn cho data-cta, anh = tên tệp ảnh không đuôi:
 * mỗi ảnh có bản -400 và -600 (cắt sẵn 3:2) trong thư mục ANH. Thứ tự trong mảng = thứ tự trên dải, gần đúng theo tuổi.
 */
export type ChuongTrinh = { ten: string; tuoi: string; mo: string; href: string; anh: string; alt: string; o: string };

export const CHUONG_TRINH: ChuongTrinh[] = [
  {
    ten: 'School Ready', tuoi: lien('Lớp Lá'), href: '/school-ready/', o: 'ready',
    mo: 'Chuẩn bị 16 năng lực để con vào lớp 1 tự tin, tự lập.',
    anh: 'be-lop-la-khoe-do-thu-cong', alt: 'Cô giáo và các bé mầm non cười, giơ sản phẩm thủ công bằng giấy các bé vừa làm',
  },
  {
    ten: 'STEAM-E', tuoi: lien('5–10 tuổi'), href: '/steame/', o: 'steam',
    mo: 'Mỗi cấp độ 30 giờ, con tự làm 1–3 dự án giải quyết một vấn đề đời sống có thật.',
    anh: 'lop-steame-khoe-ten-lua-giay', alt: 'Cả lớp STEAM-E giơ cao tên lửa giấy tự làm trong phòng học sáng tạo',
  },
  {
    ten: 'Tiếng Anh Trẻ Em', tuoi: lien('4–12 tuổi'), href: '/tuyen-sinh/tieng-anh-tre-em/', o: 'tate',
    mo: 'Cambridge Young Learners, giáo viên bản ngữ 100%.',
    anh: 'thi-noi-tieng-anh-lop-1-2', alt: 'Học sinh lớp 1–2 đứng cùng thầy cô Việt Nam và giáo viên nước ngoài trong buổi thi nói tiếng Anh',
  },
  {
    ten: 'Toán Tư Duy', tuoi: lien('4–15 tuổi'), href: '/toan-tu-duy/', o: 'toan',
    mo: 'Dạy trẻ hiểu bản chất, tự tìm cách giải, không học thuộc công thức.',
    anh: 'hoc-sinh-lam-bai-toan-tu-duy', alt: 'Cậu bé chăm chú làm bài kiểm tra toán tư duy SAM',
  },
  {
    ten: 'Trại hè Lion Camp', tuoi: lien('Lớp 1–12'), href: '/trai-he/', o: 'camp',
    mo: 'Trại hè AI 6 tuần.',
    anh: 'trai-he-lion-camp-hoc-boi', alt: 'Bé gái đeo phao tay cười trong giờ học bơi ở khóa hè Lion Camp 2026',
  },
  {
    ten: 'AI Education', tuoi: lien('Lớp 3–12'), href: '/chinh-sach-ai/', o: 'ai',
    // Câu lấy từ trang /chinh-sach-ai/.
    mo: 'Chương trình AI 30 tiết/lớp/năm cho lớp 3–12 nằm trong học phí.',
    anh: 'hoc-sinh-dung-may-tinh-xach-tay', alt: 'Nữ sinh Việt Anh ghi chép bên chiếc máy tính xách tay',
  },
  {
    ten: 'Nội trú', tuoi: lien('Lớp 6–12'), href: '/noi-tru/', o: 'noitru',
    mo: 'Mỗi tối có giáo viên kèm homework.',
    anh: 'hoc-sinh-doc-sach-thu-vien', alt: 'Nữ sinh THCS ngồi đọc sách trong thư viện trường',
  },
  {
    ten: 'Du học', tuoi: 'THPT', href: '/du-hoc/', o: 'duhoc',
    mo: 'Lộ trình 3 năm xây dựng hồ sơ du học từ lớp 10.',
    anh: 'hoc-sinh-cam-co-viet-nam-singapore', alt: 'Học sinh Việt Anh cầm cờ Việt Nam và Singapore trong buổi giao lưu với trường bạn',
  },
  {
    ten: 'Giải Mã Tiềm Năng', tuoi: 'THPT', href: '/giai-ma-tiem-nang/', o: 'gmtn',
    mo: 'Hiểu mình trước, chọn nghề sau.',
    anh: 'nu-sinh-cuoi-trong-buoi-clb-tam-ly', alt: 'Nữ sinh đeo kính cười tươi, cầm tấm thẻ trong buổi sinh hoạt câu lạc bộ tâm lý học đường',
  },
  {
    ten: 'Kỷ luật tích cực', tuoi: lien('Mọi cấp'), href: '/chuong-trinh/ky-luat-tich-cuc/', o: 'kltc',
    mo: 'Dạy hành vi mong đợi trước, khắc phục khi sai, đồng hành khi lặp lại.',
    anh: 'co-giao-om-be-mam-non', alt: 'Cô giáo ôm bé mầm non, cùng bé tô màu',
  },
];

/** Hỏi đáp: chữ trên trang và FAQPage lấy chung một nguồn này nên luôn khớp nhau. Câu hỏi và câu trả lời lấy
 *  nguyên văn (hoặc cắt gọt nhẹ) từ bản đang chạy của trang này: đừng viết câu mới. */
export const HOI_DAP: { hoi: string; dap: string }[] = [
  {
    hoi: 'Trường có những chương trình học nào?',
    dap: '4 cấp học liên tục: Mầm non (1–6 tuổi), Tiểu học (lớp 1–5), THCS (lớp 6–9) và THPT (lớp 10–12). Học sinh theo học xuyên suốt trong cùng hệ thống từ 1 đến 18 tuổi, không bị gián đoạn khi chuyển cấp.',
  },
  {
    hoi: 'Chương trình tiếng Anh có liên tục giữa các cấp không?',
    dap: 'Có. Lộ trình xuyên suốt: Immersion 100% (Mầm non) → tiếng Anh tăng cường khoảng 40% (Tiểu học) → Academic English, mục tiêu IELTS B1–B2 (THCS) → IELTS Prep chuyên sâu, bảo hành đầu ra IELTS 6.0+ ghi trong hợp đồng, theo điều kiện trong hợp đồng (THPT). Không bị đứt gãy hay lặp lại giữa các cấp.',
  },
  {
    hoi: 'Học sinh có thể chuyển cấp trong nội bộ không?',
    dap: 'Có. Học sinh chuyển cấp nội bộ được ưu tiên xét tuyển, không cần thi đầu vào lại. Toàn bộ hồ sơ học tập, kế hoạch phát triển cá nhân và đánh giá tiếng Anh đều được chuyển giao liên tục giữa các cấp.',
  },
  {
    hoi: 'Học phí các cấp học là bao nhiêu?',
    dap: 'Học phí liên cấp lớp 1–12 tại TP.HCM (cơ sở Gò Vấp và Bình Tân) là 109,9–164,8 triệu đồng/năm, tương đương 9,2–13,7 triệu đồng/tháng khi chia đều 12 tháng, là học phí chương trình chính khoá, tiền ăn và phí dịch vụ tính riêng. Mầm non Việt Anh Gò Vấp 8,0–12,0 triệu đồng/tháng, đã gồm ăn. Các cơ sở Tây Ninh và An Giang có biểu phí riêng, thấp hơn đáng kể. Gia đình có anh chị em ruột được giảm 50% cho con thứ hai và 25% cho con thứ ba. <a href="/hoc-phi/">Xem bảng học phí chi tiết</a>.',
  },
  {
    hoi: 'Trường nhận học sinh chuyển trường giữa chừng không?',
    dap: 'Có. Trường nhận học sinh ở tất cả các cấp, bất kỳ thời điểm nào trong năm nếu còn chỗ. Học sinh mới được kiểm tra đầu vào tiếng Anh để xếp lớp phù hợp và có chương trình hỗ trợ hoà nhập trong 4 tuần đầu. <a href="/tuyen-sinh/">Xem thông tin tuyển sinh</a>.',
  },
  {
    hoi: 'Lợi ích của hệ thống liên cấp so với học nhiều trường?',
    dap: 'Không bị gián đoạn khi chuyển cấp, tiếng Anh tiến bộ liên tục, giáo viên nắm rõ lộ trình từng em, phụ huynh yên tâm không phải tìm trường mới mỗi 3–4 năm. Hơn 70% phụ huynh Việt Anh cho con học liên cấp từ Mầm non đến THPT.',
  },
  {
    hoi: 'Làm thế nào để đăng ký tham quan trường?',
    dap: 'Điền form trên trang này hoặc gọi <a href="tel:0916961409">0916 961 409</a>. Buổi tham quan hoàn toàn miễn phí, không ràng buộc: phụ huynh thăm cơ sở, gặp giáo viên và tìm hiểu chương trình chi tiết từng cấp trong 60–90 phút.',
  },
];

/** Bỏ thẻ HTML để đưa câu trả lời vào FAQPage (chữ giữ nguyên như trên trang). */
export const chuTron = (html: string) => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
