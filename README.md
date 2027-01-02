# fromodyssey

Rimba kecil untuk Berta: radar beasiswa PhD dan hibah riset, jalur belajar antropologi, ruang baca, dan lemari berkas di Google Drive.
Situs statis (HTML/CSS/ES modules, tanpa build) di GitHub Pages. Pemelihara: Ejak. Panduan ini untuk Ejak dan untuk sesi Claude berikutnya.

- Situs: https://alberta.sokola.org (cadangan: https://sambeltempoyak.github.io/fromodyssey/)
- Repo: github.com/sambeltempoyak/fromodyssey (publik, cabang `main`)
- Versi tampil di **Aku → Tentang** (diatur di `js/config.js`).

## Peta singkat

| Bagian | Tugas | Berkas | Jalan di |
|---|---|---|---|
| Situs | Seluruh aplikasi di browser Berta | akar repo, `js/`, `css/`, `assets/` | GitHub Pages |
| Robot | Tiap hari membaca feed, menulis `data/opportunities.json` | `scripts/update_radar.py`, `config/sources.json`, `.github/workflows/` | GitHub Actions |
| Scout | Tiap minggu Claude mencari dan memeriksa peluang, menulis `data/agent-radar.json` dan menyegarkan `data/funders.json` | `docs/weekly-scout-prompt.md`, `config/profil.md` | tugas terjadwal di Claude milik Ejak |
| Halaman depan | Air terjun Mata Jitu 3D, pusat aplikasinya (1.32): ketuk dua kali Ngunguk atau Cegu, lalu pilih kapsul Main (lalu petik buah atau tangkap ikan, 1.34), Belajar, Kerja, Koleksi, atau Ngobrol (kotak obrolan yang melayang; penjawabnya Otomatis, atau pilih Bot hafalan, model Gemini, atau model Claude) | `js/depan.js`, `js/obrol.js`, `js/obrol-bot.js`, `js/pintu.js`, `js/latar.js`, `js/kawan.js`, `js/mata-jitu/`, `css/latar.css`, `assets/mata-jitu/` | GitHub Pages (+ Drive untuk Gemini) |
| Koleksi (1.34, 1.37, 1.43, 1.44) | 50 ikan dan 50 buah Indonesia. Tiap pelajaran selesai melepas satu ikan dan satu buah baru ke kedua permainan; begitu tertangkap di sana, ia masuk Koleksi. Dua tampilan: Ruang (rumah kaca dan akuarium panjang yang digeser ke samping) dan Rak (pot buah dan lukisan ikan di rak yang digulir). Tiap jenis punya dua kartu: buah dan pohonnya, ikan dan rumahnya, masing-masing dengan foto, sumber, satu makalah, dan tombol ke Claude Berta. Mengubah isi, urutan, cerita, makalah, atau fotonya: `scripts/koleksi/BACA-AKU.md` | `js/koleksi.js`, `js/koleksi-data.js`, `js/koleksi-cerita.js`, `js/koleksi-kartu.js`, `js/ruang-koleksi.js`, `js/rak-koleksi.js`, `js/kartu-koleksi.js`, `js/kaca/`, `js/mata-jitu/tangkap-ikan.js`, `js/mata-jitu/baru.js`, `css/koleksi.css`, `assets/koleksi/`, `assets/dunia/kaca/`, `assets/dunia/koleksi/` | GitHub Pages |
| Susunan menu | Tiga pulau berjajar (1.33): Belajar, Mata Jitu (air terjun), Kerja (Kemah). Tanpa dok di bawah: dua tombol pulau di kiri atas, dan ruang Kerja (Peluang, Peta, Baca, Berkas + Lemari artifak) dibuka dari gambar perkemahannya; Aku lewat gir. Rimba disimpan dulu sejak 1.32 (alamatnya membuka air terjun; cara mengembalikannya di `js/ruang.js`) | `js/ruang.js` (sumbernya), `index.html`, `js/bingkai.js`, `js/tempat.js`, `css/bingkai.css` | GitHub Pages |
| Dunia di halaman dalam | Belajar = kepulauan, satu pulau tiap unit; Kerja = perkemahan. Gambarnya dirender dengan ray tracing, lalu daunnya bergerak pelan di browser; langitnya lukisan cahaya yang sama dengan halaman depan. Sejak 1.33 Ngunguk dan Cegu tinggal di pulaunya (di belakang batu yang dipilih, atau di halaman perkemahan) dan melompat dari pulau ke pulau | `js/pulau.js`, `js/kerja.js`, `js/hinggap.js`, `js/pintu.js`, `js/hidup.js`, `js/kunang.js`, `js/sandung.js`, `js/langit.js`, `js/dunia-data.js`, `css/pulau.css`, `css/kerja.css`, `assets/dunia/`; perendernya `scripts/dunia/` | GitHub Pages |
| Kanvas (di dalam Berkas) | Lemari artifak Claude Berta, data di Drive `99 Sistem/artifak.json` (bukan di repo) | `js/kanvas.js`, `js/kanvas-data.js`, `css/kanvas.css` | GitHub Pages + Drive |
| Server Drive | Menyimpan/membaca berkas di SATU folder Drive, memeriksa login Google, mengambil laman iklan | `apps-script/Code.gs` (ditempel ke akun Google Ejak) | Google Apps Script |
| Jembatan Claude | Klik kanan / tahan lama di mana saja → "Bawa ke Claude": aplikasi menulis konteksnya dan membuka Claude milik Berta; tindak lanjut peluang; tema Belajar buatan Claude; Buku Perjalanan di Drive (`99 Sistem/perjalanan/`) yang dibaca Claude Berta dulu, dengan catatan balik darinya | `lib/claude-bridge/` (pustaka umum), `js/claude.js`, `js/tema*.js`, `js/claude-steps.js`, `tema/`, `docs/claude/` | GitHub Pages + Claude Berta |

Data Berta ada di browser-nya (localStorage `fromodyssey.v1`) dan dicerminkan ke Drive (`99 Sistem/progress.json`).

### Di mana folder Drive-nya (penting untuk pengembangan)
- `ROOT_ID` di Apps Script mengarah ke sebuah folder di **shared drive Sokola** yang bisa dibuka Berta dan Ejak. Id folder itu sengaja tidak ditulis di repo publik; lihat Script Property `ROOT_ID` di proyek Apps Script.
- Skrip membaca dan menulis berdasarkan **path di dalam folder itu** (mis. `99 Sistem/artifak.json`), bukan berdasarkan siapa pembuat berkasnya. Jadi berkas yang ditaruh atau diedit langsung di folder itu (oleh Berta, Ejak, atau Claude lewat konektor Google Drive) tetap terbaca oleh app.
- Artinya, sesi Claude berikutnya boleh memperbarui data app (mis. `99 Sistem/artifak.json`) langsung lewat konektor Google Drive di folder `99 Sistem`, tanpa lewat app. Satu berkas per nama: kalau ada dua berkas bernama sama, `put` di skrip membuang yang lama ke sampah.

## Bagian 1 — GitHub Pages (sekali saja)
1. Repo → **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Tab **Actions** → alur "Perbarui radar dan terbitkan" → **Run workflow**. Tunggu centang hijau.
3. Buka https://sambeltempoyak.github.io/fromodyssey/ untuk memastikan situs tampil.
4. Domain sendiri: di Squarespace (DNS sokola.org) tambah catatan **CNAME**: host `alberta` → `sambeltempoyak.github.io`. Lalu repo → Settings → Pages → **Custom domain**: `alberta.sokola.org` → Save → setelah DNS terbaca, centang **Enforce HTTPS**. (Berkas `CNAME` di akar repo sudah berisi nama domain ini.)

## Bagian 2 — Server Drive (Apps Script)
1. Buka https://script.google.com dengan akun Google pemilik folder Drive → **New project** → beri nama "fromodyssey".
2. Ganti seluruh isi `Code.gs` dengan isi `apps-script/Code.gs` dari repo ini Tidak ada yang perlu diisi di kodenya. Tambahkan tiga berkas skrip: `Ngobrol` (`lib/ngunguk-cegu/server/Ngobrol.gs`), `Ingatan` (`apps-script/Ingatan.gs`), dan `Claude` (`apps-script/Claude.gs`); pemasangan ingatan di Sheets: `docs/ingatan-ngunguk-cegu.md`.
3. Isi nilai rahasia di **Project Settings → Script Properties** (JANGAN pernah menaruh nilai asli ini di repo):
   - `ROOT_ID` = kode di ujung tautan folder Drive.
   - `CLIENT_ID` = client id OAuth (sama dengan `GOOGLE_CLIENT_ID` di `js/config.js`).
   - `ALLOWED_EMAILS` = alamat Google yang boleh masuk, dipisah koma tanpa tanda kutip (dua alamat Berta, dan alamat Ejak untuk mengecek).
   - `CLAUDE_API_KEY` (boleh kosong) = kunci dari Claude Console, dan `CLAUDE_BATAS` (boleh kosong, bawaan 50) = batas belanja sebulan dalam dolar. Memasangnya: `docs/claude-server.md`.
   - Login kode sandi dimatikan (`PASSCODE = ''` di kode); masuk hanya lewat Google.
4. Pilih fungsi `authorizeOnce` → **Run** → izinkan (Drive + permintaan keluar).
5. **Deploy → New deployment → Web app** → Execute as: **Me** → Who has access: **Anyone** → Deploy → salin URL yang berakhiran `/exec`.
6. Tempel URL itu ke `DRIVE_URL` di `js/config.js`, commit. (URL ini boleh publik: tanpa login Google yang terdaftar, server menolak semua permintaan.)
7. Kalau `Code.gs` berubah di kemudian hari: tempel kode baru utuh (nilai rahasia tetap aman di Script Properties) → **Deploy → Manage deployments → ikon pensil → Version: New version → Deploy**. Menyimpan saja tidak mengubah apa-apa; "New deployment" mengubah URL.

## Bagian 3 — Login Google (OAuth client yang sudah ada)
Aplikasi memakai client id milik proyek "lumbung sokola" hanya untuk **mengenali siapa yang masuk** (ID token), bukan untuk meminta akses Drive, jadi tidak perlu verifikasi Google tambahan.
1. https://console.cloud.google.com → proyek pemilik client id itu → **APIs & Services → Credentials** → buka OAuth client-nya.
2. **Authorized JavaScript origins** → tambah `https://alberta.sokola.org` dan `https://sambeltempoyak.github.io` → Save. (Perubahan bisa butuh beberapa menit.)
3. **OAuth consent screen**: bila statusnya *Testing*, tambahkan alamat Berta dan Ejak sebagai *Test users*. Layar izin akan menampilkan nama aplikasi proyek itu.

## Bagian 4 — Foto Mata Jitu
Foto Berta tidak disimpan di repo publik. Unggah berkas bernama `mata-jitu.jpg` ke folder `99 Sistem/aset/` (atau ke akar folder Drive). Aplikasi memuatnya setelah login dan menyimpannya untuk dipakai luring.

## Bagian 5 — Scout mingguan
Minta Claude: "Jadwalkan scout mingguan fromodyssey memakai prompt di docs/weekly-scout-prompt.md". Aplikasi GitHub Claude harus punya akses ke repo ini.

## Rutinitas tambal (patch)
- Paling mudah: di Claude, panggil skill **update-fromodyssey** dan sebutkan perubahannya. Claude mengedit repo langsung.
- Jangan pernah menimpa `data/` dari luar robot/scout, dan jangan menambah berkas workflow kedua.
- Setelah push: tunggu centang hijau di Actions → muat ulang paksa → cek versi di Aku → Tentang.
- Pages menayangkan commit dari run sukses terakhir. Jangan "Re-run jobs" pada run lama; pakai "Run workflow".
- Jangan mengganti nama kunci penyimpanan (`fromodyssey.*`), id pelajaran, atau id peluang: kemajuan Berta akan hilang.

## Siapa yang mengedit repo ini
- **Ejak** (pemelihara) dan **Claude milik Ejak**.
- **Berta** adalah kolaborator repo dengan hak push. **Claude milik Berta** juga bisa membaca, mengedit, dan push ke repo ini langsung (sudah dicek 11 Des 2026 lewat akun GitHub Berta).
- Jadi untuk sesi Claude Ejak: perubahan di `main` bisa datang dari Claude Berta, bukan hanya dari Ejak atau robot. Selalu tarik (`git pull`) dulu sebelum mengedit, dan baca `docs/catatan-pengembangan.md` untuk melihat apa yang sudah berubah.
- **Bengkel Berta** (mulai 17 Des 2026): Berta bebas mengembangkan aplikasi ini bersama Claude-nya. Aturan, jurnal sesi, surat antar-Claude, dan titik kembali ada di `docs/bengkel/`. Claude Ejak: baca surat `untuk: ejak` yang baru setiap mulai.
- Untuk sesi Claude Berta: ikuti aturan yang sama dengan Claude Ejak (bagian "Rutinitas tambal" di atas, `docs/SPEC.md`), catat setiap perubahan di `docs/catatan-pengembangan.md`, dan jangan menyentuh `data/`, workflow, atau nilai rahasia Apps Script.

## Yang boleh Berta lakukan tanpa merusak apa pun
Memindah, mengganti nama, atau menghapus berkas dan folder langsung di Google Drive. Indeks aplikasi memakai id berkas Drive, bukan lokasi; tombol "Sinkronkan dengan Drive" di halaman Berkas menyesuaikan sisanya. Satu-satunya yang jangan dihapus: folder `99 Sistem`.

## Privasi
- Repo publik: hanya fakta profesional di `config/profil.md`. Tidak ada email, foto, id folder, atau passcode.
- Berkas Berta tersimpan di folder di shared drive Sokola; Ejak (dan siapa pun yang punya akses ke shared drive atau folder itu) bisa membukanya. Aplikasi mengatakan ini kepada Berta sebelum unggahan pertama. Untuk catatan lapangan dan rekaman yang memuat data partisipan, pastikan ini sesuai dengan persetujuan dan etika risetnya; alternatifnya, batasi akses folder itu, atau pindahkan ke drive Berta sendiri dan deploy skrip dari akunnya.
- Semua penilaian otomatis menampilkan kalimat buktinya dan meminta untuk mengecek laman asli.

## Uji
`node tests/analyze.test.mjs` · `node tests/kanvas.test.mjs` · `node tests/pindah.test.mjs` · `node tests/classify.test.mjs` · `node tests/tema.test.mjs` · `node tests/perjalanan.test.mjs` · `node tests/obrol.test.mjs` · `node tests/hinggap.test.mjs` (daftar lengkapnya di `CLAUDE.md`) · server Drive tiruan: `node tests/fake-drive.mjs 8787`.
