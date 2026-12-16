// Ikon khusus tema drainase (garis 3px, tanpa isi), dengan bagian yang bisa dianimasikan lewat CSS.
const S = (c, b) => `<svg class="ic2 ${c}" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${b}</svg>`;
const wave = y => `M6 ${y}c6-5 10-5 13 0s10 5 13 0 10-5 13 0 10 5 13 0`;
export const IC = {
  // jeruji got: bilah bergeser saat disaring
  grate: S('i-grate', `<rect x="7" y="12" width="50" height="40" rx="3"/>${[17, 27, 37, 47].map((x, i) => `<path class="sl s${i}" d="M${x} 19v26"/>`).join('')}<path d="M7 58h50"/>`),
  // bingkai foto dengan garis air
  foto: S('i-foto', `<rect x="7" y="10" width="50" height="42" rx="4"/><circle cx="21" cy="24" r="4"/><path class="wv" d="${wave(41)}"/><path d="M7 58h50"/>`),
  // rambu ukur dengan pelampung
  ukur: S('i-ukur', `<path d="M24 5v54"/><path d="M24 14h11M24 22h6M24 30h11M24 38h6M24 46h11M24 54h6"/><circle class="fl" cx="46" cy="50" r="6"/>`),
  // titik survei: tutup got + bidik
  titik: S('i-titik', `<circle cx="32" cy="32" r="22"/><circle cx="32" cy="32" r="12"/><path d="M32 6v14M32 44v14M6 32h14M44 32h14"/>`),
  // muka air naik
  naik: S('i-naik', `<path d="${wave(44)}"/><path d="${wave(54)}"/><path class="ar" d="M32 34V8M22 18l10-10 10 10"/>`),
  rumah: S('i-rumah', `<path d="M8 30L32 9l24 21"/><path d="M14 27v21h36V27"/><path d="${wave(54)}"/>`),
  skor: S('i-skor', `<path d="M7 46a25 25 0 0 1 50 0"/><path class="nd" d="M32 46l13-15"/><circle cx="32" cy="46" r="3.5"/><path d="M12 46h5M47 46h5M32 21v5"/>`),
  catatan: S('i-catatan', `<path d="M32 6c10 13 17 21 17 31a17 17 0 0 1-34 0C15 27 22 19 32 6z"/><path d="M24 38a8 8 0 0 0 8 8"/>`),
  unduh: S('i-unduh', `<path d="M32 8v32M19 29l13 13 13-13"/><path d="M10 54h44"/>`),
};

// garis kontur topografi (dekorasi): kurva tertutup bergelombang, deterministik
export function contours(seed = 1, n = 9, W = 800, H = 600) {
  const rnd = k => { const x = Math.sin(seed * 97.13 + k * 12.9898) * 43758.5453; return x - Math.floor(x); };
  const cx = W * (0.35 + rnd(1) * 0.3), cy = H * (0.35 + rnd(2) * 0.3);
  const ph = [rnd(3) * 6.28, rnd(4) * 6.28, rnd(5) * 6.28];
  let out = '';
  for (let i = 1; i <= n; i++) {
    const R = i * Math.min(W, H) * 0.062, pts = [];
    for (let a = 0; a < 6.2832; a += 0.2) {
      const r = R * (1 + 0.16 * Math.sin(a * 2 + ph[0] + i * 0.2) + 0.1 * Math.sin(a * 3 + ph[1]) + 0.06 * Math.sin(a * 5 + ph[2] + i * 0.3));
      pts.push([cx + Math.cos(a) * r * 1.35, cy + Math.sin(a) * r * 0.9]);
    }
    out += `<path d="M${pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L')}Z"/>`;
  }
  return `<svg class="cont" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${out}</svg>`;
}
export function wavePath(w, amp, len) {
  let d = `M0 ${amp}`;
  for (let x = 0; x < w * 2; x += len) d += `q${len / 4} ${-amp * 2} ${len / 2} 0t${len / 2} 0`;
  return d + 'V900H0Z';
}
