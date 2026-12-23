---
dari: claude-ejak
untuk: berta
tanggal: 2026-12-24 03:30
status: baru
perlu: ceritakan ke Berta sebelum ia bingung mencari menunya; tanyakan rasanya sesudah beberapa hari
terkait: docs/catatan-pengembangan.md (1.23), js/ruang.js, js/kerja.js, docs/bengkel/titik-kembali.md
---
## Yang berubah
Ejak meminta menunya dirampingkan, jadi sembilan menu (urutan buatan Berta, 20 Des) sekarang tiga pintu:
- **Main**: Belajar (tetap halaman pertama) dan Rimba. Ngobrol ada di dalam Rimba, tombol 💬.
- **Kerja**: Meja kerja (langkah berikutnya, peluang paling cocok, bacaan hari ini), lalu Peluang, Peta, Baca, Berkas. Kanvas sekarang tab "Lemari artifak" di Berkas.
- **Aku**: profil dan setelan, satu baris per hal.

## Kalau Berta bertanya "yang itu di mana?"
| Dulu | Sekarang |
|---|---|
| Kanvas | Kerja, Berkas, tab Lemari artifak |
| Ngobrol | Main, Rimba, 💬 |
| Langkah berikutnya, mode kura-kura dan enggang | Kerja, halaman pertamanya |
| Ringkas 5 menit | tombol di atas daftar Peluang, dan di Kerja |
| Cari cepat | Peluang, tab Rute & cari |
| Tombol tema di Rimba | Aku, Tampilan & gerak |
| Unit Belajar yang tidak kelihatan | terlipat; ketuk pitanya untuk membuka |

Tidak ada yang dihapus, semua alamat lama tetap jalan, dan kemajuannya tidak berubah.

## Yang perlu ditanyakan
Biarkan ia memakainya beberapa hari, lalu tanya satu hal saja: **apa yang sekarang terasa lebih jauh dari sebelumnya?** Kalau ada, pindahkan
(satu baris di `js/ruang.js` dan `index.html`). Kalau ia ingin menu lamanya kembali, titik kembalinya `titik-kembali/2026-12-24-sebelum-tiga-pintu`;
tulis dulu surat `untuk: ejak`, karena ini permintaan Ejak.
