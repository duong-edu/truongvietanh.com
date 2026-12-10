// Quiz "16 câu hỏi sẵn sàng vào lớp 1" — nội dung dùng chung.
// File này GIỐNG HỆT ở hai repo truongvietanh.com và truongthaison.com: sửa chữ thì sửa cả hai.
// Nội dung 16 câu là nguyên văn đã duyệt ("04 – Prompt Claude Code: trang quiz"), không tự sửa chữ.
// Đổi bộ câu hỏi → tăng VERSION để bỏ tiến độ cũ trong trình duyệt.

export const VERSION = 1;
export const QUIZ_ID = 'school_ready_16';

export const DOMAINS = [
  { key: 'KT', id: 'kien_thuc', name: 'Kiến thức' },
  { key: 'KN', id: 'ky_nang', name: 'Kỹ năng' },
  { key: 'PC', id: 'pham_chat', name: 'Phẩm chất' },
  { key: 'SK', id: 'suc_khoe', name: 'Sức khoẻ' },
];

export const QUESTIONS = [
  {
    code: 'KT1', short: 'Đọc truyện theo tranh',
    q: 'Khi bạn đưa một cuốn truyện tranh, con làm gì?',
    options: ['Lật lung tung hoặc bỏ đi sau vài giây', 'Xem tranh khi có người đọc cùng', 'Tự lật từng trang từ đầu đến cuối và kể lại chuyện theo tranh'],
    grade1: 'Trẻ quen cầm sách, lật trang, kể theo tranh sẽ bắt nhịp môn Tiếng Việt nhẹ nhàng hơn.',
    action: 'Mỗi tối đọc cùng con một cuốn truyện tranh khoảng 10 phút. Đọc xong, đưa sách cho con tự lật lại từ trang đầu và kể cho bạn nghe theo tranh. Bạn chỉ hỏi "Rồi sao nữa?", không sửa lời con.',
  },
  {
    code: 'KT2', short: 'Chia đồ theo số người',
    q: 'Khi chia bánh hoặc trái cây cho cả nhà, con làm thế nào?',
    tryNow: '"Con chia cho mỗi người một cái nhé."',
    options: ['Chưa từng để con làm việc này', 'Con chia nhưng thiếu hoặc thừa, cần người lớn đếm lại', 'Con tự đếm số người và chia đủ mỗi người một phần'],
    grade1: 'Toán lớp 1 bắt đầu từ việc đếm đồ vật thật và khớp mỗi người với một phần; chưa làm được thì học số chỉ như học thuộc lòng.',
    action: 'Giao con một việc thật trong mỗi bữa ăn: đặt cho mỗi người một đôi đũa, một cái bát. Để con tự đếm xem nhà có mấy người. Thiếu hay thừa, bạn hỏi "Ai chưa có đũa?" để con tự nhìn ra, không đếm hộ.',
  },
  {
    code: 'KT3', short: 'Tò mò, hỏi "tại sao"',
    q: 'Trong một tuần, con có hỏi "tại sao" về thứ gì đó xung quanh (trời mưa, lá rụng, con kiến bò thành hàng) không?',
    options: ['Hầu như không, con chủ yếu xem điện thoại hoặc TV', 'Thỉnh thoảng, nhưng hỏi xong là thôi', 'Thường xuyên, và con muốn thử tận tay để tìm câu trả lời'],
    grade1: 'Môn Tự nhiên và Xã hội cần trẻ biết quan sát và đặt câu hỏi; tò mò là thứ khó dạy nhất khi đã mất.',
    action: 'Mỗi ngày tắt màn hình 20 phút để cùng con ra ban công, sân hoặc công viên nhìn một thứ: cái cây, đàn kiến, đám mây. Khi con hỏi "tại sao", bạn đáp "Mình thử tìm xem" rồi cùng làm một việc nhỏ, như thả chiếc lá vào chậu nước hay tưới cây rồi chờ xem.',
  },
  {
    code: 'KT4', short: 'Nhớ tên và số điện thoại',
    q: 'Nếu con bị lạc ở siêu thị, con có nói được họ tên đầy đủ của bố hoặc mẹ và một số điện thoại trong nhà không?',
    tryNow: '"Nếu con lạc, con nói gì với cô bảo vệ?"',
    options: ['Chưa nói được', 'Nói được tên nhưng không nhớ số điện thoại', 'Nói được cả hai'],
    grade1: 'Trẻ biết thông tin bản thân và gia đình thì tự tin, an toàn hơn trong môi trường lớn, đông người.',
    action: 'Chơi đóng vai "con bị lạc" mỗi tối 2 phút: một con gấu bông làm cô bảo vệ, con nói tên bố hoặc mẹ và số điện thoại. Biến số điện thoại thành một câu hát ngắn để con dễ nhớ. Khi đi siêu thị, chỉ cho con nhận ra người mặc đồng phục có thể nhờ giúp.',
  },
  {
    code: 'KN1', short: 'Tập trung tự chơi',
    q: 'Con tự chơi một việc con thích (xếp hình, vẽ, nặn) liên tục được bao lâu mà không cần bạn ngồi cạnh hay nhắc?',
    options: ['Dưới 5 phút', '5–15 phút', 'Trên 15 phút'],
    grade1: 'Một tiết học 35 phút; chưa tập trung được 15 phút sẽ mệt, xao nhãng, dễ bị nhắc từ tuần đầu.',
    action: 'Mỗi ngày dành một "giờ tự chơi": bày sẵn một hộp xếp hình hoặc đất nặn, tắt TV, bạn ngồi gần làm việc của mình. Bắt đầu từ khoảng thời gian con đang chơi được, mỗi ngày kéo dài thêm 2–3 phút. Không chen vào khi con đang chơi.',
  },
  {
    code: 'KN2', short: 'Chỉ dẫn 3 bước',
    q: 'Bạn nói một lần duy nhất: "Con cất giày, rửa tay, rồi lấy cho mẹ cái khăn." Con làm được bao nhiêu việc?',
    tryNow: 'Thử tối nay, không nhắc lại.',
    options: ['Một việc hoặc chưa làm việc nào', 'Hai việc, hoặc đủ nhưng sai thứ tự', 'Đủ ba việc, đúng thứ tự'],
    grade1: 'Cô giao chỉ dẫn 2–3 bước cùng lúc cho cả lớp và không nhắc riêng từng bạn.',
    action: 'Mỗi ngày giao con hai việc trong một câu, nói một lần rồi chờ, không nhắc lại. Con làm đủ hai việc ba ngày liền thì tăng lên ba việc. Khen đúng việc con làm: "Con nhớ cả hai việc mẹ nói."',
  },
  {
    code: 'KN3', short: 'Dùng lời khi bị giành đồ',
    q: 'Khi một bạn giành đồ chơi của con, con thường làm gì?',
    options: ['Khóc, đánh hoặc giật lại', 'Chạy đi gọi người lớn', 'Nói với bạn, ví dụ "Tớ đang chơi, chơi xong tớ đưa cậu"'],
    grade1: 'Va chạm nhỏ xảy ra mỗi ngày; trẻ dùng lời nói ít bị cuốn vào xung đột, được bạn quý hơn.',
    action: 'Đóng vai với con bằng hai con thú bông: một con giành đồ, con kia nói "Tớ đang chơi, chơi xong tớ đưa cậu". Đổi vai vài lần. Khi chuyện thật xảy ra với anh chị em hay bạn, bạn nhắc con câu đó và chờ con nói, thay vì giải quyết hộ.',
  },
  {
    code: 'KN4', short: 'Tự lo đồ đi học',
    q: 'Sáng nay, ai là người soạn cặp, mang giày và cất bình nước cho con?',
    options: ['Người lớn làm hết', 'Con làm khi được nhắc từng việc', 'Con tự làm'],
    grade1: 'Cô không còn lo từng việc cá nhân như mầm non; chưa tự lập sẽ lúng túng, mất tập trung.',
    action: 'Dán ở cửa một tờ giấy có hình 3 món con cần mang (bình nước, khăn, áo). Tối nay con tự soạn ba lô theo hình; sáng mai con tự mang giày, tự cất bình nước. Bạn dậy sớm hơn 5 phút để có thời gian chờ con, không làm hộ.',
  },
  {
    code: 'KN5', short: 'Cầm bút 3 ngón',
    q: 'Con cầm bút màu bằng mấy ngón tay?',
    tryNow: 'Đưa con cây bút màu và quan sát.',
    options: ['Nắm cả bàn tay quanh bút', 'Cầm bằng 4–5 ngón, hoặc bạn chưa để ý', 'Cầm bằng 3 ngón (cái, trỏ, giữa) và tô kín hình không lem ra ngoài'],
    grade1: 'Tư thế cầm bút sai từ đầu rất khó sửa, làm con mỏi tay, viết chậm, nản khi tập viết.',
    action: 'Cho đôi tay con một việc khéo mỗi ngày, khoảng 10 phút: nhặt hạt đậu bằng ngón cái và ngón trỏ, vê đất nặn, xé giấy dán tranh, kẹp đồ bằng kẹp phơi. Khi con tô màu, đưa con mẩu bút sáp ngắn (bẻ đôi cây bút) để tay con tự cầm bằng 3 ngón.',
  },
  {
    code: 'PC1', short: 'Háo hức vào lớp 1',
    q: 'Khi nghe nhắc đến chuyện "sắp lên lớp 1", con phản ứng thế nào?',
    options: ['Lo lắng, nói không muốn đi, hoặc sợ bị cô la', 'Không mấy quan tâm', 'Háo hức, hỏi han, kể về điều con muốn làm ở lớp 1'],
    grade1: 'Tâm thế quyết định tuần đầu tiên; vào lớp với nỗi sợ cần nhiều tuần hơn mới bắt nhịp.',
    action: 'Kể cho con nghe một kỷ niệm vui của bạn hồi lớp 1. Đi ngang một trường tiểu học và cùng con nhìn sân trường. Tuyệt đối không dùng lớp 1 để doạ con ("Lên lớp 1 là bị cô phạt đấy").',
  },
  {
    code: 'PC2', short: 'Gọi tên cảm xúc',
    q: 'Khi không làm được một việc (tháp xếp hình đổ, thua trò chơi), con thường làm gì?',
    options: ['Khóc to, ném đồ hoặc giận dỗi lâu', 'Buồn, cần người lớn dỗ mới nguôi', 'Nói được "Con đang bực" hoặc "Con buồn", rồi tự bình tĩnh lại'],
    grade1: 'Ngày nào cũng gặp điều chưa làm được; gọi tên được cảm xúc sẽ tự hồi phục và học tiếp.',
    action: 'Khi con bực, bạn gọi tên giúp con: "Con đang bực vì tháp đổ, đúng không?", rồi cùng con hít thở chậm 3 hơi. Mỗi tối, bạn kể một cảm xúc của chính mình trong ngày ("Hôm nay mẹ hơi buồn vì…") để con nghe cách gọi tên cảm xúc.',
  },
  {
    code: 'PC3', short: 'Kiên trì thử lại',
    q: 'Gặp một việc khó, con thử bao nhiêu lần rồi mới bỏ cuộc hoặc nhờ người làm giúp?',
    options: ['Không thử, nhờ ngay', 'Thử 1–2 lần', 'Thử từ 3 lần trở lên, tự tìm cách khác'],
    grade1: 'Bài mới luôn khó ở lần đầu; kiên trì quan trọng hơn biết trước bài.',
    action: 'Khi con nhờ làm giúp, bạn nói câu của giá trị Tài giỏi: "Thử thêm lần nữa", rồi chỉ giúp một bước nhỏ, không làm hộ cả việc. Khen sự cố gắng thay vì kết quả: "Con đã thử ba lần rồi đấy."',
  },
  {
    code: 'PC4', short: 'Tự chào, cảm ơn, xin lỗi',
    q: 'Gặp người lớn chưa quen (cô giáo mới, bác bảo vệ), con có tự chào, cảm ơn, xin lỗi mà không cần bạn nhắc không?',
    options: ['Không, con nép sau bố mẹ', 'Có, khi được nhắc', 'Có, con tự làm'],
    grade1: 'Trẻ chủ động nói chuyện với người lớn sẽ dám giơ tay hỏi cô khi chưa hiểu bài.',
    action: 'Bạn làm mẫu trước mặt con: chào bác bảo vệ, cảm ơn cô bán hàng. Trước khi vào một nơi mới, hẹn với con "Mình cùng chào nhé". Con còn ngại thì không ép, không chê trước mặt người lạ; khen ngay khi con tự chào dù rất nhỏ.',
  },
  {
    code: 'SK1', short: 'Sức bền khi vận động',
    q: 'Khi đi bộ hoặc chơi ngoài trời khoảng 30 phút, con thường thế nào?',
    options: ['Than mệt, đòi bế hoặc đòi về sau khoảng 10 phút', 'Theo được nhưng mệt rõ rệt', 'Vẫn chơi vui đến cuối'],
    grade1: 'Một buổi học có nhiều tiết liền nhau; sức bền thể chất là nền của sự tập trung.',
    action: 'Mỗi ngày cho con đi bộ hoặc chơi ngoài trời thêm 10 phút so với thường lệ: đi bộ ra tiệm, leo cầu thang thay đi thang máy, chạy đuổi ở công viên. Tăng dần đến 30 phút. Mang theo nước, và không bế khi con còn tự đi được.',
  },
  {
    code: 'SK2', short: 'Thăng bằng, nhảy lò cò',
    q: 'Con nhảy lò cò một chân được mấy bước liên tiếp?',
    tryNow: 'Thử ngay trong phòng khách.',
    options: ['Chưa nhảy được', '1–4 bước', 'Từ 5 bước trở lên, đổi được sang chân kia'],
    grade1: 'Thăng bằng và phối hợp cơ thể liên quan đến tư thế ngồi học và độ khéo của đôi tay.',
    action: 'Dán băng keo thành một đường thẳng hoặc vài ô vuông trên sàn nhà, cùng con chơi nhảy lò cò 5 phút mỗi ngày. Lúc đầu bạn nắm tay con, sau đó buông dần. Đổi chân sau mỗi lượt.',
  },
  {
    code: 'SK3', short: 'Tự đi vệ sinh',
    q: 'Ở một nơi lạ, khi cần đi vệ sinh, con làm gì?',
    options: ['Không dám nói, cố nhịn hoặc khóc', 'Nói với bố mẹ nhưng cần người lớn đi cùng và giúp', 'Tự hỏi người lớn, tự đi và tự rửa tay'],
    grade1: 'Đây là lý do phổ biến khiến trẻ khóc những ngày đầu — con không dám xin cô ra ngoài.',
    action: 'Mỗi khi đến một nơi mới (nhà hàng, siêu thị, nhà người quen), chỉ cho con chỗ nhà vệ sinh và cùng con tập câu "Cô ơi, con xin đi vệ sinh ạ". Ở nhà, để con tự đi, tự xả nước, tự rửa tay; bạn chỉ đứng ngoài cửa.',
  },
];

// Thông điệp tổng theo X (số năng lực đã vững).
export const MESSAGES = [
  { min: 13, text: 'Con đã mang theo phần lớn hành trang cho lớp 1. Vài năng lực còn lại chỉ cần thêm thời gian và những lần thực hành nhỏ mỗi ngày. Bạn giữ nhịp như hiện tại, và thử các việc gợi ý bên dưới để con vào lớp 1 thật nhẹ nhàng.' },
  { min: 8, text: 'Con đang trên đường, và đã đi được hơn nửa chặng. Những năng lực con đang tập là chuyện bình thường ở tuổi này. Mỗi tuần, chọn một việc gợi ý bên dưới làm cùng con; vài tuần sau bạn sẽ thấy con đổi khác.' },
  { min: 0, text: 'Con đang ở đầu con đường, và đây là lúc phù hợp để bắt đầu. Năng lực sẵn sàng không đến từ bài vở, mà từ những việc nhỏ lặp lại mỗi ngày ở nhà và ở lớp. Bắt đầu từ 1–2 việc gợi ý bên dưới; bạn không cần làm tất cả cùng lúc.' },
];

export const DISCLAIMER = 'Kết quả dựa trên những gì bạn quan sát ở nhà, không phải đánh giá chuyên môn. Mỗi đứa trẻ có nhịp phát triển riêng.';

// Bản công khai nhúng vào trang: KHÔNG kèm "Ở lớp 1" và việc làm tuần này — hai phần đó
// nằm ở chi-tiet.json, chỉ tải sau khi phụ huynh để lại thông tin.
export const publicQuestions = () => QUESTIONS.map(({ grade1, action, ...rest }) => rest);
export const lockedDetails = () => Object.fromEntries(QUESTIONS.map((x) => [x.code, { grade1: x.grade1, action: x.action }]));
