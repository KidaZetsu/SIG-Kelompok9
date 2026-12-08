import { state } from './store.js';
import { ringkas, prioritas, perRuas, perWilayah, kawasanPadat, kesimpulan, rekomendasi } from './analysis.js';
import { renderSim } from './sim.js';
import { ICON } from './icons.js';
import { water } from './water.js';
import { esc, $, $$, countUp, reveal, toast } from './util.js';

let el, body;
export function mountDashboard(root) {
  el = root;
  if (!$('#db-body', el)) {
    el.innerHTML = `<div class="band" id="db-band"><div class="wrap"><header class="pg-h"><div><p class="eyebrow lt">Keluaran analisis</p><h1>Dashboard keputusan</h1><p class="mut">Ringkasan hasil weighted overlay dari seluruh titik survei. Angka ikut berubah bila admin mengedit data.</p></div><div class="exp"><button class="btn ghost-lt" id="dl">${ICON.download('#fff')}Prioritas (CSV)</button><button class="btn ghost-lt" id="dg">${ICON.download('#fff')}Hasil titik (GeoJSON)</button></div></header></div></div><div class="wrap dash pull" id="db-body"></div>`;
    water($('#db-band')); $('#dl', el).onclick = csv; $('#dg', el).onclick = geojson;
  }
  body = $('#db-body', el); render();
}
export function refreshDashboard() { if (el && body && el.isConnected && $('#db-body', el)) render(); }
function csv() {
  const rows = [['Peringkat', 'Kode', 'Nama', 'Jenis', 'Alamat', 'Kelurahan', 'Kecamatan', 'Skor', 'Kelas', 'Rumah terdampak', 'Rekomendasi']];
  prioritas(state.titik.map(f => f.properties)).forEach((p, i) => rows.push([i + 1, p.Kode, p.Nama_Asli, p.Jenis, p.Alamat, p.Kelurahan, p.Kecamatan, p.Skor_Kerawanan.toFixed(2), p.Kelas_Kerawanan, p.Rumah_Terdampak, rekomendasi(p).join(' ')]));
  const t = rows.map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + t], { type: 'text/csv;charset=utf-8' })); a.download = 'prioritas_penanganan_drainase.csv'; a.click(); toast('Daftar prioritas diunduh.', 'ok');
}
function geojson() {
  const fc = { type: 'FeatureCollection', features: state.titik.map(f => { const { Param, Diedit, Foto, ...p } = f.properties; return { type: 'Feature', geometry: f.geometry, properties: { ...p, Rekomendasi: rekomendasi(f.properties).join(' ') } }; }) };
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(fc, null, 1)], { type: 'application/geo+json' })); a.download = 'hasil_kerawanan_titik.geojson'; a.click(); toast('GeoJSON hasil analisis diunduh.', 'ok');
}
function donut(r) {
  const C = 2 * Math.PI * 64, cols = { Tinggi: '#e5484d', Sedang: '#f0a41a', Rendah: '#1f9d6b' }; let off = 0;
  const arcs = ['Tinggi', 'Sedang', 'Rendah'].map(k => { const len = r.n ? r.kelas[k] / r.n * C : 0, o = off; off += len; return `<circle cx="85" cy="85" r="64" stroke="${cols[k]}" stroke-dasharray="0 ${C.toFixed(1)}" data-len="${len.toFixed(1)}" data-c="${C.toFixed(1)}" stroke-dashoffset="${(-o).toFixed(1)}"/>`; }).join('');
  return `<svg viewBox="0 0 170 170" role="img" aria-label="Sebaran kelas kerawanan"><circle class="c-b" cx="85" cy="85" r="64"/>${arcs}</svg><div class="mid"><b>${r.n}</b><small>titik</small></div>`;
}
function render() {
  const T = state.titik.map(f => f.properties), r = ringkas(T), pr = prioritas(T).slice(0, 10), ruas = perRuas(T).slice(0, 6), kp = kawasanPadat(state.grid, 3), ks = kesimpulan(T, state.grid), wl = perWilayah(T), maxN = Math.max(...wl.map(x => x.n), 1);
  const pct = k => (r.n ? r.kelas[k] / r.n * 100 : 0), maxR = Math.max(...ruas.map(x => x.rata), 3);
  body.innerHTML = `<div class="kpis">
   <div class="kpi rv"><div class="ki">${ICON.pin('#fff')}</div><span>Titik survei</span><b data-n="${r.n}">0</b><small>${r.jenis.Genangan} genangan · ${r.jenis['Drainase Tersumbat']} tersumbat</small></div>
   <div class="kpi hot rv"><div class="ki">${ICON.genangan('#fff')}</div><span>Kerawanan Tinggi</span><b data-n="${r.kelas.Tinggi}">0</b><small>${pct('Tinggi').toFixed(0)}% dari seluruh titik</small></div>
   <div class="kpi rv"><div class="ki">${ICON.home('#fff')}</div><span>Rumah terdampak</span><b data-n="${r.rumah}">0</b><small>estimasi kelompok</small></div>
   <div class="kpi rv"><div class="ki">${ICON.chart('#fff')}</div><span>Rata-rata skor</span><b data-n="${r.rata}" data-d="2">0</b><small>skala 1 sampai 3</small></div></div>
  <div class="cols">
   <section class="card rv"><h2>Sebaran kelas kerawanan</h2><div class="donut">${donut(r)}<ul class="leg">${['Tinggi', 'Sedang', 'Rendah'].map(k => `<li><i class="dot ${k}"></i>${k}<b>${r.kelas[k]}</b></li>`).join('')}</ul></div>
    <h3 class="sp">Kelas menurut jenis titik</h3><table class="tbl"><thead><tr><th>Jenis</th><th>Tinggi</th><th>Sedang</th><th>Rendah</th></tr></thead><tbody>${['Genangan', 'Drainase Tersumbat'].map(j => `<tr><td>${j}</td>${['Tinggi', 'Sedang', 'Rendah'].map(k => `<td>${T.filter(p => p.Jenis === j && p.Kelas_Kerawanan === k).length}</td>`).join('')}</tr>`).join('')}</tbody></table></section>
   <section class="card rv"><h2>Ruas paling rawan</h2><ul class="bars">${ruas.map(x => `<li><div><span>${esc(x.nama)}</span><b>${x.rata.toFixed(2)}</b></div><i style="--w:${x.rata / maxR * 100}%" class="${x.rata > 2.33 ? 'Tinggi' : x.rata >= 1.67 ? 'Sedang' : 'Rendah'}"></i><small>${x.n} titik · ${x.rumah} rumah</small></li>`).join('')}</ul></section></div>
  <section class="card rv"><div class="card-h"><h2>Prioritas penanganan</h2><small class="mut">10 titik teratas menurut skor, lalu rumah terdampak</small></div>
   <div class="tbl-w"><table class="tbl"><thead><tr><th>#</th><th>Titik</th><th>Skor</th><th>Kelas</th><th>Rumah</th><th>Rekomendasi utama</th><th></th></tr></thead><tbody>${pr.map((p, i) => `<tr><td><span class="rk2">${i + 1}</span></td><td><b>${esc(p.Kode)}</b><br><small>${esc(p.Alamat || p.Nama_Asli)}</small></td><td><b>${p.Skor_Kerawanan.toFixed(2)}</b></td><td><span class="tag ${p.Kelas_Kerawanan}">${p.Kelas_Kerawanan}</span></td><td>${p.Rumah_Terdampak}</td><td class="rc">${esc(rekomendasi(p)[0])}</td><td><a class="lnk" href="#peta/${p.Kode}">Lihat di peta</a></td></tr>`).join('')}</tbody></table></div></section>
  <section class="card rv"><div class="card-h"><h2>Perbandingan antar kecamatan</h2><small class="mut">Titik dicocokkan ke batas kelurahan (spatial join)</small></div>
   <div class="tbl-w"><table class="tbl wtab"><thead><tr><th>Kecamatan</th><th>Titik</th><th>Tinggi</th><th>Rata-rata skor</th><th>Rumah</th><th>Kelurahan</th><th></th></tr></thead><tbody>${wl.map(x => `<tr><td>Kec. ${esc(x.nama)}</td><td><span class="mini" style="width:${x.n / maxN * 70}px"></span> <b>${x.n}</b></td><td>${x.tinggi}</td><td><span class="tag ${x.rata > 2.33 ? 'Tinggi' : x.rata >= 1.67 ? 'Sedang' : 'Rendah'}">${x.rata.toFixed(2)}</span></td><td>${x.rumah}</td><td><small>${esc(x.kel.join(', '))}</small></td><td><a class="lnk" href="#peta" data-wil="${esc(x.nama)}">Lihat</a></td></tr>`).join('')}</tbody></table></div>
   <p class="mut sm">Survei hanya mencakup dua kantong yang terpisah jauh (Rumbai dan sekitar tengah kota). Jumlah titik per kecamatan mencerminkan lokasi yang kami survei, jadi perbandingan ini menggambarkan data kami dan belum mewakili kondisi seluruh kecamatan.</p></section>
  <section class="card sim rv" id="sim-host"></section>
  <div class="cols">
   <section class="card rv"><h2>Kawasan prioritas (grid 500 m)</h2><ul class="kp">${kp.map((k, i) => `<li><span class="rk">${i + 1}</span><div><b>${k.jumlah} titik</b><small>${k.pusat[1].toFixed(4)}, ${k.pusat[0].toFixed(4)}</small></div><a class="lnk" href="#peta" data-fly="${k.pusat.join(',')}">Lihat</a></li>`).join('')}</ul><p class="mut sm">Sel dengan titik terbanyak menunjukkan konsentrasi masalah.</p></section>
   <section class="card concl rv"><h2>Kesimpulan untuk keputusan</h2><ol>${ks.map(s => `<li>${esc(s)}</li>`).join('')}</ol></section></div>`;
  $$('[data-n]', body).forEach(b => countUp(b, parseFloat(b.dataset.n), { dec: +(b.dataset.d || 0) }));
  $$('.donut circle[data-len]', body).forEach((c, i) => setTimeout(() => c.setAttribute('stroke-dasharray', `${c.dataset.len} ${c.dataset.c}`), 120 + i * 140));
  reveal(body);
  $$('[data-fly]', body).forEach(a => a.addEventListener('click', () => sessionStorage.setItem('fly', a.dataset.fly)));
  $$('[data-wil]', body).forEach(a => a.addEventListener('click', () => sessionStorage.setItem('wil', a.dataset.wil)));
  renderSim($('#sim-host', body));
}
