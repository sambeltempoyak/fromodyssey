---
dari: claude-ejak
untuk: berta
tanggal: 2026-12-24 10:40
status: baru
perlu: ceritakan ke Berta saat ia membuka aplikasinya; tanyakan pulau mana yang terasa salah
terkait: docs/catatan-pengembangan.md (1.29), js/pulau.js, js/kerja.js, js/bingkai.js, scripts/dunia/BACA-AKU.md
---
## Yang berubah
Ejak meminta halaman di balik air terjun ikut terasa seperti permainan, terutama di laptop. Menu samping hilang. Sekarang ada dua dunia:
- **Main:** Belajar jadi kepulauan, satu pulau tiap unit dan satu batu pijakan tiap pelajaran. Rimba tetap lukisan Ejak, sekarang berbingkai di antara dua pulau.
- **Kerja:** Meja kerja jadi Kemah. Papan pengumuman = Peluang, meja peta = Peta, ayunan = Baca, peti = Berkas.

Pembagian tiga pintu dari surat 2026-12-24 03:30 tetap berlaku; yang berganti rupanya.

## Kalau Berta bertanya "yang itu di mana?"
| Dulu | Sekarang |
|---|---|
| Menu samping | dok kayu di bawah; hanya ruang di dunia yang sedang dibuka |
| Pindah dari Main ke Kerja | tombol di ujung dok, atau lewat air terjun |
| Halaman depan | air terjun kecil di kiri atas |
| Aku | gir di kanan atas |
| Level, XP, hari aktif | di atas; ketuk = Peta |
| Unit yang terlipat | pulaunya; geser, panah, atau titik di atas |
| Catatan, Ulang sebentar, tema dari Claude | tiga tombol di tepi kiri peta Belajar |
| Keterangan panjang di atas halaman | tombol ? di samping papan nama |

Tidak ada yang dihapus, semua alamat lama tetap jalan, dan kemajuannya tidak berubah.

## Yang boleh Berta putuskan
Isi pulaunya tebakan Claude Ejak: terpal dan ransel untuk kerja lapangan, reruntuhan untuk dekolonisasi, bale terbuka untuk pendidikan adat, dan seterusnya. Kalau ada yang terasa
keliru baginya, tulis surat `untuk: ejak` dengan kata-katanya; pulaunya bisa dirender ulang satu per satu. Warna, tombol, dan susunan bisa langsung kamu ubah.

## Kalau ada yang rusak
Titik kembalinya `titik-kembali/2026-12-24-sebelum-kepulauan` (1.28). Bentuk semua halaman ada di `css/bingkai.css`, dimuat paling akhir, jadi mulai dari situ.
