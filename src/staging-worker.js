/**
 * Worker script cho truongvietanh.com
 *
 * Handles:
 * 1. POST /api/lead → forward to GoHighLevel CRM + Pancake CRM
 * 2. Everything else → static assets
 *
 * API keys stored in Cloudflare Worker Secrets (env bindings).
 */

import {
  handleTelemetryIngest,
  handleAnalyticsExport,
  isAuthorizedExport,
  pruneOldAnalytics,
} from './lib/telemetry-core.js';
import {
  handleAeoWebhook,
  handleAeoBlogRequest,
  mergeAeoIntoSitemapResponse,
  injectAeoCardsIntoBlogIndex,
  injectAeoCardsIntoCategoryPage,
  handleBlogTagRequest,
  handleBlogCategoriesApi,
  chuyenHuongDanhMucCu,
} from './lib/aeo-webhook.js';
import { boGachDai } from './lib/bo-gach-dai.mjs';
import { nhoLuotXem, nhanLuaChon, boSungLead } from './lib/khach-cookie.js';
import { NHAN_FORM, NHAN_POPUP, NHAN_SO, NHAN_LEO, THE_POPUP_CU } from './lib/nhan-form.js';
import { BROKEN_LINKS_2026_12_15, REDIRECTS_MERGED_2026_12_16 } from './lib/broken-blog-redirects.js';
import { xetLead, ghiNhatKyLead, soAo, emailTuDung, thongKeLocLead, donNhatKyLead } from './lib/loc-lead.js';

const GHL_LOCATION_ID = 'Mo8F9woTvjBHFakzawxY';
import { pancakeCounts } from './lib/pancake-counts.js';
const PANCAKE_WORKSPACE_ID = '1728';

// Sales notification config
const SALES_EMAIL = 'tu@truongvietanh.com';
const CC_EMAIL = 'duong@truongvietanh.com';
const SALES_PHONE = '0916961409';

// Pancake CRM "Khối quan tâm" dropdown UUID mapping
const KHOI_QUAN_TAM_MAP = {
  // Mầm non
  'mam-non':  '3 tuổi-89af-8179-5066-cd19-db36-3229-a824',  // alias đúng
  'mau-non':  '3 tuổi-89af-8179-5066-cd19-db36-3229-a824',  // legacy
  '2-tuoi':   '2 tuổi-3988-7226-be92-2356-3dc9-c263-55e8',
  '3-tuoi':   '3 tuổi-89af-8179-5066-cd19-db36-3229-a824',
  '4-tuoi':   '4 tuổi-ea52-2cb0-f79e-ffd6-0677-ece1-a07f',
  '5-tuoi':   '5 tuổi-6355-9335-df2d-8044-cf44-aa53-71db',
  // Tiểu học
  'tieu-hoc': 'Lớp 1-a8a8-c0a1-524c-6330-249d-abed-8d7a',
  'lop-1':    'Lớp 1-a8a8-c0a1-524c-6330-249d-abed-8d7a',
  'lop-2':    'Lớp 2-fb67-71be-3ea9-9d68-7054-4419-b181',
  'lop-3':    'Lớp 3-04d3-f826-f6e7-efe1-c25c-f95b-a39b',
  'lop-4':    'Lớp 4-36a9-f952-5aca-2a5b-1bf2-f279-0308',
  'lop-5':    'Lớp 5-fcc5-8196-655c-6e4d-6510-4532-0646',
  // THCS
  'thcs':     'Lớp 6-06f9-d562-6016-bf17-2b25-802d-aa19',
  'lop-6':    'Lớp 6-06f9-d562-6016-bf17-2b25-802d-aa19',
  'lop-7':    'Lớp 7-c384-b023-a747-9e5f-ac2d-8795-4e43',
  'lop-8':    'Lớp 8-7d0a-09ee-8345-dfb6-abc7-f2c3-5a4a',
  'lop-9':    'Lớp 9-bc6a-dc49-de23-e585-49bf-d9cf-cd50',
  // THPT
  'thpt':     'Lớp 10-409c-da48-23b3-6d7f-ea9a-d7a3-ac71',
  'lop-10':   'Lớp 10-409c-da48-23b3-6d7f-ea9a-d7a3-ac71',
  'lop-11':   'Lớp 11-2daa-fd52-3080-8a8b-bb14-e46c-c074',
  'lop-12':   'Lớp 12-af1a-06bf-81bc-4f93-342a-b847-dc85',
};

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function injectTelemetryScript(response, request) {
  if (response.status !== 200 || typeof HTMLRewriter !== 'function') return response;
  let hasTracker = false;
  return new HTMLRewriter()
    .on('script[src*="/js/va-track"]', {
      element() { hasTracker = true; },
    })
    .on('body', {
      element(el) {
        el.onEndTag((endTag) => {
          if (!hasTracker) {
            endTag.before('<script defer src="/js/va-track.min.js?v=4"></script>', { html: true });
          }
          endTag.before('<script defer src="/js/va-ads.js?v=1"></script>', { html: true });
        });
      },
    })
    .transform(response);
}

// Bản nháp: mỗi bản đề xuất (pull request) được tải lên Cloudflare thành một phiên bản xem trước ở địa chỉ
// *.workers.dev, không đụng web thật. Ở đó: báo Google không lập chỉ mục, và form, máy đo, cổng AEO không ghi gì
// thật (tránh lead giả vào CRM và số đo giả).
const KHONG_GHI_O_BAN_NHAP = new Set(['/api/lead', '/api/khieu-nai', '/api/t', '/api/cookie', '/api/aeo-webhook']);

export function laBanNhap(hostname) {
  return hostname.endsWith('.workers.dev');
}

async function phucVuBanNhap(request, env, ctx, url) {
  if (request.method !== 'GET' && request.method !== 'HEAD' && KHONG_GHI_O_BAN_NHAP.has(url.pathname)) {
    if (url.pathname === '/api/aeo-webhook') return new Response('Bản nháp không nhận bài', { status: 403 });
    return new Response(JSON.stringify({ success: true, banNhap: true }), {
      status: 200,
      headers: { 'content-type': 'application/json; charset=utf-8', 'x-robots-tag': 'noindex, nofollow' },
    });
  }
  const res = await worker.xuLy(request, env, ctx);
  const out = new Response(res.body, res);
  out.headers.set('x-robots-tag', 'noindex, nofollow');
  out.headers.set('cache-control', 'no-store');
  return out;
}

const worker = {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (laBanNhap(url.hostname)) return phucVuBanNhap(request, env, ctx, url);
    return worker.xuLy(request, env, ctx);
  },


  async xuLy(request, env, ctx) {
    const url = new URL(request.url);

    // Redirect www.truongvietanh.com → truongvietanh.com (301).
    // hoc.truongvietanh.com đã tách thành app riêng: route của nó đã BỎ khỏi wrangler.jsonc
    // (04/12/2026) nên nhánh này không còn chạy cho hoc.* — giữ lại chỉ để phòng khi route bị
    // gắn lại; ĐỪNG thêm "hoc.truongvietanh.com/*" vào routes nữa, sẽ giành route của app kia.
    if (url.hostname === 'hoc.truongvietanh.com' || url.hostname === 'www.truongvietanh.com') {
      return Response.redirect('https://truongvietanh.com' + url.pathname + url.search, 301);
    }

    // Cổng nhận bài từ AEO (https://aeo.vietanh.org) — trả thẳng, không chuyển hướng
    if (url.pathname === '/api/aeo-webhook') {
      return handleAeoWebhook(request, env, ctx);
    }

    // Danh sách mã chuyên mục blog cho phần mềm AEO (công khai, chỉ đọc)
    if (url.pathname === '/api/blog-categories') {
      return handleBlogCategoriesApi(request);
    }

    // 19/12/2026: gộp 17 chuyên mục blog còn 11 — URL chuyên mục cũ 301 sang chuyên mục mới
    {
      const danhMucMoi = chuyenHuongDanhMucCu(url.pathname);
      if (danhMucMoi) return Response.redirect(danhMucMoi, 301);
    }

    // Trang thẻ /blog/the/<mã>/: worker dựng từ bài AEO + bài tĩnh cùng thẻ
    if ((request.method === 'GET' || request.method === 'HEAD') && url.pathname.startsWith('/blog/the/')) {
      const theResp = await handleBlogTagRequest(request, env, url);
      if (theResp) {
        return theResp.status === 200 && request.method === 'GET'
          ? nhoLuotXem(injectTelemetryScript(theResp, request), request, url)
          : theResp;
      }
    }

    // Bài blog từ AEO (R2-native): trả 200 chuẩn SEO nếu published, 404 nếu draft, 410 nếu đã gỡ
    if ((request.method === 'GET' || request.method === 'HEAD') && url.pathname.startsWith('/blog/')) {
      const aeoBlogResp = await handleAeoBlogRequest(request, env, url);
      if (aeoBlogResp) {
        return aeoBlogResp.status === 200 && request.method === 'GET'
          ? nhoLuotXem(injectTelemetryScript(aeoBlogResp, request), request, url)
          : aeoBlogResp;
      }
    }

    // Redirect /tin-tuc → /blog/ (301 permanent — blog is now the canonical URL)
    if (url.pathname === '/tin-tuc' || url.pathname === '/tin-tuc/') {
      return Response.redirect('https://truongvietanh.com/blog/', 301);
    }

    // App Bản đồ Khôn Lớn trỏ CTA mầm non vào /mam-non/hoc-trai-nghiem → trang thật. PHẢI giữ query
    // (?src=bdkl&id=&lop=&ngay=) — worker dùng nó để gắn tag GetResponse; bảng redirect chung bên dưới làm rơi query.
    if (url.pathname === '/mam-non/hoc-trai-nghiem' || url.pathname === '/mam-non/hoc-trai-nghiem/') {
      return Response.redirect('https://truongvietanh.com/mam-non/trai-nghiem/' + url.search, 301);
    }

    // Gộp trang nội trú trùng: /tuyen-sinh/lop-10-noi-tru → URL ngắn /lop-10-noi-tru/ (301)
    if (url.pathname === '/tuyen-sinh/lop-10-noi-tru' || url.pathname === '/tuyen-sinh/lop-10-noi-tru/') {
      // 31/10/2026: /lop-10-noi-tru dang an (REDIRECTS_2026_09_09) — tro thang dich cuoi, tranh 2 lan 301
      return Response.redirect('https://truongvietanh.com/trung-hoc-pho-thong/', 301);
    }

    // Quiz: /quiz-vietanh → /quiz (301 permanent — canonical short URL)
    if (url.pathname === '/quiz-vietanh' || url.pathname === '/quiz-vietanh/') {
      return Response.redirect('https://truongvietanh.com/quiz', 301);
    }

    // Quiz: explicit fetch by file path to bypass Cloudflare asset manifest routing issues
    if (url.pathname === '/quiz' || url.pathname === '/quiz/') {
      const assetReq = new Request(new URL('/quiz/index.html', url.origin).toString());
      const assetResp = await env.ASSETS.fetch(assetReq);
      if (assetResp.ok) {
        const h = new Headers(assetResp.headers);
        h.set('cache-control', 'public, max-age=0, must-revalidate');
        h.set('Strict-Transport-Security', 'max-age=31536000');
        return nhoLuotXem(injectTelemetryScript(new Response(assetResp.body, { status: 200, headers: h }), request), request, url);
      }
    }

    // 02/09/2026 — 52 URL 404 (traffic cao) ve dich blog/co-so dang song, sau khi da
    // kiem tra ton tai + chat luong noi dung tung dich. Dat trong Worker (khong dung
    // public/_redirects) vi file _redirects vuot gioi han "100 dynamic rules" cua
    // Cloudflare khi them nhieu source cung tro ve 1 dich (nguyen nhan chua ro, xem
    // log deploy 02/09). 4 dich con "tam" (chua khop 100% chu de nhung it nhat on-topic
    // va co that): song-ngu-la-gi, mam-non-tan-binh (thay Tan Phu), triet-ly-giao-duc,
    // /so-sanh (thay bai FPT vs Viet Anh). 25 URL /thuc-don-tuan-* va 62 URL cong thuc
    // Toan/tu vung KHONG nam trong dot nay — can xu ly rieng (410, khong phai redirect).
    const LEGACY_404_REDIRECTS_2026_09_02 = {
      '/hoc-phi-truong-tu-thuc-tphcm': '/blog/blog-hoc-phi-truong-tu-thuc-tphcm-2026/',
      '/top-truong-dan-lap': '/blog/top-truong-thpt-tu-thuc-tphcm/',
      '/top-20-truong-thpt-tot-nhat-tphcm-ban-da-biet-chua': '/blog/top-truong-thpt-tu-thuc-tphcm/',
      '/truong-quoc-te-tphcm': '/blog/top-truong-quoc-te-tphcm-2026-2027/',
      '/top-truong-quoc-te-tai-tphcm': '/blog/top-truong-quoc-te-tphcm-2026-2027/',
      '/top-truong-thpt-quoc-te-tphcm': '/blog/top-truong-quoc-te-tphcm-2026-2027/',
      '/truong-quoc-te-quan-2': '/blog/top-truong-quoc-te-tphcm-2026-2027/',
      // Tam: dich dung nhat la bai tru cot /blog/chon-truong-cho-con-tphcm/ (so sanh
      // ca 3 loai hinh gom cong lap) nhung bai do dang draft, hen dang 25/09/2026.
      // Doi ngay do thi chuyen luat nay sang bai tru cot.
      '/nen-cho-con-hoc-truong-quoc-te-hay-cong-lap': '/blog/top-truong-quoc-te-tphcm-2026-2027/',
      '/muc-hoc-phi-truong-quoc-te': '/blog/hoc-phi-khung-cua-truong-quoc-te-ai-quan-ly/',
      '/muc-hoc-phi-truong-mam-non-quoc-te': '/blog/hoc-phi-khung-cua-truong-quoc-te-ai-quan-ly/',
      '/cach-chon-truong-thpt': '/chon-truong-thpt/',
      '/truong-tieu-hoc-tu-thuc-quan-12': '/blog/truong-tieu-hoc-tu-thuc-quan-12/',
      '/truong-tieu-hoc-quoc-te-quan-12': '/blog/truong-tieu-hoc-tu-thuc-quan-12/',
      '/truong-tieu-hoc-tu-thuc-go-vap': '/blog/truong-tieu-hoc-tu-thuc-tphcm/',
      '/truong-tieu-hoc-quoc-te-quan-go-vap': '/blog/truong-tieu-hoc-tu-thuc-tphcm/',
      '/danh-sach-cac-truong-dan-lap-go-vap-noi-bat-trong-nam-nay': '/blog/truong-tieu-hoc-tu-thuc-tphcm/',
      '/truong-tieu-hoc-tu-thuc-quan-tan-binh': '/blog/truong-tieu-hoc-tu-thuc-tphcm/',
      '/truong-tieu-hoc-tu-thuc-quan-tan-phu': '/blog/truong-tieu-hoc-tu-thuc-tphcm/',
      '/truong-tieu-hoc-quoc-te-quan-tan-phu': '/blog/truong-tieu-hoc-tu-thuc-tphcm/',
      '/truong-tieu-hoc-quoc-te-quan-binh-tan': '/co-so/lien-cap-binh-tan/',
      '/truong-tieu-hoc-tu-thuc-o-quan-binh-tan': '/co-so/lien-cap-binh-tan/',
      '/truong-tieu-hoc-tu-thuc-quan-binh-thanh': '/blog/truong-tieu-hoc-tu-thuc-tphcm/',
      '/truong-mam-non-tu-thuc-tot-o-quan-12': '/blog/mam-non-go-vap/',
      '/truong-mam-non-song-ngu-quan-12': '/blog/mam-non-go-vap/',
      '/truong-mam-non-quoc-te-quan-12': '/blog/mam-non-go-vap/',
      '/truong-mam-non-tu-thuc-quan-binh-thanh': '/blog/truong-mam-non-tu-thuc-tphcm/',
      '/truong-mam-non-tu-thuc-quan-tan-phu': '/blog/truong-mam-non-tu-thuc-tphcm/',
      '/truong-mam-non-quoc-te-quan-tan-phu': '/blog/truong-mam-non-tu-thuc-tphcm/',
      // Binh Tan KHONG co Mam non (xem src/pages/lop-4-6-tuoi-binh-tan.astro) — ve
      // dung trang "lop 4-6 tuoi", KHONG ve /co-so/lien-cap-binh-tan.
      '/truong-mam-non-tu-thuc-quan-binh-tan': '/lop-4-6-tuoi-binh-tan/',
      '/truong-mam-non-quoc-te-quan-binh-tan': '/lop-4-6-tuoi-binh-tan/',
      '/truong-mam-non-tu-thuc': '/blog/truong-mam-non-tu-thuc-tphcm/',
      '/truong-mam-non-tu-thuc-quan-8': '/blog/truong-mam-non-tu-thuc-tphcm/',
      '/truong-mam-non-tu-thuc-quan-1': '/blog/truong-mam-non-tu-thuc-tphcm/',
      '/truong-mam-non-tu-thuc-quan-4': '/blog/truong-mam-non-tu-thuc-tphcm/',
      '/truong-mam-non-tu-thuc-tot-o-quan-6': '/blog/truong-mam-non-tu-thuc-tphcm/',
      '/hoc-phi-truong-mam-non-tu-thuc': '/blog/hoc-phi-truong-mam-non-tu-thuc-tphcm/',
      '/hoc-phi-viet-anh-nam-hoc-2026-2027': '/hoc-phi/',
      // Tam: chua co bai "truong song ngu TPHCM" that, dung bai "song ngu la gi" gan nhat.
      '/hoc-phi-cac-truong-song-ngu': '/blog/blog-truong-mam-non-song-ngu-la-gi/',
      '/truong-song-ngu-tphcm': '/blog/blog-truong-mam-non-song-ngu-la-gi/',
      '/top-truong-song-ngu': '/blog/blog-truong-mam-non-song-ngu-la-gi/',
      '/cach-on-thi-vao-10-hieu-qua': '/blog/bi-quyet-on-thi-lop-10-hieu-qua/',
      '/cach-dat-diem-cao-mon-anh-thi-vao-10': '/blog/bi-quyet-on-thi-lop-10-hieu-qua/',
      '/chuyen-truong-tu-thuc-sang-cong-lap': '/blog/blog-lien-cap-vs-chuyen-truong/',
      '/thoi-gian-nao-la-tot-nhat-de-chuyen-truong-trong-nam-hoc-tu-van': '/blog/blog-lien-cap-vs-chuyen-truong/',
      '/nen-cho-con-hoc-truong-mam-non-cong-hay-tu': '/blog/checklist-chon-truong-mam-non/',
      '/cach-day-be-viet-chu': '/blog/day-be-hoc-chu-so-truoc-lop-1/',
      '/day-be-hoc-so': '/blog/day-be-hoc-chu-so-truoc-lop-1/',
      '/cach-day-be-hoc-chu-cai': '/blog/day-be-hoc-chu-so-truoc-lop-1/',
      '/cach-day-be-4-tuoi-hoc-chu-cai': '/blog/day-be-hoc-chu-so-truoc-lop-1/',
      '/cach-day-con-hoc-lop-1-o-nha': '/blog/day-be-hoc-chu-so-truoc-lop-1/',
      // 08/09/2026: bai rieng "16 ky nang the ky 21" da live, khong con dung tam
      // trang triet ly giao duc nua.
      '/16-ky-nang-quan-trong-trong-the-ky-21-hoc-sinh-can-co-de-thanh-cong': '/blog/16-ky-nang-the-ky-21-la-gi/',
      // Tam: bai goc "so sanh FPT vs Viet Anh" chua duoc viet lai, dung trang /so-sanh chung.
      '/blog/so-sanh-truong-fpt-va-truong-viet-anh': '/so-sanh/',
    };

    // 08/09/2026 — MOI REDIRECT MOI TU GIO DAT O DAY, KHONG THEM VAO public/_redirects.
    // Log deploy run #599 da chi ro nguyen nhan ma ghi chu 02/09 con de ngo:
    //
    //   Invalid _redirects configuration:
    //   Line 732: Maximum number of dynamic _redirects rules limit of 100
    //   exceeded [code: 100324]
    //
    // Cloudflare tinh luat co source KHONG ket thuc bang "/" la luat "dong" (phai
    // khop ca /x lan /x/), va gioi han loai nay o 100. File _redirects hien co ~106
    // luat dang do tren tong 654 — tuc DA SAT TRAN. Do da: 654 luat thi Cloudflare
    // chap nhan, 660 thi tu choi. Them bat ky luat nao vao file do la deploy hong,
    // va no hong o buoc dang ky version SAU KHI da upload xong het file, nen rat de
    // chan doan nham thanh loi token hoac loi mang.
    const REDIRECTS_2026_09_09 = {
      // S8 — Day hoc theo nhom va du an (PBL)
      '/phuong-phap-day-hoc-theo-nhom': '/blog/day-hoc-theo-nhom-va-du-an-pbl/',
      '/day-hoc-du-an-la-gi': '/blog/day-hoc-theo-nhom-va-du-an-pbl/',
      // S11 — Tam ly tre 6-10 tuoi
      '/dac-diem-tam-ly-cua-hoc-sinh-tieu-hoc': '/blog/tam-ly-tre-6-10-tuoi/',
      '/tinh-cach-cua-tre': '/blog/tam-ly-tre-6-10-tuoi/',
      // S12 — Tro choi dan gian va van dong cho tre mam non
      '/tro-choi-dan-gian-cho-tre-mam-non': '/blog/tro-choi-cho-tre-mam-non-theo-do-tuoi/',
      '/tro-choi-van-dong-cho-tre-mam-non': '/blog/tro-choi-cho-tre-mam-non-theo-do-tuoi/',
      // S7 — Day hoc tich hop va CLIL (live 09/09/2026)
      '/phuong-phap-day-hoc-tich-hop': '/blog/day-hoc-tich-hop-va-clil-la-gi/',
      '/clil-la-gi': '/blog/day-hoc-tich-hop-va-clil-la-gi/',
      // 17/09/2026 — ChatGPT dang dan nguoi doc vao URL nay va no tra 404.
      // Bai #97 co dung slug do nhung la draft va chi 155 tu, nen build khong
      // sinh trang. KHONG publish #97 de "cuu" URL: ba bai live ve THPT tu thuc
      // da dai 3.012 / 2.998 / 3.608 tu, them mot bai 155 tu cung chu de chi lam
      // bon bai gianh nhau mot tu khoa.
      // Chon dich /top-truong-thpt-tu-thuc-tphcm chu KHONG phai
      // /truong-thpt-tu-thuc-tphcm (slug khop hon): tieu de #97 la "Top 5 Truong
      // THPT Tu Thuc TPHCM" nen y dinh tim kiem la DANH SACH XEP HANG.
      '/blog/blog-truong-thpt-tu-thuc-tphcm': '/blog/top-truong-thpt-tu-thuc-tphcm/',
      // 31/10/2026 — chien dich "4 Tuan Vang" da dong 30/08/2026 nhung 4 trang van
      // mo, con bang "tri gia ~50 trieu" va "Vo gia" (bang quyet dinh A6, A10 — anh
      // Duong chon Bo). An bang redirect; file trang de nguyen phong khi mo lai.
      '/tuyen-sinh/lop-1-uu-dai-vang': '/tuyen-sinh/tieu-hoc/',
      '/tuyen-sinh/tieu-hoc-uu-dai-vang': '/tuyen-sinh/tieu-hoc/',
      '/tuyen-sinh/thcs-uu-dai-vang': '/tuyen-sinh/thcs/',
      '/tuyen-sinh/lop-10-uu-dai-vang': '/trung-hoc-pho-thong/',
      // 31/10/2026 — 5 landing tuyen sinh lop 10 he 2026 (mua tuyen da qua). Ca trang
      // dung quanh "bang Cu nhan Anh Quoc, khong thi dai hoc" (B13 — Bo), qua Macbook,
      // "hoc nhanh gap 3 lan" (A10 — Bo), han 30/08 (A6). An tam; mo lai cho mua 2027
      // thi phai viet lai theo cau an toan cua luat su (xem docs/cong-khai/).
      '/lop-10': '/trung-hoc-pho-thong/',
      '/lop-10-noi-tru': '/trung-hoc-pho-thong/',
      '/tuyen-sinh/lop-10': '/trung-hoc-pho-thong/',
      '/tuyen-sinh/lop-10-hoc-bong': '/trung-hoc-pho-thong/',
      '/tuyen-sinh/lop-10-ban-tru': '/trung-hoc-pho-thong/',
      // 01/11/2026 — bang quyet dinh B11: mot bang hoc bong duy nhat o /hoc-bong. Hai trang
      // tinh dung bo chinh sach rieng (100%/10 suat, 50%/30 suat, anh chi em 10–15%), han
      // 30/4 va 30/6/2026 da qua; canonical cua chung von da tro ve /hoc-bong.
      '/hoc-bong-can-giuoc': '/hoc-bong/',
      '/hoc-bong-rach-gia': '/hoc-bong/',
      // B12: tam dung quang ba hoc phi tinh cho toi khi dang du bang phi Thai Son / Nhan Le /
      // Mekong Xanh. Hai trang nay hua "tra gop 0%" va "khong tang giua nam", lech /hoc-phi.
      '/hoc-phi-can-giuoc': '/hoc-phi/',
      '/hoc-phi-rach-gia': '/hoc-phi/',
      // 07/11/2026 — AN 2 cum trang "bia nang" (fork luat su bao, Van duyet an): trang con
      // bia bang cap Montessori cua giao vien + funnel bia 4.8-5 sao / 98% / "Truong tot nhat" /
      // SAT-A-Level. An tam bang redirect, cho viet lai; file de nguyen.
      '/tuyen-sinh/mam-non/chuong-trinh-hoc': '/mam-non/',
      '/tuyen-sinh/thpt/chuong-trinh-hoc': '/trung-hoc-pho-thong/',
      '/tuyen-sinh/thpt/phu-huynh-noi-gi': '/trung-hoc-pho-thong/',
      '/tuyen-sinh/thpt/xac-nhan-tour': '/trung-hoc-pho-thong/',
      '/tuyen-sinh/thpt/cam-on': '/trung-hoc-pho-thong/',
      '/tuyen-sinh/thpt/hoc-phi': '/hoc-phi/',
      '/tuyen-sinh/thcs/phu-huynh-noi-gi': '/trung-hoc-co-so/',
      '/tuyen-sinh/thcs/cam-on': '/trung-hoc-co-so/',
      '/tuyen-sinh/thcs/hoc-phi': '/hoc-phi/',
      '/tuyen-sinh/tieu-hoc/hoc-phi': '/hoc-phi/', // 18/12/2026: trang tĩnh cũ ghi học phí 2-5 triệu/tháng, sai bảng chính thức
      // 09/11/2026 — gop /ban-lanh-dao vao /doi-ngu (doi tu /giao-vien ngay 08/12/2026)
      '/ban-lanh-dao': '/doi-ngu/',
      // 08/12/2026 — doi /giao-vien sang /doi-ngu (bao ham BGH, giao vien, tu van & cac phong ban)
      '/giao-vien': '/doi-ngu/',
      '/doi-ngu/ai': '/doi-ngu/#ai',
      '/doi-ngu/phong-ai': '/doi-ngu/#ai',
      // 2 bai cu da hoi sinh duoi /blog/ (dich da live, tra 200): ve dung bai, khong ve trang chung
      '/meo-khoanh-trac-nghiem-tieng-anh': '/blog/meo-khoanh-trac-nghiem-tieng-anh/',
      '/7-hang-dang-thuc-dang-nho': '/blog/7-hang-dang-thuc-dang-nho/',
    };

    // 07/11/2026 — Viec #0 cua Sprint B5: 125 URL /blog/* cu dang 404 THAT tren
    // production (da do tung URL ngay 07/11, khong suy dien tu GSC). Bao cao AEO thang 10
    // ghi "0/177 URL con 404 — khong xac minh duoc"; ket qua do that: 125 con 404, 10 da
    // 301, 5 da 307. Ca 125 dich duoi day deu dang song (da kiem tra tra ve 200).
    // Dich LUON co dau "/" cuoi: khong co thi Astro tra 307 roi moi 200 — thanh 2 chang.
    const REDIRECTS_2026_11_07 = {
      // 2 URL → /blog/tuyen-sinh-mam-non-tphcm-2026
      '/blog/su-kien-tuyen-sinh-mam-non-2026': '/blog/tuyen-sinh-mam-non-tphcm-2026/',
      '/blog/brochure-tuyen-sinh-khoi-mam-non-nam-hoc-2019-2020': '/blog/tuyen-sinh-mam-non-tphcm-2026/',
      // 1 URL → /blog/be-cham-noi-co-nen-di-hoc-mam-non-khong
      '/blog/blog-tre-cham-noi-co-nen-di-mam-non': '/blog/be-cham-noi-co-nen-di-hoc-mam-non-khong/',
      // 3 URL → /blog/hoc-phi-truong-thpt-tu-thuc-tphcm
      '/blog/hoc-phi-thpt': '/blog/hoc-phi-truong-thpt-tu-thuc-tphcm/',
      '/blog/blog-hoc-phi-thpt-tphcm-2026': '/blog/hoc-phi-truong-thpt-tu-thuc-tphcm/',
      '/blog/hoc-phi-truong-tieu-hoc-thcs-thpt-viet-anh-tphcm': '/blog/hoc-phi-truong-thpt-tu-thuc-tphcm/',
      // 11 URL → /blog/truong-noi-tru-tphcm
      '/blog/so-sanh-noi-tru-tphcm': '/blog/truong-noi-tru-tphcm/',
      '/blog/blog-che-do-noi-tru': '/blog/truong-noi-tru-tphcm/',
      '/blog/truong-noi-tru-cho-cac-con': '/blog/truong-noi-tru-tphcm/',
      '/blog/uu-diem-cua-truong-noi-tru': '/blog/truong-noi-tru-tphcm/',
      '/blog/luu-y-khi-cho-con-hoc-truong-noi-tru': '/blog/truong-noi-tru-tphcm/',
      '/blog/tai-sao-nen-cho-con-di-hoc-truong-noi-tru-my': '/blog/truong-noi-tru-tphcm/',
      '/blog/10-ly-do-tai-sao-ban-nen-hoc-truong-noi-tru': '/blog/truong-noi-tru-tphcm/',
      '/blog/5-bi-mat-cua-co-thu-khoa-noi-tru': '/blog/truong-noi-tru-tphcm/',
      '/blog/loi-ich-cua-viec-hoc-truong-noi-tru': '/blog/truong-noi-tru-tphcm/',
      '/blog/noi-long-hung-than-truong-noi-tru': '/blog/truong-noi-tru-tphcm/',
      '/blog/truong-noi-tru-bac-nhat-o-vuong-quoc-anh': '/blog/truong-noi-tru-tphcm/',
      // 9 URL → /blog/bi-quyet-thi-do-tuyen-sinh-lop-10
      '/blog/ha-noi-quyet-chi-8-ty-cho-ky-thi-tuyen-sinh-lop-10': '/blog/bi-quyet-thi-do-tuyen-sinh-lop-10/',
      '/blog/de-thi-va-dap-an-thi-tuyen-sinh-lop-10-mon-tieng-anh': '/blog/bi-quyet-thi-do-tuyen-sinh-lop-10/',
      '/blog/de-thi-va-dap-an-thi-tuyen-sinh-lop-10-mon-toan': '/blog/bi-quyet-thi-do-tuyen-sinh-lop-10/',
      '/blog/tuyen-sinh-lop-10-de-thi-dap-an-mon-toan': '/blog/bi-quyet-thi-do-tuyen-sinh-lop-10/',
      '/blog/thi-tuyen-sinh-vao-lop-10-ty-le-choi-tang-cao': '/blog/bi-quyet-thi-do-tuyen-sinh-lop-10/',
      '/blog/cong-bo-phuong-an-tuyen-sinh-lop-6-tai-tp-hcm': '/blog/bi-quyet-thi-do-tuyen-sinh-lop-10/',
      '/blog/thong-tin-moi-nhat-ve-tuyen-sinh-lop-10-tai-tphcm': '/blog/bi-quyet-thi-do-tuyen-sinh-lop-10/',
      '/blog/thong-tin-moi-ve-tuyen-sinh-lop-10-tphcm': '/blog/bi-quyet-thi-do-tuyen-sinh-lop-10/',
      '/blog/quy-che-thi-tuyen-sinh-2015': '/blog/bi-quyet-thi-do-tuyen-sinh-lop-10/',
      // 2 URL → /blog/top-truong-mam-non-tu-thuc-tphcm
      '/blog/blog-top-truong-mam-non-tphcm-2026': '/blog/top-truong-mam-non-tu-thuc-tphcm/',
      '/blog/top-5-truong-mam-non-o-go-vap-uy-tin-tim-truong-mau-giao': '/blog/top-truong-mam-non-tu-thuc-tphcm/',
      // 8 URL → /blog/truong-mam-non-tu-thuc-tphcm
      '/blog/blog-mam-non-cong-lap-vs-tu-thuc': '/blog/truong-mam-non-tu-thuc-tphcm/',
      '/blog/hoc-thu-mam-non': '/blog/truong-mam-non-tu-thuc-tphcm/',
      '/blog/mam-non-quan-12': '/blog/truong-mam-non-tu-thuc-tphcm/',
      '/blog/mam-non-binh-tan': '/blog/truong-mam-non-tu-thuc-tphcm/',
      '/blog/mam-non-tan-binh': '/blog/truong-mam-non-tu-thuc-tphcm/',
      '/blog/mam-non-thu-duc': '/blog/truong-mam-non-tu-thuc-tphcm/',
      '/blog/blog-may-tuoi-di-hoc-mam-non': '/blog/truong-mam-non-tu-thuc-tphcm/',
      '/blog/blog-con-khoc-khi-di-mam-non': '/blog/truong-mam-non-tu-thuc-tphcm/',
      // 1 URL → /blog/5-cach-hoc-tren-internet
      '/blog/28-cach-hoc-tieng-anh-hieu-qua': '/blog/5-cach-hoc-tren-internet/',
      // 2 URL → /blog/bi-quyet-on-thi-lop-10-hieu-qua
      '/blog/bi-quyet-on-thi-hieu-qua-mon-tieng-anh': '/blog/bi-quyet-on-thi-lop-10-hieu-qua/',
      '/blog/10-bi-quyet-hoc-tieng-anh-hieu-qua': '/blog/bi-quyet-on-thi-lop-10-hieu-qua/',
      // 4 URL → /blog/hoc-sinh-thi-lop-10-duoc-cong-toi-da-5-diem-uu-tien
      '/blog/diem-moi-trong-ki-tuyen-sinh-vao-lop-10-nam-2014': '/blog/hoc-sinh-thi-lop-10-duoc-cong-toi-da-5-diem-uu-tien/',
      '/blog/tp-hcm-cong-bo-diem-thi-lop-10': '/blog/hoc-sinh-thi-lop-10-duoc-cong-toi-da-5-diem-uu-tien/',
      '/blog/diem-chuan-tuyen-sinh-lop-10-nam-hoc-2014-2015': '/blog/hoc-sinh-thi-lop-10-duoc-cong-toi-da-5-diem-uu-tien/',
      '/blog/tphcm-du-kien-ngay-22-6-se-cong-bo-diem-cac-mon-thi-vao-lop-10': '/blog/hoc-sinh-thi-lop-10-duoc-cong-toi-da-5-diem-uu-tien/',
      // 3 URL → /blog/hoc-phi-truong-quoc-te-khong-con-la-noi-lo-cua-phu-huynh
      '/blog/phu-huynh-noi-gi-ve-truong-quoc-te-viet-anh': '/blog/hoc-phi-truong-quoc-te-khong-con-la-noi-lo-cua-phu-huynh/',
      '/blog/truong-quoc-te-viet-anh-giai-quyet-noi-lo-phat-sinh-hoc-phi': '/blog/hoc-phi-truong-quoc-te-khong-con-la-noi-lo-cua-phu-huynh/',
      '/blog/xoa-tan-noi-lo-hoc-phi-truong-quoc-te': '/blog/hoc-phi-truong-quoc-te-khong-con-la-noi-lo-cua-phu-huynh/',
      // 1 URL → /blog/9-phuong-phap-giang-day-hoc-moi-nam-2016
      '/blog/phuong-phap-giang-day-doi-moi-tai-truong-quoc-te-viet-anh': '/blog/9-phuong-phap-giang-day-hoc-moi-nam-2016/',
      // 13 URL → /blog/truong-quoc-te-viet-anh-6-buoc-giup-hoc-tieng-anh-hieu-qua
      '/blog/tieng-anh-cho-nguoi-moi-bat-dau': '/blog/truong-quoc-te-viet-anh-6-buoc-giup-hoc-tieng-anh-hieu-qua/',
      '/blog/bi-kip-de-hoc-tieng-anh-hieu-qua-qua-phim-truong-quoc-te': '/blog/truong-quoc-te-viet-anh-6-buoc-giup-hoc-tieng-anh-hieu-qua/',
      '/blog/hoc-tieng-anh-qua-internet-truong-quoc-te-viet-anh': '/blog/truong-quoc-te-viet-anh-6-buoc-giup-hoc-tieng-anh-hieu-qua/',
      '/blog/7-cach-hoc-tieng-anh-voi-facebook-truong-quoc-te-viet-anh': '/blog/truong-quoc-te-viet-anh-6-buoc-giup-hoc-tieng-anh-hieu-qua/',
      '/blog/cach-hoc-tieng-anh-cuc-nhanh-truong-quoc-te-viet-anh': '/blog/truong-quoc-te-viet-anh-6-buoc-giup-hoc-tieng-anh-hieu-qua/',
      '/blog/dot-pha-trong-tieng-anh-phan-1-truong-quoc-te-viet-anh': '/blog/truong-quoc-te-viet-anh-6-buoc-giup-hoc-tieng-anh-hieu-qua/',
      '/blog/dot-pha-trong-tieng-anh-phan-2-truong-quoc-te-viet-anh': '/blog/truong-quoc-te-viet-anh-6-buoc-giup-hoc-tieng-anh-hieu-qua/',
      '/blog/hoc-tieng-anh-qua-mang-xa-hoi-truong-quoc-te-viet-anh': '/blog/truong-quoc-te-viet-anh-6-buoc-giup-hoc-tieng-anh-hieu-qua/',
      '/blog/hoc-tieng-anh-thong-qua-bai-hat-tai-truong-quoc-te-viet-anh': '/blog/truong-quoc-te-viet-anh-6-buoc-giup-hoc-tieng-anh-hieu-qua/',
      '/blog/phuong-phap-hoc-tieng-anh-giao-tiep-truong-quoc-te-viet-anh': '/blog/truong-quoc-te-viet-anh-6-buoc-giup-hoc-tieng-anh-hieu-qua/',
      '/blog/phuong-phap-hoc-tieng-anh-qua-phim-truong-quoc-te': '/blog/truong-quoc-te-viet-anh-6-buoc-giup-hoc-tieng-anh-hieu-qua/',
      '/blog/blog-phat-am-tieng-anh-chuan': '/blog/truong-quoc-te-viet-anh-6-buoc-giup-hoc-tieng-anh-hieu-qua/',
      '/blog/mat-goc-tieng-anh-nen-bat-dau-tu-dau': '/blog/truong-quoc-te-viet-anh-6-buoc-giup-hoc-tieng-anh-hieu-qua/',
      // 1 URL → /blog/hoc-phi-truong-tieu-hoc-tu-thuc-tphcm
      '/blog/hoc-phi-tieu-hoc-go-vap': '/blog/hoc-phi-truong-tieu-hoc-tu-thuc-tphcm/',
      // 2 URL → /blog/hoc-phi-truong-mam-non-tu-thuc-tphcm
      '/blog/hoc-phi-mam-non-binh-tan': '/blog/hoc-phi-truong-mam-non-tu-thuc-tphcm/',
      '/blog/hoc-phi-truong-mam-non-quoc-te-o-go-vap-bao-nhieu': '/blog/hoc-phi-truong-mam-non-tu-thuc-tphcm/',
      // 1 URL → /blog/checklist-chon-truong-mam-non
      '/blog/blog-cach-chon-truong-mam-non-cho-con': '/blog/checklist-chon-truong-mam-non/',
      // 5 URL → /blog/cua-hep-vao-lop-10
      '/blog/blog-chuan-bi-vao-lop-1': '/blog/cua-hep-vao-lop-10/',
      '/blog/blog-thi-vao-lop-10-tphcm': '/blog/cua-hep-vao-lop-10/',
      '/blog/diem-chuan-vao-lop-10-tphcm-nam-2015': '/blog/cua-hep-vao-lop-10/',
      '/blog/tp-hcm-da-co-diem-chuan-vao-lop-10-thpt': '/blog/cua-hep-vao-lop-10/',
      '/blog/chi-tieu-tuyen-sinh-vao-lop-10-tai-tp-hcm-nam-2015': '/blog/cua-hep-vao-lop-10/',
      // 3 URL → /blog/top-truong-song-ngu-tphcm-2026-2027 (bài "là gì" đã gộp vào đây 17/12/2026)
      '/blog/blog-tieu-hoc-song-ngu-vs-thuong': '/blog/top-truong-song-ngu-tphcm-2026-2027/',
      '/blog/loi-ich-cua-chuong-trinh-song-ngu-truong-quoc-te-2018': '/blog/top-truong-song-ngu-tphcm-2026-2027/',
      '/blog/so-sanh-truong-song-ngu-tphcm': '/blog/top-truong-song-ngu-tphcm-2026-2027/',
      // 2 URL → /blog/truong-viet-anh-dung-ai-nhu-the-nao
      '/blog/hoc-sinh-truong-quoc-te-viet-anh-hoc-tieng-anh-nhu-the-nao': '/blog/truong-viet-anh-dung-ai-nhu-the-nao/',
      '/blog/chon-truong-va-nganh-nhu-the-nao-khi-du-hoc-uc': '/blog/truong-viet-anh-dung-ai-nhu-the-nao/',
      // 1 URL → /blog/cach-tinh-diem-tuyen-sinh-lop-10
      '/blog/tp-hcm-diem-tuyen-sinh-lop-10-tang-2-4-diem': '/blog/cach-tinh-diem-tuyen-sinh-lop-10/',
      // 2 URL → /blog/bang-dai-hoc-top-68-du-hoc-ban-phan
      '/blog/top-10-dai-hoc-tot-nhat-nhat-ban': '/blog/bang-dai-hoc-top-68-du-hoc-ban-phan/',
      '/blog/nhung-dieu-can-biet-khi-du-hoc-thuy-si': '/blog/bang-dai-hoc-top-68-du-hoc-ban-phan/',
      // 1 URL → /blog/khong-vao-lop-10-cong-lap-con-nhieu-co-hoi
      '/blog/rot-ca-ba-nguyen-vong-lop-10-o-tp-hcm-khong-con-cua-cong-lap': '/blog/khong-vao-lop-10-cong-lap-con-nhieu-co-hoi/',
      // 1 URL → /blog/kinh-nghiem-lam-bai-thi-mon-toan
      '/blog/meo-lam-bai-thi-trac-nghiem-mon-tieng-anh': '/blog/kinh-nghiem-lam-bai-thi-mon-toan/',
      // 1 URL → /blog/khong-thi-lop-10-nen-lam-gi
      '/blog/nhieu-thi-sinh-thi-lop-10-khong-lam-het-de-mon-toan': '/blog/khong-thi-lop-10-nen-lam-gi/',
      // 2 URL → /blog/nhung-loi-ich-khi-chon-truong-quoc-te-viet-anh
      '/blog/nhung-luu-y-khi-chon-truong-cap-3-cho-hoc-sinh': '/blog/nhung-loi-ich-khi-chon-truong-quoc-te-viet-anh/',
      '/blog/nhung-cau-hoi-truoc-khi-du-hoc-han-quoc': '/blog/nhung-loi-ich-khi-chon-truong-quoc-te-viet-anh/',
      // 2 URL → /blog/con-thi-truot-lop-10-nen-noi-gi
      '/blog/blog-co-nen-cho-con-hoc-tieng-anh-tu-lop-1': '/blog/con-thi-truot-lop-10-nen-noi-gi/',
      '/blog/ngay-236-hoc-sinh-ha-noi-thi-vao-lop-10': '/blog/con-thi-truot-lop-10-nen-noi-gi/',
      // 3 URL → /blog/lam-the-nao-de-do-vao-lop-10
      '/blog/lam-the-nao-de-hoc-tieng-anh-tot': '/blog/lam-the-nao-de-do-vao-lop-10/',
      '/blog/lam-the-nao-de-hoc-tot-tieng-anh': '/blog/lam-the-nao-de-do-vao-lop-10/',
      '/blog/lam-the-nao-de-phat-am-tot-tieng-anh': '/blog/lam-the-nao-de-do-vao-lop-10/',
      // 2 URL → /blog/phuong-phap-day-hoc-theo-chu-de
      '/blog/phuong-phap-hoc-tieng-anh-chu-dong': '/blog/phuong-phap-day-hoc-theo-chu-de/',
      '/blog/blog-montessori-day-tieng-anh': '/blog/phuong-phap-day-hoc-theo-chu-de/',
      // 4 URL → /blog/vi-sao-16-000-hoc-sinh-lop-9-khong-chon-thi-vao-truong-lop-10-cong-lap-tai-tp-hcm
      '/blog/se-co-hon-15-000-thi-sinh-bi-loai-khoi-cuoc-dua-vao-lop-10-cong-lap': '/blog/vi-sao-16-000-hoc-sinh-lop-9-khong-chon-thi-vao-truong-lop-10-cong-lap-tai-tp-hcm/',
      '/blog/tp-hcm-cong-bo-die-cc-89m-thi-vao-lop-10': '/blog/vi-sao-16-000-hoc-sinh-lop-9-khong-chon-thi-vao-truong-lop-10-cong-lap-tai-tp-hcm/',
      '/blog/cai-kho-cua-thi-sinh-thi-lop-10-truong-cong-lap-nam-2018': '/blog/vi-sao-16-000-hoc-sinh-lop-9-khong-chon-thi-vao-truong-lop-10-cong-lap-tai-tp-hcm/',
      '/blog/chi-tieu-tang-20-000-hoc-sinh-van-rot-lop-10-truong-cong-lap': '/blog/vi-sao-16-000-hoc-sinh-lop-9-khong-chon-thi-vao-truong-lop-10-cong-lap-tai-tp-hcm/',
      // 2 URL → /blog/hoc-phi-truong-noi-tru-tphcm
      '/blog/top-20-truong-noi-tru-chi-phi-thap-nhat-canada': '/blog/hoc-phi-truong-noi-tru-tphcm/',
      '/blog/truong-viet-anh-xu-li-noi-lo-hoc-phi-truong-quoc-te-ra-sao': '/blog/hoc-phi-truong-noi-tru-tphcm/',
      // 2 URL → /blog/thi-tuyen-sinh-lop-10-bi-kip-rinh-diem-cao-toan-van-anh
      '/blog/tp-hcm-de-thi-va-dap-an-thi-mon-toan-lop-10-nam-2014-2': '/blog/thi-tuyen-sinh-lop-10-bi-kip-rinh-diem-cao-toan-van-anh/',
      '/blog/de-thi-vao-lop-10-mon-toan-khu-vuc-ha-noi-nam-2015': '/blog/thi-tuyen-sinh-lop-10-bi-kip-rinh-diem-cao-toan-van-anh/',
      // 3 URL → /blog/bi-quyet-lam-bai-thi-tuyen-sinh-lop-10-dat-ket-qua-cao
      '/blog/tphcm-cong-bo-ket-qua-tuyen-sinh-lop-10': '/blog/bi-quyet-lam-bai-thi-tuyen-sinh-lop-10-dat-ket-qua-cao/',
      '/blog/ket-qua-thi-lop-10-tai-tp-hcm-co-den-300-bai-thi-0-diem-co-hoi-vao-truong-cong-lap-bang-0': '/blog/bi-quyet-lam-bai-thi-tuyen-sinh-lop-10-dat-ket-qua-cao/',
      '/blog/hang-chuc-ngan-thi-sinh-se-rot-lop-10': '/blog/bi-quyet-lam-bai-thi-tuyen-sinh-lop-10-dat-ket-qua-cao/',
      // 2 URL → /blog/rot-lop-10-cong-lap-truong-dan-lap-hay-nghe-la-lua-chon-tot-nhat
      '/blog/nen-chon-truong-dh-cao-dang-cong-lap-hay-dan-lap': '/blog/rot-lop-10-cong-lap-truong-dan-lap-hay-nghe-la-lua-chon-tot-nhat/',
      '/blog/rot-lop-10-cong-lap-hoc-sinh-di-dau': '/blog/rot-lop-10-cong-lap-truong-dan-lap-hay-nghe-la-lua-chon-tot-nhat/',
      // 1 URL → /blog/5-cach-de-cai-thien-ky-nang-viet-cua-ban
      '/blog/cai-thien-tieng-anh-cua-ban-qua-reading': '/blog/5-cach-de-cai-thien-ky-nang-viet-cua-ban/',
      // 1 URL → /blog/top-truong-quoc-te-tphcm-2026-2027
      '/blog/truong-quoc-te-o-tp-hcm-lua-chon-ngay-cang-tang-2018': '/blog/top-truong-quoc-te-tphcm-2026-2027/',
      // 1 URL → /blog/chuan-bi-tam-ly-truoc-khi-biet-diem-thi-lop-10
      '/blog/tp-hcm-diem-chuan-lop-10-cao-hon-nam-truoc-khoang-3-diem': '/blog/chuan-bi-tam-ly-truoc-khi-biet-diem-thi-lop-10/',
      // 1 URL → /blog/kinh-nghiem-tim-truong-mam-non-tot-phu-huynh-can-biet
      '/blog/3-luu-y-danh-cho-phu-huynh-khi-tim-truong-mam-non-quoc-te-o-go-vap': '/blog/kinh-nghiem-tim-truong-mam-non-tot-phu-huynh-can-biet/',
      // 1 URL → /blog/sau-ky-thi-thpt-cha-me-nen-lam-gi
      '/blog/blog-du-hoc-sau-thpt': '/blog/sau-ky-thi-thpt-cha-me-nen-lam-gi/',
      // 2 URL → /blog/tuyen-sinh-lop-10-truong-tu-thuc-tphcm-2026
      '/blog/blog-tin-tuc-tuyen-sinh-2026': '/blog/tuyen-sinh-lop-10-truong-tu-thuc-tphcm-2026/',
      '/blog/bai-tap-thuc-hanh-nau-an-lop-6a': '/blog/tuyen-sinh-lop-10-truong-tu-thuc-tphcm-2026/',
      // 2 URL → /blog/phuong-phap-hoc-tap-vui-ve
      '/blog/101-phuong-phap-hoc-tieng-anh': '/blog/phuong-phap-hoc-tap-vui-ve/',
      '/blog/phuong-phap-on-thi-mon-tieng-anh': '/blog/phuong-phap-hoc-tap-vui-ve/',
      // 1 URL → /blog/tuyen-sinh-lop-10-khong-de-dat-diem-cao
      '/blog/diem-chuan-lop-10-nam-2014-tang-cao': '/blog/tuyen-sinh-lop-10-khong-de-dat-diem-cao/',
      // 3 URL → /blog/10-bi-mat-cua-nguoi-noi-tieng-anh-thanh-cong
      '/blog/hoc-tieng-anh-cho-nguoi-di-lam': '/blog/10-bi-mat-cua-nguoi-noi-tieng-anh-thanh-cong/',
      '/blog/nam-loi-khuyen-cho-viec-noi-tieng-anh-nhu-nguoi-my': '/blog/10-bi-mat-cua-nguoi-noi-tieng-anh-thanh-cong/',
      '/blog/tieng-anh-cho-nguoi-di-du-lich': '/blog/10-bi-mat-cua-nguoi-noi-tieng-anh-thanh-cong/',
      // 2 URL → /blog/cach-hoc-hieu-qua-cho-hoc-sinh-thcs-thpt
      '/blog/ky-tuc-xa-truong-thcs-va-thpt-viet-anh': '/blog/cach-hoc-hieu-qua-cho-hoc-sinh-thcs-thpt/',
      '/blog/4-hoc-sinh-truong-thcs-va-thpt-viet-anh-xuat-sac-dat-giai-olympic': '/blog/cach-hoc-hieu-qua-cho-hoc-sinh-thcs-thpt/',
      // 1 URL → /blog/gioi-thieu-cac-truong-noi-tru-nuoc-ngoai
      '/blog/gioi-thieu-du-hoc-uc-my-canada': '/blog/gioi-thieu-cac-truong-noi-tru-nuoc-ngoai/',
      // 2 URL → /blog/nhung-uu-diem-cua-giao-duc-truong-noi-tru
      '/blog/nhung-dieu-can-luu-y-khi-cho-tre-hoc-truong-noi-tru': '/blog/nhung-uu-diem-cua-giao-duc-truong-noi-tru/',
      '/blog/nhung-dieu-can-luu-y-ve-truong-noi-tru-o-anh': '/blog/nhung-uu-diem-cua-giao-duc-truong-noi-tru/',
      // 1 URL → /blog/7-dieu-phu-huynh-can-biet-sgk-thong-nhat-2026
      '/blog/10-dieu-can-biet-khi-du-hoc-nga': '/blog/7-dieu-phu-huynh-can-biet-sgk-thong-nhat-2026/',
      // 2 URL → /blog/chuong-trinh-dao-tao
      '/blog/chuong-trinh-giang-day-tai-truong-quoc-te-viet-anh': '/blog/chuong-trinh-dao-tao/',
      '/blog/chuong-trinh-ngoai-khoa-tai-truong-quoc-te-viet-anh': '/blog/chuong-trinh-dao-tao/',
      // 1 URL → /blog/chuyen-tu-truong-cong-sang-truong-tu-o-tieu-hoc
      '/blog/ngan-truong-cong-sang-truong-quoc-te-2018': '/blog/chuyen-tu-truong-cong-sang-truong-tu-o-tieu-hoc/',
      // 1 URL → /blog/bi-quyet-thi-ielts
      '/blog/vinh-du-dat-chuan-to-chuc-thi-ielts': '/blog/bi-quyet-thi-ielts/',
    };

    {
      const normalizedPath = url.pathname.replace(/\/$/, '') || '/';
      const legacyTarget =
        LEGACY_404_REDIRECTS_2026_09_02[normalizedPath] || REDIRECTS_2026_09_09[normalizedPath] ||
        REDIRECTS_2026_11_07[normalizedPath] || BROKEN_LINKS_2026_12_15[normalizedPath];
      if (legacyTarget) {
        return Response.redirect('https://truongvietanh.com' + legacyTarget, 301);
      }
      const mergedTarget = REDIRECTS_MERGED_2026_12_16[normalizedPath];
      if (mergedTarget) {
        return Response.redirect('https://truongvietanh.com' + mergedTarget + url.search, 301);
      }
    }

    // First-party zero-PII behavioral telemetry ingest (heatmap, traffic, user flow)
    if (url.pathname === '/api/t') {
      if (request.method === 'OPTIONS') return new Response(null, { status: 204 });
      if (request.method === 'POST') return handleTelemetryIngest(request, env, ctx);
      return new Response(null, { status: 405 });
    }

    // Protected Export APIs for external dashboards / heatmap renderers / BI / AI
    // Số lead và QLead trên Pancake theo ngày, cho AEO. Cùng khoá với máy đo, chỉ trả con số.
    if (url.pathname === '/api/analytics/pancake') {
      if (!(await isAuthorizedExport(request, env))) return Response.json({ error: 'Unauthorized' }, { status: 401 });
      const out = await pancakeCounts({ workspaceId: PANCAKE_WORKSPACE_ID, apiKey: env.PANCAKE_API_KEY, from: url.searchParams.get('from'), to: url.searchParams.get('to') });
      return Response.json(out.body, { status: out.status, headers: { 'Cache-Control': 'no-store' } });
    }
    // Lọc lead theo ngày: bao nhiêu lần chuyển đi, trùng, rác, bị chặn. Chỉ con số.
    if (url.pathname === '/api/analytics/lead-loc') {
      if (!(await isAuthorizedExport(request, env))) return Response.json({ error: 'Unauthorized' }, { status: 401 });
      const out = await thongKeLocLead(env, url.searchParams.get('from'), url.searchParams.get('to'));
      return Response.json(out.body, { status: out.status, headers: { 'Cache-Control': 'no-store' } });
    }
    if (url.pathname.startsWith('/api/analytics/')) {
      return handleAnalyticsExport(request, env, url, ctx);
    }

    // Handle CORS preflight
    if (request.method === 'OPTIONS' && (url.pathname === '/api/lead' || url.pathname === '/api/khieu-nai')) {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    // Khách bấm Đồng ý hoặc Từ chối ở bảng cookie
    if (request.method === 'POST' && url.pathname === '/api/cookie') {
      return nhanLuaChon(request, url);
    }

    // Handle lead form submissions
    if (request.method === 'POST' && url.pathname === '/api/lead') {
      return handleLeadSubmission(request, env);
    }

    // Handle complaint form submissions — endpoint riêng, KHÔNG mix với sales lead pipeline
    if (request.method === 'POST' && url.pathname === '/api/khieu-nai') {
      return handleKhieuNaiSubmission(request, env);
    }

    // Handle report page redirect (short URL for Zalo/Email)
    if (request.method === 'GET' && url.pathname === '/api/report') {
      const params = url.searchParams;
      const reportUrl = new URL('/report/', url.origin);
      // Pass through all params
      for (const [k, v] of params) {
        reportUrl.searchParams.set(k, v);
      }
      return Response.redirect(reportUrl.toString(), 302);
    }

    // Serve media files from R2 bucket at /media/*
    if ((request.method === 'GET' || request.method === 'HEAD') && url.pathname.startsWith('/media/')) {
      return handleR2Media(request, env, url);
    }

    // Audio, video tĩnh trong public/ (vd /am-nhac/*.mp3, /videos/*.mp4): Workers Assets KHÔNG tự trả 206
    // (đã kiểm 11/09/2026 — ASSETS.fetch trả 200 nguyên file dù request có Range),
    // mà Safari/iPhone bắt buộc phải có Range mới phát được và thanh tua mới chạy.
    // Tự cắt byte theo Range tại đây.
    if (request.method === 'GET' && /\.(mp3|m4a|wav|ogg|mp4|webm)$/i.test(url.pathname)) {
      return handleAssetAudioRange(request, env);
    }

    // Everything else → static assets with cache control
    const response = await env.ASSETS.fetch(request);

    // Ghép tự động các bài AEO published (kèm lastmod) vào /sitemap-0.xml
    if ((request.method === 'GET' || request.method === 'HEAD') && url.pathname === '/sitemap-0.xml') {
      return mergeAeoIntoSitemapResponse(response, env);
    }

    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('text/html')) {
      const newHeaders = new Headers(response.headers);
      // GIỮ s-maxage NGẮN: mỗi lần build, CSS/JS trong /_astro/ đổi tên theo hash và file cũ bị xoá
      // khỏi Workers Assets. Cache HTML lâu (hoặc stale-while-revalidate) sẽ trả HTML cũ trỏ tới CSS
      // không còn tồn tại → trang vỡ giao diện sau deploy. Đã cân nhắc 07/12/2026, đừng tăng.
      newHeaders.set('Cache-Control', 'public, max-age=60, s-maxage=30');
      newHeaders.set('Strict-Transport-Security', 'max-age=31536000');
      let htmlResp = new Response(response.body, { status: response.status, headers: newHeaders });
      if (request.method === 'GET' && (url.pathname === '/blog' || url.pathname === '/blog/')) {
        htmlResp = await injectAeoCardsIntoBlogIndex(htmlResp, env);
      }
      const trangDanhMuc = request.method === 'GET' ? /^\/blog\/danh-muc\/([a-z0-9-]+)\/?$/.exec(url.pathname) : null;
      if (trangDanhMuc) {
        htmlResp = await injectAeoCardsIntoCategoryPage(htmlResp, env, trangDanhMuc[1]);
      }
      return nhoLuotXem(injectTelemetryScript(htmlResp, request), request, url);
    }
    // Trình duyệt còn bản cũ của trang (304): vẫn là một lượt xem của khách đã đồng ý cookie
    if (response.status === 304 && request.headers.get('Sec-Fetch-Dest') === 'document') return nhoLuotXem(response, request, url);
    return response;
  },

  // Cron (khai báo ở wrangler.jsonc "triggers.crons"): tự gắn nhãn kênh cho
  // lead Facebook/Zalo Messenger MỚI (do Pancake kéo về, không qua website).
  async scheduled(event, env, ctx) {
    ctx.waitUntil(labelNewInboxLeads(env));
    if (new Date(event.scheduledTime || Date.now()).getUTCHours() === 20) {
      ctx.waitUntil(pruneOldAnalytics(env));
      ctx.waitUntil(donNhatKyLead(env));
    }
  },
};

export default worker;

// Suy nhãn kênh cho lead INBOX (Messenger/Zalo) từ ad_id + source của Pancake.
// Chỉ đụng lead inbox đang TRỐNG nhãn — KHÔNG chạm lead website (đã có nhãn sẵn).
function inboxChannelLabel(e) {
  if (e.dien_giai_nguon_mkt) return null;                      // đã có nhãn
  if (!e.conversation_id && !e.ad_id && !e.ad_id_fb) return null; // không phải inbox → bỏ
  const adId = e.ad_id || (Array.isArray(e.ad_id_fb) ? e.ad_id_fb[0] : e.ad_id_fb);
  const src = Array.isArray(e.source) ? e.source : [];
  const s0 = String(src[0] || '');
  const s1 = String(src[1] || '').toLowerCase();
  if (adId) return 'Facebook Ads';
  if (s0 === '-2' || /^p?zl_/.test(s1)) return 'Zalo';
  if (s0 === '-1') return 'Facebook (organic)';
  return null;
}

async function labelNewInboxLeads(env) {
  const key = env.PANCAKE_API_KEY;
  if (!key) { console.error('[cron] thiếu PANCAKE_API_KEY'); return; }
  const BASE = `https://crm.pancake.vn/api/workspaces/${PANCAKE_WORKSPACE_ID}/lead/records`;
  const MAX_PAGES = 3, MAX_UPDATES = 40;
  let cursor = '', scanned = 0, updated = 0;
  for (let p = 0; p < MAX_PAGES && updated < MAX_UPDATES; p++) {
    let d;
    try {
      const res = await fetch(`${BASE}?api_key=${key}&page_size=100${cursor ? '&cursor=' + encodeURIComponent(cursor) : ''}`,
        { headers: { Accept: 'application/json' } });
      d = await res.json();
    } catch (err) { console.error('[cron] fetch lỗi', err); break; }
    const rows = (d.data && d.data.entries) || [];
    if (!rows.length) break;
    for (const e of rows) {
      scanned++;
      const label = inboxChannelLabel(e);
      if (!label || updated >= MAX_UPDATES) continue;
      try {
        const r = await fetch(`${BASE}?api_key=${key}`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ record: { id: e.id, dien_giai_nguon_mkt: label } }),
        });
        if (r.ok) updated++;
      } catch (err) { /* lead lỗi (trùng SĐT 422...) → bỏ qua */ }
    }
    cursor = d.data && d.data.cursor;
    if (!cursor) break;
  }
  console.log(`[cron] inbox labels: quét ${scanned}, gắn ${updated}`);
}

// === RANGE CHO AUDIO TĨNH (Workers Assets) ===
// File audio chỉ vài MB nên đọc trọn vào bộ nhớ để cắt chính xác
// (Content-Length từ ASSETS có thể vắng khi body là stream).
async function handleAssetAudioRange(request, env) {
  const full = await env.ASSETS.fetch(new Request(request.url));
  if (!full.ok) return full;

  const headers = new Headers(full.headers);
  headers.set('Accept-Ranges', 'bytes');

  const range = request.headers.get('Range');
  const m = range && /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if (!m || (m[1] === '' && m[2] === '')) {
    return new Response(full.body, { status: full.status, headers });
  }

  const buf = await full.arrayBuffer();
  const size = buf.byteLength;
  let start, end;
  if (m[1] === '') {
    // bytes=-N → N byte cuối
    start = Math.max(size - Number(m[2]), 0);
    end = size - 1;
  } else {
    start = Number(m[1]);
    end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1);
  }
  if (start > end || start >= size) {
    headers.set('Content-Range', `bytes */${size}`);
    headers.delete('Content-Length');
    return new Response(null, { status: 416, headers });
  }
  headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
  headers.set('Content-Length', String(end - start + 1));
  return new Response(buf.slice(start, end + 1), { status: 206, headers });
}

// === R2 MEDIA HANDLER ===
async function handleR2Media(request, env, url) {
  if (!env.MEDIA_BUCKET) {
    return new Response('Media storage not configured', { status: 503 });
  }

  // Strip /media/ prefix to get the R2 object key
  const key = decodeURIComponent(url.pathname.replace(/^\/media\//, ''));
  if (!key) return new Response('Not Found', { status: 404 });

  try {
    const object = await env.MEDIA_BUCKET.get(key);
    if (!object) return new Response('Not Found', { status: 404 });

    const headers = new Headers();
    object.writeHttpMetadata(headers);
    headers.set('etag', object.httpEtag);
    // Cache media files aggressively (1 year for immutable assets)
    headers.set('Cache-Control', 'public, max-age=31536000, immutable');
    headers.set('Access-Control-Allow-Origin', '*');

    // Support conditional requests (304 Not Modified)
    const ifNoneMatch = request.headers.get('If-None-Match');
    if (ifNoneMatch && ifNoneMatch === object.httpEtag) {
      return new Response(null, { status: 304, headers });
    }

    return new Response(object.body, { status: 200, headers });
  } catch (err) {
    return new Response('Error fetching media', { status: 500 });
  }
}

function normalizePhone(phone) {
  if (!phone) return '';
  let p = String(phone).replace(/[\s\-\.\(\)]/g, '');
  if (p.startsWith('+84')) p = '0' + p.slice(3);
  if (p.startsWith('84') && p.length === 11) p = '0' + p.slice(2);
  return p;
}

// Số di động VN hợp lệ: 10 số, bắt đầu 03/05/07/08/09 (sau khi đã normalize +84/84 → 0)
function isValidVnPhone(p) {
  return /^0[35789][0-9]{8}$/.test(p);
}

// Số nước khác: form gửi dạng quốc tế "+<mã><số>" (+84 đã được normalizePhone đổi về 0…).
function isValidIntlPhone(p) {
  return /^\+[1-9]\d{6,16}$/.test(p) && !p.startsWith('+84');
}
function isValidPhone(p) {
  return isValidVnPhone(p) || isValidIntlPhone(p);
}
// Dạng +84… cho GetResponse; số nước khác đã có sẵn mã.
function soQuocTe(p) {
  return p.startsWith('+') ? p : '+84' + p.slice(1);
}
// So hai số khi tìm lead trùng: CRM có thể lưu số nước ngoài không kèm dấu "+".
function khoaSoSanh(p) {
  return normalizePhone(p || '').replace(/^\+/, '');
}

function duongDanTrang(page) {
  try { return new URL(page, 'https://truongvietanh.com').pathname; } catch { return '/'; }
}

// Dấu đếm riêng (lib/nhan-form.js): form gửi trong tags; popup còn nhận ra qua funnel.
function nhanNguon(data) {
  if (data.source === NHAN_POPUP || data.funnelCode === NHAN_POPUP || data.tags.includes(NHAN_POPUP)) return NHAN_POPUP;
  if (data.funnelCode === 'tu-van-noi') return NHAN_SO;
  if (data.vaDau === NHAN_LEO) return NHAN_LEO;
  return data.tags.includes(NHAN_FORM) ? NHAN_FORM : '';
}

function resolveKhoiQuanTam(schoolLevel, grade) {
  // Try grade first (more specific), THEN fall back to schoolLevel.
  // Quiz gửi grade dạng "Mầm non · 3–4 tuổi" (không phải key trong map) → phải lùi
  // về schoolLevel ('mau-non'/'thcs'…) để cột "Khối quan tâm" vẫn được điền.
  const g = (grade || '').toLowerCase().trim();
  const s = (schoolLevel || '').toLowerCase().trim();
  return KHOI_QUAN_TAM_MAP[g] || KHOI_QUAN_TAM_MAP[s] || null;
}

// Suy ra nhãn kênh MKT từ utm_source/utm_medium để sales đọc nhanh.
// Tách NỀN TẢNG (Facebook/YouTube/TikTok...) và PHÂN BIỆT trả phí vs organic:
//   - có utm_medium cpc/paid... → "<nền tảng> Ads"  (vd "Facebook Ads")
//   - còn lại (social/post/bio)  → nền tảng organic  (vd "YouTube", "Facebook (Fanpage)")
// Chịu được tên chiến dịch lộn xộn (vd 'New-Search-VA-...-PerformanMaxCamp' → Google Ads).
function channelLabel(src, med, url) {
  const s = String(src || '').toLowerCase().trim();
  const m = String(med || '').toLowerCase().trim();
  const u = String(url || '').toLowerCase();
  const noSrc = !s || s === 'direct' || s === 'website' || s === '(direct)';

  // KHÔNG có utm_source → dựa vào click-id nền tảng tự thêm vào URL khi user click.
  if (noSrc) {
    if (/[?&](gclid|gbraid|wbraid|gclsrc)=/.test(u)) return 'Google Ads'; // gclid CHỈ có từ Google Ads
    if (/[?&]fbclid=/.test(u)) return 'Facebook';   // fbclid có ở cả ads LẪN post organic → chỉ chắc "từ Facebook"
    if (/[?&]ttclid=/.test(u)) return 'TikTok';
    return 'Organic';
  }

  const paid = /cpc|ppc|paid|cpm|display|banner|\bads?\b/.test(m);
  const clickAds = /[?&](gclid|gbraid|wbraid|gclsrc)=/.test(u);
  // Link website trên hồ sơ Google Maps (utm_source=google-maps hoặc gbp): khách tự tìm, không phải quảng cáo.
  if (/maps|\bgbp\b/.test(s) && !paid && !clickAds) return 'Google Maps';
  // Google Search / Performance Max / GDN là quảng cáo trả phí, trừ khi link tự ghi medium=organic.
  if (/google|gclid|adwords|gads|\bgg\b|gdn|pmax|performanmax|performancemax|\bsearch\b/.test(s) && (m !== 'organic' || clickAds)) return 'Google Ads';
  if (/youtube|\byt\b/.test(s))            return paid ? 'YouTube Ads'   : 'YouTube';
  if (/tiktok|\btt\b|ttclid/.test(s))      return paid ? 'TikTok Ads'    : 'TikTok';
  if (/zalo/.test(s))                      return paid ? 'Zalo Ads'      : 'Zalo';
  if (/instagram|\big\b/.test(s))          return paid ? 'Instagram Ads' : 'Instagram';
  if (/facebook|\bfb\b|meta|messenger|fanpage/.test(s)) return paid ? 'Facebook Ads' : 'Facebook Fanpage';
  if (/email|edm|newsletter/.test(s) || /email|edm/.test(m)) return 'Email';
  if (m === 'none' || m === 'lead-form' || m === 'organic' || m === 'referral') return 'Organic';
  if (paid) return 'Paid Ads';
  return src ? String(src) : 'Organic';
}

// Chuẩn hóa utm_medium về đúng CHUẨN TEAM (file build UTM của sếp), suy từ nhãn kênh:
//   paid = quảng cáo trả phí · organic = organic social (YouTube/Fanpage) · none = vào thẳng · email.
// Nhờ vậy lọc "UTM Medium = paid" bắt đúng MỌI ads (kể cả chiến dịch Google ghi lộn xộn).
function utmMediumFromChannel(ch, rawMedium) {
  const m = String(rawMedium || '').toLowerCase().trim();
  // GIỮ NGUYÊN giá trị chuẩn của team; chỉ đồng bộ cpc→paid, social→organic, lead-form→none.
  const clean = {
    paid: 'paid', cpc: 'paid', ppc: 'paid', ads: 'paid', cpm: 'paid',
    organic: 'organic', social: 'organic',
    referral: 'referral', direct: 'direct', email: 'email', edm: 'email',
    affiliate: 'affiliate', affilicate: 'affiliate', offline: 'offline',
    none: 'none', 'lead-form': 'none',
  };
  if (clean[m]) return clean[m];
  // Giá trị LỘN XỘN (tên chiến dịch Google...) → suy từ nhãn kênh
  if (/Ads$/.test(ch)) return 'paid';
  if (ch === 'Email') return 'email';
  if (ch === 'Google Maps' || ch === 'YouTube' || ch === 'Facebook Fanpage' || ch === 'Instagram' || ch === 'TikTok' || ch === 'Zalo') return 'organic';
  if (ch === 'Organic') return 'none';
  return m || 'lead-form';
}

function normalizeFormData(data) {
  return {
    step: data.step || 'full_submit',
    fullName: data.fullName || data.parent_name || '',
    email: data.email || '',
    phone: normalizePhone(data.phone || ''),
    childName: data.childName || data.child_name || '',
    schoolLevel: data.schoolLevel || data.school_level || '',
    grade: data.grade || data.childGrade || '',
    // Khu vực đang sống + nhu cầu ba mẹ tự mô tả (LP chuyển trường). Nhận cả tên khoá
    // tiếng Việt phòng khi form khác gửi kiểu khác.
    province: data.province || data.khu_vuc || '',
    note: data.note || data.ghi_chu || data.nhu_cau || '',
    source: data.source || data.funnelCode || data.funnel_code || data.page_variant || 'unknown',
    page: data.page || data.page_url || '',
    utmSource: data.utm_source || data.utmSource || '',
    utmMedium: data.utm_medium || data.utmMedium || '',
    utmCampaign: data.utm_campaign || data.utmCampaign || '',
    utmContent: data.utm_content || data.utmContent || '',
    utmTerm: data.utm_term || data.utmTerm || '',
    // "người chạy quảng cáo" — Pancake gán vào trường nguoi_chay để phân biệt lead
    // của từng người (vd van.le / nghia.pham / huong.vo03). Marketer gắn ?utm_pke_mkter=<username> vào link ads.
    pkeMkter: data.utm_pke_mkter || data.utmPkeMkter || data.pke_mkter || '',
    // Quiz funnel fields — support both camelCase and snake_case
    quizScore: parseInt(data.quizScore ?? data.quiz_score, 10) || 0,
    quizLevel: data.quizLevel || data.quiz_level || '',
    funnelCode: data.funnelCode || data.funnel_code || data.source || '',
    vaDau: data.va_dau || '',
    quizAnswers: Array.isArray(data.quizAnswers || data.quiz_answers) ? (data.quizAnswers || data.quiz_answers) : [],
    // Tag form gửi thẳng lên (vd landing lead magnet gửi ['lm04']). PHẢI chép ở đây:
    // handler chỉ đọc `data` sau khi qua hàm này, nên trước đây khối gộp
    // `if (Array.isArray(data.tags))` ở dưới là code chết — tag từ form im lặng
    // biến mất, lead vào CRM nhưng workflow lọc theo tag không bao giờ chạy.
    tags: Array.isArray(data.tags)
      ? data.tags.filter((t) => typeof t === 'string' && t.trim()).map((t) => t.trim())
      : [],
  };
}

// === QUIZ RESULT HELPERS ===
function isQuizLead(data) {
  return data.quizScore > 0 || data.funnelCode.startsWith('trai-he-');
}

function getQuizResultLabel(score) {
  if (score >= 75) return 'Tốt';
  if (score >= 50) return 'Trung bình';
  return 'Cần can thiệp';
}

function getQuizResultEmoji(score) {
  if (score >= 75) return '✅';
  if (score >= 50) return '⚠️';
  return '🔴';
}

function deriveLocation(funnelCode) {
  if (funnelCode.includes('go-vap')) return 'Gò Vấp';
  if (funnelCode.includes('binh-tan')) return 'Bình Tân';
  if (funnelCode.includes('can-giuoc')) return 'Cần Giuộc';
  if (funnelCode.includes('rach-gia')) return 'Rạch Giá';
  return '';
}

function deriveCampLevel(funnelCode) {
  if (funnelCode.includes('tieu-hoc')) return 'Tiểu học';
  if (funnelCode.includes('thcs')) return 'THCS';
  if (funnelCode.includes('thpt')) return 'THPT';
  return '';
}

// Derive level từ grade dropdown — dùng cho page chung trai-he-viet-anh
// Khi user chọn lớp, suy ra cấp tương ứng để gắn tag workflow đúng
function deriveLevelFromGrade(grade) {
  if (!grade) return '';
  const g = String(grade).toLowerCase().trim();
  // Tiểu học: 6 tuổi / lớp 1-5
  if (g === '6-tuoi' || /^lop-[1-5]$/.test(g)) return 'Tiểu học';
  // THCS: lớp 6-9
  if (/^lop-[6-9]$/.test(g)) return 'THCS';
  // THPT: lớp 10-12
  if (/^lop-1[0-2]$/.test(g)) return 'THPT';
  return '';
}

// Generate quiz result report URL (personalized link)
function getQuizReportUrl(data) {
  const params = new URLSearchParams({
    name: data.fullName,
    score: data.quizScore.toString(),
    level: data.quizLevel || getQuizResultLabel(data.quizScore),
    school: data.schoolLevel,
    loc: deriveLocation(data.funnelCode),
    funnel: data.funnelCode,
  });
  // Add per-question scores if available
  if (data.quizAnswers && Array.isArray(data.quizAnswers) && data.quizAnswers.length > 0) {
    data.quizAnswers.forEach((a, i) => params.set(`q${i+1}`, a.toString()));
  }
  return `https://truongvietanh.com/report/?${params.toString()}`;
}

// === QUIZ 16 CÂU SCHOOL READY ===
function isQuiz16Funnel(source) {
  return /^quiz-school-ready(-thaison)?$/.test(String(source || ''));
}
// Tag cơ sở có sẵn trong Pancake (không tạo được tag mới qua API).
const PANCAKE_CAMPUS_TAGS = {
  'VAGV': '622094254311433_43', 'VABT': '622094254311433_42', 'MN VAGV': '622094254311433_44',
  'Nhân Lễ': '622094254311433_45', 'Thái Sơn': '622094254311433_46', 'MGIS': '622094254311433_67',
};
function joinNote(oldNote, add) {
  return oldNote ? oldNote + '\n---\n' + add : add;
}
/**
 * Số đã có trong Pancake mà khách gửi form có dấu: ghi chú mới cần lưu (hoặc '' nếu khỏi sửa).
 * - Ô ghi chú chỉ có dấu do chính bước 1 vừa ghi: thay bằng bản đầy đủ của bước 2.
 * - Lead đã có từ trước: giữ nguyên ghi chú cũ, thêm dòng "Gửi lại…" để KHÔNG bị đếm là lead mới.
 */
function ghiDauLeadCu(cu, moi, nhan) {
  const dau = 'Nguồn form: ' + nhan;
  const guiLai = 'Gửi lại qua ' + nhan + ' (số đã có trong CRM)';
  const old = String(cu || '').replace(/\r\n/g, '\n').trim();
  const khac = String(moi || '').split('\n').filter((l) => l && l !== dau);
  let ra;
  if (old === dau) ra = [...khac, dau].join('\n');
  else if (!old || old === guiLai) ra = [...khac, guiLai].join('\n');
  else if (old.includes(nhan)) return '';
  else ra = joinNote(old, guiLai);
  return ra === old ? '' : ra;
}
async function signRecordId(id, secret) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = await crypto.subtle.sign('HMAC', key, enc.encode('quiz16:' + id));
  return [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
async function findLeadByPhone(phone, apiKey) {
  const filter = JSON.stringify({ fields: [{ field_name: 'phone_number', type: '$enter_value', value: phone }] });
  const res = await fetch(
    `https://crm.pancake.vn/api/workspaces/${PANCAKE_WORKSPACE_ID}/lead/records?api_key=${apiKey}&filter=${encodeURIComponent(filter)}`,
    { headers: { 'Accept': 'application/json', 'User-Agent': 'TruongVietAnh-LeadForm/1.0' } }
  );
  const json = await res.json();
  // Luôn tự khớp lại số: không bao giờ ghi vào hồ sơ của phụ huynh khác.
  return (json?.data?.entries || []).find((e) => {
    const ph = Array.isArray(e.phone_number) ? e.phone_number : [e.phone_number];
    return ph.some((p) => khoaSoSanh(p) === khoaSoSanh(phone));
  }) || null;
}
async function handleQuizChoice(raw, env) {
  const apiKey = env.PANCAKE_API_KEY || '';
  const data = normalizeFormData(raw);
  const choice = String(raw.choice || '').slice(0, 80);
  if (!apiKey || !isQuiz16Funnel(data.source) || !isValidVnPhone(data.phone) || !choice) {
    return jsonResponse({ success: false, error: 'Invalid request' }, 400);
  }
  const line = 'Đã chọn sau khi xem kết quả: ' + choice;
  let patch = null;
  const ref = raw.ref || {};
  if (ref.id && ref.sig && ref.sig === await signRecordId(String(ref.id), apiKey)) {
    patch = { id: ref.id, mo_ta_khach_hang: joinNote(String(data.note).slice(0, 4000), line) };
  } else {
    const hit = await findLeadByPhone(data.phone, apiKey);
    if (hit) patch = { id: hit.id, mo_ta_khach_hang: joinNote(hit.mo_ta_khach_hang, line) };
  }
  let ok = false;
  if (patch) {
    const res = await fetch(`https://crm.pancake.vn/api/workspaces/${PANCAKE_WORKSPACE_ID}/lead/records?api_key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'User-Agent': 'TruongVietAnh-LeadForm/1.0' },
      body: JSON.stringify({ record: patch }),
    });
    ok = res.ok;
  }
  // Báo Zalo cho tư vấn viên dù CRM cập nhật được hay không.
  await sendZaloNotification({ ...data, note: line }, env).catch(() => {});
  if (!ok) return jsonResponse({ success: false, error: 'CRM update failed' }, 502);
  return jsonResponse({ success: true, results: { pancake: { status: 200, id: patch.id } } });
}

async function handleLeadSubmission(request, env) {
  try {
    const rawData = await request.json();

    // Quiz 16 câu: phụ huynh bấm lựa chọn A/B sau khi đã để lại thông tin → chỉ bổ sung vào
    // lead cũ, không tạo lead mới, không gửi GHL.
    if (rawData.step === 'quiz_choice') return handleQuizChoice(rawData, env);

    // Bẫy bot (19/12/2026): form có ô ẩn mà người thật không thấy. Có chữ trong đó là bot: trả 'thành công'
    // để bot không thử cách khác, nhưng không chuyển lead đi đâu.
    if (typeof rawData.hp === 'string' && rawData.hp.trim()) {
      console.warn('[lead] bỏ lead bot (ô bẫy có chữ), nguồn ' + (rawData.source || ''));
      await ghiNhatKyLead(env, request, rawData, 'bot', 'bay_an');
      return jsonResponse({ success: true });
    }

    // Cần ít nhất 1 cách liên hệ. Lead từ quiz chỉ có SĐT (không email) → vẫn nhận.
    if (!rawData.email && !rawData.phone) {
      return jsonResponse({ success: false, error: 'Email or phone is required' }, 400);
    }

    // API keys đọc từ Cloudflare secrets (wrangler secret put GHL_API_KEY / PANCAKE_API_KEY).
    // KHÔNG hard-code key vào file này — repo nằm trên GitHub.
    const ghlApiKey = env.GHL_API_KEY || '';
    const pancakeApiKey = env.PANCAKE_API_KEY || '';
    if (!ghlApiKey || !pancakeApiKey) {
      console.error('[lead] Thiếu secret GHL_API_KEY / PANCAKE_API_KEY — kiểm tra wrangler secret list');
    }

    const data = normalizeFormData(rawData);
    data.nhan = nhanNguon(data);
    if (data.nhan && !data.tags.includes(data.nhan)) data.tags.push(data.nhan); // vào tags GHL
    // Lead popup mang thêm thẻ của popup cũ để luồng tự động đang chạy không bị đứt.
    if (data.nhan === NHAN_POPUP && !data.tags.includes(THE_POPUP_CU)) data.tags.push(THE_POPUP_CU);
    // Khách đã đồng ý cookie: thêm nguồn đã nhớ và hành trình. Lỗi ở đây không được làm rơi lead.
    try { boSungLead(data, request.headers.get('Cookie')); } catch (err) { console.warn('[lead] cookie khách: ' + err.message); }

    // Chặn SĐT sai định dạng (di động VN, hoặc số quốc tế "+mã…") ngay tại cổng — tránh đổ rác vào CRM.
    // Có email thì vẫn nhận lead (bỏ số rác); chỉ có SĐT mà sai → trả 400 để form báo người dùng.
    // Số đúng dạng nhưng ảo (0900000000, 0912345678, 0909090909…) cũng xử lý y như số sai dạng.
    const soLoi = !data.phone ? '' : !isValidPhone(data.phone) ? 'sai_dang' : soAo(data.phone);
    if (soLoi) {
      // Email tự dựng "<số>@no-email…" của form không hỏi email thì không phải cách liên hệ: không cứu được lead.
      const coEmailThat = !!rawData.email && !emailTuDung(rawData.email);
      if (coEmailThat) {
        data.phone = '';
      } else {
        const ao = soLoi !== 'sai_dang';
        await ghiNhatKyLead(env, request, rawData, ao ? 'so_ao' : 'so_sai', ao ? soLoi : '');
        return jsonResponse(
          {
            success: false,
            error: ao
              ? 'Số điện thoại chưa đúng. Anh/chị vui lòng nhập số đang dùng để nhà trường gọi lại.'
              : 'Số điện thoại không hợp lệ. Vui lòng nhập số di động Việt Nam 10 số, bắt đầu bằng 03/05/07/08/09.',
            code: ao ? 'so_ao' : 'so_sai',
            field: 'phone',
          },
          400
        );
      }
    }

    // Lọc rác, chặn gửi dồn dập, nhận ra lần gửi trùng (src/lib/loc-lead.js). Kho hỏng thì lead đi như cũ.
    const xet = await xetLead({ raw: rawData, data, request, env });
    if (xet.traLoi) return jsonResponse(xet.traLoi.body, xet.traLoi.status);
    // Lần gửi trùng: vẫn lo phần của phụ huynh (email tài liệu, thẻ GHL, GetResponse) nhưng KHÔNG đẩy
    // Pancake, không báo tư vấn viên, không tạo cơ hội mới.
    const chiKhach = xet.chiKhach;
    // GHL chỉ nhận lead ở lần gửi đủ (bước 1 của form hai bước không đi GHL), nên bước 2 dù không kể thêm gì
    // vẫn là lần đầu GHL thấy người này: vẫn ghi trạng thái, ghi chú và tạo cơ hội.
    const ghlMoi = !chiKhach || xet.taoCoHoi;
    data.lapLai = xet.lapLai;   // lời báo ghi "bổ sung thông tin" thay vì "lead mới"
    data.tenKhac = xet.tenKhac; // số này đã có trong CRM dưới tên khác

    const results = { ghl: null, pancake: null };
    // Trang học thử Mầm non + /school-tour KHÔNG đi GHL (anh Dương chốt 27/09/2026):
    // lead → Pancake + Zalo alert; luồng email chuyển sang GetResponse.
    const skipGhl = isGetResponseFunnel(data.source);
    // PHẢI khai báo trước mọi chỗ dùng: khai báo muộn (const) làm MỌI lần gửi form ném
    // ReferenceError → trả 400, lead không vào CRM (lỗi có từ commit afeb3e9a).
    const isPhonePartial = data.step === 'partial_capture' && !!data.phone && !!data.fullName;

    if (data.step !== 'partial_capture' || isPhonePartial) {
      // === GoHighLevel: Upsert Contact ===
      if (skipGhl || isPhonePartial) {
        results.ghl = { skipped: true, reason: isPhonePartial ? 'phone_partial' : 'getresponse_funnel' };
      } else try {
        const tags = ['website-lead'];
        if (data.schoolLevel) tags.push(data.schoolLevel);
        if (data.grade) tags.push(data.grade);
        if (data.source) tags.push(data.source);

        // Warm sales page tags
        if (data.source && data.source.includes('trai-he-') && !isQuizLead(data)) {
          tags.push('warm_sales_page');
          tags.push('lead_nong');
          // Page riêng cấp: tag level (1 tag duy nhất)
          // Page chung trai-he-viet-anh: master tag 'trai-he-2026' + level tag từ grade
          //   → workflow chung gửi brochure tổng + workflow cấp gửi chuỗi nuôi dưỡng
          const campLvl = deriveCampLevel(data.source);
          if (campLvl) {
            tags.push(`trai-he-${campLvl.toLowerCase()}`);
            const cl = campLvl.toLowerCase();
            if (cl === 'tiểu học') tags.push('trai-he-2026-tieu-hoc');
            else if (cl === 'thcs') tags.push('trai-he-2026-thcs');
            else if (cl === 'thpt') tags.push('trai-he-2026-thpt');
          } else {
            // Page chung trai-he-viet-anh — TÁCH HOÀN TOÀN khỏi level workflow riêng cấp
            // Dùng tag prefix 'chung-*' để workflow toan-he-thong filter, KHÔNG dính level workflow
            tags.push('trai-he-2026');
            tags.push('trai-he-2026-toan-he-thong');
            const lvlFromGrade = deriveLevelFromGrade(data.grade);
            if (lvlFromGrade) {
              const cl = lvlFromGrade.toLowerCase();
              if (cl === 'tiểu học') tags.push('chung-tieu-hoc');
              else if (cl === 'thcs') tags.push('chung-thcs');
              else if (cl === 'thpt') tags.push('chung-thpt');
            }
          }
          const loc = deriveLocation(data.source);
          if (loc) tags.push(`cs-${loc.toLowerCase().replace(/\s+/g, '-')}`);
        }

        // Squeeze-specific tags (dùng làm GHL workflow trigger)
        if (data.source === 'squeeze-reading-challenge') {
          tags.push('reading-challenge-30-ngay');
          tags.push('squeeze-tieu-hoc');
        }
        if (data.source === 'squeeze-checklist-mam-non') {
          tags.push('checklist-mam-non-2026');
          tags.push('squeeze-mam-non');
        }
        if (data.source === 'squeeze-checklist-tieu-hoc') {
          tags.push('chon-truong-tieu-hoc');   // → GHL workflow trigger
          tags.push('checklist-tieu-hoc-2026');
          tags.push('squeeze-tieu-hoc');
        }
        if (data.source === 'squeeze-checklist-cap3') {
          tags.push('chon-truong-cap3');       // → GHL workflow trigger (checklist thăm trường cấp 3 / lớp 10)
          tags.push('checklist-cap3-2026');
          tags.push('squeeze-thpt');
        }
        if (data.source === 'squeeze-checklist') {
          tags.push('checklist-chon-truong-2026');
        }
        // Tags from form data (e.g. checklist-mam-non.html passes tags array)
        if (Array.isArray(data.tags)) {
          data.tags.forEach(t => { if(t && !tags.includes(t)) tags.push(t); });
        }

        if (data.source === 'squeeze-50-truong-ielts') tags.push('ielts-tuyen-sinh-dh');
        if (data.source === 'squeeze-cam-nang-thpt') tags.push('cam-nang-chon-thpt');
        if (data.source === 'squeeze-ky-nang-lop1') tags.push('checklist-ky-nang-lop1');
        if (data.source === 'squeeze-du-hoc-lop10') tags.push('du-hoc-lop10-chuan-bi');
        if (data.source === 'squeeze-chuyen-truong-lop6') tags.push('chuyen-truong-lop6-2026');
        if (data.source === 'squeeze-conversation-cards') tags.push('conversation-cards-song-ngu');
        if (data.source === 'squeeze-ebook-9-linh-vuc') tags.push('ebook-9-linh-vuc-mam-non');
        if (data.source === 'squeeze-giai-doan-vang') tags.push('giai-doan-vang-ngon-ngu');
        if (data.source === 'squeeze-dang-ky-lop1') tags.push('dang-ky-vao-lop1-2026');
        if (data.source === 'squeeze-lo-trinh-ielts-thcs') tags.push('lo-trinh-ielts-thcs');
        if (data.source === 'squeeze-lo-trinh-tieng-anh') tags.push('lo-trinh-tieng-anh-tieu-hoc');
        if (data.source === 'squeeze-oxford-cambridge-ib') tags.push('oxford-cambridge-ib-so-sanh');
        if (data.source === 'squeeze-phuong-phap-teen') tags.push('phuong-phap-hoc-teen');
        if (data.source === 'squeeze-quiz-phuong-phap') tags.push('quiz-phuong-phap-giao-duc');
        if (data.source === 'squeeze-so-sanh-chi-phi') tags.push('so-sanh-chi-phi-truong');
        if (data.source === 'squeeze-so-sanh-thcs') tags.push('so-sanh-truong-thcs');
        // Master tag cho funnel Ebook Cẩm Nang Tuyển Sinh Lớp 10 — trigger workflow LM-ebook-cam-nang-tuyen-sinh-lop-10 trong GHL
        if (data.source === 'squeeze-ebook-tuyen-sinh-lop-10') {
          tags.push('ebook-cam-nang-tuyen-sinh-lop-10');
          tags.push('squeeze-thpt');
        }

        // Lead magnet "7 câu hỏi khiến con kể chuyện trường lớp" (/7-cau-hoi-ke-chuyen-truong-lop).
        // Tag này LÀ trigger của workflow GHL gửi PDF cho ba mẹ — phải khớp CHÍNH XÁC
        // với filter đặt trong GHL, sai một dấu gạch là lead vào CRM nhưng email không
        // bao giờ chạy. Đối tượng trải từ tiểu học tới THCS nên KHÔNG gắn tag cấp học;
        // cấp học (nếu ba mẹ có chọn lớp ở bước 2) đã vào tags qua data.schoolLevel.
        if (data.source === 'squeeze-7-cau-hoi-ke-chuyen') {
          tags.push('7-cau-hoi-ke-chuyen-truong-lop');
        }

        // Lead magnet "Bảng tính chi phí 12 năm" (/chi-phi-that-12-nam).
        // Cũng là trigger của workflow GHL gửi PDF — phải khớp CHÍNH XÁC với filter
        // bên GHL. Đối tượng là ba mẹ đang so sánh trường nên trải khắp các cấp,
        // KHÔNG gắn tag cấp học; lớp cụ thể (nếu ba mẹ chọn ở bước 2) đã vào tags
        // qua data.schoolLevel.
        if (data.source === 'squeeze-chi-phi-that-12-nam') {
          tags.push('bang-tinh-chi-phi-12-nam');
        }

        // Lead magnet "12 câu nên hỏi trong buổi họp phụ huynh" (/12-cau-hoi-hop-phu-huynh).
        // Tag = trigger của workflow GHL gửi PDF — phải khớp CHÍNH XÁC filter bên GHL.
        // Bảng in soạn cho phụ huynh mọi trường, mọi cấp → KHÔNG gắn tag cấp học; lớp
        // cụ thể (nếu ba mẹ chọn ở bước 2) đã vào tags qua data.schoolLevel.
        if (data.source === 'squeeze-12-cau-hoi-hop-phu-huynh') {
          tags.push('12-cau-hoi-hop-phu-huynh');
        }

        // Lead từ app trắc nghiệm "Bản đồ phát triển của con" (/quiz).
        //   quiz-blog        → CTA quà tặng giữa bài blog
        //   quiz-vietanh-*   → vào /quiz trực tiếp, không có ?src
        //   *-pillar         → 4 trang pillar cấp học (mam-non/tieu-hoc/thcs/thpt)
        // Quiz chỉ thu SỐ ZALO, không thu email → nhóm này không bao giờ nhận email
        // từ worker; báo cáo gửi qua Zalo do n8n lo. Tag ở đây là để GHL trigger đúng
        // chuỗi nuôi dưỡng thay vì rơi vào workflow mặc định (Checklist Chọn Trường).
        // Ebook "Lộ trình giáo dục con 0–18 tuổi" — form giữa bài blog.
        // Tag này LÀ trigger của workflow GHL gửi ebook (Contact tag → Tag added).
        // Tên phải khớp CHÍNH XÁC với filter đã đặt trong workflow; sai một ký tự
        // hoặc một dấu gạch là lead vào GHL nhưng chuỗi email không bao giờ chạy.
        // Lưu ý: khối này chỉ chạy khi step !== 'partial_capture', nên phụ huynh
        // mới nhập email ở bước 1 rồi bỏ dở sẽ KHÔNG được gắn tag và không nhận ebook.
        if (data.source === 'blog-inline-subscribe') {
          tags.push('lo-trinh-giao-duc-con-tu-0-18');
        }

        //   ebook-0-18      → link trong ebook "Lộ trình giáo dục con 0–18 tuổi" (PDF)
        {
          const qs = data.source || data.funnelCode || '';
          if (qs === 'quiz-blog' || qs === 'ebook-0-18'
              || qs.startsWith('quiz-vietanh') || qs.endsWith('-pillar')) {
            tags.push('quiz-ban-do-phat-trien');
            if (qs === 'quiz-blog') tags.push('quiz-tu-blog');
            if (qs === 'ebook-0-18') tags.push('quiz-tu-ebook');
          }
        }

        // Chuỗi nuôi dưỡng chung 435 ngày — kết nối TẤT CẢ squeeze page vào 1 workflow
        const SQUEEZE_SOURCES = [
          'squeeze-checklist-mam-non', 'squeeze-giai-doan-vang', 'squeeze-ebook-9-linh-vuc',
          'squeeze-quiz-phuong-phap', 'squeeze-lo-trinh-tieng-anh', 'squeeze-so-sanh-chi-phi',
          'squeeze-dang-ky-lop1', 'squeeze-reading-challenge', 'squeeze-ky-nang-lop1',
          'squeeze-chuyen-truong-lop6', 'squeeze-lo-trinh-ielts-thcs', 'squeeze-phuong-phap-teen',
          'squeeze-so-sanh-thcs', 'squeeze-cam-nang-thpt', 'squeeze-du-hoc-lop10',
          'squeeze-50-truong-ielts', 'squeeze-oxford-cambridge-ib', 'squeeze-conversation-cards',
          'squeeze-checklist', 'squeeze-checklist-tieu-hoc',
          'squeeze-ebook-tuyen-sinh-lop-10',
        ];
        if (data.source && SQUEEZE_SOURCES.includes(data.source)) {
          tags.push('nurture-435-ngay');
        }

        // Quiz-specific tags
        if (isQuizLead(data)) {
          tags.push('quiz-lead');
          tags.push(`quiz-${getQuizResultLabel(data.quizScore).toLowerCase().replace(/\s+/g, '-')}`);
          const loc = deriveLocation(data.funnelCode);
          if (loc) tags.push(`cs-${loc.toLowerCase().replace(/\s+/g, '-')}`);
          const campLvl = deriveCampLevel(data.funnelCode);
          if (campLvl) tags.push(`trai-he-${campLvl.toLowerCase()}`);
        }

        // Split Vietnamese full name: "Nguyen Van An" → firstName="An", lastName="Nguyen Van"
        const nameParts = (data.fullName || '').trim().split(/\s+/);
        const ghlFirstName = nameParts.length > 1 ? nameParts[nameParts.length - 1] : nameParts[0] || '';
        const ghlLastName = nameParts.length > 1 ? nameParts.slice(0, -1).join(' ') : '';

        const ghlBody = {
          locationId: GHL_LOCATION_ID,
          firstName: ghlFirstName,
          lastName: ghlLastName,
          name: data.fullName,
          email: data.email || undefined,
          phone: data.phone,
          source: `Website - ${data.source}`,
          tags,
        };

        // Custom fields for all trai-he leads
        ghlBody.customFields = ghlBody.customFields || [];

        // Location + level for all camp leads
        const loc = deriveLocation(data.funnelCode || data.source);
        const campLvl = deriveCampLevel(data.funnelCode || data.source);
        if (loc) ghlBody.customFields.push({ id: 'z1ephcXkEvcNWtyBjiWp', field_value: loc });
        if (campLvl) ghlBody.customFields.push({ id: 'wDAaUCcIklmwhODgCeC6', field_value: campLvl });

        // Nguon traffic
        if (data.source) ghlBody.customFields.push({ id: 'vkzg6XE4djR10VyGb2H8', field_value: data.source });

        // Child name / grade
        if (data.childName) ghlBody.customFields.push({ id: 'OcylouF8wHIZPJkoMpj6', field_value: data.childName });
        if (data.grade) ghlBody.customFields.push({ id: 'cvoJJ9T82wbLJY6Pr70p', field_value: data.grade });

        // Trang thai. Lần gửi trùng thì để yên: tư vấn viên có thể đã chuyển lead sang bước khác.
        if (ghlMoi) ghlBody.customFields.push({ id: '3U5RWUZqGGoZP0PaMzNS', field_value: 'New_Lead' });

        // Quiz-specific fields
        if (isQuizLead(data)) {
          ghlBody.customFields.push(
            { id: 'EoYde4vUysFckhpYeu1V', field_value: data.quizScore.toString() },
            { id: '4pJj3NJZhiaiCAvI3dhd', field_value: data.quizLevel || getQuizResultLabel(data.quizScore) },
            { id: 'ufyzDQCInYMAotvxCj12', field_value: getQuizReportUrl(data) }  // Báo cáo URL
          );
        }

        const ghlRes = await fetch('https://services.leadconnectorhq.com/contacts/upsert', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${ghlApiKey}`,
            'Version': '2021-07-28',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(ghlBody),
        });

        const ghlData = await ghlRes.json();
        const contactId = ghlData?.contact?.id || null;
        // Trả cả danh sách tag về cho người gọi: curl /api/lead rồi đọc results.ghl.tags
        // là kiểm được tag có tới GHL hay không mà không phải mở CRM.
        results.ghl = { status: ghlRes.status, contactId, tags };

        // GHL không có custom field cho "khu vực"/"nhu cầu" → ghi thành Note gắn vào liên hệ.
        // try/catch RIÊNG: note hỏng thì lead vẫn nguyên vẹn, không đụng tới kết quả upsert.
        if (contactId && ghlMoi && (data.province || data.note || data.hanhTrinh)) {
          try {
            const lines = [];
            if (data.province) lines.push('Khu vực: ' + data.province);
            if (data.note) lines.push('Nhu cầu: ' + data.note);
            if (data.hanhTrinh) lines.push(data.hanhTrinh);
            const noteRes = await fetch(`https://services.leadconnectorhq.com/contacts/${contactId}/notes`, {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${ghlApiKey}`,
                'Version': '2021-07-28',
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({ body: lines.join('\n') }),
            });
            results.ghlNote = { status: noteRes.status };
          } catch (err) {
            results.ghlNote = { error: err.message };
          }
        }
        // Opportunity creation handled later via createQuizOpportunity()
        // for both quiz + sales page trai-he leads (isQuizLead=true for all trai-he)
      } catch (err) {
        results.ghl = { error: err.message };
      }

      // === Pancake CRM: Create Lead ===
      // Pancake bắt buộc SĐT. Form chỉ thu email (newsletter blog) không có SĐT
      // → bỏ qua Pancake, chỉ vào GHL. Mọi form có SĐT đều vào cả 2 CRM.
      if (!data.phone) {
        results.pancake = { skipped: true, reason: 'no_phone', note: 'Email-only lead → GHL only' };
      } else if (chiKhach) {
        // KHÔNG dùng `skipped`: trang quiz 16 câu coi pancake.skipped là gửi hỏng và báo lỗi cho phụ huynh.
        results.pancake = { status: 200, duplicate: true, trung: true, note: 'Cùng số, cùng tên, không có thông tin mới → không đẩy lại' };
      } else try {
        const mktChannel = data.kenhDaNho || channelLabel(data.utmSource, data.utmMedium, data.page);
        const record = {
          // Pancake bắt buộc có Tên. Form chỉ thu email/SĐT (popup exit-intent,
          // blog subscribe) không có tên → fallback để lead vẫn vào CRM, không bị 422.
          name: data.fullName || data.phone || data.email || 'Lead Web (chưa rõ tên)',
          email: data.email,
          phone_number: data.phone,
          utm_source: data.utmSource || 'website',
          utm_medium: utmMediumFromChannel(mktChannel, data.utmMedium),
          // Giữ tên chiến dịch marketer đặt (file build UTM); nếu link không có thì dùng funnel trang.
          // Popup: không lấy tên funnel điền thay utm_campaign (utm_* là của người chạy quảng cáo).
          utm_campaign: data.utmCampaign || (data.source === NHAN_POPUP ? '' : data.source) || '',
        };
        if (data.utmContent) record.utm_content = data.utmContent;
        if (data.utmTerm) record.utm_term = data.utmTerm;
        // Người chạy quảng cáo → filter theo từng người trong Pancake
        if (data.pkeMkter) record.nguoi_chay = data.pkeMkter;

        // Map schoolLevel/grade to Pancake dropdown UUID
        const khoiId = resolveKhoiQuanTam(data.schoolLevel, data.grade);
        if (khoiId) {
          record.khoi_quan_tam = khoiId;
        }

        // KHÔNG set "Người phụ trách" (owner) — để rule tự phân SO của Pancake xử lý.
        // Ghi nguồn vào trường "Nguồn Khách Hàng" để nhận diện lead web.
        // LƯU Ý: nguon_khach_hang_omi là DROPDOWN — chỉ nhận option có sẵn ('website').
        // Giá trị tự ghép kiểu "Website - <funnel>" KHÔNG phải option hợp lệ → Pancake
        // trả 422 và lead bị loại. Funnel/campaign đã được lưu riêng ở utm_campaign.
        record.nguon_khach_hang_omi = 'website';

        // Khu vực + nhu cầu/ghi chú (cơ sở, ngày muốn đến...) → mo_ta_khach_hang (TEXT tự do,
        // đã xác minh lưu được 27/09/2026). Pancake v2 LẶNG LẼ BỎ key không tồn tại
        // (khu_vuc/ghi_chu gửi kèm bên dưới không lưu) nên đây là chỗ duy nhất sales đọc được.
        {
          const lines = [];
          if (data.note) lines.push(data.note);
          if (data.province) lines.push('Khu vực: ' + data.province);
          // Bước 1 chỉ có tên + SĐT thì CHƯA ghi: ô này có chữ rồi thì ghi chú ở bước 2 không vá vào được nữa.
          if (data.hanhTrinh && !isPhonePartial) lines.push(data.hanhTrinh);
          // Pancake không tạo được tag mới qua API nên dấu nguồn nằm trong ghi chú, ghi ngay từ bước 1.
          if (data.nhan) lines.push('Nguồn form: ' + data.nhan);
          if (lines.length) record.mo_ta_khach_hang = lines.join('\n');
        }

        // "Diễn giải nguồn MKT" (dien_giai_nguon_mkt) là TEXT tự do → ghi funnel/landing
        // page + nhãn kênh trong ngoặc để sales đọc nhanh, vd:
        //   "lop10-noitru (Google Ads)" · "squeeze-hoc-phi (Facebook Ads)" · "tieu-hoc-pillar (Organic)"
        let dienGiai = '';
        if (data.source) {
          dienGiai = data.source + ' (' + mktChannel + ')' +
            (data.pkeMkter ? ' · ' + data.pkeMkter : '');
          record.dien_giai_nguon_mkt = dienGiai + (data.nhan ? ' · ' + duongDanTrang(data.page) + ' · ' + data.nhan : '');
        }

        const isQuiz16 = isQuiz16Funnel(data.source);
        const campusTag = isQuiz16 ? PANCAKE_CAMPUS_TAGS[rawData.co_so_ma] : null;
        if (campusTag) record.pancake_tag = [campusTag];

        const postPancake = (rec) => fetch(
          `https://crm.pancake.vn/api/workspaces/${PANCAKE_WORKSPACE_ID}/lead/records?api_key=${pancakeApiKey}`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'User-Agent': 'TruongVietAnh-LeadForm/1.0',
              'Accept': 'application/json',
            },
            body: JSON.stringify({ record: rec }),
          }
        );

        // Khu vực + nhu cầu là field ba mẹ tự điền. Workspace Pancake CHƯA chắc có sẵn hai
        // field này — gửi kèm mà không có thì Pancake trả lỗi và LOẠI CẢ LEAD. Nên gửi thử bản
        // CÓ kèm trước, hỏng thì tự gửi lại bản gốc. Xấu nhất = đúng như trước khi có đoạn này.
        const extra = {};
        if (data.province) extra.khu_vuc = data.province;
        if (data.note) extra.ghi_chu = data.note;
        const hasExtra = Object.keys(extra).length > 0;

        let pancakeRes = await postPancake(hasExtra ? { ...record, ...extra } : record);
        let pancakeText = await pancakeRes.text();
        if (hasExtra && !pancakeRes.ok && !/already exists/i.test(pancakeText)) {
          console.warn('[lead] Pancake từ chối field phụ (khu_vuc/ghi_chu) — gửi lại bản không kèm: ' + pancakeText.substring(0, 200));
          results.pancakeExtraDropped = true;
          pancakeRes = await postPancake(record);
          pancakeText = await pancakeRes.text();
        }
        // nguoi_chay là DROPDOWN — chỉ nhận username đã có trong workspace. Nếu marketer
        // gắn utm_pke_mkter chưa được thêm vào Pancake (hoặc gõ sai), Pancake trả
        // 422 "Value X not found" và LOẠI CẢ LEAD. → Bỏ nguoi_chay rồi thử lại để lead
        // vẫn vào CRM; tên người chạy vẫn được giữ trong dien_giai_nguon_mkt (text tự do).
        if (pancakeRes.status === 422 && /not found/i.test(pancakeText) && record.nguoi_chay) {
          console.warn(`[lead] Pancake từ chối nguoi_chay="${record.nguoi_chay}" (không có trong dropdown) — thử lại không kèm nguoi_chay`);
          delete record.nguoi_chay;
          pancakeRes = await postPancake(record);
          pancakeText = await pancakeRes.text();
        }
        try {
          const pancakeData = JSON.parse(pancakeText);
          if (pancakeRes.status >= 200 && pancakeRes.status < 300) {
            results.pancake = { status: pancakeRes.status, id: pancakeData?.data?.id || null };
            // ref = id đã ký: bước chọn A/B dùng nó để cập nhật đúng bản ghi vừa tạo.
            if (isQuiz16 && results.pancake.id) {
              results.pancake.ref = { id: results.pancake.id, sig: await signRecordId(results.pancake.id, pancakeApiKey) };
            }
          } else if (pancakeRes.status === 422 && /already exists/i.test(pancakeText) && data.phone) {
            // SĐT đã có trong CRM. Pancake KHÔNG tự cập nhật bản ghi cũ: nó trả 422 và bỏ
            // nguyên payload. Form phoneFirst tạo lead ngay bước 1 (tên + SĐT), nên nếu
            // dừng ở đây thì MỌI thứ ba mẹ điền tiếp ở bước 2 — email, khối lớp, ghi chú —
            // rơi mất vĩnh viễn: sales chỉ thấy lead trống. → tra lead cũ rồi VÁ Ô TRỐNG.
            try {
              const lookupRes = await fetch(
                `https://crm.pancake.vn/api/workspaces/${PANCAKE_WORKSPACE_ID}/lead/records?api_key=${pancakeApiKey}&phone_number=${encodeURIComponent(data.phone)}`,
                { headers: { 'Accept': 'application/json', 'User-Agent': 'TruongVietAnh-LeadForm/1.0' } }
              );
              const lookupData = await lookupRes.json();
              const entries = lookupData?.data?.entries || [];
              // Lookup này KHÔNG lọc chắc theo phone_number (đã gặp: trả về lead của NGƯỜI
              // KHÁC) → tự khớp lại số. Không khớp được thì KHÔNG vá, để không ghi đè lên
              // hồ sơ của một phụ huynh khác.
              const want = normalizePhone(data.phone);
              let existing = entries.find((e) => {
                const ph = Array.isArray(e.phone_number) ? e.phone_number : [e.phone_number];
                return ph.some((p) => khoaSoSanh(p) === khoaSoSanh(want));
              }) || null;
              // Lead có dấu nguồn, hoặc cùng số khác tên: tra thêm bằng filter để dấu và tên mới không bị rơi.
              if (!existing && (data.nhan || data.tenKhac) && !isQuiz16) existing = await findLeadByPhone(want, pancakeApiKey);
              results.pancake = {
                status: 200,
                id: existing?.id || null,
                duplicate: true,
                note: existing
                  ? 'Phone already in CRM — existing lead found'
                  : 'Phone already in CRM (lookup không khớp được số → không vá)',
              };

              if (isQuiz16) {
                // Tra lại bằng filter (tra theo phone_number ở trên không lọc chắc).
                const hit = await findLeadByPhone(want, pancakeApiKey);
                if (!hit) throw new Error('quiz16: không tìm được lead cũ để ghi kết quả');
                const patch = { id: hit.id, mo_ta_khach_hang: joinNote(hit.mo_ta_khach_hang, record.mo_ta_khach_hang) };
                if (campusTag && !(hit.pancake_tag || []).length) patch.pancake_tag = [campusTag];
                const upRes = await postPancake(patch);
                if (!upRes.ok) throw new Error('quiz16: Pancake không cập nhật được lead cũ');
                results.pancake = { status: 200, id: hit.id, duplicate: true, updated: Object.keys(patch).filter((k) => k !== 'id') };
              } else if (existing && existing.id) {
                // CHỈ điền ô đang trống. Không ghi đè dữ liệu lead/sales đã có.
                // utm_source chỉ vá khi link có UTM thật — tránh dán 'website' (giá trị
                // fallback) lên lead Messenger/Zalo do Pancake kéo về trước đó.
                const fillable = {
                  email: record.email,
                  khoi_quan_tam: record.khoi_quan_tam,
                  mo_ta_khach_hang: record.mo_ta_khach_hang,
                  // Lead đã có từ trước: không gắn dấu vào ô nguồn, tránh tính nhầm là lead mới.
                  dien_giai_nguon_mkt: dienGiai,
                  utm_source: data.utmSource ? record.utm_source : '',
                  utm_medium: data.utmSource ? record.utm_medium : '',
                  utm_campaign: data.utmCampaign || '',
                  utm_content: record.utm_content,
                  utm_term: record.utm_term,
                };
                // Cùng số nhưng tên khác lần đầu: Pancake chỉ giữ MỘT hồ sơ cho mỗi số, không tạo được hồ sơ
                // thứ hai, nên tên mới được ghi thêm một dòng "Cùng số, tên khác: …" vào ghi chú của hồ sơ
                // đang có (không sửa tên cũ). Các dòng đó do worker tự thêm, không phải ghi chú của sales:
                // tách ra trước, xét ô ghi chú như thể chưa có chúng, rồi ghép lại ở cuối.
                const DAU_TEN = 'Cùng số, tên khác: ';
                const dongGhiChu = String(existing.mo_ta_khach_hang || '').replace(/\r\n/g, '\n').split('\n');
                const dongTen = dongGhiChu.filter((l) => l.startsWith(DAU_TEN));
                const cu = dongTen.length
                  ? { ...existing, mo_ta_khach_hang: dongGhiChu.filter((l) => !l.startsWith(DAU_TEN)).join('\n').trim() }
                  : existing;
                const patch = {};
                for (const k of Object.keys(fillable)) {
                  const v = fillable[k];
                  if (!v) continue;
                  const cur = cu[k];
                  const isEmpty = cur === null || cur === undefined || cur === '' ||
                    (Array.isArray(cur) && cur.length === 0);
                  if (isEmpty) patch[k] = v;
                }
                if (data.nhan) {
                  const note = ghiDauLeadCu(cu.mo_ta_khach_hang, record.mo_ta_khach_hang, data.nhan);
                  if (note) patch.mo_ta_khach_hang = note;
                  else delete patch.mo_ta_khach_hang;
                }
                const themTen = !!(data.tenKhac && data.fullName) && !dongTen.includes(DAU_TEN + data.fullName);
                if (themTen) dongTen.push(DAU_TEN + data.fullName);
                if (dongTen.length && (themTen || patch.mo_ta_khach_hang !== undefined)) {
                  const nen = patch.mo_ta_khach_hang !== undefined ? patch.mo_ta_khach_hang : String(cu.mo_ta_khach_hang || '');
                  patch.mo_ta_khach_hang = [nen, ...dongTen].filter(Boolean).join('\n');
                }
                if (Object.keys(patch).length) {
                  const upRes = await postPancake({ id: existing.id, ...patch });
                  if (upRes.ok) {
                    results.pancake.updated = Object.keys(patch);
                  } else {
                    const upText = await upRes.text();
                    results.pancake.updateError = upText.substring(0, 200);
                    console.warn('[lead] Pancake không vá được lead trùng SĐT: ' + upText.substring(0, 200));
                  }
                }
              }
            } catch (err) {
              results.pancake = { status: 200, duplicate: true, id: null, note: 'Phone already in CRM (lookup failed)' };
              // Quiz: kết quả chưa vào được CRM → vẫn báo Zalo cho tư vấn viên, không để rơi.
              if (isQuiz16) console.warn('[lead] ' + err.message);
            }
          } else {
            results.pancake = {
              status: pancakeRes.status,
              error: pancakeData?.message || pancakeData?.error || pancakeText.substring(0, 400),
              details: pancakeData?.errors || pancakeData?.data || null,
              payload: { name: record.name, phone: record.phone_number, email: record.email, khoi: record.khoi_quan_tam || null },
            };
          }
        } catch {
          results.pancake = { status: pancakeRes.status, error: pancakeText.substring(0, 400) };
        }
      } catch (err) {
        results.pancake = { error: err.message };
      }
    }

    if (data.step === 'partial_capture') {
      results.step = 'partial_capture';
      results.email = data.email;
    }

    // === Send notifications + add to workflow for full submissions ===
    // Form "SĐT trước" (phoneFirst) gửi partial_capture ngay sau bước 1 kèm TÊN + SĐT.
    // Lead đã có cách liên hệ thật nên đẩy vào Pancake luôn (sales gọi được dù khách bỏ dở
    // bước 2 là ô email không bắt buộc). Chỉ Pancake: không GHL, không email, không Zalo
    // alert — những thứ đó vẫn chờ full_submit. Nếu khách gửi tiếp, Pancake báo trùng SĐT
    // và đi nhánh duplicate đã có sẵn, không tạo lead thứ hai.
    if (data.step !== 'partial_capture' || isPhonePartial) {
      const contactId = results.ghl?.contactId;
      // Lần gửi trùng: tư vấn viên đã được báo ở lần đầu, không báo nữa.
      const promises = chiKhach ? [] : [
        sendEmailNotification(data, env).catch(() => {}),
        sendZaloNotification(data, env).catch(() => {}),
      ];
      // Actual quiz leads (with score > 0): send quiz result email with score
      if (data.quizScore > 0) {
        promises.push(sendQuizResultEmail(data, env, contactId, ghlApiKey).catch(() => {}));
      }
      // Trai-he sales page + VSL leads (no quiz score): send consultation confirmation email
      else if ((data.source || '').match(/trai-he|vsl-/) && data.email) {
        promises.push(sendTraiHeConsultEmail(data, env, contactId, ghlApiKey).catch(() => {}));
      }
      // Squeeze page leads: send resource delivery email to the registrant
      else if ((data.source || '').match(/squeeze-/) && data.email) {
        promises.push(sendSqueezeResourceEmail(data, env, contactId, ghlApiKey).catch(() => {}));
      }
      // All other landing pages (mam-non/tieu-hoc/thcs/thpt/ngay-mo-cua/dat-lich/brand/future-ready)
      // → send generic confirmation email "we'll call you in 24h"
      else if (!skipGhl && data.email && (data.source || '').match(/^(mam-non|tieu-hoc|thcs|thpt|ngay-mo-cua|dat-lich-tham-quan|brand-story|future-ready-challenge)/)) {
        promises.push(sendLandingConfirmEmail(data, env, contactId, ghlApiKey).catch((e) => { console.error('landing confirm email fail', e); }));
      }
      if (data.email) { // mọi form có email → GetResponse (lead không email thì bỏ qua)
        promises.push(addToGetResponse(rawData, data, env)
          .then((r) => { results.getresponse = r; })
          .catch((e) => { results.getresponse = { error: e.message }; }));
      }
      // Create opportunity for ALL trai-he leads (quiz or sales page)
      // Lần gửi trùng không tạo thêm cơ hội (xet.taoCoHoi = false), trừ lần gửi đủ đầu tiên của người đó.
      if (!xet.taoCoHoi) {
        results.coHoi = { skipped: true, reason: 'trung' };
      } else if (isQuizLead(data) && contactId) {
        promises.push(createQuizOpportunity(contactId, data, ghlApiKey).catch(() => {}));
      }
      // Create opportunity for non-quiz landing pages too — so leads appear in pipeline
      else if (contactId) {
        promises.push(createLandingOpportunity(contactId, data, ghlApiKey).catch((e) => { console.error('opp fail', e); }));
      }
      // Add contact to appropriate GHL workflow
      if (contactId) {
        const wfSource = data.funnelCode || data.source;
        promises.push(addContactToWorkflow(contactId, wfSource, ghlApiKey).catch(() => {}));
      }
      await Promise.allSettled(promises);
    }

    // Chốt sổ lọc: chuyển được thì lần sau gửi y hệt sẽ tính là trùng; chuyển hỏng thì lần sau được chuyển lại.
    await xet.xong(results);
    results.loc = { ketQua: xet.ketQua };
    return jsonResponse({ success: true, results });
  } catch (err) {
    return jsonResponse({ success: false, error: 'Invalid request body' }, 400);
  }
}

function isGetResponseFunnel(source) {
  return /^(mam-non-trai-nghiem|school-tour|lm01-quiz-lop-1)(-|$)/.test(String(source || ''));
}

// 5 quiz lead magnet 2026-2027 → list GetResponse "Danh bạ nhận lead magnet 2026-2027" (GR_LISTS.leadMagnet).
// Key = funnel_code do trang gửi lên (= data.source). Số LMxx theo Kế hoạch 30 lead magnet.
//  - lm01-quiz-lop-1 : đi Pancake + GetResponse, BỎ QUA GHL (xem isGetResponseFunnel).
//  - các quiz-*      : vẫn đi GHL + Pancake như thiết kế của team, chỉ THÊM GetResponse.
const LM_GR_FUNNELS = {
  'lm01-quiz-lop-1':       { tag: 'LM01_Quiz_Lop1' },        // #1  Sẵn sàng vào lớp 1
  'quiz-tieng-anh-1-12':   { tag: 'LM02_Tieng_Anh_1_12' },    // #2  Lộ trình tiếng Anh
  'quiz-dong-hanh-7-ngay': { tag: 'LM07_Dong_Hanh_7_Ngay' },  // #7  Đồng hành 7 ngày
  'quiz-planner-7-ngay':   { tag: 'LM10_Planner_7_Ngay' },    // #10 Planner 7 ngày
  'quiz-tham-quan-truong': { tag: 'LM16_Tham_Quan_Truong' },  // #16 Tham quan trường
  'quiz-tu-lap':           { tag: 'LM03_Tu_Lap' },            // #3  Kỹ năng tự lập
  'quiz-chuyen-cap':       { tag: 'LM04_Chuyen_Cap' },        // #4  Chuẩn bị chuyển cấp
  'quiz-doc-ket-qua':      { tag: 'LM08_Doc_Ket_Qua' },       // #8  Đọc kết quả học tập
  'quiz-hanh-trang-thpt':  { tag: 'LM11_Hanh_Trang_THPT' },   // #11 Hành trang THPT
  'quiz-thu-thach-tu-hoc': { tag: 'LM13_Thu_Thach_Tu_Hoc' },  // #13 Thử thách 7 ngày tự học
  // Tài liệu "16 câu hỏi: Con đã sẵn sàng vào lớp 1 chưa?" (/tai-lieu-16-cau-hoi-school-ready).
  // Không có số trong Kế hoạch 30 lead magnet → tag riêng SR (School Ready); automation
  // "Tặng tài liệu" trên GetResponse bắt tag này để gửi PDF.
  'squeeze-16-cau-hoi-school-ready': { tag: 'LM_SR_16_Cau_Hoi' },
};
function isLmGrFunnel(source) {
  return Object.prototype.hasOwnProperty.call(LM_GR_FUNNELS, String(source || ''));
}
// Tên tag GetResponse của một lead: tag funnel + TS_2026 + tầng (nóng/ấm/lạnh) + nhóm cần tập (LM01).
// Tag do trình duyệt gửi lên CHỈ dùng để suy ra tên theo whitelist, không bao giờ dùng nguyên văn
// → khách không tự gắn được tag kích hoạt automation (vd Check_Active, Mam_Non).
// Thẻ đánh dấu phụ huynh đã vào chuỗi nuôi dưỡng 435 ngày. Thẻ MỚI, CỐ Ý không dùng lại 'TangSach_NuoiDuong' (chuỗi tặng sách cũ).
const GR_NURTURE_TAG = 'Nuoi_Duong_435';
function lmGrTagNames(source, clientTags) {
  const out = [LM_GR_FUNNELS[source].tag, 'TS_2026', GR_NURTURE_TAG];
  for (const t of clientTags || []) {
    const m = /^(?:LM01_)?tier[-_](nong|am|lanh)$/i.exec(String(t));
    if (m) out.push('LM_Tier_' + m[1][0].toUpperCase() + m[1].slice(1).toLowerCase());
    else if (source === 'lm01-quiz-lop-1' && /^LM01_Yeu_(NeNep|GiaoTiep|HocTap|CamXuc)$/.test(String(t))) out.push(String(t));
  }
  return [...new Set(out)];
}

// GetResponse (tài khoản BKpyQ) — list/field/tag tạo 27/09/2026. CỐ Ý KHÔNG gắn tag cấp học có sẵn
// (Mam_Non, Tieu_Hoc, THCS...) vì các automation "Email 0 – Phân loại độ tuổi" đang bắt những tag đó.
const GR_LISTS = { mamNon: 'P5Bde', schoolTour: 'P5Bsi', leadMagnet: 'PLchW', all: 'P6RCh' }; // leadMagnet = "Danh bạ nhận lead magnet 2026-2027"
const GR_FIELDS = {
  ten_hoc_sinh: 'njZtaT', co_so: 'njZt82', hotline_co_so: 'njZtWM', ngay_hen: 'njZtKY',
  khung_gio: 'njZtoC', hinh_thuc: 'njZtr8', lop: 'njZtQe', nhom_dinh_tuyen: 'njZtMi',
  phone: 'pEgrLS', origin: 'n4JzwY', chien_dich: 'nBG89B', ref: 'pEgriW',
};
const GR_TAGS = { hocThuMamNon: '6ONDe', schoolTour: '6ONei', hocThuK12: '6ONxs', noiTru: '6ONNg', banDoKhonLon: '6ONAU' };

// Lead đến từ app Bản đồ Khôn Lớn (link CTA ?src=bdkl&id=&lop=&ngay=) → tag "tuoi_<tuổi>_<năm khai báo>".
// lop là nhãn lớp/tuổi của app: "3 tuổi (lớp Mầm)", "5 tuổi", "Gần 6 tuổi, sắp vào lớp 1", "Lớp 7".
// "Lớp N" quy về N+5 tuổi (tuổi chuẩn nhập học lớp 1 = 6). ngay = ngày lập báo cáo dd/mm/yyyy.
function bdklAgeTagName(raw) {
  const lop = String(raw.bdkl_lop || '');
  const yearMatch = /(\d{4})\s*$/.exec(String(raw.bdkl_ngay || '').trim());
  const year = yearMatch ? yearMatch[1]
    : new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).slice(0, 4);
  let age = null;
  let m;
  if ((m = /lớp\s*(\d{1,2})\b/iu.exec(lop)) && !/tuổi/iu.test(lop)) age = Number(m[1]) + 5;
  else if ((m = /gần\s*(\d{1,2})\s*tuổi/iu.exec(lop))) age = Number(m[1]) - 1;
  else if ((m = /(\d{1,2})\s*tuổi/iu.exec(lop))) age = Number(m[1]);
  else if ((m = /^lop-(\d{1,2})$/.exec(String(raw.grade || '')))) age = Number(m[1]) + 5;
  return age === null ? null : `tuoi_${age}_${year}`;
}

const grTagCache = new Map();
async function ensureGrTag(gr, name) {
  if (grTagCache.has(name)) return grTagCache.get(name);
  const found = await (await gr('GET', `/tags?query[name]=${encodeURIComponent(name)}&perPage=100`)).json().catch(() => []);
  let id = Array.isArray(found) ? (found.find((t) => t.name === name) || {}).tagId : null;
  if (!id) {
    const created = await (await gr('POST', '/tags', { name })).json().catch(() => ({}));
    id = created.tagId || null;
  }
  if (id) grTagCache.set(name, id);
  return id;
}

// Mọi lead magnet (LM_GR_FUNNELS) ngoài việc vào danh bạ lead magnet còn được thêm vào danh bạ
// "Nuôi dưỡng 435 ngày" ngay lúc điền form → chuỗi nuôi dưỡng (autoresponder theo ngày) tự chạy,
// "Ngày 3" của chuỗi = 3 ngày sau khi đăng ký. Lỗi ở bước này KHÔNG được làm hỏng lead chính.
async function addToGetResponse(raw, data, env) {
  const main = await addToGetResponseMain(raw, data, env);
  if (isLmGrFunnel(data.source) && env.GETRESPONSE_API_KEY && data.email) {
    main.nurture = await addToNurtureList(data, env).catch((e) => ({ error: e.message }));
  }
  return main;
}

const GR_NURTURE_LIST_NAME = 'Nuôi dưỡng 435 ngày';
const GR_NURTURE_LIST_ID = 'PLYBU'; // danh bạ "Nuôi dưỡng 435 ngày" (88 thư trả lời tự động, Ngày 3 → 435); để trống thì tự tra theo tên
let grNurtureListCache = null;
async function addToNurtureList(data, env) {
  const gr = (method, path, body) => fetch('https://api.getresponse.com/v3' + path, {
    method,
    headers: { 'X-Auth-Token': 'api-key ' + env.GETRESPONSE_API_KEY, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  let listId = GR_NURTURE_LIST_ID || grNurtureListCache;
  if (!listId) {
    const found = await (await gr('GET', `/campaigns?query[name]=${encodeURIComponent(GR_NURTURE_LIST_NAME)}&fields=campaignId,name`)).json().catch(() => []);
    listId = Array.isArray(found) ? (found.find((c) => c.name === GR_NURTURE_LIST_NAME) || {}).campaignId : null;
    if (listId) grNurtureListCache = listId;
  }
  if (!listId) return { skipped: true, reason: 'no_list' };
  // Chỉ gắn trường tùy chỉnh và thẻ nuôi dưỡng, KHÔNG gắn tag lead magnet: automation theo tag LMxx sẽ gửi lại email quà tặng nếu tag xuất hiện ở đây.
  const customFieldValues = [
    data.phone ? { customFieldId: GR_FIELDS.phone, value: [soQuocTe(data.phone)] } : null,
    data.source ? { customFieldId: GR_FIELDS.origin, value: [String(data.source).slice(0, 255)] } : null,
  ].filter(Boolean);
  const nurtureTagId = await ensureGrTag(gr, GR_NURTURE_TAG).catch(() => null);
  const res = await gr('POST', '/contacts', {
    email: data.email, campaign: { campaignId: listId }, dayOfCycle: 0,
    ...(data.fullName ? { name: data.fullName } : {}),
    customFieldValues,
    ...(nurtureTagId ? { tags: [{ tagId: nurtureTagId }] } : {}),
  });
  if (res.status === 202) return { status: 202, list: listId };
  // 409 = đã trong chuỗi (làm lead magnet thứ hai): giữ nguyên lịch, không đặt lại ngày
  if (res.status === 409) return { status: 409, already: true };
  return { status: res.status, error: (await res.text()).slice(0, 300) };
}

async function addToGetResponseMain(raw, data, env) {
  const key = env.GETRESPONSE_API_KEY;
  if (!key) return { skipped: true, reason: 'no_key' };
  const isMn = String(data.source).startsWith('mam-non-trai-nghiem');
  const isLm = isLmGrFunnel(data.source);
  // Mọi form còn lại trên web (squeeze, trại hè, tuyển sinh, đặt lịch...) → list "Trường Việt Anh - All"
  const isGeneric = !isMn && !isLm && !isGetResponseFunnel(data.source);
  const isSite = isLm || isGeneric; // form chỉ có tên phụ huynh, không có trường lịch hẹn
  const hocThu = raw.visit_type === 'hoc-thu';
  const d = String(raw.preferred_date || '');
  const values = {
    // Lead magnet: form chỉ có tên PHỤ HUYNH → không ghi vào ô "tên học sinh".
    ten_hoc_sinh: isSite ? '' : (data.childName || data.fullName),
    co_so: raw.campus_label,
    hotline_co_so: raw.campus_hotline,
    ngay_hen: /^\d{4}-\d{2}-\d{2}$/.test(d) ? d.split('-').reverse().join('/') : d,
    khung_gio: raw.preferred_slot,
    hinh_thuc: isSite ? '' : isMn ? 'Học thử 1 buổi' : hocThu ? `Tham quan + học thử ${raw.trial_days} ngày` : 'Tham quan trường',
    lop: isMn ? raw.program : String(raw.grade || '').replace(/^lop-(\d+)$/, 'Lớp $1'),
    nhom_dinh_tuyen: isMn ? 'MN' : raw.routing_group,
    phone: data.phone ? soQuocTe(data.phone) : '',
    origin: data.source,
    chien_dich: data.utmCampaign,
    ref: data.page,
  };
  const customFieldValues = Object.entries(values)
    .filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '')
    .map(([k, v]) => ({ customFieldId: GR_FIELDS[k], value: [String(v).slice(0, 255)] }));
  const tags = isSite ? []
    : isMn ? [GR_TAGS.hocThuMamNon]
    : [GR_TAGS.schoolTour, ...(hocThu ? [GR_TAGS.hocThuK12] : []), ...(raw.boarding ? [GR_TAGS.noiTru] : [])];
  const listId = isLm ? GR_LISTS.leadMagnet : isGeneric ? GR_LISTS.all : isMn ? GR_LISTS.mamNon : GR_LISTS.schoolTour;

  const gr = (method, path, body) => fetch('https://api.getresponse.com/v3' + path, {
    method,
    headers: { 'X-Auth-Token': 'api-key ' + key, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (isLm) {
    // Tag theo tên (whitelist) → tự tạo nếu chưa có. KHÔNG gắn tag cấp học có sẵn (xem ghi chú đầu khối).
    for (const name of lmGrTagNames(data.source, data.tags)) {
      const id = await ensureGrTag(gr, name).catch(() => null);
      if (id) tags.push(id);
    }
  }

  if (isGeneric) {
    // Tag theo mã funnel (tự tạo nếu chưa có) để sau này lọc theo nguồn; chỉ ký tự an toàn.
    const slug = String(data.source || 'khac').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'khac';
    for (const name of ['TS_2026', 'Web_' + slug]) {
      const id = await ensureGrTag(gr, name).catch(() => null);
      if (id) tags.push(id);
    }
  }

  if (raw.src === 'bdkl') {
    tags.push(GR_TAGS.banDoKhonLon);
    const ageTag = bdklAgeTagName(raw);
    const ageTagId = ageTag ? await ensureGrTag(gr, ageTag).catch(() => null) : null;
    if (ageTagId) tags.push(ageTagId);
  }

  const res = await gr('POST', '/contacts', {
    email: data.email, campaign: { campaignId: listId }, dayOfCycle: 0,
    ...(isSite && data.fullName ? { name: data.fullName } : {}),
    customFieldValues, tags: tags.map((tagId) => ({ tagId })),
  });
  if (res.status === 202) return { status: 202, list: listId };
  if (res.status !== 409) return { status: res.status, error: (await res.text()).slice(0, 300) };

  // Đã có trong list (đặt lịch lần 2) → cập nhật lịch mới + thêm tag, không tạo trùng.
  const q = `/contacts?query[email]=${encodeURIComponent(data.email)}&query[campaignId]=${listId}&fields=contactId`;
  const found = await (await gr('GET', q)).json().catch(() => []);
  const id = Array.isArray(found) && found[0] && found[0].contactId;
  if (!id) return { status: 409, error: 'exists_but_not_found' };
  const [u1, u2] = await Promise.all([
    gr('POST', `/contacts/${id}/custom-fields`, { customFieldValues }),
    gr('POST', `/contacts/${id}/tags`, { tags: tags.map((tagId) => ({ tagId })) }),
  ]);
  return { status: 200, updated: true, contactId: id, fields: u1.status, tags: u2.status };
}

// === WORKFLOW FUNCTIONS ===

// Map funnel codes to GHL workflow IDs
const WORKFLOW_MAP = {
  // WF1: Checklist Chọn Trường
  'squeeze-checklist':      'c5f1ccf1-5a1f-4cce-ad55-fcbcfc647aa2',
  // WF2: Ebook Lộ Trình Lớp 10
  'squeeze-ebook-lo-trinh': '7303fea4-3b2b-4efa-8248-b43c6c3396cd',
  // WF3: Học Thử Miễn Phí
  'squeeze-hoc-thu':        '385a3068-41ab-4875-aed2-cb1a2ec6df22',
  // WF4: Test Năng Lực
  'squeeze-test-nang-luc':  '2abb3b36-0c08-49dd-96a3-a3506520fcb1',
  // WF5: Livestream Phụ Huynh
  'squeeze-livestream':        'e8bc47e9-ac16-4a4e-90f9-e542edcc4719',
  // WF6: Tuyển Sinh Chung (all tuyen-sinh-* variants)
  'tuyen-sinh-mam-non':     'e621dee0-eae8-483e-997c-3912704bc9ba',
  'tuyen-sinh-tieu-hoc':    'e621dee0-eae8-483e-997c-3912704bc9ba',
  'tuyen-sinh-thcs':        'e621dee0-eae8-483e-997c-3912704bc9ba',
  'tuyen-sinh-thpt':        'e621dee0-eae8-483e-997c-3912704bc9ba',
  // Landing Tuyển Sinh Lớp 10 (/lop-10) → workflow nurture lớp 10 riêng
  'lop-10':                 '9a7391a0-57fa-4e05-8ca7-16320e7386fc',
  // WF8: Post-Tour Follow-up
  'post-tour':              'faf0eeab-253d-4c29-bce3-9152f7f36637',
  'post-hoc-thu':           'faf0eeab-253d-4c29-bce3-9152f7f36637',
  // WF7: Re-engagement Inactive
  'inactive-90days':        '7579d127-d5dd-4405-9cf9-e6741cc0e618',
  // WF9: Trại Hè Lion Camp 2026 — routed to "Trại hè - Email Drip 7 ngày"
  'trai-he-tieu-hoc-go-vap':    '698086d0-d38c-4b45-9a52-81cb3e3962ac',
  'trai-he-tieu-hoc-binh-tan':  '698086d0-d38c-4b45-9a52-81cb3e3962ac',
  'trai-he-tieu-hoc-can-giuoc': '698086d0-d38c-4b45-9a52-81cb3e3962ac',
  'trai-he-tieu-hoc-rach-gia':  '698086d0-d38c-4b45-9a52-81cb3e3962ac',
  'trai-he-thcs-go-vap':        '698086d0-d38c-4b45-9a52-81cb3e3962ac',
  'trai-he-thcs-binh-tan':      '698086d0-d38c-4b45-9a52-81cb3e3962ac',
  'trai-he-thpt-go-vap':        '698086d0-d38c-4b45-9a52-81cb3e3962ac',
  'trai-he-thpt-binh-tan':      '698086d0-d38c-4b45-9a52-81cb3e3962ac',
  // Main Trại hè workflow (fallback prefix match)
  'trai-he':                    '023f00e9-d100-40d8-a8dc-2bd575ecb6c4',
  // VSL variants — route to same trai-he workflow
  'vsl-tieu-hoc-go-vap':        '698086d0-d38c-4b45-9a52-81cb3e3962ac',
  'vsl-tieu-hoc-binh-tan':      '698086d0-d38c-4b45-9a52-81cb3e3962ac',
  'vsl-tieu-hoc-can-giuoc':     '698086d0-d38c-4b45-9a52-81cb3e3962ac',
  'vsl-tieu-hoc-rach-gia':      '698086d0-d38c-4b45-9a52-81cb3e3962ac',
  'vsl-thcs-go-vap':            '698086d0-d38c-4b45-9a52-81cb3e3962ac',
  'vsl-thcs-binh-tan':          '698086d0-d38c-4b45-9a52-81cb3e3962ac',
  'vsl-thpt-go-vap':            '698086d0-d38c-4b45-9a52-81cb3e3962ac',
  'vsl-thpt-binh-tan':          '698086d0-d38c-4b45-9a52-81cb3e3962ac',
  'vsl':                        '023f00e9-d100-40d8-a8dc-2bd575ecb6c4',
  // WF9: Alumni & Referral
  'alumni-referral':        '5665d8b0-ab23-4238-aa95-4753827a2a76',
  // ── 18 SQUEEZE PAGE LEAD MAGNET WORKFLOWS ──────────────────────────────────
  // LM01 · Checklist Chọn Trường Mầm Non
  'squeeze-checklist-mam-non':   '70107f73-45e5-4f5f-8be6-d8979fa5b805',
  // LM02 · Giai Đoạn Vàng Ngôn Ngữ
  'squeeze-giai-doan-vang':      'c522afe2-d236-4c0f-b9ad-3639a9a5ecbe',
  // LM03 · Ebook 9 Lĩnh Vực Mầm Non
  'squeeze-ebook-9-linh-vuc':    '963b0420-e26d-47d4-8bfe-13a4dab08650',
  // LM07 · Quiz Phương Pháp Giáo Dục
  'squeeze-quiz-phuong-phap':    '9dccb699-d511-490c-b3c7-1d93771b97df',
  // LM11 · Lộ Trình Tiếng Anh Lớp 1–5
  'squeeze-lo-trinh-tieng-anh':  '607f1636-fd30-4ea6-ba43-5791eb10c4b9',
  // LM12 · So Sánh Chi Phí Học
  'squeeze-so-sanh-chi-phi':     '7d83c3bb-f647-45dc-a95b-d31d78ef291d',
  // LM13 · Hướng Dẫn Đăng Ký Vào Lớp 1
  'squeeze-dang-ky-lop1':        'fe089ade-dfda-4fbb-bb68-c0abb56ee1bb',
  // LM15 · Reading Challenge 30 Ngày
  'squeeze-reading-challenge':   'f6f128cc-9b78-4e9a-8c4f-db8ef6aa9c08',
  // LM17 · Checklist 10 Kỹ Năng Vào Lớp 1
  'squeeze-ky-nang-lop1':        'ea62b9c5-411b-4ee4-a21f-b0265851ec10',
  // LM19 · Chuyển Trường Lên Lớp 6
  'squeeze-chuyen-truong-lop6':  'acd5fd89-e4a4-47b4-acff-56c95484ebe9',
  // LM20 · Lộ Trình IELTS THCS
  'squeeze-lo-trinh-ielts-thcs': '5d55727b-b0db-4e65-8214-3fa76110c65c',
  // LM21 · Phương Pháp Học Teen
  'squeeze-phuong-phap-teen':    'd02082cb-57b4-409e-a6d4-8a0c8aabb172',
  // LM24 · So Sánh Trường THCS
  'squeeze-so-sanh-thcs':        '479222b7-f49c-419b-bbf3-ccfa933cace5',
  // LM26 · Cẩm Nang Chọn THPT
  'squeeze-cam-nang-thpt':       '8c5c1f53-efd1-4b8e-883e-eca9c9a339ff',
  // LM27 · Chuẩn Bị Du Học Từ Lớp 10
  'squeeze-du-hoc-lop10':        'de732eb3-361b-4c48-9788-15b1f439d4ba',
  // LM29 · 50 Trường ĐH Xét IELTS
  'squeeze-50-truong-ielts':     'a69846d6-bed8-451c-99a1-cbafa5863750',
  // LM33 · Oxford vs Cambridge vs IB
  'squeeze-oxford-cambridge-ib': '3f9c5202-9e8e-49b0-a532-049b84e80197',
  // LM47 · Conversation Cards Song Ngữ
  'squeeze-conversation-cards':  '9ba3a5a1-f36f-49c3-a575-bff07cc1bff4',
  // ── QUIZ "Bản đồ phát triển của con" (/quiz) ───────────────────────────────
  // Workflow GHL "quiz-ban-do-phat-trien". Không có mấy dòng này thì mọi lead quiz
  // rơi vào default 'c5f1ccf1-…' (WF1 Checklist Chọn Trường) — sai chuỗi nuôi dưỡng.
  // Workflow đó cũng trigger bằng tag 'quiz-ban-do-phat-trien' (gắn ở phần tags phía
  // trên); GHL mặc định không cho re-entry nên hai đường vào không làm chạy hai lần.
  'quiz-blog':            'dd61d37c-7aa3-46d6-8f71-ea62ae944b85',   // CTA giữa bài blog
  'ebook-0-18':           'dd61d37c-7aa3-46d6-8f71-ea62ae944b85',   // link trong ebook 0–18 (PDF)
  'quiz-vietanh':         'dd61d37c-7aa3-46d6-8f71-ea62ae944b85',   // vào /quiz trực tiếp (prefix match phủ -mau-non/-tieu-hoc/…)
  'mam-non-pillar':       'dd61d37c-7aa3-46d6-8f71-ea62ae944b85',
  'tieu-hoc-pillar':      'dd61d37c-7aa3-46d6-8f71-ea62ae944b85',
  'thcs-pillar':          'dd61d37c-7aa3-46d6-8f71-ea62ae944b85',
  'thpt-pillar':          'dd61d37c-7aa3-46d6-8f71-ea62ae944b85',
  // NURTURE: Chuỗi Email Nuôi Dưỡng 435 Ngày — trigger bằng tag "nurture-435-ngay"
  'nurture-435-ngay':       '9eae9375-8c2b-4890-9a08-3d2e1896c546',
  // Nurture Series: 30 Tình Huống Dạy Con (Batch 1 — triggers chain to 13 batches)
  'squeeze-30-tinh-huong':  '9eae9375-8c2b-4890-9a08-3d2e1896c546',

  // WF10: Trại Hè Quiz Funnel → uses Squeeze Full Funnel workflow
  // (nurture sequence: quiz result email → follow-up → urgency → consultation invite)
  'trai-he-tieu-hoc-go-vap':    'c5f1ccf1-5a1f-4cce-ad55-fcbcfc647aa2',
  'trai-he-tieu-hoc-binh-tan':  'c5f1ccf1-5a1f-4cce-ad55-fcbcfc647aa2',
  'trai-he-tieu-hoc-can-giuoc': 'c5f1ccf1-5a1f-4cce-ad55-fcbcfc647aa2',
  'trai-he-tieu-hoc-rach-gia':  'c5f1ccf1-5a1f-4cce-ad55-fcbcfc647aa2',
  'trai-he-thcs-go-vap':        'c5f1ccf1-5a1f-4cce-ad55-fcbcfc647aa2',
  'trai-he-thcs-binh-tan':      'c5f1ccf1-5a1f-4cce-ad55-fcbcfc647aa2',
  'trai-he-thpt-go-vap':        'c5f1ccf1-5a1f-4cce-ad55-fcbcfc647aa2',
  'trai-he-thpt-binh-tan':      'c5f1ccf1-5a1f-4cce-ad55-fcbcfc647aa2',
};

async function addContactToWorkflow(contactId, source, ghlApiKey) {
  // Find matching workflow - try exact match first, then prefix match
  let workflowId = WORKFLOW_MAP[source];
  if (!workflowId) {
    // Try prefix match for tuyen-sinh-* variants
    for (const [key, id] of Object.entries(WORKFLOW_MAP)) {
      if (source && source.startsWith(key.replace('-*', ''))) {
        workflowId = id;
        break;
      }
    }
  }
  // Default to Squeeze Full Funnel
  if (!workflowId) {
    workflowId = 'c5f1ccf1-5a1f-4cce-ad55-fcbcfc647aa2';
  }

  await fetch(
    `https://services.leadconnectorhq.com/contacts/${contactId}/workflow/${workflowId}`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${ghlApiKey}`,
        'Version': '2021-07-28',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    }
  );
}

// === OPPORTUNITY (Pipeline) FOR QUIZ LEADS ===
const TRAI_HE_PIPELINE_ID = 'wBGA6IWGRd14sCXrasTp'; // Tuyển Sinh 2026
const TRAI_HE_STAGE_ID = '622d8a0e-c396-422b-a62c-f984652cdaa4'; // New Lead

// === OPPORTUNITY for general landing pages (non-quiz) ===
// Mỗi submit form từ landing → tạo 1 opportunity mới trong pipeline để sales thấy "lead mới"
async function createLandingOpportunity(contactId, data, ghlApiKey) {
  const src = (data.source || data.funnelCode || '').toLowerCase();

  // Map source → tên hiển thị Cấp + Cơ sở
  const LEVEL_LABEL = {
    'mam-non':  'Mầm Non',
    'tieu-hoc': 'Tiểu Học',
    'thcs':     'THCS',
    'thpt':     'THPT',
  };
  const LOC_LABEL = {
    'go-vap':              'Gò Vấp',
    'binh-tan':            'Bình Tân',
    'phu-nhuan':           'Phú Nhuận',
    'rach-gia':            'Rạch Giá',
    'can-giuoc':           'Cần Giuộc',
    'thai-son':            'Thái Sơn (Long Hậu)',
    'thai-son-long-hau':   'Thái Sơn (Long Hậu)',
  };

  // Build opportunity name
  let oppName;
  if (src.startsWith('trai-he-')) {
    const level = src.includes('tieu-hoc') ? 'Tiểu Học' : src.includes('thcs') ? 'THCS' : src.includes('thpt') ? 'THPT' : '';
    let loc = '';
    for (const k of Object.keys(LOC_LABEL)) { if (src.endsWith('-' + k)) { loc = LOC_LABEL[k]; break; } }
    oppName = `Trại Hè${level ? ' ' + level : ''}${loc ? ' ' + loc : ''} — ${data.fullName}`;
  } else if (src.startsWith('ngay-mo-cua')) {
    let loc = '';
    for (const k of Object.keys(LOC_LABEL)) { if (src.endsWith('-' + k)) { loc = LOC_LABEL[k]; break; } }
    oppName = `Ngày Mở Cửa${loc ? ' ' + loc : ''} — ${data.fullName}`;
  } else if (src === 'future-ready-challenge') {
    oppName = `Future Ready Challenge — ${data.fullName}`;
  } else if (src === 'dat-lich-tham-quan') {
    oppName = `Đặt Lịch Tham Quan — ${data.fullName}`;
  } else if (src === 'brand-story') {
    oppName = `Brand Story — ${data.fullName}`;
  } else {
    // Cấp + Cơ sở: vd mam-non-go-vap
    let level = '';
    let loc = '';
    for (const k of Object.keys(LEVEL_LABEL)) { if (src.startsWith(k + '-')) { level = LEVEL_LABEL[k]; break; } }
    for (const k of Object.keys(LOC_LABEL)) { if (src.endsWith('-' + k)) { loc = LOC_LABEL[k]; break; } }
    oppName = `${level || 'Tuyển Sinh'}${loc ? ' ' + loc : ''} — ${data.fullName}`;
  }

  // Estimated annual value by cấp (VND)
  const sl = (data.schoolLevel || '').toLowerCase();
  const monetaryValue =
    sl === 'mam-non'  ?  84000000 :   // 7tr × 12 tháng
    sl === 'tieu-hoc' ? 108000000 :   // 9tr × 12 tháng
    sl === 'thcs'     ? 132000000 :   // 11tr × 12 tháng
    sl === 'thpt'     ? 156000000 :   // 13tr × 12 tháng
    src.startsWith('trai-he-') ? 19998000 :
    50000000;

  const res = await fetch('https://services.leadconnectorhq.com/opportunities/', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${ghlApiKey}`,
      'Version': '2021-07-28',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      pipelineId: TRAI_HE_PIPELINE_ID,
      locationId: GHL_LOCATION_ID,
      name: oppName,
      pipelineStageId: TRAI_HE_STAGE_ID,
      contactId,
      status: 'open',
      monetaryValue,
      source: `Website - ${src}`,
    }),
  });
  if (!res.ok) {
    const txt = await res.text();
    console.error('createLandingOpportunity fail:', res.status, txt.substring(0, 200));
  }
  return res;
}

async function createQuizOpportunity(contactId, data, ghlApiKey) {
  const loc = deriveLocation(data.funnelCode);
  const campLvl = deriveCampLevel(data.funnelCode);
  const score = data.quizScore || 0;
  const level = score > 0 ? getQuizResultLabel(score) : '';

  // Monetary value: default 19.998M for sales page leads, or score-based for quiz leads
  const monetaryValue = score === 0 ? 19998000
    : score < 50 ? 15000000
    : score < 75 ? 12000000
    : 10000000;

  // Name format: sales → "Trại Hè {Level} {Location} — {Name}"
  //              quiz  → same + " ({score}đ {label})"
  const oppName = score > 0
    ? `Trại Hè ${campLvl} ${loc} — ${data.fullName} (${score}đ ${level})`
    : `Trại Hè ${campLvl} ${loc} — ${data.fullName}`;

  await fetch('https://services.leadconnectorhq.com/opportunities/', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${ghlApiKey}`,
      'Version': '2021-07-28',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      pipelineId: TRAI_HE_PIPELINE_ID,
      locationId: GHL_LOCATION_ID,
      name: oppName,
      pipelineStageId: TRAI_HE_STAGE_ID,
      contactId,
      status: 'open',
      monetaryValue,
      source: `Trai He Funnel - ${data.funnelCode}`,
    }),
  });
}

// === NOTIFICATION FUNCTIONS ===

// === Helper: send email via GHL Conversations API (works reliably with SES backend) ===
async function sendEmailViaGHL({ contactId, subject, html, ghlApiKey }) {
  subject = boGachDai(subject);
  html = boGachDai(html);
  if (!contactId) return { error: 'No contactId' };
  try {
    const res = await fetch('https://services.leadconnectorhq.com/conversations/messages', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${ghlApiKey}`,
        'Version': '2021-07-28',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        type: 'Email',
        contactId,
        subject,
        html,
        emailReplyTo: 'tu@truongvietanh.com',
      }),
    });
    return await res.json();
  } catch (e) {
    return { error: e.message };
  }
}

async function sendEmailNotification(data, env) {
  const schoolLabel = {
    'mam-non': 'Mam non', 'mau-non': 'Mam non', 'tieu-hoc': 'Tieu hoc',
    'thcs': 'THCS', 'thpt': 'THPT',
  }[data.schoolLevel] || data.schoolLevel || 'Chua chon';

  // Derive which program they're interested in from the source/page
  const sourceLabel = (data.source || '').replace(/-/g, ' ').replace('squeeze ', '');
  const pageUrl = data.page || 'https://truongvietanh.com';
  const now = new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });

  // Phụ huynh đã được báo ở lần gửi trước, lần này có thêm thông tin: giữ đầu thư cũ (bộ lọc hộp thư), thêm đuôi.
  const subject = `[HOC VIEN MOI] ${data.fullName} - ${schoolLabel} - Lien lac ngay ${data.phone}${data.lapLai ? ' (bo sung thong tin)' : ''}`;
  const khung = (chu) => `<p style="margin:0 0 16px;padding:10px 12px;background:#eef2ff;border-left:4px solid #1a1a5e;font-size:14px;color:#1a1a5e;">${chu}</p>`;
  const luuY = (data.lapLai ? khung('<strong>Phu huynh nay da dang ky truoc do.</strong> Lan nay la thong tin bo sung, khong phai lead moi.') : '') +
    (data.tenKhac ? khung('<strong>So nay da dang ky truoc do duoi ten khac.</strong> Xem ho so cu trong CRM.') : '');

  const body = `
<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
  <div style="background:#1a1a5e;color:#fff;padding:16px 24px;border-radius:8px 8px 0 0;">
    <h2 style="margin:0;font-size:20px;">Co hoc vien moi quan tam!</h2>
    <p style="margin:4px 0 0;opacity:0.9;font-size:14px;">${now}</p>
  </div>

  <div style="background:#fff;border:1px solid #e0e0e0;border-top:none;padding:24px;border-radius:0 0 8px 8px;">
    <p style="margin:0 0 16px;font-size:15px;color:#333;">
      Chao Tu, co mot phu huynh vua dang ky quan tam tren website. Vui long lien lac ngay!
    </p>
    ${luuY}

    <table style="border-collapse:collapse;width:100%;margin-bottom:20px;">
      <tr style="background:#f8f9fa;">
        <td style="padding:10px 12px;border:1px solid #e0e0e0;font-weight:bold;width:140px;color:#1a1a5e;">Ho ten phu huynh</td>
        <td style="padding:10px 12px;border:1px solid #e0e0e0;font-size:16px;font-weight:bold;">${data.fullName}</td>
      </tr>
      <tr>
        <td style="padding:10px 12px;border:1px solid #e0e0e0;font-weight:bold;color:#1a1a5e;">So dien thoai</td>
        <td style="padding:10px 12px;border:1px solid #e0e0e0;font-size:16px;">
          <a href="tel:${data.phone}" style="color:#f9dd0e;font-weight:bold;text-decoration:none;">${data.phone}</a>
        </td>
      </tr>
      <tr style="background:#f8f9fa;">
        <td style="padding:10px 12px;border:1px solid #e0e0e0;font-weight:bold;color:#1a1a5e;">Email</td>
        <td style="padding:10px 12px;border:1px solid #e0e0e0;">
          <a href="mailto:${data.email}" style="color:#1a1a5e;">${data.email}</a>
        </td>
      </tr>
      <tr>
        <td style="padding:10px 12px;border:1px solid #e0e0e0;font-weight:bold;color:#1a1a5e;">Cap hoc quan tam</td>
        <td style="padding:10px 12px;border:1px solid #e0e0e0;"><strong>${schoolLabel}</strong>${data.grade ? ' - ' + data.grade : ''}</td>
      </tr>
      ${data.childName ? `<tr style="background:#f8f9fa;">
        <td style="padding:10px 12px;border:1px solid #e0e0e0;font-weight:bold;color:#1a1a5e;">Ten con em</td>
        <td style="padding:10px 12px;border:1px solid #e0e0e0;">${data.childName}</td>
      </tr>` : ''}
      ${data.nhan ? `<tr>
        <td style="padding:10px 12px;border:1px solid #e0e0e0;font-weight:bold;color:#1a1a5e;">Nguon form</td>
        <td style="padding:10px 12px;border:1px solid #e0e0e0;"><strong>${data.nhan}</strong></td>
      </tr>` : ''}
      ${data.province ? `<tr>
        <td style="padding:10px 12px;border:1px solid #e0e0e0;font-weight:bold;color:#1a1a5e;">Tinh/Thanh</td>
        <td style="padding:10px 12px;border:1px solid #e0e0e0;font-size:16px;font-weight:bold;">${data.province}</td>
      </tr>` : ''}
      ${isQuizLead(data) ? `<tr style="background:#fff8e1;">
        <td style="padding:10px 12px;border:1px solid #e0e0e0;font-weight:bold;color:#1a1a5e;">📊 Quiz Score</td>
        <td style="padding:10px 12px;border:1px solid #e0e0e0;">
          <strong style="font-size:18px;color:${data.quizScore >= 75 ? '#16A34A' : data.quizScore >= 50 ? '#F59E0B' : '#EF4444'};">
            ${data.quizScore}/100 — ${getQuizResultLabel(data.quizScore)}
          </strong>
          ${data.quizScore < 50 ? '<br><span style="color:#EF4444;font-weight:bold;">⚡ CAN THIEP GAP — Goi ngay!</span>' : ''}
        </td>
      </tr>
      <tr>
        <td style="padding:10px 12px;border:1px solid #e0e0e0;font-weight:bold;color:#1a1a5e;">🏫 Trai he</td>
        <td style="padding:10px 12px;border:1px solid #e0e0e0;">${deriveCampLevel(data.funnelCode)} — ${deriveLocation(data.funnelCode)}</td>
      </tr>` : ''}
      <tr style="background:#f8f9fa;">
        <td style="padding:10px 12px;border:1px solid #e0e0e0;font-weight:bold;color:#1a1a5e;">Quan tam toi</td>
        <td style="padding:10px 12px;border:1px solid #e0e0e0;">${sourceLabel || 'Thong tin chung'}</td>
      </tr>
      <tr>
        <td style="padding:10px 12px;border:1px solid #e0e0e0;font-weight:bold;color:#1a1a5e;">Trang dang ky</td>
        <td style="padding:10px 12px;border:1px solid #e0e0e0;">
          <a href="${pageUrl}" style="color:#1a1a5e;font-size:13px;">${pageUrl}</a>
        </td>
      </tr>
    </table>

    <div style="background:#fff8e1;border:2px solid #f9dd0e;border-radius:8px;padding:16px;text-align:center;margin-bottom:16px;">
      <p style="margin:0 0 12px;font-weight:bold;color:#1a1a5e;font-size:16px;">Lien lac ngay voi phu huynh:</p>
      <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
        <a href="tel:${data.phone}" style="background:#1a1a5e;color:#fff;padding:10px 20px;border-radius:6px;text-decoration:none;font-weight:bold;display:inline-block;">Goi dien: ${data.phone}</a>
        <a href="https://zalo.me/${data.phone}" style="background:#0068ff;color:#fff;padding:10px 20px;border-radius:6px;text-decoration:none;font-weight:bold;display:inline-block;">Nhan Zalo</a>
        <a href="mailto:${data.email}" style="background:#f9dd0e;color:#fff;padding:10px 20px;border-radius:6px;text-decoration:none;font-weight:bold;display:inline-block;">Gui Email</a>
      </div>
    </div>

    <p style="color:#999;font-size:12px;margin:0;text-align:center;">
      Email tu dong tu he thong tuyen sinh truongvietanh.com
    </p>
  </div>
</div>`.trim();

  await fetch('https://api.mailchannels.net/tx/v1/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      personalizations: [{
        to: [{ email: SALES_EMAIL, name: 'Tu - Sales TVA' }],
        cc: [{ email: CC_EMAIL, name: 'Duong Nguyen' }],
      }],
      from: { email: 'leads@truongvietanh.com', name: 'Truong Viet Anh - Lead Alert' },
      reply_to: { email: 'tu@truongvietanh.com', name: 'Tu - Sales TVA' },
      subject: boGachDai(subject),
      content: [{ type: 'text/html', value: boGachDai(body) }],
    }),
  });
}

async function sendZaloNotification(data, env) {
  const zaloToken = env.ZALO_OA_TOKEN;
  const zaloUserId = env.ZALO_SALES_USER_ID;
  if (!zaloToken || !zaloUserId) return;

  const schoolLabel = {
    'mau-non': 'Mầm non', 'mam-non': 'Mầm non', 'tieu-hoc': 'Tiểu học',
    'thcs': 'THCS', 'thpt': 'THPT',
  }[data.schoolLevel] || data.schoolLevel || 'Chưa chọn';

  const lines = [
    data.lapLai ? `↻ BỔ SUNG THÔNG TIN (phụ huynh đã đăng ký trước đó, không phải lead mới)` : `🔔 LEAD MỚI TỪ WEBSITE`,
    `👤 ${data.fullName}`,
    `📧 ${data.email}`,
    `📱 ${data.phone}`,
    `🎓 ${schoolLabel}`,
    `📄 Nguồn: ${data.source}`,
  ];

  if (data.province) lines.push(`📍 Tỉnh/Thành: ${data.province}`);
  if (data.note) lines.push(`📝 ${data.note}`);
  if (data.nhan) lines.push(`🏷️ Nguồn form: ${data.nhan}`);
  if (data.tenKhac) lines.push(`⚠️ Số này đã đăng ký trước đó dưới tên khác, xem hồ sơ cũ trong CRM.`);

  // Add quiz info if available
  if (isQuizLead(data)) {
    const loc = deriveLocation(data.funnelCode);
    const campLvl = deriveCampLevel(data.funnelCode);
    lines.push('');
    lines.push(`📊 QUIZ TRẠI HÈ: ${data.quizScore}/100 điểm`);
    lines.push(`${getQuizResultEmoji(data.quizScore)} Mức: ${getQuizResultLabel(data.quizScore)}`);
    lines.push(`🏫 Cơ sở: ${loc}`);
    lines.push(`📚 Cấp: ${campLvl}`);
    lines.push('');
    lines.push(`🔥 Gọi NGAY — lead quiz score ${data.quizScore < 50 ? 'THẤP → CẦN CAN THIỆP GẤP!' : data.quizScore < 75 ? 'TB → Khả năng chốt cao' : 'TỐT → Upsell gói premium'}`);
  }

  lines.push('');
  lines.push(`👉 Liên lạc ngay!`);

  await fetch('https://openapi.zalo.me/v3.0/oa/message/cs', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'access_token': zaloToken,
    },
    body: JSON.stringify({
      recipient: { user_id: zaloUserId },
      message: { text: lines.join('\n') },
    }),
  });
}

// === QUIZ RESULT EMAIL TO PARENT ===
async function sendQuizResultEmail(data, env, contactId, ghlApiKey) {
  const score = data.quizScore;
  const level = getQuizResultLabel(score);
  const emoji = getQuizResultEmoji(score);
  const loc = deriveLocation(data.funnelCode);
  const campLvl = deriveCampLevel(data.funnelCode);
  const reportUrl = getQuizReportUrl(data);
  const nameParts = (data.fullName || '').trim().split(/\s+/).filter(w => !/^\d+$/.test(w));
  const firstName = nameParts.length ? nameParts[nameParts.length - 1] : 'Ba/Mẹ';

  // Color based on score (0-100 scale)
  const color = score >= 75 ? '#16A34A' : score >= 50 ? '#F59E0B' : '#EF4444';
  const barWidth = score;

  const subject = `📊 Kết quả đánh giá Lion Camp — ${score}/100 điểm — Báo cáo dành riêng cho gia đình ${firstName}`;

  const body = `
<div style="font-family:'Segoe UI',Arial,sans-serif;max-width:560px;margin:0 auto;background:#fff;">
  <!-- Header -->
  <div style="background:linear-gradient(135deg,#1a1a5e,#363876);color:#fff;padding:24px;border-radius:12px 12px 0 0;text-align:center;">
    <img src="https://truongvietanh.com/logo-vietanh.webp" alt="Trường Việt Anh" style="max-width:200px;height:auto;margin-bottom:12px;background:#fff;padding:8px 16px;border-radius:8px;" />
    <h1 style="margin:0;font-size:20px;font-weight:800;">KẾT QUẢ ĐÁNH GIÁ KỸ NĂNG HÈ 2026</h1>
    <p style="margin:6px 0 0;opacity:.85;font-size:14px;">Lion Camp — ${campLvl} ${loc}</p>
  </div>

  <div style="padding:24px;border:1px solid #e0e0e0;border-top:none;">
    <p style="font-size:15px;color:#333;margin:0 0 16px;">
      Kính gửi ${firstName},<br><br>
      Cảm ơn Ba/Mẹ đã dành thời gian làm bài đánh giá cho con. Dưới đây là kết quả sơ bộ:
    </p>

    <!-- Score Card -->
    <div style="background:#F0F9FF;border:2px solid #7DD3FC;border-radius:14px;padding:20px;text-align:center;margin-bottom:20px;">
      <div style="font-size:42px;font-weight:800;color:#26275D;font-family:Montserrat,Arial,sans-serif;">${score}<span style="font-size:18px;color:#999;font-weight:400;"> / 100</span></div>
      <!-- Score bar -->
      <div style="background:#E5E7EB;border-radius:6px;height:12px;margin:12px 0;overflow:hidden;">
        <div style="background:${color};height:100%;width:${barWidth}%;border-radius:6px;"></div>
      </div>
      <div style="font-size:16px;font-weight:700;color:${color};">${emoji} ${level}</div>
    </div>

    <!-- What this means -->
    <div style="background:#F9FAFB;border-radius:10px;padding:16px;margin-bottom:20px;">
      <p style="font-weight:700;color:#26275D;margin:0 0 8px;">📋 Kết quả này có nghĩa là gì?</p>
      ${score >= 75 ? `<p style="margin:0;font-size:14px;color:#555;line-height:1.6;">Con đã có nền tảng tốt! Trại hè sẽ giúp con <strong>tỏa sáng hơn nữa</strong> và phát triển kỹ năng vượt trội so với bạn bè.</p>` : score >= 50 ? `<p style="margin:0;font-size:14px;color:#555;line-height:1.6;">Con đang ở giai đoạn <strong>cần hỗ trợ kịp thời</strong>. 6 tuần tại Lion Camp sẽ giúp con tiến bộ rõ rệt về tự tin và kỷ luật.</p>` : `<p style="margin:0;font-size:14px;color:#555;line-height:1.6;">Đây là <strong>thời điểm vàng để can thiệp</strong>. Mùa hè này là cơ hội quan trọng nhất để giúp con thay đổi toàn diện.</p>`}
    </div>

    <!-- Recommended action -->
    <div style="background:linear-gradient(135deg,#FFFBEB,#FEF3C7);border:2px solid #F59E0B;border-radius:12px;padding:18px;margin-bottom:20px;">
      <p style="font-weight:800;color:#f9dd0e;margin:0 0 8px;font-size:15px;">🎁 Khuyến nghị cho gia đình ${firstName}:</p>
      <p style="margin:0 0 12px;font-size:14px;color:#7C2D12;line-height:1.6;">
        Con rất phù hợp với <strong>Lion Camp ${campLvl} tại cơ sở ${loc}</strong>.
      </p>
      <div style="text-align:center;">
        <a href="https://zalo.me/1678310120468101523" style="display:inline-block;background:#f9dd0e;color:#fff;padding:14px 28px;border-radius:10px;font-weight:700;font-size:15px;text-decoration:none;">
          💬 Chat Zalo giữ chỗ ngay
        </a>
      </div>
    </div>

    <!-- Next steps -->
    <div style="margin-bottom:16px;">
      <p style="font-weight:700;color:#26275D;margin:0 0 8px;">📋 Các bước tiếp theo:</p>
      <ol style="margin:0;padding-left:20px;font-size:14px;color:#555;line-height:1.8;">
        <li><strong>Tư vấn viên sẽ gọi</strong> trong vài phút để giải thích chi tiết kết quả</li>
        <li>Nhận <strong>Báo cáo PDF đầy đủ</strong> qua Zalo trong 24 giờ</li>
        <li>Đặt lịch <strong>tư vấn cá nhân hóa 1:1</strong> (15 phút) để chọn lộ trình phù hợp</li>
        <li>Giữ chỗ Lion Camp</li>
      </ol>
    </div>

    <div style="text-align:center;padding-top:16px;border-top:1px solid #eee;">
      <p style="margin:0 0 8px;font-size:13px;color:#999;">Xem lại kết quả đánh giá:</p>
      <a href="${reportUrl}" style="color:#1a1a5e;font-size:13px;">${reportUrl}</a>
    </div>

    <div style="text-align:center;margin-top:16px;">
      <p style="color:#999;font-size:12px;">
        Lion Camp 2026 — Trường Việt Anh<br>
        Hotline/Zalo: 0916 961 409
      </p>
    </div>
  </div>
</div>`.trim();

  // Primary: send via GHL Conversations API (uses SES backend, reliable)
  if (contactId) {
    await sendEmailViaGHL({ contactId, subject, html: body, ghlApiKey });
  }
  // Fallback: MailChannels (legacy, may fail with 401)
  try {
    await fetch('https://api.mailchannels.net/tx/v1/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: data.email, name: data.fullName }] }],
        from: { email: 'results@truongvietanh.com', name: 'Lion Camp — Trường Việt Anh' },
        reply_to: { email: 'tu@truongvietanh.com', name: 'Tư vấn Trường Việt Anh' },
        subject: boGachDai(subject),
        content: [{ type: 'text/html', value: boGachDai(body) }],
      }),
    });
  } catch (_) {}
}

// === LANDING CONFIRMATION EMAIL (Mầm non / Tiểu học / THCS / THPT / Open House / Brand / Retgt) ===
async function sendLandingConfirmEmail(data, env, contactId, ghlApiKey) {
  const src = (data.source || data.funnelCode || '').toLowerCase();
  const sl = (data.schoolLevel || '').toLowerCase();
  const nameParts = (data.fullName || '').trim().split(/\s+/);
  const firstName = nameParts.length > 1 ? nameParts[nameParts.length - 1] : nameParts[0] || 'Ba/Mẹ';

  // Map cấp + cơ sở (vietnamese display)
  const LEVEL_LABEL = { 'mam-non':'Mầm Non','tieu-hoc':'Tiểu Học','thcs':'THCS','thpt':'THPT' };
  const LOC_LABEL = {
    'go-vap':'Gò Vấp', 'binh-tan':'Bình Tân', 'rach-gia':'Rạch Giá',
    'can-giuoc':'Cần Giuộc', 'thai-son':'Thái Sơn (Long Hậu)', 'thai-son-long-hau':'Thái Sơn (Long Hậu)',
  };
  // Default address per location (TH/THCS/THPT)
  const ADDR = {
    'go-vap':'160/72 Phan Huy Ích, Phường An Hội Tây, Hồ Chí Minh',
    'binh-tan':'Số 7 Đường 38A, Tân Tạo, Q.Bình Tân, TPHCM',
    'rach-gia':'Lô E7, KĐT Tây Bắc Mekong Xanh, TP. Rạch Giá, An Giang',
    'can-giuoc':'22 Đường D2, KDC Cần Giuộc, H.Cần Giuộc, Tây Ninh',
    'thai-son':'KDC Thái Sơn, Long Hậu, Cần Giuộc, Tây Ninh',
    'thai-son-long-hau':'KDC Thái Sơn, Long Hậu, Cần Giuộc, Tây Ninh',
  };
  // Override per full source (eg. Mầm non có cơ sở riêng tách khỏi liên cấp)
  const ADDR_OVERRIDE = {
    'mam-non-go-vap':'573 Lê Đức Thọ, P.16, Q.Gò Vấp, TP.HCM',
  };

  let level = LEVEL_LABEL[sl] || '';
  let loc = '', addr = '';
  for (const k of Object.keys(LOC_LABEL)) { if (src.endsWith('-' + k)) { loc = LOC_LABEL[k]; addr = ADDR[k] || ''; break; } }
  if (ADDR_OVERRIDE[src]) addr = ADDR_OVERRIDE[src];

  // Headline + lead phrase based on source type
  let headline, leadPhrase;
  if (src.startsWith('ngay-mo-cua')) {
    headline = `Đã nhận đăng ký Ngày Mở Cửa${loc ? ' ' + loc : ''}`;
    leadPhrase = 'tham gia Ngày Mở Cửa';
  } else if (src === 'future-ready-challenge') {
    headline = 'Đã nhận đăng ký Future Ready Challenge';
    leadPhrase = 'tham gia Cuộc thi AI Future Ready Challenge';
  } else if (src === 'dat-lich-tham-quan') {
    headline = 'Đã nhận đăng ký tham quan Trường Việt Anh';
    leadPhrase = 'tham quan Trường Việt Anh';
  } else if (src === 'brand-story') {
    headline = 'Cảm ơn Ba/Mẹ quan tâm Trường Việt Anh';
    leadPhrase = 'tìm hiểu Trường Việt Anh';
  } else {
    headline = `Đã nhận đăng ký tham quan ${level} ${loc}`.trim();
    leadPhrase = `tham quan ${level} ${loc}`.trim();
  }

  const subject = `✅ ${headline} — Trường Việt Anh sẽ liên hệ trong 24h`;

  // Logo theo cấp — cả 2 đều VÀNG hiển thị trực tiếp trên navy header (không cần khung trắng).
  const isMamNon = src.startsWith('mam-non') || sl === 'mam-non';
  const logoUrl = isMamNon
    ? 'https://truongvietanh.com/logo-mam-non-yellow.png'
    : 'https://truongvietanh.com/logo-th-thcs-thpt-yellow.png';
  const logoAlt = isMamNon ? 'Trường Mầm Non Việt Anh' : 'Trường TH-THCS-THPT Việt Anh';
  const logoBlock = `<img src="${logoUrl}" alt="${logoAlt}" style="max-width:160px;height:auto;margin:0 auto 18px;display:block;" />`;

  const body = `<!doctype html><html><head><meta charset="UTF-8"/></head><body style="font-family:Arial,Helvetica,sans-serif;background:#f4f6f9;margin:0;padding:32px 16px;">
<div style="max-width:600px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 4px 16px rgba(0,0,0,.08);">
  <div style="background:linear-gradient(135deg,#26275D,#18193a);color:#fff;padding:36px 24px 32px;text-align:center;">
    ${logoBlock}
    <div style="display:inline-block;background:#f9dd0e;color:#26275D;font-size:12px;font-weight:800;letter-spacing:1.2px;padding:6px 14px;border-radius:20px;text-transform:uppercase;margin-bottom:14px;">✓ Đăng ký thành công</div>
    <h1 style="margin:0 0 8px;font-size:24px;font-weight:800;color:#f9dd0e;line-height:1.3;">${headline}</h1>
    <p style="margin:0;font-size:14px;color:rgba(255,255,255,.85);line-height:1.5;">Trường Việt Anh sẽ liên hệ Ba/Mẹ trong vòng 24 giờ</p>
  </div>
  <div style="padding:28px 24px;">
    <p style="font-size:15px;color:#333;margin:0 0 18px;line-height:1.6;">
      Kính gửi <strong>${firstName}</strong>,<br/><br/>
      Cảm ơn Ba/Mẹ đã đăng ký <strong>${leadPhrase}</strong>.
      Bộ phận tuyển sinh Trường Việt Anh sẽ <strong>gọi xác nhận lịch tham quan</strong> trong vòng <strong>24 giờ</strong>.
    </p>

    <div style="background:#fafbff;border-radius:8px;padding:16px 18px;margin-bottom:20px;">
      <div style="font-weight:800;color:#26275D;margin-bottom:10px;">📋 Các bước tiếp theo</div>
      <ol style="margin:0;padding-left:20px;font-size:14px;color:#333;line-height:1.8;">
        <li><strong>Tư vấn viên gọi xác nhận</strong> — chốt ngày & giờ tham quan phù hợp</li>
        <li>Đến tham quan trực tiếp: <strong>gặp giáo viên, xem lớp học, cơ sở vật chất</strong></li>
        <li>Nhận <strong>khảo sát tiến độ phát triển tự nhiên của con</strong> và hướng dẫn của chuyên gia</li>
      </ol>
    </div>

    ${addr ? `
    <div style="background:#fffde6;border:1px solid #f9dd0e;border-radius:8px;padding:14px 18px;margin-bottom:20px;">
      <div style="font-weight:800;color:#26275D;margin-bottom:6px;">📍 Cơ sở ${loc}</div>
      <div style="font-size:14px;color:#333;line-height:1.6;">
        <strong>Địa chỉ:</strong> ${addr}<br/>
        <strong>Giờ làm việc:</strong> Thứ Hai – Thứ Bảy: 06:30 – 18:30<br/>
        <span style="margin-left:88px;">Chủ Nhật: 07:30 – 12:00 (hoặc theo hẹn trước)</span>
      </div>
    </div>` : ''}

    <div style="text-align:center;margin:24px 0 16px;">
      <a href="https://zalo.me/1678310120468101523" style="display:inline-block;background:#f9dd0e;color:#26275D;padding:14px 24px;border-radius:10px;font-weight:800;font-size:14px;text-decoration:none;margin:4px;">💬 Chat Zalo</a>
      <a href="https://m.me/truongvietanhhcm" style="display:inline-block;background:#0084ff;color:#fff;padding:14px 24px;border-radius:10px;font-weight:800;font-size:14px;text-decoration:none;margin:4px;">💬 Chat Facebook</a>
      <a href="tel:+84916961409" style="display:inline-block;background:#fff;color:#26275D;border:2px solid #26275D;padding:12px 22px;border-radius:10px;font-weight:800;font-size:14px;text-decoration:none;margin:4px;">📞 0916 961 409</a>
    </div>

    <div style="text-align:center;padding-top:18px;border-top:1px solid #eee;font-size:12px;color:#999;line-height:1.7;">
      <strong style="color:#26275D;font-size:13px;">Trường Việt Anh — since 2011</strong><br/>
      <em>Từ bình thường trở nên phi thường</em><br/>
      Mầm non · Tiểu học · THCS · THPT<br/>
      TP HCM · Tây Ninh · An Giang
    </div>
  </div>
</div>
</body></html>`.trim();

  // Primary: send via GHL Conversations API
  if (contactId) {
    try { await sendEmailViaGHL({ contactId, subject, html: body, ghlApiKey }); } catch(e) { console.error('landing confirm via GHL fail', e); }
  }
  // Fallback: MailChannels
  try {
    await fetch('https://api.mailchannels.net/tx/v1/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: data.email, name: data.fullName }] }],
        from: { email: 'tailieu@truongvietanh.com', name: 'Trường Việt Anh' },
        reply_to: { email: 'tu@truongvietanh.com', name: 'Tư vấn Trường Việt Anh' },
        subject: boGachDai(subject),
        content: [{ type: 'text/html', value: boGachDai(body) }],
      }),
    });
  } catch(e) { console.error('landing confirm via MailChannels fail', e); }
}

// === TRAI HE CONSULTATION CONFIRMATION EMAIL (non-quiz sales page leads) ===
async function sendTraiHeConsultEmail(data, env, contactId, ghlApiKey) {
  const loc = deriveLocation(data.source) || '';
  const campLvl = deriveCampLevel(data.source) || '';
  const nameParts = (data.fullName || '').trim().split(/\s+/).filter(w => !/^\d+$/.test(w));
  const firstName = nameParts.length ? nameParts[nameParts.length - 1] : 'Ba/Mẹ';
  const childName = data.childName || 'bé';

  const subject = `✅ Đã nhận đăng ký tư vấn Trại hè Lion Camp ${loc} — Liên hệ trong 24h`;

  const body = `<!doctype html><html><body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#f5f5f5;margin:0;padding:20px;">
<div style="max-width:600px;margin:0 auto;background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,.08);">
  <!-- Header -->
  <div style="background:linear-gradient(135deg,#1a1a5e,#18193a);color:#fff;padding:28px 24px;text-align:center;">
    <img src="https://truongvietanh.com/logo-vietanh.webp" alt="Trường Việt Anh" style="max-width:200px;height:auto;background:#fff;padding:10px 20px;border-radius:10px;margin-bottom:16px;"/>
    <h1 style="color:#fff;font-size:22px;margin:8px 0;line-height:1.3;">✅ Đã nhận đăng ký tư vấn!</h1>
    <p style="color:#ffd89a;font-size:14px;margin:4px 0 0;">Trại hè Lion Camp 2026 — ${campLvl} ${loc}</p>
  </div>

  <div style="padding:26px 24px;">
    <p style="font-size:16px;color:#1a1a2e;line-height:1.7;margin:0 0 16px;">Dạ chào Ba/Mẹ <strong>${firstName}</strong>,</p>

    <p style="font-size:15px;color:#2d2d42;line-height:1.7;margin:0 0 16px;">
      Cảm ơn Ba/Mẹ đã đăng ký tư vấn 1:1 cho bé <strong>${childName}</strong> tại Trại hè Lion Camp 2026.
    </p>

    <p style="font-size:15px;color:#2d2d42;line-height:1.7;margin:0 0 20px;">
      <strong>Tư vấn viên của em sẽ liên hệ Ba/Mẹ qua Zalo hoặc điện thoại trong 24 giờ tới</strong> để trao đổi chi tiết lộ trình phù hợp nhất cho bé.
    </p>

    <!-- Next steps box -->
    <div style="background:#f8faff;padding:18px 20px;border-radius:10px;margin-bottom:20px;">
      <p style="font-weight:800;color:#1a1a5e;margin:0 0 12px;font-size:15px;">📋 Các bước tiếp theo:</p>
      <ol style="margin:0;padding-left:22px;font-size:14px;color:#2d2d42;line-height:1.9;">
        <li><strong>Tư vấn viên gọi/Zalo</strong> trong 24 giờ</li>
        <li>Trao đổi nhu cầu của bé và gia đình</li>
        <li>Nhận <strong>lộ trình Lion Camp 6 tuần</strong> cá nhân hóa</li>
      </ol>
    </div>

    <!-- CTA Zalo -->
    <div style="text-align:center;margin:24px 0;">
      <a href="https://zalo.me/1678310120468101523" style="display:inline-block;background:linear-gradient(135deg,#f9dd0e,#c09530);color:#18193a;padding:14px 28px;border-radius:12px;font-weight:800;font-size:15px;text-decoration:none;box-shadow:0 4px 14px rgba(249,221,14,.4);">
        📞 Chat Zalo tư vấn nhanh hơn
      </a>
    </div>

    <!-- Trust box -->
    <div style="background:#f0faf4;border:1px solid #c8e9d4;border-radius:10px;padding:14px 18px;margin:16px 0;">
      <p style="margin:0;font-size:14px;color:#1e8449;line-height:1.6;">
        🛡️ <strong>Tư vấn cá nhân hóa Lộ trình học tập, không cam kết.</strong> Ba/Mẹ chỉ quyết định sau khi trao đổi trực tiếp với tư vấn viên.
      </p>
    </div>

    <!-- Contact info -->
    <div style="text-align:center;padding-top:16px;border-top:1px solid #eee;margin-top:16px;">
      <p style="margin:0 0 6px;font-size:13px;color:#999;">Hotline / Zalo:</p>
      <a href="tel:+84916961409" style="color:#1a1a5e;font-size:15px;font-weight:700;text-decoration:none;">0916 961 409</a>
    </div>
  </div>

  <div style="background:#18193a;color:#ffd89a;padding:16px 20px;text-align:center;font-size:12px;">
    Lion Camp 2026 — Trường Việt Anh<br/>
    <a href="https://truongvietanh.com" style="color:#ffd89a;">truongvietanh.com</a>
  </div>
</div>
</body></html>`.trim();

  // Primary: send via GHL Conversations API (uses SES backend, reliable)
  if (contactId) {
    await sendEmailViaGHL({ contactId, subject, html: body, ghlApiKey });
  }
  // Fallback: MailChannels (legacy, may fail with 401)
  try {
    await fetch('https://api.mailchannels.net/tx/v1/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: data.email, name: data.fullName }] }],
        from: { email: 'results@truongvietanh.com', name: 'Lion Camp — Trường Việt Anh' },
        reply_to: { email: 'tu@truongvietanh.com', name: 'Ban Tuyển sinh Việt Anh' },
        subject: boGachDai(subject),
        content: [{ type: 'text/html', value: boGachDai(body) }],
      }),
    });
  } catch (_) {}
}

// === SQUEEZE PAGE RESOURCE DELIVERY EMAIL (gửi tài liệu cho người đăng ký) ===
const SQUEEZE_RESOURCES = {
  'squeeze-checklist': {
    title: 'Checklist Chọn Trường 2026',
    subject: '📋 Checklist chọn trường của bạn đã sẵn sàng — Trường Việt Anh',
    intro: 'Cảm ơn Ba/Mẹ đã tải Checklist Chọn Trường 2026. Dưới đây là bộ tài liệu đầy đủ:',
    items: [
      { icon: '✅', label: 'Checklist 15 tiêu chí đánh giá trường (PDF)', url: 'https://media.truongvietanh.com/docs/checklist-chon-truong-2026.pdf' },
      { icon: '📊', label: 'Bảng so sánh trường (Google Sheets)', url: 'https://docs.google.com/spreadsheets/d/1_truongvietanh_checklist' },
      { icon: '💡', label: '7 câu hỏi phải hỏi khi tham quan trường', url: 'https://media.truongvietanh.com/docs/checklist-chon-truong-2026.pdf' },
      { icon: '📅', label: 'Timeline tuyển sinh 2026', url: 'https://media.truongvietanh.com/docs/checklist-chon-truong-2026.pdf' },
    ],
    cta: { text: '📥 Tải checklist ngay', url: 'https://media.truongvietanh.com/docs/checklist-chon-truong-2026.pdf' },
  },
  'squeeze-ebook-lo-trinh': {
    title: 'Ebook Lộ Trình Lớp 10',
    subject: '📚 Ebook lộ trình lớp 10 của bạn đã sẵn sàng — Trường Việt Anh',
    intro: 'Cảm ơn Ba/Mẹ đã tải Ebook Lộ Trình Lớp 10. Đây là tài liệu:',
    items: [
      { icon: '📚', label: 'Ebook Lộ Trình Lớp 10 đầy đủ (PDF)', url: 'https://media.truongvietanh.com/docs/ebook-lo-trinh-lop-10.pdf' },
    ],
    cta: { text: '📥 Tải ebook ngay', url: 'https://media.truongvietanh.com/docs/ebook-lo-trinh-lop-10.pdf' },
  },
  'squeeze-hoc-thu': {
    title: 'Đăng Ký Học Thử Miễn Phí',
    subject: '✅ Đăng ký học thử thành công — Trường Việt Anh sẽ liên hệ trong 24h',
    intro: 'Cảm ơn Ba/Mẹ đã đăng ký học thử miễn phí. Tư vấn viên sẽ liên hệ trong 24 giờ để xếp lịch.',
    items: [],
    cta: { text: '💬 Chat Zalo để xếp lịch nhanh hơn', url: 'https://zalo.me/1678310120468101523' },
  },
  'squeeze-test-nang-luc': {
    title: 'Đăng Ký Test Năng Lực',
    subject: '✅ Đăng ký test năng lực thành công — Trường Việt Anh sẽ liên hệ trong 24h',
    intro: 'Cảm ơn Ba/Mẹ đã đăng ký test năng lực. Tư vấn viên sẽ liên hệ để đặt lịch test trong 24 giờ.',
    items: [],
    cta: { text: '💬 Chat Zalo để xếp lịch nhanh hơn', url: 'https://zalo.me/1678310120468101523' },
  },
  'squeeze-livestream': {
    title: 'Đăng Ký Livestream Phụ Huynh',
    subject: '✅ Đã đăng ký livestream — Link tham dự sẽ gửi trước 30 phút',
    intro: 'Cảm ơn Ba/Mẹ đã đăng ký tham dự Livestream. Link tham dự sẽ được gửi qua email trước buổi 30 phút.',
    items: [],
    cta: { text: '💬 Chat Zalo để biết thêm chi tiết', url: 'https://zalo.me/1678310120468101523' },
  },
  'squeeze-50-truong-ielts': {
    title: '50 Trường ĐH Xét IELTS',
    subject: '🎓 Danh sách 50 trường ĐH xét IELTS của bạn đã sẵn sàng — Trường Việt Anh',
    intro: 'Cảm ơn Ba/Mẹ đã tải danh sách 50 trường ĐH xét IELTS. Dưới đây là tài liệu đầy đủ:',
    items: [{icon:'🎓',label:'Danh sách 50 trường ĐH xét IELTS (PDF)',url:'https://drive.google.com/uc?export=download&id=1-YhgMCFXcm60agDkRFMzuRBKtJx8sfA8'}],
    cta: {text:'📥 Tải danh sách 50 trường ngay',url:'https://drive.google.com/uc?export=download&id=1-YhgMCFXcm60agDkRFMzuRBKtJx8sfA8'},
  },
  'squeeze-cam-nang-thpt': {
    title: 'Cẩm Nang Chọn Trường THPT',
    subject: '📚 Cẩm nang chọn trường THPT của bạn đã sẵn sàng — Trường Việt Anh',
    intro: 'Cảm ơn Ba/Mẹ đã tải Cẩm Nang Chọn Trường THPT. Dưới đây là tài liệu đầy đủ:',
    items: [{icon:'📚',label:'Cẩm nang chọn trường THPT đầy đủ (PDF)',url:'https://drive.google.com/uc?export=download&id=1Fkd7mgPLLctihoVF3_3m77UnMi0edLV9'}],
    cta: {text:'📥 Tải cẩm nang ngay',url:'https://drive.google.com/uc?export=download&id=1Fkd7mgPLLctihoVF3_3m77UnMi0edLV9'},
  },
  'squeeze-ky-nang-lop1': {
    title: 'Checklist 10 Kỹ Năng Lớp 1',
    subject: '✅ Checklist kỹ năng lớp 1 của bạn đã sẵn sàng — Trường Việt Anh',
    intro: 'Cảm ơn Ba/Mẹ đã tải Checklist 10 Kỹ Năng Lớp 1. Dưới đây là tài liệu đầy đủ:',
    items: [{icon:'✅',label:'Checklist 10 kỹ năng lớp 1 (PDF)',url:'https://drive.google.com/uc?export=download&id=1jUbiPr8VAiq5xtcmYuBICjFROo-H91KF'}],
    cta: {text:'📥 Tải checklist kỹ năng lớp 1 ngay',url:'https://drive.google.com/uc?export=download&id=1jUbiPr8VAiq5xtcmYuBICjFROo-H91KF'},
  },
  'squeeze-du-hoc-lop10': {
    title: 'Chuẩn Bị Du Học Từ Lớp 10',
    subject: '✈️ Tài liệu chuẩn bị du học từ lớp 10 của bạn đã sẵn sàng — Trường Việt Anh',
    intro: 'Cảm ơn Ba/Mẹ đã tải tài liệu Chuẩn Bị Du Học Từ Lớp 10. Dưới đây là tài liệu đầy đủ:',
    items: [{icon:'✈️',label:'Hướng dẫn chuẩn bị du học từ lớp 10 (PDF)',url:'https://drive.google.com/uc?export=download&id=1hhArZ88rxxF0cEAg1rB0n9zM_vEe19RV'}],
    cta: {text:'📥 Tải tài liệu du học lớp 10 ngay',url:'https://drive.google.com/uc?export=download&id=1hhArZ88rxxF0cEAg1rB0n9zM_vEe19RV'},
  },
  'squeeze-chuyen-truong-lop6': {
    title: 'Hướng Dẫn Chuyển Trường Lớp 6 2026',
    subject: '🏫 Hướng dẫn chuyển trường lớp 6 của bạn đã sẵn sàng — Trường Việt Anh',
    intro: 'Cảm ơn Ba/Mẹ đã tải hướng dẫn Chuyển Trường Lớp 6 2026. Dưới đây là tài liệu đầy đủ:',
    items: [{icon:'🏫',label:'Hướng dẫn chuyển trường lớp 6 2026 (PDF)',url:'https://drive.google.com/uc?export=download&id=1W-8Uy2GYtYNPiZ1J1E319xaCAJwba5Ne'}],
    cta: {text:'📥 Tải hướng dẫn chuyển trường lớp 6 ngay',url:'https://drive.google.com/uc?export=download&id=1W-8Uy2GYtYNPiZ1J1E319xaCAJwba5Ne'},
  },
  'squeeze-conversation-cards': {
    title: 'Conversation Cards Song Ngữ',
    subject: '🗣️ Bộ Conversation Cards song ngữ của bạn đã sẵn sàng — Trường Việt Anh',
    intro: 'Cảm ơn Ba/Mẹ đã tải Bộ Conversation Cards Song Ngữ. In ra và thực hành cùng con ngay hôm nay!',
    items: [{icon:'🗣️',label:'Bộ Conversation Cards song ngữ (PDF)',url:'https://drive.google.com/uc?export=download&id=1l_E939CXaEbjKAclGANogitwHa5KTs48'}],
    cta: {text:'📥 Tải Conversation Cards ngay',url:'https://drive.google.com/uc?export=download&id=1l_E939CXaEbjKAclGANogitwHa5KTs48'},
  },
  'squeeze-ebook-9-linh-vuc': {
    title: 'Ebook 9 Lĩnh Vực Phát Triển Mầm Non',
    subject: '🌱 Ebook 9 lĩnh vực phát triển mầm non của bạn đã sẵn sàng — Trường Việt Anh',
    intro: 'Cảm ơn Ba/Mẹ đã tải Ebook 9 Lĩnh Vực Phát Triển Mầm Non. Dưới đây là tài liệu đầy đủ:',
    items: [{icon:'🌱',label:'Ebook 9 lĩnh vực phát triển mầm non (PDF)',url:'https://drive.google.com/uc?export=download&id=1VNdgkDGd4wcKm4LRsAtK0auuVf2zUNH4'}],
    cta: {text:'📥 Tải ebook mầm non ngay',url:'https://drive.google.com/uc?export=download&id=1VNdgkDGd4wcKm4LRsAtK0auuVf2zUNH4'},
  },
  'squeeze-giai-doan-vang': {
    title: 'Giai Đoạn Vàng Ngôn Ngữ',
    subject: '✨ Tài liệu giai đoạn vàng ngôn ngữ của bạn đã sẵn sàng — Trường Việt Anh',
    intro: 'Cảm ơn Ba/Mẹ đã tải tài liệu Giai Đoạn Vàng Ngôn Ngữ. Dưới đây là tài liệu đầy đủ:',
    items: [{icon:'✨',label:'Tài liệu giai đoạn vàng ngôn ngữ (PDF)',url:'https://drive.google.com/uc?export=download&id=1t3NyOXes_NwUgP5VS_Pwx-BtMJJh53s3'}],
    cta: {text:'📥 Tải tài liệu giai đoạn vàng ngay',url:'https://drive.google.com/uc?export=download&id=1t3NyOXes_NwUgP5VS_Pwx-BtMJJh53s3'},
  },
  'squeeze-dang-ky-lop1': {
    title: 'Hướng Dẫn Đăng Ký Vào Lớp 1 2026',
    subject: '📝 Hướng dẫn đăng ký vào lớp 1 của bạn đã sẵn sàng — Trường Việt Anh',
    intro: 'Cảm ơn Ba/Mẹ đã tải Hướng Dẫn Đăng Ký Vào Lớp 1 2026. Dưới đây là tài liệu đầy đủ:',
    items: [{icon:'📝',label:'Hướng dẫn đăng ký vào lớp 1 2026 (PDF)',url:'https://drive.google.com/uc?export=download&id=1NpfVN4CGXwwV-gDRtJWdcitENEXtg3yE'}],
    cta: {text:'📥 Tải hướng dẫn đăng ký lớp 1 ngay',url:'https://drive.google.com/uc?export=download&id=1NpfVN4CGXwwV-gDRtJWdcitENEXtg3yE'},
  },
  'squeeze-lo-trinh-ielts-thcs': {
    title: 'Lộ Trình IELTS Dành Cho THCS',
    subject: '🎯 Lộ trình IELTS THCS của bạn đã sẵn sàng — Trường Việt Anh',
    intro: 'Cảm ơn Ba/Mẹ đã tải Lộ Trình IELTS Dành Cho THCS. Dưới đây là tài liệu đầy đủ:',
    items: [{icon:'🎯',label:'Lộ trình IELTS dành cho học sinh THCS (PDF)',url:'https://drive.google.com/uc?export=download&id=1Kk7jw0Syt3fp-K2b9HlcsxFkq7HK03xA'}],
    cta: {text:'📥 Tải lộ trình IELTS THCS ngay',url:'https://drive.google.com/uc?export=download&id=1Kk7jw0Syt3fp-K2b9HlcsxFkq7HK03xA'},
  },
  'squeeze-lo-trinh-tieng-anh': {
    title: 'Lộ Trình Tiếng Anh Tiểu Học',
    subject: '📖 Lộ trình tiếng Anh tiểu học của bạn đã sẵn sàng — Trường Việt Anh',
    intro: 'Cảm ơn Ba/Mẹ đã tải Lộ Trình Tiếng Anh Tiểu Học. Dưới đây là tài liệu đầy đủ:',
    items: [{icon:'📖',label:'Lộ trình tiếng Anh dành cho học sinh tiểu học (PDF)',url:'https://drive.google.com/uc?export=download&id=1cl2-XHgMp0jwRYOMRy3502XoE1fHkitE'}],
    cta: {text:'📥 Tải lộ trình tiếng Anh tiểu học ngay',url:'https://drive.google.com/uc?export=download&id=1cl2-XHgMp0jwRYOMRy3502XoE1fHkitE'},
  },
  'squeeze-oxford-cambridge-ib': {
    title: 'So Sánh Oxford vs Cambridge vs IB',
    subject: '🌍 Bảng so sánh Oxford/Cambridge/IB của bạn đã sẵn sàng — Trường Việt Anh',
    intro: 'Cảm ơn Ba/Mẹ đã tải tài liệu So Sánh Oxford vs Cambridge vs IB. Dưới đây là tài liệu đầy đủ:',
    items: [{icon:'🌍',label:'Bảng so sánh chi tiết Oxford/Cambridge/IB (PDF)',url:'https://drive.google.com/uc?export=download&id=1d-DPkYeuZ62_zmC_Dzj74YpPhbt9GyB-'}],
    cta: {text:'📥 Tải so sánh Oxford/Cambridge/IB ngay',url:'https://drive.google.com/uc?export=download&id=1d-DPkYeuZ62_zmC_Dzj74YpPhbt9GyB-'},
  },
  'squeeze-phuong-phap-teen': {
    title: 'Phương Pháp Học Dành Cho Teen',
    subject: '🧠 Tài liệu phương pháp học teen của bạn đã sẵn sàng — Trường Việt Anh',
    intro: 'Cảm ơn Ba/Mẹ đã tải tài liệu Phương Pháp Học Dành Cho Teen. Dưới đây là tài liệu đầy đủ:',
    items: [{icon:'🧠',label:'Phương pháp học hiệu quả dành cho teen (PDF)',url:'https://drive.google.com/uc?export=download&id=1o8YozQmcSy6XbkauiQ595njr302eQzIp'}],
    cta: {text:'📥 Tải tài liệu phương pháp học teen ngay',url:'https://drive.google.com/uc?export=download&id=1o8YozQmcSy6XbkauiQ595njr302eQzIp'},
  },
  'squeeze-quiz-phuong-phap': {
    title: 'Quiz Phong Cách Giáo Dục',
    subject: '📝 Kết quả Quiz phong cách giáo dục của bạn đã sẵn sàng — Trường Việt Anh',
    intro: 'Cảm ơn Ba/Mẹ đã làm Quiz Phong Cách Giáo Dục. Dưới đây là tài liệu phân tích đầy đủ:',
    items: [{icon:'📝',label:'Quiz và phân tích 4 phong cách giáo dục (PDF)',url:'https://drive.google.com/uc?export=download&id=1i85ltMDeivjoTZ_xYsq2gFX2QuzCp3_F'}],
    cta: {text:'📥 Nhận kết quả quiz ngay',url:'https://drive.google.com/uc?export=download&id=1i85ltMDeivjoTZ_xYsq2gFX2QuzCp3_F'},
  },
  'squeeze-so-sanh-chi-phi': {
    title: 'Bảng So Sánh Chi Phí Học 2026',
    subject: '💰 Bảng so sánh chi phí học 2026 của bạn đã sẵn sàng — Trường Việt Anh',
    intro: 'Cảm ơn Ba/Mẹ đã tải Bảng So Sánh Chi Phí Học 2026. Dưới đây là tài liệu đầy đủ:',
    items: [{icon:'💰',label:'Bảng so sánh chi phí học 2026 — Công lập/Tư thục/Quốc tế (PDF)',url:'https://drive.google.com/uc?export=download&id=1czcDpVi3pth3WUwLAPg3scHAqpKHUW5f'}],
    cta: {text:'📥 Tải bảng so sánh chi phí ngay',url:'https://drive.google.com/uc?export=download&id=1czcDpVi3pth3WUwLAPg3scHAqpKHUW5f'},
  },
  'squeeze-so-sanh-thcs': {
    title: 'So Sánh 4 Loại Trường THCS 2026',
    subject: '🏫 Bảng so sánh trường THCS 2026 của bạn đã sẵn sàng — Trường Việt Anh',
    intro: 'Cảm ơn Ba/Mẹ đã tải tài liệu So Sánh 4 Loại Trường THCS 2026. Dưới đây là tài liệu đầy đủ:',
    items: [{icon:'🏫',label:'So sánh 4 loại trường THCS theo 10 tiêu chí (PDF)',url:'https://drive.google.com/uc?export=download&id=1akQeb__XnQ70SPogfSzEuA7ySYnkKI8M'}],
    cta: {text:'📥 Tải so sánh trường THCS ngay',url:'https://drive.google.com/uc?export=download&id=1akQeb__XnQ70SPogfSzEuA7ySYnkKI8M'},
  },
  'squeeze-reading-challenge': {
    title: 'Reading Challenge — 30 Ngày Đọc Sách Cùng Con',
    subject: '📚 Bộ Kit 30 Ngày Đọc Sách của Ba/Mẹ đã sẵn sàng — Trường Việt Anh',
    intro: 'Cảm ơn Ba/Mẹ đã tải Bộ Kit Reading Challenge 30 Ngày. In ra dùng ngay tối nay!',
    items: [
      { icon: '📋', label: 'Poster Thử Thách 30 Ngày Đọc Sách (PDF)', url: 'https://media.truongvietanh.com/docs/reading-challenge-30-ngay.pdf' },
      { icon: '⭐', label: 'Bảng Dán Sticker 30 Ngôi Sao', url: 'https://media.truongvietanh.com/docs/reading-challenge-30-ngay.pdf' },
      { icon: '📓', label: 'Nhật Ký Đọc Sách — Tiếng Anh + Tiếng Việt', url: 'https://media.truongvietanh.com/docs/reading-challenge-30-ngay.pdf' },
      { icon: '🏆', label: 'Hướng dẫn nhận Chứng Nhận sau 30 ngày', url: 'https://media.truongvietanh.com/docs/reading-challenge-30-ngay.pdf' },
    ],
    cta: { text: '📥 Tải Bộ Kit Reading Challenge ngay', url: 'https://media.truongvietanh.com/docs/reading-challenge-30-ngay.pdf' },
  },
  'squeeze-checklist-mam-non': {
    title: 'Checklist Chuẩn Bị Vào Mầm Non 2026',
    subject: '🌱 Checklist mầm non của Ba/Mẹ đã sẵn sàng — Trường Việt Anh',
    intro: 'Cảm ơn Ba/Mẹ đã tải Checklist Chuẩn Bị Vào Mầm Non 2026. Dưới đây là tài liệu đầy đủ:',
    items: [
      { icon: '✅', label: 'Checklist 25 tiêu chí chọn trường mầm non (PDF)', url: 'https://media.truongvietanh.com/docs/checklist-chon-truong-mam-non-2026.pdf' },
      { icon: '📋', label: '10 câu hỏi bắt buộc khi tham quan trường mầm non', url: 'https://media.truongvietanh.com/docs/checklist-chon-truong-mam-non-2026.pdf' },
      { icon: '🎒', label: 'Danh sách đồ dùng cần chuẩn bị cho bé vào lớp', url: 'https://media.truongvietanh.com/docs/checklist-chon-truong-mam-non-2026.pdf' },
      { icon: '📅', label: 'Timeline nhập học mầm non 2026–2027', url: 'https://media.truongvietanh.com/docs/checklist-chon-truong-mam-non-2026.pdf' },
    ],
    cta: { text: '📥 Tải checklist mầm non ngay', url: 'https://media.truongvietanh.com/docs/checklist-chon-truong-mam-non-2026.pdf' },
  },
};

async function sendSqueezeResourceEmail(data, env, contactId, ghlApiKey) {
  const source = data.source || data.funnelCode || '';
  const res = SQUEEZE_RESOURCES[source] || {
    title: 'Tài liệu từ Trường Việt Anh',
    subject: '✅ Đăng ký thành công — Trường Việt Anh',
    intro: 'Cảm ơn Ba/Mẹ đã đăng ký. Tư vấn viên sẽ liên hệ trong 24 giờ.',
    items: [],
    cta: { text: '💬 Chat Zalo ngay', url: 'https://zalo.me/1678310120468101523' },
  };

  const nameParts = (data.fullName || '').trim().split(/\s+/);
  const firstName = nameParts.length > 1 ? nameParts[nameParts.length - 1] : nameParts[0] || 'Ba/Mẹ';

  const html = `<!doctype html><html><head><meta charset="UTF-8"/></head><body style="font-family:Arial,Helvetica,sans-serif;background:#f4f6f9;margin:0;padding:32px 16px;">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table width="520" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08);">
  <tr>
    <td style="background:#26275D;padding:24px;text-align:center;border-bottom:3px solid #f9dd0e;">
      <img src="https://truongvietanh.com/logo-th-thcs-thpt.png" alt="Trường Việt Anh" height="60" style="background:#fff;padding:6px 16px;border-radius:8px;display:block;margin:0 auto 12px;"/>
    </td>
  </tr>
  <tr>
    <td style="padding:36px 36px 28px;text-align:center;">
      <p style="font-size:36px;margin:0 0 12px;">🎉</p>
      <h2 style="color:#26275D;font-size:20px;font-family:Arial,sans-serif;margin:0 0 16px;">Cảm ơn bạn đã đăng ký!</h2>
      <p style="color:#444;font-size:15px;line-height:1.8;margin:0 0 12px;">
        Chúng tôi đã nhận được thông tin của bạn.
      </p>
      <p style="color:#444;font-size:15px;line-height:1.8;margin:0 0 20px;">
        Vui lòng <strong style="color:#26275D;">đợi vài phút</strong>, tài liệu sẽ được gửi đến email của bạn ngay sau đây.
      </p>
      <p style="color:#999;font-size:13px;margin:0;">
        Nếu không thấy email, hãy kiểm tra thư mục <strong>Spam</strong> hoặc <strong>Promotions</strong>.
      </p>
    </td>
  </tr>
  <tr>
    <td style="padding:0 36px 28px;text-align:center;">
      <a href="https://zalo.me/0916961409" style="display:inline-block;background:#0068FF;color:#fff;padding:13px 28px;border-radius:10px;font-family:Arial,sans-serif;font-weight:700;font-size:14px;text-decoration:none;">
        💬 Chat Zalo để được hỗ trợ nhanh hơn
      </a>
    </td>
  </tr>
  <tr>
    <td style="background:#26275D;padding:16px;text-align:center;">
      <p style="color:rgba(255,255,255,.6);font-size:12px;font-family:Arial,sans-serif;margin:0;">
        Trường Việt Anh — <a href="https://truongvietanh.com" style="color:#f9dd0e;text-decoration:none;">truongvietanh.com</a> — Hotline: 0916 961 409
      </p>
    </td>
  </tr>
</table>
</td></tr></table>
</body></html>`;

  // NOTE: GHL workflow (addContactToWorkflow) đã tự gửi email welcome/resource ở bước 1.
  // Không gọi sendEmailViaGHL ở đây để tránh user nhận 2 email trùng từ cùng sender (duong@reply.truongvietanh.com).
  // MailChannels bên dưới gửi email xác nhận tức thì từ sender khác (tailieu@truongvietanh.com).
  try {
    await fetch('https://api.mailchannels.net/tx/v1/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: data.email, name: data.fullName || firstName }] }],
        from: { email: 'tailieu@truongvietanh.com', name: 'Trường Việt Anh — Tài liệu' },
        reply_to: { email: 'tu@truongvietanh.com', name: 'Ban Tuyển sinh Việt Anh' },
        subject: res.subject,
        content: [{ type: 'text/html', value: html }],
      }),
    });
  } catch (_) {}
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...CORS_HEADERS,
    },
  });
}

// ============================================================
// === KHIẾU NẠI — endpoint riêng, KHÔNG fan-out GHL/Pancake ===
// ============================================================

const KHIEU_NAI_DPO_EMAIL = 'tu@truongvietanh.com';
const KHIEU_NAI_CHU_TICH_EMAIL = 'duong@truongvietanh.com';

// Cơ sở → email hiệu trưởng (đầu mối tiếp nhận theo Quy trình Khiếu nại v1.0)
const KHIEU_NAI_DAU_MOI = {
  'vietanh-govap':   { ten: 'Ông Phạm Nguyễn Phương Duy', email: 'phuongduy@truongvietanh.com', coSo: 'Việt Anh Gò Vấp' },
  'vietanh-binhtan': { ten: 'Bà Trần Thị Ngọc Tuyền',     email: 'tuyen@truongvietanh.com',     coSo: 'Việt Anh Bình Tân' },
  'mgis':            { ten: 'Ông Phạm Nhựt',              email: 'nhut.pham@mgis.edu.vn',       coSo: 'MGIS (Mekong Xanh)' },
  'vietanh-nhanle':  { ten: 'Ông Nguyễn Duy Khải',        email: 'khai.nguyen@truongvietanh.com', coSo: 'Việt Anh Nhân Lễ' },
  'vietanh-thaison': { ten: 'Ông Nguyễn Duy Khải',        email: 'khai.nguyen@truongvietanh.com', coSo: 'Việt Anh Thái Sơn' },
  'he-thong':        { ten: 'Bà Phạm Thị Cẩm Tú (Phó CT)', email: 'tu@truongvietanh.com',        coSo: 'Liên quan nhiều cơ sở / Toàn hệ thống' },
  'khac':            { ten: 'Bà Phạm Thị Cẩm Tú (Phó CT)', email: 'tu@truongvietanh.com',        coSo: 'Khác / Chưa rõ' },
};

async function handleKhieuNaiSubmission(request, env) {
  let data;
  try {
    data = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: 'invalid_json' }, 400);
  }

  // === Validation: required fields ===
  const required = ['name', 'phone', 'email', 'co_so', 'noi_dung'];
  for (const field of required) {
    if (!data[field] || !String(data[field]).trim()) {
      return jsonResponse({ ok: false, error: 'missing_field', field }, 400);
    }
  }
  // 2 ô xác nhận bắt buộc. Bản 2.0 (31/10/2026) bỏ ô "cam kết bảo mật song phương"
  // (cấm phụ huynh đăng mạng xã hội) — đừng thêm lại, luật sư đánh giá rủi ro cao.
  if (!data.cam_doan || !data.dong_y_dieu_khoan) {
    return jsonResponse({ ok: false, error: 'missing_consent' }, 400);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    return jsonResponse({ ok: false, error: 'invalid_email' }, 400);
  }

  const phone = normalizePhone(data.phone);
  const name = String(data.name).trim();
  const email = String(data.email).trim().toLowerCase();
  const coSoKey = String(data.co_so).trim();
  const dauMoi = KHIEU_NAI_DAU_MOI[coSoKey] || KHIEU_NAI_DAU_MOI['khac'];

  // === Idempotency: cùng email + cùng noi_dung snippet trong vòng 1 giờ → reject ===
  if (env.LEAD_DEDUPE) {
    try {
      const snippet = String(data.noi_dung).slice(0, 80).toLowerCase().replace(/\s+/g, ' ');
      const hourBucket = Math.floor(Date.now() / 3600000);
      const raw = `kn:${email}|${snippet}|${hourBucket}`;
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
      const dupeKey = Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
      const existing = await env.LEAD_DEDUPE.get(`kn:${dupeKey}`);
      if (existing) {
        return jsonResponse({ ok: false, error: 'duplicate', ma_khieu_nai: existing }, 409);
      }
      // Sẽ put sau khi cấp mã
      var _dedupeKey = `kn:${dupeKey}`;
    } catch {}
  }

  // === Cấp mã khiếu nại: KN-YYYYMMDD-XXXX ===
  const now = new Date();
  const ymd = now.toISOString().slice(0, 10).replace(/-/g, '');
  const rand = Array.from(crypto.getRandomValues(new Uint8Array(3)))
    .map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase().slice(0, 5);
  const maKhieuNai = `KN-${ymd}-${rand}`;

  if (env.LEAD_DEDUPE && typeof _dedupeKey === 'string') {
    try {
      await env.LEAD_DEDUPE.put(_dedupeKey, maKhieuNai, { expirationTtl: 3600 });
    } catch {}
  }

  // === Email payload chung ===
  const relationLabel = {
    'phu-huynh': 'Phụ huynh',
    'nguoi-giam-ho': 'Người giám hộ hợp pháp',
    'hoc-sinh': 'Học sinh',
    'cuu-hoc-sinh': 'Cựu học sinh',
    'nhan-vien': 'Nhân viên / Cựu nhân viên',
    'khac': 'Khác',
  }[data.relation] || '—';

  const ipAddr = request.headers.get('CF-Connecting-IP') || '—';
  const userAgent = data.user_agent || '—';
  const submittedAt = new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });

  // === Email cho NỘI BỘ (DPO + hiệu trưởng cơ sở) ===
  const internalSubject = `[KHIẾU NẠI ${maKhieuNai}] ${dauMoi.coSo} — ${escHtml(name)}`;
  const internalBody = `
<div style="font-family:Arial,sans-serif;max-width:680px;margin:0 auto;padding:20px;background:#f5f7fa;">
  <div style="background:#26275D;color:#fff;padding:18px 20px;border-radius:8px 8px 0 0;">
    <h2 style="margin:0;font-size:18px;">🔔 Đơn khiếu nại mới — ${escHtml(maKhieuNai)}</h2>
    <p style="margin:6px 0 0;font-size:13px;opacity:0.9;">Theo Quy trình Giải quyết Khiếu nại v1.0 · SLA xác nhận: 3 ngày làm việc</p>
  </div>
  <div style="background:#fff;padding:20px;border-radius:0 0 8px 8px;">
    <table style="width:100%;border-collapse:collapse;font-size:14px;">
      <tr><td style="padding:8px;border-bottom:1px solid #e2e8f0;font-weight:700;width:38%;">Mã khiếu nại</td><td style="padding:8px;border-bottom:1px solid #e2e8f0;font-family:monospace;font-size:15px;color:#26275D;">${escHtml(maKhieuNai)}</td></tr>
      <tr><td style="padding:8px;border-bottom:1px solid #e2e8f0;font-weight:700;">Cơ sở liên quan</td><td style="padding:8px;border-bottom:1px solid #e2e8f0;"><strong>${escHtml(dauMoi.coSo)}</strong></td></tr>
      <tr><td style="padding:8px;border-bottom:1px solid #e2e8f0;font-weight:700;">Đầu mối xử lý</td><td style="padding:8px;border-bottom:1px solid #e2e8f0;">${escHtml(dauMoi.ten)} — <a href="mailto:${escHtml(dauMoi.email)}">${escHtml(dauMoi.email)}</a></td></tr>
      <tr><td style="padding:8px;border-bottom:1px solid #e2e8f0;font-weight:700;">Họ tên người khiếu nại</td><td style="padding:8px;border-bottom:1px solid #e2e8f0;">${escHtml(name)}</td></tr>
      <tr><td style="padding:8px;border-bottom:1px solid #e2e8f0;font-weight:700;">Mối quan hệ với HS</td><td style="padding:8px;border-bottom:1px solid #e2e8f0;">${escHtml(relationLabel)}</td></tr>
      <tr><td style="padding:8px;border-bottom:1px solid #e2e8f0;font-weight:700;">Số điện thoại</td><td style="padding:8px;border-bottom:1px solid #e2e8f0;"><a href="tel:${escHtml(phone)}">${escHtml(phone)}</a></td></tr>
      <tr><td style="padding:8px;border-bottom:1px solid #e2e8f0;font-weight:700;">Email</td><td style="padding:8px;border-bottom:1px solid #e2e8f0;"><a href="mailto:${escHtml(email)}">${escHtml(email)}</a></td></tr>
      <tr><td style="padding:8px;border-bottom:1px solid #e2e8f0;font-weight:700;">Nhân sự liên quan</td><td style="padding:8px;border-bottom:1px solid #e2e8f0;">${escHtml(data.nhan_su || '—')}</td></tr>
      <tr><td style="padding:8px;border-bottom:1px solid #e2e8f0;font-weight:700;">Thời gian / địa điểm</td><td style="padding:8px;border-bottom:1px solid #e2e8f0;">${escHtml(data.thoi_gian || '—')}</td></tr>
    </table>

    <h3 style="margin:18px 0 8px;color:#26275D;font-size:15px;">📝 Mô tả vụ việc</h3>
    <div style="background:#f8fafc;padding:12px 14px;border-radius:4px;white-space:pre-wrap;font-size:14px;line-height:1.6;">${escHtml(data.noi_dung)}</div>

    <h3 style="margin:18px 0 8px;color:#26275D;font-size:15px;">🎯 Mong muốn giải quyết</h3>
    <div style="background:#f8fafc;padding:12px 14px;border-radius:4px;white-space:pre-wrap;font-size:14px;line-height:1.6;">${escHtml(data.mong_muon || '(Không nêu)')}</div>

    <div style="background:#fef3c7;border:1px solid #fbbf24;border-radius:6px;padding:12px;margin-top:18px;font-size:13px;color:#78350f;">
      <strong>⚠️ Hành động cần thực hiện (theo SLA):</strong><br>
      • <strong>Trong 3 ngày làm việc</strong>: gửi xác nhận tiếp nhận đến người khiếu nại (đã tự động gửi email xác nhận kèm mã ${escHtml(maKhieuNai)}).<br>
      • <strong>Trong 5 ngày tiếp theo</strong>: phân loại mức độ và phân công điều tra viên.<br>
      • <strong>Trong 30 ngày làm việc</strong>: gửi văn bản trả lời chính thức (có thể gia hạn lên 60 ngày nếu phức tạp).<br>
      • Nếu liên quan <strong>an toàn học sinh</strong>: báo CT HĐT trong 2 giờ, phản hồi sơ bộ trong 24 giờ.<br>
      • Nếu là <strong>yêu cầu dữ liệu cá nhân</strong>: chuyển ngay đầu mối dữ liệu cá nhân, trả lời không quá 05 ngày làm việc (Luật 91/2025).
    </div>

    <table style="width:100%;border-collapse:collapse;font-size:12px;color:#64748b;margin-top:18px;">
      <tr><td style="padding:4px 8px;">Gửi lúc</td><td style="padding:4px 8px;">${escHtml(submittedAt)} (giờ VN)</td></tr>
      <tr><td style="padding:4px 8px;">IP</td><td style="padding:4px 8px;font-family:monospace;">${escHtml(ipAddr)}</td></tr>
      <tr><td style="padding:4px 8px;">User-Agent</td><td style="padding:4px 8px;font-family:monospace;font-size:11px;">${escHtml(userAgent.slice(0, 200))}</td></tr>
      <tr><td style="padding:4px 8px;">Trang gửi</td><td style="padding:4px 8px;"><a href="${escHtml(data.page || '')}">${escHtml(data.page || '—')}</a></td></tr>
    </table>
  </div>
</div>`.trim();

  // === Email xác nhận cho NGƯỜI KHIẾU NẠI ===
  const userSubject = `[Trường Việt Anh] Đã tiếp nhận đơn khiếu nại của bạn — Mã ${maKhieuNai}`;
  const userBody = `
<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;">
  <div style="background:linear-gradient(135deg,#26275D,#1e3a8a);color:#fff;padding:24px 20px;border-radius:8px 8px 0 0;text-align:center;">
    <h2 style="margin:0;font-size:20px;">✓ Đã tiếp nhận đơn khiếu nại</h2>
    <p style="margin:10px 0 0;font-size:14px;opacity:0.9;">Hệ thống Trường Việt Anh</p>
  </div>
  <div style="background:#fff;padding:24px 20px;border:1px solid #e2e8f0;border-top:none;border-radius:0 0 8px 8px;">
    <p style="font-size:15px;color:#0f172a;margin:0 0 16px;">Kính gửi <strong>${escHtml(name)}</strong>,</p>
    <p style="font-size:14px;color:#334155;line-height:1.6;margin:0 0 16px;">Trường Việt Anh đã nhận được đơn khiếu nại của quý vị. Mã khiếu nại để tra cứu và bổ sung tài liệu:</p>

    <div style="background:#f0fdf4;border:2px dashed #10b981;border-radius:8px;padding:18px;text-align:center;margin:16px 0;">
      <p style="margin:0 0 6px;font-size:13px;color:#065f46;">MÃ KHIẾU NẠI</p>
      <p style="margin:0;font-family:'Courier New',monospace;font-size:22px;font-weight:800;color:#065f46;letter-spacing:0.05em;">${escHtml(maKhieuNai)}</p>
    </div>

    <h3 style="color:#26275D;font-size:15px;margin:20px 0 10px;">⏱ Thời hạn cam kết</h3>
    <ul style="font-size:14px;color:#334155;line-height:1.7;padding-left:20px;margin:0;">
      <li>Xác nhận tiếp nhận & phân công đầu mối: <strong>03 ngày làm việc</strong></li>
      <li>Văn bản trả lời chính thức: tối đa <strong>30 ngày làm việc</strong> (có thể gia hạn 60 ngày với vụ phức tạp — sẽ thông báo trước)</li>
      <li>Yêu cầu liên quan dữ liệu cá nhân: không quá <strong>05 ngày làm việc</strong></li>
      <li>Khẩn cấp an toàn học sinh: phản hồi sơ bộ trong <strong>24 giờ</strong></li>
    </ul>

    <h3 style="color:#26275D;font-size:15px;margin:20px 0 10px;">📎 Gửi tài liệu bổ sung</h3>
    <p style="font-size:14px;color:#334155;line-height:1.6;margin:0;">Nếu quý vị có tài liệu, hình ảnh, video chứng cứ, vui lòng gửi qua email <a href="mailto:${KHIEU_NAI_DPO_EMAIL}" style="color:#26275D;font-weight:600;">${KHIEU_NAI_DPO_EMAIL}</a> và <strong>ghi rõ mã ${escHtml(maKhieuNai)}</strong> trong tiêu đề email.</p>

    <div style="background:#fef3c7;padding:12px 16px;margin:20px 0;border-radius:4px;">
      <p style="margin:0;font-size:14px;color:#78350f;line-height:1.5;">
        <strong>⚠️ Nếu khẩn cấp về an toàn học sinh</strong>, vui lòng gọi ngay Hotline <a href="tel:0916961409" style="color:#b45309;font-weight:800;">0916&nbsp;961&nbsp;409</a> để được hỗ trợ ngay.
      </p>
    </div>

    <h3 style="color:#26275D;font-size:15px;margin:20px 0 10px;">🤝 Cam kết của Trường</h3>
    <ul style="font-size:14px;color:#334155;line-height:1.7;padding-left:20px;margin:0;">
      <li><strong>Bảo mật</strong> danh tính người khiếu nại theo Quy trình v1.0</li>
      <li><strong>Không trả thù</strong> dưới bất kỳ hình thức nào với người khiếu nại có thiện chí</li>
      <li><strong>Miễn phí</strong> hoàn toàn quá trình tiếp nhận và giải quyết</li>
    </ul>

    <p style="font-size:14px;color:#334155;margin:20px 0 0;line-height:1.6;">Trân trọng,<br><strong>Ban Pháp chế — Hệ thống Trường Việt Anh</strong><br>Email: <a href="mailto:${KHIEU_NAI_DPO_EMAIL}" style="color:#26275D;">${KHIEU_NAI_DPO_EMAIL}</a> · Hotline: <a href="tel:0916961409" style="color:#26275D;">0916 961 409</a></p>

    <p style="font-size:12px;color:#94a3b8;margin-top:20px;text-align:center;border-top:1px solid #e2e8f0;padding-top:14px;">Email tự động xác nhận từ <a href="https://truongvietanh.com/khieu-nai" style="color:#94a3b8;">truongvietanh.com/khieu-nai</a> · Vui lòng không reply email này.</p>
  </div>
</div>`.trim();

  // === Gửi 2 email song song ===
  // Email 1: nội bộ (DPO + hiệu trưởng cơ sở + CC chủ tịch)
  // Email 2: xác nhận cho người khiếu nại
  const internalTo = [{ email: KHIEU_NAI_DPO_EMAIL, name: 'Ban Pháp chế Việt Anh' }];
  if (dauMoi.email && dauMoi.email !== KHIEU_NAI_DPO_EMAIL) {
    internalTo.push({ email: dauMoi.email, name: dauMoi.ten });
  }

  const sendInternal = fetch('https://api.mailchannels.net/tx/v1/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      personalizations: [{
        to: internalTo,
        cc: [{ email: KHIEU_NAI_CHU_TICH_EMAIL, name: 'Chủ tịch HĐT' }],
      }],
      from: { email: 'phap-che@truongvietanh.com', name: 'Hệ thống Khiếu nại Việt Anh' },
      reply_to: { email: email, name: name },
      subject: internalSubject,
      content: [{ type: 'text/html', value: internalBody }],
    }),
  }).catch(() => null);

  const sendUser = fetch('https://api.mailchannels.net/tx/v1/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      personalizations: [{ to: [{ email: email, name: name }] }],
      from: { email: 'phap-che@truongvietanh.com', name: 'Trường Việt Anh - Ban Pháp chế' },
      reply_to: { email: KHIEU_NAI_DPO_EMAIL, name: 'DPO Trường Việt Anh' },
      subject: userSubject,
      content: [{ type: 'text/html', value: userBody }],
    }),
  }).catch(() => null);

  await Promise.allSettled([sendInternal, sendUser]);

  return jsonResponse({
    ok: true,
    ma_khieu_nai: maKhieuNai,
    co_so: dauMoi.coSo,
    dau_moi: dauMoi.ten,
    sla: {
      xac_nhan: '3 ngày làm việc',
      phan_hoi: '30 ngày làm việc (tối đa 60 nếu phức tạp)',
      khan_cap: '24 giờ',
      du_lieu_ca_nhan: '05 ngày làm việc',
    },
  });
}

function escHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
}