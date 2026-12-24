"""Daftar Koleksi: 50 ikan dan 50 buah, urut dari yang paling umum dan sederhana ke yang paling langka dan indah.

Tiap baris: id | nama | nama latin | asal | endemik (E) atau asli tetapi juga tumbuh di negara lain (A) | status IUCN atau - | potongan | hadap | catatan
  potongan = nama berkas hasil guntingan (potong.py); sumber dan kredit fotonya di sumber.json
  hadap    = R kalau ikannya sudah menghadap kanan, L kalau perlu dibalik (semua ikan disimpan menghadap kanan)
Jangan mengganti id: nama berkas gambarnya memakai id itu. Urutannya boleh diubah.
Status hanya diisi kalau sudah dicek (FishBase / Wikipedia yang mengutip Daftar Merah IUCN, 24 Des 2026); yang belum dicek diberi -.
"""
IKAN = """
wader-jawa | Wader Jawa | Rasbora aprotaenia | Sungai-sungai Jawa bagian barat | E | - | aprotaenia | L | Kecil, keperakan, dan suka beramai-ramai di air yang mengalir.
seluang-kalbar | Seluang ekor titik | Rasbora kalbarensis | Kalimantan Barat | E | - | kalbar | L | Tandanya satu titik hitam di pangkal ekor.
opudi | Opudi | Telmatherina opudi | Danau Matano, Sulawesi Selatan | E | - | opudi | L | Hidup hanya di satu danau: Matano, salah satu danau terdalam di dunia.
padi-jawa | Ikan padi Jawa | Oryzias hubbsi | Jawa | E | - | hubbsi | L | Badannya begitu bening sampai tulangnya kelihatan.
opudi-bonti | Opudi Bonti | Telmatherina bonti | Danau-danau Malili, Sulawesi Selatan | E | - | bonti | R | Punya garis perak lurus di sepanjang badannya.
gobi-hitam | Gobi hitam | Mugilogobius hitam | Danau Towuti, Sulawesi Selatan | E | - | hitam | L | Nama latinnya memang memakai kata Indonesia: hitam.
padi-poso-hitam | Ikan padi Poso | Oryzias nigrimas | Danau Poso, Sulawesi Tengah | E | NT | nigrimas | L | Jantannya bisa menggelap sampai hampir hitam.
julung-ebrardt | Julung-julung Ebrardt | Nomorhamphus ebrardtii | Sulawesi Tenggara | E | - | ebrard | L | Rahang bawahnya lebih panjang daripada rahang atas.
julung-cokelat | Julung-julung cokelat | Nomorhamphus versicolor | Sulawesi | E | - | nversi | R | Anaknya lahir hidup, bukan menetas dari telur di luar.
cupang-jawa | Cupang Jawa | Betta picta | Jawa | E | NT | picta | L | Bapaknya mengerami telur di dalam mulut.
padi-matano | Ikan padi Matano | Oryzias matanensis | Danau-danau Malili, Sulawesi Selatan | E | NT | matanensis | L | Badannya zaitun dengan totol gelap di sisi.
padi-moncong | Ikan padi moncong | Oryzias orthognathus | Danau Poso, Sulawesi Tengah | E | - | orthognathus | R | Mulutnya menghadap ke atas, pas untuk makan di permukaan.
opudi-garis | Paraterina garis | Paratherina striata | Danau-danau Malili, Sulawesi Selatan | E | - | striata | L | Ramping, biru keperakan, dan berenang cepat.
tominanga-emas | Tominanga emas | Tominanga aurea | Danau-danau Malili, Sulawesi Selatan | E | - | aurea | R | Kilaunya paling jelas saat kena sinar dari samping.
julung-kolonodale | Julung-julung Kolonodale | Nomorhamphus kolonodalensis | Kolonodale, Sulawesi Tengah | E | - | nkolono | L | Siripnya kuning seperti daun muda.
julung-towuti | Julung-julung Towuti | Nomorhamphus towoetii | Danau Towuti, Sulawesi Selatan | E | - | towoetii | R | Paruhnya lurus dan tajam seperti jarum.
julung-moncong | Julung-julung moncong panjang | Nomorhamphus megarrhamphus | Danau Towuti, Sulawesi Selatan | E | - | megarr | R | Paruhnya paling panjang di antara saudara-saudaranya.
padi-awan | Ikan padi kelabu | Oryzias nebulosus | Danau Poso, Sulawesi Tengah | E | - | nebulosus | R | Nebulosus artinya berawan, seperti corak badannya.
pelangi-fredericki | Pelangi Sorong | Melanotaenia fredericki | Sorong, Papua Barat Daya | E | - | frederi | R | Kerabat ikan pelangi yang badannya langsing.
cupang-enisae | Cupang Kapuas | Betta enisae | Kapuas, Kalimantan Barat | E | - | enisae | R | Pinggir siripnya biru kehijauan.
wader-garis | Wader garis | Desmopuntius trifasciatus | Kalimantan Barat | E | - | trifas | L | Garis-garis gelapnya memanjang dari kepala ke ekor.
botia | Botia | Chromobotia macracanthus | Sungai-sungai Sumatra dan Kalimantan | E | LC | botia | R | Badut sungai yang dikenal di seluruh dunia, dan rumah liarnya hanya di sini.
opudi-antoniae | Opudi Antonia | Telmatherina antoniae | Danau Matano, Sulawesi Selatan | E | NT | antoniae | L | Jantannya ada yang kuning dan ada yang biru.
opudi-sarasin | Opudi Sarasin | Telmatherina sarasinorum | Danau Matano, Sulawesi Selatan | E | - | tsaras | L | Sering mengikuti ikan lain yang sedang bertelur.
tominanga-merah | Tominanga ekor merah | Tominanga sanguicauda | Danau-danau Malili, Sulawesi Selatan | E | NT | sangui | R | Sanguicauda artinya berekor darah.
gobi-kuning | Gobi kuning Towuti | Mugilogobius rexi | Danau-danau Malili, Sulawesi Selatan | E | - | rexi | L | Seluruh badannya kuning seperti kunyit.
gobi-sirip-kuning | Gobi sirip kuning | Glossogobius flavipinnis | Danau Towuti, Sulawesi Selatan | E | - | flavip | L | Badannya gelap, sirip punggungnya kuning menyala.
cupang-edith | Cupang Edith | Betta edithae | Kalimantan dan Sumatra | E | - | edithae | R | Sisiknya bertabur titik biru muda.
buntingi | Buntingi | Adrianichthys oophorus | Danau Poso, Sulawesi Tengah | E | - | oophorus | R | Induknya berenang sambil membawa telur di bawah perut.
buntingi-besar | Buntingi besar | Adrianichthys poptae | Danau Poso, Sulawesi Tengah | E | EN | xpoptae | L | Dulu banyak ditangkap warga Poso, sekarang sulit ditemukan.
harlequin-emas | Seluang pijar | Trigonostigma hengeli | Sumatra dan Kalimantan | E | - | hengeli | R | Ada nyala jingga di atas tanda hitamnya.
pelangi-ifaten | Pelangi Tami | Glossolepis pseudoincisus | Papua | E | - | pseudoinc | R | Biru dan berkilau, sepupu ikan pelangi merah dari Sentani.
cokelat-pedang | Gurami cokelat lurus | Sphaerichthys selatanensis | Kalimantan bagian selatan | E | - | selatan3 | L | Belang putihnya seperti garis kapur di air hitam rawa gambut.
parosphromenus-bintan | Cupang likoris Bintan | Parosphromenus bintan | Kepulauan Riau dan Bangka | E | - | bintan | L | Mungil, dari rawa gambut yang airnya sewarna teh.
pelangi-kamaka | Pelangi Kamaka | Melanotaenia kamaka | Danau Kamaka, Papua | E | LC | kamaka | R | Seluruh rumahnya satu danau kecil di Papua.
julung-merah | Julung-julung sirip merah | Nomorhamphus liemi | Pegunungan Maros, Sulawesi Selatan | E | NT | liemi | L | Jantannya punya janggut hitam yang melengkung.
cupang-pangkalanbun | Cupang Pangkalan Bun | Betta uberis | Kalimantan | E | - | uberis | L | Merah gelap dengan goresan hijau di siripnya.
cupang-albi | Cupang tepi putih | Betta albimarginata | Kalimantan bagian timur laut | E | - | albim1 | L | Siripnya hitam dengan tepi putih yang rapi.
beseng | Beseng-beseng | Marosatherina ladigesi | Bantimurung, Maros, Sulawesi Selatan | E | VU | xladig | L | Sirip panjangnya seperti pita, dari kampung kupu-kupu Bantimurung.
gurami-vaillant | Gurami moncong Kapuas | Sphaerichthys vaillanti | Kapuas, Kalimantan Barat | E | - | xvaillanti | R | Betinanya justru lebih berwarna daripada jantannya.
pelangi-bleher | Pelangi Bleher | Chilatherina bleheri | Papua | E | - | bleheri | L | Separuh badannya seperti dicelup warna jingga.
seluang-nyamuk | Seluang nyamuk | Boraras brigittae | Kalimantan Selatan | E | DD | brigittae1 | R | Panjangnya kira-kira dua sentimeter, merahnya paling berani.
cupang-toba | Cupang Toba | Betta rubra | Sumatra bagian utara | E | EN | rubra | L | Belang merah bata, lama hilang dari catatan sebelum ditemukan lagi.
pelangi-lakamora | Pelangi Lakamora | Melanotaenia lakamora | Danau Lakamora, Papua | E | EN | lakamora | R | Belang emas dan hitamnya hanya ada di sekitar satu danau.
pelangi-neon | Pelangi neon | Melanotaenia praecox | Sungai Mamberamo, Papua | E | LC | xprae | L | Biru menyala dengan bingkai jingga.
padi-neon | Ikan padi neon | Oryzias woworae | Pulau Muna, Sulawesi Tenggara | E | EN | xwoworae | R | Ditemukan di mata air Muna, dan baru dinamai tahun 2010.
cupang-bangka | Cupang merah Bangka | Betta burdigala | Pulau Bangka | E | CR | burdigala | L | Merah anggur, dari sisa rawa gambut di Bangka.
pelangi-merah | Pelangi merah Sentani | Glossolepis incisa | Danau Sentani, Papua | E | EN | xincisa | R | Jantan dewasanya merah penuh, dan rumahnya cuma Danau Sentani.
pelangi-grime | Pelangi Grime | Glossolepis dorityi | Lembah Grime, Papua | E | CR | dorityi | R | Hanya diketahui dari dua danau kecil di Lembah Grime.
pelangi-boeseman | Pelangi Boeseman | Melanotaenia boesemani | Danau Ayamaru, Papua Barat Daya | E | EN | xboese | L | Kepalanya biru malam, ekornya matahari terbenam.
"""

BUAH = """
duku | Duku | Lansium domesticum | Sumatra, Jawa, Kalimantan, dan negeri tetangga | A | - | c_duku | R | Kulitnya tipis, isinya bening dan manis.
salak | Salak | Salacca zalacca | Sumatra bagian selatan dan Jawa bagian barat daya | E | - | b_salak3 | R | Bersisik seperti ular, dan aslinya memang dari sini.
wuluh | Belimbing wuluh | Averrhoa bilimbi | Sulawesi dan Maluku | E | - | b_wuluh | R | Asam segar, sahabat sayur asem dan sambal.
kweni | Kweni | Mangifera odorata | Sumatra, Jawa, Kalimantan, dan negeri tetangga | A | - | c_kweni2 | R | Wanginya sampai duluan sebelum buahnya.
rambutan | Rambutan | Nephelium lappaceum | Sumatra, Kalimantan, dan negeri tetangga | A | - | c_rambut4 | R | Namanya dari kata rambut.
cempedak | Cempedak | Artocarpus integer | Sumatra, Kalimantan, dan negeri tetangga | A | - | c_cemp | R | Sepupu nangka yang wanginya lebih tajam.
belimbing | Belimbing | Averrhoa carambola | Jawa sampai Maluku | E | - | c_belim2 | R | Diiris melintang jadi bintang.
durian | Durian | Durio zibethinus | Sumatra, Kalimantan, dan negeri tetangga | A | - | c_durian | R | Jatuh sendiri kalau sudah matang.
matoa | Matoa | Pometia pinnata | Papua, Maluku, dan negeri tetangga | A | - | c_matoa | R | Rasanya seperti rambutan bertemu kelengkeng.
kecapi | Kecapi | Sandoricum koetjape | Nusantara dan Asia Tenggara | A | - | c_kecapi | R | Bijinya diisap, daging putihnya seperti kapas.
jambu-bol | Jambu bol | Syzygium malaccense | Nusantara dan Asia Tenggara | A | - | c_jbol | R | Kulitnya merah mengilap, dagingnya putih empuk.
manggis | Manggis | Garcinia mangostana | Nusantara dan Semenanjung Malaya | A | - | c_mang3 | R | Jumlah kelopak di bawahnya sama dengan jumlah isinya.
pala | Pala | Myristica fragrans | Kepulauan Banda, Maluku | E | - | b_pala2 | R | Buah kecil dari Banda yang pernah membuat kapal-kapal menyeberangi dunia.
cengkeh | Cengkeh | Syzygium aromaticum | Maluku | E | - | b_cengkeh3 | R | Yang kita pakai di dapur adalah kuncup bunganya, dipetik sebelum mekar.
gandaria | Gandaria | Bouea macrophylla | Sumatra, Jawa, Ambon, dan negeri tetangga | A | - | c_ganda | R | Kerabat mangga sebesar bola pingpong.
kluwek | Kluwek | Pangium edule | Nusantara dan Asia Tenggara | A | - | c_kluwek | R | Bijinya beracun kalau mentah; sesudah diperam baru jadi bumbu rawon.
menteng | Menteng | Baccaurea racemosa | Jawa, Sumatra, Kalimantan, dan negeri tetangga | A | - | c_menteng2 | R | Nama kawasan Menteng di Jakarta diambil dari pohon ini.
lobi-lobi | Lobi-lobi | Flacourtia inermis | Nusantara dan Asia Tenggara | A | - | c_lobi | R | Merah cantik, tetapi asamnya bikin mata terpejam.
bambangan | Bambangan | Mangifera pajang | Kalimantan | A | - | c_pajang | R | Mangga hutan besar yang kulitnya dikupas seperti pisang.
kepel | Kepel | Stelechocarpus burahol | Jawa dan negeri tetangga | A | - | c_kepel2 | R | Buah kesayangan putri keraton, tumbuh langsung di batang pohon.
mahkota-dewa | Mahkota dewa | Phaleria macrocarpa | Papua dan sekitarnya | A | - | c_dewa | R | Cantik untuk dipandang; bijinya beracun.
lai | Lai | Durio kutejensis | Kalimantan | A | - | c_lai | R | Durian berdaging jingga yang wanginya lembut.
beri-jingga | Beri hutan jingga | Rubus sumatranus | Sumatra, Jawa, dan Asia | A | - | c_rsum | R | Beri liar di pinggir jalan setapak gunung.
mentigi | Cantigi | Vaccinium varingiifolium | Puncak-puncak gunung di Nusantara | A | - | c_mentigi | R | Teman pendaki di sekitar kawah, kerabat blueberry.
rose-kandis | Kandis | Garcinia forbesii | Kalimantan, Sumatra, dan sekitarnya | A | - | c_kandis | R | Kerabat manggis yang merah dan asam.
belimbing-hutan | Belimbing hutan | Baccaurea angulata | Kalimantan | A | - | c_angu | R | Sudutnya seperti belimbing, padahal kerabat menteng.
parijoto | Parijoto | Medinilla speciosa | Lereng-lereng gunung di Nusantara | A | - | c_pari | R | Buah Gunung Muria, sering dicari ibu yang sedang mengandung.
buah-merah | Buah merah | Pandanus conoideus | Papua, Maluku, dan Papua Nugini | A | - | c_merah | R | Pandan raksasa yang minyak merahnya jadi masakan di Pegunungan Tengah.
cupak | Cupak | Baccaurea dulcis | Sumatra dan Jawa bagian barat | E | - | b_bdulcis | R | Dulcis artinya manis.
ara-padang | Ara Padang | Ficus padana | Sumatra, Jawa, dan Bali | E | - | b_padana3 | R | Buah ara yang disukai burung dan kelelawar.
ara-sulawesi | Ara Minahasa | Ficus celebensis | Minahasa, Sulawesi Utara | E | - | b_celeb | R | Daunnya sempit menjuntai seperti pohon willow.
pandan-maluku | Pandan benston | Pandanus benstoneoides | Maluku | E | - | b_pbens | R | Buahnya berserabut rapat seperti sabut kelapa.
mangga-lalijiwa | Mangga lalijiwa | Mangifera lalijiwa | Sumatra, Jawa, Bali, dan Sulawesi | E | - | b_lali | R | Lali jiwa: saking enaknya sampai lupa diri.
eboni | Eboni | Diospyros celebica | Sulawesi | E | VU | b_eboni | R | Kayunya hitam dan mahal, karena itu pohonnya makin jarang.
ranti-gunung | Ranti gunung | Solanum alpinum | Pegunungan Jawa sampai Nusa Tenggara | E | - | b_solanum | R | Bergantung seperti anting hijau tua.
pandan-beguin | Pandan Beguin | Pandanus beguinii | Maluku | E | - | b_pbeg3 | R | Permukaannya seperti sarang lebah kecil.
beri-emas | Beri daun emas | Rubus chrysophyllus | Pegunungan Sumatra sampai Nusa Tenggara | E | - | b_rubus2 | R | Chrysophyllus artinya berdaun emas; berinya merah.
dengen | Dengen | Dillenia serrata | Sulawesi | E | - | b_dserrata | R | Buah asam kuning yang jadi bumbu di Luwu.
simpur-sulawesi | Simpur Sulawesi | Dillenia celebica | Sulawesi | E | - | b_dceleb | R | Kelopaknya membuka seperti jeruk yang dikupas.
pinang-jawa | Pinang Jawa | Pinanga javana | Pegunungan Jawa | E | - | b_pjavana | R | Untaian merah dan kuning di hutan gunung.
pinang-yaki | Pinang yaki | Areca vestiaria | Sulawesi dan Maluku | E | - | b_areca | R | Yaki adalah sebutan monyet hitam Sulawesi, tetangganya di hutan.
honje-hitam | Honje hitam | Etlingera hemisphaerica | Sumatra dan Jawa | E | - | b_etling3 | R | Kerabat kecombrang yang warnanya hampir hitam.
honje-matahari | Honje matahari | Etlingera solaris | Sumatra dan Jawa | E | - | b_psarmin | R | Solaris: buahnya menyebar seperti sinar matahari.
pala-merah | Pala hutan merah | Horsfieldia parviflora | Sulawesi dan Maluku | E | - | b_hors | R | Begitu terbelah, bijinya terbungkus merah menyala.
pandan-rambat | Pandan rambat Maluku | Freycinetia backeri | Maluku | E | - | b_backeri | R | Pandan yang memanjat pohon, buahnya merah kembar.
keladi-sulawesi | Keladi Sulawesi | Alocasia balgooyi | Sulawesi | E | - | b_balgooyi | R | Bijinya seperti manik koral; jangan dimakan.
kapulaga-merah | Kapulaga hutan merah | Amomum apiculatum | Sumatra | E | - | b_amomum | R | Seperti mahkota merah yang tumbuh dari lantai hutan.
kasturi | Kasturi | Mangifera casturi | Kalimantan Selatan | E | EW | c_kasturi2 | R | Mangga kecil dari Banjar yang tersisa di kebun warga, sudah hilang dari hutan.
bangkai-jawa | Bunga bangkai Jawa | Amorphophallus decus-silvae | Jawa bagian barat | E | - | b_decus2 | R | Decus silvae artinya perhiasan hutan.
bunga-bangkai | Bunga bangkai raksasa | Amorphophallus titanum | Sumatra bagian barat | E | EN | b_titan | R | Bunganya terkenal; buahnya yang merah ini jarang dilihat orang.
"""
