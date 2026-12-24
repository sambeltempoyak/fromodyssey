# Koleksi: 50 ikan dan 50 buah

- `daftar.py`: nama, asal, catatan, urutan. Mengubah kalimat atau urutan: sunting di sini, lalu `python3 scripts/koleksi/pasang.py -`. **Jangan mengganti id.**
- `sumber.json`: pemotret, lisensi, dan alamat tiap foto. Hanya lisensi yang membolehkan pengubahan (tanpa ND), dan kreditnya selalu tampil di kartu.
- `potong.py`: menggunting ikan atau buah dari fotonya. Modelnya ISNet (`isnet-general-use.onnx` dari rilis proyek rembg di GitHub); tidak disimpan di repo.
- `pasang.py <folder guntingan> [id …]`: membalik ikannya supaya menghadap kanan, mengecilkan ke 360 px, memadatkan warnanya, menulis `assets/koleksi/` dan `js/koleksi-data.js`.

## Mengganti atau menambah satu
1. Cari fotonya di iNaturalist atau Wikimedia Commons (lisensi CC0, BY, BY-SA, BY-NC, atau BY-NC-SA), gunting dengan `potong.py`.
2. Tambah barisnya di `daftar.py` dan kreditnya di `sumber.json`, jalankan `pasang.py`, lalu `node tests/koleksi.test.mjs`.

## Endemik atau tidak
`E` hanya kalau di alam jenis itu hanya hidup di Indonesia. Tumbuhan: World Checklist of Vascular Plants (Kew), lalu letak pengamatannya dicek supaya tidak ada yang juga di
Timor-Leste, Malaysia, atau Papua Nugini. Ikan: daftar ikan endemik Indonesia dan FishBase. Kalau ragu, pakai `A` (Asli Nusantara) atau jangan dipakai.
Status IUCN hanya diisi kalau sudah dibaca di sumbernya; kalau belum, `-`.
