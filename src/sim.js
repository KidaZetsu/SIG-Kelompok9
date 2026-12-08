import { state } from './store.js';
import { BOBOT, PARAM, simulasi, prioritas } from './analysis.js';
import { esc, $, $$ } from './util.js';

const PRESET = [
  ['awal', 'Bobot awal', BOBOT],
  ['rata', 'Semua sama', Object.fromEntries(PARAM.map(a => [a.k, 0.125]))],
  ['dampak', 'Fokus dampak warga', { Rumah: 0.3, Tinggi: 0.2, Durasi: 0.15, Frekuensi: 0.15, Kondisi: 0.08, Jenis: 0.04, Jarak: 0.04, Kepadatan: 0.04 }],
  ['saluran', 'Fokus kondisi saluran', { Kondisi: 0.3, Jenis: 0.15, Jarak: 0.15, Kepadatan: 0.1, Tinggi: 0.1, Durasi: 0.07, Frekuensi: 0.07, Rumah: 0.06 }]
];
let W = { ...BOBOT }, active = 'awal';

export function renderSim(host) {
  host.innerHTML = `<div class="card-h"><h2>Simulasi bobot</h2><small class="mut">Geser bobot, lihat apakah prioritas berubah</small></div>
  <p class="mut sm">Bobot adalah asumsi kelompok. Di sini kamu bisa menguji seberapa stabil peringkat bila bobot diganti. Simulasi hanya berlaku di halaman ini dan tidak mengubah peta atau data.</p>
  <div class="sim-g"><div><div class="sim-pre">${PRESET.map(([k, n]) => `<button type="button" data-pre="${k}" class="${k === active ? 'on' : ''}">${n}</button>`).join('')}</div>
   ${PARAM.map(a => `<div class="sl"><label for="sl-${a.k}">${a.label}</label><b id="sv-${a.k}"></b><input id="sl-${a.k}" data-k="${a.k}" type="range" min="0" max="50" step="1" value="${Math.round(W[a.k] * 100)}"></div>`).join('')}</div>
   <div id="sim-o"></div></div>`;
  const out = () => {
    const T = state.titik.map(f => f.properties), sum = Object.values(W).reduce((a, b) => a + b, 0) || 1;
    PARAM.forEach(a => { $('#sv-' + a.k, host).textContent = Math.round(W[a.k] / sum * 100) + '%'; });
    const base = prioritas(T), br = new Map(base.map((p, i) => [p.Kode, i + 1]));
    const sm = simulasi(T, W), kel = { Tinggi: 0, Sedang: 0, Rendah: 0 }; let ubah = 0;
    sm.forEach(x => { kel[x.kelas]++; if (x.kelas !== x.p.Kelas_Kerawanan) ubah++; });
    const rank = [...sm].sort((a, b) => b.skor - a.skor || b.p.Rumah_Terdampak - a.p.Rumah_Terdampak);
    const top = rank.slice(0, 10), tetap = top.filter(x => br.get(x.p.Kode) <= 10).length;
    $('#sim-o', host).innerHTML = `<div class="sim-k">${['Tinggi', 'Sedang', 'Rendah'].map(k => `<div class="${k}"><b>${kel[k]}</b><span>${k} (awal ${T.filter(p => p.Kelas_Kerawanan === k).length})</span></div>`).join('')}</div>
    <ol class="sim-l">${top.map((x, i) => { const d = br.get(x.p.Kode) - (i + 1); return `<li><span class="rk2">${i + 1}</span><span><b>${esc(x.p.Kode)}</b><small>${esc(x.p.Alamat || x.p.Nama_Asli)}</small></span><span class="tag ${x.kelas}">${x.skor.toFixed(2)}</span><span class="dl ${d > 0 ? 'up' : d < 0 ? 'dn' : ''}">${d > 0 ? '▲ ' + d : d < 0 ? '▼ ' + -d : '='}</span></li>`; }).join('')}</ol>
    <p class="sim-n"><b>${tetap} dari 10</b> titik prioritas tetap berada di 10 besar, dan <b>${ubah} titik</b> berpindah kelas. ${tetap >= 8 ? 'Peringkat teratas relatif stabil terhadap perubahan bobot.' : 'Peringkat cukup sensitif terhadap bobot, jadi bobot perlu divalidasi.'}</p>`;
  };
  host.addEventListener('input', e => { const r = e.target.closest('[data-k]'); if (!r) return; W[r.dataset.k] = r.value / 100; active = ''; $$('[data-pre]', host).forEach(b => b.classList.remove('on')); out(); });
  host.addEventListener('click', e => { const b = e.target.closest('[data-pre]'); if (!b) return; const pr = PRESET.find(x => x[0] === b.dataset.pre); W = { ...pr[2] }; active = pr[0]; $$('[data-pre]', host).forEach(x => x.classList.toggle('on', x === b)); PARAM.forEach(a => { $('#sl-' + a.k, host).value = Math.round(W[a.k] * 100); }); out(); });
  out();
}
