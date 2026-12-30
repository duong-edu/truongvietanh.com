// Câu hỏi thường gặp ở trang chủ. Chữ trên trang và dữ liệu FAQPage cho Google cùng lấy từ đây để luôn khớp nhau.
export const homeFaq: { q: string; a: string }[] = [
  {
    q: "Trường Việt Anh là trường gì, ở đâu?",
    a: "Trường Việt Anh là hệ thống trường tư thục liên cấp song ngữ Anh-Việt ở TP.HCM, thành lập năm 2011, dạy từ mầm non đến lớp 12. Hai cơ sở chính thức: Gò Vấp (160/72 Phan Huy Ích, Phường An Hội Tây) và Bình Tân (Số 7, Đường 38A, Phường Tân Tạo), nội trú từ lớp 6. Trường không liên quan đến các trường trùng tên ở Bình Dương và Trà Vinh. XXONE\\\"YYB\\\">cơ sở Gò Vấp</a> và <a href=\\\"/co-so/lien-cap-binh-tan\\\"]>cơ sở Bình Tân</a>.",
  },
  {
    q: "Trường Việt Anh tuyển sinh những cấp học nào?",
    a: "Trường Việt Anh tuyển sinh 4 cấp: Mầm Non (từ 12 tháng), Tiểu Học (lớp 1-5), THCS (lớp 6-9) và THPT (lớp 10-12). Hệ thống liên cấp giúp con được đào tạo xuyên suốt mà không bị gián đoạn chương trình.",
  },
  {
    q: "Học phí Trường Việt Anh bao nhiêu?",
    a: "Học phí liên cấp lớp 1–12 tại TP.HCM (cơ sở Gò Vấp và Bình Tân) là 109,9–164,8 triệu đồng/năm, khoảng 9,2–13,7 triệu đồng/tháng nếu chia đều 12 tháng, chưa gồm tiền ăn và phí dịch vụ. Mầm non Việt Anh Gò Vấp 8,0–12,0 triệu đồng/tháng đã gồm ăn; các trường ở Tây Ninh và An Giang có biểu phí riêng, thấp hơn đáng kể. Cùng năm học, trường quốc tế tại TP.HCM ở mức 227,8–999,3 triệu đồng/năm. Xem chi tiết tại trang <a href=\"/hoc-phi\">Học phí</a>.",
  },
  {
    q: "Trường Việt Anh có mấy cơ sở?",
    a: "Trường Việt Anh có 2 cơ sở chính thức tại TP.HCM: cơ sở Gò Vấp (160/72 Phan Huy Ích) và cơ sở Bình Tân. Cùng chủ đầu tư với Trường Việt Anh có 4 trường: Mầm non Việt Anh (Gò Vấp), Mầm non Nhân Lễ, Mầm non và Tiểu học Thái Sơn (Cần Giuộc, Tây Ninh). Trường Việt Anh còn phụ trách vận hành Mầm non và Tiểu học Mekong Xanh (Rạch Giá, An Giang). Xem chi tiết tại trang <a href=\"/co-so\">Hệ thống cơ sở</a>.",
  },
  {
    q: "Trường Việt Anh có nội trú không?",
    a: "Có. Trường nhận học sinh nội trú từ lớp 6 đến lớp 12 tại hai cơ sở Gò Vấp và Bình Tân, TP.HCM. Tiền ở 2,5–3,2 triệu đồng/tháng, mỗi tối có giáo viên kèm bài. Xem chi tiết tại trang <a href=\"/noi-tru\">Trường nội trú</a>.",
  },
  {
    q: "Làm sao để đăng ký tham quan trường?",
    a: "Phụ huynh đăng ký tham quan miễn phí bằng 3 cách: (1) Điền form trên website, (2) Gọi hotline <a href=\"tel:0916961409\">0916 961 409</a>, hoặc (3) Nhắn Zalo. Buổi tham quan kéo dài 60-90 phút, bao gồm thăm cơ sở, gặp giáo viên và dự giờ lớp học.",
  },
  {
    q: "Trình độ tiếng Anh đầu ra của học sinh Trường Việt Anh?",
    a: "Trường Việt Anh có lộ trình đảm bảo giúp học sinh có thể đạt IELTS 6.0+ trước khi tốt nghiệp THPT, bảo hành ghi trong hợp đồng, kèm điều kiện: đi học đủ, dự đủ các buổi kèm và làm hết bài tập giáo viên giao. Đây là mức đủ để xét tuyển vào hầu hết các đại học trên thế giới và nhận học bổng du học.",
  },
];

/** Câu trả lời bỏ thẻ HTML, dùng cho dữ liệu cấu trúc. */
export const plainAnswer = (html: string) => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
