# fromodyssey: catatan pengembangan (untuk Ejak dan sesi Claude berikutnya)

Situs: https://alberta.sokola.org · Repo: github.com/sambeltempoyak/fromodyssey (publik, `main`).
Aplikasi untuk Berta: radar PhD berdana & hibah riset, jalur belajar antropologi, ruang baca, lemari berkas di Drive.
Saudara dari Cornelieur (arsitektur sama: situs statis + robot harian + Apps Script + scout mingguan). Panduan rawat: README.md. Kontrak desain: docs/SPEC.md.


## 1.46 · 29 Des 2026 — Claude Ejak: yang menjawab dipilih sendiri (Otomatis), atau pilih modelnya
- **Kenapa** (permintaan Ejak): bawaannya otomatis memilih Claude, Gemini, atau Bot; tetap bisa diganti, sampai ke modelnya. Tulisannya lebih kecil atau mengikuti HP.
- **Menunya** satu tombol di kiri atas kotak obrolan: Otomatis, Bot, tiga model Claude (Opus 5.6, Sonnet 5.6, Haiku 5.5), dan semua model Gemini gratis dengan sisa jatahnya hari ini. Daftarnya dari server (`js/pilih-model.js`). Pilihannya
  berlaku juga di halaman Ngobrol. Yang dulu tersimpan "Claude" atau "Gemini" menjadi Otomatis (dulu terpasang sendiri); "Bot" tetap Bot.
- **Otomatis** (`pilihOtomatis`): Bot untuk pesan pendek yang niatnya jelas (sapaan, terima kasih, lelucon, main, tenggat, peluang) dan pertanyaan yang nyaris sama dengan yang dulu dijawab AI; selebihnya Claude (Opus), lalu Gemini. Pesan
  rahasia selalu ke AI. Yang dijawab Bot saat Otomatis ikut jadi konteks AI; di pilihan Bot tetap tidak dikirim ke mana pun.
- **Server** (`apps-script/Claude.gs` saja, **Ejak perlu menempel dan deploy ulang**): menerima `model`; model Gemini yang dipilih dicoba dulu, kalau penuh yang lain meneruskan dan aplikasinya bilang. Masa uji sekarang satu kolom tiap model.
  Dengan server lama, menunya hanya Claude dan Gemini tanpa model.
- **Tulisan** kotak obrolan dan panelnya turun sekitar 1,5 px dan mengikuti ukuran huruf HP lewat `env(preferred-text-scale)` (Chrome Android baru; peramban lain memakai ukuran biasa). Kolom tulis di iPhone tetap 16 px supaya layarnya tidak membesar.
- **Diuji** di Chromium dengan server tiruan, 390 dan 1280 px. Belum dicoba di HP sungguhan dan dengan Claude sungguhan. Uji: `tests/pilih-model.test.mjs` (7).

## 1.45.1 · 29 Des 2026 — Claude Ejak: kulit batang pohon di Mata Jitu tidak terbelah lagi waktu berayun
- **Kenapa** (laporan Ejak, dengan gambar): batang pohon tinggi di kanan kolam terbelah, dengan celah gelap di antaranya. Kulitnya terbagi di dua bagian bentuk: yang di `daun` berayun, yang di `tanah` diam. Pohon lain
  punya cacat yang sama, hanya tertutup daun.
- **Sekarang** batang, dahan, dan gumpalan daun di kedua bagian memakai satu bobot ayun yang bersambung: 0 di tanah, naik halus sampai sama dengan tajuknya. Bentuk dan teksturnya tidak berubah.
  Serpihan tepi tanah di sisi kanan miniatur yang ikut berayun sekarang diam bersama tanahnya.
- Berkasnya jadi `mata-jitu-3.bin` (bagian `tanah` sekarang punya saluran bobot), dibuat dari `mata-jitu-2.bin` dengan `scripts/dunia/bobot-pohon.py`. **Kalau bentuknya diekspor ulang dari Blender, jalankan skrip itu lagi.**
- **Diuji** di Chromium, laptop dan HP (390 px), beberapa saat dalam ayunannya, dibandingkan dengan bentuk diamnya. Uji baru: `tests/pohon.test.mjs`. **Belum dicoba di HP sungguhan.**

## 1.45 · 29 Des 2026 — Claude Ejak: Claude menjawab dulu di obrolan Ngunguk & Cegu, dengan batas belanja bulanan, lalu Gemini
- **Kenapa** (permintaan Ejak): sekarang ada kunci API Claude. Obrolannya memakai Claude sampai batas bulanannya, lalu turun sendiri ke Gemini gratis.
- **Server** (`apps-script/Claude.gs`, baru; `Code.gs` v7 memanggilnya): Claude Opus 5.6, effort `low`, jawaban berskema. Untuk Ngobrol (kotak melayang dan halamannya) dan tanggapan esai di Belajar; merapikan ingatan tetap Gemini.
  `Ngobrol.gs` tidak diedit: `clPasang_()` membungkus `ngTrickle_`, `ngGenerate_`, dan `ngModels_` saat berjalan. Galat apa pun di Claude jatuh ke Gemini pada pesan yang sama.
- **Batasnya**: bawaan $50 sebulan (Script Property `CLAUDE_BATAS`), bulan kalender UTC. Biaya termahal dipesan sebelum memanggil, lalu diganti biaya sebenarnya dari `usage`; yang putus di tengah tetap dihitung.
  Pagar kedua: batas belanja workspace di Claude Console. Kunci hanya di Script Properties (`CLAUDE_API_KEY`).
- **Gemini**: daftarnya ditambah **Gemini Helium** (`gemini-helium`, 18 Des 2026, tingkat gratis) di atas Hydrogen, dari `CL_GEMINI_BARU` di `Claude.gs`. Batas hariannya 20, dibaca di AI Studio 29 Des 2026
  (semua batas lain di daftar kita juga cocok). Sebaiknya kelak pindah ke sumbernya di Pawon; kalau id-nya sudah ada di sana, tambahan ini tidak dipakai dua kali.
- **Aplikasi**: tombol Claude di kotak obrolan hidup sendiri begitu servernya punya kunci (`ngobrol.versi`), dan yang tadinya memakai Gemini pindah ke Claude sekali; Bot tetap Bot, Gemini tetap bisa dipilih. Kalau jatahnya habis,
  satu kalimat memberi tahu. Server lama: tetap "nanti".
- **Siapa yang menjawab** (permintaan Ejak): satu baris di bawah kotak tulis, di kotak melayang dan di halaman Ngobrol: nama model yang sungguh menjawab, token masuk dan keluar, dan persen jatah Claude bulan ini. Catatan tiap
  jawaban (token, biaya, alasan kalau bukan Claude) masuk tab baru `Pemakaian AI` di sheet Ingatan, tanpa isi pesannya; percakapannya tetap di tab `Obrolan`, dengan kolom Model. Pesan rahasia hanya tercatat angkanya.
- **Pemakaian AI di aplikasi** (permintaan Ejak): ketuk baris di bawah kotak tulis, atau buka kartu "Pemakaian AI" di halaman Ngobrol. Claude per bulan, Gemini per hari (semua dan tiap model), pesan per hari, masing-masing dengan
  batas dan waktu pulihnya, lalu delapan jawaban terakhir. `js/pakai.js`; angkanya dari `clMeter_` di `Claude.gs` (ikut `ngobrol.versi`). Batas Gemini adalah angka di daftar model kita (dicocokkan dengan AI Studio 29 Des 2026), bukan bacaan langsung dari Google.
- **Bot belajar dari obrolan AI** (permintaan Ejak): `ingatan.hafalan` di `Ingatan.gs` mengirim pasangan tanya dan jawab dari tab `Obrolan` (400 terbaru) dan ringkasan `Kenangan`; `js/hafalan.js` mencari yang mirip di perangkat
  Berta, lalu Bot mengulang jawaban lamanya. Ia tidak mengarang yang baru. Tidak ikut: yang rahasia, yang sudah dilupakan, jawaban yang hanya benar hari itu (besok, tenggat), dan topik lelah, malam, tenggat, peluang.
  Mencabut satu obrolan: tambah kolom `Bot` di tab `Obrolan`, isi `tidak` di baris Berta. Disimpan di `fromodyssey.hafalan`; yang ditulis ke Bot tetap tidak dikirim ke mana pun. Uji: `tests/hafalan.test.mjs` (10).
- **Masa uji sampai 28 Januari 2027** (permintaan Ejak; kunci API-nya berakhir hari itu): kolom `Lama (detik)` di tab `Pemakaian AI`, dan tabel Claude di samping Gemini di panel Pemakaian AI: jumlah jawaban, lama menjawab (nilai
  tengah), gagal, biaya tiap jawaban, perkiraan sebulan (`clUji_`). Mutu jawabannya dibaca sendiri di tab `Obrolan`, kolom Model. Sesudah kuncinya berakhir (401) Gemini meneruskan, dan Claude hanya dicoba lagi tiap enam jam.
- **Harus dipasang Ejak** (`Code.gs`, `Claude.gs`, `Ingatan.gs`): `docs/claude-server.md`. **Belum dicoba** dengan Claude, Gemini Helium, dan Apps Script sungguhan; uji di sini memakai tiruan (`tests/claude-server.test.mjs`, 15 uji) dan peramban.

## 1.44.1 · 26 Des 2026 — Claude Ejak: di HP, kartu "Ada yang baru di Main!" langsung tampak
- Sesudah pelajaran selesai, kedua tombolnya (Petik buah, Tangkap ikan) di HP tertutup gelembung ucapan selamat selama enam detik. Kartunya sekarang lebih ringkas dan ada tepat di bawah XP-nya; di HP pendek pulau
  kura-kuranya ikut mengecil. Dilihat di 390 x 844, 360 x 740, 375 x 667 (di sini gelembungnya masih menutupi tombolnya sebentar), dan laptop, siang dan malam.

## 1.44 · 26 Des 2026 — Claude Ejak: yang baru harus ditangkap dulu di permainannya, baru masuk Koleksi
- **Kenapa** (permintaan Ejak): Koleksi diisi dari kedua permainannya. Pelajaran yang selesai melepas satu buah dan satu ikan baru ke permainannya; Berta menangkapnya di sana. Yang baru jarang muncul, bercahaya
  terang, sesudah itu sesering yang lain, dan yang paling akhir didapat tetap bercahaya sampai ada yang lebih baru. Koleksi memberi tahu apa yang membuka tiap tempat: pelajaran, petik buah, atau tangkap ikan.
- **Yang sudah terbuka tetap miliknya**, di semua perangkat, termasuk tiga hadiahnya. Bagian baru di progresnya `koleksi: { ikan: { id: waktu }, buah: { … } }` (0 = sudah miliknya sebelum 1.44); selama belum ada, aturan
  lama yang dipakai. Dua perangkat digabung: tertangkap di salah satunya = miliknya (`gabung()` di `js/koleksi.js`, dipanggil `js/sync-merge.js`). Pelajarannya sendiri tidak pernah disentuh.
- **Di permainannya** (`js/mata-jitu/baru.js`, dipakai keduanya): satu yang baru setiap kali, menurut urutan daftarnya, peluangnya 5% tiap kali ada yang tumbuh atau melompat (`PELUANG`); sesudah 20 yang lain lewat ia naik
  pelan-pelan (`SABAR`), jadi tidak ada yang menunggu berlama-lama. Lolos pun tidak hilang: buahnya terbang pulang ke sulurnya, ikannya datang lagi. Di Tangkap Ikan airnya menyala dulu sebelum ia melompat, dan yang
  bercahaya boleh ditangkap walaupun bukan yang di gambar contohnya. Kartu akhirnya menyebut siapa yang masuk Koleksi, dengan pintu ke kartunya.
- **Yang memberi tahu**: kartu "Pelajaran selesai" (tombol ke kedua permainan), kapsul Main di air terjun (bercahaya selama ada yang menunggu), kalimat di bawah judul Koleksi, dan tiap tempat yang belum terbuka di Ruang
  dan di Rak: "Petik buahnya" dan "Tangkap ikannya" (tombol toska, langsung ke permainannya) atau "Selesaikan 2 pelajaran lagi" (ke Belajar). Namanya tetap kejutan sampai tertangkap.
- Alamat baru: `#/depan/buah` dan `#/depan/ikan` langsung membuka permainannya. `#/depan/coba-buah` dan `#/depan/coba-ikan` untuk mencoba saja: yang baru sering datang dan **tidak ada yang disimpan**.
- Cahayanya satu untuk semua halaman, dilukis dari kode (`cahaya()` dan `sinari()`), dan disimpan sebagai gambar untuk halaman yang bukan kanvas (`scripts/lukis/sinar.mjs`). Artinya selalu sama: baru, atau paling akhir.
- Ikut dibetulkan: di laptop, ikan yang tinggi (misalnya Opudi) menutupi namanya sendiri di gambar contoh Tangkap Ikan. Permainan yang belum pernah dibuka sekarang ikut disimpan untuk tanpa internet; kalau gambarnya
  belum ada, itu dikatakan. Klik kanan di Koleksi membawa jenis yang benar ke Claude juga kalau urutan tertangkapnya tidak sama dengan urutan daftarnya.
- **Diuji** di Chromium, HP (390 dan 360 px) dan laptop: kedua permainan sampai kartu akhirnya, pelajaran sungguhan sampai selesai, Ruang dan Rak dengan nol, satu, dan beberapa yang menunggu, siang dan malam, papan ketik, seret,
  kurangi gerak, tanpa WebGL, dan tanpa internet. Memori Koleksi naik 3 sampai 4 MB. Uji baru: aturan, gabungan dua perangkat, dan peluangnya. **Belum dicoba di HP sungguhan.**
- Titik kembali: komit `4611f4e` (1.43.2). Kalau dikembalikan, bagian `koleksi` di progresnya diabaikan aturan lama, dan yang terbuka kembali dihitung dari pelajarannya: tidak ada yang hilang.

## 1.43.2 · 25 Des 2026 — Claude Ejak: logo baru, daun teratai bertulis "from Odyssey" dengan bunga teratai
- **Kenapa** (permintaan Ejak): logo dengan daun teratai, tulisan "from Odyssey" di dalam daunnya, bunga teratai di kanan atas, dan bayangan bergradasi hijau tema.
- Dilukis dari kode: `node scripts/lukis/logo.mjs` menulis `assets/ikon/icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`, dan `favicon.svg`. Hurufnya huruf aplikasinya
  (Caveat untuk "from", Newsreader untuk "Odyssey"); latar ikonnya `--g-toska`. Warna daun dan bunganya warna gambar, bukan warna tombol, jadi di luar templat gradien.
- Sesudah dilihat Ejak (11:30 UTC): "from" dan "Odyssey" rata tengah; bayangannya hijau tua ke toska, jatuh ke kiri, dan makin jauh dari daunnya makin buram (dua belas lapis, bukan satu bayangan rata).
- Putaran ketiga (Ejak, 11:52 UTC): bayangan bunganya diperlakukan sama dengan bayangan daunnya (`bayangan()`); "from" dan "Odyssey" dirapatkan; tulisannya sewarna dengan daunnya, selangkah lebih dalam
  (`DALAM`), dan timbul seperti tulang daun, begitu juga urat daunnya. Di belakang tulisan urat daunnya memudar supaya tidak memotong huruf.
- Putaran keempat (Ejak, 12:03 UTC): cahayanya dari kanan untuk semuanya. Tulisan dan urat daunnya sekarang relief yang dihitung terangnya (peta tinggi + `feDiffuseLighting`): sedikit lebih terang
  dari daunnya (`TERANG`), tanpa garis tepi putih, dan menjatuhkan bayangan pendek ke kiri; tulisannya sengaja hanya terbaca dari bayangannya. Tiap kelopak bunganya punya bayangannya sendiri.
- Ikon tab (`favicon.svg`) terlalu kecil untuk tulisan: daun dan bunganya saja. `index.html` sekarang menunjuk berkas itu.
- Yang sudah memasang aplikasinya di HP mungkin masih melihat ikon lama; Android menggantinya sendiri dalam beberapa hari, iPhone baru sesudah dipasang ulang ke layar utama.
- **Layar pemuat**: logonya (`assets/ikon/logo.webp`) tampil di tengah selama air terjunnya dimuat, lalu memudar; juga di layar pemulih 1.42 (`.lt-logo` di `css/latar.css`, `js/latar.js`, `js/jaga.js`).
  Selama logonya tampil, nama polos "fromodyssey" di atas halaman depan disembunyikan (hanya rupanya; judulnya tetap ada untuk pembaca layar), lalu kembali bersama air terjunnya.
  Di hari istimewa sapaannya yang tampil dan logonya menyingkir; di HP rebah (tinggi di bawah 520 px) logonya tidak dipasang.

## 1.43.1 · 25 Des 2026 — Claude Ejak: buah kepel tidak lagi tembus pandang
- Separuh buah kepel di guntingannya ikut tembus pandang sejak 1.34, dan tampak sebagai bercak kelabu di kartu, di rumah kaca, dan di raknya. Dipadatkan di `scripts/koleksi/pasang.py` (`PADAT`), lalu lukisan dan
  potnya dibuat ulang. Kelima puluh buah dilihat lagi satu per satu di atas latar hijau: yang lain utuh.

## 1.43 · 25 Des 2026 — Claude Ejak: Koleksi punya tampilan Rak, dan tiap jenis punya dua kartu dengan sumber dan satu makalah
- **Kenapa** (permintaan Ejak, sesudah rupa 1.41 "it's nice"): dua tampilan, ruangannya dan daftarnya. Daftarnya rak yang digulir, berisi pot buah dan lukisan ikan berbingkai. Pot membuka kartu buahnya dan foto
  pohonnya; lukisan membuka kartu ikannya dan rumahnya. Masing-masing dengan sumbernya dan satu makalah yang paling dekat dan banyak dirujuk, dengan tautannya.
- **Ruang | Rak** di sebelah judul Koleksi; pilihannya diingat di perangkat itu (kunci lokal baru `fromodyssey.koleksi`, tidak ikut ke Drive). Rak (`js/rak-koleksi.js`): buah lalu ikan menurut urutan pelajaran, tanda
  "Pelajaran 11–20" tiap sepuluh pelajaran tempat Ngunguk & Cegu berdiri, penyaring Semua / Buah / Ikan, dan yang belum terbuka hanya sampai akhir puluhannya. Isinya `<img>` biasa: seluruh rak sekitar 1,6 MB.
  Gambarnya dari pot, daun, buah, dan ikan yang sama dengan ruangannya (`scripts/lukis/rak.mjs`), jadi keduanya terasa satu tempat.
- **Dua kartu** (`js/kartu-koleksi.js`), sama dari kedua tampilan. HP: berjajar dan digeser; laptop: berdampingan. Buah: buahnya, lalu pohonnya (atau rumpunnya, semaknya, palemnya, menurut wujudnya). Ikan: ikannya, lalu
  rumahnya. Isinya data (`scripts/koleksi/kartu.py`, `foto_rumah.tsv`): 50 tanaman, 28 perairan, 78 foto baru, dan 172 makalah; judul, penulis, dan jumlah rujukannya dari Crossref (Des 2026).
- **Yang jujur dikatakan di kartunya**: beberapa foto bukan tempat atau jenis itu persis (Singkil, Sebuku, Muna, Triton, Ayamaru, cupak, bunga bangkai Jawa), dan untuk jenis yang jarang diteliti makalahnya tentang
  kerabat atau marganya. Kalau kelak ada foto yang lebih tepat dan boleh dipakai: ganti barisnya di `foto_rumah.tsv`, lalu hapus kalimatnya di `kartu.py`.
- Tombol ✦ Buka di Claude dan klik kanan sekarang membawa isi kedua kartu beserta makalahnya. Tanpa WebGL halamannya langsung rak. Tanpa internet: yang pernah dibuka tetap tampil, yang belum tidak menjadi gambar pecah.
- Delapan guntingan ikan dan buah dibersihkan dari serpihan di tepinya. Gambar `bibit_*.webp` (pengganti rumah kaca tanpa WebGL) dihapus.
- **Diuji** di Chromium: keseratus kartu dilihat di laptop, sebagian di empat ukuran HP, siang dan malam; papan ketik, penyaring, bolak-balik sepuluh kali, tautan langsung, tanpa WebGL, kartu grafis yang hilang, kurangi gerak,
  dan tanpa internet. **Belum dicoba di HP sungguhan** dan di akun Claude yang sungguh masuk.
- `tests/koleksi.test.mjs` dan `tests/contrast.mjs` diperluas. Titik kembali: `ce62bf3` (1.42). Id, urutan, dan kemajuan Berta tidak berubah.

## 1.42 · 25 Des 2026 — Claude Ejak: aplikasi yang macet sesudah ditinggal sekarang memulihkan dirinya sendiri
- **Kenapa** (Ejak, dari aplikasi Android): sesudah aplikasinya ditinggal lalu dibuka lagi, halamannya kadang macet; ia harus keluar dan membukanya dari awal. Permintaannya: tampilkan saja layar pemuatnya lagi.
- **Sebab yang ditemukan**: Android boleh mengambil kembali ingatan kartu grafis selama aplikasinya di belakang. Semua kanvas WebGL lalu mati; `latar.padam()` membuang air terjunnya dan tidak ada yang
  membangunnya lagi. Rupanya: Mata Jitu tinggal gambar buram tanpa Ngunguk dan Cegu, langit Belajar menjadi putih. Ini sudah ada sebelum 1.41.
- **`js/jaga.js` (baru)** mengenali tiga tanda macet: kanvas yang mati (langsung), layar yang tidak menggambar sama sekali (4 detik), air terjun yang tidak bergerak (12 detik; pemuatan yang tidak maju: 25 detik).
  Lalu layar pemuat menutupi yang macet, halamannya dimuat ulang di alamat yang sama, dan gulirannya dikembalikan.
- **Yang sedang dikerjakan tidak hilang**: di pelajaran, ruang baca, berkas, dan halaman lain yang berisian, atau selagi ada tulisan yang belum terkirim atau kartu terbuka, pemuatan ulangnya menunggu.
  Hanya layar yang benar-benar mati yang dimuat ulang di mana pun. Halaman baru yang aman untuk dimuat ulang: tambahkan ke `RINGAN`.
- Paling banyak dua kali dalam tiga menit; sesudah itu gambar diamnya yang tampil. Kapan dan sebab pulih terakhir tampil di Aku → Tentang (kunci lokal baru `fromodyssey.jaga`, tidak ikut ke Drive).
- `js/latar.js`: kartu grafis yang hilang selagi air terjunnya dimuat tidak lagi dianggap berhasil.
- **Diuji** di Chromium (HP dan laptop): proses grafisnya dimatikan sungguhan, layar mati, air terjun berhenti, pelajaran, tulisan yang belum terkirim, batas dua kali, dan 32 detik sesudah kembali secara biasa
  (tidak memuat ulang). **Belum dicoba di HP Android sungguhan.** Kalau masih macet dan Aku → Tentang tidak mencatat apa-apa, sebabnya di luar halaman (seluruh prosesnya dibekukan Android).
- Uji baru: `tests/jaga.test.mjs`. Titik kembali: `f7eb4b1` (1.41).

## 1.41 · 24 Des 2026 — Claude Ejak: rupa baru ruang Koleksi; air terjun tidak lagi memenuhi ingatan HP
- **Kenapa** (permintaan Ejak): rupa 1.37 "seems like an old ps1 game with low texture and bad ray tracing", terlalu terang, kayunya jelek, daun dan latarnya mengalihkan mata dari buahnya; rujukannya
  rumah kaca di Plants vs. Zombies. Dan: apakah ingatan yang dipakainya berat untuk HP, bisakah diringankan.
- **Aturan rupanya** (lengkapnya di `docs/SPEC.md`): yang paling terang dan paling berwarna hanya buah dan ikannya. Latarnya lebih gelap, lebih pudar, dan lebih buram, makin jauh makin tenang. Satu arah
  cahaya, dari kiri atas. Kayu polos berserat panjang, satu keluarga pot, namanya tulisan krem di bibir meja. Yang berkotak hanya yang bisa ditekan (toska). Kuncinya kontras: kalau semuanya
  menonjol, tidak ada yang menonjol (Nielsen Norman Group, "Visual Hierarchy in UX").
- **Tidak ada lagi gambar render atau foto di ruangannya.** Dinding, cahaya, air, dan pasir dihitung kartu grafis (`BIDANG` di `js/kaca/lukis.js`); meja, pot, daun, batu, dan kayu dilukis dari kode
  (`scripts/lukis/koleksi.mjs`); ikan dan buahnya dilukis ulang dari fotonya (`scripts/koleksi/lukis.py`, `assets/koleksi/lukis/`). Foto aslinya tetap di kartu, dan kreditnya menyebut pengolahan itu.
- Ikannya berenang lebih pelan dan lebih panjang luncurannya; batu dan tumbuhan yang tinggi berdiri di belakang separuh ikannya. Isi keenam airnya, cerita, tombol Claude, dan cara menggesernya tidak berubah.
- **Ingatannya.** Yang berat ternyata bukan Koleksi, melainkan air terjun yang tetap dimuat di belakang setiap halaman. Sekarang tekstur besarnya dikembalikan ke kartu grafis sesaat sesudah halaman lain
  menutupinya (`lepas()` di `js/latar.js`; HP 1,5 detik, laptop 6 detik) dan dipasang lagi begitu tombol pulangnya disentuh (`pulih()`). Berlaku untuk Belajar, Kerja, dan semua ruangnya. Gambar besar
  dikirim ke kartu grafis per 256 baris (`kirim()` di `js/mata-jitu/dunia.js`), sebab Chrome menyimpan penampung kirimannya sebesar potongan terbesarnya.
- **Diukur berdampingan dengan 1.39** (peramban uji dengan kartu grafis tiruan, 50 ikan dan 50 buah terbuka, datang dari air terjun). Gambar yang dipegang kartu grafis di Koleksi: HP 75 menjadi 10 MB,
  laptop 195 menjadi 10 MB. Seluruh halaman (proses halaman + proses grafis, tiga kali tiap versi di HP, dua kali di laptop): HP 285 menjadi 235 MB, laptop 446 menjadi 285 MB; halaman kosong di
  peramban yang sama 45 MB. Unduhannya: gambar ruangannya 1 MB menjadi 0,6 MB, seratus ikan dan buahnya 2,2 MB menjadi 0,9 MB. Belum diukur di HP sungguhan.
- HP yang tersendat: kanvasnya mengecil paling jauh sampai 1 piksel per px css, dan nama-namanya digambar serapat kanvasnya, jadi tetap tajam.
- Uji baru: `tests/latar.test.mjs` (daftar tekstur yang dilepas harus sama dengan yang dimuat). `tests/koleksi.test.mjs` dan `tests/contrast.mjs` disesuaikan. Skrip render lama (`scripts/dunia/kaca.py`,
  `atlas.py`) dihapus; masih ada di komit `391c307` (1.40), titik kembali untuk versi ini.
- Id, kunci penyimpanan, dan data Berta tidak berubah.

## 1.40 · 24 Des 2026 — Claude Ejak: Mata Jitu yang lebih terasa tersembunyi: bayangan daun yang bergerak, cahaya sian pantulan kolam, berkas cahaya baru, dan suara rimba dari kode
- **Kenapa** (permintaan Ejak, dengan tangkapan layar bercoret): air terjunnya terasa seperti tempat rahasia; berkas cahayanya terlalu terang dan kurang hidup. Semuanya dari persamaan, tanpa berkas baru yang diunduh.
- **Bayangan daun yang bergerak, tajam** (`rimbun()`, `ranting()`, `helai()` di `UM`, `js/mata-jitu/dunia.js`): tiap titik digeser searah matahari sampai setinggi tajuk, jadi bayangannya jatuh miring dan
  patah di tiap undakan. Bentuknya helai daun dari persamaan (empat lapis petak, tiap petak satu ranting berdaun tiga, bergoyang sendiri), bukan derau: percobaan pertama memakai derau yang lembut dan Ejak
  menyebutnya "noda", jadi jangan dikembalikan ke sana. Satu bacaan derau hanya menentukan di mana daunnya lebat (lebih lebat di kiri depan, sesuai coretan Ejak). Dipakai tanah, daun (lebih lemah),
  air (dasarnya meneduh dan kilaunya hilang di tempat teduh), dan boneka (tiga lapis). Alas kayu dan kaca depan tidak ikut.
- **Cahaya sian dari kolam** (kanan bawah ke kiri atas): di pohon dan batu, arah permukaannya diambil dari turunan (`OES_standard_derivatives`; tanpa ekstensi itu cahayanya rata) dan beriak
  seperti jaring cahaya (`jaring()`); makin tinggi dari air makin lemah. Di Ngunguk, Cegu, dan rakit: lapisan kedua di atas gambar pustaka (shader `kain`, `lapisKain()`, `kain_()`), dicampur
  (ONE, SRC_ALPHA): rgb menambah sian di tepi kanan bawah, alfa meneduhkan. `lib/ngunguk-cegu/` tidak diubah; lapisan itu hanya memakai `_drawItems()` dan letak atributnya.
- **Berkas cahaya** (shader `sinar`): beberapa berkas ramping yang bergeser, bernapas, dan berkedip waktu daun lewat; sebagian menggantikan warna di bawahnya, jadi air terjun yang putih tidak terbakar. Ini putaran kedua sesudah 1.32.
- **Suara** (`js/mata-jitu/alam.js`, baru; tombol pengeras suara di kiri atas Mata Jitu, `.dp-suara`): air terjun lima lapis (gemuruh tipis, badan, desis, gemericik undakan, gelembung) yang naik turun
  sendiri dan menebal saat kamera mendekat (kapsul terbuka); jari di air = gelembung; yang tercebur = ceburan dari sisi layarnya. Penghuni: jangkrik, tonggeret, kodok, kicau, tekukur, ungko (pagi),
  tokek (senja dan malam), menurut jam di perangkat Berta. **Diam sampai Berta menekan tombolnya**; pilihannya diingat (isian baru `alam.suara` di keadaan aplikasi; kunci penyimpanan tidak berubah), dan
  di kunjungan berikutnya suaranya mulai pada sentuhan pertama (peramban melarang lebih awal). Mati saat pindah halaman atau tab disembunyikan. Di dalam permainan, `bunyi.js` tidak menambah air terjun kedua.
- **Diuji**: Chromium tanpa kepala (HP 390 px dan laptop 1280 px, gerak dikurangi, permainan Petik buah; `gl.getError()` = 0). Suaranya dirender luring (`OfflineAudioContext`, `rakit()` + `jadwal()`) dan
  diukur: air sekitar -27 dB RMS, puncak 0,24; saat dekat dan tercebur puncak 0,58, tidak terpotong. **Belum didengar telinga manusia, dan belum dicoba di HP sungguhan** (kecepatan gambar di HP lama perlu dilihat:
  kalau tersendat, `d.teduh = 0` atau `d.sian = 0` mematikan masing-masing).
- `sw.js`: `js/mata-jitu/alam.js` masuk daftar. Contoh gambar, film, dan suara: folder proyek `fromodyssey-ui/1.36/ (dibuat waktu versinya masih bernama 1.36)`.

**Tambahan sesudah masukan Ejak (bayangannya masih seperti noda, dan jangan merusak Ngunguk, Cegu, dan air terjun):** bayangan pohon sekarang berupa dahan yang masuk dari kiri dengan ranting dan rumpun daun di sepanjangnya, hanya di sisi kiri (`d.bay.batas`, koordinat x dunia), dan **tidak lagi jatuh ke boneka** (`d.bay.boneka = 0`; lebih ringan juga). Semua bisa diatur lewat `d.bay` (ranting, tepi, ukuran, lebat, jauh, angin), kabut lewat `d.kab` (x, y, pekat, lebar, laju), berkas lewat `d.sinarLaju`, `d.sinarKuat`, `d.berkasLaju`. Dua gagasan baru yang **mati bawaan**: pelangi tipis di kabut (`d.pelangi`) dan tepi yang lebih gelap (`d.tepiGelap`). **Nilai bawaannya sekarang pilihan Ejak** dari penampil percobaan (24 Des 2026): bayangan tanpa dahan, daun besar (ukuran 1,6), tepi lembut 0,13, lapisan jauh penuh, batas x -0,243, gelap 1,16, angin 0,58; berkas 3,44× dan terang 1,288, garis emas 3,52×; kabut pekat 0,162, laju 4,08×, di x 0,256 y -0,206, lebar 1,31; pelangi 0,743, tepi gelap 0,47, sian 0,675. Jadi pelangi dan tepi gelap kini menyala. Digabung dengan 1.37.1 (Koleksi) dan 1.39 (templat gradien); nomornya jadi 1.40 karena 1.39 terbit lebih dulu.

Tombol suara memakai templat gradasi bersama: tingkat 3 `--g-dalam` (di atas gambar), dan tingkat 2 `--g-toska` saat suara menyala; sama dengan tombol setelan di kanan. Bayangan dahan kini searah jatuhnya cahaya (kiri bawah ke kanan atas), mengikuti cahaya di lukisan miniaturnya.

## 1.39 · 24 Des 2026 — Claude Ejak: satu templat gradien untuk seluruh aplikasi; papan kayu dilukis ulang
- **Kenapa** (permintaan Ejak, sudah beberapa kali): "use the same gradient color template all over the apps to make the ui have a clear structure and hierarchy". Sebelumnya tiap halaman punya
  gradien sendiri: hijau daun di Belajar, biru air di Kerja, emas di mana-mana, krem yang berbeda-beda. Warna tidak memberi tahu apa yang penting.
- **Empat tingkat** di `css/theme.css`, sudut dan arah cahayanya sama. Tingkatnya yang menentukan warna, bukan halamannya: **emas** = yang ditekan dulu, sekali per layar · **toska** = kamu di sini
  dan ke mana kamu bisa pergi (kapsul, tab terbuka, panah, tombol biasa, kemajuan) · **dalam** = tulisan di atas gambar (papan hitungan, penunjuk, tombol ikon) · **kertas** = yang dibaca
  (kartu, dialog, balon, tombol tenang). Tabel lengkap dan pengecualiannya: `docs/SPEC.md`, "Templat gradien".
- Dipakai di semua halaman: Mata Jitu dan obrolannya, Belajar, pelajaran, Kerja dan ruang-ruangnya, Peta, Aku, Koleksi, kedua permainan, balon Ngunguk dan Cegu, lembar "Bawa ke Claude"; siang dan malam.
  Keping kecil di Peluang (jenis, pelamar, kecocokan) tidak punya warna sendiri-sendiri lagi: satu rupa, artinya di kata-katanya. Yang tetap di luar templat hanya gambar dan sapaan hari istimewa.
- **Papan nama dan dinding kayu** dilukis ulang (`scripts/lukis/kayu.mjs`): kenari gelap dengan huruf krem, serat panjang yang tenang, tajam di layar padat. Yang lama buram dan berbercak.
- **Dijaga uji**: `tests/templat.test.mjs` (baru) gagal kalau ada gradien UI baru di luar templat; `tests/contrast.mjs` sekarang membaca warnanya langsung dari CSS, siang dan malam, minimal 4,5:1.
- Nomor 1.38 dilewati karena dipakai pekerjaan Mata Jitu yang belum terbit. Data, id, dan kunci penyimpanan tidak berubah. Titik kembali: komit `806b91b` (1.37.1).

## 1.37.1 · 24 Des 2026 — Claude Ejak: lima buah yang terpotong lurus dibulatkan
- Bambangan, kecapi, kasturi, lobi-lobi, dan pandan Beguin tampak seperti teriris, karena foto aslinya habis di tepi itu. Sekarang tepinya lengkung (`BULAT` di `scripts/koleksi/pasang.py`).
  Berlaku di rumah kaca, kartu, dan permainan petik buah. Ukuran gambarnya sama, id dan data tidak berubah.

## 1.37 · 24 Des 2026 — Claude Ejak: rumah kaca dan akuarium panjang di Koleksi; cerita, sumber, dan tombol Claude untuk 100 jenis
- **Kenapa** (permintaan Ejak): kalau semuanya sudah terbuka akuariumnya tidak boleh sesak, bibitnya tampak di rumah kaca, air, daun, dan cahayanya bergerak tanpa memakan
  memori; dan tiap ikan serta buah punya satu paragraf fakta, tautan sumbernya, dan satu tombol yang membukanya di Claude Berta sendiri.
- **Akuariumnya memanjang** (`js/kaca/air.js`), bisa digeser ke kiri dan ke kanan, dari barat ke timur Nusantara: Rawa gambut, Sungai Jawa, Mata air Sulawesi, Danau Poso, Danau
  Malili, Danau Papua. Warna air, batu, kayu, dan tumbuhannya berganti per wilayah (`WILAYAH`), panjangnya mengikuti banyaknya ikan yang terbuka, dan ikan tidak pernah berdesakan
  (dijaga uji di enam ukuran layar). Bilah di papan menyebut wilayahnya; panahnya melompat ke wilayah sebelah.
- **Rumah kaca** (`js/kaca/rumah.js`): dinding lengkung kaca, hutan di luarnya, satu meja panjang; tiap buah di tanaman yang bentuknya mendekati aslinya (sepuluh bentuk, `bentukDari`),
  yang belum terbuka = tunas. Malam: lentera menyala, air meredup, plankton berpendar.
- **Satu kanvas WebGL untuk kedua ruang** (`js/kaca/lukis.js`): goyang daun, kibas ekor, jaring cahaya, dan berkas sinar dihitung kartu grafis dari satu jam. Yang digeser wadah kosong di
  atas kanvasnya, jadi usapan, roda tetikus, papan ketik, dan pembaca layar jalan seperti biasa.
- **Hematnya**: gambar baru dimuat kalau tempatnya kurang dari 0,6 layar lagi, dan dibuang empat detik sesudah jauh. Sekitar 30 gambar per detik, penuh hanya selama digeser, berhenti
  saat kartu terbuka, tab tersembunyi, atau lima menit tanpa sentuhan. Air terjun di belakang halaman lain sekarang mengembalikan bingkai gambarnya ke kartu grafis
  (`latar.istirahat()`, dipanggil `js/langit.js`); ini berlaku di semua halaman dalam, bukan hanya Koleksi.
- **Memori, diukur berdampingan dengan 1.35.1** (peramban uji dengan kartu grafis tiruan, 50 ikan dan 50 buah terbuka, datang dari air terjun; proses halaman + proses grafis): laptop sekitar
  460 menjadi 320 MB, HP sekitar 270 menjadi 225 MB. Kalau halamannya dibuka langsung tanpa lewat air terjun: laptop 172 menjadi 150 MB, HP kira-kira sama (127 dan 128 sampai 140). Ruang yang lama membengkak
  seiring isinya; yang ini sama saja dengan 10 atau 50 yang terbuka.
- **Ceritanya** (`scripts/koleksi/cerita.py` → `js/koleksi-cerita.js`, dimuat hanya saat sebuah kartu dibuka): isinya hanya dari sumber yang ditautkan; yang sedikit diketahui dikatakan sedikit;
  masyarakat yang memakai atau menamai sebuah jenis disebut dengan nama yang dipakai sumbernya.
- **"✦ Buka di Claude"** di tiap kartu (`askSpecies()` di `js/claude.js`): satu ketukan membuka obrolan baru di akun Claude Berta dengan nama, cerita, sumber, dan tautan balik ke kartunya
  (`#/koleksi/ikan/<id>`, `#/koleksi/buah/<id>`). Teksnya sekaligus tersalin, sebab cara mengisi kolom chat lewat alamat tidak dijamin Claude: kalau kosong, tinggal tempel. Tidak perlu MCP.
- `lib/claude-bridge/` naik ke **1.2.0**: `open(ctx, { go: true })` = langsung membuka Claude tanpa lembar pilihan. Tetap app-agnostic; salinan di aplikasi lain boleh menyusul kapan saja.
- Kurangi gerak atau hemat data: gambar diam yang dilukis ulang hanya kalau digeser. Tanpa WebGL: daftar gambar biasa (`tanpaKaca()`).
- Gambarnya dirender `scripts/dunia/kaca.py`, dirakit `atlas.py` (menulis `js/kaca/peta.js`), gambar buram pembukanya `kabut.cjs`. `assets/dunia/koleksi/dasar.webp` dan `tunas.webp` (1.34)
  tidak dipakai lagi dan dihapus.
- Id ikan dan buah, kunci penyimpanan, dan isian lama tidak berubah. Uji: `tests/koleksi.test.mjs` diperluas, 14 pasang warna baru di `tests/contrast.mjs`. Belum dicoba: HP sungguhan, dan
  pengisian otomatis kolom chat di akun Claude yang sungguhan.

## 1.36 · 24 Des 2026 — Claude Ejak: 68 sapaan hari istimewa pilihan Ejak, musim buah, ulang tahun Berta
- **Hari-harinya** (61 hari yang dicentang Ejak di daftar, 24 Des 2026): semuanya di `js/sapaan-data.js`. Yang tidak dicentang (Gramsci, Audre Lorde, Kenaikan, Sumpah Pemuda) tidak dipasang.
- **Satu panggung untuk semuanya** (`js/sapaan/panggung.js`): lempeng rumput, satu benda di tengah, Cegu masuk dari kanan dan Ngunguk dari kiri, lalu mengucapkan. Bendanya
  dihitung dari persamaan di `js/sapaan/benda.js` (buku, lilin, payung, lampion, ketupat, sabit, penjor, bendera, bunga, caping, kain, bumi, pohon, gunungan, kue, balon, uma,
  surat, telur, teratai, buah): tidak ada gambar yang diunduh. Hari mengenang (Kamisan, Marsinah, Munir, 1965, Nyepi, Waisak, dll.) bersuasana `hening`: berjalan pelan, tanpa
  sorak, tanpa kertas warna. Menambah hari = satu baris `h(...)`; menambah benda = satu fungsi di `BENDA`.
- **Dua hari di tanggal yang sama** (Imlek dan Pram, Hari Perempuan dan Nyepi, Hari Guru dan 16 HAKTP, Hari Bahasa Ibu dan Butet) bergiliran tiap aplikasinya dibuka.
- **Musim** (`musim: true`): Pasola (Feb–Mar), Wulla Poddu (pertengahan Okt–pertengahan Nov), dan musim mangga, durian, rambutan, manggis, duku, semangka. Hanya muncul kalau
  tidak ada hari bertanggal, paling sering sekali dalam empat hari, bergiliran. Bulan musim buahnya kira-kira saja.
- **Ulang tahun Berta**: tanggalnya TIDAK ditulis di repo (repo publik). Dibaca dari ingatan bersama: tab Dialog Ngunguk, "Kapan" = `sapaan.ultah.tanggal`, isinya memuat BB-TT.
- **Hari yang berpindah** (Isra Mikraj, Galungan, Imlek, Nyepi, Lebaran, Paskah, Idul Adha, Waisak, Saraswati, 1 Muharram, Maulid) baru diisi untuk 2027: perlu diisi lagi tiap
  akhir tahun. Lebaran 2027 menunggu sidang isbat.
- **Ulang tahun para pemikir** (permintaan Ejak): ucapannya tiga baris, menyebut sumbangan mereka (Boas, Mead, Geertz, Koentjaraningrat, dll.). Gelembung tiga baris tampil lebih lama.
- **Lima hari sumbangan besar** yang ditambahkan Claude atas permintaan Ejak, belum dicentang satu per satu: Konvensi ILO 169 (27 Jun 1989), Mead tiba di Samoa (31 Agu 1925),
  Deklarasi PBB Hak Masyarakat Adat (13 Sep 2007), *Their Eyes Were Watching God* terbit (18 Sep 1937), surat Boas "Scientists as Spies" (20 Des 1919).
- Kunci `fromodyssey.sapaan` tetap, isinya bertambah (`n`, `sudah`, `musim`). Kalimat tiap hari juga ditaruh di Google Sheets (`sapaan.<id>`), jadi bisa diubah di sana.
- Mencoba satu hari kapan saja: `?sapaan=<id>`, misalnya `?sapaan=kamisan`.

## 1.35.1 · 24 Des 2026 — Claude Ejak: kalimat sapaan masuk ingatan bersama; gelembungnya berwarna rona adegan
- **Kalimat sapaan di Google Sheets** (permintaan Ejak): tab `Dialog Ngunguk` dan `Dialog Cegu`, "Kapan" = `sapaan.natal` (ucapannya, satu baris sheet = satu baris di gelembung,
  paling banyak tiga) dan `sapaan.natal.seru` (seruan kecil masing-masing). Yang tampil baris di Dialog Ngunguk; kalau kosong, baris di Dialog Cegu; kalau keduanya kosong, bawaan di
  `js/sapaan-data.js`. Server tidak berubah (v6 memang meneruskan semua kunci). Sapaannya membaca salinan yang disimpan `js/ingatan.js` di perangkat, jadi perubahan di sheet
  tampil pada pembukaan berikutnya sesudah aplikasinya sempat menyegarkan dialog.
- **Gelembung ucapan** tidak putih lagi: warnanya rona adegannya (`rona` dan `tinta` per hari di `js/sapaan-data.js`; Natal = merah, beri, hijau cemara, toska) yang mengalir pelan,
  dengan tepi keemasan. Bentuknya satu potongan (`clip-path` dihitung `bentuk()` di `js/sapaan.js`), kedua ekornya menunjuk ke Ngunguk dan Cegu. Kontras tintanya dijaga uji.

## 1.35 · 24 Des 2026 — Claude Ejak: sapaan hari istimewa selagi air terjun dimuat; yang pertama Natal
- **Kenapa** (permintaan Ejak): selagi menunggu Mata Jitu dimuat, Ngunguk & Cegu menyapa Berta di hari-hari istimewa.
- **Natal** (24 Des mulai pukul 18.00 sampai 26 Des, menurut tanggal di perangkat Berta): pohon Natal tumbuh, kado dari Cegu bergoyang, tutupnya terbang, Ngunguk melompat keluar,
  lalu keduanya berkata "Selamat Natal, Bertaa! Damai Kristus." Sesudah ucapannya selesai dan air terjunnya siap, layarnya memudar sendiri; ketuk = langsung masuk.
  Kali kedua di hari yang sama langsung mulai dari kadonya terbuka.
- **Mencobanya di luar harinya**: https://alberta.sokola.org/?sapaan=natal
- **Berkas**: `js/sapaan-data.js` (hari dan ucapannya), `js/sapaan.js` (layarnya), `js/sapaan/natal.js` (adegannya), `js/sapaan/bahan.js` (bentuk-bentuk dari persamaan), `css/sapaan.css`,
  dipasang di `js/depan.js`. Tidak ada gambar yang diunduh; di hari biasa adegannya tidak dimuat sama sekali. Tidak tampil kalau air terjunnya sudah siap (kembali dari halaman lain).
- **Menambah hari**: satu baris di `SAPAAN` dan satu berkas adegan. Hari lain menunggu pilihan Ejak dari daftarnya; jangan menambah hari yang belum ia pilih.
- Kunci penyimpanan baru: `fromodyssey.sapaan` (id dan tanggal terakhir tampil). Kunci dan isian lama tidak berubah. Uji baru `tests/sapaan.test.mjs`. Belum dicoba: HP sungguhan.

## 1.34 · 24 Des 2026 — Claude Ejak: Tangkap Ikan, ruang Koleksi, 50 ikan dan 50 buah yang terbuka seiring pelajaran
- **Kenapa** (permintaan Ejak): permainan kedua di Mata Jitu, dan hadiah yang tumbuh dari belajar.
- **Main bertanya lagi**: kapsul Main membuka tiga kapsul: Petik buah, Tangkap ikan, Kembali (`MAINAN` di `js/depan.js`).
- **Tangkap Ikan** (`js/mata-jitu/tangkap-ikan.js`): satu gambar contoh di atas, banyak ikan melompat dari kolam-kolam air terjun, Berta mengetuk yang sama. Salah ketuk = ikannya
  licin dan menyebut namanya. Sepuluh ikan = embernya penuh. Tanpa nyawa, waktu, skor, atau rekor; "Cukup" kapan saja. Papan tik: panah memilih, spasi menangkap.
- **50 ikan dan 50 buah** (`js/koleksi-data.js`, dibuat `scripts/koleksi/pasang.py` dari `scripts/koleksi/daftar.py`), urut dari yang umum dan sederhana ke yang langka dan indah.
  Ikannya endemik Indonesia semua. Buahnya 27 endemik; 23 lainnya asli Nusantara tetapi juga tumbuh di negara tetangga, mengisi tempat-tempat awal, dan kartunya berkata
  "Asli Nusantara", bukan "Endemik". Status IUCN hanya diisi yang sudah dicek. Fotonya berlisensi bebas (iNaturalist, Wikimedia Commons; banyak yang BY-NC, jadi hanya untuk
  pemakaian nonkomersial), kreditnya di kartu masing-masing dan di `scripts/koleksi/sumber.json`.
- **Terbuka seiring pelajaran** (`js/koleksi.js`): satu pelajaran selesai = satu ikan dan satu buah, termasuk pelajaran tema. Tiga yang pertama hadiah. Yang sudah selesai langsung
  dihitung. Hanya membaca progres Berta, tidak pernah menulisnya. Permainan buah sekarang berbuah yang sudah terbuka juga (dulu delapan buah lukisan; daun catatan dan bakso tetap).
- **Ruang Koleksi** (`#/koleksi`, `js/ruang-koleksi.js`, `css/koleksi.css`): kapsul kelima di air terjun. Ngunguk & Cegu melompat ke sana dan berdiri di papan di antara akuarium dan
  rak bibit. Ketuk ikan atau buah = kartunya. Pot, bibit, dan dasar akuariumnya dirender `scripts/dunia/koleksi.py`.
- Isian baru di keadaan aplikasi: `tangkapIkan` (berapa kali main, ikan mana yang pernah tertangkap). Kunci penyimpanan dan isian lama tidak berubah.
- Uji baru `tests/koleksi.test.mjs`; `tests/pindah.test.mjs` ditambah. Belum dicoba: HP sungguhan (baru layar HP tiruan).

## 1.33 · 24 Des 2026 — Claude Ejak: tiga pulau (Belajar · Mata Jitu · Kerja); mereka tinggal di pulaunya dan melompat di antaranya; dok di bawah dihapus
- **Kenapa** (permintaan Ejak, butir 6 dan 7 dari sembilan butirnya; intinya tetap: ramping, tetapi terasa seperti permainan). Ini bagian kedua dari 1.32.
- **Tiga pulau berjajar**, kiri ke kanan: Belajar, Mata Jitu (air terjun), Kerja (`PULAU3` di `js/ruang.js`). Kapsul Belajar atau Kerja di air terjun: mereka beraksi sebentar
  (Ngunguk melonjak-lonjak girang; Cegu menurunkan adiknya dengan tenang), lalu melompat ke pulau itu sementara dunianya bergeser ke samping (`js/pintu.js`, ditulis ulang:
  adegan pintu yang lama, mengayun dan menarik halaman, sudah tidak ada). Belajar di kiri, Kerja di kanan; dari Belajar langsung ke Kerja (atau sebaliknya) mereka melompat
  sekali, tanpa singgah. Pulang ke Mata Jitu: mereka keluar lewat atas layar dan tercebur ke kolam dari sisi tempat mereka datang (`ulah.datang(dari)`).
- **Dok kayu di bawah dihapus** di semua halaman. Gantinya dua tombol pulau di kiri atas (`nav.hud-pulau` di `index.html`; mana yang tampil diputuskan `jalanKeluar()` di
  `js/ruang.js` dan dipasang `tandai()` di `js/bingkai.js`): di Belajar = Mata Jitu dan Kerja; di Kerja = Belajar dan Mata Jitu; di ruang Kerja (Peluang, Peta, Baca, Berkas) =
  Mata Jitu dan Kerja; di dalam Belajar (buku catatan, tema) = Belajar dan Mata Jitu; di Aku dan halaman lain = Mata Jitu dan dunia yang terakhir dibuka. Di pelajaran bilah
  atasnya tetap disembunyikan seperti dulu. Ruang Kerja dibuka dari perkemahannya (papan = Peluang, meja peta = Peta, ayunan = Baca, peti = Berkas); isi tiap ruang belum diubah.
- **Mereka tinggal di pulaunya** (`js/hinggap.js` baru; `hinggap()` di `js/asisten.js`; `body.hinggap` di `css/asisten.css`): di Belajar berdiri di belakang batu yang dipilih
  (Ngunguk di kiri, Cegu di kanan, tidak ada batu yang tertutup: `diBelakangBatu`), di Kerja di halaman rumput perkemahan (`BERDIRI` di `js/kerja.js`). Lebar mereka mengikuti
  lebar pulaunya (`LEBAR`). Di ruang, pelajaran, dan Aku mereka tetap di pojok bawah. Laptop: panah, roda, seretan, atau titik = pulau berikutnya, dan mereka terbang ke sana.
  HP: pulau yang sampai di tengah layar saat digulir = mereka terbang ke situ. Batu lain di pulau yang sama = mereka melompat ke belakang batu itu. Penanda "kamu di sini"
  hanya tampil kalau mereka disembunyikan. HP: tombol Catatan, Ulang, Tema pindah ke satu baris di kanan atas, karena sisi kiri pulaunya sekarang tempat mereka berdiri.
- **Tiga tempo ketukan** (`ketuk()` di `js/asisten.js`; di pelajaran dan di Rimba tetap seperti dulu): satu ketukan tenang = saran yang biasa (yang diketuk yang bicara; kalau
  itu temannya, mereka bertukar peran dulu); dua ketukan cepat (dalam 400 ms) = celotehnya sendiri tanpa tombol (jenis kalimatnya di `CELOTEH`); tiga atau lebih = ekspresi
  dan gerak (`TINGKAH`) dengan seruan geli (`GELI`, kalimat baru).
- **Dilempar** tetap bisa: mereka memantul di dalam layar (lantainya tepi bawah layar, karena dok sudah tidak ada) dan pulang sendiri ke pulaunya sesudah 2,6 detik, atau
  langsung begitu petanya digulir atau pulaunya berganti.
- **Ditaruh** (`tautan()` di `js/pindah.js`): boneka yang dipegang bisa dilepas di batu pijakan (kartu pelajarannya terbuka, tombol Mulai yang memulainya; acara
  `fromodyssey:batu`), di pos perkemahan (ruangnya terbuka), atau di tombol pulau (mereka melompat ke sana). Tulisan kecil di atas layar: "Lepas untuk membuka: …" (batu) atau "Lepas untuk ke …" (pos dan tombol pulau). Mengetuk batu
  atau pos tetap bisa seperti biasa.
- **Tersandung** (`js/sandung.js`): ketiga adegan sekarang berangkat dari atas pulau dan pulang ke sana. Yang jatuh mendarat di tepi bawah layar; Ngunguk melompat naik lagi,
  Cegu terbang naik. Kalau Berta menyudahinya dengan menggulir atau berpindah pulau, mereka ikut tergulung dan menyusul ke pulau yang baru.
- **Antar halaman** (`js/pindah.js`): ke halaman berpulau, yang tidak mengantar terbang dari tempatnya tadi; kalau tadi ia tidak kelihatan (keluar dari pelajaran), ia turun
  dari atas layar begitu halaman lamanya pergi.
- **Latar**: saat melompat, langit lukisannya diam dan pulaunya yang bergeser; air terjunnya masuk dan keluar dengan tepi yang memudar (`css/latar.css`). `js/langit.js` tidak
  lagi ikut tergulung, jadi lebih sederhana.
- Tidak ada kunci penyimpanan, id pelajaran, atau alamat yang berubah; alamat lama tetap jalan. `apps-script/` tidak berubah: tidak perlu menempel atau deploy ulang.
- Uji baru: `node tests/hinggap.test.mjs`. `tests/pindah.test.mjs` (tombol pulau menggantikan dok) dan `tests/sandung.test.mjs` (besar mereka sekarang dari lebar pulau) disesuaikan.
- **Diperiksa:** HP 390 px dan laptop 1280 px, lewat film dari peramban tanpa layar: keenam arah lompatan, kapsul Belajar dan Kerja, tiga tempo ketukan, lempar lalu pulang,
  taruh di batu, pos, dan tombol pulau, ketiga adegan tersandung (juga yang disudahi di tengah jalan), masuk dan keluar pelajaran, ruang Kerja, dan Aku. Tema gelap; gerak
  dikurangi (semua lompatan langsung jadi); tanpa WebGL; papan ketik saja (Tab, Enter, panah). Semua uji lulus, termasuk `tests/sentuh.cjs` dan `tests/contrast.mjs`.
  Unduhan halaman depan di HP 6,14 MB (1.32: 6,16 MB). **Belum** dicoba di HP sungguhan.
- Titik kembali: komit 1.32 (`6dcb897`).

## 1.32 · 24 Des 2026 — Claude Ejak: air terjun jadi pusat (ketuk dua kali, empat kapsul, obrolan yang melayang); Rimba disimpan dulu
- **Kenapa** (permintaan Ejak, sembilan butir; intinya: antarmuka yang ramping tetapi tetap terasa seperti permainan). Ini bagian pertama: butir 1 sampai 5, 8, dan 9. Butir 6 dan 7
  (di Belajar dan Kerja mereka mendarat di pulaunya, tanpa dok di bawah) menyusul di 1.33.
- **Menyentuh mereka** (`js/depan.js`, `js/mata-jitu/ulah.js`): ketuk sekali = yang diketuk melonjak dan berseru. Ketuk dua kali (dalam 380 ms) = keduanya berkumpul di rakit dan
  bertanya. Seret = terbawa jari; dilepas cepat = terlempar, memantul di dalam kotak layar, lalu pulang sendiri. Lantai kotaknya bibir atas ajakan di bawah, jadi mereka tidak pernah
  jatuh keluar layar. Papan ketik dan pembaca layar: Tab ke salah satu, Enter membuka pilihannya, Esc menutup.
- **Empat kapsul** mengitari mereka: Main, Belajar, Kerja, Ngobrol (`KAPSUL` di `js/depan.js`, warnanya di `css/latar.css`). Simbolnya dirender seperti ikon lain; `main` dan `ngobrol`
  baru (`scripts/dunia/ikon.py`). Satu putaran 46 detik, berhenti saat ditunjuk atau difokus; kalau gerak dikurangi mereka diam di tempat. Dua tombol Main/Kerja dan tombol buah yang
  lama dihapus. Tanpa WebGL: tiga kapsul (tanpa Main) berputar di tengah gambar diam.
- **Main** = tangkap buah, langsung mulai; suaranya mengikuti pilihan Berta yang terakhir. **Belajar** dan **Kerja** masih diantar adegan pintu yang lama (`js/pintu.js`) sampai 1.33.
- **Ngobrol** = kotak obrolan yang melayang di atas air terjun (`js/obrol.js`): pesan Berta di kanan, jawaban mereka di kiri tepat di atas kepala mereka, bisa digulung, ada tombol
  tutup. Kameranya turun sedikit supaya rakitnya pas di atas kotak tulis. Yang menjawab bisa dipilih:
  **Bot** (`js/obrol-bot.js`): hafalan, tanpa AI dan tanpa internet. Kata di pesannya menentukan kalimat mana yang keluar. Yang ditulis untuk Bot tidak dikirim ke mana pun dan
  tidak ikut menjadi konteks Gemini (`tandaiLokal()` di `js/ingatan.js`). **Gemini**: jalur server yang sama dengan halaman Ngobrol, dengan gembok untuk pesan rahasia; kalau Drive
  belum tersambung atau Gemini gagal, Bot yang menjawab dan Berta diberi tahu. **Claude**: tertulis "nanti", belum disambungkan (belum disetujui).
  Riwayatnya satu dengan halaman `#/ngobrol` (kunci `fromodyssey.ngobrol`, bentuknya tidak diubah). Buku Kenangan dan laci Rahasia tetap di halaman itu, dibuka dari tombol buku di
  kotaknya; "← Mata Jitu" di sana kembali ke obrolan (`#/depan/ngobrol`).
- **Kunci penyimpanan baru** (tidak ada yang diganti namanya): `fromodyssey.obrol` (penjawab yang dipilih) dan `fromodyssey.lokal` (sidik pesan untuk Bot, supaya tidak ikut terkirim).
- **Kalimat baru Bot** yang belum ada di sheet Dialog: `KATA` di `js/obrol-bot.js` (belum hafal, terima kasih, "kalian siapa", ajakan main, dan empat kalimat "belum ada apa-apa").
  Selebihnya kalimat yang sudah ada di `lines.js`. Kalimat di `KATA` belum dibaca dari sheet; mengubahnya di berkas itu.
- **Lukisan cahaya** (`js/mata-jitu/seni.js`): berkas emasnya ramping dan hidup (lajunya bernapas, ekornya memanjang saat cepat, ada butir cahaya dan satu berkas kecil yang
  menyusul), dan emasnya menggantikan warna di bawahnya, bukan menambah, jadi tidak terbakar putih lagi. Gelapnya air terjun tidak diubah. Latarnya menjawab sentuhan: cincin riak di
  bawah jari, jejak riak saat jari menyapu, dan riak saat boneka yang dilempar membentur tepi atau mendarat. Di halaman dalam tiap ketukan juga melepas riak (`js/langit.js`).
- **Rimba disimpan dulu** (butir 9): tidak ada di dok, dan `#/home` serta alamat yang tidak dikenal membuka air terjun (`DISIMPAN` di `js/app.js`). Halaman, lukisan, dan rumah mereka
  tidak dihapus; cara mengembalikannya ada di `js/ruang.js`. Obrolan, kenangan, dan kemajuan Berta tidak disentuh.
- `apps-script/` tidak berubah: tidak perlu menempel atau deploy ulang.
- Uji baru: `node tests/obrol.test.mjs` (Bot). `tests/pindah.test.mjs` dan `tests/sentuh.cjs` disesuaikan dengan Rimba yang disimpan.
- **Diperiksa:** HP 390 px dan laptop 1280 px, tema terang dan gelap; papan ketik saja; gerak dikurangi; tanpa WebGL; Gemini lewat server tiruan (`tests/gas-mock.mjs`), termasuk pesan
  rahasia. Kontras teks kapsul dan obrolan paling rendah 4,5 : 1, dihitung di atas air terjun yang paling terang. Unduhan halaman depan di HP bertambah sekitar 40 kB (6,12 menjadi 6,16 MB).
  **Belum** dicoba di HP sungguhan (papan ketik HP hanya ditiru) dan dengan Gemini sungguhan.
- Titik kembali: komit 1.31 (`988c036`).

## 1.31 · 24 Des 2026 — Claude Ejak: Ngunguk benar-benar lebih kecil dari Cegu, dan sesekali mereka tersandung pulau
- **Kenapa** (permintaan Ejak): sebagai pendamping mereka tampak sama besar, padahal Ngunguk adiknya; dan ia mau mereka sesekali tersandung pulau di Belajar.
- **Ukuran:** tiap boneka selalu memenuhi kanvasnya, jadi besarnya ditentukan lebar kanvas. Sekarang semua ukuran di `css/asisten.css` ditulis untuk Cegu lalu dikali `--u`
  (Cegu 1, Ngunguk .68 = `SIZE` di `lib/ngunguk-cegu/characters.js`). Berlaku di pojok, di pelajaran, waktu bicara, di Rimba (`css/scene.css`), waktu mengantar halaman dan naik level
  (`badan()` di `js/pindah.js`), dan waktu Ngunguk mengayun pintu dari air terjun (`js/pintu.js`; dulu ia membesar sampai menyamai Cegu di rakit).
  Yang bicara tetap membesar, tetapi Ngunguk tidak pernah menyamai Cegu yang sedang diam di pojok sebelah.
- **Tersandung** (`js/sandung.js`, dipasang `js/pulau.js`), tiga adegan: Ngunguk meloncat ke tepi pulau, oleng, bergelantungan di rumputnya, lalu jatuh terduduk; Cegu terbang sambil
  senyum dan menabrak pulaunya (di HP dengan kepala, dari bawah), pulaunya bergoyang dan daunnya rontok; Ngunguk tersangkut lalu dijemput Cegu dan pulang di atas kepalanya.
- **Kejutan, bukan gangguan:** yang pertama 6 sampai 11 detik sesudah peta dibuka, berikutnya satu setengah sampai empat menit sekali, dan hanya kalau Berta sedang diam (tidak ada balon,
  jendela, atau tetikus di atas batu). Bonekanya tidak menangkap ketukan; sentuhan pertama menyudahi adegannya. Tidak ada kalau gerak dikurangi, bonekanya disembunyikan, atau pindah
  halaman "Langsung". Tidak ada yang disimpan.
- Panggungnya dipinjam dari `js/pindah.js` (`pinjam()`, `kembalikan()`). Seruan pendek mereka tidak lagi terpotong tepi layar (`serukan()` di `js/util.js`).
- Uji baru: `node tests/sandung.test.mjs`. `tests/sentuh.cjs` tidak lagi gagal kalau buah yang diseret kebetulan lewat di depan mulut mereka dan dimakan.
- Titik kembali: komit 1.30 (`06739fa`).

## 1.30 · 24 Des 2026 — Claude Ejak: pulau dan Kemah lebih tajam dan bertekstur, kunang-kunang di Belajar
- **Kenapa** (permintaan Ejak): tekstur pulaunya terlalu rendah; dan ia mau sedikit kunang-kunang, hanya di pulau yang sedang di layar.
- **Tekstur:** permukaannya ditulis ulang di `scripts/dunia/rupa.py`: lapisan tanah dengan akar dan kerikil, kulit kayu beralur dan berlumut, kapur yang retak, jalan berpasir, urat daun,
  serat kayu, jala cahaya di dasar kolam. Hiasan kecil di `dandani()` (`bagian.py`): rumput yang menjuntai di bibir petak, gelagah, daun gugur, kerikil jalan. Sebelas pulau, Kemah, batu
  pijakan, dan ikon dirender ulang. Bentuk pulau, jalannya, dan letak batu pelajaran tidak berubah.
- **Kemah** dirapikan sambil dirender ulang: bambu yang melayang di luar petak kembali ke tanah, ayunannya diikat ke batang pohon, dan lampionnya kini kelihatan (dari pohon ke pohon, lalu ke tenda).
  Di laptop, tempat yang ditunjuk tetikus sekarang menyala di tempatnya; dulu ia terangkat dan tepinya tampak dobel.
- **Ukuran:** tiap pulau punya tiga berkas, 1600 px (laptop Retina), 1200 px (HP), 720 px (laptop biasa, penghemat data, sinyal 2G), dipertajam sedikit sesudah dikecilkan (`pasang.py`).
- **Unduhan:** `loading="lazy"` ternyata membuat Chrome di HP mengunduh sepuluh pulau sekaligus. Sekarang `js/pulau.js` memuat hanya pulau yang tampak (`data-src`), lalu yang di depannya
  begitu ia menggulung. Pembukaan pertama Belajar di HP: gambar pulau 0,7 MB (1.29.1: 1,0 MB dengan gambar yang lebih kecil).
- **Kunang-kunang** (`js/kunang.js`, dilukis `js/hidup.js`): paling banyak enam, sekitar tiga yang menyala, di pulau yang paling dekat ke tengah layar. Mereka tahu jaraknya ke kamera, jadi
  lewat di belakang pohon dan menerangi daun di dekatnya. Padam pelan sebelum gambarnya beristirahat (75 detik tanpa sentuhan); tidak ada kalau gerak dikurangi.
- **Ingatan HP:** pulau yang sudah lewat 6 detik dari layar melepas tekstur dan kanvasnya.
- **Angka** di batu digelapkan (yang terkunci di kedua tema, semuanya di tema gelap) supaya terbaca di batu yang sekarang bertekstur: paling rendah 4,3 : 1.
- Titik kembali: komit 1.29.2 (`a3c8d9f`).

## 1.29.2 · 24 Des 2026 — Claude Ejak: pulau dan Kemah tidak buram lagi
- **Galatnya:** lapisan gerak di `js/hidup.js` memakai `naturalWidth` dari `<img srcset sizes>`, padahal angka itu sudah dibagi kepadatan layar. Di HP pulaunya dilukis 240 piksel lalu
  ditarik ke sekitar 1.200, di laptop Retina 662 dari 1.325. Sekarang lebarnya dibaca dari berkasnya sendiri, dan kanvas mengikuti piksel layar (paling banyak 2,7 kali).
- **HP** mengambil gambar 1200 px (`sizes` dibetulkan di `js/pulau.js` dan `js/kerja.js`). Kalau lebih dari separuh bingkai terlambat, ketajamannya turun sendiri (`TAJAM`).

## 1.29.1 · 24 Des 2026 — Claude Ejak: dua perbaikan kecil sesudah 1.29
- Rimba: Ngunguk & Cegu bicara bergantian, balonnya tidak lagi saling menutupi (`kata()` di `js/rumah.js`).
- Papan kayu: garis setipis rambut di sambungan gambarnya hilang di layar rapat (`--sela` di `css/bingkai.css`).

## 1.29 · 24 Des 2026 — Claude Ejak: halaman dalam jadi dunia hutan, laptop dan HP
- **Kenapa** (permintaan Ejak): sesudah memilih Main atau Kerja, halamannya kembali seperti situs biasa, dan di laptop buruk. Menu sampingnya dihapus. Sekarang tiap dunia
  punya tempatnya sendiri, dan urusan kerja tidak tampak dari Main.
- **Belajar = kepulauan** (`js/pulau.js`, `css/pulau.css`): satu pulau tiap unit, satu batu pijakan tiap pelajaran. Laptop bergeser ke samping (roda, panah, seret, titik di atas), HP ke
  bawah. Pelajaran selesai: batunya mekar dan Ngunguk melompat ke batu berikutnya. Catatan, Ulang, dan Tema = tiga tombol di tepi kiri (`#/learn/buku`, `#/learn/tema`).
- **Kerja = Kemah** (`js/kerja.js`, dulu Meja kerja): papan pengumuman = Peluang, meja peta = Peta, ayunan = Baca, peti = Berkas. Langkah berikutnya dan peluang paling cocok di sampingnya.
- **Bingkai** (`js/bingkai.js`, `css/bingkai.css`): dok kayu berisi ruang di dunia itu saja, ditambah satu tombol ke dunia satunya. Di atas: air terjun kecil (halaman depan), level, gir (Aku).
  Ruang lain berdiri di satu lempeng tanah berumput dengan papan nama; tombol, tab, dan kartu mendapat bentuknya dari satu berkas itu.
- **Gambar** (`assets/dunia/`, 4,2 MB seluruhnya, yang diunduh hanya yang tampak): sebelas pulau, perkemahan, ikon, dirender dengan ray tracing dari skrip (`scripts/dunia/BACA-AKU.md`). Daun
  dan airnya bergerak lewat peta data dan satu WebGL bersama (`js/hidup.js`); kurangi gerak atau tanpa WebGL = gambar diam. Peta di HP sekitar 1,3 MB, di laptop 0,7 MB.
- **Latar** (`js/langit.js`): lukisan cahaya yang sama dengan halaman depan, 20 gambar per detik, istirahat saat membaca. Air terjunnya sendiri sekarang hanya di halaman depan, tidak lagi
  samar di belakang tulisan.
- **Tidak berubah:** semua alamat, kunci penyimpanan, id dan urutan pelajaran, isi tiap halaman. `assets/tempat/` (petak lukisan lama) tidak dipakai lagi, berkasnya dibiarkan.
- **Uji:** baru `tests/pulau.test.mjs` (tiap unit punya pulau, batu tidak bertumpuk, gambar lengkap); `pindah` dan `contrast` menyesuaikan. Semua uji lolos, semua halaman dilihat di 360–1920 px,
  terang dan gelap. Belum dicoba di HP sungguhan. Titik kembali: `titik-kembali/2026-12-24-sebelum-kepulauan`.

## 1.28 · 24 Des 2026 — Claude Ejak: cahaya kuning ramping, latar ikut bergeser, lukisan juga di HP
- **Cahaya** (permintaan Ejak): bulatan jingga diganti seberkas cahaya kuning ramping yang berjalan di sepanjang garis sian, dari kanan ke kiri mengikuti jalur yang digambar Ejak (`garis()` di `js/mata-jitu/seni.js`), sekali tiap 13 detik.
- **Tetikus:** latarnya bergeser bersama miniatur, dihitung dari kamera seolah letaknya dua satuan di belakang air terjun (`geserLangit` di `dunia.js`). Di HP latarnya ikut saat layar digeser dan saat miniaturnya bergoyang sendiri.
- **HP:** lukisan yang sama sekarang tampak di balik hutan; pohon belakang dan bingkai daun depan tetap ada.
- **`seni.js`:** `Seni.gambar(detik, x, y)`, dengan x dan y dalam setengah layar (kanan dan atas positif). `SENI_FUNGSI` untuk dirangkai ke shader lain. Berlaku di semua ukuran layar.

## 1.27 · 24 Des 2026 — Claude Ejak: tekstur 4K untuk laptop, lembar tekstur dipadatkan
- **Lembar tekstur (UV) ditata ulang:** daun dulu hanya mengisi 2% gambarnya, sekarang 36%; tanah 19% jadi 41%. Dengan ukuran unduhan yang sama (2K) daunnya sekitar empat kali lebih rinci.
- **4K dibanding 8K** (permintaan Ejak): cahaya ray tracing dipanggang di 8192 px, lalu diperkecil. 8K 13 MB dan sekitar 680 MB memori grafis, 4K 5 MB dan sekitar 170 MB; di layar laptop hanya 0,6% titik yang bedanya terlihat. Dipakai: 4K.
- **Cara muat** (`pertajam()` di `js/latar.js`, `rincikan()` di `dunia.js`): semua layar dibuka dengan 2K (`-2k`), laptop lalu menukar ke 4K (`-4k`) sepotong demi sepotong. HP tetap 2K, HP hemat data 1K (`-1k`).
- Nama berkas baru, `mata-jitu-2.bin` dan `tanah/daun-*.webp`: bentuk dan teksturnya harus sepasang, jadi jangan dicampur dengan berkas lama di cache.

## 1.26 · 24 Des 2026 — Claude Ejak: hutan di HP, lukisan cahaya di laptop
- **Latar miniatur** (permintaan Ejak): di HP (lebar ≤ 820 px atau tinggi ≤ 500 px) hutan 1.24 kembali. Di laptop latarnya lukisan cahaya yang mengalir, seluruhnya dari kode: hijau, toska, sian, dengan satu cahaya jingga-kuning kecil yang melintas. `hutan.webp` hanya diunduh HP.
- **`js/mata-jitu/seni.js`** baru: shader lukisannya, plus kelas `Seni` supaya halaman lain bisa memakainya tanpa memuat dunia 3D. Gagasan dari paper-design/shaders (Apache 2.0) dan alexharri.com/blog/webgl-gradients, kodenya ditulis sendiri.
- Gerak dikurangi: lukisannya diam. Gambar sampul: `sampul.webp` (hutan) untuk HP, `sampul-lebar.webp` (lukisan) untuk laptop.

## 1.25 · 24 Des 2026 — Claude Ejak: langit gradasi, riak ikut terasering
- **Latar miniatur** (permintaan Ejak): hutannya diganti gradasi dari kode, hijau tua → toska → sian → oranye (`langit` di `js/mata-jitu/dunia.js`), bergeser pelan. Bingkai daun dan `hutan.webp` dihapus; gambar diam `sampul*.webp` dibuat ulang.
- **Riak air:** dulu jaraknya dihitung mendatar saja, jadi cincinnya menembus ke kolam di atas dan di bawahnya. Sekarang tiap riak menyimpan tinggi kolamnya (`CY`), tinggal di kolam itu, dan mereda di bibir batu kapur. Pantulan dari bibirnya tidak disimulasikan.
- **Perbaikan:** pindah ke halaman lain di tengah adegan pintu kadang ditarik balik ke Belajar atau Meja kerja (`js/pintu.js`).

## 1.24 · 24 Des 2026 — Claude Ejak: air terjun Mata Jitu jadi halaman depan
- **Halaman depan** (permintaan Ejak): `#/depan`, `js/depan.js`, `css/latar.css`. Miniatur air terjun 3D di tengah hutan sian ke toska tua; Ngunguk & Cegu bermain di sekitarnya (`js/mata-jitu/ulah.js`). Ketuk salah satu: pilih **Main** atau **Kerja**, atau tangkap buah dulu (`js/mata-jitu/tangkap.js`, tanpa skor, waktu, atau nyawa; suara hanya kalau dipilih). Setelan = tombol gir kecil. Alamat kosong dan ikon di layar utama sekarang membuka halaman ini; tautan ke halaman lain tetap langsung.
- **Pintu** (`js/pintu.js`): Main = Ngunguk melompat girang, meloncat ke kiri, lalu mengayunkan halamannya terbuka. Kerja = Cegu menurunkan Ngunguk pelan-pelan, lalu menarik halamannya dari atas dengan sulur. Kembali ke air terjun lewat tombol bulat di judul, nama aplikasi di menu samping, atau tombol kembali. Kurangi gerak dan "Langsung" = memudar singkat.
- **Dua pendamping:** Ngunguk di kiri bawah, Cegu di kanan bawah, dua-duanya bisa diseret (`js/kawan.js`). Yang bicara tetap satu; ketuk yang lain untuk gantian. Tombol tukar hanya tersisa di Rimba.
- **Latar semua halaman** (`js/latar.js`): air terjunnya disaring toska tua ke oranye muda, isinya di atas lembar tembus pandang. Judul halaman sekarang jendela ke air terjun, menggantikan petak lukisan (berkasnya tetap ada, dipakai pintu di Meja kerja). Hemat: 12 gambar per detik, berhenti saat digulir, membaca, belajar, atau 25 detik tanpa sentuhan. Dunia 3D-nya (sekitar 4,5 MB, sekali unduh) hanya dimuat kalau halaman depan dibuka; selain itu gambar diam.
- **Uji:** `tests/contrast.mjs` sekarang juga menghitung tulisan di atas lembar itu. Uji yang memerlukan Node (code-gs, drive, ingatan, sync-merge, tanggap) tidak dijalankan kali ini; berkas yang diujinya tidak berubah. Belum diukur di HP sungguhan.

## 1.23 · 24 Des 2026 — Claude Ejak: tiga pintu, Main · Kerja · Aku
- **Menu** (permintaan Ejak): sembilan menu jadi tiga. **Main** = Belajar, Rimba (Ngobrol di dalamnya). **Kerja** = Meja kerja, Peluang, Peta, Baca, Berkas (Kanvas jadi tab "Lemari artifak"). **Aku** = profil dan setelan. Susunannya hanya ditulis di `js/ruang.js`; `tests/pindah.test.mjs` menjaga `index.html` tetap sama. Di HP ruang tetangga tampil sebagai pil di petak lukisan (`js/tempat.js`), di laptop sebagai kelompok di menu samping.
- **Meja kerja** (`#/kerja`, `js/kerja.js`, `css/kerja.css`): empat pintu berlukisan, langkah berikutnya (ketuk = kartunya terbuka), peluang paling cocok, bacaan hari ini. Dulu semua ini ada di bawah lukisan Rimba. Petak baru: `assets/tempat/kerja.webp`.
- **Dirampingkan, tidak dihapus:** unit Belajar yang sudah atau belum dijalani dilipat; tab Peluang dari enam jadi empat dan muat di HP (Ringkas dibuka dari Arus, Cari cepat berbagi tab dengan Rute); daftar peluang sepuluh per sepuluh, dan tiga teratas tidak diulang di daftar; kalender hanya membuka bulan terdekat; saringan Baca dilipat; Aku jadi satu baris per hal.
- **Pindah halaman:** dari Meja kerja ke ruangnya = masuk lebih dalam. Boneka bisa ditaruh di tab, menu samping, pil, dan keempat pintu (diuji dengan sentuhan).
- Semua alamat lama tetap jalan. Kunci penyimpanan, id, dan bentuk data tidak berubah; tidak ada kunci baru.
- Menambah permainan di Main nanti: `SISI` + `NAMA` di `js/ruang.js`, satu baris di `index.html`, satu `case` di `js/app.js`.
- Diuji: semua `tests/*.test.mjs`; peramban tanpa kepala 360, 390, 800, 1280 px, terang dan malam, dengan dan tanpa Drive tiruan; 32 alamat dibuka satu per satu. Belum dicoba di HP sungguhan.

## 1.22 · 24 Des 2026 — Claude Ejak: menyeret Ngunguk & Cegu di HP
- **Bug sejak 1.18:** di layar sentuh setiap seretan langsung batal. Jari mula-mula "milik" kanvas di dalam boneka; saat `js/badan.js` mengambilnya, peristiwa `lostpointercapture` milik kanvas menggelembung dan terbaca sebagai batal. Tetikus tidak mengalaminya, jadi lolos dari uji. Sekarang hanya yang datang dari pegangannya sendiri yang dihitung.
- Menahan boneka atau buah di HP tidak lagi membuka menu ✦ Claude (`js/asisten.js`); klik kanan di laptop tetap.
- Diuji dengan sentuhan sungguhan (CDP, `tests/sentuh.cjs`): seret, tahan lalu seret, lempar, ketuk, menggulir.

## 1.21 · 24 Des 2026 — Claude Ejak: Peta dengan perjalanan Berta yang sebenarnya
- **Tiga tampilan** (`js/peta.js`, `css/peta.css`): **Jalur** (waktu; kartu bisa dibuka, jalurnya ikut memanjang), **Lapangan** (peta Nusantara berisi lukisan Ejak; titik berdekatan bergabung, ketuk untuk mendekat), **Bekal** (tulisan, hibah, konferensi; bisa disalin untuk lamaran).
- **Rincian TIDAK di repo:** `99 Sistem/peta-profil.json` di Drive, dari LinkedIn dan CV Berta, dibaca setelah login dan dicadangkan di kunci baru `fromodyssey.petaprofil`. Skema dan penyaringnya di `js/peta-data.js`. Tanpa berkas itu, tampil empat pos dan tiga lapangan dari profil publik. Memperbarui: ubah berkasnya di Drive; aplikasi mengambilnya paling cepat 5 menit sekali.
- **Suntingan Berta tetap menang.** `S().peta` tidak berubah bentuk dan tidak ditulis sebelum ia menyunting. Id `awal-*` dipertahankan. Di penyunting ada tombol untuk menambah pos profil yang belum dipasang.
- `js/nusantara.js`: bentuk pulau dari Natural Earth 1:10m (domain publik), disederhanakan.
- Diuji: `node tests/peta.test.mjs`, peramban tanpa kepala 390 px dan 1280 px, terang dan malam, dengan Drive tiruan. Belum dicoba di HP sungguhan.

## 1.20 · 24 Des 2026 — Claude Ejak: pindah halaman diantar Ngunguk & Cegu
- **Pindah halaman** (`js/pindah.js`, `css/pindah.css`): halaman baru langsung jadi di bawahnya; yang bergerak hanya salinan mati halaman lama, dibawa pergi oleh boneka. Lima cara: Cegu mendorong, Ngunguk berayun di sulur, berdua (Ngunguk di kepala Cegu), dan untuk masuk ke pelajaran / rincian / makalah: Ngunguk menungganginya turun, Cegu terbang mengangkatnya. Maju di menu = ke kiri, mundur = ke kanan. Mengetuk halaman lama menyelesaikannya seketika. Pindah cepat beruntun atau boneka disembunyikan = geser singkat; kurangi gerak = tanpa animasi.
- **Taruh di menu:** seret boneka ke salah satu menu lalu lepaskan, dan ia mengantar ke sana. Melintas cepat tetap dihitung melempar. Berlaku juga untuk keduanya di Rimba.
- **Tempat** (`js/tempat.js`, `assets/tempat/`): judul tiap halaman berdiri di atas potongan lukisan Ejak. Di HP pengantarnya dilipat dua baris (tidak ada kalimat yang dihapus). Dipasang dari luar; halaman tidak perlu tahu.
- **Naik level** (`js/naik.js`): kartu kecil dengan keduanya bersorak, sesudah perayaan lain selesai. Tidak muncul untuk XP yang datang dari sinkron.
- **Peta** lebih rapat, jadi "Kamu di sini" terlihat di layar pertama HP; ikon di jalur terbaca di mode malam. Pita level di Belajar satu baris.
- **Tombol Kembali** mengembalikan guliran secara eksplisit (nomor entri di `history.state.pd`); sebelumnya bergantung pada peramban.
- Kunci baru: `fromodyssey.pindah` (`antar` | `langsung`), diatur di Aku → Tampilan. Kunci lama, id, XP, dan **urutan sembilan menu tidak berubah**. Kalau menu berubah, ubah juga `URUT` di `js/pindah.js` (dijaga `tests/pindah.test.mjs`).
- Diuji di peramban tanpa kepala 390, 800, dan 1280 px, terang dan malam. Belum dicoba di HP sungguhan dan Safari; kelancarannya di HP lama belum diketahui.

## 1.19 · 24 Des 2026 — Claude Ejak: rumah di lukisan Rimba, teman sekelas, kartu Lanjut
- **Rumah** (`js/rumah.js`, `css/scene.css`): di Rimba, Ngunguk dan Cegu tinggal berdua di dalam lukisan. Keduanya bisa diseret, dilempar, memantul di tepi, dan berpelukan kalau didekatkan. 🧺 mengeluarkan makanan dan sabun yang memantul; dimakan hanya kalau Berta yang mengantar. 💬 membuka Ngobrol, yang kini berlatar lukisan yang sama.
- **Obrolan berdua** (`js/duet.js`): satu percakapan pendek tiap kali Rimba dibuka, menyebut pelajaran terakhir atau yang perlu diulang. Unit yang selesai meninggalkan satu catatan kecil (temuan) di lukisan: gagasan, bukan piala atau benda adat.
- **Teman sekelas** (`js/debat.js`): di 8 soal pilihan ganda unit 3 mereka membela jawaban yang berbeda (kadang dua-duanya salah), lalu Berta memutuskan dan mereka menanggapi. Penilaian, id, urutan langkah, dan kunci penyimpanan tidak berubah. Menambah unit lain: tambah entri di `DEBAT` (kunci `<id pelajaran>:M<pilihan ganda ke-n>`), lalu jalankan `node tests/debat.test.mjs`.
- **Kartu Lanjut** di atas Belajar: pelajaran yang setengah jalan atau yang berikutnya.
- `js/badan.js`: dinding dan kelompok per badan, `onSeret`, `onLepas` yang bisa mengambil alih, `onTemu`. Boneka pojok menyiarkan `fromodyssey:badan` (`angkat`, `seret`, `lepas`, `batal`); `lepas` bisa di-`preventDefault()`. Selama `.sedang-pindah` boneka tidak menyapa.
- `tests/sync-merge.test.mjs`: diberi jeda 5 ms; dulu kadang gagal karena dua "perangkat" menyimpan di milidetik yang sama. Kode sinkron tidak diubah.
- Diuji di peramban tanpa kepala 390 px dan 1280 px. Belum dicoba di HP sungguhan.

## 1.18 · 23 Des 2026 — Claude Ejak: Ngunguk & Cegu bisa diseret, dilempar, dan memantul
- Modul baru `js/badan.js`: badan empuk (pegas penyok, goyang, guling, pantulan di tepi layar, tabrakan antarbadan). Tidak tahu soal halaman, jadi boleh dipakai layar lain; caranya ditulis di atas berkasnya. Yang ditulis hanya `translate` di benda dan `transform` di kulitnya.
- `js/asisten.js`: boneka pojok memakainya. Dilempar, memantul, lalu pulang ke pojok sendiri setelah 7 detik (1,5 detik di pelajaran). Ketukan tetap membuka gelembung. `asistenBadan()` memberi badan dan rig-nya ke modul lain.
- Kurangi gerak: menyeret tetap bisa, tanpa lempar dan goyang. Penyimpanan tidak berubah.
- Diuji di peramban tanpa kepala 390 px dan 1280 px (Berkas dan Rimba). Belum dicoba di HP sungguhan.

## Server v6.1 · 23 Des 2026 — Claude Ejak: kenangan yang tidak pernah tersimpan
- Server v6 sudah dipasang di Apps Script (23 Des); esai, pelajaran, dan dialog sudah mengalir.
- **Bug lama:** `ngTidy_` (Ngobrol.gs) mengosongkan antrean walau catatannya ditolak. Gemini mengisi kolom `who` dengan ocehan, jadi tidak ada kenangan yang tersimpan sama sekali.
- **Perbaikan** di `apps-script/Ingatan.gs` (`igRapikan_`, menggantikan `ngTidy_` untuk `ngobrol.rapikan`): bentuk jawaban baru dengan semua kolom wajib (Gemini kecil melewatkan isi catatan), kolom kacau dibetulkan, 4 butir sekali jalan, jawaban rusak dicoba lagi sampai 3 kali lalu disisihkan utuh di `antrian-gagal.json`. `Ngobrol.gs` dan Pawon tidak diubah.
- Merapikan memakai permintaan sendiri (4096 token; 1024 token bawaan memotong jawaban) dan menyelamatkan catatan yang utuh dari jawaban terpotong.
- `bangunUlangIngatan()` (dari editor): membuat kenangan dari obrolan tersimpan, tanpa yang rahasia. Aplikasi tidak berubah (tetap 1.17).
- Sudah dipasang dan dicoba dengan Gemini sungguhan (23 Des, deployment versi 6): obrolan lama dibangun ulang, antrean kosong, kenangan pertama muncul di tab Kenangan. Jangan kembali ke versi 5 (perapinya masih yang lama); versi 4 = server sebelum ingatan Sheets.

## 1.17 · 23 Des 2026 — Claude Ejak: ingatan Ngunguk & Cegu di Google Sheets, laci Rahasia, cadangan harian
- Panduan lengkap: `docs/ingatan-ngunguk-cegu.md`. **Perlu Ejak memasang server v6** (`Code.gs` + `Ingatan.gs` baru + izin spreadsheets); sebelum itu aplikasi berjalan seperti 1.16.
- **Satu berkas ingatan** dengan tab dialog, fakta, aturan balasan (dibaca aplikasi) dan esai, obrolan, kenangan, pelajaran, cadangan (ditulis aplikasi). `Ngobrol.gs` dan `lib/ngunguk-cegu/` tidak diubah.
- **Rahasia**: centang "jangan diingat" kini "🔒 rahasia" bila server v6 aktif. Disimpan di berkas terpisah, tidak masuk arsip, antrean, atau konteks obrolan biasa; Berta memberi izin satu per satu.
- **Progres**: `progress.json` ditulis di berkas yang sama (dulu dibuang dan dibuat ulang, sempat jadi dua). Salinan harian di `99 Sistem/cadangan/`, salinan tambahan bila versi baru kehilangan pelajaran atau catatan, dan `pulihkanProgres()`.
- Id pelajaran, langkah, dan kunci penyimpanan lama tidak berubah. Kunci baru: `fromodyssey.ingatan`, `fromodyssey.rahasia`.
- Diuji dengan Drive dan Sheets tiruan (`tests/ingatan.test.mjs`, 16 uji) dan peramban tanpa kepala 390 px dan 1280 px. Belum dicoba di Apps Script sungguhan.
- Titik kembali: `titik-kembali/2026-12-23-sebelum-ingatan-sheets`.

## 1.16 · 23 Des 2026 — Claude Ejak: perbaikan Belajar — tombol bebas, pilihan jawaban jujur, tanpa runtutan, pojok lebih tenang
- **Tombol pelajaran di HP** (`css/learn.css`, `css/asisten.css`): di `#/lesson` tabbar disembunyikan (`body.in-lesson`, dipasang di `route()`), Lewati/Periksa/Lanjut menempel di bawah layar, boneka berdiri di antaranya. Lapisan: `.lesson-bar` 27 < `.asisten` 28 < `.lesson-foot` 29, jadi boneka tidak menutupi tombol (juga di laptop). Gelembung di pelajaran tidak menangkap ketukan. Sebelumnya Lanjut tertutup setelah soal pilihan ganda.
- **78 soal pilihan ganda** (`js/lessons.js`): semua pilihan ditulis ulang. Dulu jawaban benar selalu yang terpanjang (78 dari 78); sekarang 17 dari 78, dan panjangnya 0,85–1,14 kali rata-rata pengecoh. Jawaban lama yang lebih lengkap pindah ke penjelasan ("Lengkapnya: …"). Penjelasan yang menyebut "opsi ketiga" sekarang menyebut isinya, karena urutan pilihan diacak. Id pelajaran, jumlah, urutan langkah, dan indeks jawaban tidak berubah.
- **Tanpa runtutan harian**: Belajar, sidebar, Rimba, dan Buku Perjalanan memakai "🌱 hari aktif dalam 7 hari" (`hariAktif()`). `streak` tetap dicatat dan disinkronkan, hanya tidak ditampilkan; `streakAlive()` dihapus.
- **Pojok lebih tenang** (`js/asisten.js`): paling banyak satu gelembung tanpa diminta tiap kali aplikasi dibuka (sapaan; atau satu kiat halaman kalau baru dibuka < 3 jam lalu). Hilang saat Berta mengetuk tempat lain atau menggulir, atau setelah 15 detik. Mengetuk boneka tetap seperti biasa.
- Aturan pilihan jawaban ditambahkan ke petunjuk tema Belajar (`js/tema-format.js`, `docs/claude/tema-belajar.md`).
- Diuji: `node --check`, semua uji Node, `contrast.mjs`; peramban tanpa kepala 390 px dan 1280 px dengan data tersimpan contoh (pelajaran selesai, catatan, soal ulang, pelajaran setengah jalan dan drafnya utuh). Belum dicoba di HP sungguhan. Tidak menyentuh Apps Script.
- Titik kembali: `titik-kembali/2026-12-23-sebelum-perbaikan-belajar`.

## 1.15 · 20 Des 2026 — Claude Berta: lapisan game — Belajar jadi pintu depan, Peta perjalanan, quest
- **Belajar = pintu depan.** Tanpa hash, aplikasi membuka `#/learn` (dulu `#/home`). Menu (sidebar + tabbar) diurutkan: Belajar · Peta · Peluang · Rimba · Baca · Berkas · Kanvas · Ngobrol · Aku. `manifest` `start_url` → `./#/learn`; ikon layar utama lama (masih `#/home`) diarahkan sekali ke Belajar saat dibuka dalam mode standalone (`app.js`, sebelum `route()`). Rimba tetap ada.
- **Peta perjalanan** (`#/peta`, baru: `js/peta.js`, `css/peta.css`): jalur setapak SVG dari bawah ke atas — pos yang sudah dilewati, quest tuntas, "Kamu di sini", quest aktif (urut tenggat), puncak. Level = 100 XP per level (hanya tampilan, dari `xp`). Pos bisa diubah (✎ Ubah pos di peta). State baru `peta: {pos, puncak, sekarang, edited}`; selama `edited` belum benar, pos awal diambil dari profil publik dan **tidak disimpan**, supaya perangkat yang belum sinkron tidak menimpa peta yang sudah disunting.
- **Quest** (`radar.js`): di kartu Pelacak ada "⚔ Jadikan quest" / "Lepas dari quest". Kolom baru di item tracker (tidak ada yang diganti nama): `quest`, `questSejak`, `questKirim`, `questTuntas`. XP: mulai quest +15, langkah quest +10 (lamaran biasa tetap +3), tahap Terkirim +50 sekali, Hasil +100 sekali. Kartu quest diberi tanda ⚔. `#/radar/pelacak/<id>` langsung membuka kartu itu (dipakai Peta).
- **Belajar**: pita game di atas (Lv, XP ke level berikutnya, hari aktif 7 hari terakhir, jumlah quest, → Peta).
- **Tanpa rasa bersalah** (permintaan Berta): bagian game baru memakai "🌱 hari aktif dalam 7 hari terakhir", bukan runtutan yang bisa putus. Runtutan lama di Belajar/Rimba tidak diubah.
- Diuji: `node --check` semua `js/`, semua uji Node, `contrast.mjs`; peramban tanpa kepala 390 px dan 1280 px (`/`, `#/peta`, `#/radar/pelacak/<id>`) dengan dua quest contoh: tanpa galat halaman, tanpa geser ke samping, sembilan tab muat di 390 px. Tidak menyentuh Apps Script.
- Titik kembali: `titik-kembali/2026-12-20-sebelum-lapisan-game`.

## Bengkel · 18 Des 2026 — Claude Ejak: peta teknis, sesi perdana, ide widget iPhone
- `docs/bengkel/teknis.md`: semua bagian aplikasi dan pemegangnya, data Berta, lingkungan Claude Code (push tag ditolak, `gh` tanpa token), perangkat Berta, konektor dan instruksi profil yang harus ada di akun Claude Berta.
- `docs/bengkel/sesi-perdana.md`: sesi pertama di akun Berta dijalankan Ejak (mode teknis) dengan daftar periksa akses, konektor, Catetan, dan syarat widget; berakhir saat Ejak menulis "Mulai sekarang Berta".
- `docs/bengkel/ide/widget-iphone.md`: PWA tidak bisa membuat widget iPhone; jalur yang disarankan = aplikasi menulis `99 Sistem/widget.json` (tanpa ubah server) + widget aplikasi Claude yang membacanya lewat konektor Google Drive; cadangan, gaya, cara mengajak Berta. Belum dibangun (sengaja).
- Surat kedua untuk Claude Berta. Aplikasi tidak berubah.

## Bengkel · 17 Des 2026 — Claude Ejak: fromodyssey dibuka sebagai bengkel Berta
- Baru: `docs/bengkel/` — `README.md` (aturan untuk Claude Berta: tanpa urusan teknis untuk Berta, galat diurus Claude, titik kembali sebelum perubahan besar, pilihan + mengajar, tangga belajar 1–5, apa yang hanya bisa Ejak kerjakan dan jalan memutarnya, uji dan terbit, Gudang/Catetan, Lumbung belum), `jurnal/` (satu berkas per sesi + rapor bulanan), `surat/` (surat antar-Claude dengan status baru → dibaca → selesai; surat pertama dari Claude Ejak), `titik-kembali.md` (cabang `titik-kembali/…` + tabel; push tag ditolak proxy sesi Claude, jadi cabang).
- `CLAUDE.md`, `README.md`, `docs/claude/README.md` menunjuk ke bengkel. Workflow: `paths-ignore: docs/bengkel/**` supaya jurnal dan surat tidak menerbitkan ulang situs (robot harian tetap jalan).
- Cabang `titik-kembali/2026-12-17-sebelum-bengkel` = commit sebelum ini (5b8497f). Aplikasi tidak berubah; versi tidak dinaikkan.

## Server · 17 Des 2026 — Claude Ejak: nilai rahasia Apps Script pindah ke Script Properties
- `apps-script/Code.gs` (tetap v5): `ROOT_ID`, `CLIENT_ID`, `ALLOWED_EMAILS` (dipisah koma) sekarang dibaca dari Script Properties; `PASSCODE` dikunci `''`. Kodenya tidak memuat rahasia lagi, jadi pembaruan berikutnya cukup tempel utuh → Deploy → New version.
- Ejak sudah menempel dan men-deploy versi ini di akunnya (17 Des 2026), bersamaan dengan v5 (`belajar.tanggap`).
- README Bagian 2 dan `docs/SPEC.md` disesuaikan. `tests/code-gs.test.mjs`: satu uji baru (properti terbaca, email dirapikan).
- Aplikasi tidak berubah; versi di `js/config.js` tidak dinaikkan.

## 1.14 · 12 Des 2026 — Claude Ejak: jawaban esai ditanggapi Ngunguk & Cegu, bisa dibawa ke Claude, pelajaran tersimpan di tengah jalan
- **Tanggapan esai.** Setelah Berta menyimpan jawaban di langkah refleksi/esai, Dedek Ngunguk & Kakak Cegu (Gemini, model gratis bertingkat yang sama dengan Ngobrol) menanggapi: satu hal yang kuat, satu masukan jujur yang dikaitkan dengan isi pelajaran, satu pertanyaan lanjutan. Berta bisa membalas dan lanjut berdiskusi di panel "💬 Ngobrolin jawabanmu" (di pelajaran dan di Buku catatan refleksi). Kalau jawabannya diubah, mereka menanggapi versi baru.
- **✦ Bahas lebih jauh di Claude** (panel dan Buku catatan refleksi): brief berisi pelajaran, isi ringkas, pertanyaan, petunjuk, jawaban, dan seluruh diskusi dengan Ngunguk & Cegu; dua pilihan (bahas jawabanku · rapikan jadi paragraf esai). Tanggal dibawa ke Claude dicatat (`claudeAt`).
- **Tercatat untuk Claude Berta.** Jawaban + diskusi disimpan di `notes[key]` (`diskusi`, `upd`, `claudeAt`; kunci lama tidak diganti), ikut sinkron ke Drive, dan Buku Perjalanan bagian refleksi sekarang memuat diskusinya (10 baris terakhir) dan tanggal dibawa ke Claude. Unduhan .md buku refleksi juga memuat diskusinya. `sync-merge.js`: catatan dibandingkan dengan `at` + `upd`, jadi diskusi terbaru di hari yang sama menang.
- **Simpan otomatis di tengah pelajaran.** State baru `lanjutan` (per pelajaran: posisi, antrean, jawaban percobaan pertama, beruntun, draf refleksi yang belum disimpan), ditulis tiap pindah langkah dan saat mengetik (0,7 detik), ikut sinkron ke perangkat lain, dihapus saat pelajaran selesai. Membuka pelajaran itu lagi langsung melanjutkan ("lanjut dari langkah n · mulai dari awal"); Belajar menampilkan kartu "Setengah jalan · Lanjutkan".
- **Server: `apps-script/Code.gs` v5** — aksi baru `belajar.tanggap` (memakai fungsi Ngobrol.gs yang sudah terpasang: jiwa, model bertingkat, penjaga harian, ingatan; tanpa Script Property baru). **Ejak perlu menempel Code.gs baru dan Deploy → New version.** Sebelum itu panel menjelaskan bahwa server belum versi terbaru; tombol Claude tetap jalan. `Ngobrol.gs` tidak berubah.
- Berkas baru: `js/tanggap.js`, `tests/tanggap.test.mjs` (7 uji: server dengan Gemini/Drive tiruan + penggabungan). Diubah: `learn.js`, `claude.js` (`discussReflection`), `perjalanan.js`, `perjalanan-format.js`, `sync-merge.js`, `util.js`, `css/learn.css`, `tests/fake-drive.mjs` (tiruan `belajar.tanggap`), `tests/contrast.mjs` (3 pasangan baru).
- Diuji: semua uji Node; peramban tanpa kepala 390 px (sentuh) dan 1280 px dengan Drive tiruan: berjalan ke langkah refleksi, menulis, muat ulang → posisi dan draf pulih; simpan → dua gelembung; balas → lima gelembung; catatan tersimpan dengan diskusi; brief Claude memuat jawaban dan diskusi; kartu "Setengah jalan"; panel di Buku catatan refleksi; tanpa galat halaman, tanpa geser ke samping. Belum dibuktikan: Gemini sungguhan lewat Code.gs v5 di akun Ejak.
- Model Gemini: tidak diubah. Rantai di Ngobrol.gs (pustaka Pawon 1.9.0) dimulai dari Gemini 4 Hydrogen, model cepat terbaru Google (Nov 2026). Gemini 4 Neon/Carbon lebih besar tapi tidak tercantum di batas tingkat gratis proyek ini (5 Des). Kalau mau diubah: di Pawon (sumber pustaka), atau Script Property `AI_MODELS` tanpa mengedit kode.

## 1.13 · 12 Des 2026 — Claude Ejak: semua progres tersimpan dan sinkron otomatis
- **Masalahnya.** Sejak 1.11.1 pelajaran yang selesai memang digabung, tapi (1) perangkat yang dibiarkan terbuka (laptop) baru mengambil dari Drive kalau aplikasinya dibuka ulang, (2) perubahan kecil baru dikirim 9 detik kemudian sehingga HP yang langsung dikunci sering tidak sempat, (3) bagian selain Belajar (Pelacak, bacaan, peluang, profil, tema…) masih lewat modal "Pakai di perangkat ini" yang harus diklik.
- **Sekarang.** `util.js` `save()` memberi cap waktu per bagian teratas yang benar-benar berubah (`state.stamps`, bagian baru; tidak ada kunci yang diganti nama). `sync-merge.js` `mergeAll()`: tiap bagian diambil dari sisi yang terakhir mengubahnya, Belajar tetap digabung seperti 1.11.1; data lama tanpa cap memakai `updatedAt`.
- `drive.js`: `syncNow()` (ambil → gabung → kirim kalau Drive belum lengkap; tidak pernah dua sekaligus). Dikirim ±1,5 detik setelah simpan (pelajaran selesai: 0,3 detik); diambil saat dibuka, saat tab/aplikasi dilihat lagi, saat kembali online, dan tiap menit selama terlihat; saat halaman disembunyikan/ditutup yang belum terkirim dikirim langsung (`fetch keepalive`). Modal "Ada progres yang lebih baru di Drive" dihapus. `pushState`/`syncLearning` tetap ada sebagai nama lama.
- `app.js`: progres dari perangkat lain menggambar ulang halaman yang sedang terbuka (kecuali di tengah pelajaran, sedang mengetik, ada jendela, atau Rimba/Ngobrol/Kanvas/Berkas). `akun.js`: tombol jadi "Sinkronkan sekarang" (tidak wajib) dan "Muat ulang dari Drive" (darurat). "Hapus semuanya" hanya di browser ini; kalau sinkron menyala, progres Drive kembali.
- Diuji: `tests/sync-merge.test.mjs` 9 uji (3 baru, termasuk HP + laptop basi dengan Pelacak dan bacaan), semua uji Node lain; peramban tanpa kepala dengan dua "perangkat" (390 px dan 1280 px) ke Drive tiruan: pelajaran + Pelacak dari HP muncul di laptop setelah laptop dilihat lagi, tanpa galat, tanpa geser ke samping. Tidak perlu menempel ulang Code.gs.
- Belum: posisi di tengah pelajaran (langkah ke-n) memang tidak disimpan di perangkat mana pun; pelajaran yang belum selesai mulai dari awal.

## 1.12 · 12 Des 2026 — Claude Ejak: rayakan berdua di Belajar, pelukan jauh lebih lembut
- Pustaka `lib/ngunguk-cegu/` **1.9.0** dari Pawon: saat bersentuhan, badan hanya melesak sedikit sekali (paling banyak 0,08 dari setengah lebar badan, sekitar 0,5 % volume) dan hanya badan/kepala/wajah; mata dan mulut ikut menempel di kulit, lengan/telinga/ekor tidak ditekan.
- Belajar: pada momen besar (beruntun, pelajaran selesai, sempurna) yang satunya kadang datang ikut merayakan, lalu keduanya joget bareng di layar penuh (peluang dari `coach.js` `DUO_CHANCE`: 40 % / 55 % / 75 %; tidak terjadi kalau "kurangi gerak" aktif). `js/asisten.js` `startDuo/endDuo` (kanvas sementara `canvas.as-duo` dengan `PlushScene` + `Duo`), `css/asisten.css` panggung melebar (`.asisten.stage.duo`).
- Diuji: semua uji Node; peramban tanpa kepala 1280 px (Ngunguk melatih, Cegu datang) dan 390 px (Cegu melatih, Ngunguk datang): keduanya joget, lalu kembali ke pojok.

## 1.11.3 · 12 Des 2026 — Claude Ejak: pelukan lebih lembut, pilih gerak berdua
- Pustaka `lib/ngunguk-cegu/` **1.8.0** dari Pawon: saat bersentuhan, badan mereka hanya melesak lembut (tanpa potongan rata), paling banyak 5 % volume masing-masing; kalau lebih dekat dari itu, panggung menjaga jarak. Lengan ikut menekan, pelukan lebih pelan.
- Ngobrol: tombol 💞 Bareng sekarang membuka pilihan: 🤗 Pelukan · 💃 Joget · 👉 Boop · 🌀 Putar-putar · 🫶 Sandaran · 🙌 Tos.
- Diuji: uji Node; peramban tanpa kepala 1280 px dan 390 px (#/ngobrol, Bareng → Tos).

## 1.11.2 · 11 Des 2026 — Claude Ejak: pelukan empuk + pembaruan selalu sampai
- Pustaka `lib/ngunguk-cegu/` **1.7.0** dari Pawon: kalau Ngunguk dan Cegu bersentuhan (peluk, sandar, boop, tos), badan mereka saling menekan dan sedikit menggembung seperti boneka sungguhan, tidak lagi menembus satu sama lain.
- `sw.js` v2: berkas aplikasi sendiri selalu dicek ulang ke server (`cache: 'no-cache'`, murah lewat ETag). Sebelumnya cache 10 menit peramban bisa mencampur modul baru dengan modul lama sehingga halaman kosong sampai cache habis.
- Diuji: uji Node; peramban tanpa kepala 390 px dengan service worker aktif (dua kali buka), #/ngobrol + 💞 Bareng.

## 1.11.1 · 11 Des 2026 — Claude Berta: progres Belajar HP + laptop digabung, tidak saling menimpa
- **Masalahnya.** Progres disimpan per perangkat lalu dikirim utuh ke `99 Sistem/progress.json`; yang terakhir menulis menang. Perangkat yang belum dipakai belajar (mis. laptop) bisa menimpa pelajaran yang selesai di HP, dan Buku Perjalanan ditulis dari progres perangkat yang sedang terbuka (buku 11 Des 21:26 tertulis 0/44 padahal Berta sudah belajar di HP). Kalau HP belum masuk dengan Google, progresnya memang hanya di HP.
- **Sekarang.** `js/sync-merge.js` (baru, murni): bagian Belajar (`lessons`, `notes`, `readDone`, `activity`, `xp`, `streak`, `review`) selalu **digabung**: selesai di salah satu = selesai, nilai terbaik tertinggi, XP per hari diambil yang terbesar (tidak dobel), refleksi terbaru menang. Bagian lain tetap seperti dulu.
- `drive.js`: `syncLearning()` (ambil Drive → gabung diam-diam, toast "n pelajaran dari perangkat lain ikut tersimpan"); `pushState` menggabung dulu sebelum menulis; `initSync` menggabung saat aplikasi dibuka, modal "Pakai di perangkat ini" dan tombol Ambil di Aku memakai `keepLearning()` supaya pelajaran perangkat ini tidak hilang; event baru `fromodyssey:progress` → kirim ke Drive segera (bukan 9 detik).
- `learn.js`: selesai pelajaran memancarkan `fromodyssey:progress`; layar "Pelajaran selesai" bilang terus terang kalau perangkat ini belum tersambung (atau sinkron mati) dan menunjuk ke Aku. `perjalanan.js`: buku ditulis ulang ±6 detik setelah pelajaran selesai, dan `writeBook` menggabung progres Drive dulu supaya tidak menulis dari data basi.
- `util.js`: `persist()` (simpan tanpa menandai perubahan, supaya penggabungan tidak memantul). Tidak ada kunci yang diganti nama. Tidak perlu menempel ulang Code.gs.
- Diuji: `tests/sync-merge.test.mjs` (6 uji, termasuk skenario HP → laptop basi → Drive dengan server tiruan) + semua uji Node lama; peramban tanpa kepala 390 px: pelajaran pertama sampai layar selesai, petunjuk sinkron tampil, tanpa galat.

## 1.11 · 11 Des 2026 — Claude Ejak: Ngunguk & Cegu satu panggung di Ngobrol
- Pustaka `lib/ngunguk-cegu/` **1.6.0** dari Pawon: halaman Ngobrol sekarang satu panggung (bukan dua kotak); Dedek Ngunguk berdiri di kiri, sekitar 0,68 tinggi Kakak Cegu. Mereka berpelukan, berjoget, saling colek (boop), berputar-putar, bersandar, dan tos — acak tiap 14–26 detik selama keduanya bangun, lewat tombol baru 💞 Bareng, dan kadang setelah membalas berdua. Ada hati/kilau kecil.
- Berkas baru di pustaka: `duo.js`; `gl.js` punya `PlushScene`; `characters.js` punya `SIZE`/`sizeScale`. Asisten pojok tidak berubah (tetap satu tokoh).
- Diuji: semua uji Node; peramban tanpa kepala 1280 px dan 390 px (#/ngobrol: Bareng, Goda; asisten pojok di Belajar). Tidak perlu menempel ulang Code.gs atau Ngobrol.gs.

## 1.10.1 · 11 Des 2026 — Claude Ejak: telinga Cegu lebih lebar, gerak `earflap`
- Pustaka `lib/ngunguk-cegu/` **1.5.0** dari Pawon: telinga Cegu lebar di pangkal seperti di foto bonekanya; gerak baru `earflap` (telinga mengepak maju-mundur bergantian sambil melompat kecil) muncul acak dan saat Cegu merayakan (`cheer`, `dance`).
- Tidak ada perubahan lain di aplikasi; tidak perlu menempel ulang Code.gs atau Ngobrol.gs.

## 1.10 · 11 Des 2026 — Claude Ejak: Buku Perjalanan (Claude Berta sudah tahu perjalanannya)
- Aplikasi menulis **Buku Perjalanan** ke Drive `99 Sistem/perjalanan/BUKU PERJALANAN BERTA (fromodyssey).md`: siapa Berta dan yang dikejar, catatan terbaru dari Claude, Pelacak (tahap, tenggat, checklist, catatan), peluang disimpan/ditolak + alasan, Belajar (kemajuan, tema dari Claude, bacaan), refleksi terbaru, berkas pribadi, artefak Kanvas, ingatan Ngunguk & Cegu, jejak. Ditulis ulang otomatis saat progres tersinkron (isi sama = tidak ditulis; paling sering tiap 3 menit, kecuali sakelar berubah atau catatan baru).
- Claude Berta menulis **catatan balik** sebagai berkas baru di `99 Sistem/perjalanan/catatan/` (format di `docs/claude/buku-perjalanan.md`); aplikasi membacanya dan memasukkannya ke buku. Tanpa Drive: blok "Untuk Buku Perjalanan fromodyssey" yang ditempel Berta.
- Halaman baru `#/perjalanan` (dari Aku): status buku, **✦ Sambungkan ke Gudang-ku** (pesan sekali jalan untuk Claude Berta), baris untuk Instructions for Claude, sakelar apa yang boleh dibaca (lamaran, belajar, refleksi, dan ingatan Ngunguk & Cegu nyala atas keputusan Ejak; berkas dan Kanvas juga nyala), catatan dari Claude + tempel, jejak terbaru.
- Setiap pesan "Bawa ke Claude" kini membawa ringkasan "Perjalananku sejauh ini" dan aturan menulis catatan; tindak lanjut peluang mencatat `claudeAt` di Pelacak; `lib/claude-bridge` 1.1.0 (`sections`).
- Berkas baru: `js/perjalanan-format.js`, `js/perjalanan.js`, `js/perjalanan-ui.js`, `css/perjalanan.css`, `tests/perjalanan.test.mjs` (11 uji), `docs/claude/buku-perjalanan.md`. State baru: `perjalanan`, `catatanClaude`, `jejak`; kunci baru `fromodyssey.perjalanan`.
- Diuji: semua uji Node; peramban tanpa kepala dengan server Drive tiruan: catatan Claude di Drive terambil → buku tertulis dengan catatan itu; sakelar refleksi dimatikan → buku tanpa refleksi; tempel catatan → masuk buku dan folder catatan; pesan "Sambungkan ke Gudang-ku" dan ringkasan di brief tindak lanjut; 1280 px dan 390 px, terang + malam, tanpa galat. Belum dibuktikan: Claude Berta benar-benar membaca buku dan menulis catatan lewat konektor Drive-nya.
## 1.9.1 · 11 Des 2026 — Claude Ejak: Kakak Cegu bersirip, telinga lebih besar, telinga bergoyang
- Pustaka `lib/ngunguk-cegu/` naik ke **1.4.1** (disalin dari Pawon, jangan diedit di sini): tangan Cegu sekarang sirip kecil ke samping (dulu terlipat ke depan), telinganya ±1,4× lebih besar, dan selama terjaga telinganya bergoyang seperti telinga anjing (kibasan cepat kiri, kanan atau keduanya tiap 1,3–3,4 detik). Berlaku juga di Ngobrol dan pendamping pelajaran.
- Di sini hanya `css/asisten.css`: balon bicara Cegu naik sedikit (`.asisten[data-who=cegu] .as-bubble`) supaya ujung telinganya tidak tertutup.
- `server/Ngobrol.gs` hanya berubah nomor versi di komentar atas; tidak perlu ditempel ulang.
- Diuji: semua uji Node; peramban tanpa kepala 1280 px dan 390 px (beranda, Peluang, Belajar), Cegu di pojok dan di lukisan, gerak `paw`/`cheer`/`clap`/`dance`, keadaan think/sleep/happy.

## 1.9 · 11 Des 2026 — Claude Ejak: jembatan ke Claude Berta + tema Belajar dari Claude
- **Bawa ke Claude.** Klik kanan (laptop) atau tahan lama (HP) di mana saja → menu: tindak lanjuti / bahas / perbaiki / salin konteks. Di HP, memilih teks memunculkan tombol "✦ Bahas di Claude". Aplikasi menulis pesan (brief) berisi konteks bagian itu, menyalinnya, lalu membuka Claude (browser, aplikasi desktop, atau Project milik Berta; atur di Aku → Claude-ku). Shift + klik kanan dan klik kanan di kolom isian tetap memakai menu browser.
- **Tindak lanjuti di Claude** (rincian peluang + kartu Pelacak): pilih tugas — cek laman resmi, dokumen lamaran, calon supervisor/mentor, topik & bacaan, rencana mundur dari tenggat, jalur Sokola, tema Belajar baru. Claude diminta menutup jawabannya dengan "Untuk Pelacak fromodyssey"; di kartu Pelacak ada "＋ Tempel langkah dari Claude" yang menambahkannya ke checklist.
- **Tema Belajar dari Claude**: format `fromodyssey-tema` v1, sama dengan unit bawaan (pelajaran, learn/mcq/fill/order/reflect/read). Masuk lewat tempelan (Belajar → Tempel tema dari Claude), Drive `99 Sistem/tema/*.json`, atau repo `tema/`. Tampil di atas jalur bawaan; ⋯ = perbaiki di Claude, salin/unduh JSON, hapus. Semua teks dibersihkan (HTML hanya tag aman).
- Berkas baru: `lib/claude-bridge/` (pustaka umum 1.0.0, untuk dipakai juga di aplikasi lain), `js/claude.js`, `js/tema-format.js`, `js/tema.js`, `js/claude-steps.js`, `tests/tema.test.mjs` (26 uji), `tema/`, `docs/claude/` (protokol untuk Claude Berta + panduan tema + contoh). Diubah: `radar.js` (tombol, `oppById`, tempel langkah), `learn.js` (tema), `reader.js`, `kanvas.js`, `app.js`, `util.js` (state `tema`, `temaHidden`), CSS, `CLAUDE.md`, `SPEC.md`, README.
- Kunci baru: `fromodyssey.claude` (pengaturan per perangkat), `fromodyssey.tema.seen`, `fromodyssey.tema.readme`; state baru `tema`, `temaHidden`. Tidak ada yang diganti namanya.
- Diuji: semua uji Node; peramban tanpa kepala 1280 px dan 390 px (layar sentuh), terang + malam, server Drive tiruan: menu di baris peluang, rincian, pembaca, Pelacak, Kanvas, unit/pelajaran tema; tahan lama di HP (klik sesudahnya tertelan, tidak pindah halaman); chip seleksi; lembar + pratinjau; salin; tautan claude.ai/new (berisi q bila ≤12.000 karakter terenkode, selain itu lewat papan klip) dan claude.ai/code/new?repo=…; tema dari Drive terambil; tempel tema; tempel langkah Pelacak; tidak ada galat halaman, tidak ada gulir menyamping; kontras 27 pasangan baru lulus.
- **Belum dibuktikan**: apakah claude.ai versi web dan aplikasi HP masih mengisi kolom chat dari `?q=` (tidak didokumentasikan untuk web; untuk Claude Desktop didokumentasikan). Kalau tidak, teksnya sudah tersalin — tempel saja. Apakah Claude Berta bisa menulis ke `99 Sistem/tema` lewat konektor Drive-nya. Tahan lama di iPhone sungguhan.

## 11 Des 2026 — Claude Berta ikut mengedit
- Claude milik Berta sekarang bisa membaca, mengedit, dan push ke repo ini lewat akun GitHub Berta (kolaborator). Perubahan di `main` bisa datang dari Claude Berta.
- Untuk Claude Ejak: `git pull` dulu sebelum mengedit, lalu cek bagian ini untuk perubahan terbaru. Aturan main ada di `CLAUDE.md` (dibaca otomatis oleh Claude) dan README → "Siapa yang mengedit repo ini".
- Hanya dokumentasi; aplikasi dan versi tidak berubah.

## 1.8 · 5 Des 2026 — Ngobrol bareng Dedek Ngunguk & Kakak Cegu
- Halaman baru `#/ngobrol` (menu 💬 Ngobrol): ngobrol dengan Ngunguk, Cegu, atau berdua; Makan · Goda · Mandi · Tidur · Main; Buku Kenangan (baca, sematkan, lupakan, izin untuk Ejak).
- Semua isi dari pustaka `lib/ngunguk-cegu/` 1.3.0 (salinan dari Pawon: soul/, ngobrol/, games/, server/Ngobrol.gs). Jangan diedit di sini.
- `js/ngobrol.js` hanya adaptor ke server Drive. Asisten pojok sembunyi di halaman ini.
- Server: `apps-script/Code.gs` v4 (dua kait) + file kedua `Ngobrol` = `lib/ngunguk-cegu/server/Ngobrol.gs`. Script Properties `GEMINI_API_KEY`, `NGOBROL_AKTIF=ya`. Ingatan di Drive `99 Sistem/ngunguk-cegu/`.
- Model: tingkat gratis, Gemini 4 Hydrogen dulu lalu turun (3.8/3.6 Flash, Flash Lite, Gemma 4) dan naik lagi saat batas pulih; Gemini 4 Live (suara → transkrip) sebagai lantai.

## v1.0 (15 Nov 2026)
- **Beranda "Rimba"** (`js/scene.js`, `css/scene.css`, `assets/rimba.webp`): lukisan Multispesies jadi dasbor. Teknik "tambalan bernapas": 16 potongan lukisan yang sama, tepinya dibaurkan, digerakkan 1–4% dengan CSS; satu kanvas untuk air terjun, riak, semprotan gajah, serbuk cahaya/kunang-kunang; burung SVG kecil terbang; suara rimba disintesis (WebAudio, tanpa berkas). 10 titik sentuh: gajah = peluang baru, orangutan = sapa + lelucon, cenderawasih = belajar, harimau = tenggat, tarsius = bacaan, kakatua = petuah, komodo = berkas, kura-kura = mode tenaga, katak = suara, air terjun = runtutan hari. Koordinat titik ada di awal `scene.js` (persen terhadap lukisan). Lukisan di-grade ke arah toska foto Mata Jitu (skrip sekali pakai, tidak di repo).
- **Peluang** (`js/analyze.js`, `js/radar.js`): pembaca aturan tanpa AI; 11 keluarga tema; prioritas 1–99 (tema maks 36, kelayakan +12, pendanaan +10, jenjang +6, jalur Sokola +5, waktu +8, tempat +3, scout +8; penghalang berat −40, sedang −10); vonis Mulai dari sini / Layak dilirik / Coba-coba berhadiah / Nanti saja / Kayaknya bukan buatmu; chip "Sebagai Sokola / Pribadi / Dua-duanya bisa". Tab: Arus, Ringkas 5 menit, Kalender musim (`data/funders.json`), Rute, Cari cepat, Pelacak.
- **Belajar** (`js/lessons.js`, `js/learn.js`): 10 unit, 44 pelajaran, 308 langkah, dari Akar sampai Bunyi & multimodal + "Menuju proposal PhD". Jenis langkah baru: `reflect` (catatan refleksi, tersimpan, bisa diunduh .md) dan `read` (penunjuk bacaan).
- **Baca** (`js/read.js`): OpenAlex, glosarium 74 istilah antropologi, perpustakaan dengan ekspor Markdown/RIS, daftar jurnal.
- **Berkas** (`js/files.js`, `js/classify.js`, `js/folders.js`): lembar konfirmasi sebelum menyimpan, tampilan Pintar dan Pohon folder, pindah/ganti nama/hapus/folder baru, "Rapikan otomatis", unggah besar bertahap untuk rekaman. Indeks berkunci id berkas Drive, jadi Berta bebas menata ulang di Drive.
- **Akun** (`js/akun.js`, `apps-script/Code.gs` API v3): masuk dengan Google (ID token diverifikasi server, email harus terdaftar, sesi HMAC 30 hari); passcode hanya cadangan.
- **Kata kunci-ku** (Aku): kata yang Berta tambahkan memengaruhi skor peluang, bacaan, pencarian cepat, dan ditulis ke `99 Sistem/kata-kunci.json` untuk scout.

## Sudah diuji
Node: analyser (11 kasus), classifier (21 kasus), logika sesi Code.gs (dengan Utilities tiruan), kontras warna. Browser tanpa kepala (390 px dan 1280 px, terang + malam) dengan server Drive tiruan: semua halaman tanpa galat dan tanpa gulir menyamping; unggah catatan lapangan → lembar konfirmasi → tersimpan di `03 Data Lapangan/Orang Rimba/Catatan Lapangan` → muncul di pohon folder; pemutar pelajaran; adegan lukisan dan gelembung. Bentuk respons OpenAlex dicek dengan satu permintaan nyata.

## BELUM diuji (buktikan, jangan diasumsikan)
- Apps Script asli, login Google asli, unggah bertahap asli (`Content-Range` lewat UrlFetchApp).
- Semua feed robot: tidak bisa diambil dari ruang kerja. Hanya feed HASTAC yang terlihat ada; sisanya tebakan dan beberapa hampir pasti gagal. Baca `data/opportunities.json` → `report` setelah run pertama, matikan yang gagal dengan `"off": true` di `config/sources.json`.
- Font Google dan pustaka CDN (pdf.js, mammoth) di perangkat nyata; pemutar audio; PDF hasil pindai.
- `tests/drive.test.mjs` butuh `DRIVE_URL` tiruan di config dan gagal di pohon repo apa adanya.

## Data awal (riset 15 Nov 2026, rincian di docs/catatan-riset-awal.md)
`data/agent-radar.json`: 11 peluang. `data/funders.json`: 38 skema, 20 terverifikasi dari laman resmi, 18 `verified: null` ("cek laman resmi"). Catatan penting: Australia Awards Indonesia tercatat untuk S2, bukan PhD; kuota LPDP kecil untuk sosial-humaniora; hari itu tidak ada lowongan PhD antropologi terbuka di UvA/AISSR.

## Keputusan
- "UVA" dibaca sebagai Universiteit van Amsterdam (Berta pernah jadi asisten riset proyek doktoral UvA).
- Foto Mata Jitu tidak masuk repo publik; dimuat dari Drive setelah login. Paletnya diturunkan dari foto itu.
- Berkas ada di Drive Ejak dan Ejak bisa membukanya; aplikasi mengatakannya terus terang kepada Berta.
- Lelucon politik menyasar kebijakan dan kekuasaan, tanpa kutipan karangan.

## Jebakan
Sama dengan Cornelieur: jangan unggah zip-nya; jangan tambah workflow kedua; jangan "Re-run jobs" pada run lama; skrip Apps Script perlu "New version" setiap berubah; jangan ganti nama kunci penyimpanan, id pelajaran, id peluang.

## 2026-11-15 · v1.1 · Rimba digambar ulang dengan geometri
- Beranda tidak lagi memakai gambar lukisan. `js/rimba-geo.js` menggambar ulang Multispesies seluruhnya dengan kurva dan rumus di satu kanvas: 21 satwa, pohon, bunga, langit, air terjun, kolam; semuanya bergerak dan bereaksi saat disentuh.
- `js/scene.js` kini hanya mengurus lapisan di atasnya (titik sentuh, gelembung, semprotan gajah, kunang-kunang, suara). Koordinat titik sentuh disesuaikan, rasio lukisan 3:4.
- `assets/rimba.webp` tetap ada sebagai cadangan bila kanvas gagal.
- Belum diuji di ponsel sungguhan; di peramban uji tanpa kartu grafis ±40 bingkai/detik.

## 2026-11-22 · v1.2 · Cenderawasih hitam, bukan ular
- Makhluk hitam di samping wajah ternyata **cenderawasih hitam berekor panjang**, bukan rambut yang menjadi ular (koreksi dari Ejak). Lapisan `rambut-ular` di `js/rimba-geo.js` diganti `cenderawasih-hitam`.
- Paruh sabit melengkung menyentuh bibir; perisai dada berkilau biru-hijau; kepala sesekali menengadah dan berkedip.
- Sayap: 15 bulu terbang + 9 bulu penutup, tiap helai diputar sendiri. Bernapas pelan, tiap ±11 detik sayap terangkat dan bergetar (pamer), dan saat disentuh mengembang lebar lalu mengepak.
- Ekor: dua bulu panjang berpalang putih. Teksturnya dilukis lurus sekali lalu tiap bingkai dipotong 40 ruas dan ditekuk mengikuti gelombang, jadi bulu mengalir seperti pita. Saat disentuh ekor mencambuk.
- Titik sentuh baru di kanvas: `cenderahitam` (hanya reaksi gerak, tidak membuka fitur).

## 2026-12-03 · v1.3 · Kanvas: lemari artifak Claude
- Halaman baru `#/kanvas` (`js/kanvas.js`, `js/kanvas-data.js`, `css/kanvas.css`), menu "Kanvas" 🗺 di sidebar dan tab bar.
- Semua artifak Claude milik Berta di atas kanvas bertitik: zona (Sokola / Riset & tulisan / Meja coret-coret) → folder bertab berwarna → kartu artifak (ketuk = buka di claude.ai). Ada pencarian, saring jenis (Dokumen/Desain/Slides), tampilan Kanvas atau Daftar.
- Tata ulang: seret kartu ke folder lain (komputer) atau ketuk ⋯ (HP); ＋ Folder per zona; ✎ untuk ubah/hapus folder (hanya kalau kosong). Perubahan ditulis balik ke Drive.
- **Data TIDAK di repo**: `99 Sistem/artifak.json` di Drive (judul artifak memuat nama orang). Dimuat setelah login, dicadangkan di `localStorage` `fromodyssey.artifak` (kunci baru). Skema: `{version, updated, zones[{id,name,hint}], folders[{id,zone,name,emoji,color,blurb}], items[{id,title,type,url,updated,folder,note}]}`; `color` salah satu token palet (toska, lumut, oker, rafflesia, tanah, zaitun, kolam, batu).
- Memperbarui daftar: Claude menjalankan `list_artifacts`, menambahkan artifak baru ke folder yang cocok (memakai DAFTAR ISI Catetan), dan menimpa `artifak.json` di Drive. Jangan mengubah folder yang sudah Berta pindahkan.
- Kolom kanvas dibagi oleh JS (`balance()`), bukan CSS multi-kolom: di Chrome, multi-kolom + transform memotong folder.
- Diuji: `tests/kanvas.test.mjs` (17 kasus); browser tanpa kepala 390/1280 px, terang + malam, dengan server Drive tiruan: tanpa gulir menyamping, pindah lewat ⋯ dan seret tersimpan ke Drive tiruan, folder baru, pencarian, keadaan belum login. `artifak.json` awal dibuat Claude lewat konektor Google Drive langsung di `99 Sistem/`. Ini aman: `ROOT_ID` mengarah ke folder di shared drive Sokola (bisa dibuka Berta dan Ejak), dan skrip membaca berdasarkan path, bukan pembuat berkas (konteks dari Berta, lihat README "Di mana folder Drive-nya"). Masih perlu dibuktikan sekali di app asli setelah login.

## 2026-12-03 · v1.4 · Asisten pojok: Dedek Ngunguk & Kakak Cegu
- Dua boneka (Ngunguk milik Ejak, Cegu milik Berta) jadi asisten kecil di pojok kanan bawah, di semua halaman kecuali pemutar pelajaran dan mode baca. Bergantian tiap kali aplikasi dibuka; tombol kecil di sampingnya memanggil yang satunya; tombol ‹ menyembunyikannya (muncul lagi lewat tab di tepi kanan). Pilihan disimpan di `fromodyssey.asisten` (kunci baru).
- Menyapa saat aplikasi dibuka (sesuai jam), lalu satu "kail": tenggat ≤7 hari, peluang teratas atau jumlah peluang baru, ajakan mengunggah berkas, pelajaran berikutnya, bacaan hari ini (OpenAlex), fakta antropologi, atau lelucon. Disentuh: melompat + kalimat baru. Masuk ke Peluang/Berkas/Baca/Belajar/Aku: satu kiat per halaman per sesi. Diam 3 menit: tidur.
- Kecil saat diam (72×84 px di HP, 104×120 di laptop), membesar saat bicara. 60 fps hanya saat bergerak/bicara, 24–30 fps saat tenang, berhenti saat tab tersembunyi.
- Model **tanpa berkas 3D**: dibangun dari persamaan di peramban (`lib/ngunguk-cegu/`, pustaka mandiri: desain karakter, geometry nodes, perender WebGL sendiri tanpa three.js, rig berkepribadian, kalimat). Ngunguk ±3,4 ribu segitiga di HP. Rincian: `lib/ngunguk-cegu/README.md`; halaman uji `lib/ngunguk-cegu/viewer.html`.
- Dimuat belakangan (`requestIdleCallback`) lewat `import()`; kalau gagal, aplikasi tetap jalan. Tanpa WebGL: emoji.
- Diuji di peramban tanpa kepala (WebGL perangkat lunak), 390 px dan 1280 px, terang + malam: tanpa galat, tanpa gulir menyamping; tukar, sentuh, "Apa lagi?", sembunyikan. Belum diuji di HP sungguhan (fps, baterai).

## 2026-12-03 · v1.5 · Beranda jadi halaman masuk; Ngunguk & Cegu satu sumber dengan Pawon
- **Beranda** (`js/scene.js`, `css/scene.css` ditulis ulang): lukisan hampir layar penuh di atas latar lukisan yang dikaburkan, tanpa titik sentuh, gelembung, semprotan, burung atau suara. Dua mode: **Cat air** (lukisan asli Ejak, `assets/rimba.webp`, bawaan setiap kali dibuka) dan **Animasi** (`js/rimba-geo.js`); di mode animasi tombol ↻ menghidupkan semua satwa (satwa tetap bereaksi saat disentuh). Panah ⌄ turun ke rangkuman hari ini (`#home-isi`); kartu lelucon dihapus (lelucon sekarang dari asisten).
- **Asisten keluar dari lukisan:** adegan menyediakan `.rimba-panggung` (kanan bawah lukisan) dan mengumumkannya lewat event `fromodyssey:panggung`; `js/asisten.js` pindah ke sana dan muncul naik dari tepi lukisan, juga setiap ganti mode atau tukar karakter. Di beranda mereka diam (tidak menyapa); sapaan muncul saat Berta masuk ke halaman lain, atau kalau ia menyentuh mereka. Kalau lukisan digulir keluar layar, asisten kembali ke pojok.
- **`lib/ngunguk-cegu/` sekarang salinan**: sumber tunggalnya di repo Pawon (`public/characters/ngunguk-cegu/`, alur di `design/models/ngunguk-cegu/PROCESS.md`). Jangan edit di sini; salin ulang dengan `node tools/characters/release.mjs --sync …` dari Pawon. Versi pustaka di `lib/ngunguk-cegu/manifest.json` (1.0.0). Baru: `glb.js` (memuat model kualitas tinggi tanpa three.js), `{call}` di kalimat.
- Diuji di peramban tanpa kepala 390 dan 1280 px: tanpa galat, tanpa gulir menyamping; ganti mode, ↻, sentuh asisten di lukisan, gulir keluar, pindah ke Peluang (sapaan muncul).

## 2026-12-03 · v1.5.1 · Asisten menyapa sejak awal; satu klik = satu gelembung
- Ngunguk/Cegu menyapa Berta langsung saat aplikasi dibuka, juga di beranda (gelembung di atas mereka di dalam lukisan).
- Klik pada karakter: satu gelembung berisi reaksi singkat ("Hihi, geli!") + satu kalimat baru, lalu **diam di situ** sampai klik berikutnya (tidak ada pesan kedua otomatis). Klik beruntun hanya menampilkan yang terakhir. Gelembung menutup sendiri setelah 60 detik tanpa disentuh (dulu 22).
- Perubahan ini milik aplikasi (`js/asisten.js`), bukan pustaka karakter: tidak perlu lewat Pawon.

## 2026-12-04 · v1.6 · Ngunguk & Cegu jadi teman belajar
- Di pemutar pelajaran (`#/lesson/…`) asisten tidak lagi disembunyikan: ia menjadi **teman belajar**, seperti burung hantu Duolingo atau tokoh garis di Belajar Bahasa Laboya. Menyapa saat pelajaran dimulai, bereaksi tiap jawaban (benar: sorak, kadang cukup gerak tanpa kata; meleset: geleng kepala dan kalimat yang menenangkan), merayakan tiap tiga jawaban benar beruntun, diam menemani saat refleksi, dan menari saat pelajaran selesai (100%: gerak khusus).
- `js/learn.js` mengirim event `fromodyssey:pelajaran` `{kind: l_start|l_right|l_streak|l_wrong|l_reflect|l_done|l_perfect, title, n, score}`; `js/asisten.js` (`coachSay`) menampilkannya sebagai gelembung pendek tanpa tombol yang menutup sendiri (3,6 detik; 7 detik untuk mulai/selesai). Di pelajaran tidak ada sapaan biasa atau kiat halaman. CSS: `.asisten.coach`.
- Pustaka karakter naik ke **1.1.0** (dari Pawon): gerak baru `cheer`, `shake`, `clap`, `dance` (`MOVES` di `rig.js`, tidak dipilih acak) dan kalimat mengajar `teach` di `lines.js` untuk kedua suara. Salinan disinkronkan dengan alat rilis; jangan diedit di sini.
- Diuji di peramban tanpa kepala 390 dan 1280 px dengan WebGL perangkat lunak: satu pelajaran dimainkan sampai selesai, tanpa galat, tanpa gulir menyamping. Belum diuji di HP sungguhan (fps saat reaksi beruntun).

## 2026-12-04 · v1.6.1 · Perayaan layar penuh; protokol mengajar dari pustaka
- Atas permintaan Ejak, animasi teman belajar terlalu kecil. Sekarang: jawaban benar = **pop** (asisten membesar sebentar di pojok, ±1,1 detik); tiga benar beruntun, pelajaran selesai, dan 100% = **panggung** (asisten mengambil seluruh layar, HP dan laptop, menari dengan hujan konfeti selama 2,6–3,4 detik, lalu kembali kecil). Ketuk untuk menutup lebih cepat. Meleset tidak pernah dibesarkan. Pengguna yang memilih gerak dikurangi hanya mendapat pop, tanpa konfeti.
- Aturan kapan bicara, gerak apa, ukuran (`small`, `pop`, `stage`) dan lamanya sekarang dari pustaka karakter **1.2.0** (`lib/ngunguk-cegu/coach.js`, `coachBeat`), sumbernya di Pawon, supaya aplikasi lain atau karakter baru memakai aturan yang sama. Di sini hanya penempatan: `grow()` di `js/asisten.js`, `.asisten.pop` / `.asisten.stage` / `.as-confetti` di `css/asisten.css`.
- Diuji di peramban tanpa kepala 390 dan 1280 px: panggung muncul lalu kembali ke pojok, tanpa galat, tanpa gulir menyamping.

## 2026-12-05 · v1.7 · Bisa dipasang sebagai aplikasi (PWA), tetap di GitHub Pages
- **Apa:** `manifest.webmanifest` (nama, warna, ikon daun di `assets/ikon/`) + `sw.js` (service worker) + tag iOS di `index.html`. Di Aku ada kartu baru **Pasang sebagai aplikasi**: tombol pasang (Chrome/Edge/Android) atau langkah iPhone (Safari → Bagikan → Tambah ke Layar Utama). Keputusan Ejak: tidak pindah ke Cloudflare.
- **Cara cache:** berkas aplikasi sendiri (halaman, kode, gaya, gambar, `data/*.json`) = *network first* dengan batas 4 detik, jadi pembaruan tetap tiba saat dibuka berikutnya dan halaman yang pernah dibuka tetap jalan tanpa internet. Pustaka jsDelivr dan Google Fonts (versi terkunci) = *cache first*. Apps Script, login Google, OpenAlex, permintaan POST dan Range tidak disentuh. Berkas > 12 MB tidak disimpan.
- **Diuji:** Chrome tanpa kepala 390 px dan 1280 px: service worker aktif dan mengendalikan halaman, manifest terbaca (3 ikon), tanpa galat halaman, tanpa gulir menyamping; luring (cache HTTP dimatikan) Belajar dan Aku tetap terbuka. Tes analyze, classify, kontras lulus.
- **Belum diuji:** iPhone asli; login Google (GIS) di dalam aplikasi terpasang di iOS. Kalau tombol Google tidak bisa selesai di sana, pakai Safari biasa atau "Sambungan manual".
- **Jebakan:** di iPhone aplikasi terpasang punya penyimpanan sendiri (terpisah dari Safari): masuk sekali lagi di dalamnya, kemajuan kembali dari Drive. Untuk membatalkan, jangan hanya hapus `sw.js`: ganti dengan `sw.js` kecil yang membatalkan pendaftarannya sendiri, karena ponsel yang sudah memasangnya menyimpan service worker lama.
