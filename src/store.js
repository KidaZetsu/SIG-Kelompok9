import { createClient } from '@supabase/supabase-js';
import { hitung } from './analysis.js';

const URL_ = import.meta.env.VITE_SUPABASE_URL, KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const sb = URL_ && KEY ? createClient(URL_, KEY) : null;
export const MODE = sb ? 'supabase' : 'lokal';
const LS = 'sig_g9_override', ADM = 'sig_g9_admin', DEMO_PASS = 'admin123';
const base = import.meta.env.BASE_URL;
export const state = { raw: {}, titik: [], drainase: null, area: null, bufD: null, bufT: null, grid: null, kel: null, ringkasan: null, edits: {}, admin: false };
const listeners = new Set();
export const onChange = f => listeners.add(f);
const emit = () => listeners.forEach(f => f());
const get = async n => (await fetch(base + 'data/' + n)).json();

export const fotoUrl = s => (/^(https?:|data:)/.test(s) ? s : base + s);

async function loadEdits() {
  if (sb) {
    const { data, error } = await sb.from('titik_edit').select('*');
    if (error) { console.warn('Supabase:', error.message); return {}; }
    const o = {}; (data || []).forEach(r => (o[r.kode] = { fields: r.fields || {}, foto: r.foto })); return o;
  }
  try { return JSON.parse(localStorage.getItem(LS) || '{}'); } catch { return {}; }
}
export function recompute() {
  state.titik = state.raw.titik.features.map(f => {
    const e = state.edits[f.properties.Kode] || {};
    const p = { ...f.properties, ...(e.fields || {}) };
    if (e.foto) p.Foto = e.foto;
    p.Diedit = !!(e.fields && Object.keys(e.fields).length) || !!e.foto;
    const h = hitung(p); p.Skor_Kerawanan = h.skor; p.Kelas_Kerawanan = h.kelas; p.Param = h.parameter;
    return { type: 'Feature', geometry: f.geometry, properties: p };
  });
}
export async function init() {
  const [t, d, a, bd, bt, g, r, kl] = await Promise.all(['titik.json', 'drainase.json', 'area_survei.json', 'buffer_drainase_100m.json', 'buffer_tersumbat_100m.json', 'kepadatan_grid_500m.json', 'ringkasan_analisis.json', 'batas_kelurahan.json'].map(get));
  state.raw.titik = t; state.drainase = d; state.area = a; state.bufD = bd; state.bufT = bt; state.grid = g; state.ringkasan = r; state.kel = kl;
  state.edits = await loadEdits();
  if (sb) { const { data } = await sb.auth.getSession(); state.admin = !!data.session; sb.auth.onAuthStateChange((_e, s) => { state.admin = !!s; emit(); }); }
  else state.admin = sessionStorage.getItem(ADM) === '1';
  recompute(); emit();
}
export async function login(email, pass) {
  if (sb) { const { error } = await sb.auth.signInWithPassword({ email, password: pass }); if (error) throw new Error('Email atau password salah'); state.admin = true; }
  else { if (pass !== DEMO_PASS) throw new Error('Password salah'); sessionStorage.setItem(ADM, '1'); state.admin = true; }
  emit();
}
export async function logout() { if (sb) await sb.auth.signOut(); sessionStorage.removeItem(ADM); state.admin = false; emit(); }

export function kecil(file, max = 1000, q = 0.75) {
  return new Promise((ok, no) => {
    const im = new Image(), u = URL.createObjectURL(file);
    im.onload = () => { const s = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = im.width * s; c.height = im.height * s; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob(b => ok(b), 'image/jpeg', q); };
    im.onerror = () => no(new Error('Gambar tidak bisa dibaca')); im.src = u;
  });
}
const blobToData = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
export async function unggah(kode, file) {
  const b = await kecil(file);
  if (sb) {
    const path = `${kode}/${Date.now()}_${Math.random().toString(36).slice(2, 7)}.jpg`;
    const { error } = await sb.storage.from('foto').upload(path, b, { contentType: 'image/jpeg' });
    if (error) throw new Error('Unggah gagal: ' + error.message);
    return sb.storage.from('foto').getPublicUrl(path).data.publicUrl;
  }
  return blobToData(await kecil(file, 800, 0.65));
}
export async function simpan(kode, fields, foto) {
  const prev = state.edits[kode] || {};
  const rec = { fields: { ...(prev.fields || {}), ...fields }, foto: foto ?? prev.foto ?? null };
  if (sb) {
    const { error } = await sb.from('titik_edit').upsert({ kode, fields: rec.fields, foto: rec.foto, updated_at: new Date().toISOString() });
    if (error) throw new Error('Simpan gagal: ' + error.message);
  } else {
    const all = { ...state.edits, [kode]: rec };
    try { localStorage.setItem(LS, JSON.stringify(all)); } catch { throw new Error('Penyimpanan browser penuh; kurangi jumlah foto.'); }
  }
  state.edits[kode] = rec; recompute(); emit();
}
export async function pulihkan(kode) {
  if (sb) await sb.from('titik_edit').delete().eq('kode', kode);
  delete state.edits[kode];
  if (!sb) localStorage.setItem(LS, JSON.stringify(state.edits));
  recompute(); emit();
}
export const DEMO_HINT = DEMO_PASS;
