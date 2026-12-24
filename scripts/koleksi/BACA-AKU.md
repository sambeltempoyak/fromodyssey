# Koleksi: 50 ikan dan 50 buah

- `daftar.py`: nama, asal, catatan, urutan. Mengubah kalimat atau urutan: sunting di sini, lalu `python3 scripts/koleksi/pasang.py -`. **Jangan mengganti id.**
- `cerita.py`: satu paragraf untuk tiap ikan dan buah, dengan satu atau dua sumber yang bisa dibuka. Sunting di sini, lalu `python3 scripts/koleksi/cerita.py`: ia memeriksa semuanya dan
  menulis `js/koleksi-cerita.js`. Isinya hanya dari sumber yang ditautkan; kalau yang diketahui sedikit, katakan sedikit; masyarakat yang memakai atau menamainya disebut dengan nama yang dipakai sumbernya.
- `sumber.json`: pemotret, lisensi, dan alamat tiap foto. Hanya lisensi yang membolehkan pengubahan (tanpa ND), dan kreditnya selalu tampil di kartu.
- `potong.py`: menggunting ikan atau buah dari fotonya. Modelnya ISNet (`isnet-general-use.onnx` dari rilis proyek rembg di GitHub); tidak disimpan di repo.
- `pasang.py <folder guntingan> [id …]`: membalik ikannya supaya menghadap kanan, mengecilkan ke 360 px, memadatkan warnanya, menulis `assets/koleksi/` dan `js/koleksi-data.js`.
  Buah yang terpotong lurus karena fotonya habis di situ dibulatkan tepinya (`BULAT`, satu atau beberapa lengkung per buah): periksa dengan mata, di atas latar hijau.

- `lukis.py <folder guntingan> [id …]`: versi lukisnya untuk rumah kaca dan akuarium (`assets/koleksi/lukis/`, dan ukurannya di `js/kaca/foto.js`): butirannya dihaluskan, terangnya didekatkan, cahayanya
  dari kiri atas. Fotonya sendiri tidak diganti: itu yang tampil di kartu. Lukisannya karya turunan, jadi lisensinya ikut fotonya (yang SA tetap SA), dan kalimat kredit di kartunya menyebut pengolahan ini.

## Mengganti atau menambah satu
1. Cari fotonya di iNaturalist atau Wikimedia Commons (lisensi CC0, BY, BY-SA, BY-NC, atau BY-NC-SA), gunting dengan `potong.py`.
2. Tambah barisnya di `daftar.py`, kreditnya di `sumber.json`, dan ceritanya di `cerita.py`; jalankan `pasang.py` dan `cerita.py`.
3. Ikan: masukkan id-nya ke satu wilayah di `WILAYAH` (`js/kaca/air.js`). Buah: kalau tanamannya bukan semak biasa, daftarkan bentuknya di `js/kaca/rumah.js`.
4. `python3 scripts/koleksi/lukis.py <folder guntingan> <id>` melukis versinya untuk ruangannya dan menulis `js/kaca/foto.js`, lalu `node tests/koleksi.test.mjs`.

## Endemik atau tidak
`E` hanya kalau di alam jenis itu hanya hidup di Indonesia. Tumbuhan: World Checklist of Vascular Plants (Kew), lalu letak pengamatannya dicek supaya tidak ada yang juga di
Timor-Leste, Malaysia, atau Papua Nugini. Ikan: daftar ikan endemik Indonesia dan FishBase. Kalau ragu, pakai `A` (Asli Nusantara) atau jangan dipakai.
Status IUCN hanya diisi kalau sudah dibaca di sumbernya; kalau belum, `-`.
