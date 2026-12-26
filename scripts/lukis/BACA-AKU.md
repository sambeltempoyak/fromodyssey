# Gambar lukis

Gambar yang dilukis dari kode: bentuknya garis dan bidang warna (SVG) di `seni.mjs`, digambar Chromium lewat Playwright, lalu disimpan sebagai webp (`alat.mjs`).
Tidak ada foto dan tidak ada gambar dari luar, kecuali buah dan ikan di raknya: itu lukisan yang sudah ada (`scripts/koleksi/lukis.py`). Karena bentuknya garis, hasilnya tetap tajam kalau suatu hari perlu lebih besar.

```
NODE_PATH=$(npm root -g) node scripts/lukis/kayu.mjs      # papan nama dan dinding papan, dipakai di semua halaman
NODE_PATH=$(npm root -g) node scripts/lukis/koleksi.mjs   # ruang Koleksi (1.41): meja, pot, sepuluh bentuk tanaman, tunas, batu, kayu, tumbuhan air; juga menulis js/kaca/peta.js
NODE_PATH=$(npm root -g) node scripts/lukis/rak.mjs       # rak Koleksi (1.43): 50 buah di potnya, 50 ikan di lukisan berbingkai, papan raknya siang dan malam
NODE_PATH=$(npm root -g) node scripts/lukis/sinar.mjs     # cahaya yang baru (1.44) untuk halaman yang bukan kanvas; lukisannya sendiri di js/mata-jitu/baru.js
```
Sesudah gambar ruang Koleksi berubah banyak: `node scripts/lukis/rak.mjs` (raknya memakai pot dan daun yang sama), `node scripts/dunia/kabut.cjs` (gambar buram pembukanya), lalu `node tests/koleksi.test.mjs`.

Aturannya: satu arah cahaya (kiri atas), kayu dengan serat panjang yang tenang, tidak ada bercak dan kilap. Yang dilukis di belakang selalu lebih gelap, lebih pudar, dan lebih
buram daripada yang harus dilihat.
