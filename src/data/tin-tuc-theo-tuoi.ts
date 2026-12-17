/**
 * Khối "Tin tức theo tuổi của con" ở trang chủ: mỗi nhóm tuổi chọn sẵn bốn bài blog đang có.
 * `ten` là tên bài rút gọn cho vừa khung, phải đúng ý bài thật; đổi địa chỉ bài thì sửa ở đây.
 */
export type BaiTheoTuoi = { slug: string; ten: string };
export type NhomTuoi = {
  tuoi: number[];
  anh: string;
  alt: string;
  chinh: BaiTheoTuoi & { tom: string };
  bai: BaiTheoTuoi[];
  cap: { ten: string; href: string };
};

const MAM_NON = { ten: 'Mầm non Việt Anh', href: '/mam-non/' };
const TIEU_HOC = { ten: 'Tiểu học Việt Anh', href: '/tieu-hoc/' };
const THCS = { ten: 'THCS Việt Anh', href: '/trung-hoc-co-so/' };
const THPT = { ten: 'THPT Việt Anh', href: '/trung-hoc-pho-thong/' };

export const NHOM_TUOI: NhomTuoi[] = [
  {
    tuoi: [1, 2], anh: '1-2', alt: 'Cô và các bé mầm non Việt Anh trong giờ in dấu bàn tay', cap: MAM_NON,
    chinh: { slug: 'cam-nang-kinh-nghiem-cho-be-di-nha-tre-lan-dau-danh-cho-phu-huynh', ten: 'Bé đi nhà trẻ lần đầu: ba mẹ chuẩn bị gì?', tom: '4 tuần chuẩn bị, nghi thức tạm biệt 30 giây và cách xử lý khi con khóc kéo dài.' },
    bai: [
      { slug: 'be-cham-noi-co-nen-di-hoc-mam-non-khong', ten: 'Bé chậm nói có nên đi học mầm non không?' },
      { slug: 'lop-hoc-nho-o-mam-non-co-loi-gi', ten: 'Lớp học nhỏ ở mầm non có lợi gì cho trẻ?' },
      { slug: 'tam-ly-tre-2-5-tuoi', ten: 'Tâm lý trẻ 2–5 tuổi: đặc điểm từng năm' },
    ],
  },
  {
    tuoi: [3, 4], anh: '3-4', alt: 'Các bé mầm non ngồi vòng tròn cùng cô đầu giờ sáng', cap: MAM_NON,
    chinh: { slug: 'tro-choi-cho-tre-mam-non-theo-do-tuoi', ten: 'Trò chơi cho trẻ mầm non theo độ tuổi', tom: 'Trò chơi dân gian và vận động chia theo tuổi và theo không gian, kể cả nhà chật.' },
    bai: [
      { slug: 'tai-nguyen-tieng-anh-cho-be-3-6-tuoi', ten: 'Tiếng Anh cho bé 3–6 tuổi: app, truyện tranh hay phim?' },
      { slug: 'ky-nang-tu-phuc-vu-va-tu-bao-ve-cho-tre', ten: 'Dạy trẻ tự phục vụ và tự bảo vệ bản thân' },
      { slug: 'phuong-phap-montessori-la-gi', ten: 'Montessori là gì và phù hợp với trẻ nào?' },
    ],
  },
  {
    tuoi: [5], anh: '5', alt: 'Cô giáo và các bé lớp Lá làm thủ công theo nhóm', cap: MAM_NON,
    chinh: { slug: 'chuan-bi-gi-truoc-khi-vao-lop-1', ten: 'Cần chuẩn bị gì cho con trước khi vào lớp 1?', tom: 'Lịch 12 tháng: tự phục vụ, cảm xúc, cơ tay, giấc ngủ và thủ tục đăng ký ở TP.HCM.' },
    bai: [
      { slug: 'day-be-hoc-chu-so-truoc-lop-1', ten: 'Dạy bé chữ và số trước lớp 1 thế nào cho đúng?' },
      { slug: 'khong-hoc-mam-non-co-vao-lop-1-duoc-khong', ten: 'Không học mầm non có vào lớp 1 được không?' },
      { slug: 'tien-tieu-hoc-la-gi', ten: 'Tiền tiểu học là gì?' },
    ],
  },
  {
    tuoi: [6], anh: '6', alt: 'Học sinh tiểu học thích thú với tên lửa giấy tự làm', cap: TIEU_HOC,
    chinh: { slug: 'tam-ly-tre-6-10-tuoi', ten: 'Tâm lý trẻ 6–10 tuổi theo từng lớp', tom: 'Đặc điểm từ lớp 1 đến lớp 5, vì sao đừng dán nhãn tính cách, và điều cha mẹ nên làm mỗi ngày.' },
    bai: [
      { slug: 'ngay-dau-tien-truong-moi-tieu-hoc', ten: 'Ngày đầu ở trường mới: chuẩn bị gì cho con?' },
      { slug: '7-cau-hoi-chon-truong-tieu-hoc', ten: '7 câu hỏi nên hỏi khi chọn trường tiểu học' },
      { slug: 'vi-sao-si-so-nho-o-tieu-hoc-quan-trong', ten: 'Vì sao lớp sĩ số nhỏ lại quan trọng?' },
    ],
  },
  {
    tuoi: [7, 8, 9, 10], anh: '7-10', alt: 'Học sinh tiểu học làm việc nhóm trong phòng STEAME', cap: TIEU_HOC,
    chinh: { slug: 'con-khong-tu-hoc-duoc-la-luoi-hay-thieu-nang-luc', ten: 'Con không tự học được: lười hay chưa biết cách?', tom: 'Dấu hiệu nhận ra ở nhà, cách rèn theo từng tuổi và việc cha mẹ nên làm.' },
    bai: [
      { slug: 'chuyen-truong-giua-nam-hoc', ten: 'Chuyển trường giữa năm: thủ tục và cách con theo kịp' },
      { slug: 'doc-bang-diem-cua-con-the-nao', ten: 'Bảng điểm của con đo được gì, không đo được gì?' },
      { slug: 'lap-trinh-cho-tre-em-bat-dau-tu-lop-may', ten: 'Lập trình cho trẻ: bắt đầu từ lớp mấy là đúng?' },
    ],
  },
  {
    tuoi: [11], anh: '11', alt: 'Giáo viên đọc sách cùng nhóm học sinh trong giờ DEAR', cap: THCS,
    chinh: { slug: '3-dieu-con-can-truoc-khi-vao-lop-6', ten: '3 điều con cần có trước khi vào lớp 6', tom: 'Tự quản lý thời gian, tự học cơ bản, tâm lý sẵn sàng, và cách chuẩn bị trong hè.' },
    bai: [
      { slug: '21-ngay-dau-lop-6-co-that-quyet-dinh-4-nam-thcs', ten: 'Có thật 21 ngày đầu lớp 6 quyết định cả 4 năm?' },
      { slug: '7-cau-hoi-nen-hoi-truong-thcs', ten: '7 câu hỏi nên hỏi bất kỳ trường THCS nào' },
      { slug: '24-gio-dau-hoc-sinh-moi-thcs', ten: '24 giờ đầu của học sinh mới cần những gì?' },
    ],
  },
  {
    tuoi: [12, 13], anh: '12-13', alt: 'Học sinh lớp 7 thuyết trình bằng tiếng Anh về ô nhiễm không khí', cap: THCS,
    chinh: { slug: 'tuoi-day-thi-va-chuyen-dong-hanh-cung-con-cap-2', ten: 'Tuổi dậy thì và chuyện đồng hành cùng con', tom: 'Dẫn dắt có lý lẽ, giúp con quản lý bản thân, cảm xúc và mục tiêu tuổi dậy thì.' },
    bai: [
      { slug: 'con-dung-chatgpt-lam-bai-tap', ten: 'Con dùng ChatGPT làm bài: khi nào được, khi nào không?' },
      { slug: 'con-mat-goc-tieng-anh-giua-cap-90-ngay', ten: 'Con mất gốc tiếng Anh: lộ trình 90 ngày lấy lại' },
      { slug: 'tu-hoc-o-cap-2-bat-dau-tu-dau', ten: 'Tự học ở cấp 2 bắt đầu từ đâu?' },
    ],
  },
  {
    tuoi: [14], anh: '14', alt: 'Ba học sinh Việt Anh cùng đọc một cuốn sách trong thư viện', cap: THPT,
    chinh: { slug: 'chon-truong-thpt-cho-con-lop-9', ten: 'Chọn trường THPT cho con lớp 9: 4 điều phải nhìn kỹ', tom: 'Học thuật, định hướng sau THPT, môi trường và tài chính dài hạn, kèm bảng ai nên quyết định điều gì.' },
    bai: [
      { slug: 'cach-tinh-diem-tuyen-sinh-lop-10', ten: 'Cách tính điểm tuyển sinh lớp 10' },
      { slug: 'cach-chon-nguyen-vong-lop-10-tphcm', ten: 'Chọn nguyện vọng lớp 10: cùng điểm sao khác kết quả?' },
      { slug: 'truong-noi-tru-tphcm', ten: 'Khi nào nên cho con học nội trú, khi nào không?' },
    ],
  },
  {
    tuoi: [15], anh: '15', alt: 'Hai học sinh Việt Anh trình bày trước bảng', cap: THPT,
    chinh: { slug: 'lop-9-len-10-3-cu-soc-dau-cap', ten: 'Lớp 9 lên 10: 3 cú sốc đầu cấp và cách vượt qua', tom: 'Tốc độ học tăng, chọn tổ hợp môn quá sớm, xây lại quan hệ từ đầu.' },
    bai: [
      { slug: 'bi-quyet-hoc-gioi-cho-hoc-sinh-lop-10', ten: 'Bí quyết học giỏi cho học sinh lớp 10' },
      { slug: 'con-lop-10-11-hoc-trong-mo-ho', ten: 'Con học trong mơ hồ: dấu hiệu và cách gỡ' },
      { slug: 'gpa-va-ho-so-dai-hoc-tu-lop-10', ten: 'Hồ sơ xin học bổng quốc tế: xây từ lớp 10 thế nào?' },
    ],
  },
  {
    tuoi: [16, 17], anh: '16-17', alt: 'Học sinh Việt Anh trò chuyện trong buổi giao lưu với học sinh Singapore', cap: THPT,
    chinh: { slug: 'dinh-huong-nghe-nghiep-cho-hoc-sinh-lop-10-12', ten: 'Định hướng nghề nghiệp cho học sinh lớp 10–12', tom: 'Giúp con chọn ngành có lý lẽ và chuẩn bị cho chặng sau phổ thông.' },
    bai: [
      { slug: 'lo-trinh-ielts-6-0-o-thpt', ten: 'Lộ trình IELTS 6.0+ ở THPT nên bắt đầu thế nào?' },
      { slug: 'vua-xet-tuyen-trong-nuoc-vua-lam-ho-so-du-hoc', ten: 'Vừa xét tuyển trong nước vừa làm hồ sơ du học' },
      { slug: 'chi-phi-du-hoc-gia-niem-yet-va-gia-thuc-tra', ten: 'Du học tốn bao nhiêu? Giá niêm yết và giá thực trả' },
    ],
  },
];

/** Nhãn lớp theo tuổi: 6 tuổi vào lớp 1. */
export const lopTheoTuoi = (t: number) => (t <= 2 ? 'Nhà trẻ' : t <= 5 ? 'Mầm non' : `Lớp ${t - 5}`);
export const maLopTheoTuoi = (t: number) => (t <= 5 ? 'mam-non' : `lop-${t - 5}`);

/** Dùng khi lúc dựng trang không đọc được CMS (chụp từ trang blog ngày 17/12/2026). */
export const MOI_DANG_DU_PHONG = [
  { slug: 'lop-may-thi-cambridge-starters-movers-flyers', title: 'Lớp mấy thì cho con thi Cambridge Starters, Movers, Flyers?', published_at: '2026-12-01' },
  { slug: 'may-tiet-tieng-anh-mot-tuan-la-du', title: 'Mấy tiết tiếng Anh một tuần là đủ? Phép tính 10 năm', published_at: '2026-12-01' },
  { slug: 'song-ngu-co-lam-con-roi-ngon-ngu-khong', title: 'Học song ngữ có làm con chậm nói không?', published_at: '2026-12-01' },
];
