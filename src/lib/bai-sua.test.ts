// Bài dẫn quy định cũ được sửa đúng đoạn theo Thông tư 15/2026; phần còn lại giữ nguyên.
import { describe, expect, it, vi } from 'vitest';
import { apBaiSua } from './bai-sua';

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
