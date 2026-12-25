# Koleksi: 50 ikan dan 50 buah

- `daftar.py`: nama, asal, catatan, urutan. Mengubah kalimat atau urutan: sunting di sini, lalu `python3 scripts/koleksi/pasang.py -`. **Jangan mengganti id.**
- `cerita.py`: satu paragraf untuk tiap ikan dan buah, dengan satu atau dua sumber yang bisa dibuka. Sunting di sini, lalu `python3 scripts/koleksi/cerita.py`: ia memeriksa semuanya dan
  menulis `js/koleksi-cerita.js`. Isinya hanya dari sumber yang ditautkan; kalau yang diketahui sedikit, katakan sedikit; masyarakat yang memakai atau menamainya disebut dengan nama yang dipakai sumbernya.
- `kartu.py`: kartu kedua tiap jenis (buah: tanamannya; ikan: danau, sungai, atau rawanya), dan satu makalah untuk tiap kartu. Sunting di sini, lalu `python3 scripts/koleksi/kartu.py` (perlu Pillow): ia
  memeriksa semuanya dan menulis `js/koleksi-kartu.js`. Judul, penulis, dan jumlah rujukannya di `makalah.json`, diambil dari Crossref dengan `--ambil` (setengah menit; lalu perbarui bulan di `KUTIPAN`).
  Aturan memilih makalahnya ada di kepala berkasnya: yang isinya paling dekat dengan kartunya, lalu yang paling sering dirujuk; kalimatnya menurut abstraknya, dan tidak lebih dari judulnya kalau
  abstraknya tidak bisa dibaca. Jangan menulis DOI dari ingatan: cari dulu di Crossref, buka, baru tulis.
- `foto_rumah.tsv` dan `foto_rumah.py <folder unduhan> [kunci …]`: 50 foto tanaman (`assets/koleksi/pohon/`) dan 28 foto perairan (`assets/koleksi/habitat/`), dengan pemotret, lisensi, dan
  keterangannya. Hanya dipotong dan dikecilkan. Tidak ada wajah orang. Kalau fotonya bukan jenis atau perairan itu persis, keterangannya atau tulisannya mengatakannya.
- `sumber.json`: pemotret, lisensi, dan alamat tiap foto. Hanya lisensi yang membolehkan pengubahan (tanpa ND), dan kreditnya selalu tampil di kartu.
- `potong.py`: menggunting ikan atau buah dari fotonya. Modelnya ISNet (`isnet-general-use.onnx` dari rilis proyek rembg di GitHub); tidak disimpan di repo.
- `pasang.py <folder guntingan> [id …]`: membalik ikannya supaya menghadap kanan, mengecilkan ke 360 px, memadatkan warnanya, menulis `assets/koleksi/` dan `js/koleksi-data.js`.
  Buah yang terpotong lurus karena fotonya habis di situ dibulatkan tepinya (`BULAT`, satu atau beberapa lengkung per buah), dan yang isinya ikut tembus pandang dipadatkan (`PADAT`): periksa dengan mata,
  di atas latar hijau. Delapan gambar dibersihkan tangan dari serpihan di tepinya sesudah dipasang (1.43: beri-emas, durian, honje-matahari, pinang-yaki, rambutan, cupang-enisae, cupang-jawa, gobi-hitam):
  memasangnya ulang mengembalikan serpihannya.

- `lukis.py <folder guntingan> [id …]`: versi lukisnya untuk rumah kaca dan akuarium (`assets/koleksi/lukis/`, dan ukurannya di `js/kaca/foto.js`): butirannya dihaluskan, terangnya didekatkan, cahayanya
  dari kiri atas. Fotonya sendiri tidak diganti: itu yang tampil di kartu. Lukisannya karya turunan, jadi lisensinya ikut fotonya (yang SA tetap SA), dan kalimat kredit di kartunya menyebut pengolahan ini.

## Mengganti atau menambah satu
1. Cari fotonya di iNaturalist atau Wikimedia Commons (lisensi CC0, BY, BY-SA, BY-NC, atau BY-NC-SA), gunting dengan `potong.py`.
2. Tambah barisnya di `daftar.py`, kreditnya di `sumber.json`, dan ceritanya di `cerita.py`; jalankan `pasang.py` dan `cerita.py`.
3. Ikan: masukkan id-nya ke satu wilayah di `WILAYAH` (`js/kaca/air.js`). Buah: kalau tanamannya bukan semak biasa, daftarkan bentuknya di `js/kaca/rumah.js`.
4. `python3 scripts/koleksi/lukis.py <folder guntingan> <id>` melukis versinya untuk ruangannya dan menulis `js/kaca/foto.js`.
5. `node scripts/lukis/rak.mjs <id>` menaruhnya di pot atau di bingkai untuk raknya.
6. Kartu keduanya: satu baris foto di `foto_rumah.tsv` (`python3 scripts/koleksi/foto_rumah.py <folder unduhan> <kunci>`), tulisan, sumber, dan dua makalahnya di `kartu.py`; ikan cukup menunjuk satu tempat
   di `TEMPAT` kalau perairannya sudah ada. Lalu `kartu.py --ambil`.
7. `node tests/koleksi.test.mjs` memeriksa bahwa semuanya lengkap dan tidak ada berkas yang tertinggal.

## Endemik atau tidak
`E` hanya kalau di alam jenis itu hanya hidup di Indonesia. Tumbuhan: World Checklist of Vascular Plants (Kew), lalu letak pengamatannya dicek supaya tidak ada yang juga di
Timor-Leste, Malaysia, atau Papua Nugini. Ikan: daftar ikan endemik Indonesia dan FishBase. Kalau ragu, pakai `A` (Asli Nusantara) atau jangan dipakai.
Status IUCN hanya diisi kalau sudah dibaca di sumbernya; kalau belum, `-`.
