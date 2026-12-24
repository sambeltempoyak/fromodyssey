# Gambar dunia (pulau, perkemahan, ikon)

Semua gambar di `assets/dunia/` dirender dengan ray tracing dari skrip di folder ini (Blender sebagai modul Python). Tidak ada model atau foto
dari luar: bentuknya dari persamaan di `kit.py` dan `bagian.py`, bendanya di `benda.py`, dan permukaannya (kulit kayu, lapisan tanah, retakan batu, urat
daun) di `rupa.py`. Permukaan itu juga persamaan, jadi tetap tajam kalau suatu hari gambarnya dirender lebih besar.

Papan nama dan dinding kayu tidak dari sini lagi: sejak 1.39 dilukis dengan `scripts/lukis/kayu.mjs`, supaya seratnya tetap tajam di layar yang padat.

## Menyiapkan
```
python3.13 -m venv v && v/bin/pip install bpy==5.3.1 numpy pillow
```
Tidak perlu kartu grafis. Satu pulau sekitar dua setengah menit di komputer empat inti, perkemahan beserta potongannya sekitar delapan menit.

## Merender
```
v/bin/python pulau.py akar,tema 1600 24 /tmp/r data     # nama, lebar, sampel, folder; "data" = sekalian peta datanya (untuk gerak)
v/bin/python kemah.py 1800 24 /tmp/r potongan           # perkemahan, dan tiap pos sebagai gambar sendiri
v/bin/python ikon.py 96 /tmp/r/ikon belajar,rumput       # ikon, batu pijakan, rumput; `main` dan `ngobrol` = simbol kapsul di halaman depan (1.32)
v/bin/python koleksi.py 48 /tmp/r [nama …]             # pot, bibit, tunas, dasar akuarium, dan ikon Koleksi (1.34); disimpan ke assets/dunia/koleksi/ sebagai webp
v/bin/python kaca.py 40 /tmp/k [nama,…]                # rumah kaca dan isi akuarium di ruang Koleksi (1.37): dinding, meja, hutan, pot, sepuluh bentuk tanaman, pasir, batu, kayu
v/bin/python lembar.py /tmp/r/contoh.png 2 600 /tmp/r/akar.png /tmp/r/tema.png      # lembar contoh, jalannya digaris merah
```
Coba dulu dengan lebar 640 dan 14 sampel (sekitar 20 detik). 24 sampel sudah cukup untuk hasil akhir: di 1600 px bedanya dengan 48 dan 96 tidak tampak.

## Memasang
```
v/bin/python pasang.py /tmp/r ../../assets/dunia akar,tema     # jadi webp 1600, 1200, dan 720 px, dipertajam sedikit; letak jalan dan pos disalin ke letak/
v/bin/python data.py                                           # menulis js/dunia-data.js
node ../../tests/pulau.test.mjs
```

Ruang Koleksi dirakit tersendiri: potongannya dikumpulkan jadi dua tekstur kecil ditambah satu berkas per bentuk tanaman, supaya yang dimuat hanya yang dekat ke layar.
```
v/bin/python atlas.py /tmp/k           # menulis assets/dunia/kaca/*.webp dan js/kaca/peta.js (letak tiap potongan)
node kabut.cjs http://localhost:8123   # gambar buram pembuka di css/koleksi.css; butuh server lokal yang sedang jalan dan Playwright
node ../../tests/koleksi.test.mjs
```

## Rupa permukaan
Tiap bahan mendapat rupanya dari `SIFAT` di `kit.py`. Titik-titik benda membawa empat angka tambahan (`urat`) yang dibaca `rupa.py`: arah serat balok dan
batang, tulang daun, dan bagian mana dari tanah yang jalan, kapur, dasar kolam, atau sisi terpotong. Rupa yang rinci hanya dihitung untuk sinar dari kamera;
cahaya pantul memakai warna titiknya saja, supaya tetap cepat.

## Menambah pulau
Tulis satu fungsi di `pulau.py` dan daftarkan di `SEMUA`, tambahkan namanya di `PULAU` (`pasang.py`) dan di `data.py`, termasuk unit mana yang
memakainya. Jalan setapaknya (`J`) masuk dari kiri dan keluar di kanan, di sisi depan, supaya batu pijakan pelajaran tidak tertutup pohon.
