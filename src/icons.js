const w = (inner, c = 'currentColor') => `<svg viewBox="0 0 24 24" width="100%" height="100%" fill="${c}" aria-hidden="true">${inner}</svg>`;
export const ICON = {
  expand: c => w('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="' + c + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>', c),
  shrink: c => w('<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" fill="none" stroke="' + c + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>', c),
  link: c => w('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" fill="none" stroke="' + c + '" stroke-width="2" stroke-linecap="round"/>', c),
  play: c => w('<path d="M8 5.5v13l11-6.5z"/>', c),
  info: c => w('<circle cx="12" cy="12" r="9" fill="none" stroke="' + c + '" stroke-width="2"/><path d="M12 11v5.5M12 7.6v.1" stroke="' + c + '" stroke-width="2.2" stroke-linecap="round"/>', c),
  genangan: c => w('<path d="M12 2.8c3.4 4.6 6.4 7.5 6.4 11.2a6.4 6.4 0 0 1-12.8 0c0-3.7 3-6.6 6.4-11.2z"/><path d="M8.6 14.6c.5 1.8 1.7 2.9 3.4 3.2" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none" opacity=".85"/>', c),
  tersumbat: c => w('<rect x="2.5" y="8.2" width="19" height="7.6" rx="2.2"/><rect x="9.2" y="6.4" width="5.6" height="11.2" rx="1.4" fill="#fff" opacity=".9"/><path d="M10.6 9.4l2.8 5.2M13.4 9.4l-2.8 5.2" stroke="' + c + '" stroke-width="1.7" stroke-linecap="round" fill="none"/>', c),
  drainase: c => w('<path d="M3 7h18M3 12h18M3 17h18" stroke="' + c + '" stroke-width="2.4" stroke-linecap="round" fill="none"/>', c),
  area: c => w('<path d="M4 7.5 12 3l8 4.5v9L12 21l-8-4.5z" fill-opacity=".25" stroke="' + c + '" stroke-width="1.8" stroke-linejoin="round"/>', c),
  buffer: c => w('<circle cx="12" cy="12" r="8.5" fill-opacity=".15" stroke="' + c + '" stroke-width="1.8" stroke-dasharray="3 2.4"/><circle cx="12" cy="12" r="2.6"/>', c),
  grid: c => w('<path d="M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18" fill="none" stroke="' + c + '" stroke-width="1.6"/><rect x="9" y="9" width="6" height="6" fill-opacity=".55"/>', c),
  pin: c => w('<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.6" fill="#fff"/>', c),
  close: c => w('<path d="M6 6l12 12M18 6 6 18" stroke="' + c + '" stroke-width="2.2" stroke-linecap="round" fill="none"/>', c),
  edit: c => w('<path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4" fill="none" stroke="' + c + '" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"/>', c),
  camera: c => w('<path d="M4 8h3l1.6-2.4h6.8L17 8h3v11H4z" fill="none" stroke="' + c + '" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="13.2" r="3.2" fill="none" stroke="' + c + '" stroke-width="1.8"/>', c),
  filter: c => w('<path d="M3 5h18l-7 8v6l-4-2v-4z" fill="none" stroke="' + c + '" stroke-width="1.9" stroke-linejoin="round"/>', c),
  layers: c => w('<path d="M12 3 3 8l9 5 9-5zM3 12.5l9 5 9-5M3 16.5l9 5 9-5" fill="none" stroke="' + c + '" stroke-width="1.8" stroke-linejoin="round"/>', c),
  chart: c => w('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2" stroke="' + c + '" stroke-width="2.2" stroke-linecap="round" fill="none"/>', c),
  download: c => w('<path d="M12 4v11M7 11l5 5 5-5M5 20h14" fill="none" stroke="' + c + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>', c)
};
export const WARNA = { Rendah: '#1f9d6b', Sedang: '#f0a41a', Tinggi: '#e5484d', Baik: '#1f9d6b', Buruk: '#e5484d', genangan: '#0e8fd3', tersumbat: '#f26b1d', teal: '#0aa5b8' };
ICON.chev = c => w('<path d="M9 5l7 7-7 7" fill="none" stroke="' + c + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>', c);
ICON.search = c => w('<circle cx="11" cy="11" r="6.5" fill="none" stroke="' + c + '" stroke-width="2"/><path d="M16 16l5 5" stroke="' + c + '" stroke-width="2.2" stroke-linecap="round"/>', c);
ICON.legend = c => w('<circle cx="6" cy="7" r="2.4"/><circle cx="6" cy="17" r="2.4"/><path d="M11 7h10M11 17h10" stroke="' + c + '" stroke-width="2.2" stroke-linecap="round" fill="none"/>', c);
ICON.map = c => w('<path d="M3 6l6-2.5 6 2.5 6-2.5v14.5L15 20.5 9 18l-6 2.5z" fill="none" stroke="' + c + '" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 3.5V18M15 6v14.5" stroke="' + c + '" stroke-width="1.6" fill="none"/>', c);
ICON.photo = c => w('<rect x="3.5" y="5" width="17" height="14" rx="2.4" fill="none" stroke="' + c + '" stroke-width="1.8"/><circle cx="9" cy="10" r="1.7"/><path d="M4 17l5-4.5 3.5 3L16 12l4 4.5" fill="none" stroke="' + c + '" stroke-width="1.7" stroke-linejoin="round"/>', c);
ICON.target = c => w('<circle cx="12" cy="12" r="8" fill="none" stroke="' + c + '" stroke-width="1.9"/><circle cx="12" cy="12" r="3.2"/>', c);
ICON.home = c => w('<path d="M4 11.5 12 5l8 6.5V20H4z" fill="none" stroke="' + c + '" stroke-width="1.9" stroke-linejoin="round"/>', c);
export const svgUrl = (name, color, px = 48) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(ICON[name](color).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace('width="100%" height="100%"', `width="${px}" height="${px}"`));
