# Peta teknis fromodyssey (untuk Claude Berta, bukan untuk Berta)

Semua yang teknis ada di sini, supaya kamu tidak perlu bertanya ke Berta. Repo ini publik: berkas ini tidak memuat nilai
rahasia, email, atau id folder. Kalau ada yang tidak cocok dengan kenyataan, percayai kenyataannya, perbaiki berkas ini,
dan catat di jurnal.

## 1. Bagian-bagian dan siapa pemegangnya
| Bagian | Jalan di | Pemegang | Kamu boleh? |
|---|---|---|---|
| Situs (HTML/CSS/ES modules, tanpa build) | GitHub Pages, dari `main` lewat satu workflow `perbarui-dan-terbitkan.yml` | repo `sambeltempoyak/fromodyssey` (publik; Berta kolaborator push) | ya, semua di `js/`, `css/`, `index.html`, `assets/`, `tema/`, `docs/` |
| Domain `alberta.sokola.org` | DNS sokola.org di Squarespace → CNAME ke GitHub Pages | Ejak (admin sokola.org) | tidak |
| Robot harian (feed peluang) | GitHub Actions, cron 22:17 UTC + setiap push (kecuali `docs/bengkel/**`) | Ejak | tidak; jangan ubah workflow, `scripts/`, `data/` |
| Scout mingguan (peluang dipilih Claude) | tugas terjadwal di Claude milik Ejak | Ejak | tidak |
| Server Drive | Google Apps Script di akun Google Ejak: `Code.gs` (v7) + `Ngobrol.gs` + `Ingatan.gs` + `Claude.gs`; nilai rahasia di Script Properties | Ejak | edit salinan `apps-script/Code.gs` boleh, tapi baru berlaku setelah Ejak menempel dan deploy (surat) |
| Login Google | OAuth client proyek Google Cloud "lumbung sokola" (hanya ID token) | Ejak | tidak |
| Folder Drive aplikasi | satu folder di shared drive Sokola (Berta dan Ejak bisa membuka) | bersama | baca/buat berkas lewat konektor Google Drive; jangan hapus `99 Sistem` |
| Ngunguk & Cegu (model, gerak, suara) | `lib/ngunguk-cegu/` = salinan dari repo privat Pawon milik Ejak | Ejak | tidak (surat); penempatan dan kapan bicara di `js/asisten.js` boleh |
| Pindah halaman, naik level | `js/pindah.js`, `js/naik.js`, `css/pindah.css` | bersama | ya |
| Halaman depan sebagai pusat (1.32): ketuk dua kali, lima kapsul, lempar-lemparan | `js/depan.js` (`KAPSUL` = daftar pilihannya), `js/mata-jitu/ulah.js` (tingkah dan lemparan), `css/latar.css` | bersama | ya, buat titik kembali dulu; ini permintaan Ejak, jadi perubahan susunannya lewat surat |
| Koleksi dan Tangkap Ikan (1.34, 1.37, rupa baru 1.41, rak dan dua kartu 1.43, ditangkap dulu 1.44): pelajaran melepas yang baru, permainannya memberikannya; rumah kaca, akuarium, rak, kartu buah dan pohonnya, kartu ikan dan rumahnya | `js/koleksi.js` (aturan terbukanya; `PELUANG` dan `SABAR`: seberapa sering yang baru muncul), `js/mata-jitu/baru.js` (giliran dan cahaya yang baru di kedua permainan; kalimatnya di `KATA`, `js/mata-jitu/kata.js` dan `js/mata-jitu/tangkap-ikan.js`), `scripts/koleksi/daftar.py` (nama, urutan, catatan), `scripts/koleksi/cerita.py` (cerita dan sumbernya), `scripts/koleksi/kartu.py` (kartu kedua dan satu makalah tiap kartu), `scripts/koleksi/foto_rumah.tsv` (foto pohon dan perairannya, dengan kreditnya), `js/ruang-koleksi.js` (halamannya dan tampilan Ruang), `js/rak-koleksi.js` (tampilan Rak), `js/kartu-koleksi.js` (kedua kartunya), `js/kaca/air.js` (`WILAYAH`: ikan mana di air mana), `js/kaca/rumah.js` (buah mana di tanaman yang mana, warna siang dan malam: `SIANG`, `MALAM`), `scripts/lukis/koleksi.mjs` (gambar pot, daun, meja, batu), `scripts/lukis/rak.mjs` (isi raknya), `js/mata-jitu/tangkap-ikan.js`; diuji `tests/koleksi.test.mjs` | bersama | ya; jangan mengganti id, jangan mengurangi yang sudah milik Berta (`koleksi` di progresnya), jangan menulis "endemik" untuk yang juga tumbuh di negara lain, dan cerita hanya dari sumber yang ditautkan; makalahnya yang benar-benar ada (DOI dari Crossref). Rupanya ada aturannya (`docs/SPEC.md`): yang paling terang dan berwarna buah dan ikannya, latarnya tenang |
| Ngobrol yang melayang di halaman depan (1.32) | `js/obrol.js` (kotaknya), `js/obrol-bot.js` (Bot: kata apa memanggil kalimat yang mana; diuji `tests/obrol.test.mjs`), `js/hafalan.js` (Bot mengingat obrolan AI yang dulu), `js/pakai.js` (panel Pemakaian AI), `js/pilih-model.js` (menu siapa yang menjawab, dan aturan Otomatis) | bersama | ya; kalimat Bot yang baru ada di `KATA`. Claude sebagai penjawab: ada di server sejak 1.45 (`apps-script/Claude.gs`); batas belanjanya hanya Ejak yang mengubah |
| Susunan menu: tiga pulau Belajar, Mata Jitu, Kerja, plus Aku (1.33) | `js/ruang.js` (sumbernya: `PULAU3`, `jalanKeluar`), `index.html` (dua tombol pulau di kiri atas), `js/bingkai.js` | bersama | ya, buat titik kembali dulu; `js/ruang.js` dan `index.html` harus sama (dijaga `tests/pindah.test.mjs`). Tanpa dok di bawah dan susunan tiga pulau adalah permintaan Ejak: perubahannya lewat surat. Rimba disimpan dulu sejak 1.32; cara mengembalikannya di `js/ruang.js` |
| Mereka tinggal di pulau dan melompat antarpulau (1.33) | `js/hinggap.js` (di mana mereka berdiri; diuji `tests/hinggap.test.mjs`), `js/pintu.js` (lompatannya), `js/asisten.js` (`hinggap`, tiga tempo ketukan `ketuk`), `js/sandung.js` (tersandung) | bersama | ya; seruan geli (`GELI`), tempat berdiri di perkemahan (`BERDIRI` di `js/kerja.js`) dan besar mereka di pulau (`LEBAR`) boleh langsung diubah
| Warna seluruh aplikasi: satu templat gradien, empat tingkat (1.39) | `css/theme.css` (`--g-emas`, `--g-toska`, `--g-dalam`, `--g-kertas`), aturannya di `docs/SPEC.md` ("Templat gradien") | bersama | ya, ganti di templatnya, bukan per halaman; dijaga `tests/templat.test.mjs` dan `tests/contrast.mjs` |
| Bentuk halaman: lempeng tanah, papan nama, tombol, kartu | `css/bingkai.css` (dimuat sesudah gaya tiap halaman), `js/tempat.js` (papan nama) | bersama | ya; kontras dijaga `tests/contrast.mjs` |
| Peta Belajar (kepulauan) dan Kemah | `js/pulau.js`, `css/pulau.css`, `js/kerja.js`, `css/kerja.css`, `js/dunia-data.js` (letak jalan dan pos, ditulis skrip) | bersama | ya; batu pijakan dibuat dari `js/lessons.js`, jadi pelajaran baru muncul sendiri |
| Gambar pulau, perkemahan, ikon | `assets/dunia/`; perendernya `scripts/dunia/` (`BACA-AKU.md` di situ) | Ejak | memakai yang ada: ya; gambar baru: surat |
| Jembatan Claude | `lib/claude-bridge/` (dipakai juga aplikasi lain Ejak) + `js/claude.js` | bersama | `js/claude.js` boleh; pustakanya hanya kalau tetap umum |
| Claude lalu Gemini (Ngobrol, tanggapan esai) | lewat Apps Script: Claude sampai batas belanja bulanannya, lalu model Gemini gratis bertingkat | Ejak | tidak (sisi server) |

## 2. Data Berta
- Di peramban: `localStorage` kunci `fromodyssey.v1` (state utama) dan kunci lain `fromodyssey.*`. **Jangan ganti nama kunci.**
  Bagian baru = kunci baru atau properti baru di state (lihat `js/util.js` `save()`, dan `js/sync-merge.js` untuk cara digabung antarperangkat).
- Di Drive (lewat server `put/get` berdasarkan path, bukan id): `99 Sistem/progress.json` (cermin state), `99 Sistem/artifak.json`
  (Kanvas), `99 Sistem/perjalanan/` (Buku Perjalanan + `catatan/`), `99 Sistem/tema/`, `99 Sistem/aset/` (foto pribadi, tidak di repo).
- Aplikasi bisa menulis berkas JSON baru ke Drive **tanpa mengubah server**: `putJSONFile(path, obj)` / `getJSONFile(path)` di
  `js/drive.js`. `put` mengganti berkas bernama sama (yang lama ke sampah), jadi id berkasnya berganti tiap tulis.
- Dialog, aturan balasan, esai, obrolan, dan kenangan Ngunguk & Cegu: Google Sheets di `99 Sistem/ngunguk-cegu/` (`docs/ingatan-ngunguk-cegu.md`).
  Folder `rahasia` di dalamnya hanya dibuka kalau Berta memintanya langsung. Cadangan progres harian: `99 Sistem/cadangan/`.
- Konektor Google Drive milik Claude: bisa membaca dan membuat berkas baru, tidak bisa menimpa isi berkas yang ada.

## 3. Lingkungan kerjamu (Claude Code di repo ini)
- `git pull` dulu. Push: `git -c push.negotiate=true push origin main`.
- **Push tag ditolak** proxy git sesi Claude (17 Des 2026). Titik kembali = cabang `titik-kembali/…` (README §6).
- `gh` mungkin tidak masuk (tidak ada token). Cek terbitan dengan mengambil `https://alberta.sokola.org/js/config.js` (WebFetch)
  dan membaca `VERSION`, atau minta tolong Berta membuka **Aku → Tentang** (satu kalimat, bukan instruksi teknis).
- Jaringan shell biasanya hanya ke registry paket dan GitHub. Situs lain lewat WebFetch/WebSearch.
- Uji: daftar di `CLAUDE.md`; peramban tanpa kepala (Chrome kalau ada) di 390 px dan 1280 px; server Drive tiruan
  `node tests/fake-drive.mjs 8787` lalu `localStorage['fromodyssey.drive'] = {url:'http://localhost:8787', key:'test', sync:true}`.
- Pustaka dari CDN: kunci versi persis. Kontras teks ≥ 4,5:1 terang dan malam (`node tests/contrast.mjs`).
- Teks antarmuka: bahasa Indonesia santai ("kamu").

## 4. Perangkat Berta
- iPhone (layar utama memakai widget). fromodyssey terpasang sebagai aplikasi layar utama (PWA, ikon "F") dari Safari.
  Penyimpanan PWA terpasang terpisah dari Safari; sinkron lewat Drive setelah masuk Google.
- Di iPhone, PWA **tidak bisa** membuat widget layar utama. Rencana widget: `docs/bengkel/ide/widget-iphone.md`.
- Laptop juga dipakai (Chrome). Tidak ada Mac yang diketahui (penting untuk aplikasi iOS asli).

## 5. Akun dan izin yang harus ada di akun Claude Berta
- Konektor **GitHub** dengan akses ke `sambeltempoyak/fromodyssey` (untuk Claude Code dan chat).
- Konektor **Google Drive** dengan akun Google Berta yang bisa membuka shared drive Sokola.
- Paket berbayar (Pro atau lebih) untuk Claude Code, dan untuk widget iPhone (beta). **Status 18 Des 2026:** akun Berta = kursi di
  organisasi Sokola (Claude for Nonprofits, paket Team/Enterprise), dikelola admin organisasi (Ejak). Claude Code jalan. Ketersediaan
  widget untuk paket ini belum pasti: dicek bersama Berta (`ide/widget-iphone.md` §7).
- Instruksi di pengaturan Claude Berta (Settings → Instructions for Claude), satu baris:
  "Untuk apa pun tentang membuat atau mengubah fromodyssey (termasuk widget iPhone-nya), baca dulu docs/bengkel/README.md di repo GitHub sambeltempoyak/fromodyssey dan ikuti aturannya."
Status pengecekan ditulis di jurnal sesi perdana.

## 6. Tugas terjadwal (sejak 18 Des 2026, di akun Claude Berta)
- **Bengkel: cek mingguan** (Senin dini hari WIB, sesi Claude Code baru): `git pull`; cek run terakhir workflow terbit
  lewat API GitHub; baca surat `untuk: berta` yang `status: baru`; cek tabel titik kembali dan jurnal. Ia **tidak** mengubah
  kode aplikasi. Terbit gagal atau ada yang butuh Ejak → surat ke Ejak. Surat baru dari Ejak → ringkas di jurnal
  `YYYY-MM-DD-HHMM-cek-mingguan.md` supaya sesi Berta berikutnya menceritakannya. Minggu pertama tiap bulan: tulis
  `rapor-YYYY-MM.md` (README §8) kalau ada sesi Berta bulan lalu. Tidak ada temuan → tidak menulis apa pun.
- **Catetan: beres-beres bulanan** (tanggal 1): lihat `ANGGARAN & BERES-BERES` di Catetan Berta (bukan di repo).

## 7. Kalau buntu
1. Coba jalan lain yang bisa kamu kerjakan sendiri (README §5).
2. Kalau tetap butuh Ejak: surat (README §7), dan versi sementara yang tetap jalan.
3. Kalau aplikasi rusak setelah push: kembalikan dulu (README §6), cari sebabnya kemudian.
