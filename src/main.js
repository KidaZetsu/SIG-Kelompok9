import './style.css';
import './style2.css';
import { init, state, onChange, MODE } from './store.js';
import { ringkas, kesimpulan, BOBOT, PARAM, perWilayah, prioritas } from './analysis.js';
import { ICON, WARNA } from './icons.js';
import { $, $$, esc, countUp, reveal, toast } from './util.js';
import { openLogin, doLogout } from './admin.js';
import { mountPeta, showTitik, flyLonLat, fokusWil } from './peta.js';
import { mountDashboard, refreshDashboard } from './dashboard.js';
import { water } from './water.js';
import { waterWord, planMap, tabung, rambu, bindRambu, pipa, tooltip, IC, contours } from './home3.js';

const TIM = [['Rizkie Pratama Sembiring', '2455301169'], ['Jessica Lyra', '2455301085'], ['Ahmad Shalahuddin Al purnamay', '2455301013'], ['Gede Abhita Tangkas Aryasuta Gandi', '2455301073']];
const NAV = [['home', 'Beranda'], ['peta', 'Peta'], ['dashboard', 'Dashboard'], ['metode', 'Metode']];

function shell() {
  $('#root').innerHTML = `<header class="top"><a class="brand" href="#home"><span class="lg">${ICON.genangan('#fff')}</span><span><b>WebGIS Drainase</b><small>Pekanbaru · Kelompok 9</small></span></a>
  <nav id="nav" aria-label="Menu utama"><span class="ind" id="ind"></span>${NAV.map(([k, t]) => `<a href="#${k}" data-nav="${k}">${t}</a>`).join('')}</nav>
  <button class="btn ghost sm" id="adm"></button></header>
  <main id="app"><section id="v-home" class="view"></section><section id="v-peta" class="view"></section><section id="v-dashboard" class="view"></section><section id="v-metode" class="view"></section></main>`;
  $('#adm').onclick = () => (state.admin ? doLogout() : openLogin());
  renderAdminBtn();
}
function renderAdminBtn() {
  const b = $('#adm'); if (!b) return; b.textContent = state.admin ? 'Keluar admin' : 'Login admin'; b.classList.toggle('on', state.admin);
  document.body.classList.toggle('is-admin', state.admin);
}
function home() {
  const T = state.titik.map(f => f.properties), r = ringkas(T), ks = kesimpulan(T, state.grid), foto = T.reduce((a, p) => a + (p.Foto ? p.Foto.length : 0), 0);
  const top = prioritas(T).slice(0, 4), kel = [...new Set(T.map(p => p.Kelurahan).filter(Boolean))];
  const maxS = 3;
  $('#v-home').innerHTML = `${rambu()}<div class="hero" id="hero">${contours(3, 10, 900, 700)}
  <div class="wrap hero-in"><div class="hero-t"><h1 aria-label="Pemetaan Kondisi Drainase dan Potensi Banjir di Kota Pekanbaru"><span class="h1a">Pemetaan kondisi</span>${waterWord('Drainase')}<span class="h1c">dan potensi banjir di Kota Pekanbaru</span></h1>
  <p class="lead">Dari ${r.n} titik survei lapangan, kami memetakan genangan dan saluran tersumbat, lalu mengurutkan mana yang harus ditangani lebih dulu.</p>
  <div class="cta"><a class="btn pri lg" href="#peta">Buka peta</a><a class="btn ghost-lt lg" href="#dashboard">Lihat dashboard</a></div></div>
  <div class="plan" id="plan">${planMap(state.titik, state.drainase, top.slice(0, 3).map(p => p.Kode))}</div></div></div>

  <section class="wrap sec s-find" data-sec="temuan"><div class="s-h"><h2 class="rv">${r.kelas.Tinggi} dari ${r.n} titik masuk kelas kerawanan tinggi</h2><p class="rv">Sekitar ${r.rumah} rumah terdampak, dengan rata-rata skor ${r.rata.toFixed(2)} dari 3,00. Angka rumah masih estimasi kelompok.</p></div>
  <div class="find-g"><div class="tubes">${['Tinggi', 'Sedang', 'Rendah'].map(k => tabung(k, r.kelas[k], r.n)).join('')}</div>
  <div class="queue rv"><h3>Ditangani lebih dulu</h3><ol>${top.map(p => `<li><a href="#peta/${esc(p.Kode)}"><span class="q-n">${p.Kode}</span><span class="q-t"><b>${esc((p.Alamat || p.Nama_Asli).replace(/^Jl\.?\s*/i, 'Jl. '))}</b><small>${esc(p.Kelurahan || '')}, ${p.Rumah_Terdampak} rumah</small></span><span class="q-s ${p.Kelas_Kerawanan}">${(+p.Skor_Kerawanan).toFixed(2)}</span><i style="--w:${(p.Skor_Kerawanan / maxS * 100).toFixed(0)}%"></i></a></li>`).join('')}</ol></div></div></section>

  <section class="wrap sec s-fit" data-sec="fitur"><h2 class="rv">Yang bisa kamu lakukan di peta</h2><div class="fit-g">${[['grate', 'Saring titik', 'Pilih jenis titik, kondisi saluran, dan kelas kerawanan. Nyalakan buffer atau grid kepadatan untuk melihat polanya.'], ['foto', 'Buka foto lapangan', 'Setiap titik, jalur, dan area punya foto survei. Geser, perbesar, atau bandingkan antar titik.'], ['ukur', 'Ambil keputusan', 'Lihat urutan prioritas, ruas paling rawan, dan rekomendasi tindakan. Hasilnya bisa diunduh.']].map(([ic, t, d]) => `<article class="fit rv"><div class="fit-i">${IC[ic]}</div><h3>${t}</h3><p>${d}</p></article>`).join('')}</div></section>

  <section class="wrap sec s-flow" data-sec="alur"><h2 class="rv">Dari lapangan sampai keputusan</h2>${pipa([['Survei lapangan', 'Titik, jalur drainase, dan area direkam dengan Avenza Maps beserta foto.'], ['Analisis spasial', 'Buffer 100 m, spatial join, grid kepadatan 500 m, lalu weighted overlay.'], ['Peta interaktif', 'OpenLayers dengan filter, popup foto, dan layer analisis.'], ['Keputusan', 'Urutan prioritas, ruas rawan, dan rekomendasi tindakan.']])}</section>

  <section class="wrap sec s-tim" data-sec="tim"><h2 class="rv">Kelompok 9, kelas 3TIA</h2><div class="tags">${TIM.map(([n, id], i) => `<div class="tag-id rv" style="--r:${[-2.2, 1.4, -1, 2][i]}deg"><i class="hole"></i><span class="ini">${n[0]}</span><b>${n}</b><small>${id}</small></div>`).join('')}</div><p class="dosen rv">Dosen pengampu Mardhiah Fadli S.T., M.T. ILB Ahmad Ali Munawar S.Tr.Kom.</p></section>

  <footer class="ft" id="foot">${contours(8, 12, 1200, 500)}<div class="wrap ft-top"><h2>Petanya sudah siap dijelajahi.</h2><a class="btn pri lg" href="#peta">Buka peta</a></div>
  <div class="wrap ft-cols"><div class="ft-nav"><b>Jelajahi</b><a href="#home">Beranda</a><a href="#peta">Peta</a><a href="#dashboard">Dashboard</a><a href="#metode">Metode</a></div>
  <div><b>Data</b><p>Survei lapangan 29 September sampai 7 Oktober 2026. Batas wilayah dari data dosen. Peta dasar OpenStreetMap dan Esri.</p></div>
  <div><b>Proyek</b><p>Mata kuliah Sistem Informasi Geografis, Teknik Informatika, Politeknik Caltex Riau, 2026. Dibangun dengan OpenLayers.</p></div></div>
  <div class="ft-word" aria-hidden="true"><svg viewBox="0 0 1200 230" preserveAspectRatio="xMidYMax meet"><text x="0" y="214" textLength="1200" lengthAdjust="spacingAndGlyphs">Drainase</text></svg></div></footer>`;
  water($('#hero'), { tone: 'flat' }); tooltip($('#plan')); bindRambu($('#v-home'));
  $$('[data-n]', $('#v-home')).forEach(b => countUp(b, +b.dataset.n)); reveal($('#v-home'));
}
function metode() {
  const bobot = PARAM.map(a => `<tr><td>${a.label}</td><td><div class="wb"><i style="--w:${(BOBOT[a.k] / 0.2 * 100).toFixed(0)}%"></i><b>${Math.round(BOBOT[a.k] * 100)}%</b></div></td></tr>`).join('');
  $('#v-metode').innerHTML = `<div class="band" id="mt-band">${contours(11, 9, 1200, 420)}<div class="wrap"><header class="pg-h"><div><h1>Metode dan keterbatasan</h1><p class="mut">Cara skor dihitung dan batas yang perlu dipahami sebelum memakai hasilnya.</p></div></header></div></div><div class="wrap dash pull">
  <div class="cols"><section class="card rv"><h2>Bobot weighted overlay</h2><table class="tbl"><thead><tr><th>Parameter</th><th>Bobot</th></tr></thead><tbody>${bobot}</tbody></table><p class="mut sm">Skor tiap parameter 1 (rendah) sampai 3 (tinggi), dikalikan bobot, lalu dijumlahkan. Rendah di bawah 1,67; Sedang 1,67 sampai 2,33; Tinggi di atas 2,33.</p></section>
  <section class="card rv"><h2>Aturan skor</h2><table class="tbl"><thead><tr><th>Parameter</th><th>1</th><th>2</th><th>3</th></tr></thead><tbody><tr><td>Kondisi</td><td>Baik</td><td>Sedang</td><td>Buruk</td></tr><tr><td>Tinggi</td><td>≤ 10 cm</td><td>11–30</td><td>&gt; 30</td></tr><tr><td>Jenis</td><td>-</td><td>Genangan</td><td>Tersumbat</td></tr><tr><td>Jarak drainase</td><td>≥ 500 m</td><td>&lt; 500 m</td><td>≤ 100 m</td></tr><tr><td>Kepadatan (titik lain dalam radius 500 m)</td><td>0</td><td>1–2</td><td>≥ 3 titik</td></tr><tr><td>Durasi</td><td>≤ 12 jam</td><td>13–24</td><td>&gt; 24</td></tr><tr><td>Frekuensi</td><td>≤ 6</td><td>7–9</td><td>≥ 10</td></tr><tr><td>Rumah</td><td>≤ 2</td><td>3–5</td><td>&gt; 5</td></tr></tbody></table></section></div>
  <section class="card rv"><h2>Keterbatasan yang perlu dibaca</h2><ul class="rec cat"><li>Tinggi genangan, durasi, frekuensi, dan rumah terdampak adalah estimasi kelompok, bukan hasil pengukuran alat.</li><li>Bobot dan aturan skor adalah asumsi peneliti dan belum divalidasi dengan data kejadian banjir resmi.</li><li>Data hanya mencakup titik yang disurvei pada 29 September sampai 7 Oktober 2026, sehingga tidak mewakili seluruh Kota Pekanbaru.</li><li>Survei hanya mencakup dua kantong yang terpisah jauh (Rumbai dan Rumbai Pesisir, serta beberapa titik di tengah kota), sehingga jumlah titik per kecamatan tidak mewakili seluruh wilayah.</li><li>Parameter kepadatan dihitung per titik (jumlah titik lain dalam radius 500 m) dan berbeda dengan sel grid 500 m yang menghitung titik dalam kotak. Keduanya juga dipengaruhi lokasi yang kami survei.</li><li>Zona buffer 100 m (drainase dan tersumbat) bersifat visualisasi dan tidak masuk skor; radius 100 m adalah asumsi.</li><li>Analisis tidak memodelkan hidrologi dan hidraulika (curah hujan, debit, kapasitas saluran).</li></ul></section>
  <section class="card rv"><h2>Penyimpanan data</h2><p>Mode saat ini: <b>${MODE === 'supabase' ? 'Supabase (database dan penyimpanan foto di cloud)' : 'lokal (perubahan admin tersimpan di browser ini)'}</b>. Data survei dasar berupa GeoJSON; suntingan admin (atribut dan foto) tersimpan terpisah sehingga data asli tetap utuh dan dapat dipulihkan.</p></section></div>`;
  water($('#mt-band'), { tone: 'flat' }); reveal($('#v-metode'));
}
function moveInd() { const a = $('[data-nav].on'), i = $('#ind'); if (!a || !i) return; i.style.width = a.offsetWidth + 'px'; i.style.transform = `translateX(${a.offsetLeft}px)`; }
addEventListener('resize', moveInd);
document.addEventListener('pointerdown', e => { const b = e.target.closest('.btn,.fab'); if (!b || b.disabled) return; const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2, s = document.createElement('span'); s.className = 'ink'; s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`; b.append(s); setTimeout(() => s.remove(), 650); });
document.addEventListener('pointermove', e => { const t = e.target.closest && e.target.closest('.hero-s div'); if (!t || matchMedia('(prefers-reduced-motion: reduce)').matches) return; const r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; t.style.transform = `rotateY(${x * 10}deg) rotateX(${-y * 10}deg)`; });
document.addEventListener('pointerout', e => { const t = e.target.closest && e.target.closest('.hero-s div'); if (t) t.style.transform = ''; });
let mounted = {};
function route() {
  const [name = 'home', arg] = (location.hash.slice(1) || 'home').split('/'); const v = NAV.some(n => n[0] === name) ? name : 'home';
  $$('.view').forEach(s => s.classList.toggle('on', s.id === 'v-' + v));
  $$('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === v));
  document.body.dataset.view = v; moveInd();
  if (v === 'peta') { mountPeta($('#v-peta')); if (arg) setTimeout(() => showTitik(arg), 150); const wl = sessionStorage.getItem('wil'); if (wl) { sessionStorage.removeItem('wil'); setTimeout(() => fokusWil(wl.split('|')), 250); } const fl = sessionStorage.getItem('fly'); if (fl) { sessionStorage.removeItem('fly'); setTimeout(() => flyLonLat(fl.split(',').map(Number), 16), 150); } }
  if (v === 'dashboard') mountDashboard($('#v-dashboard'));
  if (v !== 'peta') scrollTo({ top: 0 });
  document.title = (v === 'home' ? '' : NAV.find(n => n[0] === v)[1] + ' · ') + 'WebGIS Drainase Pekanbaru';
}
async function start() {
  try { await init(); } catch (e) { $('#root').innerHTML = `<div class="boot err"><span>Data gagal dimuat. Pastikan folder public/data ada, lalu muat ulang halaman.</span><small>${esc(e.message)}</small></div>`; return; }
  shell(); home(); metode();
  onChange(() => { renderAdminBtn(); refreshDashboard(); });
  addEventListener('hashchange', route); route(); if (document.fonts) document.fonts.ready.then(moveInd);
}
start();
