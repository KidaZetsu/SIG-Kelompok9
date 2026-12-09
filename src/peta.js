import 'ol/ol.css';
import Map from 'ol/Map.js'; import View from 'ol/View.js';
import TileLayer from 'ol/layer/Tile.js'; import VectorLayer from 'ol/layer/Vector.js';
import LayerGroup from 'ol/layer/Group.js'; import LineString from 'ol/geom/LineString.js'; import { getCenter } from 'ol/extent.js';
import VectorSource from 'ol/source/Vector.js'; import OSM from 'ol/source/OSM.js'; import XYZ from 'ol/source/XYZ.js';
import GeoJSON from 'ol/format/GeoJSON.js'; import Feature from 'ol/Feature.js'; import Point from 'ol/geom/Point.js';
import { Style, Fill, Stroke, Text, Icon, Circle as CircleStyle } from 'ol/style.js';
import { getVectorContext } from 'ol/render.js';
import { defaults as defaultInteractions } from 'ol/interaction.js';
import { fromLonLat } from 'ol/proj.js';
import { inAndOut } from 'ol/easing.js';
import { ScaleLine, Zoom, Attribution } from 'ol/control.js';
import { state, onChange, fotoUrl } from './store.js';
import { PARAM, BOBOT, rekomendasi, ringkas, kelasDari, perWilayah, prioritas, centroid } from './analysis.js';
import { ICON, WARNA, svgUrl } from './icons.js';
import { esc, $, $$, countUp, lightbox, reduced, fmt, toast } from './util.js';
import { openEdit } from './admin.js';

const fmtGj = new GeoJSON({ featureProjection: 'EPSG:3857' });
let map, mounted = false, root;
const L = {}, sel = { kind: null, key: null, feat: null, members: null, arcs: null, t0: 0 }, hov = { f: null };
const filt = { q: '', jenis: '', kondisi: '', kec: new Set(), kelas: new Set(['Rendah', 'Sedang', 'Tinggi']) };
const vis = { titik: true, drainase: true, area: true, kel: true, bufD: false, bufT: false, grid: false };
const KECC = ['25,195,214', '124,92,214', '240,164,26', '229,72,77', '31,157,107', '14,79,124', '214,92,160', '120,160,40', '60,120,220', '200,120,60', '90,90,160', '30,160,170'];
const kecColor = {};
let big = false, wrapEl = null; const tour = { on: false, i: 0, steps: [], prevBig: false };
try { big = localStorage.getItem('sig_big') === '1'; } catch { }
const AREA_C = { 'Kawasan Genangan': '229,72,77', 'Area Sekitar Drainase': '25,195,214', Permukiman: '124,92,214' };
const KC = { Rendah: [31, 157, 107], Sedang: [240, 164, 26], Tinggi: [229, 72, 77] };
const rgba = (c, a) => `rgba(${c},${a})`;
const safe = fn => (...a) => { try { return fn(...a); } catch (e) { console.error('[peta]', e); } };

const lineStyle = f => {
  const k = f.get('Kondisi'), on = f === hov.f || f === sel.feat, w = on ? 7 : 5, dim = sel.kind && !on ? 0.55 : 1;
  const col = { Baik: '31,157,107', Sedang: '240,164,26', Buruk: '229,72,77' }[k] || '120,120,120';
  return [new Style({ stroke: new Stroke({ color: 'rgba(255,255,255,.95)', width: w + 3, lineCap: 'round' }) }), new Style({ stroke: new Stroke({ color: rgba(col, dim), width: w, lineCap: 'round' }) })];
};
const areaStyle = f => {
  const c = AREA_C[f.get('Jenis_Area')] || '120,120,120', on = f === hov.f || f === sel.feat;
  return new Style({ fill: new Fill({ color: rgba(c, on ? 0.34 : 0.17) }), stroke: new Stroke({ color: rgba(c, 0.95), width: on ? 3 : 2, lineDash: [8, 5] }) });
};
const bufStyle = c => new Style({ fill: new Fill({ color: rgba(c, 0.12) }), stroke: new Stroke({ color: rgba(c, 0.85), width: 1.5, lineDash: [4, 4] }) });
const gridStyle = f => {
  const n = f.get('Jumlah_Titik'); if (!n) return null;
  const sc = sel.kind === 'sel', on = sc && f === sel.feat, a = Math.min(0.12 + n * 0.055, 0.6) * (sc && !on ? 0.45 : 1);
  return new Style({ fill: new Fill({ color: rgba('229,72,77', a) }), stroke: new Stroke({ color: 'rgba(229,72,77,.45)', width: 1 }),
    text: new Text({ text: String(n), font: '700 13px Sora, sans-serif', fill: new Fill({ color: '#7a1218' }), stroke: new Stroke({ color: '#fff', width: 3 }) }) });
};
const kelStyle = (f, res) => {
  const k = f.get('Kecamatan'), c = kecColor[k] || '120,120,120', on = !filt.kec.size || filt.kec.has(k);
  const st = new Style({ fill: new Fill({ color: rgba(c, on ? 0.1 : 0.025) }), stroke: new Stroke({ color: rgba(c, on ? 0.7 : 0.25), width: on && filt.kec.size ? 2 : 1.2 }) });
  if (res < 11 && on) st.setText(new Text({ text: f.get('Kelurahan'), font: '600 11px Inter, sans-serif', fill: new Fill({ color: '#0a3556' }), stroke: new Stroke({ color: 'rgba(255,255,255,.9)', width: 3 }), overflow: false }));
  return st;
};
const kecLblStyle = (f, res) => {
  if (res < 11 || res > 200) return null;
  const on = !filt.kec.size || filt.kec.has(f.get('nama')), n = f.get('n');
  return new Style({ text: new Text({ text: 'Kec. ' + f.get('nama') + (n ? '\n' + n + ' titik' : ''), font: '700 12px Sora, sans-serif', fill: new Fill({ color: on ? '#0a3556' : 'rgba(10,53,86,.4)' }), stroke: new Stroke({ color: 'rgba(255,255,255,.92)', width: 4 }), textAlign: 'center' }) });
};
const selStyle = f => {
  if (f.get('role') === 'center') return new Style({ image: new CircleStyle({ radius: 22, fill: new Fill({ color: '#0a3556' }), stroke: new Stroke({ color: '#fff', width: 3 }) }), text: new Text({ text: String(f.get('n')), font: '800 16px Sora, sans-serif', fill: new Fill({ color: '#fff' }) }) });
  return [new Style({ stroke: new Stroke({ color: 'rgba(255,255,255,.95)', width: 7 }) }), new Style({ fill: new Fill({ color: 'rgba(25,195,214,.12)' }), stroke: new Stroke({ color: '#19c3d6', width: 3.5 }) })];
};
function arc(a, b) {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], cx = mx - dy * 0.22, cy = my + dx * 0.22, pts = [];
  for (let i = 0; i <= 20; i++) { const t = i / 20, u = 1 - t; pts.push([u * u * a[0] + 2 * u * t * cx + t * t * b[0], u * u * a[1] + 2 * u * t * cy + t * t * b[1]]); }
  return pts;
}
function match(p) {
  if (!filt.kelas.has(p.Kelas_Kerawanan)) return false;
  if (filt.jenis && p.Jenis !== filt.jenis) return false;
  if (filt.kondisi && p.Kondisi !== filt.kondisi) return false;
  if (filt.kec.size && !filt.kec.has(p.Kecamatan)) return false;
  const q = filt.q.trim().toLowerCase();
  return !q || [p.Kode, p.Nama_Asli, p.Alamat, p.Keterangan, p.Surveyor, p.Jenis].join(' ').toLowerCase().includes(q);
}
const show = p => vis.titik && match(p);
const rad = p => 15 + Math.min(+p.Tinggi_Genangan_cm || 0, 60) / 60 * 7;
const iconCache = {};
const icon = (jenis, scale, op) => { const k = jenis + scale.toFixed(2) + op; return iconCache[k] || (iconCache[k] = new Style({ image: new Icon({ src: svgUrl(jenis === 'Genangan' ? 'genangan' : 'tersumbat', jenis === 'Genangan' ? WARNA.genangan : WARNA.tersumbat), scale, imgSize: [48, 48], opacity: op }) })); };
function pointStyle(f) {
  const p = f.get('p'); if (!show(p)) return null;
  const on = (sel.kind === 'titik' && sel.key === p.Kode) || (sel.kind === 'sel' && sel.members.has(p.Kode)), hv = hov.f === f, dim = sel.kind && !on ? 0.4 : 1;
  const r = rad(p) + (hv ? 3 : 0) + (on ? 5 : 0), kc = KC[p.Kelas_Kerawanan];
  const out = [];
  if (on) out.push(new Style({ image: new CircleStyle({ radius: r + 9, stroke: new Stroke({ color: 'rgba(25,195,214,.45)', width: 6 }) }) }));
  out.push(new Style({ image: new CircleStyle({ radius: r + 1.5, fill: new Fill({ color: 'rgba(8,36,60,.25)' }) }) }));
  out.push(new Style({ image: new CircleStyle({ radius: r, fill: new Fill({ color: `rgba(255,255,255,${dim})` }), stroke: new Stroke({ color: rgba(kc.join(','), dim), width: 4 }) }) }));
  out.push(icon(p.Jenis, (r * 1.2) / 48, dim));
  return out;
}
function pointFeatures() { return state.titik.map(f => { const x = new Feature({ geometry: new Point(fromLonLat(f.geometry.coordinates)) }); x.set('p', f.properties); x.set('Kode', f.properties.Kode); return x; }); }
function counts() {
  const shown = state.titik.filter(f => show(f.properties)).length, c = $('#count-n'); if (c) countUp(c, shown);
  const t = $('#count-t'); if (t) t.textContent = state.titik.length; const b = $('#cnt-titik'); if (b) b.textContent = shown === state.titik.length ? shown : `${shown}/${state.titik.length}`;
  const act = filt.q || filt.jenis || filt.kondisi || filt.kec.size || filt.kelas.size < 3; const r = $('#f-reset'); if (r) r.classList.toggle('show', !!act);
  const em = $('#empty'); if (em) em.hidden = !(shown === 0 && act);
  const fb = $('#filt-badge'); if (fb) { fb.textContent = [filt.q, filt.jenis, filt.kondisi].filter(Boolean).length + (filt.kec.size ? 1 : 0) + (3 - filt.kelas.size); fb.classList.toggle('on', !!act); }
}
const refresh = () => { ['titik', 'drainase', 'area', 'grid', 'kel', 'kecLbl'].forEach(k => L[k] && L[k].changed()); counts(); chips(); };

function fly(coord, zoom = 17) {
  const v = map.getView(), dur = reduced() ? 0 : 1000;
  v.animate({ center: coord, duration: dur, easing: inAndOut });
  v.animate({ zoom: Math.min(v.getZoom(), zoom) - 1.3, duration: dur / 2 }, { zoom, duration: dur / 2 });
}
function hit(pixel) {
  const coord = map.getCoordinateFromPixel(pixel); let best = null, bd = 1e9;
  L.titik.getSource().forEachFeature(f => { const p = f.get('p'); if (!show(p)) return; const px = map.getPixelFromCoordinate(f.getGeometry().getCoordinates()); const d = Math.hypot(px[0] - pixel[0], px[1] - pixel[1]); if (d < Math.max(22, rad(p) + 8) && d < bd) { bd = d; best = f; } });
  if (best) return { kind: 'titik', f: best };
  if (vis.drainase) { const cf = L.drainase.getSource().getClosestFeatureToCoordinate(coord); if (cf) { const cp = map.getPixelFromCoordinate(cf.getGeometry().getClosestPoint(coord)); if (Math.hypot(cp[0] - pixel[0], cp[1] - pixel[1]) <= 12) return { kind: 'drainase', f: cf }; } }
  if (vis.grid) { let c = null; L.grid.getSource().forEachFeature(f => { if (f.get('Jumlah_Titik') && f.getGeometry().intersectsCoordinate(coord)) c = f; }); if (c) return { kind: 'sel', f: c }; }
  if (vis.area) { let a = null; L.area.getSource().forEachFeature(f => { const g = f.getGeometry(); if (g.intersectsCoordinate(coord) && (!a || g.getArea() < a.getGeometry().getArea())) a = f; }); if (a) return { kind: 'area', f: a }; }
  return null;
}
function photos(arr, kode) {
  if (!arr || !arr.length) return `<div class="ph-empty">${ICON.camera('#6b7f8f')}<span>Belum ada foto survei</span>${state.admin && kode ? '<small>Klik "Edit data &amp; foto" untuk menambah</small>' : ''}</div>`;
  const n = arr.length, u = arr.map(fotoUrl);
  return `<div class="gal" data-n="${n}" data-i="0" data-src="${esc(JSON.stringify(u))}"><div class="gal-v" tabindex="0" aria-label="Foto survei, gunakan panah kiri dan kanan"><div class="gal-t">${u.map((x, i) => `<img src="${esc(x)}" ${i ? 'loading="lazy"' : ''} alt="Foto survei ${i + 1} dari ${n}" draggable="false">`).join('')}</div>
   ${n > 1 ? `<button class="gal-n pv" data-gn="-1" aria-label="Foto sebelumnya">&#8249;</button><button class="gal-n nx" data-gn="1" aria-label="Foto berikutnya">&#8250;</button>` : ''}<span class="gal-c">1 / ${n}</span><span class="gal-z">Klik untuk memperbesar</span></div>
   ${n > 1 ? `<div class="gal-th">${u.map((x, i) => `<button type="button" class="${i ? '' : 'on'}" data-gt="${i}" aria-label="Foto ${i + 1}"><img src="${esc(x)}" alt="" loading="lazy" draggable="false"></button>`).join('')}</div>` : ''}</div>`;
}
function galGo(g, i) {
  const n = +g.dataset.n; i = (i + n) % n; g.dataset.i = i;
  $('.gal-t', g).style.transform = `translateX(${-i * 100}%)`; $('.gal-c', g).textContent = `${i + 1} / ${n}`;
  $$('.gal-th button', g).forEach((b, k) => { b.classList.toggle('on', k === i); if (k === i) { const th = b.parentElement; th.scrollTo({ left: b.offsetLeft - (th.clientWidth - b.offsetWidth) / 2, behavior: reduced() ? 'auto' : 'smooth' }); } });
}
const row = (k, v, est) => `<div class="kv"><dt>${k}${est ? '<em class="est" title="Estimasi kelompok">estimasi</em>' : ''}</dt><dd>${esc(v)}</dd></div>`;
function paramBars(p) {
  const val = { Kondisi: p.Kondisi, Tinggi: p.Tinggi_Genangan_cm + ' cm', Jenis: p.Jenis, Jarak: p.Jarak_Drainase_m + ' m', Kepadatan: p.Titik_500m + ' titik lain', Durasi: p.Durasi_Genangan_jam + ' jam', Frekuensi: p.Frekuensi_per_Bulan + 'x', Rumah: p.Rumah_Terdampak + ' rumah' };
  return PARAM.map(a => { const s = p.Param[a.k]; return `<div class="pb"><div class="pb-h"><span>${a.label}</span><b>${esc(val[a.k])}</b></div><div class="pb-t"><i class="on s${s}"></i><i class="${s >= 2 ? 'on s' + s : ''}"></i><i class="${s >= 3 ? 'on s3' : ''}"></i></div><small>${BOBOT[a.k] * 100}%</small></div>`; }).join('');
}
function gauge(p) {
  const C = 2 * Math.PI * 42, k = (p.Skor_Kerawanan - 1) / 2;
  return `<div class="gg k-${p.Kelas_Kerawanan}"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" class="gt"/><circle cx="50" cy="50" r="42" class="gv" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${C.toFixed(1)}" data-to="${(C * (1 - Math.max(0.04, k))).toFixed(1)}"/></svg><div><b>${p.Skor_Kerawanan.toFixed(2)}</b><small>dari 3,00</small></div></div>`;
}
function detailTitik(p) {
  const rec = rekomendasi(p);
  return `<header class="dr-h k-${p.Kelas_Kerawanan}"><div class="tags"><span class="tag ${p.Kelas_Kerawanan}">Kerawanan ${p.Kelas_Kerawanan}</span><span class="tag ghost">${p.Kode}</span>${p.Diedit ? '<span class="tag ghost">diedit admin</span>' : ''}</div><h2>${esc(p.Nama_Asli)}</h2><p class="mut">${esc(p.Jenis)} · ${esc(p.Alamat || '-')}</p></header>
  ${photos(p.Foto, p.Kode)}
  <section class="sc">${gauge(p)}<div class="sc-r"><h3>Rekomendasi tindakan</h3><ul class="rec">${rec.map(r => `<li>${esc(r)}</li>`).join('')}</ul></div></section>
  <section><h3>Rincian skor</h3><div class="pbs">${paramBars(p)}</div></section>
  <section><h3>Data lapangan</h3><dl class="kvs">${row('Kondisi drainase', p.Kondisi)}${row('Keterangan', p.Keterangan || '-')}${row('Tinggi genangan', p.Tinggi_Genangan_cm + ' cm', 1)}${row('Durasi', p.Durasi_Genangan_jam + ' jam', 1)}${row('Frekuensi', p.Frekuensi_per_Bulan + ' kali/bulan', 1)}${row('Rumah terdampak', p.Rumah_Terdampak, 1)}${row('Jarak ke drainase', p.Jarak_Drainase_m + ' m')}${row('Titik lain dalam radius 500 m', p.Titik_500m)}${row('Kelurahan / kecamatan', (p.Kelurahan || '-') + ' · ' + (p.Kecamatan || '-'))}${p.Sel ? `<div class="kv"><dt>Sel grid 500 m</dt><dd><button type="button" class="lnk-b" data-cell="${p.Sel}">${p.Sel} · lihat isi sel</button></dd></div>` : ''}${row('Di dalam area', p.Dalam_Area || '-')}${row('Surveyor', p.Surveyor)}</dl></section>
  <div class="acts"><button class="btn ghost sm" data-share="${p.Kode}">${ICON.link('#0a3556')}Salin tautan titik</button></div>
  ${state.admin ? `<button class="btn pri" data-edit="${p.Kode}">${ICON.edit('#04243b')}Edit data &amp; foto</button>` : ''}`;
}
const detailLine = p => `<header class="dr-h k-${p.Kondisi === 'Buruk' ? 'Tinggi' : 'Sedang'}"><div class="tags"><span class="tag ${p.Kondisi === 'Buruk' ? 'Tinggi' : 'Sedang'}">Kondisi ${esc(p.Kondisi)}</span><span class="tag ghost">${p.Kode}</span></div><h2>${esc(p.Nama_Ruas || p.Nama_Asli)}</h2><p class="mut">Jalur drainase</p></header>${photos(p.Foto)}
  <section><h3>Data saluran</h3><dl class="kvs">${row('Panjang', p.Panjang_m + ' m')}${row('Lebar', p.Lebar_cm + ' cm')}${row('Kedalaman', p.Kedalaman_cm + ' cm')}${row('Sedimentasi', p.Sedimentasi || '-')}${row('Sampah', p.Sampah || '-')}${row('Aliran', p.Aliran || '-')}${row('Surveyor', p.Surveyor)}</dl></section>`;
const detailArea = p => `<header class="dr-h k-Rendah"><div class="tags"><span class="tag ghost">${p.Kode}</span></div><h2>${esc(p.Nama)}</h2><p class="mut">${esc(p.Jenis_Area)}</p></header>${photos(p.Foto)}
  <section><h3>Data area</h3><dl class="kvs">${row('Luas', fmt(p.Luas_m2) + ' m²')}${row('Kondisi', p.Kondisi || '-')}${row('Keterangan', p.Keterangan || '-')}</dl></section>`;
function detailCell(feat, mem) {
  const ps = mem.map(f => f.properties), r = ringkas(ps), id = feat.get('Id'), n = ps.length, kl = kelasDari(r.rata);
  const all = [...state.grid.features].map(f => f.properties.Jumlah_Titik).sort((a, b) => b - a), rank = all.indexOf(n) + 1, mx = all[0];
  const kels = [...new Set(ps.map(p => p.Kelurahan).filter(Boolean))], kecs = [...new Set(ps.map(p => p.Kecamatan).filter(Boolean))];
  const bar = ['Tinggi', 'Sedang', 'Rendah'].map(k => r.kelas[k] ? `<i class="${k}" style="flex:${r.kelas[k]}" title="${k}: ${r.kelas[k]}">${r.kelas[k]}</i>` : '').join('');
  const list = prioritas(ps).map(p => `<li><button type="button" data-goto="${p.Kode}"><i class="dot ${p.Kelas_Kerawanan}"></i><span><b>${esc(p.Kode)}</b> ${esc(p.Alamat || p.Nama_Asli)}<small>${esc(p.Jenis)} · ${p.Rumah_Terdampak} rumah</small></span><em>${p.Skor_Kerawanan.toFixed(2)}</em></button></li>`).join('');
  return `<header class="dr-h k-${kl}"><div class="tags"><span class="tag ghost">Sel grid 500 m</span><span class="tag ghost">${id}</span><span class="tag ${kl}">Rata-rata ${kl}</span></div><h2>Sel ini berisi <span class="big-n">${n}</span> titik survei</h2><p class="mut">${esc(kels.join(', ') || '-')} · Kec. ${esc(kecs.join(', ') || '-')}</p></header>
  <section class="cellst"><div><b>${n}</b><span>titik</span></div><div><b>${r.rata.toFixed(2)}</b><span>rata-rata skor</span></div><div><b>${r.rumah}</b><span>rumah terdampak</span></div><div><b>${r.kelas.Tinggi}</b><span>kelas Tinggi</span></div></section>
  <section><h3>Komposisi kelas kerawanan</h3><div class="stk">${bar}</div><p class="mut sm">Sel terpadat ke-${rank} dari ${all.length} sel berisi (terpadat: ${mx} titik). Makin banyak titik dalam satu sel, makin merah warnanya.</p></section>
  <section><h3>Titik penyusun sel</h3><ul class="mem">${list}</ul></section>
  <section class="cnote"><h3>Cara membaca</h3><p>Sel adalah kotak 500 × 500 m. Garis lengkung dari pusat sel menuju tiap titik menunjukkan titik mana saja yang dihitung. Titik di luar sel dipudarkan. Kepadatan juga dipengaruhi lokasi yang kami survei, jadi sel padat belum tentu paling parah.</p></section>`;
}
function showCell(feat, fit = true) {
  const id = feat.get('Id'), mem = state.titik.filter(f => f.properties.Sel === id), geo = feat.getGeometry(), ext = geo.getExtent(), c = getCenter(ext);
  sel.kind = 'sel'; sel.key = id; sel.feat = feat; sel.members = new Set(mem.map(f => f.properties.Kode));
  sel.arcs = mem.map(f => arc(c, fromLonLat(f.geometry.coordinates))); sel.t0 = Date.now();
  const src = L.sel.getSource(); src.clear();
  const cf = new Feature(geo.clone()); cf.set('role', 'cell'); const mf = new Feature(new Point(c)); mf.set('role', 'center'); mf.set('n', mem.length); src.addFeatures([cf, mf]);
  openDrawer(detailCell(feat, mem)); refresh(); map.render();
  if (fit) setTimeout(() => { map.updateSize(); const e = ext.slice(); mem.forEach(f => { const q = fromLonLat(f.geometry.coordinates); e[0] = Math.min(e[0], q[0]); e[1] = Math.min(e[1], q[1]); e[2] = Math.max(e[2], q[0]); e[3] = Math.max(e[3], q[1]); }); map.getView().fit(e, { padding: [90, 90, 90, 90], duration: reduced() ? 0 : 900, maxZoom: 17, easing: inAndOut }); }, 140);
}
function ensureGrid() { if (vis.grid) return; vis.grid = true; L.grid.setVisible(true); const c = $('[data-layer="grid"]'); if (c) c.checked = true; }
export const bukaSel = safe(id => { const f = state.grid.features.length && L.grid.getSource().getFeatures().find(x => x.get('Id') === id); if (f) { ensureGrid(); showCell(f); } });
function openDrawer(html) {
  const d = $('#drawer'); d.innerHTML = `<button class="dr-ex" aria-label="Perbesar ke tengah layar" title="Perbesar / kecilkan">${ICON.expand('#fff')}</button><button class="dr-x" aria-label="Tutup detail (Esc)">${ICON.close('#fff')}</button><div class="dr-b">${html}</div>`; d.classList.add('open'); $('#dr-bd').classList.toggle('on', big); syncBig();
  requestAnimationFrame(() => requestAnimationFrame(() => $$('.gv', d).forEach(g => g.setAttribute('stroke-dashoffset', g.dataset.to))));
}
function closeDrawer() { $('#drawer').classList.remove('open'); $('#dr-bd').classList.remove('on'); sel.kind = sel.key = sel.feat = sel.members = sel.arcs = null; if (L.sel) L.sel.getSource().clear(); refresh(); }
export const showTitik = safe((kode, doFly) => {
  const f = state.titik.find(x => x.properties.Kode === kode); if (!f) return;
  sel.kind = 'titik'; sel.key = kode; sel.feat = null; sel.members = null; sel.arcs = null; if (L.sel) L.sel.getSource().clear(); openDrawer(detailTitik(f.properties)); refresh();
  if (doFly !== false) fly(fromLonLat(f.geometry.coordinates), 17.5);
});
function showFeature(kind, feat) { sel.members = null; if (L.sel) L.sel.getSource().clear(); sel.kind = kind; sel.key = feat.get('Kode'); sel.feat = feat; openDrawer(kind === 'drainase' ? detailLine(feat.getProperties()) : detailArea(feat.getProperties())); refresh(); }
export const flyLonLat = (c, z = 16.5) => { if (map) fly(fromLonLat(c), z); };

const INFO = k => {
  const T = state.titik.map(f => f.properties), w = perWilayah(T), rb = w.filter(x => x.nama.startsWith('Rumbai')).reduce((a, x) => a + x.n, 0);
  const d = {
    titik: ['Dicatat langsung di lapangan dengan Avenza Maps (29 September sampai 7 Oktober 2026), lengkap dengan foto.', 'Tiap titik dinilai dengan weighted overlay 8 parameter menjadi skor 1 sampai 3, lalu dikelompokkan Rendah, Sedang, atau Tinggi.', 'Menentukan titik mana yang perlu ditangani lebih dulu.', 'Tinggi, durasi, frekuensi, dan rumah terdampak adalah estimasi kelompok.'],
    drainase: ['5 jalur saluran yang ditelusuri dan digambar saat survei.', 'Warna garis mengikuti kondisi saluran (baik, sedang, buruk). Jarak titik ke garis terdekat menjadi salah satu parameter skor.', 'Melihat apakah genangan berada dekat saluran yang bermasalah.', 'Hanya 5 ruas yang disurvei, bukan seluruh jaringan drainase kota.'],
    area: ['5 poligon area (kawasan genangan, sekitar drainase, permukiman) yang digambar saat survei.', 'Setiap titik diperiksa berada di dalam poligon atau tidak (spatial query); hasilnya menjadi kolom "Di dalam area".', 'Memberi konteks kawasan bagi titik survei.', 'Tidak ikut menghitung skor.'],
    bufD: ['5 jalur drainase hasil survei.', 'Setiap garis diberi zona 100 m di kiri dan kanannya, lalu semua zona digabung menjadi satu bentuk (buffer lalu dissolve).', 'Menunjukkan wilayah yang dekat saluran. Titik di luar zona berarti jauh dari saluran.', 'Zona ini hanya visualisasi. Skor memakai jarak titik ke saluran (≤ 100 m skor 3, < 500 m skor 2, selebihnya 1). Radius 100 m adalah asumsi kelompok.'],
    bufT: ['10 titik berjenis Drainase Tersumbat.', 'Setiap titik dibuatkan lingkaran radius 100 m.', 'Menandai area yang kemungkinan terpengaruh sumbatan, sebagai bahan jadwal pembersihan.', 'Bersifat informatif dan tidak masuk skor. Radius 100 m adalah asumsi kelompok.'],
    grid: ['Semua 30 titik survei.', 'Wilayah survei dibagi kotak 500 × 500 m, lalu titik di tiap kotak dihitung. Hanya 19 kotak yang berisi titik (1 sampai 7). Makin banyak titik, makin merah.', 'Menemukan kantong masalah. Klik sebuah sel untuk melihat titik penyusunnya.', 'Berbeda dengan parameter "titik lain dalam radius 500 m" di skor, yang dihitung per titik. Kepadatan juga mencerminkan lokasi yang kami survei.'],
    kel: ['Batas kelurahan dan kecamatan Kota Pekanbaru dari data dosen (58 kelurahan).', 'Tiap titik dicocokkan ke poligon kelurahan (spatial join) untuk mendapat kelurahan dan kecamatan.', `Menjelaskan sebaran survei: ${rb} dari ${T.length} titik ada di Rumbai dan Rumbai Pesisir, sisanya di tengah kota.`, 'Pilih wilayah di bawah untuk memfokuskan peta dan filter. Wilayah di antara keduanya belum disurvei.']
  }[k];
  return `<dl class="infd"><dt>Asal data</dt><dd>${d[0]}</dd><dt>Proses</dt><dd>${d[1]}</dd><dt>Tujuan</dt><dd>${d[2]}</dd><dt>Catatan</dt><dd>${d[3]}</dd></dl>`;
};
function wilData() {
  const w = perWilayah(state.titik.map(f => f.properties)), rb = w.filter(x => x.nama.startsWith('Rumbai')), kota = w.filter(x => !x.nama.startsWith('Rumbai')), sum = a => a.reduce((t, x) => t + x.n, 0);
  return { w, grp: [['Semua', [], state.titik.length], ['Rumbai', rb.map(x => x.nama), sum(rb)], ['Tengah kota', kota.map(x => x.nama), sum(kota)]].filter(g => g[0] === 'Semua' || g[1].length) };
}
function panelHTML() {
  const wd = wilData();
  const layers = [['Data survei', [['titik', 'Titik survei', 'genangan', WARNA.genangan, 'cnt-titik', state.titik.length], ['drainase', 'Jalur drainase', 'drainase', '#c98100', '', state.drainase.features.length], ['area', 'Area survei', 'area', WARNA.teal, '', state.area.features.length]]],
    ['Hasil analisis', [['bufD', 'Buffer 100 m drainase', 'buffer', WARNA.teal, '', state.drainase.features.length + ' zona'], ['bufT', 'Buffer 100 m tersumbat', 'buffer', WARNA.tersumbat, '', state.bufT.features.length + ' titik'], ['grid', 'Kepadatan 500 m', 'grid', WARNA.Tinggi, '', state.grid.features.filter(f => f.properties.Jumlah_Titik).length + ' sel']]]];
  const lyr = ([k, n, ic, c, id, cnt]) => `<li><label><input type="checkbox" data-layer="${k}" ${vis[k] ? 'checked' : ''}><span class="sw"></span><span class="ic">${ICON[ic](c)}</span><span class="ln-n">${n}</span><button type="button" class="qi" data-info="${k}" aria-expanded="false" aria-label="Penjelasan layer ${n}">?</button><b class="cn" ${id ? `id="${id}"` : ''}>${cnt}</b></label><div class="inf" id="inf-${k}" hidden>${INFO(k)}</div></li>`;
  return `<div class="pn-h"><h2>${ICON.map('#0a3556')}Eksplorasi</h2><button class="pn-x" aria-label="Tutup panel">${ICON.close('#0a3556')}</button></div>
  <div class="pn-b">
  <details open class="grp"><summary>${ICON.filter('#0a3556')}Filter titik<span class="bdg" id="filt-badge">0</span></summary><div class="grp-b">
   <label class="fld srch"><span class="sr">Cari titik</span>${ICON.search('#5a7387')}<input id="f-q" type="search" placeholder="Cari kode atau jalan  ( / )"></label>
   <div class="g2"><label class="fld"><span>Jenis</span><select id="f-jenis"><option value="">Semua</option><option>Genangan</option><option>Drainase Tersumbat</option></select></label>
   <label class="fld"><span>Kondisi</span><select id="f-kondisi"><option value="">Semua</option><option>Baik</option><option>Sedang</option><option>Buruk</option></select></label></div>
   <fieldset class="fld"><legend>Kelas kerawanan</legend><div class="chks">${['Tinggi', 'Sedang', 'Rendah'].map(k => `<label class="chk ${k}"><input type="checkbox" data-kelas="${k}" checked><i></i>${k}</label>`).join('')}</div></fieldset>
   <button class="btn ghost sm" id="f-reset" type="button">Reset filter</button></div></details>
  <details open class="grp"><summary>${ICON.target('#0a3556')}Wilayah survei</summary><div class="grp-b"><p class="mut sm" style="margin:0 0 8px">Survei terkonsentrasi di dua wilayah yang terpisah jauh. Pilih wilayah untuk memfokuskan peta dan filter.</p>
   <div class="wil" id="wil">${wd.grp.map(([n, ks, c]) => `<button type="button" class="wc" data-wil="${esc(ks.join('|'))}">${n}<b>${c}</b></button>`).join('')}</div>
   <div class="wil sm">${wd.w.map(x => `<button type="button" class="wc sm" data-wil="${esc(x.nama)}">${esc(x.nama)}<b>${x.n}</b></button>`).join('')}</div>
   <ul class="lyr flat"><li><label><input type="checkbox" data-layer="kel" checked><span class="sw"></span><span class="ic">${ICON.map('#0e4f7c')}</span><span class="ln-n">Batas kelurahan</span><button type="button" class="qi" data-info="kel" aria-expanded="false" aria-label="Penjelasan layer batas kelurahan">?</button><b class="cn">${state.kel.features.length}</b></label><div class="inf" id="inf-kel" hidden>${INFO('kel')}</div></li></ul></div></details>
  ${layers.map(([t, ls]) => `<details open class="grp"><summary>${ICON.layers('#0a3556')}${t}</summary><ul class="lyr">${ls.map(lyr).join('')}</ul></details>`).join('')}
  <details class="grp"><summary>${ICON.map('#0a3556')}Peta dasar</summary><div class="grp-b"><div class="seg" id="seg-base"><button class="on" data-base="osm">Jalan</button><button data-base="terang">Terang</button><button data-base="satelit">Satelit</button></div></div></details></div>`;
}
function chips() {
  $$('[data-wil]').forEach(b => { const ks = b.dataset.wil ? b.dataset.wil.split('|') : []; const on = ks.length === filt.kec.size && ks.every(k => filt.kec.has(k)); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
}
function pointsExt(names) {
  const e = [1e12, 1e12, -1e12, -1e12]; let n = 0;
  state.titik.forEach(f => { if (names.length && !names.includes(f.properties.Kecamatan)) return; const c = fromLonLat(f.geometry.coordinates); e[0] = Math.min(e[0], c[0]); e[1] = Math.min(e[1], c[1]); e[2] = Math.max(e[2], c[0]); e[3] = Math.max(e[3], c[1]); n++; });
  return n ? e : null;
}
export const fokusWil = safe(names => {
  filt.kec = new Set(names); refresh(); if (!map) return;
  const e = pointsExt(names); if (e) { map.updateSize(); map.getView().fit(e, { padding: [80, 80, 80, 80], duration: reduced() ? 0 : 900, maxZoom: 16, easing: inAndOut }); }
});
function legendHTML() {
  return `<button class="lgd-h" id="lgd-t" aria-expanded="true">${ICON.legend('#0a3556')}Legenda<span class="chv">${ICON.chev('#0a3556')}</span></button><div class="lgd-b">
  <div><b>Cincin = kelas kerawanan</b><p><span class="li"><i class="dot Rendah"></i>Rendah</span><span class="li"><i class="dot Sedang"></i>Sedang</span><span class="li"><i class="dot Tinggi"></i>Tinggi</span></p></div>
  <div><b>Ikon = jenis titik</b><p><span class="li"><span class="ic">${ICON.genangan(WARNA.genangan)}</span>Genangan</span><span class="li"><span class="ic">${ICON.tersumbat(WARNA.tersumbat)}</span>Tersumbat</span></p></div>
  <div><b>Garis = kondisi saluran</b><p><span class="li"><i class="ln Baik"></i>Baik</span><span class="li"><i class="ln Sedang"></i>Sedang</span><span class="li"><i class="ln Buruk"></i>Buruk</span></p></div>
  <div><b>Area</b><p><span class="li"><i class="sq" style="--c:229,72,77"></i>Genangan</span><span class="li"><i class="sq" style="--c:25,195,214"></i>Sekitar drainase</span><span class="li"><i class="sq" style="--c:124,92,214"></i>Permukiman</span></p></div>
  <div><b>Kepadatan 500 m</b><p>Makin merah, makin banyak titik. Klik sel untuk melihat isinya.</p></div>
  <div><b>Ukuran ikon</b><p>Makin besar, genangan makin tinggi</p></div></div>`;
}
const setBig = (v, persist = true) => {
  big = v; if (wrapEl) wrapEl.classList.toggle('dr-big', v); if (persist) { try { localStorage.setItem('sig_big', v ? '1' : '0'); } catch { } }
  syncBig();
};
function syncBig() {
  const d = $('#drawer'), b = $('.dr-ex', d); if (b) { b.innerHTML = big ? ICON.shrink('#fff') : ICON.expand('#fff'); b.setAttribute('aria-label', big ? 'Kecilkan ke sisi kanan' : 'Perbesar ke tengah layar'); }
  const bd = $('#dr-bd'); if (bd) bd.classList.toggle('on', big && d.classList.contains('open'));
  setTimeout(() => map && map.updateSize(), 380);
}
async function salin(kode) {
  const url = location.href.split('#')[0] + '#peta/' + kode;
  try { await navigator.clipboard.writeText(url); } catch { const t = document.createElement('textarea'); t.value = url; document.body.append(t); t.select(); try { document.execCommand('copy'); } catch { } t.remove(); }
  toast('Tautan titik ' + kode + ' disalin.', 'ok');
}
// tur temuan
function tourSteps() {
  const T = state.titik.map(f => f.properties), r = ringkas(T), w = perWilayah(T), pr = prioritas(T).slice(0, 3), rb = w.filter(x => x.nama.startsWith('Rumbai')).reduce((a, x) => a + x.n, 0);
  const st = [{ t: 'Gambaran umum', d: `${r.n} titik survei: ${r.kelas.Tinggi} Tinggi, ${r.kelas.Sedang} Sedang, ${r.kelas.Rendah} Rendah. ${rb} titik berada di Rumbai dan Rumbai Pesisir, ${r.n - rb} lainnya tersebar di tengah kota. Wilayah di antaranya belum disurvei.`, run: () => { closeDrawer(); fokusWil([]); } }];
  pr.forEach((p, i) => st.push({ t: `Prioritas ${i + 1}: ${p.Kode}`, d: `${p.Alamat || p.Nama_Asli}, Kec. ${p.Kecamatan}. Skor ${p.Skor_Kerawanan.toFixed(2)} dan ${p.Rumah_Terdampak} rumah terdampak (estimasi). ${rekomendasi(p)[0]}`, run: () => showTitik(p.Kode, true) }));
  const top = [...state.grid.features].sort((a, b) => b.properties.Jumlah_Titik - a.properties.Jumlah_Titik)[0];
  if (top) st.push({ t: 'Kantong masalah terpadat', d: `Sel grid ${top.properties.Id} memuat ${top.properties.Jumlah_Titik} titik. Garis lengkung menghubungkan pusat sel ke tiap titik penyusunnya.`, run: () => bukaSel(top.properties.Id) });
  st.push({ t: 'Dari peta ke keputusan', d: 'Daftar prioritas lengkap, perbandingan antar kecamatan, dan simulasi bobot ada di Dashboard.', run: () => { closeDrawer(); fokusWil([]); }, last: true });
  return st;
}
function tourShow() {
  const s = tour.steps[tour.i], c = $('#tour'); $('#tour-k').textContent = `${tour.i + 1} / ${tour.steps.length}`; $('#tour-t').textContent = s.t; $('#tour-d').textContent = s.d;
  $('[data-tp]', c).disabled = tour.i === 0; $('[data-tn]', c).textContent = s.last ? 'Buka dashboard' : 'Berikutnya';
  $('#tour-dots').innerHTML = tour.steps.map((_, i) => `<i class="${i === tour.i ? 'on' : ''}"></i>`).join('');
  c.classList.remove('swap'); void c.offsetWidth; c.classList.add('swap'); s.run();
}
function tourStart() {
  tour.steps = tourSteps(); tour.i = 0; tour.on = true; tour.prevBig = big; setBig(false, false);
  wrapEl.classList.add('touring'); $('#tour').hidden = false; tourShow();
}
function tourEnd() { if (!tour.on) return; tour.on = false; wrapEl.classList.remove('touring'); $('#tour').hidden = true; setBig(tour.prevBig, false); }
function tourGo(d) {
  const n = tour.i + d; if (n < 0) return; if (n >= tour.steps.length) { tourEnd(); location.hash = '#dashboard'; return; }
  tour.i = n; tourShow();
}
export function mountPeta(el) {
  if (mounted) { setTimeout(() => map.updateSize(), 60); return; }
  mounted = true; root = el;
  [...new Set(state.kel.features.map(f => f.properties.Kecamatan))].forEach((k, i) => (kecColor[k] = KECC[i % KECC.length]));
  el.innerHTML = `<div class="peta"><aside class="panel" id="panel">${panelHTML()}</aside><div class="dr-bd" id="dr-bd"></div>
  <div class="map-wrap"><div id="map" role="application" aria-label="Peta interaktif drainase"></div>
   <button class="pn-tg" id="pn-tg" aria-label="Sembunyikan panel ( [ )" title="Sembunyikan / tampilkan panel  [">${ICON.chev('#fff')}</button>
   <button class="fab" id="btn-panel">${ICON.layers('#04243b')}Eksplorasi</button>
   <button class="tourbtn" id="tour-b" type="button">${ICON.play('#04243b')}Tur temuan</button>
   <div class="tour" id="tour" hidden role="dialog" aria-label="Tur temuan"><div class="tour-h"><span id="tour-k"></span><button type="button" data-tx aria-label="Akhiri tur (Esc)">${ICON.close('#0a3556')}</button></div><h3 id="tour-t"></h3><p id="tour-d"></p><div class="tour-f"><button type="button" class="btn ghost sm" data-tp>Sebelumnya</button><div class="dots" id="tour-dots"></div><button type="button" class="btn pri sm" data-tn>Berikutnya</button></div></div>
   <div class="empty" id="empty" hidden><div class="empty-i">${ICON.filter('#0e4f7c')}</div><h3>Tidak ada titik yang cocok</h3><p>Kombinasi filter saat ini tidak menyisakan satu titik pun. Longgarkan filter atau kembali ke semua titik.</p><button type="button" class="btn pri sm" id="empty-r">Reset filter</button></div>
   <div class="chip" id="count"><b id="count-n">0</b> dari <span id="count-t">0</span> titik tampil</div>
   <div class="lgd" id="lgd">${legendHTML()}</div></div>
  <aside class="drawer" id="drawer" aria-live="polite"></aside></div>`;
  const base = {
    osm: new TileLayer({ source: new OSM(), visible: true }),
    terang: new LayerGroup({ visible: false, layers: [new TileLayer({ source: new XYZ({ url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', attributions: 'Tiles © Esri, HERE, Garmin, OpenStreetMap contributors', maxZoom: 16 }) }), new TileLayer({ source: new XYZ({ url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}', maxZoom: 16 }) })] }),
    satelit: new TileLayer({ source: new XYZ({ url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', attributions: 'Tiles © Esri', maxZoom: 19 }), visible: false })
  };
  const mk = (obj, style, z, v = true) => new VectorLayer({ source: new VectorSource({ features: fmtGj.readFeatures(obj) }), style, zIndex: z, visible: v });
  L.kel = mk(state.kel, kelStyle, 0, vis.kel);
  const kc = {}; state.kel.features.forEach(f => { const k = f.properties.Kecamatan, c = centroid(f.geometry); (kc[k] = kc[k] || []).push(c); });
  L.kecLbl = new VectorLayer({ source: new VectorSource({ features: Object.entries(kc).map(([k, a]) => { const x = new Feature(new Point(fromLonLat([a.reduce((t, c) => t + c[0], 0) / a.length, a.reduce((t, c) => t + c[1], 0) / a.length]))); x.set('nama', k); x.set('n', state.titik.filter(t => t.properties.Kecamatan === k).length); return x; }) }), style: kecLblStyle, zIndex: 6, visible: vis.kel });
  L.sel = new VectorLayer({ source: new VectorSource(), style: selStyle, zIndex: 8, updateWhileAnimating: true, updateWhileInteracting: true });
  L.grid = mk(state.grid, gridStyle, 1, vis.grid); L.area = mk(state.area, areaStyle, 2); L.bufD = mk(state.bufD, bufStyle('25,195,214'), 3, vis.bufD);
  L.bufT = mk(state.bufT, bufStyle('242,107,29'), 4, vis.bufT); L.drainase = mk(state.drainase, lineStyle, 5);
  L.titik = new VectorLayer({ source: new VectorSource({ features: pointFeatures() }), style: pointStyle, zIndex: 10, updateWhileInteracting: true, updateWhileAnimating: true });
  map = new Map({ target: 'map', layers: [...Object.values(base), L.kel, L.grid, L.area, L.bufD, L.bufT, L.drainase, L.kecLbl, L.sel, L.titik],
    controls: [new Zoom(), new ScaleLine({ units: 'metric' }), new Attribution({ collapsible: true })],
    interactions: defaultInteractions({ altShiftDragRotate: false, pinchRotate: false }),
    view: new View({ center: fromLonLat([101.435, 0.535]), zoom: 12, minZoom: 9, maxZoom: 19 }) });
  window.__map = map;
  wrapEl = $('.peta', el); if (big) wrapEl.classList.add('dr-big');
  const ext = L.area.getSource().getExtent().slice();
  state.titik.forEach(f => { const c = fromLonLat(f.geometry.coordinates); ext[0] = Math.min(ext[0], c[0]); ext[1] = Math.min(ext[1], c[1]); ext[2] = Math.max(ext[2], c[0]); ext[3] = Math.max(ext[3], c[1]); });
  map.getView().fit(ext, { padding: [70, 70, 70, 70], duration: 0, maxZoom: 15 });
  // denyut cincin untuk kelas Tinggi (secondary action), digambar di atas layer titik
  L.titik.on('postrender', safe(ev => {
    if (reduced() || !root.offsetParent) return;
    const vc = getVectorContext(ev), t = (ev.frameState.time % 2200) / 2200, cs = sel.kind === 'sel';
    L.titik.getSource().forEachFeature(f => { const p = f.get('p'); if (!show(p)) return; const mem = cs && sel.members.has(p.Kode); if (!mem && (cs || p.Kelas_Kerawanan !== 'Tinggi')) return;
      vc.setStyle(new Style({ image: new CircleStyle({ radius: rad(p) + 2 + t * 24, stroke: new Stroke({ color: mem ? `rgba(25,195,214,${0.85 * (1 - t)})` : `rgba(229,72,77,${0.75 * (1 - t)})`, width: 2.5 }) }) })); vc.drawGeometry(f.getGeometry()); });
    map.render();
  }));
  L.sel.on('postrender', safe(ev => {
    if (sel.kind !== 'sel' || !sel.arcs) return;
    const vc = getVectorContext(ev), t = reduced() ? 1 : Math.min(1, (Date.now() - sel.t0) / 1000);
    sel.arcs.forEach((pts, i) => { const k = Math.min(1, Math.max(0, t * 1.5 - i * 0.07)); if (k <= 0) return; const part = pts.slice(0, Math.max(2, Math.ceil(k * pts.length))), g = new LineString(part);
      vc.setStyle(new Style({ stroke: new Stroke({ color: 'rgba(255,255,255,.95)', width: 5, lineCap: 'round' }) })); vc.drawGeometry(g);
      vc.setStyle(new Style({ stroke: new Stroke({ color: '#0c9db5', width: 2.4, lineDash: [7, 6], lineCap: 'round' }) })); vc.drawGeometry(g); });
    if (t < 1) map.render();
  }));
  let raf = 0;
  map.on('pointermove', safe(e => {
    if (e.dragging) return; if (raf) return;
    raf = requestAnimationFrame(() => { raf = 0; const h = hit(e.pixel), f = h ? h.f : null; if (f !== hov.f) { hov.f = f; refresh(); } map.getTargetElement().style.cursor = f ? 'pointer' : ''; });
  }));
  map.on('singleclick', safe(e => {
    const h = hit(e.pixel);
    if (!h) { if (sel.kind) closeDrawer(); return; }
    if (tour.on) tourEnd();
    if (h.kind === 'titik') showTitik(h.f.get('Kode'), true); else if (h.kind === 'sel') showCell(h.f, true); else showFeature(h.kind, h.f);
  }));
  // panel
  const pn = $('#panel'), wrap = $('.peta', el);
  $('#f-q').addEventListener('input', e => { filt.q = e.target.value; refresh(); });
  $('#f-jenis').addEventListener('change', e => { filt.jenis = e.target.value; refresh(); });
  $('#f-kondisi').addEventListener('change', e => { filt.kondisi = e.target.value; refresh(); });
  $$('[data-kelas]', pn).forEach(c => c.addEventListener('change', () => { c.checked ? filt.kelas.add(c.dataset.kelas) : filt.kelas.delete(c.dataset.kelas); refresh(); }));
  $('#f-reset').addEventListener('click', () => { filt.q = filt.jenis = filt.kondisi = ''; filt.kelas = new Set(['Rendah', 'Sedang', 'Tinggi']); filt.kec = new Set(); $('#f-q').value = ''; $('#f-jenis').value = ''; $('#f-kondisi').value = ''; $$('[data-kelas]', pn).forEach(c => (c.checked = true)); refresh(); });
  $$('[data-layer]', pn).forEach(c => c.addEventListener('change', () => { const k = c.dataset.layer; vis[k] = c.checked; if (k === 'titik') refresh(); else { L[k].setVisible(c.checked); if (k === 'kel') L.kecLbl.setVisible(c.checked); if (k === 'grid' && !c.checked && sel.kind === 'sel') closeDrawer(); } }));
  pn.addEventListener('click', e => { const q = e.target.closest('.qi'); if (q) { e.preventDefault(); e.stopPropagation(); const b = $('#inf-' + q.dataset.info), o = b.hidden; b.hidden = !o; q.setAttribute('aria-expanded', o); q.classList.toggle('on', o); return; } const w = e.target.closest('[data-wil]'); if (w) { const ks = w.dataset.wil ? w.dataset.wil.split('|') : []; fokusWil(ks); } });
  $$('[data-base]', pn).forEach(b => b.addEventListener('click', () => { $$('[data-base]', pn).forEach(x => x.classList.toggle('on', x === b)); Object.entries(base).forEach(([k, l]) => l.setVisible(k === b.dataset.base)); }));
  const setPanel = open => { wrap.classList.toggle('pn-off', !open); pn.classList.toggle('open', open); $('#pn-tg').setAttribute('aria-expanded', open); try { localStorage.setItem('sig_pn', open ? '1' : '0'); } catch { } setTimeout(() => map.updateSize(), 380); };
  const isMobile = () => matchMedia('(max-width:760px)').matches;
  let stored = null; try { stored = localStorage.getItem('sig_pn'); } catch { }
  if (!isMobile() && stored === '0') { wrap.classList.add('pn-off'); }
  const toggle = () => (isMobile() ? pn.classList.toggle('open') : setPanel(wrap.classList.contains('pn-off')));
  $('#pn-tg').addEventListener('click', toggle); $('#btn-panel').addEventListener('click', toggle); $('.pn-x', pn).addEventListener('click', () => pn.classList.remove('open'));
  $('#lgd-t').addEventListener('click', e => { const l = $('#lgd'); l.classList.toggle('shut'); e.currentTarget.setAttribute('aria-expanded', !l.classList.contains('shut')); });
  if (isMobile()) $('#lgd').classList.add('shut');
  const dr = $('#drawer'); let sx = null, sw = false;
  dr.addEventListener('pointerdown', e => { sw = false; sx = e.target.closest('.gal-v') && !e.target.closest('.gal-n') ? e.clientX : null; });
  dr.addEventListener('pointerup', e => { const g = e.target.closest('.gal'); if (sx !== null && g && +g.dataset.n > 1 && Math.abs(e.clientX - sx) > 40) { galGo(g, +g.dataset.i + (e.clientX < sx ? 1 : -1)); sw = true; } sx = null; });
  dr.addEventListener('click', e => {
    if (e.target.closest('.dr-x')) return closeDrawer();
    if (e.target.closest('.dr-ex')) return setBig(!big);
    const gn = e.target.closest('[data-gn]'); if (gn) { const g = gn.closest('.gal'); return galGo(g, +g.dataset.i + +gn.dataset.gn); }
    const gt = e.target.closest('[data-gt]'); if (gt) return galGo(gt.closest('.gal'), +gt.dataset.gt);
    const gi = e.target.closest('.gal-v'); if (gi) { if (sw) { sw = false; return; } const g = gi.closest('.gal'); return lightbox(JSON.parse(g.dataset.src), +g.dataset.i); }
    const go = e.target.closest('[data-goto]'); if (go) return showTitik(go.dataset.goto, true);
    const ce = e.target.closest('[data-cell]'); if (ce) return bukaSel(ce.dataset.cell);
    const sh = e.target.closest('[data-share]'); if (sh) return salin(sh.dataset.share);
    const ed = e.target.closest('[data-edit]'); if (ed) openEdit(ed.dataset.edit);
  });
  $('#dr-bd').addEventListener('click', closeDrawer);
  $('#empty-r').addEventListener('click', () => $('#f-reset').click());
  $('#tour-b').addEventListener('click', () => (tour.on ? tourEnd() : tourStart()));
  $('#tour').addEventListener('click', e => { if (e.target.closest('[data-tx]')) tourEnd(); else if (e.target.closest('[data-tp]')) tourGo(-1); else if (e.target.closest('[data-tn]')) tourGo(1); });
  document.addEventListener('keydown', e => {
    if (document.body.dataset.view !== 'peta' || e.target.closest('input,textarea,select')) { if (e.key === 'Escape' && e.target.id === 'f-q') e.target.blur(); return; }
    if (document.querySelector('.lb') || document.querySelector('.modal')) return;
    if (tour.on) { if (e.key === 'ArrowRight') return tourGo(1); if (e.key === 'ArrowLeft') return tourGo(-1); if (e.key === 'Escape') return tourEnd(); }
    const g = $('.gal', dr); if (g && +g.dataset.n > 1 && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); return galGo(g, +g.dataset.i + (e.key === 'ArrowRight' ? 1 : -1)); }
    if (e.key === '/') { e.preventDefault(); $('#f-q').focus(); } else if (e.key === '[') toggle(); else if (e.key === 'Escape' && sel.kind) closeDrawer();
  });
  chips();
  onChange(safe(() => { if (!mounted) return; L.titik.getSource().clear(); L.titik.getSource().addFeatures(pointFeatures()); refresh();
    if (sel.kind === 'titik') { const f = state.titik.find(x => x.properties.Kode === sel.key); const d = $('#drawer .dr-b'); if (f && d) { d.innerHTML = detailTitik(f.properties); requestAnimationFrame(() => requestAnimationFrame(() => $$('.gv', d).forEach(g => g.setAttribute('stroke-dashoffset', g.dataset.to)))); } } }));
  counts(); setTimeout(() => map.updateSize(), 80);
}
