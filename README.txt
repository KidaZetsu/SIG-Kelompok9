WEBGIS DRAINASE PEKANBARU - KELOMPOK 9 (versi 4)

A. JALANKAN DI LAPTOP (cukup ini untuk demo)
1. Install Node.js (LTS) kalau belum ada.
2. Buka terminal di folder ini, lalu:
     npm install
     npm run dev
3. Buka alamat yang muncul (biasanya http://localhost:5173).
   Perlu internet (peta dasar dan font).

Halaman: Beranda, Peta, Dashboard, Metode.
Login admin (mode lokal): klik "Login admin", password: admin123
Admin bisa edit atribut titik dan tambah/hapus foto. Skor, peta, dan dashboard ikut berubah.
Di mode lokal, suntingan tersimpan di browser itu saja.

B. SAMBUNGKAN DATABASE (Supabase, gratis) - opsional tapi bagus untuk nilai database
1. Daftar di supabase.com, buat project baru.
2. SQL Editor > New query > tempel isi supabase/schema.sql > Run.
3. Authentication > Users > Add user (email dan password admin).
   Authentication > Sign In / Providers: matikan "Allow new users to sign up".
4. Project Settings > API: salin Project URL dan anon public key.
5. Buat file .env.local di folder ini:
     VITE_SUPABASE_URL=https://xxxx.supabase.co
     VITE_SUPABASE_ANON_KEY=eyJ...
6. Jalankan ulang npm run dev. Login admin sekarang memakai email dan password dari langkah 3.
   Foto tersimpan di Supabase Storage, atribut di tabel titik_edit.

C. DEPLOY KE VERCEL
1. Upload folder ini ke repo GitHub (tanpa node_modules).
2. vercel.com > Add New > Project > pilih repo. Framework otomatis Vite.
3. Kalau pakai Supabase: Settings > Environment Variables, isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY.
4. Deploy. Link Vercel itu yang dikumpulkan.

STRUKTUR
public/data   GeoJSON titik, drainase, area, buffer, grid kepadatan
public/foto   foto survei (dari KMZ Avenza)
src/analysis.js  skor weighted overlay, prioritas, rekomendasi, kesimpulan
src/peta.js      peta OpenLayers, filter, layer, popup detail
src/dashboard.js dashboard keputusan
src/admin.js     login dan edit admin
src/store.js     data, Supabase, mode lokal

CATATAN
Tinggi, durasi, frekuensi, dan rumah terdampak adalah estimasi kelompok. Bobot adalah asumsi.

PERUBAHAN V4: peta dibangun ulang (titik jadi layer OpenLayers, klik/hover berbasis geometri), sidebar bisa ditutup (tombol di tepi kiri atau tombol [ ), legenda melayang kanan bawah, jumlah data per layer, latar air beriak interaktif (gerakkan atau klik mouse di Beranda dan banner halaman), palet 60-30-10.
Pintasan: / fokus ke pencarian, [ buka/tutup panel, Esc tutup detail.

PERUBAHAN V5:
- Peta dasar "Terang" diganti ke Esri Light Gray (sebelumnya Carto meminta API key sehingga muncul tulisan "API KEY REQUIRED").
- Galeri foto lengkap: panah, penanda "2 / 4", thumbnail, geser/swipe, tombol panah keyboard, dan lightbox yang bisa maju-mundur.
- Panel detail bisa diperbesar ke tengah layar dan dikembalikan ke sisi kanan (tombol di pojok panel; pilihan diingat).
- Klik sel Kepadatan 500 m: sel menyala, garis lengkung ke tiap titik penyusun, titik lain memudar, panel berisi statistik dan daftar titik.
- Batas kelurahan dan kecamatan (dari map-pku, 58 kelurahan), filter wilayah (Rumbai / Tengah kota / per kecamatan), perbandingan kecamatan di Dashboard.
- Tombol "?" di tiap layer menjelaskan asal data, proses, tujuan, dan catatan. Label "Titik dalam 500 m" diperjelas menjadi "Titik lain dalam radius 500 m".
- Dashboard: simulasi bobot (slider dan preset), unduh GeoJSON hasil dan CSV prioritas (sudah memuat kelurahan dan kecamatan).
- "Tur temuan" di peta untuk presentasi, dan tombol "Salin tautan titik".
Pintasan tambahan: panah kiri/kanan = ganti foto atau langkah tur.
src/sim.js simulasi bobot; public/data/batas_kelurahan.json batas wilayah.

PERUBAHAN V6: header panel detail di mode perbesar diperbaiki (sebelumnya terjepit), polesan UI (easing dan bayangan berlapis, angka tabular, efek tekan 0.97, cincin fokus, teks seimbang), dan tampilan "Tidak ada titik yang cocok" saat filter tidak menyisakan titik.

V7 (desain): cincin tepi translucent, outline 10% pada foto, radius konsentris, tracking tipografi, tabular-nums,
hover hanya pointer halus, press 0.97, area tap 44px, fokus terlihat, kontras teks sekunder, exit lebih cepat, skala z-index, skeleton/error state.
Update Vercel: git add . && git commit -m "v7" && git push (atau vercel --prod). Lalu Ctrl+Shift+R.

V8 (Beranda baru): hero dengan peta SVG hidup dari data (titik berdenyut, saluran tergambar), judul animasi per kata,
ticker, bento (donat, batang per kecamatan, top prioritas), spotlight kursor, timeline alur kerja, band ajakan. File baru: src/home2.js

V9 (desain baru, hanya Beranda/Dashboard/Metode; Peta tidak diubah):
- src/style2.css (gaya baru, semua dicakup ke tiga halaman), src/home3.js (judul air naik, lembar peta, tabung ukur, rambu ukur, pipa alur), src/icons2.js (ikon custom + kontur).
- Font baru: Big Shoulders Display + Public Sans (dimuat dari Google Fonts di index.html).
Update Vercel: git add . && git commit -m "v9" && git push, lalu Ctrl+Shift+R.

V10 (perbaikan dari audit): bentrok nama kelas .tags (header detail Peta), header terpotong di HP,
KPI/tabel Dashboard di layar kecil, teks ILB dikembalikan, rambu ukur hanya tampil di layar >=1366px.
