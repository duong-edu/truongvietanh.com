// Phần "Ở lớp 1" và việc làm tuần này — chỉ tải sau khi phụ huynh để lại thông tin.
import { lockedDetails } from '../../data/quiz16-core.mjs';

export const GET = () =>
  new Response(JSON.stringify(lockedDetails()), {
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'X-Robots-Tag': 'noindex' },
  });
