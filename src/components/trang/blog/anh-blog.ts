/**
 * Ảnh minh hoạ cho thẻ bài ở trang /blog/ (20/12/2026). Phần lớn bài trong CMS chưa có ảnh riêng, nên thẻ nào
 * thiếu ảnh thì lấy một ảnh thật của trường hợp với cấp học hoặc chủ đề của bài. Luật chọn: trong một cửa sổ thẻ
 * liền nhau không có hai thẻ trùng ảnh, ảnh hợp chủ đề được ưu tiên, ảnh lâu chưa dùng được chọn trước.
 * Dùng cả lúc dựng trang lẫn trên trình duyệt (khi lọc, tìm) nên chỉ là JS thuần: không DOM, không fs.
 *
 * Bản v3 (20/12/2026): bỏ 6 ảnh trùng ảnh màn đầu của trang khác (tuyển sinh, liên hệ, chương trình, đánh giá,
 * hình ảnh) hoặc trùng cảnh ảnh bìa blog; thêm 13 ảnh thật từ album của trường (public/images/trang/blog/the-*).
 * Mỗi ảnh có mô tả (alt) riêng.
 */
export type AnhBlog = { src: string; srcset?: string; w: number; h: number; alt: string };

const CDN = 'https://media.truongvietanh.com/images/';
/** Ảnh trong public/images/tin-tuc có hai cỡ 560 và 1000 (cùng bộ ảnh khối "Tin tức theo tuổi" ở trang chủ). */
const tinTuc = (ten: string, alt: string): AnhBlog => ({
  src: `/images/tin-tuc/${ten}-560.webp`,
  srcset: `/images/tin-tuc/${ten}-560.webp 560w, /images/tin-tuc/${ten}-1000.webp 1000w`,
  w: 1000,
  h: 660,
  alt,
});
const haiCo = (goc: string, nho: number, lon: number, w: number, h: number, alt: string): AnhBlog => ({
  src: `${goc}-${nho}.webp`,
  srcset: `${goc}-${nho}.webp ${nho}w, ${goc}-${lon}.webp ${lon}w`,
  w,
  h,
  alt,
});
/** Ảnh mới của trang blog (public/images/trang/blog/the-*.webp), một cỡ. */
const moi = (ten: string, w: number, h: number, alt: string): AnhBlog => ({ src: `/images/trang/blog/${ten}.webp`, w, h, alt });

/** Kho ảnh. Không có 4 ảnh của khối "Ba mẹ thường xem tiếp" (src/data/menu-xem-tiep.ts) và ảnh màn đầu của trang khác. */
export const KHO_ANH: Record<string, AnhBlog> = {
  'mn-vong-tron': tinTuc('3-4', 'Cô giáo và các bé mầm non ngồi thành vòng tròn trên thảm lớp học'),
  'mn-ban-tay': tinTuc('1-2', 'Các bé mầm non nghe cô giáo hướng dẫn trong lớp học'),
  'mn-thu-cong': tinTuc('5', 'Các bé mầm non khoe sản phẩm thủ công cùng cô giáo'),
  'mn-san-choi': haiCo('/images/co-so/mam-non', 640, 1120, 1120, 694, 'Sân cỏ và khu vui chơi ngoài trời của khối mầm non'),
  'mn-be-cuoi': moi('the-be-tien-tieu-hoc-cuoi-800', 800, 533, 'Bé lớp tiền tiểu học cười vui giữa giờ chơi cùng các bạn'),
  'mn-nhom-be': moi('the-nhom-be-tien-tieu-hoc-800', 800, 533, 'Nhóm bé trai lớp tiền tiểu học chơi đùa cùng nhau'),
  'th-ten-lua': tinTuc('6', 'Học sinh tiểu học cười thích thú trong giờ học làm đồ vật'),
  'th-poster': { src: `${CDN}vui-ve-06.webp`, w: 1200, h: 800, alt: 'Học sinh tiểu học cầm bức tranh vẽ chung của cả nhóm' },
  'th-mo-hinh-nha': { src: '/images/steame/mo-hinh-nha-va-xe-800.webp', w: 800, h: 533, alt: 'Mô hình ngôi nhà và chiếc xe học sinh tự làm từ bìa giấy' },
  'th-mo-hinh-cong-vien': { src: '/images/steame/mo-hinh-co-the-cong-vien-800.webp', w: 800, h: 533, alt: 'Mô hình cơ thể người và công viên do học sinh làm' },
  'th-mo-hinh-pho': { src: '/images/steame/mo-hinh-khu-pho-800.webp', w: 800, h: 533, alt: 'Mô hình khu phố học sinh dựng trong giờ STEAM' },
  'th-che-tao': { src: '/images/steame/lop-hoc-che-tao-800.webp', w: 800, h: 533, alt: 'Học sinh tiểu học làm việc nhóm quanh bàn tròn trong lớp chế tạo' },
  'th-thu-cong': moi('the-hai-ban-tieu-hoc-lam-thu-cong-800', 800, 533, 'Hai bạn tiểu học cùng trang trí cốc giấy trong giờ thủ công'),
  'th-lop-1': moi('the-be-lop-1-ngay-chao-don-800', 800, 533, 'Bé vào lớp 1 ngồi bàn học trong ngày chào đón năm học mới'),
  'cs-lop': haiCo('/images/cap-hoc/thcs', 480, 960, 960, 720, 'Học sinh THCS trao đổi bài cùng bạn trong lớp'),
  'cs-doc-sach': tinTuc('11', 'Giáo viên nước ngoài đọc sách tiếng Anh cùng nhóm học sinh'),
  'cs-clil': tinTuc('12-13', 'Học sinh THCS thuyết trình bằng tiếng Anh trước lớp'),
  'cs-mo-hinh': { src: `${CDN}du-an-04.webp`, w: 1200, h: 800, alt: 'Nhóm học sinh khoe mô hình dự án STEM tự làm' },
  'cs-hoi-sach': moi('the-hoc-sinh-doc-sach-ngay-hoi-sach-800', 800, 533, 'Học sinh đọc thử truyện tranh tại Ngày hội sách của trường'),
  'pt-singapore': tinTuc('16-17', 'Học sinh trung học trò chuyện vui vẻ quanh bàn tròn'),
  'pt-tot-nghiep': haiCo('/images/cap-hoc/thpt', 480, 960, 960, 720, 'Học sinh THPT mặc áo tốt nghiệp trong buổi lễ'),
  'pt-nhom': { src: `${CDN}giao-vien-30.webp`, w: 1200, h: 800, alt: 'Giáo viên hướng dẫn nhóm học sinh trung học làm bài trên máy tính' },
  'pt-sach': { src: `${CDN}vui-ve-03.webp`, w: 1200, h: 800, alt: 'Học sinh trung học cầm sách trước cửa thư viện trường' },
  'pt-hoi': moi('the-hoc-sinh-dat-cau-hoi-huong-nghiep-800', 800, 533, 'Học sinh THPT cầm micro đặt câu hỏi trong ngày hội hướng nghiệp'),
  'pt-micro': moi('the-hoc-sinh-cam-micro-huong-nghiep-720', 720, 1080, 'Nữ sinh mỉm cười khi phát biểu trong ngày hội hướng nghiệp'),
  'ta-hung-bien': tinTuc('15', 'Hai học sinh tiểu học thuyết trình tiếng Anh trước bảng'),
  'ta-thuyet-trinh': { src: `${CDN}thuyet-trinh-13.webp`, w: 1200, h: 800, alt: 'Học sinh thuyết trình trước lớp, cô giáo đứng cạnh bảng' },
  'ta-thuyet-trinh-thcs': moi('the-thuyet-trinh-tieng-anh-thcs-800', 800, 534, 'Nữ sinh THCS thuyết trình tiếng Anh trong cuộc thi English Contest'),
  'ta-phong-van': moi('the-phong-van-du-khach-nuoc-ngoai-800', 800, 533, 'Học sinh phỏng vấn một du khách nước ngoài bằng tiếng Anh'),
  'ts-binh-tan': haiCo('/images/co-so/binh-tan', 640, 1120, 1120, 694, 'Toà nhà Trường Việt Anh cơ sở Bình Tân'),
  'ts-phu-huynh': { src: `${CDN}phu-huynh-05.webp`, w: 1200, h: 800, alt: 'Phụ huynh nghe giới thiệu chương trình học trong buổi họp tại trường' },
  'ts-tu-van': { src: `${CDN}phu-huynh-04.webp`, w: 1200, h: 801, alt: 'Phụ huynh và học sinh cùng chia sẻ trong buổi sinh hoạt ở lớp' },
  'ai-hoc-sinh': { src: '/images/chinh-sach-ai/hoc-sinh-dung-ai-co-giao-vien-kem.webp', w: 1200, h: 675, alt: 'Học sinh dùng AI trên máy tính, có giáo viên kèm bên cạnh' },
  'ai-giao-vien': { src: '/images/chinh-sach-ai/tap-huan-giao-vien-ai-soan-de-kiem-tra.webp', w: 1200, h: 675, alt: 'Giáo viên tập huấn dùng AI để soạn đề kiểm tra' },
  'ai-truong': moi('the-hoc-sinh-ai-powered-school-800', 800, 533, 'Ba học sinh chụp ảnh trước bảng AI Powered School của trường'),
  'gd-ban-go': { src: '/images/nguyen-tac/2-ban-go-1100.webp', w: 1100, h: 733, alt: 'Học sinh tiểu học làm đồ thủ công quanh bàn gỗ trong phòng STEAM' },
  'gd-thu-vien': { src: '/images/blog/dear-thu-vien-truong-viet-anh.webp', w: 1200, h: 800, alt: 'Thư viện của trường với kệ sách trắng và vàng' },
  'gd-doc-sach': moi('the-hoc-sinh-doc-sach-ke-vang-720', 720, 724, 'Nữ sinh đọc sách bên kệ sách vàng của thư viện'),
  'ph-workshop': { src: '/images/tam-ly-hoc-duong/clb-tam-ly-workshop-me-and-we.webp', w: 1200, h: 800, alt: 'Học sinh chia sẻ trong buổi workshop Me and We của câu lạc bộ tâm lý' },
  'ph-clb-tam-ly': { src: '/images/tam-ly-hoc-duong/clb-tam-ly-anh-nhom.webp', w: 1200, h: 800, alt: 'Các thành viên câu lạc bộ tâm lý học đường chụp ảnh nhóm' },
  'ph-ba-con': moi('the-ba-va-con-gai-viet-phieu-800', 800, 533, 'Ba và con gái cùng viết phiếu trong buổi họp phụ huynh'),
  'ph-tro-chuyen': moi('the-clb-tam-ly-hai-ban-tro-chuyen-800', 800, 533, 'Hai học sinh trò chuyện trong giờ sinh hoạt câu lạc bộ tâm lý'),
  // Thêm 21/12/2026 (bản gọn): ảnh từ album của trường và 1 ảnh Drive "Hình ảnh Background" (#8)
  'ta-buu-dien': haiCo('/images/trang/blog/the-hoc-sinh-phong-van-truoc-buu-dien', 400, 800, 800, 533, 'Học sinh Trường Việt Anh phỏng vấn du khách nước ngoài trước Bưu điện Thành phố'),
  'gd-dan-tiet': haiCo('/images/trang/blog/the-hoc-sinh-dan-tiet-hoc-truoc-lop', 400, 800, 800, 534, 'Nữ sinh đứng trước lớp dẫn một tiết học do nhóm bạn tự soạn'),
  'ph-om-con': haiCo('/images/trang/blog/the-ba-om-con-gai-hop-phu-huynh', 400, 800, 800, 533, 'Người cha ôm con gái trong buổi họp phụ huynh đầu năm học'),
  'pt-gio-tay': haiCo('/images/trang/blog/the-hoc-sinh-gio-tay-huong-nghiep', 400, 800, 800, 533, 'Học sinh trung học giơ tay hưởng ứng trong buổi hướng nghiệp'),
  'th-lop-gio-tay': haiCo('/images/trang/blog/the-lop-tieu-hoc-gio-tay', 400, 800, 800, 533, 'Lớp tiểu học giơ tay phát biểu trong giờ học'),
  'th-anh-chi-day': haiCo('/images/trang/blog/the-hoc-sinh-lon-dung-lop-cho-cac-em', 400, 800, 800, 533, 'Hai học sinh lớn đứng lớp một tiết cho các em nhỏ hơn'),
};

/* Ảnh thẻ giờ chỉ rộng 96–300px: ảnh nào chưa có cỡ nhỏ (≤ 560px) thì thêm bản 400px trong
   public/images/trang/blog/nho/<mã>-400.webp vào đầu srcset để trình duyệt tải ảnh nhỏ. */
for (const [id, a] of Object.entries(KHO_ANH)) {
  const coNho = a.srcset?.split(',').some((x) => parseInt(x.trim().split(/\s+/)[1], 10) <= 560);
  if (!coNho) a.srcset = `/images/trang/blog/nho/${id}-400.webp 400w, ${a.srcset ?? `${a.src} ${a.w}w`}`;
}

/** Ảnh hợp với từng cấp học / chủ đề (mã chuyên mục ở src/lib/bai-viet/danh-muc.mjs); "chung" dùng khi hết. */
export const NHOM_ANH: Record<string, string[]> = {
  'mam-non': ['mn-vong-tron', 'mn-be-cuoi', 'mn-ban-tay', 'mn-thu-cong', 'mn-nhom-be', 'mn-san-choi'],
  'tieu-hoc': ['th-lop-gio-tay', 'th-ten-lua', 'th-anh-chi-day', 'th-thu-cong', 'th-lop-1', 'th-poster', 'th-che-tao', 'th-mo-hinh-nha', 'th-mo-hinh-cong-vien'],
  thcs: ['cs-lop', 'cs-hoi-sach', 'cs-doc-sach', 'cs-clil', 'cs-mo-hinh'],
  thpt: ['pt-hoi', 'pt-gio-tay', 'pt-singapore', 'pt-tot-nghiep', 'pt-micro', 'pt-nhom', 'pt-sach'],
  'tuyen-sinh': ['ts-phu-huynh', 'ph-ba-con', 'ts-binh-tan', 'ts-tu-van'],
  'noi-tru': ['pt-sach', 'cs-lop', 'gd-doc-sach'],
  'tieng-anh': ['ta-thuyet-trinh-thcs', 'ta-buu-dien', 'pt-singapore', 'ta-hung-bien', 'cs-clil', 'ta-thuyet-trinh', 'cs-doc-sach', 'ta-phong-van'],
  'ai-cong-nghe': ['ai-hoc-sinh', 'ai-giao-vien', 'ai-truong', 'th-che-tao'],
  'giao-duc': ['gd-ban-go', 'gd-dan-tiet', 'gd-doc-sach', 'gd-thu-vien', 'th-mo-hinh-pho', 'cs-doc-sach'],
  'phu-huynh': ['ph-tro-chuyen', 'ph-om-con', 'ph-workshop', 'ph-clb-tam-ly', 'ts-tu-van', 'ph-ba-con'],
  'tin-tuc': ['th-poster', 'pt-tot-nghiep', 'cs-mo-hinh', 'ai-truong'],
  // Ảnh "trung tính" (sách, mô hình, toà nhà, học sinh lớn): bài nào hết ảnh đúng nhóm cũng không bị lệch tuổi
  chung: [
    'gd-thu-vien', 'th-mo-hinh-pho', 'gd-doc-sach', 'cs-hoi-sach', 'th-mo-hinh-nha', 'cs-lop', 'ts-binh-tan',
    'th-mo-hinh-cong-vien', 'cs-mo-hinh', 'pt-sach', 'ai-truong', 'cs-doc-sach', 'ph-tro-chuyen', 'pt-hoi',
    'gd-ban-go', 'mn-san-choi', 'gd-dan-tiet', 'pt-gio-tay',
  ],
};

/** Hết ảnh đúng nhóm thì mượn nhóm gần nhất (bài du học mượn ảnh học sinh lớn, không mượn ảnh mầm non). */
const NHOM_GAN: Record<string, string[]> = {
  'mam-non': ['tieu-hoc'],
  'tieu-hoc': ['mam-non', 'giao-duc'],
  thcs: ['thpt', 'giao-duc'],
  thpt: ['thcs', 'tieng-anh'],
  'tuyen-sinh': ['phu-huynh'],
  'noi-tru': ['thpt', 'thcs'],
  'tieng-anh': ['thpt', 'thcs'],
  'ai-cong-nghe': ['thcs', 'tieu-hoc'],
  'giao-duc': ['thcs', 'tieu-hoc'],
  'phu-huynh': ['tuyen-sinh', 'giao-duc'],
  'tin-tuc': ['tieu-hoc', 'thpt'],
};

export type TheCanAnh = { cap?: string; chude?: string; rieng?: boolean };

/**
 * Gán ảnh cho cả danh sách thẻ theo đúng thứ tự hiện. Trả về mã ảnh cho từng thẻ (null = thẻ có ảnh riêng).
 * `cam`: ảnh đã dùng ở chỗ khác trên trang (màn đầu, các dải chủ đề), không đưa vào lưới.
 * `cua`: trong bao nhiêu thẻ liền nhau thì không được trùng ảnh.
 */
export function ganAnh(ds: TheCanAnh[], cam: string[] = [], cua = 12): (string | null)[] {
  const camSet = new Set(cam);
  const daGan: string[] = [];
  const lanCuoi = new Map<string, number>();
  const cu = (id: string) => lanCuoi.get(id) ?? -1;
  const anhCua = (nhom: string[]) => nhom.flatMap((n) => NHOM_ANH[n] ?? []);
  const chonTrong = (ung: string[], gan: Set<string>) =>
    ung.filter((id) => !gan.has(id)).reduce<string | null>((a, b) => (a === null || cu(b) < cu(a) ? b : a), null);

  return ds.map((t) => {
    if (t.rieng) return null;
    const goc = [t.cap, t.chude].filter((x): x is string => !!x);
    const tang: string[][] = [];
    const daCo = new Set<string>(camSet);
    for (const nhom of [anhCua(goc), anhCua(goc.flatMap((g) => NHOM_GAN[g] ?? [])), NHOM_ANH.chung]) {
      const moi = [...new Set(nhom)].filter((id) => !daCo.has(id));
      moi.forEach((id) => daCo.add(id));
      tang.push(moi);
    }
    const gan = new Set(daGan.slice(-(cua - 1)));
    let id: string | null = null;
    for (const ung of tang) if (!id) id = chonTrong(ung, gan);
    id ??= chonTrong(tang.flat(), new Set()) ?? 'gd-ban-go';
    daGan.push(id);
    lanCuoi.set(id, daGan.length);
    return id;
  });
}

/** Chữ thường, bỏ dấu tiếng Việt (đ → d) để tìm "hoc phi" vẫn ra "học phí". */
export const boDau = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
