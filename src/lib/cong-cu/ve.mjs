/**
 * Danh sách công cụ và HTML của từng khối. Dùng ở trang /cong-cu/<mã>/ lẫn trong bài viết.
 * JS thuần: không DOM, không fs. Phép tính nằm ở public/js/cong-cu-tinh.js.
 */
const o = (nhan, name, extra = '') => `<label class="va-cc__o">${nhan}<input name="${name}" ${extra}></label>`;
const soTien = (nhan, name) => o(nhan, name, 'type="number" min="0" step="100000" inputmode="numeric" placeholder="0"');
const diem = (nhan, name) => o(nhan, name, 'type="number" min="0" max="10" step="0.05" inputmode="decimal"');

export const CONG_CU = [
  {
    id: 'vao-lop',
    nhom: 'chon-truong',
    ten: 'Con sinh năm này thì vào lớp 1 năm nào?',
    ngan: 'Năm vào lớp',
    moTa: 'Nhập năm sinh, xem ngay năm con vào lớp 1, lớp 6, lớp 10 và lớp 12.',
    nguon: 'Tính theo tuổi quy định: trẻ vào lớp 1 lúc 6 tuổi, tính theo năm. Trường hợp học sớm, học muộn có quy định riêng.',
    o: () => o('Năm sinh của con', 'namSinh', 'type="number" min="2005" max="2035" inputmode="numeric" placeholder="2021"'),
    giaiThich: [
      'Ở Việt Nam, tuổi vào lớp 1 tính theo năm sinh chứ không tính theo ngày sinh. Trẻ sinh tháng 1 và trẻ sinh tháng 12 cùng một năm vào lớp 1 cùng một đợt.',
      'Từ lớp 1, con học 5 năm tiểu học, 4 năm trung học cơ sở và 3 năm trung học phổ thông. Vì vậy năm vào lớp 6 là năm sinh cộng 11, năm vào lớp 10 là năm sinh cộng 15.',
      'Biết trước mốc giúp gia đình chuẩn bị đúng lúc. Năm trước khi vào lớp 1 là lúc tập cho con tự ăn, tự mặc, ngồi nghe và cầm bút. Học kỳ 2 của lớp 5 là lúc xem trường cấp 2. Đầu lớp 9 là lúc chọn hướng thi lớp 10.',
      'Nếu con nghỉ học một thời gian, học ở nước ngoài về hoặc có hoàn cảnh đặc biệt, ba mẹ hỏi trực tiếp nhà trường hoặc phòng giáo dục phường để biết con vào lớp nào.',
    ],
    bai: ['chuan-bi-gi-truoc-khi-vao-lop-1'],
  },
  {
    id: 'diem-trung-binh',
    nhom: 'thi-cu',
    ten: 'Tính điểm trung bình môn THCS và THPT',
    ngan: 'Điểm trung bình môn',
    moTa: 'Nhập điểm thường xuyên, giữa kỳ, cuối kỳ để ra điểm trung bình môn học kỳ và cả năm.',
    nguon: 'Công thức theo Thông tư 22/2021/TT-BGDĐT về đánh giá học sinh THCS và THPT.',
    o: () =>
      o('Điểm thường xuyên (cách nhau bằng dấu cách)', 'tx', 'type="text" inputmode="text" placeholder="8 7,5 9"') +
      diem('Điểm giữa kỳ', 'gk') + diem('Điểm cuối kỳ', 'ck') + diem('Cả năm: điểm học kỳ 1', 'hk1') + diem('Cả năm: điểm học kỳ 2', 'hk2'),
    giaiThich: [
      'Mỗi môn có ba loại điểm trong một học kỳ. Điểm đánh giá thường xuyên tính hệ số 1, điểm giữa kỳ hệ số 2, điểm cuối kỳ hệ số 3. Điểm trung bình môn học kỳ bằng tổng các điểm đã nhân hệ số, chia cho số điểm thường xuyên cộng 5, làm tròn đến một chữ số thập phân.',
      'Ví dụ con có ba điểm thường xuyên 8, 7,5 và 9, giữa kỳ 8, cuối kỳ 8,5. Tổng là 24,5 cộng 16 cộng 25,5 bằng 66, chia 8 được 8,3 sau khi làm tròn.',
      'Điểm cả năm tính học kỳ 2 nặng gấp đôi học kỳ 1. Nên một học kỳ đầu chưa tốt vẫn gỡ lại được nếu con tiến bộ ở học kỳ sau.',
      'Một số môn chỉ đánh giá bằng nhận xét, đạt hoặc chưa đạt, nên không có điểm trung bình. Công thức này không dùng cho bậc tiểu học.',
    ],
    bai: [],
  },
  {
    id: 'diem-lop-10',
    nhom: 'thi-cu',
    ten: 'Tính điểm xét tuyển vào lớp 10',
    ngan: 'Điểm xét tuyển lớp 10',
    moTa: 'Cộng điểm Toán, Ngữ văn, Ngoại ngữ và điểm ưu tiên để so với điểm chuẩn các năm.',
    nguon: 'Cách tính của TP.HCM: ba môn hệ số 1. Phương án của năm con thi do Sở GD&ĐT công bố, ba mẹ đối chiếu trước khi đặt nguyện vọng.',
    o: () => diem('Toán', 'toan') + diem('Ngữ văn', 'van') + diem('Ngoại ngữ', 'anh') + o('Điểm ưu tiên (nếu có)', 'uuTien', 'type="number" min="0" max="5" step="0.5" placeholder="0"'),
    giaiThich: [
      'Điểm xét tuyển lớp 10 công lập ở TP.HCM bằng điểm Toán cộng Ngữ văn cộng Ngoại ngữ, mỗi môn hệ số 1, cộng thêm điểm ưu tiên nếu con thuộc diện được cộng.',
      'Con trúng tuyển khi điểm này bằng hoặc cao hơn điểm chuẩn của nguyện vọng đã đăng ký, xét lần lượt từ nguyện vọng 1. Điểm chuẩn mỗi năm một khác vì phụ thuộc chỉ tiêu, số thí sinh và độ khó của đề, nên điểm chuẩn năm trước chỉ để tham khảo.',
      'Khi đặt nguyện vọng, gia đình thường chọn nguyện vọng 1 cao hơn sức con một chút, nguyện vọng 2 vừa sức và nguyện vọng 3 chắc chắn. Lấy điểm thi thử của con nhập vào công cụ rồi so với điểm chuẩn ba năm gần nhất của từng trường.',
      'Học sinh thi tuyển chuyên có cách tính riêng, công cụ này không dùng cho nguyện vọng chuyên.',
    ],
    bai: ['cach-tinh-diem-tuyen-sinh-lop-10'],
  },
  {
    id: 'chi-phi-nam-hoc',
    nhom: 'chon-truong',
    ten: 'Tính chi phí một năm học của con',
    ngan: 'Chi phí một năm học',
    moTa: 'Cộng học phí, tiền ăn, xe đưa đón và các khoản khác để biết một năm và nhiều năm tốn bao nhiêu.',
    nguon: 'Công cụ chỉ cộng những số bạn nhập, không dùng bảng giá của trường nào. Mức thu chính thức xem ở thông báo của từng trường.',
    o: () =>
      soTien('Học phí mỗi tháng', 'hocPhi') + soTien('Tiền ăn mỗi tháng', 'an') + soTien('Xe đưa đón mỗi tháng', 'xe') +
      o('Số tháng đóng trong năm', 'soThang', 'type="number" min="1" max="12" value="9"') +
      soTien('Khoản đóng theo năm (đồng phục, sách, phí khác)', 'khac') +
      o('Tính cho mấy năm', 'soNam', 'type="number" min="1" max="12" value="1"') +
      o('Học phí tăng mỗi năm (%)', 'tang', 'type="number" min="0" max="30" value="0"'),
    giaiThich: [
      'Hai trường có học phí bằng nhau vẫn có thể chênh hàng chục triệu mỗi năm vì tiền ăn, xe đưa đón, đồng phục, sách và các khoản thu đầu năm. So sánh trường nên so tổng cả năm.',
      'Khi đi hỏi trường, ba mẹ xin bảng các khoản thu cả năm, hỏi khoản nào bắt buộc, khoản nào chọn, đóng theo tháng hay theo kỳ, và chính sách hoàn phí nếu con nghỉ giữa chừng.',
      'Nếu tính cho nhiều năm, nhập thêm mức tăng học phí mỗi năm. Hỏi trường mức tăng của ba năm gần đây để nhập cho sát, rồi để dành thêm một khoản cho các hoạt động ngoại khoá con muốn tham gia.',
      'Trường công lập có mức thu thấp hơn, nhưng gia đình thường có thêm tiền học thêm, bán trú và đưa đón. Cộng đủ các khoản đó thì so sánh mới công bằng.',
    ],
    bai: ['tong-chi-phi-that-hoc-truong-cong', 'tong-chi-phi-mot-nam-hoc-viet-anh'],
  },
  {
    id: 'gio-di-ngu',
    nhom: 'nep-nha',
    ten: 'Con nên đi ngủ lúc mấy giờ?',
    ngan: 'Giờ đi ngủ',
    moTa: 'Chọn tuổi và giờ thức dậy để biết con nên lên giường lúc nào mới ngủ đủ.',
    nguon: 'Số giờ ngủ theo khuyến nghị năm 2016 của American Academy of Sleep Medicine.',
    o: () =>
      '<label class="va-cc__o">Tuổi của con<select name="tuoi"><option value="3-5">3 đến 5 tuổi</option><option value="6-12" selected>6 đến 12 tuổi</option><option value="13-18">13 đến 18 tuổi</option></select></label>' +
      o('Giờ con phải thức dậy', 'gioDay', 'type="time" value="06:00"'),
    giaiThich: [
      'Ngủ đủ giúp con tập trung trên lớp, nhớ bài và giữ được tâm trạng ổn định. Trẻ thiếu ngủ thường không kêu mệt mà lại nghịch hơn, cáu hơn hoặc hay quên.',
      'Theo khuyến nghị, trẻ 3 đến 5 tuổi cần 10 đến 13 giờ mỗi ngày tính cả ngủ trưa, trẻ 6 đến 12 tuổi cần 9 đến 12 giờ, thiếu niên 13 đến 18 tuổi cần 8 đến 10 giờ.',
      'Giờ công cụ đưa ra là giờ ngủ được, nên con cần lên giường sớm hơn chừng 15 đến 30 phút. Tắt màn hình trước khi ngủ, giữ giờ thức dậy gần nhau cả ngày thường lẫn cuối tuần thì con dễ ngủ hơn.',
      'Nếu con ngủ đủ giờ mà vẫn buồn ngủ ban ngày, ngáy to, ngủ không yên hoặc thức giấc nhiều lần trong đêm, ba mẹ đưa con đi khám.',
    ],
    bai: ['chuan-bi-gi-truoc-khi-vao-lop-1'],
  },
  {
    id: 'hen-gio-hoc',
    nhom: 'tu-hoc',
    ten: 'Hẹn giờ học tập trung',
    ngan: 'Hẹn giờ học',
    moTa: 'Đặt giờ học và giờ nghỉ xen kẽ, đồng hồ tự đếm và báo khi đến lúc đổi.',
    nguon: 'Cách chia giờ học và nghỉ xen kẽ quen gọi là Pomodoro. Chọn độ dài hợp với sức tập trung của mình.',
    o: () =>
      '<label class="va-cc__o">Học bao lâu<select name="hoc"><option value="15">15 phút</option><option value="25" selected>25 phút</option><option value="45">45 phút</option></select></label>' +
      '<label class="va-cc__o">Nghỉ bao lâu<select name="nghi"><option value="5" selected>5 phút</option><option value="10">10 phút</option></select></label>' +
      '<div class="va-cc__dong-ho" data-dong-ho role="timer">25:00</div><p class="va-cc__trang-thai" data-trang-thai aria-live="polite">Sẵn sàng</p>' +
      '<div class="va-cc__nut"><button type="submit" data-bat>Bắt đầu</button><button type="button" data-lai>Đặt lại</button></div>',
    giaiThich: [
      'Ngồi học liền nhiều giờ thường làm đầu óc mệt và đọc trước quên sau. Chia thành từng phiên ngắn, giữa hai phiên nghỉ vài phút, con dễ bắt đầu hơn và giữ được sức đến bài cuối.',
      'Trước khi bấm bắt đầu, ghi ra một việc cụ thể sẽ làm trong phiên này, ví dụ mười câu toán hay một đoạn văn. Cất điện thoại sang phòng khác, chỉ để lại đồ dùng của môn đang học.',
      'Hết giờ học thì đứng dậy, uống nước, nhìn ra xa. Đừng mở mạng xã hội trong giờ nghỉ vì rất khó dừng. Sau bốn phiên, nghỉ dài hơn chừng 20 phút.',
      'Học sinh nhỏ tuổi nên bắt đầu bằng phiên 15 phút. Khi con ngồi trọn vài phiên mà không sốt ruột thì tăng lên 25 phút.',
    ],
    bai: [],
  },
  {
    id: 'bang-cuu-chuong',
    nhom: 'be-vui',
    ten: 'Luyện bảng cửu chương',
    ngan: 'Bảng cửu chương',
    moTa: 'Chọn một bảng hoặc trộn từ 2 đến 9, trả lời từng câu và xem mình đúng được bao nhiêu.',
    nguon: 'Câu hỏi sinh ngẫu nhiên ngay trên máy của con, không cần đăng ký.',
    o: () =>
      '<label class="va-cc__o">Luyện bảng<select name="bang"><option value="0">Trộn từ 2 đến 9</option>' +
      [2, 3, 4, 5, 6, 7, 8, 9].map((n) => '<option value="' + n + '">Bảng ' + n + '</option>').join('') +
      '</select></label><div class="va-cc__dong-ho" data-cau aria-live="polite">2 × 2 = ?</div>' +
      '<label class="va-cc__o">Con trả lời<input name="dap" type="number" inputmode="numeric" autocomplete="off"></label>' +
      '<p class="va-cc__trang-thai" data-trang-thai aria-live="polite">Đúng 0 trên 0 câu</p>' +
      '<div class="va-cc__nut"><button type="submit">Trả lời</button><button type="button" data-lai>Làm lại từ đầu</button></div>',
    giaiThich: [
      'Thuộc bảng cửu chương giúp con làm phép nhân, chia và giải toán đố nhanh hơn, vì không phải dừng lại đếm. Trẻ thường học bảng này từ lớp 2 và lớp 3.',
      'Nên luyện từng bảng một. Bắt đầu với bảng 2 và bảng 5 vì dễ nhớ, rồi đến bảng 3, 4, sau cùng là 6, 7, 8, 9. Khi con trả lời đúng gần hết một bảng thì chuyển sang trộn.',
      'Mỗi ngày năm đến mười phút đều đặn có ích hơn một buổi dài cuối tuần. Ba mẹ có thể ngồi cạnh, đọc câu hỏi thành tiếng và để con đáp trước khi gõ.',
      'Con trả lời sai thì màn hình cho xem đáp án đúng rồi hỏi câu khác. Đừng giục và đừng trách, con cần thấy sai là chuyện bình thường khi đang học.',
    ],
    bai: [],
  },
  {
    id: 'dem-nguoc',
    nhom: 'tu-hoc',
    ten: 'Đếm ngược đến ngày thi',
    ngan: 'Đếm ngược ngày thi',
    moTa: 'Chọn ngày thi để biết còn bao nhiêu ngày, bao nhiêu tuần và chia bài cho từng tuần.',
    nguon: 'Đếm theo lịch trên máy bạn. Ngày thi chính thức do nhà trường và Sở GD&ĐT công bố.',
    o: () => o('Ngày thi', 'ngay', 'type="date"') + o('Số bài hoặc chương còn phải ôn (không bắt buộc)', 'soBai', 'type="number" min="1" max="500" inputmode="numeric"'),
    giaiThich: [
      'Biết còn đúng bao nhiêu ngày giúp con bớt cảm giác kỳ thi còn xa rồi dồn hết vào tuần cuối. Nhập thêm số bài hoặc số chương còn phải ôn, công cụ chia ra mỗi tuần cần xong bao nhiêu.',
      'Nên chừa tuần cuối để làm đề và xem lại chỗ sai, đừng xếp bài mới vào đó. Phép chia ở đây đã trừ sẵn một tuần nếu thời gian còn đủ dài.',
      'Con có thể in kế hoạch tuần ra giấy, dán ở bàn học và gạch dần. Tuần nào không kịp thì dời phần còn lại sang tuần sau, đừng thức khuya để bù.',
      'Ngủ đủ vẫn quan trọng hơn học thêm một giờ lúc nửa đêm, nhất là mấy hôm sát ngày thi.',
    ],
    bai: [],
  },
  {
    id: 'cong-tru',
    nhom: 'be-vui',
    ten: 'Bé tập cộng trừ',
    ngan: 'Cộng trừ cho bé',
    moTa: 'Phép cộng, phép trừ trong phạm vi 10, 20 hoặc 100, hỏi từng câu và đếm số câu đúng.',
    nguon: 'Câu hỏi sinh ngẫu nhiên ngay trên máy, phép trừ không ra số âm.',
    o: () =>
      '<label class="va-cc__o">Phạm vi<select name="pham"><option value="10">Trong phạm vi 10</option><option value="20">Trong phạm vi 20</option><option value="100">Trong phạm vi 100</option></select></label>' +
      '<div class="va-cc__dong-ho" data-cau aria-live="polite">1 + 1 = ?</div>' +
      '<label class="va-cc__o">Con trả lời<input name="dap" type="number" inputmode="numeric" autocomplete="off"></label>' +
      '<p class="va-cc__trang-thai" data-trang-thai aria-live="polite">Đúng 0 trên 0 câu</p>' +
      '<div class="va-cc__nut"><button type="submit">Trả lời</button><button type="button" data-lai>Làm lại từ đầu</button></div>',
    giaiThich: [
      'Trước lớp 1 và trong lớp 1, con làm quen cộng trừ trong phạm vi nhỏ. Hiểu phép tính bằng đồ vật thật trước, rồi mới tính nhẩm trên màn hình, con sẽ nhớ lâu hơn.',
      'Ba mẹ bắt đầu ở phạm vi 10. Cho con dùng que tính, hạt nhựa hay ngón tay, không cần tính nhanh. Khi con đúng đều thì chuyển sang phạm vi 20.',
      'Phạm vi 100 hợp với học sinh lớp 2 trở lên. Mỗi lần chơi khoảng mười câu là đủ, dừng lúc con còn thích để hôm sau con muốn chơi tiếp.',
      'Con trả lời sai thì màn hình cho xem đáp án đúng. Hỏi con đã tính thế nào, nghe con kể, rồi cùng làm lại bằng đồ vật.',
    ],
    bai: [],
  },
];

export const NHOM_CONG_CU = [
  { id: 'chon-truong', ten: 'Chọn trường cho con' },
  { id: 'thi-cu', ten: 'Điểm và thi cử' },
  { id: 'tu-hoc', ten: 'Tự học mỗi ngày' },
  { id: 'be-vui', ten: 'Bé học mà chơi' },
  { id: 'nep-nha', ten: 'Ngủ và sức khỏe' },
];

export const congCu = (id) => CONG_CU.find((c) => c.id === id) || null;

const TAI = '<link rel="stylesheet" href="/styles/cong-cu.css?v=3"><script type="module" src="/js/cong-cu.js?v=3"></script>';

/** HTML một khối công cụ. trongBai: tên khối là link tới trang riêng của công cụ. */
export function veCongCu(id, { trongBai = false } = {}) {
  const c = congCu(id);
  if (!c) return '';
  const ten = trongBai
    ? `<a class="va-cc__ten" href="/cong-cu/${c.id}/">${c.ten}</a>`
    : '';
  return `${TAI}<form class="va-cc" data-cong-cu="${c.id}" aria-label="${c.ten}">${ten}<div class="va-cc__luoi">${c.o()}</div><div class="va-cc__kq" data-ket-qua aria-live="polite" hidden></div><p class="va-cc__nguon">${c.nguon}</p></form>`;
}

/** Công cụ gắn sẵn vào bài cũ theo slug (bài đầu tiên khai trước được ưu tiên). */
export function congCuCuaBai(slug) {
  return CONG_CU.find((c) => c.bai.includes(slug))?.id || null;
}

const DOAN_LINK =
  /<p(?:\s[^>]*)?>\s*(?:<(?:strong|b|em)>\s*)*<a\s[^>]*href="(?:https?:\/\/(?:www\.)?truongvietanh\.com)?\/cong-cu\/([a-z0-9-]+)\/?(?:[?#][^"]*)?"[^>]*>(?:(?!<\/a>)[\s\S])*<\/a>\s*(?:<\/(?:strong|b|em)>\s*)*\.?\s*<\/p>/gi;

/**
 * Gắn công cụ vào thân bài: đoạn chỉ có một link tới /cong-cu/<mã>/ thành khối công cụ;
 * bài có trong danh sách gắn sẵn mà chưa có khối nào thì thêm ở cuối.
 */
export function ganCongCu(html, slug) {
  const daCo = new Set();
  let ra = String(html || '').replace(DOAN_LINK, (doan, id) => {
    if (!congCu(id) || daCo.has(id)) return doan;
    daCo.add(id);
    return veCongCu(id, { trongBai: true });
  });
  const san = congCuCuaBai(slug);
  if (san && !daCo.size) ra += veCongCu(san, { trongBai: true });
  return ra;
}
