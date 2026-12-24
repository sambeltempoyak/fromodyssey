# Gambar lukis

Gambar yang dilukis dari kode: bentuknya garis dan bidang warna (SVG) di `seni.mjs`, digambar Chromium lewat Playwright, lalu disimpan sebagai webp (`alat.mjs`).
Tidak ada foto dan tidak ada gambar dari luar. Karena bentuknya garis, hasilnya tetap tajam kalau suatu hari perlu lebih besar.

```
NODE_PATH=$(npm root -g) node scripts/lukis/kayu.mjs      # papan nama dan dinding papan, dipakai di semua halaman
NODE_PATH=$(npm root -g) node scripts/lukis/koleksi.mjs   # ruang Koleksi (1.41): meja, pot, sepuluh bentuk tanaman, tunas, batu, kayu, tumbuhan air; juga menulis js/kaca/peta.js
```
Sesudah gambar ruang Koleksi berubah banyak: `node scripts/dunia/kabut.cjs` (gambar buram pembukanya), lalu `node tests/koleksi.test.mjs`.

Aturannya: satu arah cahaya (kiri atas), kayu dengan serat panjang yang tenang, tidak ada bercak dan kilap. Yang dilukis di belakang selalu lebih gelap, lebih pudar, dan lebih
buram daripada yang harus dilihat.
