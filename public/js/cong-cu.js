// Chạy các khối công cụ trên trang: mỗi khối là <form data-cong-cu="..."> do src/lib/cong-cu/ve.mjs dựng.
import { cauCongTru, cauCuuChuong, chiPhiNamHoc, demNguoc, diemCaNam, diemHocKy, diemLop10, dong, gioDiNgu, mmss, mocVaoLop } from './cong-cu-tinh.js';

const dongKQ = (nhan, gia) => `<div class="va-cc__dong"><span>${nhan}</span><strong>${gia}</strong></div>`;

const KET_QUA = {
  'dem-nguoc': (v) => {
    const d = demNguoc(v.ngay, v.soBai);
    if (!d) return null;
    return dongKQ('Còn lại', d.ngay === 0 ? 'Thi hôm nay, chúc con bình tĩnh' : `${d.ngay} ngày (${d.tuan} tuần ${d.le} ngày)`) +
      (d.moiTuan ? dongKQ('Mỗi tuần cần ôn', `${d.moiTuan} bài`) : '');
  },
  'vao-lop': (v) => {
    const m = mocVaoLop(v.namSinh);
    return m && m.map((x) => dongKQ(x.lop, `năm học ${x.nam}–${x.nam + 1}`)).join('');
  },
  'diem-trung-binh': (v) => {
    const hk = diemHocKy(v.tx, v.gk, v.ck);
    const nam = diemCaNam(v.hk1, v.hk2);
    if (hk == null && nam == null) return null;
    return (hk == null ? '' : dongKQ('Điểm trung bình môn học kỳ', hk.toLocaleString('vi-VN'))) +
      (nam == null ? '' : dongKQ('Điểm trung bình môn cả năm', nam.toLocaleString('vi-VN')));
  },
  'diem-lop-10': (v) => {
    const d = diemLop10(v.toan, v.van, v.anh, v.uuTien);
    return d == null ? null : dongKQ('Điểm xét tuyển', d.toLocaleString('vi-VN'));
  },
  'chi-phi-nam-hoc': (v) => {
    const c = chiPhiNamHoc(v);
    if (!c) return null;
    return dongKQ('Một năm học', dong(c.motNam)) + dongKQ('Chia đều 12 tháng', dong(c.moiThang)) +
      (c.nam > 1 ? dongKQ(`Cả ${c.nam} năm`, dong(c.tong)) : '');
  },
  'gio-di-ngu': (v) => {
    const g = gioDiNgu(v.tuoi, v.gioDay);
    return g && dongKQ('Nên ngủ lúc', `${g.som} đến ${g.muon}`) +
      dongKQ('Cần ngủ mỗi ngày', `${g.it} đến ${g.nhieu} giờ${g.ghiChu ? ', ' + g.ghiChu : ''}`);
  },
};

// Hai công cụ không phải "nhập số ra kết quả": đồng hồ và hỏi đáp.
const RIENG = {
  'hen-gio-hoc': (form) => {
    const dh = form.querySelector('[data-dong-ho]');
    const tt = form.querySelector('[data-trang-thai]');
    const bat = form.querySelector('[data-bat]');
    let hen = null;
    let nghi = false;
    let conLai = 0;
    const phut = () => Number(form.elements[nghi ? 'nghi' : 'hoc'].value) * 60;
    const ve = () => { dh.textContent = mmss(conLai); };
    const dung = () => { clearInterval(hen); hen = null; bat.textContent = 'Bắt đầu'; };
    const datLai = () => { dung(); nghi = false; conLai = phut(); tt.textContent = 'Sẵn sàng'; ve(); };
    const chay = () => {
      let moc = Date.now() + conLai * 1000;
      tt.textContent = nghi ? 'Đang nghỉ' : 'Đang học';
      bat.textContent = 'Tạm dừng';
      hen = setInterval(() => {
        // Tính theo giờ thật để tab bị ẩn không làm đồng hồ chạy chậm.
        conLai = Math.max(0, Math.round((moc - Date.now()) / 1000));
        if (conLai === 0) {
          nghi = !nghi;
          conLai = phut();
          moc = Date.now() + conLai * 1000;
          tt.textContent = nghi ? 'Hết giờ học, đứng dậy nghỉ nhé' : 'Hết giờ nghỉ, vào học tiếp';
          navigator.vibrate?.(300);
        }
        ve();
      }, 500);
    };
    form.addEventListener('submit', (e) => { e.preventDefault(); if (hen) { dung(); tt.textContent = 'Đang dừng'; } else chay(); });
    form.querySelector('[data-lai]').addEventListener('click', datLai);
    form.addEventListener('change', datLai);
    datLai();
  },
  'bang-cuu-chuong': (form) =>
    hoiDap(form, 'bang', () => {
      const q = cauCuuChuong(form.elements.bang.value);
      return { chu: `${q.a} × ${q.b}`, dap: q.dap };
    }),
  'cong-tru': (form) =>
    hoiDap(form, 'pham', () => {
      const q = cauCongTru(form.elements.pham.value);
      return { chu: `${q.a} ${q.dau} ${q.b}`, dap: q.dap };
    }),
};

/** Hỏi từng câu, chấm, đếm số câu đúng. chon: tên ô chọn mức, đổi thì làm lại. */
function hoiDap(form, chon, sinh) {
    const cau = form.querySelector('[data-cau]');
    const tt = form.querySelector('[data-trang-thai]');
    const dap = form.elements.dap;
    let q;
    let dung = 0;
    let tong = 0;
    const hoi = () => {
      q = sinh();
      cau.textContent = `${q.chu} = ?`;
      dap.value = '';
    };
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (dap.value === '') return;
      tong++;
      const ok = Number(dap.value) === q.dap;
      if (ok) dung++;
      tt.textContent = `${ok ? 'Đúng rồi' : `Chưa đúng, ${q.chu} = ${q.dap}`}. Đúng ${dung} trên ${tong} câu`;
      hoi();
      dap.focus();
    });
    const lai = () => { dung = 0; tong = 0; tt.textContent = 'Đúng 0 trên 0 câu'; hoi(); };
    form.querySelector('[data-lai]').addEventListener('click', lai);
    form.elements[chon].addEventListener('change', lai);
    lai();
}

for (const form of document.querySelectorAll('form[data-cong-cu]')) {
  if (RIENG[form.dataset.congCu]) {
    RIENG[form.dataset.congCu](form);
    continue;
  }
  const tinh = KET_QUA[form.dataset.congCu];
  const o = form.querySelector('[data-ket-qua]');
  if (!tinh || !o) continue;
  const chay = () => {
    const kq = tinh(Object.fromEntries(new FormData(form)));
    o.innerHTML = kq || '';
    o.hidden = !kq;
  };
  form.addEventListener('input', chay);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    chay();
  });
  chay();
}
