import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pruneNoindexFromSitemapDir, writeStaticBlogManifest } from './src/lib/sitemap-prune.mjs';
import { fixCanonicalInDir } from './src/lib/canonical-slash.mjs';
import { optimizeDist } from './src/lib/toi-uu-html.mjs';
import { breadcrumbTuDong } from './src/lib/breadcrumb-tu-dong.mjs';
import { boGachDai } from './src/lib/bo-gach-dai.mjs';

// Bài blog văn mẫu (noindex, chờ viết lại) — loại khỏi sitemap
const NOINDEX_BLOG = new Set(
  JSON.parse(readFileSync(new URL('./src/data/blog-noindex-slugs.json', import.meta.url), 'utf8')),
);
// Bài trùng lặp → 301 về bài chính
const BLOG_REDIRECTS = JSON.parse(
  readFileSync(new URL('./src/data/blog-redirects.json', import.meta.url), 'utf8'),
);

export default defineConfig({
  site: 'https://truongvietanh.com',
  output: 'static',
  // Nhúng trực tiếp CSS của từng trang vào HTML (~20 KB sau Brotli trên trang chủ) để triệt tiêu
  // 4 vòng tải CSS chặn hiển thị (render-blocking) và lỗi redirect file tên có '@' (%40) trên mobile.
  build: {
    inlineStylesheets: 'always',
  },
  // Chỉ khai báo dạng KHÔNG trailing slash — khai cả '/x' lẫn '/x/' tạo ra
  // 2 route trùng nhau (warning "route collision", sẽ thành hard error ở
  // Astro bản sau). Static host tự resolve '/x/' về cùng file /x/index.html.
  redirects: {
    // LM01: đường dẫn cũ → đường dẫn chính thức
    '/quiz-vao-lop-1':                       '/giai-ma-tam-ly-tien-tieu-hoc',
    '/quiz-san-sang-vao-lop-1':              '/giai-ma-tam-ly-tien-tieu-hoc',
    '/squeeze/checklist-mam-non':            '/checklist-mam-non',
    '/squeeze/ebook-9-linh-vuc-mam-non':     '/ebook-9-linh-vuc-mam-non',
    '/squeeze/giai-doan-vang-ngon-ngu':      '/giai-doan-vang-ngon-ngu',
    '/squeeze/quiz-phuong-phap-giao-duc':    '/quiz-phuong-phap-giao-duc',
    '/squeeze/lo-trinh-tieng-anh-lop1-5':    '/lo-trinh-tieng-anh-lop1-5',
    '/squeeze/so-sanh-chi-phi-hoc':          '/so-sanh-chi-phi-hoc',
    '/squeeze/huong-dan-dang-ky-lop1':       '/huong-dan-dang-ky-lop1',
    '/squeeze/reading-challenge-30-ngay':    '/reading-challenge-30-ngay',
    '/squeeze/checklist-10-ky-nang-lop1':    '/checklist-10-ky-nang-lop1',
    '/squeeze/conversation-cards-song-ngu':  '/conversation-cards-song-ngu',
    '/squeeze/chuyen-truong-lop6':           '/chuyen-truong-lop6',
    '/squeeze/lo-trinh-ielts-thcs':          '/lo-trinh-ielts-thcs',
    '/squeeze/phuong-phap-hoc-teen':         '/phuong-phap-hoc-teen',
    '/squeeze/so-sanh-truong-thcs':          '/so-sanh-truong-thcs',
    '/squeeze/cam-nang-chon-thpt':           '/cam-nang-chon-thpt',
    '/squeeze/chuan-bi-du-hoc-lop10':        '/chuan-bi-du-hoc-lop10',
    '/squeeze/oxford-cambridge-ib':          '/oxford-cambridge-ib',
    '/squeeze/50-truong-dh-xet-ielts':       '/50-truong-dh-xet-ielts',
    '/tuyen-sinh/giai-ma-tiem-nang':         '/giai-ma-tiem-nang/',
    '/thanh-tich':                           '/thanh-tich-hoc-tap',

    // Cơ sở Bình Tân KHÔNG có Mầm Non (chỉ Tiểu học – THCS – THPT). 4 landing page
    // cũ rao "tuyển sinh Mầm Non tại Bình Tân" là sai sự thật, đã xoá 02/09/2026.
    // Giữ 301 để quảng cáo/link cũ không rơi vào 404.
    // Trẻ độ tuổi mầm non tại Bình Tân học: Tiền Tiểu học, Toán SAM, Tiếng Anh Trẻ Em.
    '/mam-non-binh-tan':                     '/tuyen-sinh-binh-tan',
    '/tuyen-sinh-mam-non-binh-tan':          '/tuyen-sinh-binh-tan',
    '/tuyen-sinh-mam-non-tieu-hoc-binh-tan': '/tuyen-sinh-tieu-hoc-binh-tan',
    '/mam-non-binh-tan-cam-on':              '/cam-on',

    // Link chết trong nội dung CMS (bài blog, trang tin-tuc) — redirect về
    // trang tương đương cho tới khi sửa được nội dung trong Directus.
    '/checklist-thcs':                       '/chon-truong-thcs',
    '/birmingham-city-hcm':                  '/tuyen-sinh/lop-10',
    '/blog/sgk-thong-nhat-2026':             '/blog/7-dieu-phu-huynh-can-biet-sgk-thong-nhat-2026',

    // Bài blog trùng lặp → 301 về bài chính (danh sách: src/data/blog-redirects.json)
    ...Object.fromEntries(
      Object.entries(BLOG_REDIRECTS).map(([slug, target]) => ['/blog/' + slug, target]),
    ),
  },
  integrations: [
    // Nạp CSS chống mồ côi chữ vào MỌI trang, kể cả ~130 trang tự dựng <html> riêng
    // không qua layout nào. Nhờ vậy trang tạo sau này cũng tự có, không phải nhớ.
    // Xem src/styles/chong-mo-coi-chu.css.
    {
      name: 'chong-mo-coi-chu',
      hooks: {
        'astro:config:setup': ({ injectScript }) => {
          injectScript('page-ssr', "import '/src/styles/chong-mo-coi-chu.css';");
          // Phông Apple + chữ mảnh cho toàn site, xem src/styles/phong-chu.css.
          injectScript('page-ssr', "import '/src/styles/phong-chu.css';");
        },
        // Trang tĩnh trong public/ không qua Astro nên phải gắn quy định chữ sau khi dựng.
        'astro:build:done': ({ dir }) => {
          const style = '<style>' + readFileSync(new URL('./src/styles/phong-chu.css', import.meta.url), 'utf8') + '</style>';
          const goc = fileURLToPath(dir);
          for (const ten of readdirSync(goc, { recursive: true })) {
            if (!ten.endsWith('.html')) continue;
            const tep = join(goc, ten);
            const html = readFileSync(tep, 'utf8');
            if (html.includes('--phong-apple') || !html.includes('</head>') || html.includes('http-equiv="refresh"')) continue;
            writeFileSync(tep, html.replace('</head>', () => style + '</head>'));
          }
        },
      },
    },
    // Đa ngôn ngữ (bản 1): khách đã chọn ngôn ngữ khác tiếng Việt ở header thì MỌI trang
    // — kể cả landing page tự dựng <html>, không có header — cũng tự dịch theo.
    // Người xem tiếng Việt không có cookie nên không tải thêm gì. Xem public/js/va-lang.js.
    {
      name: 'va-lang',
      hooks: {
        'astro:config:setup': ({ injectScript }) => {
          injectScript(
            'head-inline',
            "if(/(?:^|; )googtrans=/.test(document.cookie)||/[?&]lang=/.test(location.search)){var s=document.createElement('script');s.src='/js/va-lang.min.js?v=3';s.defer=true;document.head.appendChild(s)}",
          );
        },
      },
    },
    sitemap({
      // Trang trụ vĩnh viễn (văn bản chính sách) ưu tiên cao hơn trang thường.
      // @astrojs/sitemap chỉ phát <priority>/<lastmod> khi serialize trả về các khoá đó.
      serialize: (item) => {
        if (/\/chinh-sach-ai\/?$/.test(item.url)) {
          return { ...item, priority: 0.9, changefreq: 'monthly', lastmod: '2026-08-28' };
        }
        return item;
      },
      filter: (page) => {
        // Landing page quảng cáo đặt noindex — không đưa vào sitemap
        if (page.includes('/mam-non-go-vap/hoc-phi')) return false;
        // /ketnoi (đích của 35 QR lớp) và /ketnoi-mam-non (3 kênh mầm non) là trang
        // tiện ích quét QR, noindex — không vào sitemap
        // /theo-doi (mời theo dõi Facebook + YouTube) cùng loại trang tiện ích
        if (/\/(ketnoi(-mam-non)?|theo-doi)\/?$/.test(page)) return false;
        // 4 trang "Ưu đãi vàng" hết hạn 30/08/2026, worker redirect đi (31/10/2026)
        if (/\/tuyen-sinh\/(lop-1|tieu-hoc|thcs|lop-10)-uu-dai-vang\/?$/.test(page)) return false;
        // 2 trang học bổng tỉnh redirect về /hoc-bong (bảng quyết định B11, 01/11/2026)
        if (/\/hoc-bong-(can-giuoc|rach-gia)\/?$/.test(page)) return false;
        if (/\/hoc-phi-(can-giuoc|rach-gia)\/?$/.test(page)) return false;
        // /oxford-pathway-go-vap: noindex chờ nhà trường chứng minh IGCSE/A-Level (bảng quyết định A3)
        if (/\/oxford-pathway-go-vap\/?$/.test(page)) return false;
        // 5 landing lớp 10 hè 2026 đang ẩn (worker redirect về /trung-hoc-pho-thong, 31/10/2026)
        if (/\/(lop-10|lop-10-noi-tru|tuyen-sinh\/lop-10|tuyen-sinh\/lop-10-hoc-bong|tuyen-sinh\/lop-10-ban-tru)\/?$/.test(page)) return false;
        // Squeeze page tặng tài liệu đều đặt noindex — đưa vào sitemap chỉ tổ dính
        // cảnh báo "Submitted URL marked noindex" trong Search Console.
        if (/\/(7-cau-hoi-ke-chuyen-truong-lop|chi-phi-that-12-nam|12-cau-hoi-hop-phu-huynh|quiz-vao-lop-1|quiz-san-sang-vao-lop-1|giai-ma-tam-ly-tien-tieu-hoc|quiz-chuan-bi-tham-quan-truong|quiz-dong-hanh-cung-con-7-ngay|quiz-tu-quan-ly-viec-hoc|quiz-tieng-anh-lop-1-12|quiz-ky-nang-tu-lap|quiz-chuan-bi-chuyen-cap|quiz-doc-ket-qua-hoc-tap|quiz-hanh-trang-thpt|quiz-thu-thach-tu-hoc-7-ngay)\/?$/.test(page)) return false;
        // Bài blog văn mẫu (noindex) hoặc đã redirect 301 không đưa vào sitemap
        const blogSlug = page.match(/\/blog\/([^/]+)\/?$/);
        if (blogSlug && (NOINDEX_BLOG.has(blogSlug[1]) || Object.prototype.hasOwnProperty.call(BLOG_REDIRECTS, blogSlug[1]))) return false;
        // Shell render nội bộ cho bài AEO — noindex, không đưa vào sitemap
        if (/\/aeo-blog-shell\/?$/.test(page)) return false;
        // Các URL đã redirect 301 ở Worker (AEO #2: tránh canonical đích khác URL trong sitemap)
        if (/\/(tin-tuc|blog\/mam-non-quan-12)\/?$/.test(page)) return false;
        return (
          !page.includes('/mau-template/') &&
          !page.includes('/mau/') &&
          !page.includes('/samples/') &&
          !page.includes('/mau-cms-') &&
          !page.includes('/admin') &&
          !page.includes('/cam-on/')
        );
      },
    }),
    // Canonical, hreflang, og:url phải là địa chỉ thật có "/" cuối, không phải bản bị chuyển hướng 307.
    {
      name: 'canonical-co-gach-cuoi',
      hooks: {
        'astro:build:done': ({ dir, logger }) => {
          logger.info(`Đã thêm "/" cuối vào địa chỉ chính thức của ${fixCanonicalInDir(fileURLToPath(dir))} trang`);
        },
      },
    },
    // Loại tự động mọi trang noindex, canonical khác trang, hoặc đang có luật redirect 3xx
    // khỏi sitemap-*.xml sau khi build (AEO #1, #2, #3).
    {
      name: 'prune-noindex-from-sitemap',
      hooks: {
        'astro:build:done': ({ dir, logger }) => {
          const distDir = fileURLToPath(dir);
          const { removedNoindex, removedNonCanonical, removedRedirected, lastmodAdded } = pruneNoindexFromSitemapDir(distDir, process.cwd());
          const staticPostsCount = writeStaticBlogManifest(distDir);
          logger.info(
            `Đã loại ${removedNoindex.length} URL noindex, ${removedNonCanonical.length} URL canonical khác trang, ${removedRedirected.length} URL redirect 3xx, gắn ${lastmodAdded} lastmod thật trong sitemap-*.xml và xuất ${staticPostsCount} bài blog tĩnh vào aeo-static-posts.json`
          );
        },
      },
    },
    // Breadcrumb chung cho trang chưa tự có (src/lib/breadcrumb-tu-dong.mjs).
    {
      name: 'breadcrumb-tu-dong',
      hooks: {
        'astro:build:done': ({ dir, logger }) => {
          const { them, doi, boQua } = breadcrumbTuDong(fileURLToPath(dir));
          logger.info(`Đã vẽ breadcrumb chung cho ${them} trang (${doi} trang đổi từ kiểu cũ)${boQua.length ? ', không chèn được: ' + boQua.join(' ') : ''}`);
        },
      },
    },
    // Không còn gạch ngang dài trên web, kể cả chữ lấy từ CMS và trang tĩnh trong public/.
    {
      name: 'bo-gach-dai',
      hooks: {
        'astro:build:done': ({ dir, logger }) => {
          const goc = fileURLToPath(dir);
          let so = 0;
          for (const ten of readdirSync(goc, { recursive: true })) {
            if (!/\.(html|js|json|txt|xml)$/.test(ten)) continue;
            const tep = join(goc, ten);
            const cu = readFileSync(tep, 'utf8');
            const moi = boGachDai(cu);
            if (moi !== cu) { writeFileSync(tep, moi); so++; }
          }
          logger.info(`Đã bỏ gạch ngang dài ở ${so} tệp`);
        },
      },
    },
    // PHẢI đứng cuối: bỏ CSS nhúng không dùng, hoãn GTM/Google Fonts ở trang tự dán snippet, thêm '/'
    // cho link nội bộ... trên HTML đã build xong. Chi tiết và lý do: src/lib/toi-uu-html.mjs.
    {
      name: 'toi-uu-html',
      hooks: {
        'astro:build:done': ({ dir, logger }) => {
          const s = optimizeDist(fileURLToPath(dir), process.cwd());
          logger.info(`Đã dọn ${s.pages} trang HTML: ${(s.before / 1e6).toFixed(1)} MB còn ${(s.after / 1e6).toFixed(1)} MB`);
        },
      },
    },
  ],
  image: {
    domains: ['truongvietanh.com', 'media.truongvietanh.com', 'images.unsplash.com'],
  },
  vite: {
    server: {
      hmr: { timeout: 120000 },
    },
  },
});