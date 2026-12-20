/*!
 * chon-ma-vung.js — ô chọn mã vùng (cờ +84) trong form chung. Nút và ô ẩn: src/components/OSoDienThoai.astro.
 * Cờ vẽ bằng SVG tại chỗ (Windows không vẽ được emoji cờ). Cờ có hoạ tiết quá phức tạp thì hiện hai chữ cái.
 * Giá trị thật nằm ở <input type="hidden" name="phone_cc" data-ma="84">, đổi xong phát sự kiện "change".
 * Sửa file này xong phải dựng lại .min.js (npx esbuild <file> --minify --outfile=<file>.min.js) và tăng ?v=.
 */
(function () {
  'use strict';
  if (window.__vaMaVung) return;
  window.__vaMaVung = 1;

  // [mã nước, mã gọi, tên, từ khoá tìm thêm]. Việt Nam đứng đầu.
  var DS = [
    ['VN', '84', 'Việt Nam'], ['US', '1', 'Mỹ', 'hoa ky'], ['CA', '1', 'Canada'], ['AU', '61', 'Úc', 'australia'],
    ['NZ', '64', 'New Zealand'], ['GB', '44', 'Anh', 'vuong quoc anh uk'], ['FR', '33', 'Pháp'], ['DE', '49', 'Đức'],
    ['CZ', '420', 'Séc', 'czech'], ['PL', '48', 'Ba Lan'], ['RU', '7', 'Nga'], ['JP', '81', 'Nhật Bản'],
    ['KR', '82', 'Hàn Quốc'], ['CN', '86', 'Trung Quốc'], ['TW', '886', 'Đài Loan'], ['HK', '852', 'Hồng Kông'],
    ['MO', '853', 'Ma Cao'], ['SG', '65', 'Singapore'], ['MY', '60', 'Malaysia'], ['TH', '66', 'Thái Lan'],
    ['KH', '855', 'Campuchia'], ['LA', '856', 'Lào'], ['MM', '95', 'Myanmar'], ['PH', '63', 'Philippines'],
    ['ID', '62', 'Indonesia'], ['IN', '91', 'Ấn Độ'], ['AE', '971', 'UAE', 'a rap thong nhat'], ['SA', '966', 'Ả Rập Xê Út'],
    ['QA', '974', 'Qatar'], ['KW', '965', 'Kuwait'], ['NL', '31', 'Hà Lan'], ['BE', '32', 'Bỉ'], ['CH', '41', 'Thụy Sĩ'],
    ['AT', '43', 'Áo'], ['IT', '39', 'Ý', 'italia'], ['ES', '34', 'Tây Ban Nha'], ['SE', '46', 'Thụy Điển'],
    ['NO', '47', 'Na Uy'], ['DK', '45', 'Đan Mạch'], ['FI', '358', 'Phần Lan'], ['IE', '353', 'Ireland'],
    ['HU', '36', 'Hungary'], ['SK', '421', 'Slovakia'], ['AO', '244', 'Angola']
  ];

  /* ── Cờ (khung 36 x 24) ─────────────────────────────────────────────────── */
  var dem = 0;
  function o(x, y, w, h, mau) { return '<path fill="' + mau + '" d="M' + x + ' ' + y + 'h' + w + 'v' + h + 'h-' + w + 'z"/>'; }
  function tron(x, y, r, mau) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + mau + '"/>'; }
  // Sao n cánh; goc = hướng cánh đầu (độ, -90 là chỉ lên); trong = bán kính lõm / bán kính cánh.
  function sao(x, y, r, mau, n, goc, trong) {
    n = n || 5;
    goc = goc === undefined ? -90 : goc;
    trong = trong || 0.382;
    var d = '';
    for (var i = 0; i < n * 2; i++) {
      var a = (goc + i * 180 / n) * Math.PI / 180, b = i % 2 ? r * trong : r;
      d += (i ? 'L' : 'M') + (x + b * Math.cos(a)).toFixed(2) + ' ' + (y + b * Math.sin(a)).toFixed(2);
    }
    return '<path fill="' + mau + '" d="' + d + 'z"/>';
  }
  function ngang(mau, ti) {
    var tong = 0, y = 0, s = '';
    ti = ti || mau.map(function () { return 1; });
    ti.forEach(function (t) { tong += t; });
    mau.forEach(function (m, i) { var h = 24 * ti[i] / tong; s += o(0, y, 36, h + 0.02, m); y += h; });
    return s;
  }
  function doc(a, b, c) { return o(0, 0, 12, 24, a) + o(12, 0, 12, 24, b) + o(24, 0, 12, 24, c); }
  // Chữ thập Bắc Âu: nền, màu thập, (màu viền ngoài).
  function bacAu(nen, thap, vien) {
    var s = o(0, 0, 36, 24, nen);
    if (vien) s += o(9.5, 0, 6, 24, vien) + o(0, 9, 36, 6, vien);
    var w = vien ? 3 : 4;
    return s + o(12.5 - w / 2, 0, w, 24, thap) + o(0, 12 - w / 2, 36, w, thap);
  }
  // Cờ Anh, co vào khung rộng w cao h.
  function coAnh(w, h) {
    var id = 'cc-c' + (++dem);
    return '<g transform="scale(' + w / 60 + ' ' + h / 40 + ')"><clipPath id="' + id + '"><path d="M30 20h30v20zv20H0zH0V0zV0h30z"/></clipPath>' +
      '<path fill="#012169" d="M0 0h60v40H0z"/><path stroke="#fff" stroke-width="8" d="M0 0l60 40M60 0L0 40"/>' +
      '<path stroke="#c8102e" stroke-width="5" clip-path="url(#' + id + ')" d="M0 0l60 40M60 0L0 40"/>' +
      '<path stroke="#fff" stroke-width="13" d="M30 0v40M0 20h60"/><path stroke="#c8102e" stroke-width="8" d="M30 0v40M0 20h60"/></g>';
  }

  var CO = {
    VN: function () { return o(0, 0, 36, 24, '#da251d') + sao(18, 12.4, 7.4, '#ff0'); },
    US: function () {
      var s = ngang(['#b22234', '#fff', '#b22234', '#fff', '#b22234', '#fff', '#b22234', '#fff', '#b22234', '#fff', '#b22234', '#fff', '#b22234']);
      s += o(0, 0, 16, 12.92, '#3c3b6e');
      for (var h = 0; h < 9; h++) {
        for (var c = 0; c < (h % 2 ? 5 : 6); c++) s += sao(16 / 12 * (2 * c + 1 + (h % 2)), 1.292 * (h + 1), 0.72, '#fff');
      }
      return s;
    },
    CA: function () {
      return '<svg width="36" height="24" viewBox="0 0 9600 4800" preserveAspectRatio="xMidYMid slice"><path fill="#d52b1e" d="M0 0h9600v4800H0z"/>' +
        '<path fill="#fff" d="M2400 0h4800v4800H2400zm2490 4430l-45-863a95 95 0 0 1 111-98l859 151-116-320a65 65 0 0 1 20-73l941-762-212-99a65 65 0 0 1-34-79l186-572-542 115a65 65 0 0 1-73-38l-105-247-423 454a65 65 0 0 1-111-57l204-1052-327 189a65 65 0 0 1-91-27l-332-652-332 652a65 65 0 0 1-91 27l-327-189 204 1052a65 65 0 0 1-111 57l-423-454-105 247a65 65 0 0 1-73 38l-542-115 186 572a65 65 0 0 1-34 79l-212 99 941 762a65 65 0 0 1 20 73l-116 320 859-151a95 95 0 0 1 111 98l-45 863z"/></svg>';
    },
    AU: function () {
      return o(0, 0, 36, 24, '#012169') + coAnh(18, 12) + sao(9, 18, 3.6, '#fff', 7, -90, 0.45) +
        sao(27, 20, 1.9, '#fff', 7, -90, 0.45) + sao(22.5, 10.5, 1.9, '#fff', 7, -90, 0.45) + sao(27, 4, 1.9, '#fff', 7, -90, 0.45) +
        sao(31.2, 9, 1.7, '#fff', 7, -90, 0.45) + sao(29, 13.2, 1.1, '#fff');
    },
    NZ: function () {
      function s(x, y) { return sao(x, y, 2.7, '#fff') + sao(x, y, 1.8, '#c8102e'); }
      return o(0, 0, 36, 24, '#012169') + coAnh(18, 12) + s(27, 4.6) + s(22.6, 10.8) + s(31.4, 9.4) + s(27, 19.2);
    },
    GB: function () { return coAnh(36, 24); },
    FR: function () { return doc('#002654', '#fff', '#ce1126'); },
    DE: function () { return ngang(['#000', '#d00', '#ffce00']); },
    CZ: function () { return ngang(['#fff', '#d7141a']) + '<path fill="#11457e" d="M0 0l18 12L0 24z"/>'; },
    PL: function () { return ngang(['#fff', '#dc143c']); },
    RU: function () { return ngang(['#fff', '#0039a6', '#d52b1e']); },
    JP: function () { return o(0, 0, 36, 24, '#fff') + tron(18, 12, 7.2, '#bc002d'); },
    KR: function () {
      // Bốn quẻ: mỗi quẻ ba vạch, 1 = vạch liền, 0 = vạch đứt; tính từ trong ra.
      function que(goc, vach) {
        var s = '<g transform="rotate(' + goc + ')">';
        vach.forEach(function (lien, i) {
          var x = 36 + i * 6;
          s += lien ? o(x, -12, 4, 24, '#000') : o(x, -12, 4, 11, '#000') + o(x, 1, 4, 11, '#000');
        });
        return s + '</g>';
      }
      return o(0, 0, 36, 24, '#fff') + '<g transform="translate(18 12) scale(.25)"><g transform="rotate(33.69)">' +
        '<path fill="#cd2e3a" d="M-24 0a24 24 0 0 1 48 0z"/><path fill="#0047a0" d="M-24 0a24 24 0 0 0 48 0z"/>' +
        tron(-12, 0, 12, '#cd2e3a') + tron(12, 0, 12, '#0047a0') + '</g>' +
        que(213.69, [1, 1, 1]) + que(326.31, [0, 1, 0]) + que(146.31, [1, 0, 1]) + que(33.69, [0, 0, 0]) + '</g>';
    },
    CN: function () {
      var s = o(0, 0, 36, 24, '#ee1c25') + sao(6, 6, 3.6, '#ff0');
      [[12, 2.4], [14.4, 4.8], [14.4, 8.4], [12, 10.8]].forEach(function (p) {
        s += sao(p[0], p[1], 1.2, '#ff0', 5, Math.atan2(6 - p[1], 6 - p[0]) * 180 / Math.PI);
      });
      return s;
    },
    TW: function () {
      return o(0, 0, 36, 24, '#fe0000') + o(0, 0, 18, 12, '#000095') + sao(9, 6, 4.6, '#fff', 12, -90, 0.55) +
        tron(9, 6, 2.55, '#000095') + tron(9, 6, 2.25, '#fff');
    },
    SG: function () {
      var s = ngang(['#ed2939', '#fff']) + tron(7, 6, 4.4, '#fff') + tron(9, 6, 4.4, '#ed2939');
      [-90, -18, 54, 126, 198].forEach(function (g) {
        s += sao(11.6 + 2.7 * Math.cos(g * Math.PI / 180), 6 + 2.7 * Math.sin(g * Math.PI / 180), 1.05, '#fff');
      });
      return s;
    },
    MY: function () {
      var mau = [];
      for (var i = 0; i < 14; i++) mau.push(i % 2 ? '#fff' : '#cc0001');
      return ngang(mau) + o(0, 0, 18, 13.72, '#010066') + tron(7.4, 6.86, 4.8, '#fc0') + tron(8.8, 6.86, 4.1, '#010066') +
        sao(12.4, 6.86, 3.9, '#fc0', 14, -90, 0.5);
    },
    TH: function () { return ngang(['#a51931', '#f4f5f8', '#2d2a4a', '#f4f5f8', '#a51931'], [1, 1, 2, 1, 1]); },
    LA: function () { return ngang(['#ce1126', '#002868', '#ce1126'], [1, 2, 1]) + tron(18, 12, 4.8, '#fff'); },
    MM: function () { return ngang(['#fecb00', '#34b233', '#ea2839']) + sao(18, 12.9, 9.6, '#fff'); },
    PH: function () {
      var s = ngang(['#0038a8', '#ce1126']) + '<path fill="#fff" d="M0 0l20.8 12L0 24z"/>' + tron(7, 12, 2.5, '#fcd116');
      for (var i = 0; i < 8; i++) {
        s += '<path fill="#fcd116" transform="rotate(' + i * 45 + ' 7 12)" d="M6.2 9.6L7 6.6l.8 3z"/>';
      }
      return s + sao(2.2, 3.4, 1.4, '#fcd116') + sao(2.2, 20.6, 1.4, '#fcd116') + sao(17, 12, 1.4, '#fcd116');
    },
    ID: function () { return ngang(['#ce1126', '#fff']); },
    IN: function () {
      var s = ngang(['#f93', '#fff', '#138808']) + '<circle cx="18" cy="12" r="3.4" fill="none" stroke="#000080" stroke-width=".6"/>' + tron(18, 12, 0.7, '#000080');
      var d = '';
      for (var i = 0; i < 24; i++) {
        var a = i * Math.PI / 12;
        d += 'M18 12l' + (3.4 * Math.cos(a)).toFixed(2) + ' ' + (3.4 * Math.sin(a)).toFixed(2);
      }
      return s + '<path stroke="#000080" stroke-width=".25" d="' + d + '"/>';
    },
    AE: function () { return ngang(['#00732f', '#fff', '#000']) + o(0, 0, 9, 24, '#f00'); },
    QA: function () {
      var d = 'M0 0h10';
      for (var i = 0; i < 9; i++) d += 'l4 ' + (4 / 3).toFixed(3) + 'l-4 ' + (4 / 3).toFixed(3);
      return o(0, 0, 36, 24, '#8a1538') + '<path fill="#fff" d="' + d + 'H0z"/>';
    },
    KW: function () { return ngang(['#007a3d', '#fff', '#ce1126']) + '<path fill="#000" d="M0 0l9 8v8l-9 8z"/>'; },
    NL: function () { return ngang(['#ae1c28', '#fff', '#21468b']); },
    BE: function () { return doc('#000', '#fae042', '#ed2939'); },
    CH: function () { return o(0, 0, 36, 24, '#da291c') + o(15.5, 4.5, 5, 15, '#fff') + o(10.5, 9.5, 15, 5, '#fff'); },
    AT: function () { return ngang(['#c8102e', '#fff', '#c8102e']); },
    IT: function () { return doc('#009246', '#fff', '#ce2b37'); },
    ES: function () { return ngang(['#aa151b', '#f1bf00', '#aa151b'], [1, 2, 1]); },
    SE: function () { return bacAu('#006aa7', '#fecc02'); },
    NO: function () { return bacAu('#ba0c2f', '#00205b', '#fff'); },
    DK: function () { return bacAu('#c8102e', '#fff'); },
    FI: function () { return bacAu('#fff', '#002f6c'); },
    IE: function () { return doc('#169b62', '#fff', '#ff883e'); },
    HU: function () { return ngang(['#ce2939', '#fff', '#477050']); },
    SK: function () {
      return ngang(['#fff', '#0b4ea2', '#ee1c25']) +
        '<path fill="#ee1c25" stroke="#fff" stroke-width=".8" d="M7 6h10v7.5c0 3-2.6 4.400000-5 5.5-2.4-1.1-5-2.5-5-5.5z"/>' +
        o(11.25, 7.3, 1.5, 8, '#fff') + o(9.6, 8.6, 4.8, 1.3, '#fff') + o(9, 11.2, 6, 1.3, '#fff') +
        '<path fill="#0b4ea2" d="M8.4 16.2q1.200000-2.200000 2.400000-.600000q1.200000-2.400000 2.400000 0q1.200000-1.600000 2.400000.600000q-1.200000 1.600000-3.600000 2.800000q-2.400000-1.200000-3.600000-2.800000z"/>';
    }
  };

  function co(iso) {
    if (!CO[iso]) return '<span class="cc-co cc-co--chu" aria-hidden="true">' + iso + '</span>';
    return '<span class="cc-co" aria-hidden="true"><svg viewBox="0 0 36 24" width="24" height="16" focusable="false">' + CO[iso]() + '</svg></span>';
  }
  function nuoc(iso) {
    for (var i = 0; i < DS.length; i++) if (DS[i][0] === iso) return DS[i];
    return DS[0];
  }
  function boDau(s) {
    return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().trim();
  }
  function net(d) {
    return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + d + '</svg>';
  }

  /* ── Nút trong ô số ─────────────────────────────────────────────────────── */
  function cacPhan(phone) {
    return { nut: phone.querySelector('[data-cc-nut]'), gia: phone.querySelector('input[name="phone_cc"]'), so: phone.querySelector('input[name="phone"]') };
  }
  function veNut(phone) {
    var p = cacPhan(phone), n = nuoc(p.gia.value);
    p.gia.setAttribute('data-ma', n[1]);
    if (p.nut.getAttribute('data-iso') !== n[0]) {
      p.nut.setAttribute('data-iso', n[0]);
      p.nut.querySelector('.form-cc__co').innerHTML = co(n[0]);
    }
    p.nut.querySelector('.form-cc__ma').textContent = '+' + n[1];
    p.nut.setAttribute('aria-label', 'Mã vùng: ' + n[2] + ' +' + n[1]);
  }

  /* ── Bảng chọn ──────────────────────────────────────────────────────────── */
  // <dialog> mở bằng showModal nằm ở lớp trên cùng: popup hay khung có cuộn không cắt được, mà vẫn là con của form.
  var mo_ = null; // bảng đang mở
  var hep = function () { return window.matchMedia('(max-width: 639px)').matches; };

  function tao(phone) {
    var id = 'cc-ds' + (++dem);
    var h = document.createElement('dialog');
    h.className = 'cc-hop';
    h.setAttribute('aria-label', 'Chọn mã vùng số điện thoại');
    h.innerHTML =
      '<div class="cc-hop__khung">' +
      '<div class="cc-hop__dau"><span class="cc-hop__ten">Mã vùng</span><button type="button" class="cc-hop__dong" aria-label="Đóng">' + net('<path d="M18 6 6 18M6 6l12 12"/>') + '</button></div>' +
      '<div class="cc-hop__tim">' + net('<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>') +
      '<input type="text" class="cc-hop__o" role="combobox" aria-expanded="true" aria-autocomplete="list" aria-controls="' + id + '" aria-label="Tìm tên nước hoặc mã" placeholder="Tìm tên nước hoặc mã" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"></div>' +
      '<ul class="cc-hop__ds" id="' + id + '" role="listbox" tabindex="-1" aria-label="Mã vùng">' +
      DS.map(function (n, i) {
        return '<li role="option" id="' + id + '-' + i + '" data-iso="' + n[0] + '" aria-selected="false">' + co(n[0]) +
          '<span class="cc-hop__nuoc">' + n[2] + '</span><span class="cc-hop__ma">+' + n[1] + '</span>' + net('<path d="M20 6 9 17l-5-5"/>') + '</li>';
      }).join('') +
      '</ul><p class="cc-hop__trong" role="status" hidden>Không tìm thấy</p></div>';
    phone.parentNode.appendChild(h);

    var tim = h.querySelector('.cc-hop__o'), ds = h.querySelector('.cc-hop__ds'), dongNut = h.querySelector('.cc-hop__dong');
    var cac = Array.prototype.slice.call(ds.children);
    var dang = null, batDauNgoai = false;

    function thay() { return cac.filter(function (li) { return !li.hidden; }); }
    function dat(li, cuon) {
      if (dang) dang.classList.remove('cc-dang');
      dang = li || null;
      [tim, ds].forEach(function (e) {
        if (dang) e.setAttribute('aria-activedescendant', dang.id);
        else e.removeAttribute('aria-activedescendant');
      });
      if (!dang) return;
      dang.classList.add('cc-dang');
      if (!cuon) return;
      var tren = dang.offsetTop, duoi = tren + dang.offsetHeight;
      if (tren < ds.scrollTop) ds.scrollTop = tren;
      else if (duoi > ds.scrollTop + ds.clientHeight) ds.scrollTop = duoi - ds.clientHeight;
    }
    function loc() {
      var q = boDau(tim.value), so = q.replace(/^\+|^00/, '');
      var laSo = /^[0-9]+$/.test(so);
      cac.forEach(function (li, i) {
        var n = DS[i];
        li.hidden = !!q && !(laSo ? n[1].indexOf(so) === 0 : ((' ' + boDau(n[2] + ' ' + (n[3] || ''))).indexOf(' ' + q) !== -1 || boDau(n[0]) === q));
      });
      var con = thay();
      // Tên bắt đầu đúng chữ đã gõ, hoặc đúng mã, được chọn sẵn.
      var khop = con.filter(function (li) {
        var n = DS[cac.indexOf(li)];
        return laSo ? n[1] === so : boDau(n[2]).indexOf(q) === 0;
      })[0];
      ds.scrollTop = 0;
      dat((q ? khop : cac.filter(function (li) { return li.getAttribute('aria-selected') === 'true'; })[0]) || con[0], true);
      h.querySelector('.cc-hop__trong').hidden = con.length > 0;
    }

    function datCho() {
      if (hep()) {
        h.style.left = h.style.top = h.style.width = h.style.height = h.style.bottom = '';
        // Bàn phím điện thoại che đáy màn hình: nhấc bảng lên trên bàn phím.
        var vv = window.visualViewport;
        var che = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0;
        h.style.setProperty('--cc-che', che + 'px');
        h.style.setProperty('--cc-cao', (vv ? vv.height : window.innerHeight) + 'px');
        return;
      }
      var r = phone.getBoundingClientRect(), W = document.documentElement.clientWidth, H = window.innerHeight;
      var rong = Math.min(Math.max(r.width, 300), 380, W - 16);
      var duoi = H - r.bottom - 14, tren = r.top - 14;
      var xuong = duoi >= 300 || duoi >= tren;
      var cao = Math.max(220, Math.min(380, xuong ? duoi : tren));
      h.style.width = rong + 'px';
      h.style.height = cao + 'px';
      h.style.left = Math.max(8, Math.min(r.left, W - rong - 8)) + 'px';
      h.style.top = Math.max(8, Math.min(xuong ? r.bottom + 6 : r.top - cao - 6, H - cao - 8)) + 'px';
      h.style.bottom = 'auto';
    }
    function khiCuon(e) { if (!h.contains(e.target)) datCho(); }

    function dong(veDau) {
      if (mo_ !== h) return;
      mo_ = null;
      window.removeEventListener('resize', datCho);
      window.removeEventListener('scroll', khiCuon, true);
      if (window.visualViewport) window.visualViewport.removeEventListener('resize', datCho);
      h.close();
      var p = cacPhan(phone);
      p.nut.setAttribute('aria-expanded', 'false');
      var ve = veDau === 'so' ? p.so : p.nut;
      ve.focus({ preventScroll: true });
    }
    function chon(li) {
      var p = cacPhan(phone);
      p.gia.value = li.getAttribute('data-iso');
      veNut(phone);
      dong('so');
      p.gia.dispatchEvent(new Event('change', { bubbles: true }));
    }

    h.moBang = function (chuDau) {
      var p = cacPhan(phone);
      cac.forEach(function (li) { li.setAttribute('aria-selected', String(li.getAttribute('data-iso') === p.gia.value)); });
      tim.value = chuDau || '';
      mo_ = h;
      p.nut.setAttribute('aria-expanded', 'true');
      datCho();
      h.showModal();
      loc();
      // Màn cảm ứng: không bật bàn phím ngay, khách chạm ô tìm mới bật.
      var tay = window.matchMedia('(pointer: coarse)').matches && !chuDau;
      (tay ? ds : tim).focus({ preventScroll: true });
      window.addEventListener('resize', datCho);
      window.addEventListener('scroll', khiCuon, true);
      if (window.visualViewport) window.visualViewport.addEventListener('resize', datCho);
    };

    tim.addEventListener('input', loc);
    ds.addEventListener('click', function (e) {
      var li = e.target.closest('li[role="option"]');
      if (li) chon(li);
    });
    ds.addEventListener('mousemove', function (e) {
      var li = e.target.closest('li[role="option"]');
      if (li && li !== dang) dat(li, false);
    });
    dongNut.addEventListener('click', function () { dong(); });
    // Chạm ra ngoài bảng (nền mờ thuộc về chính <dialog>) thì đóng.
    h.addEventListener('pointerdown', function (e) { batDauNgoai = e.target === h; });
    h.addEventListener('click', function (e) { if (e.target === h && batDauNgoai) dong(); });
    h.addEventListener('cancel', function (e) { e.preventDefault(); dong(); });
    // Phím không lọt ra ngoài: Esc ở đây không đóng popup hay khung tư vấn đang chứa form, Enter không gửi form.
    h.addEventListener('keydown', function (e) {
      e.stopPropagation();
      var k = e.key;
      if (k === 'Escape') { e.preventDefault(); dong(); return; }
      if (k === 'Tab') { e.preventDefault(); dong(e.shiftKey ? '' : 'so'); return; }
      if (e.target === dongNut) return;
      var con = thay(), i = con.indexOf(dang);
      var buoc = { ArrowDown: 1, ArrowUp: -1, PageDown: 6, PageUp: -6 }[k];
      if (buoc) { e.preventDefault(); if (con.length) dat(con[Math.max(0, Math.min(con.length - 1, i + buoc))], true); return; }
      if ((k === 'Home' || k === 'End') && e.target === ds) { e.preventDefault(); dat(con[k === 'Home' ? 0 : con.length - 1], true); return; }
      if (k === 'Enter' || (k === ' ' && e.target === ds)) { e.preventDefault(); if (dang && !dang.hidden) chon(dang); return; }
      if (e.target !== tim && k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) tim.focus({ preventScroll: true });
    });
    return h;
  }

  function moBang(nut, chuDau) {
    if (mo_) return;
    var phone = nut.closest('.form-phone');
    if (!phone || typeof HTMLDialogElement !== 'function') return;
    if (!phone.ccHop) phone.ccHop = tao(phone);
    phone.ccHop.moBang(chuDau);
  }

  function nutCua(e) { return e.target && e.target.closest ? e.target.closest('[data-cc-nut]') : null; }
  document.addEventListener('click', function (e) {
    var nut = nutCua(e);
    if (nut) moBang(nut);
  });
  // Đang đứng ở nút: mũi tên mở bảng, gõ chữ/số là tìm luôn.
  document.addEventListener('keydown', function (e) {
    var nut = nutCua(e);
    if (!nut || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); moBang(nut); }
    else if (e.key.length === 1 && e.key !== ' ') { e.preventDefault(); moBang(nut, e.key); }
  });

  // Giá trị bị đặt lại từ nơi khác (nút "Đăng ký khác", trình duyệt khôi phục khi bấm Back) thì vẽ lại nút.
  document.addEventListener('change', function (e) {
    if (e.target && e.target.name === 'phone_cc') veNut(e.target.closest('.form-phone'));
  });
  window.addEventListener('pageshow', function () {
    document.querySelectorAll('.form-phone input[name="phone_cc"]').forEach(function (i) {
      if (i.value !== 'VN') i.dispatchEvent(new Event('change', { bubbles: true }));
    });
  });
})();
