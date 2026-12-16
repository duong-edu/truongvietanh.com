/**
 * backup-noindex-worker.js
 * Lớp mỏng đứng trước backup.truongvietanh.com: chuyển nguyên yêu cầu cho worker `truongvietanh-backup`
 * rồi gắn X-Robots-Tag: noindex để Google bỏ bản sao khỏi kết quả tìm kiếm.
 * Không chặn trong robots.txt: bot phải vào được trang thì mới thấy noindex.
 * Gỡ: npx wrangler delete -c wrangler.backup-noindex.jsonc (bản backup cũ chạy lại như trước).
 */
export default {
  async fetch(request, env) {
    const res = await env.BACKUP.fetch(request);
    const out = new Response(res.body, res);
    out.headers.set('X-Robots-Tag', 'noindex');
    return out;
  },
};
