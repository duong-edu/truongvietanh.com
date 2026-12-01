#!/usr/bin/env node
/**
 * Dựng 3 biểu đồ cho cụm bài du học, xuất .webp 1200×630 vào public/images/blog/.
 *
 *   node scripts/dung-bieu-do-cum-du-hoc.mjs [--that]
 *
 * VÌ SAO SVG → WEBP BẰNG sharp
 * Máy này không có python/Pillow (python3 báo "Python was not found"), và `cwebp` cũng không
 * có. Nhưng `sharp` nằm trong node_modules của repo và rasterize được SVG, nên không cần
 * headless browser. Chạy script TỪ GỐC REPO để import sharp được.
 *
 * VÌ SAO 1200×630 WEBP
 * Đúng quy ước 19 bài đang live: ảnh để `public/images/blog/<slug>.webp`, 1200×630, rồi nhúng
 * bằng <figure><img src="https://truongvietanh.com/images/blog/…"> ở ĐẦU thân bài. Field
 * `featured_image` của Directus để trống — template `blog/[slug].astro` tự bỏ hero của nó khi
 * phát hiện thân bài đã có <img> ở đầu (biến `hasEarlyImage`), nên nhúng vào thân là đủ.
 *
 * MỌI SỐ TRONG BIỂU ĐỒ lấy từ chính nguồn đã dẫn trong bài, không làm tròn thêm:
 *   - College Board, Trends in College Pricing 2026 (năm học 2026–27)
 *   - IELTS, IELTS and the CEFR
 *   - IIE Open Doors, bảng Leading Places of Origin, bản 11/2026
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RA = path.join(GOC, 'public/images/blog');
const THAT = process.argv.includes('--that');

const W = 1200; const H = 630;
const NAVY = '#26275D'; const GOLD = '#f9dd0e'; const GOLD_INK = '#8a6f00';
const NEN = '#f7f5f1'; const MO = '#6b6f85'; const VIEN = '#d8dbe6';
const FONT = 'Segoe UI, Tahoma, DejaVu Sans, Arial, sans-serif';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const so = (n) => n.toLocaleString('de-DE'); // dấu chấm phân cách nghìn, kiểu Việt Nam

/** Khung chung: nền, tiêu đề, dòng nguồn ở chân. */
function khung(tieuDe, phu, nguon, than) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="${NEN}"/>
  <rect x="0" y="0" width="${W}" height="8" fill="${NAVY}"/>
  <text x="56" y="74" font-family="${FONT}" font-size="34" font-weight="700" fill="${NAVY}">${esc(tieuDe)}</text>
  <text x="56" y="110" font-family="${FONT}" font-size="20" fill="${MO}">${esc(phu)}</text>
  ${than}
  <line x1="56" y1="${H - 54}" x2="${W - 56}" y2="${H - 54}" stroke="${VIEN}" stroke-width="1"/>
  <text x="56" y="${H - 26}" font-family="${FONT}" font-size="16" fill="${MO}">Nguồn: ${esc(nguon)}</text>
  <text x="${W - 56}" y="${H - 26}" text-anchor="end" font-family="${FONT}" font-size="16" font-weight="600" fill="${NAVY}">truongvietanh.com</text>
</svg>`;
}

// ── 1. Giá niêm yết vs giá thực trả ────────────────────────────────────────
function bieuDo1() {
  const nhom = [
    { ten: 'Công lập 4 năm\ntrong bang', niem: 12290, thuc: 1920 },
    { ten: 'Công lập 4 năm\nngoài bang', niem: 32730, thuc: null },
    { ten: 'Tư phi lợi nhuận\n4 năm', niem: 46350, thuc: 17280 },
  ];
  // cao 286 chứ không phải 320: với 320 thì dòng thứ hai của nhãn cột rơi vào y=546,
  // đúng chỗ dòng chú thích nghiêng ở H-86=544 — đã dựng thử và thấy chữ đè lên nhau.
  const x0 = 110; const y0 = 170; const cao = 286; const rongNhom = 320; const rongCot = 92;
  const max = 50000;
  const h = (v) => Math.round((v / max) * cao);
  let t = '';
  // lưới
  for (let v = 0; v <= max; v += 10000) {
    const y = y0 + cao - h(v);
    t += `<line x1="${x0 - 28}" y1="${y}" x2="${W - 70}" y2="${y}" stroke="${VIEN}" stroke-width="1"/>`;
    t += `<text x="${x0 - 38}" y="${y + 6}" text-anchor="end" font-family="${FONT}" font-size="15" fill="${MO}">${v / 1000}k</text>`;
  }
  nhom.forEach((n, i) => {
    const bx = x0 + i * rongNhom;
    const hn = h(n.niem);
    t += `<rect x="${bx}" y="${y0 + cao - hn}" width="${rongCot}" height="${hn}" fill="${NAVY}" rx="3"/>`;
    t += `<text x="${bx + rongCot / 2}" y="${y0 + cao - hn - 12}" text-anchor="middle" font-family="${FONT}" font-size="20" font-weight="700" fill="${NAVY}">${so(n.niem)}</text>`;
    if (n.thuc !== null) {
      const ht = h(n.thuc);
      t += `<rect x="${bx + rongCot + 18}" y="${y0 + cao - ht}" width="${rongCot}" height="${ht}" fill="${GOLD}" stroke="${GOLD_INK}" stroke-width="1.5" rx="3"/>`;
      t += `<text x="${bx + rongCot + 18 + rongCot / 2}" y="${y0 + cao - ht - 12}" text-anchor="middle" font-family="${FONT}" font-size="20" font-weight="700" fill="${GOLD_INK}">${so(n.thuc)}</text>`;
    } else {
      t += `<text x="${bx + rongCot + 18 + rongCot / 2}" y="${y0 + cao - 10}" text-anchor="middle" font-family="${FONT}" font-size="15" fill="${MO}">không</text>`;
      t += `<text x="${bx + rongCot + 18 + rongCot / 2}" y="${y0 + cao + 8}" text-anchor="middle" font-family="${FONT}" font-size="15" fill="${MO}">công bố</text>`;
    }
    n.ten.split('\n').forEach((d, k) => {
      t += `<text x="${bx + rongCot + 9}" y="${y0 + cao + 34 + k * 22}" text-anchor="middle" font-family="${FONT}" font-size="18" fill="${NAVY}">${esc(d)}</text>`;
    });
  });
  // chú giải
  t += `<rect x="${W - 352}" y="138" width="18" height="18" fill="${NAVY}" rx="2"/>`;
  t += `<text x="${W - 326}" y="153" font-family="${FONT}" font-size="18" fill="${NAVY}">Giá niêm yết</text>`;
  t += `<rect x="${W - 196}" y="138" width="18" height="18" fill="${GOLD}" stroke="${GOLD_INK}" stroke-width="1.5" rx="2"/>`;
  t += `<text x="${W - 170}" y="153" font-family="${FONT}" font-size="18" fill="${GOLD_INK}">Thực trả</text>`;
  // câu chốt
  t += `<line x1="${x0 + 2 * rongNhom + rongCot + 18}" y1="${y0 + cao - h(17280)}" x2="${x0 + rongNhom - 10}" y2="${y0 + cao - h(17280)}" stroke="${GOLD_INK}" stroke-width="2" stroke-dasharray="7 5"/>`;
  t += `<text x="56" y="${H - 86}" font-family="${FONT}" font-size="19" font-style="italic" fill="${GOLD_INK}">Trường tư niêm yết cao nhất, nhưng mức thực trả thấp hơn cả giá niêm yết của trường công ngoài bang.</text>`;
  return khung('Giá niêm yết không phải giá gia đình trả',
    'Học phí và phí bắt buộc bậc đại học tại Mỹ, năm học 2026–27 (USD/năm)',
    'College Board, Trends in College Pricing 2026', t);
}

// ── 2. Thang CEFR ↔ IELTS ──────────────────────────────────────────────────
function bieuDo2() {
  const bac = [
    { ten: 'A1 – A2', ielts: 'dưới 4.0', rong: 150, mau: '#e7e9f2', chu: MO },
    { ten: 'B1', ielts: '4.0 – 5.0', rong: 190, mau: '#c9cde2', chu: NAVY },
    { ten: 'B2', ielts: '5.5 – 6.5', rong: 320, mau: NAVY, chu: '#ffffff' },
    { ten: 'C1', ielts: '7.0 – 8.0', rong: 240, mau: '#4a4c86', chu: '#ffffff' },
    { ten: 'C2', ielts: '8.5 +', rong: 158, mau: '#7a7cab', chu: '#ffffff' },
  ];
  const x0 = 56; const y = 290; const cao = 86;
  let t = ''; let x = x0;
  for (const b of bac) {
    t += `<rect x="${x}" y="${y}" width="${b.rong}" height="${cao}" fill="${b.mau}" rx="4"/>`;
    t += `<text x="${x + b.rong / 2}" y="${y + 36}" text-anchor="middle" font-family="${FONT}" font-size="26" font-weight="700" fill="${b.chu}">${esc(b.ten)}</text>`;
    t += `<text x="${x + b.rong / 2}" y="${y + 66}" text-anchor="middle" font-family="${FONT}" font-size="19" fill="${b.chu}">IELTS ${esc(b.ielts)}</text>`;
    x += b.rong + 6;
  }
  const xB2 = x0 + 150 + 6 + 190 + 6;
  // nhãn visa Anh
  t += `<rect x="${xB2}" y="${y - 96}" width="320" height="76" fill="#ffffff" stroke="${NAVY}" stroke-width="2" rx="6"/>`;
  t += `<text x="${xB2 + 160}" y="${y - 68}" text-anchor="middle" font-family="${FONT}" font-size="19" font-weight="700" fill="${NAVY}">Visa du học Anh, bậc đại học</text>`;
  t += `<text x="${xB2 + 160}" y="${y - 42}" text-anchor="middle" font-family="${FONT}" font-size="19" fill="${NAVY}">yêu cầu: tương đương B2</text>`;
  t += `<path d="M ${xB2 + 160} ${y - 20} l 0 16" stroke="${NAVY}" stroke-width="2"/>`;
  // nhãn B1 dưới bậc đại học
  const xB1 = x0 + 150 + 6;
  t += `<text x="${xB1 + 95}" y="${y + cao + 34}" text-anchor="middle" font-family="${FONT}" font-size="17" fill="${MO}">dưới bậc đại học: B1</text>`;
  // mốc 6.0 của Việt Anh
  const x60 = xB2 + Math.round(320 * 0.42);
  t += `<path d="M ${x60} ${y + cao + 6} l 0 30" stroke="${GOLD_INK}" stroke-width="2.5"/>`;
  // hộp 380 chứ không phải 296: dòng "Cam kết đầu ra Việt Anh: IELTS 6.0+" ở cỡ 18 đậm
  // dài hơn 296px nên tràn ra ngoài hộp — đã thấy khi dựng thử.
  t += `<rect x="${x60 - 190}" y="${y + cao + 40}" width="380" height="54" fill="${GOLD}" stroke="${GOLD_INK}" stroke-width="1.5" rx="6"/>`;
  t += `<text x="${x60}" y="${y + cao + 62}" text-anchor="middle" font-family="${FONT}" font-size="18" font-weight="700" fill="${GOLD_INK}">Cam kết đầu ra Việt Anh: IELTS 6.0+</text>`;
  t += `<text x="${x60}" y="${y + cao + 84}" text-anchor="middle" font-family="${FONT}" font-size="16" fill="${GOLD_INK}">nằm trong dải B2 — kèm điều kiện hợp đồng</text>`;
  // lưu ý giáp ranh
  t += `<text x="56" y="${H - 86}" font-family="${FONT}" font-size="18" font-style="italic" fill="${MO}">IELTS nói rõ đây là phép so sánh, không phải quy đổi một-đối-một: 6.5 giáp ranh B2 với C1.</text>`;
  // y=165 chứ không phải 200: hộp chú thích trắng bắt đầu ở y-96=194, nên dòng này ở 200
  // bị hộp đè lên. Đã thấy khi dựng thử.
  t += `<text x="56" y="165" font-family="${FONT}" font-size="20" fill="${NAVY}">Trang visa không ghi điểm IELTS. Nó ghi một bậc trình độ — và bậc đó quy ra một DẢI điểm.</text>`;
  return khung('Visa đòi một bậc trình độ, không đòi một con số',
    'Khung CEFR và dải điểm IELTS tương đương, theo công bố của IELTS',
    'GOV.UK Student visa · IELTS, IELTS and the CEFR', t);
}

// ── 3. 18 năm sinh viên Việt Nam tại Mỹ ────────────────────────────────────
const CHUOI = [
  ['2007/08', 8769, 13], ['2008/09', 12823, 8], ['2009/10', 13112, 9], ['2010/11', 14888, 8],
  ['2011/12', 15572, 8], ['2012/13', 16098, 8], ['2013/14', 16579, 8], ['2014/15', 18722, 9],
  ['2015/16', 21403, 6], ['2016/17', 22438, 6], ['2017/18', 24325, 6], ['2018/19', 24392, 6],
  ['2019/20', 23777, 6], ['2020/21', 21631, 6], ['2021/22', 20713, 5], ['2022/23', 21900, 5],
  ['2023/24', 22066, 6], ['2024/25', 25584, 5], ['2025/26', 27257, 6],
];
function bieuDo3() {
  const x0 = 96; const x1 = W - 70; const y0 = 190; const cao = 300;
  const max = 30000;
  const px = (i) => x0 + Math.round((i / (CHUOI.length - 1)) * (x1 - x0));
  const py = (v) => y0 + cao - Math.round((v / max) * cao);
  let t = '';
  for (let v = 0; v <= max; v += 10000) {
    t += `<line x1="${x0 - 26}" y1="${py(v)}" x2="${x1}" y2="${py(v)}" stroke="${VIEN}" stroke-width="1"/>`;
    t += `<text x="${x0 - 36}" y="${py(v) + 6}" text-anchor="end" font-family="${FONT}" font-size="15" fill="${MO}">${v / 1000}k</text>`;
  }
  const d = CHUOI.map(([, v], i) => `${i ? 'L' : 'M'} ${px(i)} ${py(v)}`).join(' ');
  t += `<path d="${d} L ${px(CHUOI.length - 1)} ${y0 + cao} L ${px(0)} ${y0 + cao} Z" fill="${NAVY}" opacity="0.08"/>`;
  t += `<path d="${d}" fill="none" stroke="${NAVY}" stroke-width="3.5" stroke-linejoin="round"/>`;
  CHUOI.forEach(([nam, v], i) => {
    const noiBat = i === 0 || i === 11 || i === 14 || i === CHUOI.length - 1;
    t += `<circle cx="${px(i)}" cy="${py(v)}" r="${noiBat ? 7 : 4}" fill="${noiBat ? GOLD : NAVY}" stroke="${noiBat ? GOLD_INK : 'none'}" stroke-width="2"/>`;
    if (i % 3 === 0 || i === CHUOI.length - 1) {
      t += `<text x="${px(i)}" y="${y0 + cao + 26}" text-anchor="middle" font-family="${FONT}" font-size="14" fill="${MO}">${esc(nam)}</text>`;
    }
  });
  const nhan = [
    [0, 'bắt đầu chuỗi: 8.769 · hạng 13', 'duoi'],
    [11, 'đỉnh trước COVID: 24.392', 'tren'],
    [14, 'đáy: 20.713 — nhưng hạng 5, cao nhất chuỗi', 'duoi'],
    [18, 'cao nhất chuỗi: 27.257 · hạng 6', 'tren'],
  ];
  for (const [i, chu, huong] of nhan) {
    const [, v] = CHUOI[i];
    const yn = huong === 'tren' ? py(v) - 20 : py(v) + 32;
    const neo = i === 0 ? 'start' : i === 18 ? 'end' : 'middle';
    t += `<text x="${px(i)}" y="${yn}" text-anchor="${neo}" font-family="${FONT}" font-size="17" font-weight="600" fill="${GOLD_INK}">${esc(chu)}</text>`;
  }
  t += `<text x="56" y="${H - 86}" font-family="${FONT}" font-size="18" font-style="italic" fill="${MO}">Số người tăng hơn ba lần trong 18 năm, nhưng tỉ lệ trên tổng sinh viên quốc tế chỉ đi từ 1,4% lên 2,4%.</text>`;
  return khung('Sinh viên Việt Nam tại Mỹ, 18 năm',
    'Số sinh viên đến từ Việt Nam và thứ hạng trong các nước gửi sinh viên',
    'IIE Open Doors, bảng Leading Places of Origin, bản 11/2026', t);
}

// ── xuất ───────────────────────────────────────────────────────────────────
const BO = [
  ['du-hoc-gia-niem-yet-va-gia-thuc-tra', bieuDo1],
  ['du-hoc-thang-cefr-va-ielts', bieuDo2],
  ['du-hoc-my-18-nam-sinh-vien-viet-nam', bieuDo3],
];

for (const [ten, ham] of BO) {
  const svg = ham();
  const dich = path.join(RA, `${ten}.webp`);
  if (!THAT) {
    console.log(`  ${ten}.webp  — SVG ${svg.length} ký tự (xem trước, chưa ghi)`);
    continue;
  }
  const buf = await sharp(Buffer.from(svg, 'utf8'), { density: 96 })
    .resize(W, H, { fit: 'fill' }).webp({ quality: 90 }).toBuffer();
  fs.writeFileSync(dich, buf);
  const m = await sharp(buf).metadata();
  console.log(`  ✔ ${ten}.webp  ${m.width}×${m.height}  ${(buf.length / 1024).toFixed(1)} KB`);
}
if (!THAT) console.log('\nXEM TRƯỚC — thêm --that để ghi file.');
