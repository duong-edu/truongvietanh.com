/**
 * Thông tin thật của 30 video chia sẻ (src/data/testimonials-video.ts), chép từ trang xem YouTube
 * của kênh Trường Việt Anh (@truongvietanhhcm) ngày 20/12/2026: tên video, ngày đăng, thời lượng.
 * Dùng cho dữ liệu có cấu trúc VideoObject (trước đây ghi ngày đăng giả '2025-01-01' cho cả 30 video)
 * và cho nhãn thời lượng trên ảnh bìa. Thêm video mới vào testimonials-video.ts thì thêm một dòng ở đây;
 * thiếu dòng thì video vẫn hiện, chỉ không có nhãn thời lượng và không đưa vào VideoObject.
 */
/** doc: video quay dọc 9:16 (YouTube Shorts): ảnh bìa cắt từ ảnh dọc, bấm phát thì mở khung dọc thay vì khung 16:9. */
export type ThongTinVideo = { ten: string; ngayDang: string; thoiLuong: string; doc?: boolean };

export const VIDEO_YOUTUBE: Record<string, ThongTinVideo> = {
  '3jwB87z-Keg': { ten: 'Review Trường Việt Anh: Hành trình lột xác đầy tự hào của bé Phúc sau 2 năm theo học', ngayDang: '2026-03-18T06:15:00-07:00', thoiLuong: 'PT2M3S' },
  'uK3LeaodCvU': { ten: 'Từ cô bé sợ giáo viên nước ngoài đến tự tin thuyết trình tiếng Anh lưu loát | Chia sẻ từ phụ huynh', ngayDang: '2026-03-23T05:09:33-07:00', thoiLuong: 'PT2M23S' },
  '5T8j_k5VCW4': { ten: '4 Nỗi Lo Của Phụ Huynh Khi Chọn Trường Và Giải Pháp Từ Trường Việt Anh', ngayDang: '2025-05-22T19:41:09-07:00', thoiLuong: 'PT7M19S' },
  'Bt1yyMil3Tg': { ten: 'Con 2 tuổi đi học có sợ không? Review thực tế từ mẹ bỉm có con "khó tính" nhất nhà', ngayDang: '2026-03-18T04:45:02-07:00', thoiLuong: 'PT1M16S', doc: true },
  'cZ6S_3MG1Vo': { ten: 'Trường Việt Anh | Hành Trình Ước Mơ Của Con Bắt Đầu Từ Đây', ngayDang: '2026-03-10T21:31:50-07:00', thoiLuong: 'PT0M54S', doc: true },
  'PRRvvFHp7Ho': { ten: 'Trường Việt Anh Có Tốt Không? Câu Trả Lời Từ Phụ Huynh Bé Lê Minh Quân', ngayDang: '2026-03-11T06:00:44-07:00', thoiLuong: 'PT1M54S', doc: true },
  'b9eNSFUDd98': { ten: 'Có Nên Cho Con Học Trường Việt Anh? Phụ Huynh Chia Sẻ Trải Nghiệm Thật', ngayDang: '2026-03-12T06:15:06-07:00', thoiLuong: 'PT1M46S', doc: true },
  'KfEgq0oyGn4': { ten: 'Làm Sao Để Tự Tin Thuyết Trình? Xem Hành Trình 3 Tháng Của Minh Anh', ngayDang: '2026-02-05T20:45:00-08:00', thoiLuong: 'PT1M10S', doc: true },
  'v2MRJXlEPWE': { ten: 'Tại sao nên chọn Trường nội trú để con giỏi Tiếng Anh và công nghệ?', ngayDang: '2020-07-22T01:41:51-07:00', thoiLuong: 'PT2M28S' },
  'NAYd7sM0d-8': { ten: 'Khai phá điểm mạnh bản thân nhờ môi trường trường nội trú', ngayDang: '2020-12-24T01:26:09-08:00', thoiLuong: 'PT2M19S' },
  '07bkSD4P0_w': { ten: 'Cách tôi Quản lý thời gian và Thức dậy sớm tại Trường nội trú', ngayDang: '2020-12-24T01:23:02-08:00', thoiLuong: 'PT2M23S' },
  'wqYxSOZMIAE': { ten: 'Hành trình tự lập tại trường nội trú: Con trưởng thành hơn mỗi ngày!', ngayDang: '2020-12-24T01:19:39-08:00', thoiLuong: 'PT1M48S' },
  'U-3dzwoRUMs': { ten: 'Bí quyết giúp học sinh nội trú rèn luyện tính tự lập cực hiệu quả.', ngayDang: '2020-07-14T01:20:51-07:00', thoiLuong: 'PT2M37S' },
  'jQ-_7mTRDSA': { ten: 'Trường Việt Anh: Nơi luyện Tiếng Anh và Phát triển kỹ năng toàn diện', ngayDang: '2025-04-09T03:01:00-07:00', thoiLuong: 'PT2M53S' },
  'GKXsQ-UeV2w': { ten: '3 NĂM TẠI TRƯỜNG VIỆT ANH: MÀN LỘT XÁC PHÁT TRIỂN BẢN THÂN CỰC ĐỈNH!', ngayDang: '2025-04-18T01:45:46-07:00', thoiLuong: 'PT3M30S' },
  'Xitkxq-yEno': { ten: 'Bí quyết giúp Chí Toàn tiến bộ vượt bậc và tự tin hơn mỗi ngày tại Việt Anh', ngayDang: '2025-04-18T00:49:02-07:00', thoiLuong: 'PT2M20S' },
  'UfSEI4K447E': { ten: 'Bí quyết Học tập không áp lực tại Môi trường nội trú lý tưởng', ngayDang: '2025-05-09T04:06:26-07:00', thoiLuong: 'PT2M6S' },
  'Cx3TcdEOozE': { ten: 'Thay đổi Phương pháp: Cách mình tự học môn Toán hiệu quả hơn', ngayDang: '2025-05-18T06:35:59-07:00', thoiLuong: 'PT6M48S' },
  'me3T-OPmsAY': { ten: 'Bí quyết học tập từ nam sinh đạt điểm 10 môn Toán tuyệt đối', ngayDang: '2025-04-17T20:59:27-07:00', thoiLuong: 'PT3M43S' },
  'H-1Q2dzgFpk': { ten: 'Nữ sinh lớp 10 hé lộ định hướng tương lai: Từ năng khiếu vẽ đến ước mơ truyền thông.', ngayDang: '2025-11-21T21:30:06-08:00', thoiLuong: 'PT8M43S' },
  'Pvz_zIlR6Yo': { ten: 'Khi Học Sinh Việt Anh Biến “Tùy Hứng” Thành Thành Tích Xuất Sắc!', ngayDang: '2025-11-24T04:01:02-08:00', thoiLuong: 'PT4M41S' },
  '6zWXFhwB31I': { ten: 'Con hạnh phúc khi đi học: Tại sao?', ngayDang: '2025-05-23T02:50:22-07:00', thoiLuong: 'PT2M3S' },
  'LzdKo9lK-5s': { ten: 'Hành trình từ cô bé nhút nhát đến "cao thủ" thuyết trình tại trường Việt Anh', ngayDang: '2025-06-11T03:38:25-07:00', thoiLuong: 'PT3M2S' },
  'Qcney88rB2c': { ten: 'Nền Tảng Vững Chắc Giúp Học Sinh Thành Công Trong Tương Lai | PH Kim Trinh', ngayDang: '2025-09-17T02:00:42-07:00', thoiLuong: 'PT1M24S', doc: true },
  '8WWQIIqQggk': { ten: 'Giao tiếp Tiếng Anh tự tin sau khóa học', ngayDang: '2023-02-06T05:45:00-08:00', thoiLuong: 'PT1M1S' },
  'ZJ8p6gPSgzQ': { ten: 'Từ Nữ Sinh Nhút Nhát Đến Thủ Lĩnh Tự Tin Tại Trường Việt Anh', ngayDang: '2025-07-08T03:07:48-07:00', thoiLuong: 'PT6M7S' },
  '1dYGdWZT20E': { ten: 'Từ Kém Tự Tin Đến Sân Khấu TEDx: Hành Trình Đột Phá Của Nam Anh', ngayDang: '2025-06-11T03:44:38-07:00', thoiLuong: 'PT3M44S' },
  'rhlOSnttsVE': { ten: 'Bí quyết phát triển kỹ năng mềm tại Việt Anh', ngayDang: '2025-05-23T05:31:05-07:00', thoiLuong: 'PT3M29S' },
  'SkK8dwMCfx4': { ten: 'Bí quyết chọn Trường Việt Anh cho con', ngayDang: '2025-04-23T20:07:15-07:00', thoiLuong: 'PT3M57S' },
  'BuQfL59zdWQ': { ten: 'Hết lo bé chậm nói nhờ cách này', ngayDang: '2025-04-23T20:07:06-07:00', thoiLuong: 'PT4M8S' },
};

/** 'PT2M3S' → '2:03' (cách YouTube ghi thời lượng trên ảnh bìa). */
export function gioPhut(iso: string): string {
  const m = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(iso);
  if (!m) return '';
  const [h, p, g] = [Number(m[1] || 0), Number(m[2] || 0), Number(m[3] || 0)];
  const gg = String(g).padStart(2, '0');
  return h ? `${h}:${String(p).padStart(2, '0')}:${gg}` : `${p}:${gg}`;
}

/** 'PT2M3S' → '2 phút 3 giây' (đọc cho trình đọc màn hình). */
export function gioPhutDoc(iso: string): string {
  const m = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(iso);
  if (!m) return '';
  const phan = [m[1] && `${Number(m[1])} giờ`, m[2] && Number(m[2]) > 0 && `${Number(m[2])} phút`, m[3] && `${Number(m[3])} giây`].filter(Boolean);
  return phan.join(' ');
}
