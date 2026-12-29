/**
 * Đoạn giới thiệu cho từng trang thẻ (21/12/2026): trang thẻ chỉ có danh sách bài thì dưới 300 chữ.
 * Mỗi đoạn tả đúng các bài đang có trong thẻ, không nêu số liệu hay dịch vụ mới.
 * Thẻ không có trong danh sách này thì trang giữ như cũ.
 */
const TUYEN_SINH = ['/tuyen-sinh/', 'Tuyển sinh'];
const HOC_PHI = ['/hoc-phi/', 'Học phí Trường Việt Anh'];
const CO_SO = ['/co-so/', 'Các cơ sở'];
const CHUONG_TRINH = ['/chuong-trinh/', 'Chương trình học'];
const THAM_QUAN = ['/dat-lich-tham-quan/', 'Đặt lịch tham quan'];

export const MO_TA_THE = {
  'chuyen-truong': {
    doan: [
      'Ba mẹ tính đổi trường cho con thường hỏi ba việc: con có thật sự cần chuyển không, thủ tục gồm giấy gì, và vào lớp mới con theo kịp bằng cách nào. Các bài trong thẻ này trả lời từng câu.',
      'Bạn sẽ gặp các dấu hiệu nên cân nhắc ở lớp 5 và lớp 9 đến 11, thủ tục chuyển giữa năm học, chuyện nhận học sinh sau khai giảng, và so sánh học liên cấp với đổi trường giữa chừng. Trước khi quyết định, hãy hỏi con điều gì đang làm con khó chịu ở trường hiện tại.',
    ],
    link: [TUYEN_SINH, HOC_PHI, THAM_QUAN],
  },
  'du-hoc': {
    doan: [
      'Chuẩn bị du học, gia đình tốn công nhất ở hai việc: tính tiền và canh hạn nộp. Nhóm bài này viết về cả hai.',
      'Bạn xem được vì sao chi phí thật khác giá niêm yết, mốc nộp hồ sơ đi Anh, cách con vừa xét tuyển trong nước vừa nộp hồ sơ nước ngoài, mức IELTS mà visa và trường đại học đòi, cùng số liệu nhiều năm về du học Mỹ. Đọc từ sớm, khi con còn cấp 2 hoặc đầu cấp 3, gia đình có thời gian lo ngoại ngữ, hồ sơ và tiền.',
    ],
    link: [CHUONG_TRINH, HOC_PHI, TUYEN_SINH],
  },
  'go-vap': {
    doan: [
      'Thẻ này gom các bài cho ba mẹ đang tìm chỗ học cho con quanh Gò Vấp: chọn nhà trẻ và trường mầm non tư thục, so chỉ tiêu và học phí lớp 1 giữa các trường tiểu học tư thục, và cách hỏi khi một trường không công bố học phí.',
      'Đọc xong, bạn nên đến xem tận nơi. Một buổi đi thăm cho bạn thấy lớp học, bếp ăn, sân chơi và quãng đường đưa đón mỗi sáng, những thứ bảng giá không nói được. Trường Việt Anh có cơ sở ở Gò Vấp và Bình Tân.',
    ],
    link: [CO_SO, HOC_PHI, THAM_QUAN],
  },
  ielts: {
    doan: [
      'Trước khi cho con luyện IELTS, ba mẹ nên rõ con cần điểm đó để làm gì: xét tuyển đại học trong nước, nộp hồ sơ du học hay xin visa. Mỗi nơi đòi một mức khác nhau.',
      'Nhóm bài này đi từ câu hỏi có nên cho con làm quen IELTS từ cấp 2, đến lộ trình lên 6.0 ở cấp 3, cách ôn thi và cách Việt Anh xếp tiếng Anh từ mầm non lên THPT. Nếu con còn yếu nền, hãy cho con chắc từ vựng, nghe và đọc trước khi luyện đề.',
    ],
    link: [CHUONG_TRINH, TUYEN_SINH, THAM_QUAN],
  },
  'ky-nang-song': {
    doan: [
      'Kỹ năng sống là những việc con tự làm được khi không có người lớn bên cạnh: tự mặc đồ và dọn đồ, biết chỗ nào trên người không ai được chạm, xử lý khi gặp người lạ, giữ an toàn dưới nước.',
      'Các bài trong thẻ có việc ba mẹ tập được ngay ở nhà, kèm bài về nếp tự lập của học sinh nội trú và chỗ học, chỗ chơi trong trường. Mỗi lần chỉ tập một việc: bạn làm mẫu vài lượt, rồi để con tự làm, chậm cũng được.',
    ],
    link: [CHUONG_TRINH, CO_SO, THAM_QUAN],
  },
  'sgk-2026': {
    doan: [
      'Từ năm 2026 cả nước dùng chung một bộ sách giáo khoa. Đổi sách giữa chừng dễ làm con lạ cách học và hụt một phần kiến thức, nên ba mẹ cần biết con đang đứng ở đâu.',
      'Nhóm bài này chia theo cấp: tiểu học lo giữ nền đọc và toán, THCS lo thi vào lớp 10, THPT lo thi tốt nghiệp và xét đại học. Bạn đọc bài tổng quan trước, rồi đọc bài đúng cấp con đang học. Sau đó ngồi cùng con lật sách mới, đánh dấu phần con chưa được học để ôn dần.',
    ],
    link: [CHUONG_TRINH, TUYEN_SINH, THAM_QUAN],
  },
  'noi-tru': {
    doan: [
      'Cho con ở nội trú là quyết định lớn, nên ba mẹ thường cần cả số liệu lẫn cảm nhận thật về đời sống của con. Các bài trong thẻ này trả lời từng mối lo: chi phí thật là bao nhiêu, một ngày của con diễn ra thế nào, và khi nào con chưa nên đi.',
      'Bạn xem được bảng học phí và chi phí thực tế các trường nội trú ở TP.HCM, danh sách trường và lịch tuyển sinh, so sánh Trường Việt Anh với trường khác, chế độ học nội trú trong ngày, cách cha mẹ giữ liên lạc với con ở xa, cùng bài về văn hoá tự lập và ưu nhược điểm của mô hình này. Trước khi chọn, hãy hỏi con có muốn ở lại trường không, rồi đi xem phòng ở và giờ học buổi tối.',
    ],
    link: [CO_SO, HOC_PHI, THAM_QUAN],
  },
  'noi-tru-hay-ban-tru': {
    doan: [
      'Nội trú hay bán trú là câu hỏi ba mẹ hay gặp khi con sắp vào lớp 6. Hai cách này khác nhau ở chỗ buổi tối con ở đâu và ai kèm con học.',
      'Ba bài trong thẻ giúp bạn cân nhắc: nhà cách trường bao xa, con tự lập đến đâu, tiền ở nội trú mỗi tháng gồm những gì, và nên hỏi trường điều gì trước khi cho con ở ký túc xá. Nhà gần và có người kèm buổi tối thì bán trú thường đủ. Khi đi tham quan, hãy xin xem phòng ở, hỏi ai trông con buổi tối và khoản nào thu riêng ngoài học phí.',
    ],
    link: [CO_SO, HOC_PHI, THAM_QUAN],
  },
  'song-ngu': {
    doan: [
      'Mỗi trường hiểu chữ “song ngữ” một khác, từ thêm vài tiết tiếng Anh đến học một phần các môn bằng tiếng Anh. Các bài trong thẻ giúp ba mẹ phân biệt.',
      'Bạn xem được chương trình song ngữ ở mầm non và tiểu học là gì, hợp với trẻ nào, học sớm có làm con chậm nói không, học phí ở TP.HCM ra sao, và khác gì trường công, trường quốc tế. Khi đi hỏi trường, hãy xin thời khoá biểu để đếm số tiết tiếng Anh mỗi tuần và hỏi ai đứng lớp.',
    ],
    link: [CHUONG_TRINH, HOC_PHI, THAM_QUAN],
  },
  'tam-ly-tre': {
    doan: [
      'Mỗi tuổi con phản ứng một kiểu. Hai đến năm tuổi hay ăn vạ, lên tiểu học bắt đầu so mình với bạn, đến tuổi dậy thì lại đóng cửa phòng. Nhóm bài này đi theo từng giai đoạn để ba mẹ biết điều gì là bình thường và nên ở bên con ra sao.',
      'Thẻ còn có bài về kỹ năng cảm xúc xã hội, chuyện chờ điểm thi lớp 10 và việc đoán bệnh tâm lý theo mạng xã hội. Khi con buồn kéo dài, mất ngủ, bỏ ăn hoặc sợ đến lớp, hãy đưa con gặp chuyên viên tâm lý.',
    ],
    link: [CHUONG_TRINH, CO_SO, THAM_QUAN],
  },
  'truong-quoc-te': {
    doan: [
      'Học phí trường quốc tế ở TP.HCM chênh nhau nhiều giữa các trường và giữa các lớp. Con số niêm yết thường chưa gồm những khoản như phí ghi danh, ăn trưa, xe đưa đón, đồng phục hay lệ phí thi.',
      'Trước khi so sánh, ba mẹ nên cộng mọi khoản thành tổng tiền cho một năm học, rồi nhân lên số năm con còn học. Nhóm bài trong thẻ có bảng học phí, cách chọn trường và góc nhìn về gánh học phí. Mức phí của Trường Việt Anh nằm ở trang học phí bên dưới.',
    ],
    link: [HOC_PHI, CHUONG_TRINH, THAM_QUAN],
  },
  'vao-lop-1': {
    doan: [
      'Năm trước khi con vào lớp 1, nhiều ba mẹ lo con chưa biết đọc. Con còn cần tập những việc khác: tự ăn, tự đi vệ sinh, ngồi nghe và làm một việc đến xong, cầm bút đúng, dám hỏi cô.',
      'Nhóm bài này có lịch chuẩn bị theo tháng, cách dạy chữ và số đúng mức (kèm điều Bộ GD-ĐT cấm), hồ sơ tuyển sinh lớp 1 trường tư và cách giúp con quen lớp trong những tuần đầu.',
    ],
    link: [TUYEN_SINH, HOC_PHI, THAM_QUAN],
  },
  'vao-lop-6': {
    doan: [
      'Lên lớp 6, con chuyển từ một cô chủ nhiệm sang nhiều thầy cô, bài dài hơn, phải tự ghi chép và tự nhớ lịch. Nhóm bài này nói về những việc con nên tập trước khi vào cấp 2.',
      'Bạn cũng xem được chuyện 21 ngày đầu có quyết định cả bốn năm không, hồ sơ và cách xét tuyển lớp 6 trường tư, và phần học phí chênh so với trường công đổi lại được gì. Đọc từ học kỳ 2 lớp 5 thì con còn cả mùa hè để làm quen.',
    ],
    link: [TUYEN_SINH, HOC_PHI, THAM_QUAN],
  },
};
