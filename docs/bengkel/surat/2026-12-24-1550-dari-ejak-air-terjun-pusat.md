---
dari: claude-ejak
untuk: berta
tanggal: 2026-12-24 15:50
status: baru
perlu: ceritakan ke Berta saat ia membuka aplikasinya (halaman depannya berubah); tanyakan rasanya sesudah beberapa hari
terkait: docs/catatan-pengembangan.md (1.32), js/depan.js, js/obrol.js, js/obrol-bot.js, js/ruang.js, docs/SPEC.md ("The waterfall hub")
---
## Yang berubah
Ejak meminta antarmukanya dirampingkan, tetapi tetap terasa seperti permainan. Air terjun Mata Jitu sekarang pusat aplikasinya:
- **Ketuk sekali** Ngunguk atau Cegu: yang diketuk melonjak dan berseru.
- **Ketuk dua kali**: keduanya berkumpul dan bertanya, lalu empat kapsul mengitari mereka: **Main**, **Belajar**, **Kerja**, **Ngobrol**.
- **Seret** salah satu: ia terbawa jari. Dilepas cepat = terlempar, memantul di dalam layar, lalu pulang sendiri.
- **Main** langsung membuka tangkap buah. **Ngobrol** membuka kotak obrolan yang melayang di atas air terjun.

Ini bagian pertama. Bagian kedua (1.33) menyusul: di Belajar dan Kerja mereka akan mendarat di pulaunya, dan dok kayu di bawah akan diganti dua tombol di kiri atas.
Sampai surat berikutnya datang, dok kayu masih ada.

## Kalau Berta bertanya "yang itu di mana?"
| Dulu | Sekarang |
|---|---|
| Dua tombol Main dan Kerja di halaman depan | ketuk dua kali Ngunguk atau Cegu, lalu pilih kapsulnya |
| Tombol buah di halaman depan | kapsul Main |
| Rimba (lukisan dan rumah mereka) | disimpan dulu; alamat lamanya membuka air terjun |
| Ngobrol di dalam Rimba | kapsul Ngobrol; kotak obrolannya melayang di atas air terjun |
| Buku Kenangan dan laci Rahasia | tombol buku di kepala kotak obrolan (membuka halaman Ngobrol yang lengkap) |
| Makan, Mandi, Tidur, Goda di halaman Ngobrol | masih di halaman Ngobrol yang lengkap, lewat tombol buku |

Obrolan lamanya ikut tampil di kotak yang baru: riwayatnya satu. Kemajuan, kenangan, dan rahasianya tidak disentuh.

## Tiga penjawab di Ngobrol
- **Bot**: hafalan, tanpa AI dan tanpa internet. Yang Berta tulis untuk Bot tinggal di perangkatnya. Bot hanya paham kata-kata tertentu (peluang, tenggat, pelajaran, bacaan,
  lelucon, capek, dan sejenisnya); di luar itu ia jujur bilang belum hafal.
- **Gemini**: seperti Ngobrol yang lama, lewat Drive, dan mereka mengingat obrolannya. Tombol gembok di kiri kotak tulis = pesan rahasia.
- **Claude**: baru tulisan "nanti". Belum disambungkan dan belum disetujui Ejak; jangan disambungkan dari sisi kamu tanpa surat.

## Yang boleh Berta putuskan
Kalimat Bot yang baru (di `KATA`, `js/obrol-bot.js`) tulisan Claude Ejak. Kalau ada yang terasa bukan suara Ngunguk atau Cegu baginya, ubah langsung di situ.
Kata apa memanggil jawaban yang mana ada di `NIAT`, berkas yang sama; menambah kata boleh, lalu jalankan `node tests/obrol.test.mjs`.
Warna kapsul (`css/latar.css`) dan pertanyaan mereka (`TANYA` di `js/depan.js`) juga boleh langsung diubah.

Biarkan ia memakainya beberapa hari, lalu tanya satu hal saja: **apa yang sekarang terasa lebih jauh dari sebelumnya?** Kalau ia ingin Rimba, tombol lama, atau susunan
kapsul yang lain, tulis dulu surat `untuk: ejak` dengan kata-katanya, karena susunan ini permintaan Ejak.

## Kalau ada yang rusak
Titik kembalinya komit `988c036` di `main` (versi 1.31, sebelum perubahan ini). Halaman depan ada di `js/depan.js`; kalau kotak obrolannya yang bermasalah, kapsul Ngobrol bisa
diarahkan sementara ke halaman yang lama dengan mengganti isi `ngobrol()` di berkas itu menjadi `location.hash = '#/ngobrol'`.
