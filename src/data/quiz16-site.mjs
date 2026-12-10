// Phần RIÊNG của truongvietanh.com cho quiz 16 câu (truongthaison.com có file cùng tên, nội dung khác).
// Sửa chữ, học phí, ngày khai giảng ở đây, không đụng vào code.

export const SITE16 = {
  funnel: 'quiz-school-ready',
  origin: 'https://truongvietanh.com',
  path: '/16-cau-hoi-school-ready',
  api: '/api/lead',
  eyebrow: 'School Ready · Trường Việt Anh',
  schoolName: 'Trường Việt Anh',
  landing: '/school-ready',
  privacy: '/chinh-sach-bao-mat',
  zaloUrl: 'https://zalo.me/1678310120468101523',
  zaloLabel: 'Nhắn Zalo OA Trường Việt Anh →',
  hotline: '0916 961 409',
  contactLine: 'Hotline 0916 961 409 · hoc@truongvietanh.com',
  pdfUrl: '/downloads/16-cau-hoi-school-ready.pdf',

  title: '16 câu hỏi: Con đã sẵn sàng vào lớp 1? | School Ready – Trường Việt Anh',
  description: '5 phút, 16 câu hỏi để bạn tự quan sát con 5–6 tuổi qua 4 lĩnh vực Kiến thức, Kỹ năng, Phẩm chất, Sức khoẻ. Nhận gợi ý việc làm ngay tại nhà để con vào lớp 1 nhẹ nhàng.',

  gateInvite: 'Để lại số Zalo để xem kết quả đầy đủ: năng lực nào con đang tập, vì sao điều đó quan trọng ở lớp 1, và một việc bạn làm được ngay tuần này cho từng năng lực. Trường gửi kèm bản PDF 16 câu hỏi qua Zalo OA Trường Việt Anh.',
  gateNote: 'Trong giờ hành chính, chuyên viên tư vấn của trường gọi lại trong vòng 25 phút. Trường không gửi tin quảng cáo nếu bạn không đồng ý.',
  consent: 'Tôi đồng ý để Trường Việt Anh dùng thông tin trên và kết quả bài quan sát này để liên hệ tư vấn, theo',
  consentAfter: 'và Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15.',
  success: 'Cảm ơn bạn. Trong giờ hành chính, chuyên viên tư vấn của trường sẽ gọi lại cho bạn trong vòng 25 phút. Ngoài giờ, trường sẽ gọi vào đầu giờ làm việc kế tiếp. Bản PDF 16 câu hỏi sẽ được gửi qua Zalo OA Trường Việt Anh.',
  callbackLine: 'Trong giờ hành chính, chuyên viên tư vấn gọi lại trong vòng 25 phút. Ngoài giờ, trường gọi vào đầu giờ làm việc kế tiếp.',
  fullScore: 'Con đã vững cả 16 năng lực bạn quan sát. Đưa con đến một buổi thứ Bảy để giáo viên quan sát cùng bạn và gợi ý bước tiếp theo.',

  birthYears: ['2021', '2020', 'Khác'],

  // Mã cơ sở trùng tên tag cơ sở đang có trong Pancake (worker gắn tag theo mã này).
  campuses: [
    { code: 'VAGV', label: 'Việt Anh Gò Vấp (liên cấp)' },
    { code: 'VABT', label: 'Việt Anh Bình Tân' },
    { code: 'MN VAGV', label: 'Mầm non Việt Anh Gò Vấp' },
    { code: 'Nhân Lễ', label: 'Mầm non Nhân Lễ' },
    { code: 'Thái Sơn', label: 'Mầm non & Tiểu học Thái Sơn (Cần Giuộc)' },
    { code: 'MGIS', label: 'Mekong Xanh – MGIS (Rạch Giá)' },
    { code: '', label: 'Chưa chọn, cần tư vấn', value: 'CHUA_CHON' },
  ],
  fixedCampus: null,

  courses: ['Học thử 1 buổi thứ Bảy', 'Khoá thứ Bảy 4 tuần', 'Học trong tuần', 'Chưa rõ, cần tư vấn'],

  ctaIntro: 'Những khoảng trống này là thứ School Ready rèn mỗi ngày. Đưa con đến một buổi thứ Bảy để giáo viên quan sát cùng bạn.',
  options: [
    {
      id: 'option_a',
      choice: 'A — Học thử 1 buổi thứ Bảy',
      title: 'Lựa chọn A — Học thử 1 buổi thứ Bảy',
      points: ['500.000đ, đã gồm tiền ăn 99.000đ.', 'Nếu đăng ký khoá trong 7 ngày sau buổi học thử: trừ 401.000đ vào học phí.', 'Mỗi lớp thứ Bảy tối đa 20 bé.'],
      button: 'Chọn học thử 1 buổi →',
    },
    {
      id: 'option_b',
      choice: 'B — Học 4 tuần (hoàn học phí)',
      title: 'Lựa chọn B — Học 4 tuần, hoàn 100% học phí nếu bạn thấy không có giá trị',
      points: ['Tiền ăn không hoàn.', 'Điều kiện: con đi ít nhất 3/4 buổi (khoá thứ Bảy) hoặc 16/20 ngày (học trong tuần); bạn dự 1 buổi trao đổi 15 phút với giáo viên ở tuần 2; gửi yêu cầu hoàn trước khi hết tuần 4.', 'Trường hoàn tiền trong 5 ngày làm việc.'],
      button: 'Chọn học 4 tuần →',
    },
  ],
  // Chưa có ngày khai giảng → để trống thì trang không in ra "[ĐIỀN NGÀY]" cho khách thấy.
  openingDate: '',
  feeLine: 'Học phí khác nhau theo cơ sở.',
  choiceDone: 'Trường đã ghi nhận lựa chọn của bạn. Chuyên viên tư vấn sẽ gọi lại để gửi học phí và chọn ngày phù hợp tại cơ sở bạn chọn.',

  shareText: '16 câu hỏi giúp mình nhìn lại con trước khi vào lớp 1. Mất khoảng 5 phút.',
};
