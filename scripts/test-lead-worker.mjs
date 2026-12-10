// Kiểm /api/lead không chạm CRM thật (mọi lệnh ra ngoài bị chặn). Chạy: node scripts/test-lead-worker.mjs
import assert from 'node:assert/strict';
const worker = (await import('../src/staging-worker.js')).default;
let out = [];
globalThis.fetch = async (u, init = {}) => {
  out.push((init.method || 'GET') + ' ' + new URL(String(u)).host);
  return new Response(JSON.stringify({ data: { id: 'a', entries: [] }, contact: { id: 'c' } }));
};
const send = async (body) => {
  out = [];
  const r = await worker.fetch(new Request('https://truongvietanh.com/api/lead', { method: 'POST', body: JSON.stringify(body) }), { PANCAKE_API_KEY: 'k', GHL_API_KEY: 'k' });
  return { status: r.status, json: await r.json(), pancake: out.includes('POST crm.pancake.vn'), ghl: out.some((x) => x.includes('leadconnectorhq')) };
};
const base = { phone: '0599999932', fullName: 'TEST' };

let r = await send({ ...base, source: 'tuyen-sinh' });
assert.equal(r.status, 200); assert.ok(r.pancake, 'gửi đầy đủ phải vào Pancake'); assert.ok(r.ghl);
r = await send({ ...base, source: 'school-tour' });
assert.equal(r.status, 200); assert.ok(r.pancake); assert.equal(r.json.results.ghl.reason, 'getresponse_funnel');
r = await send({ ...base, source: 'noi-tru', step: 'partial_capture' });
assert.equal(r.status, 200); assert.ok(r.pancake, 'SĐT trước phải vào Pancake'); assert.ok(!r.ghl);
r = await send({ email: 'test@example.com', source: 'blog', step: 'partial_capture' });
assert.equal(r.status, 200); assert.ok(!r.pancake);
console.log('OK: 4 trường hợp gửi lead');
