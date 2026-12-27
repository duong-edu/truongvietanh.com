/**
 * Đếm lead trên Pancake theo ngày tạo (giờ Việt Nam), cho AEO đọc. Chỉ trả CON SỐ, không trả tên hay số điện thoại.
 * QLead là cột "Đã chuyển đổi". "Form web" là lead có ngoặc trong Diễn giải nguồn MKT, trừ khách nhắn Facebook.
 */
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const text = (field_name, value, exclude = false) => ({ field_name, type: '$enter_value', value, is_filter_exclude: exclude });
const note = (value, exclude) => text('dien_giai_nguon_mkt', value, exclude);

/** Không dính quảng cáo: không có mã quảng cáo, UTM không phải loại trả tiền, nhãn nguồn không ghi "Ads". */
const NO_AD = [
  { field_name: 'ad_id', type: '$having_no_value', is_filter_exclude: false },
  text('utm_medium', 'paid', true),
  text('utm_medium', 'ads', true),
  text('utm_medium', 'cpc', true),
  note('Ads', true),
];

export async function pancakeCounts({ workspaceId, apiKey, from, to, fetcher = fetch }) {
  if (!DATE_RE.test(from || '') || !DATE_RE.test(to || '') || from > to) return { status: 400, body: { error: 'from, to phải là YYYY-MM-DD' } };
  if (!apiKey) return { status: 503, body: { error: 'Chưa nối Pancake' } };
  const created = {
    field_name: 'created_on',
    type: '$date_time',
    value: [new Date(from + 'T00:00:00.000+07:00').toISOString(), new Date(to + 'T23:59:59.999+07:00').toISOString()],
    is_filter_exclude: false,
  };
  const count = async (fields) => {
    const q = new URLSearchParams({ api_key: apiKey, filter: JSON.stringify({ fields }), view_id: 'all', page: '1', view: 'kanban', kanban_field: 'status' });
    const res = await fetcher(`https://crm.pancake.vn/api/workspaces/${workspaceId}/lead/records?${q}`, {
      headers: { Accept: 'application/json', 'User-Agent': 'TruongVietAnh-LeadForm/1.0' },
    });
    const data = (await res.json())?.data;
    const out = {};
    for (const k of ['new', 'nurturing', 'converted']) {
      const n = data?.[k]?.total_entries;
      if (typeof n !== 'number') throw new Error('Pancake trả dữ liệu không đúng dạng');
      out[k] = n;
    }
    return out;
  };
  try {
    const form = [note('(', false), note('Facebook (organic)', true)];
    const [all, web, allNoAd, webNoAd] = await Promise.all(
      [[], form, NO_AD, [...form, ...NO_AD]].map((more) => count([created, ...more])),
    );
    return { status: 200, body: { from, to, all, web, allNoAd, webNoAd } };
  } catch (err) {
    // Không ghi địa chỉ gọi vào log: trong đó có khoá.
    console.error('[pancake-counts]', err?.message === 'Pancake trả dữ liệu không đúng dạng' ? err.message : 'không gọi được Pancake');
    return { status: 502, body: { error: 'Pancake không trả số' } };
  }
}
