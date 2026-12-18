# Ide proyek pertama Berta: widget iPhone ala Duolingo

Status: **belum dibangun** (17 Des 2026). Ejak sengaja tidak membuatnya supaya Berta belajar membuatnya sendiri bersamamu.
Berkas ini menyiapkanmu: apa yang mungkin, jalur yang disarankan, dan cara mengajak Berta.

## 1. Yang Berta mau
Widget di layar utama iPhone seperti widget Duolingo (angka beruntun besar, kalimat ajakan, karakter), untuk fromodyssey.

## 2. Fakta yang membatasi
- **PWA tidak bisa membuat widget di iPhone.** Apple hanya mengizinkan widget dari aplikasi asli (WidgetKit). Duolingo itu
  aplikasi asli. Jadi bukan dari kode situs ini.
- **Aplikasi iOS asli** butuh Mac + Xcode + akun Apple Developer (berbayar per tahun) + publikasi. Bukan untuk sekarang.
- **Widget buatan aplikasi Claude** (jalur yang disarankan): Claude di aplikasi Claude iPhone bisa membuat widget layar utama dan
  layar kunci (beta). Syarat: iOS 26.4 atau lebih baru, aplikasi Claude terbaru, paket berbayar (Pro/Max/Ultra, cek di sesi perdana).
  Widgetnya artefak pribadi Berta; kodenya JavaScript yang dijalankan aplikasi Claude dan digambar iOS.
  Yang bisa: angka, teks, cincin/progres, grafik kecil, titik-titik beruntun (heatmap), tombol (tindakan di widget), tautan,
  gambar dari alamat https, `fetch()` ke JSON https publik, **satu konektor** akun Claude Berta (mis. Google Drive), muat ulang
  paling cepat tiap 5 menit, ukuran kecil/sedang/besar + layar kunci.
  Yang tidak bisa: notifikasi, suara, animasi terus-menerus, ketik teks, cookie/login.
- Tautan https dari widget membuka **Safari**, bukan PWA yang terpasang. Terima saja, atau pakai halaman yang tetap enak di Safari.
- Tambahan kecil yang bisa di PWA sendiri: angka di ikon "F" (Badging API, iOS 16.4+, aplikasi terpasang, perlu izin
  notifikasi), tapi hanya berubah saat aplikasi dibuka; notifikasi push perlu server (urusan Ejak). Bukan pengganti widget.

## 3. Jalur yang disarankan: jembatan data kecil + widget Claude
**Langkah A, di aplikasi (Claude Code, repo ini; kamu kerjakan sendiri, tanpa Ejak):**
setiap kali progres tersinkron, aplikasi menulis berkas kecil `99 Sistem/widget.json` ke Drive lewat `putJSONFile()` di
`js/drive.js` (server tidak perlu diubah). Hanya yang aman tampil di layar kunci, maksimal beberapa KB. Usulan bentuk:
```json
{
  "v": 1,
  "at": "2026-12-18T06:35:00Z",
  "beruntun": { "hari": 12, "sudahHariIni": false },
  "xp": { "hariIni": 20, "target": 30 },
  "tujuhHari": [10, 0, 25, 30, 15, 20, 0],
  "pelajaranBerikut": { "judul": "…", "tautan": "https://alberta.sokola.org/#/…" },
  "tenggat": [{ "judul": "…", "tanggal": "2027-01-15", "tautan": "https://…" }],
  "peluangBaru": 3,
  "kalimat": "Mulai lebih awal, yuk!",
  "karakter": "cegu"
}
```
Ambil angka dari state yang sudah ada (`streak`, `xp`, `activity`, pelajaran, Pelacak). Tulis tidak terlalu sering (mis. paling
banyak tiap 10 menit, dan saat pelajaran selesai). Tambah uji kecil untuk fungsi pembentuknya. Catat di catatan pengembangan.

**Langkah B, di aplikasi Claude di iPhone Berta (chat baru, bukan Claude Code):** Berta meminta widgetnya dengan kata-katanya
sendiri. Claude di sana memakai keterampilan widget iPhone, membaca `widget.json` lewat **konektor Google Drive** (cari berkas
berdasarkan judul di folder `99 Sistem`, karena id-nya berganti tiap ditulis, lalu baca isinya), dan menggambar widgetnya.
Berta menyetujui akses konektor di iPhone saat memasang widget.

**Cadangan tanpa konektor:** widget membaca data publik saja (tenggat dari `https://alberta.sokola.org/data/agent-radar.json`)
dan menyimpan beruntunnya sendiri lewat tombol "Aku belajar hari ini" (tidak tersambung dengan aplikasi).

## 4. Gaya
- Jangan meniru burung hantu atau tampilan Duolingo (milik orang lain). Pakai Ngunguk & Cegu (karakter milik Ejak dan Berta)
  atau bentuk orisinal; gambar karakter harus berupa berkas https publik, misalnya gambar kecil di `assets/` repo ini.
- Warna dari `css/theme.css` fromodyssey, kalimat bahasa Indonesia santai, berganti menurut jam dan keadaan (sudah/belum belajar).

## 5. Cara mengajak Berta (proyek belajar, bukan pesanan)
1. Tunjukkan dulu apa itu widget: "potret kecil yang diperbarui berkala, bukan aplikasi mini". Tanyakan apa yang paling ingin
   ia lihat sekilas pagi hari (beruntun? tenggat? kalimat penyemangat?) dan seberapa besar.
2. Beri 2–3 pilihan rancangan (mis. kecil: angka beruntun + karakter; sedang: + 7 hari; besar: + tenggat terdekat).
3. Kerjakan Langkah A sendiri di Claude Code dan ceritakan dengan perumpamaan ("aplikasi menaruh secarik catatan di Drive tiap
   kamu belajar; widget membacanya").
4. Langkah B harus di iPhone Berta: minta ia membuka chat baru di aplikasi Claude dan menempel satu kalimat yang kamu siapkan,
   misalnya: "Buatkan widget layar utama untuk fromodyssey: baca berkas widget.json di folder 99 Sistem fromodyssey di Google
   Drive-ku, tampilkan beruntun belajarku besar-besar seperti Duolingo, dengan Cegu, dan kalimat penyemangat." Jelaskan bahwa Claude
   di sana akan bertanya sekali soal izin Drive.
5. Konsep yang bisa ia pelajari: widget = potret; jembatan data; apa yang aman tampil di layar kunci; satu sumber kebenaran.
6. Catat di jurnal, termasuk kalimat permintaan yang akhirnya ia tulis sendiri (bagus untuk tangga belajar).

## 6. Yang belum pasti (cek di sesi perdana atau sebelum mulai)
- Paket akun Berta dan versi iOS-nya memenuhi syarat widget.
- Konektor Google Drive di akun Berta bisa membaca berkas di shared drive Sokola dari widget.
- Kalau salah satu gagal: pakai cadangan §3, atau tunda dan tulis surat ke Ejak (misalnya soal paket).
