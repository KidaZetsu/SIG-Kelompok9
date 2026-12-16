// Beranda v9: lembar gambar kerja (plan sheet). Semua visual dihitung dari data survei.
import { esc } from './util.js';
import { IC, contours, wavePath } from './icons2.js';
const COL = { Rendah: '#1f9d6b', Sedang: '#f0a41a', Tinggi: '#e5484d' };
const lines = g => !g ? [] : g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : [];

// Judul: kata "Drainase" diisi air naik (SVG clip), sisanya teks biasa.
export function waterWord(word = 'Drainase') {
  const w1 = wavePath(760, 7, 190), w2 = wavePath(760, 5, 150);
  return `<svg class="ww" viewBox="0 0 760 250" aria-hidden="true"><defs><clipPath id="ww-c"><text x="0" y="228" textLength="760" lengthAdjust="spacingAndGlyphs">${word}</text></clipPath></defs>
  <text class="ww-t" x="0" y="228" textLength="760" lengthAdjust="spacingAndGlyphs">${word}</text>
  <g clip-path="url(#ww-c)"><g class="ww-rise"><g class="ww-a"><path d="${w2}" fill="#0c9db5"/></g><g class="ww-b"><path d="${w1}" fill="#19c3d6" transform="translate(0 10)"/></g></g></g>
  <text class="ww-o" x="0" y="228" textLength="760" lengthAdjust="spacingAndGlyphs">${word}</text></svg>`;
}

// Lembar peta: titik, saluran, penanda prioritas dengan garis tunjuk, skala, arah utara.
export function planMap(titik, drainase, topKode, W = 560, H = 640) {
  const pts = titik.map(f => ({ p: f.properties, c: f.geometry.coordinates }));
  const ls = ((drainase && drainase.features) || []).flatMap(f => lines(f.geometry));
  const all = [...pts.map(x => x.c), ...ls.flat()]; if (!all.length) return '';
  const lat0 = all.reduce((a, c) => a + c[1], 0) / all.length, kx = Math.cos(lat0 * Math.PI / 180);
  const xs = all.map(c => c[0] * kx), ys = all.map(c => c[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const pad = { l: 60, r: 40, t: 70, b: 90 }, s = Math.min((W - pad.l - pad.r) / (x1 - x0 || 1), (H - pad.t - pad.b) / (y1 - y0 || 1));
  const ox = pad.l + ((W - pad.l - pad.r) - (x1 - x0) * s) / 2, oy = pad.t + ((H - pad.t - pad.b) - (y1 - y0) * s) / 2;
  const P = c => [+(ox + (c[0] * kx - x0) * s).toFixed(1), +(H - pad.b - oy + pad.t - (c[1] - y0) * s).toFixed(1)];
  const km = 1000 * s / 111320; // panjang 1 km dalam px
  const path = l => 'M' + l.map(c => P(c).join(' ')).join('L');
  const dr = ls.map((l, i) => `<path class="pl-l" style="--i:${i}" d="${path(l)}" pathLength="1"/>`).join('');
  const dots = pts.map(({ p, c }, i) => { const [x, y] = P(c), k = p.Kelas_Kerawanan;
    return `<a href="#peta/${esc(p.Kode)}" class="pl-p ${k}" data-k="${esc(p.Kode)}" data-t="${esc((p.Alamat || p.Nama_Asli || '') + ', skor ' + (+p.Skor_Kerawanan).toFixed(2))}" style="--i:${i}" aria-label="${esc(p.Kode + ', ' + k)}">
    ${k === 'Tinggi' ? `<circle class="rip" cx="${x}" cy="${y}" r="8"/><circle class="rip r2" cx="${x}" cy="${y}" r="8"/>` : ''}<circle class="hit" cx="${x}" cy="${y}" r="15"/><circle class="dot" cx="${x}" cy="${y}" r="${k === 'Tinggi' ? 6.5 : 5}" fill="${COL[k]}"/></a>`; }).join('');
  // penanda prioritas: label di kiri, garis tunjuk ke titik
  const tops = topKode.map(k => pts.find(x => x.p.Kode === k)).filter(Boolean).map(x => ({ ...x, xy: P(x.c) })).sort((a, b) => a.xy[1] - b.xy[1]);
  let prev = 40; tops.forEach(t => { t.ly = Math.max(prev + 96, Math.min(t.xy[1], H - 160)); if (t === tops[0]) t.ly = Math.max(60, Math.min(t.xy[1], H - 300)); prev = t.ly; });
  const call = tops.map((t, i) => { const nm = String(t.p.Alamat || t.p.Nama_Asli || '').replace(/^Jl\.?\s*/i, ''), lx = 24;
    return `<g class="pl-c" style="--i:${i}"><path class="pl-ld" d="M184 ${t.ly - 10}L${t.xy[0] - 12} ${t.xy[1]}" pathLength="1"/><circle class="pl-rg" cx="${t.xy[0]}" cy="${t.xy[1]}" r="12"/>
    <text class="pl-sk" x="${lx}" y="${t.ly - 16}">${(+t.p.Skor_Kerawanan).toFixed(2)}</text><text class="pl-nm" x="${lx}" y="${t.ly + 2}">${esc(nm.slice(0, 20))}</text><text class="pl-kd" x="${lx}" y="${t.ly + 30}">${esc(t.p.Kode)}, ${t.p.Rumah_Terdampak} rumah</text></g>`; }).join('');
  
  const ticks = Array.from({ length: 9 }, (_, i) => `<path d="M${pad.l + i * (W - pad.l - pad.r) / 8} ${pad.t - 14}v8M${pad.l + i * (W - pad.l - pad.r) / 8} ${H - pad.b + 10}v8"/>`).join('') + Array.from({ length: 9 }, (_, i) => `<path d="M${pad.l - 14} ${pad.t + i * (H - pad.t - pad.b) / 8}h8M${W - pad.r + 6} ${pad.t + i * (H - pad.t - pad.b) / 8}h8"/>`).join('');
  return `<svg class="pl" viewBox="0 0 ${W} ${H}" role="img" aria-label="Lembar peta sebaran titik survei dan saluran drainase"><g class="pl-g"><rect x="${pad.l}" y="${pad.t}" width="${W - pad.l - pad.r}" height="${H - pad.t - pad.b}"/>${Array.from({ length: 7 }, (_, i) => `<path d="M${pad.l + (i + 1) * (W - pad.l - pad.r) / 8} ${pad.t}v${H - pad.t - pad.b}M${pad.l} ${pad.t + (i + 1) * (H - pad.t - pad.b) / 8}h${W - pad.l - pad.r}"/>`).join('')}</g>
  <g class="pl-tk">${ticks}</g><g class="pl-lines">${dr}</g>${call}<g>${dots}</g>
  <g class="pl-sc" transform="translate(${W - pad.r - km} ${H - 44})"><path d="M0 0v8h${km.toFixed(1)}v-8M${(km / 2).toFixed(1)} 4v4"/><text x="0" y="24">0</text><text x="${km.toFixed(1)}" y="24" text-anchor="end">1 km</text></g>
  <g class="pl-n" transform="translate(${pad.l + 4} ${H - 66})"><path d="M0 26L10 0l10 26-10-6z"/><text x="30" y="22">Utara</text></g></svg>`;
}

// Tabung ukur berisi air setinggi proporsi kelas
export function tabung(k, n, total) {
  const pct = total ? n / total : 0, H = 260, y = (1 - Math.max(pct, .06)) * H;
  const ticks = Array.from({ length: 11 }, (_, i) => `<path d="M82 ${14 + i * 24.6}h${i % 5 === 0 ? 16 : 9}"/>`).join('');
  return `<figure class="tube ${k} rv"><svg viewBox="0 0 120 290" aria-hidden="true"><defs><clipPath id="tb-${k}"><path d="M22 14h56v246a28 28 0 0 1-56 0z"/></clipPath></defs>
  <path class="tb-bg" d="M22 14h56v246a28 28 0 0 1-56 0z"/><g clip-path="url(#tb-${k})"><g class="wt" style="--y:${y.toFixed(0)}px"><g class="wt-w"><path d="${wavePath(120, 4, 56)}"/></g></g></g>
  <path class="tb-ln" d="M22 14h56v246a28 28 0 0 1-56 0z"/><g class="tb-tk">${ticks}</g></svg>
  <figcaption><b>${n}</b><span>${k}</span></figcaption></figure>`;
}

// Rambu ukur: penunjuk tinggi air di tepi kiri, naik sesuai gulir
export function rambu() {
  const t = Array.from({ length: 51 }, (_, i) => `<path d="M0 ${i * 10}h${i % 10 === 0 ? 22 : i % 5 === 0 ? 15 : 8}"/>`).join('');
  return `<aside class="rb" aria-hidden="true"><svg viewBox="0 0 40 500" preserveAspectRatio="none"><rect class="rb-w" x="0" y="500" width="40" height="0"/><g class="rb-t">${t}</g></svg><div class="rb-v"><b>0</b><span>cm</span></div></aside>`;
}
let rbOn = null;
export function bindRambu(root) {
  if (rbOn) removeEventListener('scroll', rbOn);
  const rb = root.querySelector('.rb'); if (!rb) return () => {};
  const w = rb.querySelector('.rb-w'), v = rb.querySelector('b'); let raf = 0;
  const upd = () => { raf = 0; if (!root.offsetParent) return; const max = document.documentElement.scrollHeight - innerHeight, p = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0; w.setAttribute('y', 500 - 500 * p); w.setAttribute('height', 500 * p); v.textContent = Math.round(p * 100); };
  const on = () => { if (!raf) raf = requestAnimationFrame(upd); };
  rbOn = on; addEventListener('scroll', on, { passive: true }); upd(); return on;
}

// Alur kerja: pipa dengan tetes air bergerak melewati empat stasiun
export function pipa(steps) {
  const xs = [107.5, 322.5, 537.5, 752.5], d = `M20 60H${xs[3] + 90}`;
  const st = steps.map(([t, p], i) => `<li class="rv" style="--i:${i}"><h3>${esc(t)}</h3><p>${esc(p)}</p></li>`).join('');
  return `<div class="pipe"><svg viewBox="0 0 860 120" aria-hidden="true" preserveAspectRatio="xMidYMid meet"><path class="pp-o" d="${d}"/><path class="pp-i" d="${d}"/>${xs.map((x, i) => `<g class="pp-s" transform="translate(${x} 60)"><circle r="24"/><text y="8" text-anchor="middle">${i + 1}</text></g>`).join('')}
  <path class="pp-d" id="drop" d="M0-9c5 6 8 9 8 13a8 8 0 0 1-16 0c0-4 3-7 8-13z"><animateMotion dur="7s" repeatCount="indefinite" path="${d}" keyPoints="0;1" keyTimes="0;1" calcMode="linear"/></path></svg><ol>${st}</ol></div>`;
}

export function tooltip(root) {
  const tip = document.createElement('div'); tip.className = 'pl-tip'; tip.hidden = true; root.append(tip);
  root.addEventListener('pointerover', e => { const a = e.target.closest && e.target.closest('.pl-p'); if (!a) return; tip.innerHTML = `<b>${esc(a.dataset.k)}</b> ${esc(a.dataset.t)}`; tip.hidden = false; });
  root.addEventListener('pointermove', e => { if (tip.hidden) return; const r = root.getBoundingClientRect(); tip.style.left = Math.min(e.clientX - r.left + 14, r.width - tip.offsetWidth - 8) + 'px'; tip.style.top = e.clientY - r.top + 16 + 'px'; });
  root.addEventListener('pointerout', e => { if (e.target.closest && e.target.closest('.pl-p')) tip.hidden = true; });
}
export { IC, contours };
