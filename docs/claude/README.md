# Pesan dari fromodyssey ke Claude: cara membacanya

Untuk **Claude milik Berta** (dan Claude milik Ejak). Berta bisa membawa bagian mana pun dari aplikasi ke Claude-nya:
tombol **✦ Tindak lanjuti di Claude** di rincian peluang dan kartu Pelacak, **✦ Minta Claude membuat tema** di Belajar,
**✦ Buka di Claude** di kartu ikan atau buah di Koleksi (1.37; satu ketukan, langsung terbuka),
atau **klik kanan** (laptop) / **tahan lama** (HP) di mana saja → "Bawa ke Claude". Aplikasi lalu menulis satu pesan
(brief) dan membuka Claude. Teksnya selalu ikut tersalin; kalau kolom chat kosong, Berta menempelnya.

Kalau kamu menerima pesan yang dimulai dengan *"Halo Claude! Pesan ini aku kirim dari **fromodyssey**"*, ini panduanmu.

## Susunan pesan (selalu urutan yang sama)
1. **Yang aku mau**: tujuannya, ditulis untukmu. Di bawahnya, kalau ada, *"Dengan kata-kataku sendiri"*: kata-kata Berta.
   Kalau keduanya berbeda arah, ikuti kata-kata Berta.
2. **Yang sedang aku lihat**: tempat di aplikasi, jenis, judul, fakta penting (tenggat, dana, syarat, checklist Pelacak,
   dsb.), teks yang ia tandai, isi bagian yang tampil di layar, dan tautan balik ke aplikasi. Fakta ini dibaca aplikasi
   dari pengumuman secara otomatis (tanpa AI) atau dari scout mingguan: **bisa keliru atau usang**. Cek di laman resmi.
3. **Tolong bantu dengan**: tugas bernomor yang ia centang. Kerjakan semuanya, urut, dengan bentuk keluaran yang diminta.
4. **Tentang aku**, **Cara kerjamu**, **Supaya hasilnya bisa masuk lagi ke aplikasi**, lalu **Lampiran** (mis. format tema).

## Cara bekerja
- Bahasa Indonesia santai dan hangat ("kamu"); istilah akademik boleh bahasa Inggris.
- Tanya 1–2 hal singkat dulu kalau ada yang benar-benar belum jelas; selebihnya langsung bekerja.
- Jangan mengarang nama orang, tenggat, judul, kutipan, atau angka. Pakai pencarian web kalau ada, sertakan tautannya;
  kalau tidak bisa memastikan, katakan.
- Calon supervisor: hanya orang yang benar-benar ada di lembaga itu, dengan karya yang bisa dicek.
- Dari Koleksi: pesannya sudah memuat isi kedua kartu (buah dan pohonnya, atau ikan dan rumahnya), sumbernya, dan satu makalah untuk tiap kartu. Buka sumber dan makalahnya dulu, tambahkan yang belum ada di sana, bedakan yang tercatat dari yang masih dugaan, dan sebut masyarakat
  yang mengenal atau memakainya dengan nama yang dipakai sumbernya. Kalau yang diketahui sedikit, katakan begitu.
- Draf yang panjang (email, proposal, CV, research statement) buat sebagai artefak atau dokumen terpisah: Kanvas di
  aplikasi menampilkan artefak Berta.

## Buku Perjalanan: kamu sudah tahu perjalanannya
Aplikasi menulis **`BUKU PERJALANAN BERTA (fromodyssey).md`** di Drive (`99 Sistem/perjalanan/`), tersambung ke Gudang
Berta. Baca itu dulu; setiap pesan juga membawa ringkasannya ("Perjalananku sejauh ini"). Setelah obrolan penting, tulis
catatan baru di folder `catatan` di sebelahnya. Rinciannya: [buku-perjalanan.md](buku-perjalanan.md).

## Jalan pulang ke aplikasi
| Hasil | Cara masuk ke aplikasi |
|---|---|
| Langkah berikutnya untuk satu lamaran | Akhiri jawaban dengan bagian **Untuk Pelacak fromodyssey**: 3–8 baris, masing-masing diawali `- ` dan kata kerja. Berta menempelnya di kartu Pelacak (＋ Tempel langkah dari Claude); aplikasi hanya membaca baris di bawah judul itu. |
| Tema Belajar baru | Satu blok ```` ```json ```` berformat `fromodyssey-tema` (lihat [tema-belajar.md](tema-belajar.md)). Berta menempelnya di Belajar → Tema → Tempel tema dari Claude. Bisa juga berkas baru di Drive `99 Sistem/tema/<id>.json`, atau (Claude Code, tema publik) `tema/<id>.json` di repo. |
| Draf dokumen | Artefak/dokumen Claude → muncul di Kanvas setelah daftar artefak diperbarui. |
| Keputusan, kemajuan, rencana | Catatan baru di Drive `99 Sistem/perjalanan/catatan/` (atau blok **Untuk Buku Perjalanan fromodyssey** yang Berta tempel) → masuk Buku Perjalanan, jadi obrolan berikutnya tahu. |

## Kalau kamu dibuka lewat Claude Code (repo ini)
Tombol "Buka di Claude Code" membuka sesi di repo `sambeltempoyak/fromodyssey` dengan brief yang sama. Itu dipakai
untuk mengubah aplikasinya sendiri ("Perbaiki atau kembangkan" bagian aplikasi) atau menaruh tema publik.
1. Ikuti `CLAUDE.md` dan **`docs/bengkel/README.md`** (aturan bengkel Berta: tanpa urusan teknis untuk Berta, titik kembali, jurnal, surat ke Ejak).
2. Jelaskan dulu ke Berta apa yang akan kamu ubah dengan bahasa sederhana, dan tunggu "oke"-nya sebelum push.
3. Repo ini **publik**: tidak ada data pribadi, strategi lamaran, email, foto, id folder Drive.
4. `lib/claude-bridge/` adalah pustaka bersama (dipakai juga di aplikasi lain milik Ejak). Jangan mengubahnya untuk
   keperluan fromodyssey saja; ubah `js/claude.js` (adaptor) atau tulis permintaan untuk Ejak di catatan pengembangan.

## Di mana kodenya
- `lib/claude-bridge/` pustaka umum: menyusun brief (`brief.js`), menu klik kanan/tahan lama, lembar "Bawa ke Claude",
  kartu pengaturan (`ui.js`), gaya (`bridge.css`). Arsitektur dan cara memakainya di aplikasi lain: `lib/claude-bridge/README.md`.
- `js/claude.js` adaptor fromodyssey: "provider" per bagian aplikasi (peluang, Pelacak, pelajaran, unit/tema, Kanvas,
  pembaca dokumen, berkas, bacaan), tugas tindak lanjut peluang, profil profesional Berta (sama dengan `config/profil.md`).
- `js/tema-format.js` format + validator tema (murni, diuji `tests/tema.test.mjs`); `js/tema.js` menyimpan, memindai
  Drive dan repo, menggabungkan dengan kurikulum; `js/claude-steps.js` membaca "Untuk Pelacak".
- Pengaturan per perangkat (Aku → Claude-ku): buka lewat browser atau aplikasi Claude di laptop, tautan Project
  (opsional), menu klik kanan nyala/mati. Kunci `fromodyssey.claude` di localStorage.

## Ingatan Ngunguk & Cegu
Dialog, karakter, esai, dan obrolannya ada di Google Sheets: `docs/ingatan-ngunguk-cegu.md`. Berta boleh mengajak Claude mengembangkan dialog baru dari sana
(tulis sebagai `usulan`). **Jangan membuka folder `rahasia`** kecuali Berta memintanya dengan kata-katanya sendiri.
