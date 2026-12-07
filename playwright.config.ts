import { defineConfig, devices, chromium } from '@playwright/test';
import fs from 'node:fs';

// Trên máy dev (không phải CI): nếu chưa tải trình duyệt riêng của Playwright
// thì tự động dùng Google Chrome có sẵn trên máy để chạy ngay không cần chờ tải 300MB.
let useSystemChrome = false;
if (!process.env.CI) {
  try {
    useSystemChrome = !fs.existsSync(chromium.executablePath());
  } catch {
    useSystemChrome = true;
  }
}

/**
 * Playwright config — E2E tests cho các trang trụ, landing page thu lead và luồng cảm ơn.
 * Chạy trên bản build local (`dist/`) hoặc URL bất kỳ qua biến môi trường `BASE_URL`.
 */
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? 'dot' : 'list',

  use: {
    baseURL: process.env.BASE_URL || 'http://127.0.0.1:4322',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    actionTimeout: 10_000,
    navigationTimeout: 20_000,
  },

  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        ...(useSystemChrome ? { channel: 'chrome' } : {}),
      },
    },
    {
      name: 'mobile',
      use: {
        ...devices['iPhone 13'],
        ...(useSystemChrome ? { channel: 'chrome' } : {}),
      },
    },
  ],

  // Tự khởi động máy chủ tĩnh nội bộ (dùng `url` thay cho `port` để tránh đụng cổng 3000 IPv6 trên máy dev)
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: 'node scripts/serve-dist.mjs 4322 dist',
        url: 'http://127.0.0.1:4322/',
        timeout: 15_000,
        reuseExistingServer: !process.env.CI,
      },
});
