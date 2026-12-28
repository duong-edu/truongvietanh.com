/**
 * /css/form-lead.css: kiểu dáng form thu lead cho trang tĩnh trong public/.
 * Trang tĩnh không qua Astro nên không gọi được LeadFormTwoStepEmailFirst.astro; tệp này lấy đúng
 * khối <style> của component đó, sửa một chỗ là trang tĩnh đổi theo.
 */
import type { APIRoute } from 'astro';
import component from '../../components/LeadFormTwoStepEmailFirst.astro?raw';

export const GET: APIRoute = () => {
  const css = component.match(/<style is:global>([\s\S]*?)<\/style>/)?.[1];
  if (!css) throw new Error('Không tìm thấy <style is:global> trong LeadFormTwoStepEmailFirst.astro');
  return new Response(css, { headers: { 'Content-Type': 'text/css; charset=utf-8' } });
};
