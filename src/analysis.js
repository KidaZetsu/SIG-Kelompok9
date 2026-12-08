// Analisis kerawanan (weighted overlay) + keluaran keputusan. Fungsi murni, tanpa DOM.
export const BOBOT = { Kondisi: 0.2, Jenis: 0.1, Jarak: 0.1, Kepadatan: 0.1, Tinggi: 0.2, Durasi: 0.1, Frekuensi: 0.1, Rumah: 0.1 };
export const PARAM = [
  { k: 'Kondisi', label: 'Kondisi drainase' }, { k: 'Tinggi', label: 'Tinggi genangan' },
  { k: 'Jenis', label: 'Jenis titik' }, { k: 'Jarak', label: 'Jarak ke drainase' },
  { k: 'Kepadatan', label: 'Kepadatan titik' }, { k: 'Durasi', label: 'Durasi genangan' },
  { k: 'Frekuensi', label: 'Frekuensi / bulan' }, { k: 'Rumah', label: 'Rumah terdampak' }
];
export function skorParam(p) {
  const t = +p.Tinggi_Genangan_cm, d = +p.Durasi_Genangan_jam, f = +p.Frekuensi_per_Bulan, r = +p.Rumah_Terdampak;
  const j = +p.Jarak_Drainase_m, n = +p.Titik_500m;
  return {
    Kondisi: { Baik: 1, Sedang: 2, Buruk: 3 }[p.Kondisi] || 2,
    Jenis: p.Jenis === 'Drainase Tersumbat' ? 3 : 2,
    Jarak: j <= 100 ? 3 : j < 500 ? 2 : 1,
    Kepadatan: n >= 3 ? 3 : n >= 1 ? 2 : 1,
    Tinggi: t <= 10 ? 1 : t <= 30 ? 2 : 3,
    Durasi: d <= 12 ? 1 : d <= 24 ? 2 : 3,
    Frekuensi: f <= 6 ? 1 : f <= 9 ? 2 : 3,
    Rumah: r <= 2 ? 1 : r <= 5 ? 2 : 3
  };
}
export const kelasDari = skor => (skor < 1.67 ? 'Rendah' : skor <= 2.33 ? 'Sedang' : 'Tinggi');
export function hitung(p, w = BOBOT) {
  const s = skorParam(p);
  const sw = Object.keys(w).reduce((a, k) => a + w[k], 0) || 1;
  const total = Object.keys(w).reduce((a, k) => a + s[k] * w[k], 0) / sw;
  const skor = Math.round(total * 100) / 100;
  return { parameter: s, skor, kelas: kelasDari(skor) };
}
// simulasi bobot: pakai skor parameter yang sudah ada (p.Param), bobot bebas
export function simulasi(titik, w) {
  const sw = Object.keys(w).reduce((a, k) => a + w[k], 0) || 1;
  return titik.map(p => { const skor = Math.round(Object.keys(w).reduce((a, k) => a + p.Param[k] * w[k], 0) / sw * 100) / 100; return { p, skor, kelas: kelasDari(skor) }; });
}
export function perWilayah(titik) {
  const m = {};
  titik.forEach(p => { const k = p.Kecamatan || '-'; const e = m[k] || (m[k] = { nama: k, n: 0, sum: 0, rumah: 0, tinggi: 0, kel: new Set() });
    e.n++; e.sum += p.Skor_Kerawanan; e.rumah += +p.Rumah_Terdampak; e.kel.add(p.Kelurahan); if (p.Kelas_Kerawanan === 'Tinggi') e.tinggi++; });
  return Object.values(m).map(e => ({ ...e, kel: [...e.kel], rata: e.sum / e.n })).sort((a, b) => b.n - a.n);
}
export function rekomendasi(p) {
  const out = [];
  const tersumbat = p.Jenis === 'Drainase Tersumbat';
  if (p.Kelas_Kerawanan === 'Tinggi') {
    out.push(tersumbat ? 'Prioritas 1: pengerukan dan pembersihan saluran segera, lalu periksa dimensi dan kemiringan saluran.'
      : 'Prioritas 1: normalisasi atau perbaikan saluran di sekitar titik, dan pertimbangkan tambahan inlet atau sumur resapan.');
  } else if (p.Kelas_Kerawanan === 'Sedang') {
    out.push(tersumbat ? 'Pembersihan saluran terjadwal sebelum musim hujan.' : 'Pantau saat hujan lebat dan periksa kondisi saluran terdekat.');
  } else out.push('Pemantauan berkala, belum perlu tindakan fisik.');
  if (+p.Jarak_Drainase_m > 100) out.push('Tidak ada saluran dalam 100 m; kaji kebutuhan saluran baru.');
  if (+p.Rumah_Terdampak > 5) out.push('Banyak rumah terdampak; koordinasikan dengan RT/RW setempat.');
  if (p.Kondisi === 'Buruk') out.push('Kondisi saluran buruk; masukkan ke daftar perbaikan.');
  return out;
}
export function prioritas(titik) {
  return [...titik].sort((a, b) => b.Skor_Kerawanan - a.Skor_Kerawanan || b.Rumah_Terdampak - a.Rumah_Terdampak || b.Tinggi_Genangan_cm - a.Tinggi_Genangan_cm);
}
export function ringkas(titik) {
  const n = titik.length, kelas = { Rendah: 0, Sedang: 0, Tinggi: 0 }, jenis = { Genangan: 0, 'Drainase Tersumbat': 0 };
  let rumah = 0, sum = 0;
  titik.forEach(p => { kelas[p.Kelas_Kerawanan]++; jenis[p.Jenis] = (jenis[p.Jenis] || 0) + 1; rumah += +p.Rumah_Terdampak; sum += p.Skor_Kerawanan; });
  return { n, kelas, jenis, rumah, rata: n ? sum / n : 0 };
}
const norm = s => String(s || '-').toLowerCase().replace(/\b(jalan|jl)\b/g, '').replace(/[^a-z0-9]/g, '') || '-';
export function perRuas(titik) {
  const m = {};
  titik.forEach(p => {
    const k = norm(p.Alamat); const e = m[k] || (m[k] = { nama: p.Alamat || '-', n: 0, sum: 0, rumah: 0, tinggi: 0 });
    e.n++; e.sum += p.Skor_Kerawanan; e.rumah += +p.Rumah_Terdampak; if (p.Kelas_Kerawanan === 'Tinggi') e.tinggi++;
  });
  return Object.values(m).map(e => ({ ...e, rata: e.sum / e.n })).sort((a, b) => b.rata - a.rata || b.n - a.n);
}
export function centroid(g) {
  let c = g.coordinates; while (Array.isArray(c[0][0])) c = c[0];
  const r = Array.isArray(c[0][0]) ? c[0] : c; let x = 0, y = 0;
  r.forEach(q => { x += q[0]; y += q[1]; }); return [x / r.length, y / r.length];
}
export function kawasanPadat(grid, k = 3) {
  return [...grid.features].sort((a, b) => b.properties.Jumlah_Titik - a.properties.Jumlah_Titik).slice(0, k)
    .map(f => ({ jumlah: f.properties.Jumlah_Titik, pusat: centroid(f.geometry) }));
}
export function kesimpulan(titik, grid) {
  const r = ringkas(titik); if (!r.n) return [];
  const pct = Math.round(r.kelas.Tinggi / r.n * 100), rs = perRuas(titik).filter(x => x.n >= 2)[0] || perRuas(titik)[0];
  const top = prioritas(titik).slice(0, 3).map(p => p.Kode).join(', ');
  const kp = kawasanPadat(grid, 1)[0];
  const t = [
    `Dari ${r.n} titik survei, ${r.kelas.Tinggi} titik (${pct}%) berkelas kerawanan Tinggi, ${r.kelas.Sedang} Sedang, dan ${r.kelas.Rendah} Rendah.`,
    `Total sekitar ${r.rumah} rumah terdampak (estimasi kelompok), dengan rata-rata skor ${r.rata.toFixed(2)} dari 3.`,
    `Titik yang disarankan ditangani lebih dulu: ${top}.`
  ];
  if (rs) t.push(`Ruas dengan rata-rata skor tertinggi: ${rs.nama} (${rs.n} titik, rata-rata ${rs.rata.toFixed(2)}).`);
  if (kp) t.push(`Sel grid 500 m terpadat memuat ${kp.jumlah} titik, dan sebaiknya diprioritaskan untuk survei dan perbaikan lanjutan.`);
  const w = perWilayah(titik);
  if (w.length > 1) { const top = w[0], dua = w[0].n + (w[1] ? w[1].n : 0); t.push(`Sebaran survei tidak merata: ${top.n} dari ${r.n} titik berada di Kec. ${top.nama}${w[1] ? ` dan ${dua - top.n} di Kec. ${w[1].nama}` : ''}, sedangkan ${w.length - 2 > 0 ? w.length - 2 + ' kecamatan lain hanya' : 'wilayah lain hanya'} memiliki sedikit titik. Hasil per kecamatan tidak bisa dibandingkan secara adil.`); }
  t.push('Kesimpulan ini bersifat gambaran awal karena empat parameter genangan masih estimasi kelompok dan bobot merupakan asumsi.');
  return t;
}
