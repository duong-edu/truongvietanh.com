// Icon và màu của từng công cụ (tự vẽ). Một nguồn cho trang Trạm Tiện Ích và trang từng công cụ.
const svg = (ruot) => `<svg viewBox="0 0 96 96" fill="none" aria-hidden="true" focusable="false">${ruot}</svg>`;

export const HINH = {
  'diem-lop-10': {
    mau: '#c8102e',
    dam: '#8d0b20',
    svg: svg(
      '<path d="M48 18 6 36l42 18 42-18z" fill="#fff"/><path d="M23 46v18c0 7 11 13 25 13s25-6 25-13V46L48 57z" fill="#fff" opacity=".72"/>' +
        '<g class="cc-lac"><path d="M80 40v22" stroke="#ffd60a" stroke-width="5" stroke-linecap="round"/><circle cx="80" cy="68" r="7" fill="#ffd60a"/></g>',
    ),
  },
  'hen-gio-hoc': {
    mau: '#26275d',
    dam: '#15163a',
    svg: svg(
      '<rect x="40" y="6" width="16" height="9" rx="3" fill="#ffd60a"/><path d="m73 20 8 8" stroke="#ffd60a" stroke-width="7" stroke-linecap="round"/>' +
        '<circle cx="48" cy="52" r="36" fill="#fff"/><path d="M48 52V22a30 30 0 0 1 26 45z" fill="#c8102e" opacity=".9"/>' +
        '<g class="cc-quay"><path d="M48 52V28" stroke="#26275d" stroke-width="6" stroke-linecap="round"/></g><circle cx="48" cy="52" r="6" fill="#26275d"/>',
    ),
  },
  'bang-cuu-chuong': {
    mau: '#ffc300',
    dam: '#f4a100',
    chu: '#26275d',
    svg: svg(
      '<g class="cc-noi"><rect x="6" y="12" width="40" height="40" rx="11" fill="#fff"/><text x="26" y="42" font-size="30" font-weight="800" text-anchor="middle" fill="#26275d">7</text></g>' +
        '<g class="cc-noi cc-noi--2"><rect x="50" y="44" width="40" height="40" rx="11" fill="#26275d"/><text x="70" y="74" font-size="30" font-weight="800" text-anchor="middle" fill="#fff">8</text></g>' +
        '<path d="m60 18 18 18m0-18L60 36" stroke="#c8102e" stroke-width="8" stroke-linecap="round"/><path d="M16 66h22M16 78h22" stroke="#26275d" stroke-width="8" stroke-linecap="round"/>',
    ),
  },
  'dem-nguoc': {
    mau: '#6d28d9',
    dam: '#4c1d95',
    svg: svg(
      '<rect x="10" y="16" width="76" height="70" rx="12" fill="#fff"/><path d="M10 28c0-7 5-12 12-12h52c7 0 12 5 12 12v8H10z" fill="#ffd60a"/>' +
        '<path d="M30 8v18M66 8v18" stroke="#fff" stroke-width="7" stroke-linecap="round"/>' +
        '<g class="cc-dap"><path d="m32 62 11 11 22-23" stroke="#6d28d9" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></g>',
    ),
  },
  'chi-phi-nam-hoc': {
    mau: '#047857',
    dam: '#065f46',
    svg: svg(
      '<rect x="10" y="10" width="52" height="76" rx="10" fill="#fff"/><rect x="19" y="20" width="34" height="16" rx="4" fill="#047857"/>' +
        '<g fill="#047857" opacity=".55"><circle cx="24" cy="50" r="5"/><circle cx="36" cy="50" r="5"/><circle cx="48" cy="50" r="5"/><circle cx="24" cy="63" r="5"/><circle cx="36" cy="63" r="5"/><circle cx="48" cy="63" r="5"/><circle cx="24" cy="76" r="5"/><circle cx="36" cy="76" r="5"/></g>' +
        '<g class="cc-noi"><circle cx="69" cy="62" r="21" fill="#ffd60a"/><circle cx="69" cy="62" r="14" stroke="#b7791f" stroke-width="3"/><text x="69" y="70" font-size="22" font-weight="800" text-anchor="middle" fill="#8a5a00">₫</text></g>',
    ),
  },
  'vao-lop': {
    mau: '#0369a1',
    dam: '#075985',
    svg: svg(
      '<path d="M34 22v-6c0-6 6-10 14-10s14 4 14 10v6" stroke="#ffd60a" stroke-width="7" stroke-linecap="round"/>' +
        '<path d="M18 42c0-16 13-24 30-24s30 8 30 24v38c0 5-4 9-9 9H27c-5 0-9-4-9-9z" fill="#fff"/>' +
        '<rect x="28" y="54" width="40" height="25" rx="7" fill="#0369a1"/><path d="M28 40h40" stroke="#0369a1" stroke-width="7" stroke-linecap="round"/><rect x="43" y="51" width="10" height="11" rx="3" fill="#ffd60a"/>',
    ),
  },
  'diem-trung-binh': {
    mau: '#c2410c',
    dam: '#9a3412',
    svg: svg(
      '<g fill="#fff"><rect x="10" y="56" width="18" height="30" rx="5" opacity=".65"/><rect x="39" y="40" width="18" height="46" rx="5" opacity=".82"/><rect x="68" y="26" width="18" height="60" rx="5"/></g>' +
        '<g class="cc-dap"><path d="m27 6 5.3 10.8 11.9 1.7-8.6 8.4 2 11.8L27 33.1l-10.6 5.6 2-11.8-8.6-8.4 11.9-1.7z" fill="#ffd60a"/></g>',
    ),
  },
};
