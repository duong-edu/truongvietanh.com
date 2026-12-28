// Bài dẫn quy định cũ được sửa đúng đoạn theo Thông tư 15/2026; phần còn lại giữ nguyên.
import { describe, expect, it, vi } from 'vitest';
import { apBaiSua, apNgayCuoiBai, chuanHoa, suaCum, type BaiCms } from './bai-sua';

const THANG9 = `<p>Phần lớn trường tư vẫn nhận học sinh sau khai giảng nếu lớp còn chỗ. Hồ sơ gồm đơn xin chuyển trường, học bạ, giấy khai sinh sao y và giấy chuyển trường do trường cũ cấp. Phần khó không nằm ở giấy tờ.</p>
<h2>Hồ sơ chuyển trường gồm những gì?</h2><p>Bốn thứ cơ bản, và thứ tự làm quan trọng hơn danh sách.</p>
<table><thead><tr><th>Giấy tờ</th><th>Lấy ở đâu</th></tr></thead><tbody> <tr><td>Đơn xin chuyển trường</td><td>Theo mẫu, nộp tại trường cũ</td></tr> <tr><td>Học bạ</td><td>Trường cũ cấp</td></tr></tbody></table>
<p>Trình tự nên làm: <strong>liên hệ trường mới trước để chắc còn chỗ</strong>, rồi mới nộp đơn xin chuyển ở trường cũ.</p>
<p>Về căn cứ pháp lý, thủ tục chuyển trường ở bậc trung học thực hiện theo Điều lệ trường trung học cơ sở, trung học phổ thông ban hành kèm <strong>Thông tư 32/2020/TT-BGDĐT</strong>; bậc tiểu học theo <strong>Thông tư 28/2020/TT-BGDĐT</strong>. Trường tư thường xử lý nhanh hơn.</p>
<ul><li dir="ltr"><p>Bộ Giáo dục và Đào tạo — Thông tư 32/2020/TT-BGDĐT (Điều lệ trường THCS,
THPT) và Thông tư 28/2020/TT-BGDĐT (Điều lệ trường tiểu
học).</p></li><li>Rumberger, R. W.</li></ul>
<details><summary>Trường cũ có quyền giữ hồ sơ không cho chuyển không?</summary><p>Không. Việc chuyển trường là quyền của gia đình và được quy định trong Điều lệ trường học. Nếu gặp khó khăn, hãy đề nghị.</p></details>`;

describe('sửa đoạn theo Thông tư 15/2026', () => {
  it('bài chuyển trường sau khai giảng: thủ tục mới, không còn quy định cũ, phần khác giữ nguyên', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const bai = apBaiSua({ slug: 'con-nhan-hoc-sinh-thang-9-chuyen-truong-sau-khai-giang', content: THANG9, excerpt: '', date_updated: '2026-09-01' });
    expect(warn).not.toHaveBeenCalled();
    expect(bai.content).not.toMatch(/32\/2020|28\/2020|giấy chuyển trường|nộp tại trường cũ/);
    expect(bai.content).toContain('nộp đơn cho trường mới trước');
    expect(bai.content).toContain('3 ngày làm việc (Thông tư 15/2026/TT-BGDĐT). Nếu gặp khó khăn');
    expect(bai.content).toContain('Trường tư thường xử lý nhanh hơn.');
    expect(bai.content).toContain('<li>Rumberger, R. W.</li>');
    expect(bai.content).toContain('<li dir="ltr"><p>Bộ Giáo dục và Đào tạo, Thông tư 15/2026/TT-BGDĐT');
    expect(bai.date_updated).toBe('2026-12-28T09:00:00.000Z');
    warn.mockRestore();
  });

  it('bài vào lớp 1: đổi cả câu trong bài và dòng nguồn, kể cả khi bản gốc xuống dòng giữa câu', () => {
    const goc = 'theo <strong>Điều 33 Điều lệ trường tiểu học</strong> ban hành kèm Thông tư 28/2020/TT-BGDĐT. <ul><li>Thông tư 28/2020/TT-BGDĐT ban hành Điều lệ trường tiểu học, Điều 33 — tuổi học sinh tiểu học và các trường hợp vào\nlớp 1 muộn.</li></ul>';
    const bai = apBaiSua({ slug: 'chuan-bi-gi-truoc-khi-vao-lop-1', content: goc });
    expect(bai.content).not.toMatch(/28\/2020|Điều 33/);
    expect(bai.content).toContain('<strong>khoản 1 Điều 31 Điều lệ trường phổ thông</strong> ban hành kèm Thông tư 15/2026/TT-BGDĐT.');
  });

  it('bài khác giữ nguyên; bài trong CMS đã đổi thì báo trong log build', () => {
    const khac = { slug: 'bai-khac', content: 'Thông tư 32/2020', date_updated: 'x' };
    expect(apBaiSua(khac)).toBe(khac);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const doi = { slug: '7-cau-hoi-nen-hoi-truong-thcs', content: '<p>Bài đã viết lại.</p>', date_updated: 'x' };
    expect(apBaiSua(doi)).toBe(doi);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});

describe('khớp theo chữ hiện trên web', () => {
  it('bỏ thẻ, giải mã &nbsp;, coi gạch dài và hai chấm như dấu phẩy, gộp khoảng trắng', () => {
    expect(chuanHoa('<p>Tiêu chí:&nbsp;<strong>học phí</strong> \u2014 sĩ số ,\n rõ.</p>').chu.trim()).toBe('Tiêu chí, học phí, sĩ số, rõ.');
    expect(chuanHoa('<p>Thế này. \u2014 Và 🎯 [xem bảng](/hoc-phi/)</p>').chu.trim()).toBe('Thế này. Và xem bảng');
  });

  it('thẻ đóng lẻ nằm trong đoạn bị thay được giữ lại', () => {
    expect(suaCum('<p><strong>Hệ thống có 6 cơ sở</strong> tại đó.</p>', '6 cơ sở tại', '2 cơ sở ở')).toBe('<p><strong>Hệ thống có </strong>2 cơ sở ở đó.</p>');
  });
});

describe('sai sự thật: số cơ sở, ví dụ chưa xảy ra, hồ sơ chuyển trường', () => {
  it('đổi câu 6 cơ sở dù bản gốc còn gạch dài, &nbsp;, xuống dòng', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const bai = apBaiSua({
      slug: 'tieu-hoc-tan-binh',
      content: '<p><strong>Không.</strong> Hệ thống thành lập năm 2011, hiện có 6&nbsp;cơ sở; ở TP.HCM,\nhai cơ sở có tiểu học là Gò Vấp và Bình Tân \u2014 cả hai.</p>',
      date_updated: '2026-11-01T00:00:00.000Z',
    });
    expect(warn).not.toHaveBeenCalled();
    // gạch dài đứng ngoài đoạn khớp thì luật không đụng
    expect(bai.content).toContain('hiện có 2 cơ sở chính thức tại TP.HCM, là Gò Vấp và Bình Tân, đều có tiểu học \u2014 cả hai.</p>');
    expect(bai.date_updated).toBe('2026-12-28T09:00:00.000Z');
    warn.mockRestore();
  });

  it('bài song ngữ: cả thân bài lẫn câu trong hỏi đáp', () => {
    const bai = apBaiSua({
      slug: 'top-truong-song-ngu-tphcm-2026-2027',
      content: '<p>Hệ thống có 6 cơ sở tại TP.HCM, Tây Ninh và An Giang. Riêng cụm Long Hậu.</p><h3>Có phải không?</h3><p>Dạy tại 6 cơ sở ở TP.HCM, Tây Ninh và An Giang.</p>',
    });
    expect(bai.content).toBe(
      '<p>Trường Việt Anh có 2 cơ sở chính thức tại TP.HCM, cùng các trường cùng chủ đầu tư (TP.HCM, Tây Ninh) và trường do Việt Anh phụ trách vận hành (An Giang). Riêng cụm Long Hậu.</p><h3>Có phải không?</h3><p>Dạy tại 2 cơ sở chính thức ở TP.HCM.</p>',
    );
  });

  it('bài SGK: bỏ mục ba ví dụ, đánh số lại, giữ khối bọc và các mục khác', () => {
    const goc =
      '<article class="va-post"><h2>3. Bảy khuyến nghị</h2><p>Giữ.</p>' +
      '<h2>4. Ba ví dụ thực tế từ Trường Việt Anh</h2><h3>Ví dụ 1</h3><p>Đỗ Ngoại thương.</p><h3>Ví dụ 2</h3><p>Hè 2027.</p>' +
      '<h2 id="to-do">5. To-do list 9 việc</h2><ul><li>Họp gia đình.</li></ul><h2>Quan điểm</h2><p>Cuối.</p></article>';
    const bai = apBaiSua<BaiCms>({ slug: 'sgk-thong-nhat-2026-thpt', content: goc });
    expect(bai.content).toBe(
      '<article class="va-post"><h2>1. Bảy khuyến nghị</h2><p>Giữ.</p><h2 id="to-do">2. To-do list 9 việc</h2><ul><li>Họp gia đình.</li></ul><h2>Quan điểm</h2><p>Cuối.</p></article>',
    );
    expect(bai.date_updated).toBe('2026-12-28T09:00:00.000Z');
  });

  it('bài chuyển trường giữa năm: không còn chuyển theo học bạ', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const bai = apBaiSua({ slug: 'co-nen-chuyen-truong-giua-nam', content: '<p>Điểm và nhận xét đã có được chuyển theo học bạ sang trường mới. Phần khác.</p>' });
    expect(bai.content).toContain('theo bảng tổng hợp kết quả đánh giá rèn luyện và học tập (Thông tư 15/2026/TT-BGDĐT). Phần khác.');
    // hai luật căn cứ và nguồn không có trong đoạn thử thì phải báo
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('không khớp thì giữ nguyên bài và in đoạn gần giống', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const bai = { slug: 'mam-non-go-vap', content: '<p>Hệ thống hiện có 7 cơ sở.</p>' };
    expect(apBaiSua(bai)).toBe(bai);
    expect(String(warn.mock.calls[0]?.[1])).toContain('hiện có 7 cơ sở');
    warn.mockRestore();
  });

  it('học phí bài trường quốc tế: thay "trung bình 120 triệu" ở cả thân bài lẫn hỏi đáp', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const bai = apBaiSua({
      slug: 'hoc-phi-truong-quoc-te-tphcm-2026-2027',
      content: '<p>Trường có 6 cơ sở tại TP.HCM, Tây Ninh và An Giang. Khối lớp 1–12 trung bình khoảng 120 triệu đồng/năm, chưa gồm tiền ăn (khoảng 20–25 triệu/năm) và ký túc xá nội trú THCS/THPT (khoảng 20–25 triệu/năm).</p><h3>Bao nhiêu?</h3><p>Trung bình khoảng 120 triệu đồng/năm cho khối lớp 1–12.</p>',
    });
    expect(warn).not.toHaveBeenCalled();
    expect(bai.content).not.toContain('120 triệu');
    expect(bai.content).not.toContain('20–25 triệu');
    expect(bai.content).toContain('Khối lớp 1–12 từ 109,9 đến 164,8 triệu đồng/năm, chưa gồm tiền ăn bán trú (19,8 triệu/năm ở tiểu học, 36,5 triệu/năm từ lớp 6 đến 11, 40,7 triệu ở lớp 12 nội trú) và tiền ở nội trú (2,5 triệu/tháng tại Gò Vấp, 3,2 triệu/tháng tại Bình Tân).</p>');
    expect(bai.content).toContain('<p>Từ 109,9 đến 164,8 triệu đồng/năm cho khối lớp 1–12.</p>');
    warn.mockRestore();
  });

  it('mầm non Gò Vấp là trường cùng chủ đầu tư, không tính vào 2 cơ sở chính thức', () => {
    const bai = apBaiSua({ slug: 'mam-non-go-vap', content: '<p>Hiện hiện có 6 cơ sở; bậc mầm non chỉ có ở đây.</p>' });
    expect(bai.content).toContain('hiện có 2 cơ sở chính thức tại TP.HCM và các trường cùng chủ đầu tư; bậc mầm non');
  });

  it('bài quận đổi cả câu 6 cơ sở lẫn lời tả link; bài chương trình bỏ câu "tại đây!"', () => {
    const goc = '<p>Hệ thống hiện có 6 cơ sở.</p><ul><li><a href="/blog/a/">Vì sao?</a>, đào sâu bằng chứng về sĩ số.</li></ul>';
    const quan = apBaiSua({ slug: 'tieu-hoc-go-vap', content: goc });
    expect(quan.content).toContain('hiện có 2 cơ sở chính thức tại TP.HCM.');
    expect(quan.content).toContain('<a href="/blog/a/">Vì sao?</a>, góc nhìn của người sáng lập về việc theo sát từng trẻ.');
    const ct = apBaiSua({ slug: 'chuong-trinh-dao-tao', content: '<p>Thân.</p>', excerpt: 'IELTS 6.0+ khi tốt nghiệp. Xem chi tiết lộ trình liên cấp tại đây!' });
    expect(ct.excerpt).toBe('IELTS 6.0+ khi tốt nghiệp.');
    expect(ct.content).toBe('<p>Thân.</p>');
  });

  it('ngày kiểm lại chỉ lấy khi bài có ghi mốc đó', () => {
    const co = apBaiSua({ slug: 'hoc-phi-truong-hong-ha-go-vap', content: '<p>Truy cập 13/09/2026, kiểm lại 24/09/2026.</p>', date_updated: '2026-08-09T00:00:00.000Z' });
    expect(co.date_updated).toBe('2026-09-24T09:00:00.000Z');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const khong = { slug: 'hoc-phi-truong-hong-ha-go-vap', content: '<p>Đã đổi.</p>' };
    expect(apBaiSua(khong)).toBe(khong);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});

describe('dòng "Cập nhật lần cuối" cuối bài theo ngày đầu trang', () => {
  const ap = (goc: BaiCms) => apNgayCuoiBai(apBaiSua(goc), goc);

  it('bài đổi ngày: chỉ đổi dòng ký tên cuối bài, giữ thẻ bao và ngày trích nguồn', () => {
    const bai = ap({
      slug: 'tieu-hoc-go-vap',
      content: '<p>Trang nguồn ghi "Cập nhật lần cuối: 01/05/2026". Hiện có 6 cơ sở, hiện có 6 cơ sở.</p><p><em>Cập nhật lần cuối:&nbsp;01/11/2026.</em></p>',
      date_updated: '2026-11-01T00:00:00.000Z',
    });
    expect(bai.content).toContain('"Cập nhật lần cuối: 01/05/2026"');
    expect(bai.content).toContain('<p><em>Cập nhật lần cuối:&nbsp;28/12/2026.</em></p>');
  });

  it('bài Hồng Hà: cả hai nơi cùng ghi ngày kiểm lại', () => {
    const bai = ap({
      slug: 'hoc-phi-truong-hong-ha-go-vap',
      content: '<p>Kiểm lại 24/09/2026: kiểm lại 24/09/2026.</p><p>Cập nhật lần cuối: 13/09/2026</p>',
      date_updated: '2026-08-09T00:00:00.000Z',
    });
    expect(bai.content).toContain('<p>Cập nhật lần cuối: 24/09/2026</p>');
  });

  it('bài không đổi ngày thì giữ nguyên', () => {
    const goc = { slug: 'bai-khac', content: '<p>Cập nhật lần cuối: 01/01/2026</p>', date_updated: '2026-08-09T00:00:00.000Z' };
    expect(ap(goc)).toBe(goc);
  });
});

// Đoạn thử chép theo chữ và thẻ của bài đang trên web ngày 28/12/2026.
describe('học bổng, nội trú, học phí, bảo hành IELTS, tỷ lệ đỗ, tiền ăn', () => {
  const ap = (slug: string, content: string, them: Partial<BaiCms> = {}) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const bai = apBaiSua<BaiCms>({ slug, content, ...them });
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
    return bai;
  };

  it('bài tuyển sinh: mục học bổng thay bằng hai đường dẫn, giữ tiêu đề; bỏ "20-50%"; nội trú có Bình Tân', () => {
    const moTa = 'Quy trình nộp hồ sơ đơn giản, học bổng 20-50%, đăng ký tham quan miễn phí ngay hôm nay!';
    const bai = ap(
      'tuyen-sinh',
      '<h2>Chính sách học bổng & ưu đãi 2026</h2>\n<h3>Học bổng thành tích</h3>\n<ul><li>30% học phí: GPA ≥ 8.5</li></ul>\n' +
        '<h3>Ưu đãi đặc biệt</h3>\n<ul><li>Tặng bộ đồng phục và sách giáo khoa năm đầu</li></ul>\n<h2>Hồ sơ cần chuẩn bị</h2><p>Giữ.</p>' +
        '<p>Ký túc xá nội trú hiện đại tại cơ sở Gò Vấp, từ lớp 6 trở lên.</p><p>Thời gian tham quan: 60-90 phút (Thứ 2-6, 8h-17h)</p>',
      { excerpt: moTa, meta_description: moTa },
    );
    expect(bai.content).toMatch(/^<h2>Chính sách học bổng & ưu đãi 2026<\/h2><p>[^\n]*<\/p><h2>Hồ sơ cần chuẩn bị<\/h2><p>Giữ\.<\/p>/);
    expect(bai.content).toContain('<a href="/hoc-bong/">');
    expect(bai.content).toContain('<a href="/hoc-phi/">');
    expect(bai.content).not.toMatch(/GPA|đồng phục|<h3>/);
    expect(bai.content).toContain('tại cơ sở Gò Vấp và Bình Tân, từ lớp 6 trở lên.');
    expect(bai.content).toContain('(Thứ 2 đến Thứ 7, 07:00 đến 19:00)');
    for (const k of ['excerpt', 'meta_description'] as const) expect(bai[k]).toBe('Quy trình nộp hồ sơ đơn giản, đăng ký tham quan miễn phí ngay hôm nay!');
  });

  it('không còn mục học bổng thì giữ nguyên bài và báo trong log build', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const bai = { slug: 'tuyen-sinh', content: '<p>Đã viết lại.</p>' };
    expect(apBaiSua(bai)).toBe(bai);
    expect(warn.mock.calls.some((c) => String(c[0]).includes('không thấy mục cần thay'))).toBe(true);
    warn.mockRestore();
  });

  it('bài du học bán phần: bảo hành 6.0+ kèm điều kiện, không tỷ lệ đỗ, học phí theo năm, không "tích hợp"', () => {
    const bai = ap(
      'bang-dai-hoc-top-68-du-hoc-ban-phan',
      '<p>Ghé một trong 6 cơ sở của Việt Anh tại TP.HCM, Tây Ninh và An Giang.</p>' +
        '<p>Cam kết đầu ra IELTS 6.0–8.0 (trung bình 6.5) được ký kết bằng văn bản với từng học sinh.</p>' +
        '<p>99% học sinh Việt Anh đỗ đại học theo nguyện vọng. Trong đó có những em chọn du học bán phần.</p>' +
        '<ul><li>Tại THPT Việt Anh, cam kết đầu ra 6.0–8.0 có văn bản ký kết.</li></ul>' +
        '<p>Học phí tại Việt Anh từ khoảng 5–12 triệu đồng/tháng, bằng khoảng 1/3 so với trường quốc tế. Phần sau.</p>' +
        '<p>Có. Chương trình tại Việt Anh tích hợp chương trình quốc gia với phương pháp giảng dạy theo chuẩn Oxford (OIC) và Academic English, học sinh vẫn thi THPT quốc gia bình thường và 99% đỗ đại học theo nguyện vọng. IELTS là năng lực cộng thêm.</p>',
    );
    expect(bai.content).not.toMatch(/8\.0|6\.5|99%|5–12|1\/3|tích hợp/);
    expect(bai.content).toContain(
      '<p>Bảo hành đầu ra IELTS 6.0+ ghi trong hợp đồng ký với từng học sinh, kèm điều kiện đi học đủ, dự đủ các buổi kèm bổ sung và làm hết bài tập giáo viên giao.</p>',
    );
    expect(bai.content).toContain('<p>Có những em chọn du học bán phần.</p>');
    expect(bai.content).toContain('bảo hành đầu ra IELTS 6.0+ theo điều kiện trong hợp đồng.');
    expect(bai.content).toContain('từ 109,9 đến 164,8 triệu đồng/năm, chưa gồm tiền ăn và phí dịch vụ');
    expect(bai.content).toContain('<p>Có. Việt Anh dạy 100% chương trình GDPT 2018 của Bộ Giáo dục và Đào tạo, học sinh vẫn thi THPT quốc gia bình thường. IELTS là năng lực cộng thêm.</p>');
  });

  it('hai bài nêu dải IELTS trong chữ đậm: còn 6.0+, giữ thẻ và điều kiện', () => {
    const ai = ap(
      '7-cau-hoi-truoc-khi-chon-truong-cap-3-thoi-dai-ai',
      '<p>Có <strong>cam kết đầu ra IELTS 6.0–8.0 ghi trong hợp đồng</strong>, kèm điều kiện.</p><p>Cùng hệ với Chương trình giáo dục phổ thông 2018 và Oxford International Curriculum mà trường đang dạy.</p>',
    );
    expect(ai.content).toContain('<p>Có <strong>cam kết đầu ra IELTS 6.0+ ghi trong hợp đồng</strong>, kèm điều kiện.</p>');
    expect(ai.content).toContain('<p>Cùng hệ với Chương trình giáo dục phổ thông 2018 mà trường đang dạy.</p>');
    const chuyen = ap('chuyen-truong-lop-9-11-bon-nhom-hoc-sinh', '<p>Có <strong>cam kết IELTS 6.0&ndash;8.0 ghi trong hợp đồng</strong>.</p>');
    expect(chuyen.content).toBe('<p>Có <strong>cam kết IELTS 6.0+ ghi trong hợp đồng</strong>.</p>');
  });

  it('bài chương trình: không còn Cambridge, 50% tiếng Anh, "tích hợp cả hai"; mục "3 mô hình" thay bằng thông tin công bố', () => {
    const bai = ap(
      'chuong-trinh-dao-tao',
      '<p>Xem chi tiết lộ trình liên cấp tại đây!</p><p>Gồm phương pháp giảng dạy quốc tế (Cambridge Framework) và PDR. Con đường thứ ba: tích hợp cả hai, để học sinh tốt nghiệp.</p>' +
        '<h2>3 mô hình đào tạo phù hợp mọi nhu cầu gia đình</h2><h3>Mô hình Bilingual</h3><ul><li>50% giảng dạy bằng tiếng Anh, 50% tiếng Việt</li></ul><h2>Lộ trình liên cấp</h2><p>Giữ.</p>',
      { excerpt: 'Chương trình đào tạo Việt Anh kết hợp Bộ GDĐT + Cambridge + PDR từ Mầm non đến THPT. IELTS 6.0+ khi tốt nghiệp.' },
    );
    expect(bai.content).not.toMatch(/Cambridge Framework|tích hợp cả hai|50%|Bilingual|3 mô hình/);
    expect(bai.content).toContain('<h2>Tiếng Anh tăng cường và lớp tự chọn</h2><p>Trường Việt Anh dạy chương trình giáo dục phổ thông 2018');
    expect(bai.content).toContain('<h2>Lộ trình liên cấp</h2><p>Giữ.</p>');
    expect(bai.excerpt).toBe('Chương trình đào tạo Việt Anh: chương trình của Bộ GDĐT, tiếng Anh tăng cường và PDR từ Mầm non đến THPT.');
  });

  it('bài so sánh trường: Oxford International Curriculum là lớp tự chọn ở Gò Vấp', () => {
    const songNgu = ap(
      'top-truong-song-ngu-tphcm-2026-2027',
      '<p>Hệ thống có 6 cơ sở tại TP.HCM, Tây Ninh và An Giang.</p>' +
        '<table><tbody><tr><td>Gò Vấp</td><td>GDPT 2018 + Oxford International Curriculum</td></tr><tr><td>Bình Tân</td><td>GDPT 2018 + Oxford International Curriculum</td></tr></tbody></table>' +
        '<p>Có. Trường dạy chương trình GDPT 2018 kết hợp Oxford International Curriculum và tiếng Anh tăng cường với giáo viên bản ngữ, tại 6 cơ sở ở TP.HCM, Tây Ninh và An Giang.</p>',
    );
    expect(songNgu.content).not.toMatch(/\+ Oxford|kết hợp Oxford|6 cơ sở/);
    expect(songNgu.content).toContain('<td>GDPT 2018, tiếng Anh tăng cường</td></tr><tr><td>Bình Tân</td><td>GDPT 2018, tiếng Anh tăng cường</td>');
    expect(songNgu.content).toContain('Cơ sở Gò Vấp có thêm lớp Oxford International Curriculum tự chọn, đóng thêm 20 triệu đồng/năm.');
    const quocTe = ap(
      'top-truong-quoc-te-tphcm-2026-2027',
      '<p>Trường hiện có 6 cơ sở đang hoạt động, dạy chương trình Bộ GD-ĐT kết hợp Oxford International Curriculum và tiếng Anh với giáo viên bản ngữ, học phí.</p>',
    );
    expect(quocTe.content).toContain('dạy chương trình Bộ GD-ĐT và tiếng Anh với giáo viên bản ngữ, có lớp Oxford International Curriculum tự chọn ở Gò Vấp, học phí.');
    const chon = ap(
      'chon-truong-cho-con-tphcm',
      '<p>GDPT 2018 làm gốc, kết hợp Oxford International Curriculum và tiếng Anh tăng cường chiếm khoảng 40% thời lượng, do giáo viên bản ngữ trực tiếp giảng dạy.</p>',
    );
    expect(chon.content).toContain('làm gốc, tiếng Anh tăng cường chiếm khoảng 40% thời lượng');
  });

  it('bỏ tỷ lệ đỗ đại học của trường trong danh sách; số của trường khác không đụng', () => {
    const bai = ap('top-truong-thpt-tu-thuc-tphcm', '<li><strong>Tỉ lệ đậu Đại học 99%</strong>: học sinh tự tin.</li><h2>Trường khác, đậu ĐH 97%</h2>');
    expect(bai.content).toBe('<li><strong>Đầu ra đại học</strong>: học sinh tự tin.</li><h2>Trường khác, đậu ĐH 97%</h2>');
  });

  it('tiền ở nội trú và tiền ăn: theo bảng phí, tiền ăn tính riêng', () => {
    const tong = ap('dau-tu-12-nam-truong-tu-het-bao-nhieu-roi', '<p>phí Oxford; nội trú 23.500.000đ/năm nếu ở ký túc xá.</p>');
    expect(tong.content).toBe('<p>phí Oxford; nội trú khoảng 25 đến 32 triệu đồng mỗi năm học, chưa gồm tiền ăn, nếu ở ký túc xá.</p>');
    const noiTru = ap(
      'hoc-phi-truong-noi-tru-tphcm',
      '<p>Phụ huynh hay bỏ qua rồi giật mình khi tính tổng.</p><p>Có, phí nội trú đã bao gồm <strong>3 bữa ăn cơ bản</strong>. Nhưng nếu con muốn đồ ăn vặt thêm thì cấp thêm.</p>',
    );
    expect(noiTru.content).toBe(
      '<p>Phụ huynh hay bỏ qua rồi giật mình khi tính tổng. Tại Việt Anh, tiền ăn tính riêng.</p><p>Có, phí nội trú đã bao gồm <strong>3 bữa ăn cơ bản</strong> (tại Việt Anh, tiền ăn tính riêng). Nhưng nếu con muốn đồ ăn vặt thêm thì cấp thêm.</p>',
    );
    const coSo = ap('co-so-vat-chat', '<p>Ở lại đến 17h mà không phát sinh thêm phí bán trú riêng.</p>');
    expect(coSo.content).toBe('<p>Ở lại đến 17h mà không phát sinh thêm phí bán trú riêng. Từ lớp 1, tiền ăn tính riêng.</p>');
  });
});
