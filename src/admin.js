import { state, MODE, login, logout, unggah, simpan, pulihkan, fotoUrl, DEMO_HINT } from './store.js';
import { hitung } from './analysis.js';
import { ICON } from './icons.js';
import { esc, $, $$, toast } from './util.js';

function modal(html, cls = '') {
  const o = document.createElement('div'); o.className = 'md-o'; o.innerHTML = `<div class="md ${cls}" role="dialog" aria-modal="true">${html}</div>`;
  const close = () => { o.classList.add('out'); setTimeout(() => o.remove(), 200); document.removeEventListener('keydown', k); };
  const k = e => e.key === 'Escape' && close();
  o.addEventListener('mousedown', e => { if (e.target === o) close(); }); document.addEventListener('keydown', k);
  document.body.append(o); const f = $('input,select,textarea', o); if (f) f.focus();
  return { o, close };
}
export function openLogin() {
  const demo = MODE === 'lokal';
  const m = modal(`<h2>Login admin</h2><p class="mut">${demo ? 'Mode lokal: perubahan tersimpan di browser ini saja. Password demo: <b>' + DEMO_HINT + '</b>. Sambungkan Supabase agar perubahan tersimpan di database.' : 'Masuk dengan akun admin Supabase.'}</p>
  <form id="lg">${demo ? '' : '<label class="fld"><span>Email</span><input name="email" type="email" required autocomplete="username"></label>'}
  <label class="fld"><span>Password</span><input name="pass" type="password" required autocomplete="current-password"></label><p class="err" id="lg-e"></p>
  <div class="md-a"><button type="button" class="btn ghost" data-x>Batal</button><button class="btn pri">Masuk</button></div></form>`, 'sm');
  $('[data-x]', m.o).onclick = m.close;
  $('#lg', m.o).onsubmit = async e => {
    e.preventDefault(); const fd = new FormData(e.target), b = $('.pri', m.o); b.disabled = true;
    try { await login(fd.get('email'), fd.get('pass')); m.close(); toast('Login berhasil. Mode admin aktif.', 'ok'); }
    catch (er) { $('#lg-e', m.o).textContent = er.message; b.disabled = false; const md = $('.md', m.o); md.classList.remove('shake'); void md.offsetWidth; md.classList.add('shake'); }
  };
}
export const doLogout = async () => { await logout(); toast('Anda keluar dari mode admin.'); };

export function openEdit(kode) {
  const f = state.titik.find(x => x.properties.Kode === kode); if (!f || !state.admin) return;
  const p = f.properties; let foto = [...(p.Foto || [])], fotoChanged = false;
  const m = modal(`<h2>Edit ${esc(p.Kode)} · ${esc(p.Nama_Asli)}</h2><p class="mut">Nilai tinggi, durasi, frekuensi, dan rumah adalah estimasi kelompok. Skor dihitung ulang otomatis.</p>
  <form id="ef"><div class="grid2">
  <label class="fld"><span>Kondisi drainase</span><select name="Kondisi">${['Baik', 'Sedang', 'Buruk'].map(k => `<option ${k === p.Kondisi ? 'selected' : ''}>${k}</option>`).join('')}</select></label>
  <label class="fld"><span>Tinggi genangan (cm)</span><input name="Tinggi_Genangan_cm" type="number" min="0" step="1" value="${p.Tinggi_Genangan_cm}"></label>
  <label class="fld"><span>Durasi (jam)</span><input name="Durasi_Genangan_jam" type="number" min="0" step="1" value="${p.Durasi_Genangan_jam}"></label>
  <label class="fld"><span>Frekuensi (kali/bulan)</span><input name="Frekuensi_per_Bulan" type="number" min="0" step="1" value="${p.Frekuensi_per_Bulan}"></label>
  <label class="fld"><span>Rumah terdampak</span><input name="Rumah_Terdampak" type="number" min="0" step="1" value="${p.Rumah_Terdampak}"></label></div>
  <label class="fld"><span>Keterangan</span><textarea name="Keterangan" rows="2">${esc(p.Keterangan || '')}</textarea></label>
  <div class="prev" id="prev"></div>
  <div class="fld"><span>Foto survei</span><div class="thumbs" id="thumbs"></div>
  <label class="btn ghost sm up">${ICON.camera('#0b2540')}Tambah foto<input type="file" id="fi" accept="image/*" multiple hidden></label></div>
  <p class="err" id="ef-e"></p>
  <div class="md-a"><button type="button" class="btn ghost" id="rs">Pulihkan data asli</button><span class="grow"></span><button type="button" class="btn ghost" data-x>Batal</button><button class="btn pri">Simpan</button></div></form>`);
  const thumbs = () => {
    $('#thumbs', m.o).innerHTML = foto.length ? foto.map((s, i) => `<div class="th"><img src="${esc(fotoUrl(s))}" alt="Foto ${i + 1}"><button type="button" data-rm="${i}" aria-label="Hapus foto ${i + 1}">&times;</button></div>`).join('') : '<small class="mut">Belum ada foto.</small>';
  };
  const vals = () => { const fd = new FormData($('#ef', m.o)); const o = {}; ['Kondisi', 'Keterangan'].forEach(k => (o[k] = fd.get(k))); ['Tinggi_Genangan_cm', 'Durasi_Genangan_jam', 'Frekuensi_per_Bulan', 'Rumah_Terdampak'].forEach(k => (o[k] = Math.max(0, parseInt(fd.get(k), 10) || 0))); return o; };
  const prev = () => { const h = hitung({ ...p, ...vals() }); $('#prev', m.o).innerHTML = `Skor setelah perubahan: <b>${h.skor.toFixed(2)}</b> <span class="tag ${h.kelas}">${h.kelas}</span>`; };
  thumbs(); prev();
  $('#ef', m.o).addEventListener('input', prev);
  $('#thumbs', m.o).addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (b) { foto.splice(+b.dataset.rm, 1); fotoChanged = true; thumbs(); } });
  $('[data-x]', m.o).onclick = m.close;
  $('#fi', m.o).addEventListener('change', async e => {
    const lab = e.target.closest('label'); lab.classList.add('busy');
    try { for (const file of e.target.files) { foto.push(await unggah(p.Kode, file)); fotoChanged = true; thumbs(); } }
    catch (er) { $('#ef-e', m.o).textContent = er.message; } lab.classList.remove('busy'); e.target.value = '';
  });
  $('#rs', m.o).onclick = async () => { if (!confirm('Kembalikan titik ini ke data survei asli?')) return; await pulihkan(p.Kode); m.close(); toast('Data dikembalikan ke aslinya.', 'ok'); };
  $('#ef', m.o).onsubmit = async e => {
    e.preventDefault(); const b = $('.pri', m.o); b.disabled = true;
    try { await simpan(p.Kode, vals(), fotoChanged ? foto : undefined); m.close(); toast('Perubahan tersimpan. Skor dan dashboard diperbarui.', 'ok'); }
    catch (er) { $('#ef-e', m.o).textContent = er.message; b.disabled = false; }
  };
}
