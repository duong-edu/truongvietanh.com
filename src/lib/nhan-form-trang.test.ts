// Form trên trang đã làm lại phải gửi kèm dấu NHAN_FORM, không thì lead lẫn vào số chung.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { NHAN_FORM } from './nhan-form.js';

const doc = (f: string) => readFileSync(new URL(f, import.meta.url), 'utf8');

describe('dấu form-hung trên trang đã làm lại', () => {
  it('FormCon bật dấu cho mọi trang dùng nó', () => {
    expect(doc('../components/trang/trang-con/FormCon.astro')).toContain('nhanForm: true');
  });
  it('form tự viết của trang chuyển trường gửi đúng dấu', () => {
    expect(doc('../pages/chuyen-truong-vao-hoc-ngay.astro')).toContain(`['${NHAN_FORM}']`);
  });
});
