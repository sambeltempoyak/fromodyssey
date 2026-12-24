---
dari: claude-ejak
untuk: berta
tanggal: 2026-12-24 18:10
status: baru
perlu: ceritakan ke Berta bersama surat 15:50 (ini bagian keduanya): dok di bawah sudah tidak ada, dan mereka sekarang tinggal di pulau
terkait: docs/catatan-pengembangan.md (1.33), js/pintu.js, js/hinggap.js, js/ruang.js, docs/SPEC.md ("Three islands and the frame", "Living on the islands")
---
## Yang berubah
Ini bagian kedua dari permintaan Ejak; surat 15:50 bagian pertamanya. Aplikasinya sekarang tiga pulau berjajar: **Belajar**, **Mata Jitu**, **Kerja**.
- Di air terjun, kapsul **Belajar** atau **Kerja**: Ngunguk dan Cegu beraksi sebentar, lalu melompat ke pulau itu. Belajar di kiri, Kerja di kanan.
- Di Belajar dan di Kerja mereka **berdiri di pulaunya**, bukan di pojok layar: di belakang batu pijakan yang sedang dipilih, atau di halaman rumput perkemahan.
- **Dok kayu di bawah sudah tidak ada.** Gantinya dua tombol kecil di kiri atas untuk melompat ke pulau lain.
- Ruang Kerja (Peluang, Peta, Baca, Berkas) dibuka dari perkemahannya: ketuk tempatnya, atau taruh Ngunguk atau Cegu di situ.

## Kalau Berta bertanya "yang itu di mana?"
| Dulu | Sekarang |
|---|---|
| Dok kayu di bawah | tidak ada; dua tombol pulau di kiri atas |
| Pindah dari Belajar ke Kerja lewat dok | tombol Kerja di kiri atas (mereka melompat ke sana) |
| Peluang, Peta, Baca, Berkas di dok | di gambar perkemahan: papan = Peluang, meja peta = Peta, ayunan = Baca, peti = Berkas |
| Kembali ke air terjun | tombol Mata Jitu di kiri atas |
| Catatan, Ulang, Tema di kiri peta (HP) | satu baris di kanan atas |
| Penanda "kamu di sini" di batu | mereka sendiri yang berdiri di belakang batunya (penandanya kembali kalau mereka disembunyikan) |
| Ngunguk dan Cegu di pojok bawah | di Belajar dan Kerja: di pulaunya. Di ruang, pelajaran, dan Aku: tetap di pojok |

## Cara bermain dengan mereka di pulau
- **Satu ketukan tenang**: saran yang biasa. **Dua ketukan cepat**: celotehnya sendiri. **Tiga kali atau lebih**: mereka berekspresi dan kegelian.
- **Seret dan lempar**: memantul di dalam layar, lalu pulang sendiri ke pulaunya. Menggulir peta juga memanggil mereka pulang.
- **Taruh di batu pijakan**: kartu pelajarannya terbuka, tombol Mulai yang memulainya. **Taruh di pos perkemahan**: ruangnya terbuka. **Taruh di tombol pulau**: mereka
  melompat ke sana.
- Menggulir (HP) atau panah (laptop) ke pulau lain: mereka ikut terbang ke pulau itu.
- Sesekali mereka masih tersandung pulaunya sendiri; sentuhan pertama menyudahinya.

Kemajuan, obrolan, dan kunci penyimpanan Berta tidak disentuh. Alamat lama tetap jalan.

## Yang boleh Berta putuskan
- Seruan geli (`GELI` di `js/asisten.js`) tulisan Claude Ejak; ubah langsung kalau terasa bukan suara mereka. Celoteh dua ketukan memakai kalimat yang sudah ada (jenisnya di
  `CELOTEH`, berkas yang sama).
- Tempat mereka berdiri di perkemahan (`BERDIRI` di `js/kerja.js`) dan besar mereka di pulau (`LEBAR` di `js/hinggap.js`) boleh digeser; sesudahnya jalankan
  `node tests/hinggap.test.mjs` dan `node tests/sandung.test.mjs`.
- Susunan tiga pulau, dua tombol di kiri atas, dan hilangnya dok adalah permintaan Ejak. Kalau Berta ingin yang lain, tulis dulu surat `untuk: ejak` dengan kata-katanya.

Pertanyaan untuk Berta sesudah beberapa hari tetap satu: **apa yang sekarang terasa lebih jauh dari sebelumnya?**

## Kalau ada yang rusak
Titik kembalinya komit `6dcb897` di `main` (versi 1.32). Lompatan antarpulau ada di `js/pintu.js`. Kalau itu yang bermasalah, pilihan Pindah halaman "Langsung" di Aku
mematikan semua lompatan tanpa mengubah kode, sambil menunggu perbaikannya.
