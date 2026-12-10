// Kiểm hàm tính kết quả quiz 16 câu và quét từ cấm trong nội dung. Chạy: node scripts/test-quiz16.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as core from '../src/data/quiz16-core.mjs';
import { SITE16 } from '../src/data/quiz16-site.mjs';

const ctx = {};
ctx.globalThis = ctx;
vm.runInNewContext(readFileSync(new URL('../public/js/va-quiz16.js', import.meta.url), 'utf8'), ctx);
const { score } = ctx.__q16;
const Q = core.QUESTIONS;
const all = (v) => Object.fromEntries(Q.map((q) => [q.code, v]));
const run = (a) => score(Q, core.DOMAINS, a);
const codes = (r) => Array.from(r.gaps.slice(0, 5), (g) => g.code);

assert.equal(Q.length, 16);
assert.deepEqual(Q.filter((q) => q.tryNow).map((q) => q.code), ['KT2', 'KT4', 'KN2', 'KN5', 'SK2']);

let r = run(all(0));
assert.equal(r.total, 0); assert.equal(r.solid, 0); assert.equal(r.gapCount, 16);
assert.deepEqual(codes(r), ['KT2', 'KT4', 'KN2', 'KN5', 'SK2']);
assert.deepEqual(Array.from(r.domains, (d) => d.max), [8, 10, 8, 6]);

r = run(all(2));
assert.equal(r.total, 32); assert.equal(r.solid, 16); assert.equal(r.gaps.length, 0);
assert.deepEqual(Array.from(r.domains, (d) => d.pct), [100, 100, 100, 100]);

r = run(all(1));
assert.equal(r.total, 16); assert.equal(r.solid, 0);
assert.deepEqual(Array.from(r.domains, (d) => d.pct), [50, 50, 50, 50]);
assert.deepEqual(codes(r), ['KT2', 'KT4', 'KN2', 'KN5', 'SK2']);

// Trộn: 0 ở câu thường (KT1, PC2), 0 ở câu sao (KN2), 1 ở câu sao (KT2, KN5), 1 ở câu thường (KT3).
r = run({ ...all(2), KT1: 0, PC2: 0, KN2: 0, KT2: 1, KN5: 1, KT3: 1 });
assert.deepEqual(codes(r), ['KN2', 'KT1', 'PC2', 'KT2', 'KN5']);
assert.equal(r.solid, 10); assert.equal(r.total, 23);
assert.deepEqual(Array.from(r.domains, (d) => d.pct), [50, 70, 75, 100]);
console.log('OK: tính kết quả đúng 4 trường hợp');

// Quét từ cấm (mục 11) trên chữ hiển thị: nội dung, cấu hình site, bộ chạy, màn mở đầu.
const banned = ['dạy trước lớp 1', 'học trước', 'luyện chữ', 'luyện viết', 'vở ô ly', 'ghép vần', 'đánh vần', 'viết số', 'phép cộng', 'phép trừ', 'làm toán', 'kiểm tra', 'thi', 'điểm số', 'điểm', 'đạt', 'yếu', 'kém', 'biết đọc biết viết',
  'xuất sắc', 'vượt trội', 'đột phá', 'đỉnh cao', 'thần kỳ', 'cơ hội vàng', 'đừng bỏ lỡ', 'kính gửi quý phụ huynh', 'giỏi hơn bạn', 'trường top', 'đảm bảo', '100%',
  'highscope', 'responsive classroom', 'cor advantage', 'leader in me', 'tlim'];
const texts = [];
const walk = (v) => { if (typeof v === 'string') texts.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
walk([core.QUESTIONS, core.MESSAGES, core.DISCLAIMER, core.DOMAINS, SITE16]);
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/^---[\s\S]*?^---/m, '').replace(/<style[\s\S]*<\/style>/, '');
for (const f of ['../public/js/va-quiz16.js', '../src/components/Quiz16.astro']) {
  strip(readFileSync(new URL(f, import.meta.url), 'utf8')).split('\n').forEach((l) => texts.push(l));
}
const hits = [];
for (const w of banned) {
  const re = new RegExp(`(?<![\\p{L}])${w.replace(/%/, '%')}(?![\\p{L}])`, 'iu');
  for (const t of texts) if (re.test(t)) hits.push(`${w}  ←  ${t.trim().slice(0, 110)}`);
}
console.log(hits.length ? `Từ trong danh sách cấm (${hits.length}), cần đối chiếu ngoại lệ:\n - ${[...new Set(hits)].join('\n - ')}` : 'Không có từ cấm.');
