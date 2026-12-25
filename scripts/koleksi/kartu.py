"""Kartu kedua tiap jenis di Koleksi (sejak 1.43), dan satu makalah untuk tiap kartu.

    buah   kartu pertama buahnya (ceritanya di cerita.py), kartu kedua pohonnya
    ikan   kartu pertama ikannya (ceritanya di cerita.py), kartu kedua danau, sungai, atau rawanya

Aturannya sama dengan cerita.py: isinya hanya dari sumber yang ditautkan, yang sedikit dikatakan sedikit, dan kartu kedua tidak mengulang kartu pertama.
Kalau fotonya bukan tempat atau tanaman itu persis, tulisannya mengatakannya.
Makalah: satu untuk tiap kartu, yang isinya paling dekat; di antara yang sama dekatnya, yang paling sering dirujuk. Kalimatnya menurut abstrak makalahnya.
Kalau abstraknya tidak tersedia, kalimatnya tidak lebih dari judulnya. Kalau makalahnya tentang kerabatnya, katakan "kerabatnya" atau "marganya".

    python3 scripts/koleksi/kartu.py            memeriksa semuanya lalu menulis js/koleksi-kartu.js (diunduh hanya saat sebuah kartu dibuka)
    python3 scripts/koleksi/kartu.py --ambil    mengambil ulang judul, penulis, dan jumlah rujukan dari Crossref ke makalah.json (lalu perbarui KUTIPAN)

Foto kartu kedua dan kreditnya: foto_rumah.tsv dan foto_rumah.py.
"""
import html, json, os, re, sys, time, urllib.parse, urllib.request
from PIL import Image
from foto_rumah import alamat, baca

SINI = os.path.dirname(os.path.abspath(__file__))
AKAR = os.path.dirname(os.path.dirname(SINI))
KUTIPAN = 'Crossref, Des 2026'
LISENSI = re.compile(r'^(CC0|Domain publik|CC BY(-NC)?(-SA)?( \d\.\d)?( IGO)?)$')

UTP, WI, WE, PRO, GN, MB = 'Useful Tropical Plants', 'Wikipedia', 'Wikipedia (bahasa Inggris)', 'PROSEA (Pl@ntUse)', 'Good News From Indonesia', 'Mongabay'
utp = lambda n: 'https://tropical.theferns.info/viewtropical.php?id=' + n.replace(' ', '+')
we = lambda n: 'https://en.wikipedia.org/wiki/' + n
pro = lambda n: f'https://uses.plantnet-project.org/en/{n}'

# ---------- ikan: (makalah, isinya, tempat hidupnya[, tambahan kalimat untuk ikan ini saja]) ----------
IKAN = {
'wader-jawa': ('10.3109/19401736.2015.1022749', 'Membaca seluruh DNA mitokondria wader Jawa dan kerabatnya, Rasbora lateristriata: keduanya sangat dekat.', 'halimun'),
'seluang-kalbar': ('10.1111/j.1463-6409.2009.00409.x', 'Pohon kekerabatan Rasbora, marga ikan ini.', 'kalbar'),
'opudi': ('10.1007/s10682-009-9332-2', 'Bentuk badan opudi dan kerabat-kerabatnya yang bersirip runcing di Danau Matano, dan cara mereka membagi makanan dan tempat.', 'matano'),
'padi-jawa': ('10.1007/s00412-007-0110-z', 'Pada ikan ini betinanya yang membawa dua kromosom kelamin berbeda (ZW). Kerabat dekatnya, Oryzias dancena, memakai XY.', 'halimun', 'Ikan ini tercatat di air tawar perbukitan Jawa; Halimun contoh rumah seperti itu.'),
'opudi-bonti': ('10.1098/rspb.2006.3558', 'Ikan danau dan ikan sungai di Malili sering kawin silang, dan percampuran itu mungkin ikut melahirkan ragam jenisnya.', 'larona'),
'gobi-hitam': ('10.3391/ai.2012.7.4.009', 'Masuknya ikan louhan ke Danau Matano, dengan daftar semua ikan pendatang di danau-danau Malili.', 'towuti'),
'padi-poso-hitam': ('10.1111/evo.13821', 'Tiga ikan padi Danau Poso kemungkinan memisah menjadi jenis yang berbeda di danau yang sama.', 'poso'),
'julung-ebrardt': ('10.1111/j.1096-3642.2001.tb00690.x', 'Penataan ulang dua marga julung-julung yang melahirkan, Dermogenys dan Nomorhamphus.', 'moramo'),
'julung-cokelat': ('10.1093/sysbio/syt007', 'Kekerabatan julung-julung Asia Tenggara mengikuti sungai-sungai purba yang bersambung dan terputus saat iklim berubah.', 'lindu'),
'cupang-jawa': ('10.1111/j.0014-3820.2004.tb00413.x', 'Bagaimana kebiasaan mengulum telur dan membuat sarang busa berganti-ganti muncul di antara cupang.', 'bogor'),
'padi-matano': ('10.1016/j.ympev.2015.07.024', 'Semua ikan padi Sulawesi turun dari satu leluhur, yang menyeberang laut dari Asia sekitar 20 juta tahun lalu.', 'matano'),
'padi-moncong': ('10.1111/j.1096-3642.2008.00417.x', 'Ulasan besar tentang kekerabatan dan penamaan ikan padi.', 'poso'),
'opudi-garis': ('10.1186/1471-2148-14-94', 'Menaksir umur keluarga ikan ini di danau-danau Malili; di Matano jenisnya bercabang cepat dalam sejuta tahun terakhir.', 'towuti'),
'tominanga-emas': ('10.1007/s10641-006-0037-x', 'Membandingkan cara kawin ikan-ikan sekeluarga di danau-danau Malili.', 'towuti', 'Ikan ini juga tercatat di Danau Mahalona, tetangganya.'),
'julung-kolonodale': ('10.1002/(sici)1097-4687(199712)234:3<295::aid-jmor7>3.0.co;2-8', 'Bagaimana julung-julung mengandung anaknya: penelitinya menemukan lima cara yang berbeda.', 'kolonodale'),
'julung-towuti': ('10.1002/jmor.1052250305', 'Memeriksa jantan 19 jenis julung-julung yang melahirkan: semuanya mengemas sperma dalam berkas, dengan lima bentuk berbeda.', 'towuti'),
'julung-moncong': ('10.15578/bawal.1.5.2007.177-181', 'Tentang ikan ini sendiri, yang di Towuti disebut dui-dui: ditangkap dengan bagan sampai mengkhawatirkan.', 'towuti'),
'padi-awan': ('10.1007/s10228-003-0187-1', 'Tulisan yang pertama kali memberi nama jenis ini.', 'poso'),
'pelangi-fredericki': ('10.56942/ifs.v1i1.35', 'Membandingkan ikan ini dari Sungai Hutan Lindung dan Sungai Malasaum di Sorong: badannya hampir sama.', 'sorong'),
'cupang-enisae': ('10.11646/zootaxa.2165.1.5', 'Memberi nama Betta midas, kerabatnya dari Kapuas bagian hilir.', 'kapuas'),
'wader-garis': ('10.1111/zsc.12442', 'Pohon kekerabatan Puntius dan kerabat-kerabatnya, kelompok besar tempat ikan ini berada.', 'sentarum'),
'botia': ('10.1051/alr/2012008', 'Cara memijahkan botia Sumatra dan Kalimantan di kolam, dengan bantuan hormon.', 'batanghari'),
'opudi-antoniae': ('10.1111/j.1558-5646.2008.00447.x', 'Tiga bentuk opudi bersirip bulat di Matano tampaknya sedang memisah menjadi jenis sendiri di danau yang sama.', 'matano'),
'opudi-sarasin': ('10.1098/rspb.2008.0283', 'Jantannya punya lima warna. Yang biru dan yang kuning paling berhasil kawin di tempat mereka paling mencolok.', 'matano'),
'tominanga-merah': ('10.1186/1471-2148-14-94', 'Menaksir umur keluarga ikan ini di danau-danau Malili; di Matano jenisnya bercabang cepat dalam sejuta tahun terakhir.', 'towuti'),
'gobi-kuning': ('10.18195/issn.0313-122x.62.2001.001-233', 'Ulasan lengkap marga gobi ini, Mugilogobius.', 'towuti'),
'gobi-sirip-kuning': ('10.1007/s44353-026-00101-2', 'Memastikan lewat bentuk badan dan DNA bahwa ikan ini jenis tersendiri. Baru terbit tahun 2026.', 'towuti'),
'cupang-edith': ('10.33019/joaa.v9i1.5371', 'Mengukur ikan ini di Bangka Tengah dan Bangka Selatan, tempat ia belum pernah dicatat secara ilmiah.', 'sekonyer', 'Ini contoh sungai rawa Kalimantan; ikan ini tercatat di banyak sungai lain, sampai Bangka dan Bintan.'),
'buntingi': ('10.1186/s12862-021-01791-z', 'Betina ikan padi yang membawa telurnya punya lekuk di perut dan sirip perut yang lebih panjang dan tebal; jantannya tidak.', 'poso'),
'buntingi-besar': ('10.1111/jeb.14223', 'Di DNA-nya ada jejak garis keturunan yang sudah punah, yang dulu kawin silang dengan leluhurnya.', 'poso'),
'harlequin-emas': ('10.3390/ani11123520', 'Percobaan makanan akuarium: pada ikan ini makanan alami yang dikeringkan justru merusak hatinya.', 'berbak', 'Ikan ini tercatat di anak-anak Sungai Batang Hari, yang bermuara tak jauh dari sini.'),
'pelangi-ifaten': ('10.1016/j.ympev.2012.12.019', 'Pohon kekerabatan hampir semua ikan pelangi Australia dan Papua, dan hampir 20 jenis yang belum bernama.', 'tami'),
'cokelat-pedang': ('10.1007/s10641-024-01530-5', 'Pada kerabatnya, Sphaerichthys osphromenoides, yang mengulum telur ternyata jantannya; selama ini jantan dan betinanya tertukar. Jenis ini sendiri belum diperiksa.', 'sebangau', 'Ikan ini dikenal dari rawa seperti ini di sekitar Banjarmasin dan Sampit.'),
'parosphromenus-bintan': ('10.11646/zootaxa.5060.1.3', 'Memberi nama kerabat barunya di Bangka, Parosphromenus juelinae: ekornya serupa, warna siripnya berbeda.', 'bangka', 'Ikan ini juga ada di Bintan.'),
'pelangi-kamaka': ('10.1371/journal.pone.0040627', 'DNA ikan pelangi Papua: di antara 15 jenis di Kepala Burung ada hampir 30 garis keturunan, masing-masing hanya di satu danau atau satu daerah aliran sungai.', 'triton'),
'julung-merah': ('10.47191/ijcsrr/v7-i10-22', 'DNA ikan ini dari Sigi, Sulawesi Tengah, tempat ia disebut angculung.', 'maros'),
'cupang-pangkalanbun': ('10.1088/1755-1315/1267/1/012066', 'DNA ikan ini dan cupang merah Bangka begitu mirip sampai penelitinya menduga keduanya satu jenis, dan meminta penelitian lanjutan.', 'sekonyer', 'Ikan ini tercatat di rawa di antara Sungai Arut dan Sungai Kumai, tak jauh dari sini.'),
'cupang-albi': ('10.1111/jfb.70318', 'Apa yang bisa dipelajari tentang cara ikan ini berkembang biak dari video YouTube para penghobi.', 'sebuku'),
'beseng': ('10.32491/jii.v20i2.523', 'Perkembangbiakan beseng di Sungai Pattunuang dan Batu Puteh; penelitinya meminta penangkapan dibatasi di musim bertelur.', 'maros'),
'gurami-vaillant': ('10.1080/10635150500541664', 'Pohon kekerabatan ikan berlabirin, keluarga besar gurami dan cupang.', 'kapuas'),
'pelangi-bleher': ('10.1016/j.ympev.2012.12.019', 'Pohon kekerabatan hampir semua ikan pelangi Australia dan Papua, dan hampir 20 jenis yang belum bernama.', 'mamberamo'),
'seluang-nyamuk': ('10.1111/jfb.15572', 'Pada kerabatnya, Boraras maculatus di Semenanjung Malaysia, ada empat garis keturunan yang terpisah; rawa gambutnya perlu dijaga satu per satu.', 'sebangau', 'Ikan ini hidup di rawa seperti ini, dari sekitar Banjarmasin sampai Sukamara.'),
'cupang-toba': ('10.47853/fas.2024.e21', 'Membiakkan ikan ini di laboratorium.', 'singkil'),
'pelangi-lakamora': ('10.1371/journal.pone.0040627', 'DNA ikan pelangi Papua. Ikan ini dan pelangi Kamaka masih bercampur, tanda keduanya kerabat dekat.', 'triton'),
'pelangi-neon': ('10.1017/s096719941300018x', 'Mengikuti perkembangan telurnya: pada 28 derajat ia menetas sekitar lima hari sesudah dibuahi.', 'mamberamo'),
'padi-neon': ('10.1038/s41467-021-21697-0', 'Menemukan gen di balik sirip dada merah jantannya, csf1. Bagi ikan pemangsa, jantan yang tidak merah justru lebih menarik.', 'muna'),
'cupang-bangka': ('10.1088/1755-1315/1267/1/012066', 'DNA ikan ini dan cupang Pangkalan Bun begitu mirip sampai penelitinya menduga keduanya satu jenis, dan meminta penelitian lanjutan.', 'bangka'),
'pelangi-merah': ('10.53846/goediss-4078', 'Disertasi tentang kehidupan ikan ini dan pengaruh kegiatan manusia di Danau Sentani.', 'sentani'),
'pelangi-grime': ('10.1016/j.ympev.2012.12.019', 'Pohon kekerabatan hampir semua ikan pelangi Australia dan Papua, dan hampir 20 jenis yang belum bernama.', 'grime', 'Ikan ini pertama kali ditemukan di Danau Nenggwambu, di daerah yang sama.'),
'pelangi-boeseman': ('10.1177/194008291500800315', 'Membandingkan DNA ikan ternak dan ikan danaunya: masalah peternak bukan perkawinan sedarah, lebih mungkin cara merawat atau mutu airnya.', 'ayamaru'),
}

# ---------- tempat hidup ikan: (judul, tulisan, (sumber, alamat, …), makalah, isinya) ----------
TEMPAT = {
'matano': ('Danau Matano', 'Danau terdalam di Indonesia, 590 meter, nomor sebelas di dunia. Permukaannya hanya 382 meter di atas laut, jadi dasarnya ada di bawah permukaan laut. Umurnya sekitar satu sampai dua juta tahun.', (WE, we('Lake_Matano')), '10.4319/lo.2008.53.1.0319', 'Kimia air Danau Matano: lapisan dalamnya tanpa oksigen, dan di atasnya unsur hara sangat sedikit.'),
'towuti': ('Danau Towuti', 'Danau terluas di Sulawesi, 561 kilometer persegi, paling dalam 203 meter. Selain ikan, ada udang, kepiting, dan siput yang hanya hidup di sini.', (WE, we('Lake_Towuti')), '10.5194/sd-21-29-2016', 'Mengebor dasar danau sampai 175 meter untuk membaca iklim dan kehidupan purba; lima danau Malili termasuk yang tertua di Asia Tenggara.'),
'larona': ('Sungai Larona', 'Air Danau Matano, Mahalona, dan Towuti keluar lewat Sungai Larona. Dalam 22 kilometer terakhir ia turun lebih dari 300 meter, kebanyakan lewat ngarai curam, dan sejak 1979 bendungan mengatur alirannya. Foto ini dari tahun 1930, sebelum bendungan.', ('International Water Power', 'https://waterpowermagazine.com/?p=104'), '10.1093/icb/icr101', 'Mengapa danau-danau Malili, yang saling bersambung, jadi tempat belajar lahirnya jenis-jenis baru.'),
'poso': ('Danau Poso', 'Luasnya 323 kilometer persegi, dalamnya sampai 450 meter, 485 meter di atas laut. Airnya keluar di Tentena lewat Sungai Poso. Sebelas jenis ikan hanya ada di sini; semuanya sangat terancam, dan beberapa mungkin sudah punah.', (WE, we('Lake_Poso')), '10.3391/ai.2022.17.1.05', 'Jenis ikan pendatang di Danau Poso kini lebih banyak daripada ikan aslinya.'),
'lindu': ('Danau Lindu', 'Danau Lindu ada di ketinggian sekitar 1.000 meter, luasnya hampir 35 kilometer persegi. Airnya keluar lewat Sungai Rawa ke Sungai Gumbasa, lalu Sungai Palu. Desa-desa di tepinya wilayah masyarakat adat Lindu. Ikan ini sendiri dari sungai perbukitan di utaranya.', (WI, 'https://id.wikipedia.org/wiki/Danau_Lindu'), '10.1163/22134379-90003841', 'Nelayan dan pedagang ikan Bugis di Danau Lindu, dan kekerabatan serta utang yang mengikat mereka.'),
'moramo': ('Air Terjun Moramo', 'Airnya turun sekitar 100 meter lewat tujuh tingkat besar dan enam puluh tingkat kecil yang menampung air, di hutan Tanjung Peropa. Orang setempat bercerita bidadari turun mandi di sini. Ini salah satu aliran di jazirah tenggara, wilayah ikan ini.', (WI, 'https://id.wikipedia.org/wiki/Air_Terjun_Moramo'), '10.56099/ophiolite.v4i2.28854', 'Batuan di sekitar air terjun ini: travertin, stalaktit, dan pilar di gua kapur.'),
'kolonodale': ('Kolonodale', 'Kolonodale ada di tepi Teluk Tomori. Di dekatnya Cagar Alam Morowali, 209.400 hektare, dengan hutan rawa dan hutan bambu. Ikan ini tinggal di sungai kecil di bukitnya, bukan di teluk.', (WI, 'https://id.wikipedia.org/wiki/Cagar_Alam_Morowali'), '10.17730/humo.59.4.k75r633wv3l03537', 'Apakah perburuan tradisional orang Wana di Cagar Alam Morowali bisa terus berlanjut.'),
'maros': ('Karst Maros', 'Karst ini disebut yang terluas kedua di dunia: 43.750 hektare dengan 286 gua, 33 di antaranya gua prasejarah. Wallace mencatat 256 jenis kupu-kupu di sekitar Bantimurung.', (WE, we('Bantimurung%E2%80%93Bulusaraung_National_Park')), '10.3390/d13080392', 'Gua-gua Towakkalak, yang paling kaya hewan khusus gua di Asia Tenggara; karst di luar taman terancam penambangan batu.'),
'muna': ('Mata air Muna', 'Contoh pertamanya diambil dari lubuk biru sedalam tiga sampai empat meter di depan mulut mata air: tenang, dasarnya pasir, lumpur, dan serasah, delapan puluh persen dinaungi tajuk. Foto ini pemandian lain di pulau yang sama.', ('Parenti & Hadiaty 2010, Smithsonian', 'https://repository.si.edu/bitstream/handle/10088/9776/vz_Parenti_and_Hadiaty_2010.pdf'), '10.22459/ta48.11.2018.06', 'Cap tangan dan gambar perahu di gua-gua karst Pulau Muna.'),
'halimun': ('Gunung Halimun', 'Puncaknya sampai 1.929 meter dan sering tertutup kabut. Halimun dan Salak dihubungkan koridor hutan 11 kilometer. Sekitar 5.300 orang masyarakat Kasepuhan tinggal di bagian selatannya.', (WE, we('Mount_Halimun_Salak_National_Park')), '10.29244/haj.6.2.43', 'Mendata ikan di Sungai Citalahab sendiri, termasuk Rasbora.'),
'bogor': ('Sungai-sungai Bogor', 'Bogor dijuluki Kota Hujan: di beberapa bagian hujannya lebih dari 3.500 milimeter setahun, dan di musim kemarau pun sering turun. Ciliwung dan Cisadane mengapit pusat kotanya.', (WE, we('Bogor')), '10.4308/hjb.26.1.35', 'Tepi Ciliwung yang masih alami punya lebih banyak jenis tumbuhan daripada yang sudah dibangun.'),
'kalbar': ('Sungai Utik', 'Hutan adat Dayak Iban Sungai Utik tercatat 9.452,5 hektare dan diatur hukum adat: kayu hanya boleh diambil untuk membangun atau memperbaiki rumah. Kata orang di sana, air itu darah mereka. Ikan ini tidak dicatat persis di sini; sungainya contoh sungai hutan Kalimantan Barat.', (MB, 'https://news.mongabay.com/2015/10/the-indigenous-community-whose-forest-is-their-supermarket/'), '10.13057/biodiv/d220342', 'Tumbuhan pewarna alami para penenun Dayak Iban di Sungai Utik, dari hutan adat mereka.'),
'kapuas': ('Sungai Kapuas', 'Sungai terpanjang di Kalimantan, 1.143 kilometer, dari Pegunungan Müller sampai delta berawa di Laut Cina Selatan. Sekitar 300 jenis ikan tercatat di daerah alirannya.', (WE, we('Kapuas_River')), '10.1080/14728028.2018.1446849', 'Orang Kapuas Hulu yang mengubah cara hidupnya dan kembali ke sungai.'),
'sentarum': ('Danau Sentarum', 'Sekitar dua puluh danau musiman, dengan kira-kira 240 jenis ikan. Hampir 20.000 orang tinggal di kawasan ini, kebanyakan nelayan Melayu. Sejak 1994 ia diakui sebagai lahan basah penting dunia.', (WE, we('Lake_Sentarum_National_Park')), '10.1002/jqs.879', 'Serbuk sari di gambutnya menunjukkan hutan rawa bertahan di sini sekurangnya 40.000 tahun.'),
'batanghari': ('Batang Hari', 'Sungai terpanjang di Sumatra, berhulu di Solok dan bermuara di Jambi. Orang memakainya untuk bepergian, mencari ikan, menambang, dan mandi.', (WE, we('Batang_Hari_River')), '10.15578/bawal.1.1.2006.1-9', 'Mendata ikan Batang Hari: 56 jenis ikan hias dan 76 jenis ikan konsumsi.'),
'sekonyer': ('Sungai Sekonyer', 'Sungai ini mengalir di Taman Nasional Tanjung Puting, 416.040 hektare, yang punya hutan rawa gambut dan terkenal karena orangutannya; Camp Leakey berdiri di sana sejak 1971. Sekitar 65 persen hutan primernya sudah rusak.', (WE, we('Tanjung_Puting')), '10.26418/jhl.v8i1.39389', 'Tempat hidup buaya senyulong di Sungai Sekonyer: telurnya ditaruh di bawah pohon berbanir dan ditutup serasah.'),
'sebangau': ('Rawa Sebangau', 'Sungai Sebangau airnya hitam, mengalir lewat hutan di atas gambut setebal 10 sampai 12 meter. Tahun 2003 diperkirakan ada 6.910 orangutan di sini, terbanyak di dunia.', (WE, we('Sabangau_National_Park')), '10.19189/map.2017.omb.313', 'Lima belas bulan mendata ikan rawa gambut Sebangau: 55 jenis. Sesudah kebakaran 2015 airnya makin asam dan tangkapannya turun.'),
'berbak': ('Rawa Berbak', 'Sungainya sampai 20 meter dalamnya dan berair gambut yang asam. Hutan rawa gambut dengan jenis palem terbanyak ini rumah harimau sumatra dan tapir. Kebakaran 1994 dan 1997 menghanguskan sekitar 12.000 hektare di tengahnya.', (WE, we('Berbak_National_Park')), '10.12688/f1000research.13996.2', 'Merekam suara burung di hutan rawa dan di semak bekas terbakar: hutan primernya menyimpan dua kali lebih banyak jenis yang perlu dilindungi.'),
'bangka': ('Rawa Bangka', 'Hutan Pelawan di Namang luasnya 260 hektare: hutan rawa dengan pohon pelawan yang batangnya merah. Di tempat lain di pulau ini banyak lahan berubah jadi lubang tambang timah berisi air.', (GN, 'https://ceritakawan.goodnewsfromindonesia.id/nasional/hutan-pelawan-surga-di-tengah-bangka', WE, we('Bangka_Island')), '10.14710/jil.16.1.49-57', 'Kearifan lokal masyarakat yang menjaga Hutan Pelawan.'),
'singkil': ('Rawa Singkil', 'Rawa gambut Singkil yang terbesar dari tiga yang tersisa di pantai barat Sumatra, dengan kepadatan orangutan yang termasuk tertinggi pernah dicatat. Hutannya dibuka, dibakar, dan dikeringkan untuk sawit. Foto rawanya belum kami temukan; ini danau hutan di dataran tinggi Dairi.', (MB, 'https://news.mongabay.com/2026/09/singkil-peat-swamp-the-embattled-orangutan-capital-of-the-world/'), '10.13170/depik.11.1.22863', 'Mutu air Rawa Singkil di bagian yang dipakai warga.'),
'sebuku': ('Sungai Sebuku', 'Sungai Sebuku panjangnya 170 kilometer, dari perbatasan Sabah sampai Laut Sulawesi. Foto ini Sungai Sembakung, sungai besar di dekatnya.', (WE, we('Sebuku_River')), '10.1088/1755-1315/919/1/012021', 'Mendata ikan di Sungai Sembakung: 55 jenis.'),
'sorong': ('Kali Klademak', 'Kali Klademak dangkal, 20 sampai 50 sentimeter, arusnya sedang, pH-nya sekitar 6,5, dasarnya kerikil, pasir, dan lumpur. Hampir tidak ada tumbuhan air; lobster air tawar bersembunyi di tepinya.', ('ZooKeys, 2018', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6030201'), '10.3897/zookeys.769.26095', 'Memberi nama lobster air tawar yang hanya ada di kali ini, Cherax mosessalossa, dari nama anak pemandu mereka.'),
'triton': ('Teluk Triton', 'Seluruh daerah ini karst: punggung kapur berhutan yang sejajar, sampai 1.640 meter, dengan sungai jernih penuh tumbuhan air di antaranya. Laut di Teluk Triton termasuk yang paling kaya jenis di dunia. Danau ikan ini ada di dekatnya.', ('Royal Botanic Gardens, Kew', 'https://tipas.kew.org/core/factsheets/kaimana.pdf'), '10.24832/papua.v12i2.292', 'Gambar cadas merah dan kuning di tebing sekitar Danau Kamaka, dan aturan tak tertulis warga yang menjaganya.'),
'tami': ('Sungai Tami', 'Danau Sentani mengalir ke sungai ini, lalu ke Samudra Pasifik dekat perbatasan Papua Nugini. Di hulunya orang berbahasa Awyi dan Taikat, di pesisirnya Sko dan Wutung. Foto ini dari ekspedisi tahun 1903.', (WE, we('Tami_River'), 'Wikipedia, Danau Sentani', we('Lake_Sentani')), '10.1007/bf00005028', 'Tentang kerabatnya, ikan pelangi Glossolepis di danau-danau dataran banjir Sungai Sepik.'),
'mamberamo': ('Sungai Mamberamo', 'Mamberamo terbentuk dari Sungai Tariku dan Taritatu, lebarnya 175 sampai 800 meter. Di tepinya ada hutan rawa, hutan tepi danau yang tergenang musiman, dan hutan sagu, dan buaya banyak di sini.', (WE, we('Mamberamo_River')), '10.3767/000651910x526889', 'Hutan di sekitar Kwerba, kaki Pegunungan Foja di Mamberamo.'),
'sentani': ('Danau Sentani', 'Luasnya 104 kilometer persegi, paling dalam 52 meter. Banyak orang Sentani tinggal di pulau dan tepinya. Dulu ada ikan gergaji sampai tiga meter yang sering muncul dalam seni Sentani; sejak 1970-an ia tampaknya hilang. Kini 13 dari 34 jenis ikannya pendatang.', (WE, we('Lake_Sentani')), '10.14203/oldi.2017.v2i2.92', 'Mendata tumbuhan air dan tumbuhan tepi Danau Sentani.'),
'grime': ('Lembah Grime', 'Kali Biru di Kampung Berap, Nimbokrang, airnya biru kehijauan dan jernih sampai ke dasar, sampai lima meter dalamnya. Tempat ini dikelola keluarga Masse, pemilik tanah ulayatnya.', (GN, 'https://www.goodnewsfromindonesia.id/2025/01/02/terkesima-dengan-pendar-jernihnya-air-di-kali-biru-genyem-papua', WE, we('Grime_River')), '10.31957/jap.v1i2.1668', 'OPRA, gerakan perempuan adat Namblong di Lembah Grime yang memperjuangkan tanah dan hak perempuan.'),
'ayamaru': ('Danau Ayamaru', 'Danau Ayamaru sebenarnya tiga danau: Jow, Semitu, dan Yate. Airnya biru jernih dan basa, dan ada lubang menuju gua bawah air. Orang di sekitarnya disebut Ra ro Maru, orang danau, bagian dari orang Maybrat. Foto danaunya belum kami temukan; ini Kali Sembra di Teminabuan.', (WE, we('Ayamaru_Lakes')), '10.22135/sje.2021.6.1.1-7', 'Mendata ikan dan mutu air Danau Ayamaru: 15 jenis; ikan pendatang dan karamba perlu diatur.'),
}

# ---------- buah: ((makalah buahnya, isinya), (nama kartu kedua, judul, tulisan, (sumber, alamat, …)), (makalah tanamannya, isinya)) ----------
P, L, S, R, T = 'Pohonnya', 'Palemnya', 'Semaknya', 'Rumpunnya', 'Tanamannya'
BUAH = {
'duku': (('10.1093/jpp/rgac057', 'Merangkum penelitian dari 1967 sampai 2022 tentang duku dalam pengobatan dan kandungan kimianya.'),
  (P, 'Pohon duku', 'Di hutan hujan pohonnya 10 sampai 30 meter, batangnya beralur dengan banir yang curam; di kebun biasanya hanya 5 sampai 10. Pohon sambungan sudah berbuah pada umur lima atau enam tahun. Di Jawa kulit buahnya yang kering dibakar untuk mengusir nyamuk, dan pohonnya dipakai menghutankan lagi perbukitan.', (UTP, utp('Lansium domesticum'))),
  ('10.1006/anbo.2000.1186', 'Membandingkan DNA berbagai tanaman duku untuk melihat siapa berkerabat dekat dengan siapa.')),
'salak': (('10.1016/j.tifs.2019.06.017', 'Ulasan tentang salak: gizinya sebanding dengan mangga, kiwi, dan apel, dan ia kaya antioksidan.'),
  (R, 'Rumpun salak', 'Palem ini tidak punya batang: daunnya yang berduri tegak sampai enam meter dari rimpang yang merayap. Ia suka hutan lembap yang teduh dan tepi sungai, dan bisa terus berbuah 50 tahun atau lebih. Anak daunnya dipakai untuk atap.', (UTP, utp('Salacca zalacca'))),
  ('10.13057/biodiv/d190118', 'Membandingkan daun dan DNA tiga salak Banyumas: Candinegara, Kedung Paruk, dan Kalisube.')),
'wuluh': (('10.1590/s0100-29452001000200045', 'Mengukur belimbing wuluh selama setahun di Recife, Brasil: yang matang paling banyak vitamin C dan paling sedikit asam oksalat.'),
  (P, 'Pohon belimbing wuluh', 'Biasanya cuma dua sampai tiga meter walau bisa sampai 15, dengan tajuk rendah yang jarang. Ia berbuah umur lima atau enam tahun. Buahnya juga dipakai supaya pewarna jingga melekat pada sutra.', (UTP, utp('Averrhoa bilimbi'))),
  ('10.1016/j.jfca.2015.12.004', 'Daunnya mengandung tanin sekitar dua kali lebih banyak daripada buahnya.')),
'kweni': (('10.1002/ffj.2730080305', 'Mencari dari mana wangi buahnya datang: ada 73 senyawa di kweni, berbeda dari mangga yang biasa dijual.'),
  (P, 'Pohon kweni', 'Tajuknya bulat dan daunnya ringan, tingginya 10 sampai 15 meter dengan batang lurus. Sayur atau pisang sering ditanam di bawahnya.', (UTP, utp('Mangifera odorata'))),
  ('10.1046/j.1365-294x.2002.01550.x', 'DNA-nya memastikan dugaan lama: kweni hasil kawin silang mangga dan bacang.')),
'rambutan': (('10.1016/j.tifs.2019.01.018', 'Ulasan tentang gizi dan khasiat rambutan, yang kini juga banyak ditanam di Meksiko.'),
  (P, 'Pohon rambutan', 'Tajuknya terbuka dan melebar. Di hutan tingginya 9 sampai 15 meter, kadang sampai 44, sedangkan yang ditanam biasanya hanya 4 sampai 7. Ia tumbuh di hutan kering sampai rawa dan bisa hidup 60 tahun. Minyak bijinya pernah dipakai untuk lampu dan sabun.', (UTP, utp('Nephelium lappaceum'))),
  ('10.1007/s10722-019-00771-z', 'Membandingkan seratus pohon rambutan di Kerala, India: bentuk dan rasanya sangat beragam.')),
'cempedak': (('10.1007/s41055-025-00186-w', 'Tentang mandai, kulit cempedak yang difermentasi, makanan orang Banjar di Kalimantan Selatan.'),
  (P, 'Pohon cempedak', 'Cepat tumbuh, 10 sampai 24 meter, tajuknya bulat rapat. Bunga betinanya hanya keluar dari tunas di batang dan dahan, sedangkan yang jantan kebanyakan di tepi tajuk. Ia suka daerah tanpa musim kering yang jelas, dan tahan digenangi air rawa yang asam.', (UTP, utp('Artocarpus integer'))),
  ('10.1002/ajb2.1094', 'Cempedak dan bangkong, kerabat liarnya, ternyata dua kelompok yang berbeda; di mana ia mulai ditanam orang masih belum jelas.')),
'belimbing': (('10.1002/fsn3.2135', 'Ulasan manfaat belimbing dan bahayanya: ia juga bisa meracuni ginjal dan saraf, dan batas amannya belum pasti.'),
  (P, 'Pohon belimbing', 'Pohonnya kecil dan banyak cabang, tiga sampai lima meter, dan buahnya bisa tumbuh di batang. Umur sepuluh tahun satu pohon bisa memberi sampai 900 kilogram setahun.', (UTP, utp('Averrhoa carambola'))),
  ('10.1038/s41438-020-0307-3', 'Membaca seluruh genom belimbing untuk memahami asal-usul dan keragamannya.')),
'durian': (('10.1038/ng.3972', 'Membaca genom durian dan menemukan gen yang berkaitan dengan bau belerangnya.'),
  (P, 'Pohon durian', 'Di hutan pohonnya bisa 25 sampai 40 meter, tetapi di kebun biasanya hanya sampai 12. Tajuknya mengerucut dan pangkalnya berbanir. Buah yang terbaik dibiarkan matang di pohonnya.', (UTP, utp('Durio zibethinus'))),
  ('10.1111/btp.12712', 'Di Sulawesi Barat kelelawar penyerbuk utama bunga durian; jasanya ditaksir 117 dolar per hektare tiap musim buah.')),
'matoa': (('10.31603/pharmacy.v7i1.4240', 'Merangkum penelitian tentang matoa sebagai sumber antioksidan; buah dan kulitnya mengandung vitamin C.'),
  (P, 'Pohon matoa', 'Pohon besar yang cepat tumbuh, bisa lebih dari 40 meter, dengan banir tajam setinggi lima meter lebih. Daun mudanya merah. Ia sering di tepi sungai dan hutan rawa, dan getah kulit dalamnya dipakai merapatkan perahu.', (UTP, utp('Pometia pinnata'))),
  ('10.54910/sabrao2023.55.6.8', 'Membandingkan DNA tiga matoa dengan nama setempatnya: hijau (Emme Anokhong), kuning (Emme Khabelaw), dan merah (Emme Bhanggahe).')),
'kecapi': (('10.3923/pjbs.2008.1348.1353', 'Mencari umur petik yang pas di Thailand: makin lama sesudah mekar, makin turun asamnya.'),
  (P, 'Pohon kecapi', 'Sekitar 25 meter, kadang sampai 50. Tajuknya lonjong dan rapat, batangnya sering bengkok atau beralur. Pohonnya ikut menahan dan memperbaiki tanah, dan kulit batangnya dipakai menyamak jaring ikan.', (UTP, utp('Sandoricum koetjape'))),
  ('10.1248/bpb.26.1351', 'Senyawa di kulit batangnya meracuni ikan di laboratorium, dan memperlambat tumor kulit pada tikus.')),
'jambu-bol': (('10.1016/j.lwt.2016.05.013', 'Mengukur zat warna merah dan antioksidan di buah dan daunnya.'),
  (P, 'Pohon jambu bol', 'Tajuknya mengerucut, 5 sampai 20 meter. Bunganya yang merah muda keunguan gugur dalam jumlah besar sampai menutupi tanah. Di Hawaii kayunya yang keras dijadikan balok rumah, mangkuk, dan papan poi.', (UTP, utp('Syzygium malaccense'))),
  ('10.18517/ijaseit.4.2.371', 'Memperbanyak lima jambu bol lokal Pulau Ternate tanpa menanam bijinya.')),
'manggis': (('10.1016/j.fct.2008.07.024', 'Ulasan khasiat manggis: kulit buahnya sudah lama jadi obat di Asia Tenggara, dan yang paling banyak diteliti adalah xantonnya.'),
  (P, 'Pohon manggis', 'Tumbuhnya sangat pelan dan tajuknya seperti piramida. Tingginya bisa 25 meter, walau di kebun biasanya jauh lebih pendek. Ia tumbuh baik kalau dikelilingi pisang yang menahan angin, dan beberapa yang paling lebat buahnya tumbuh di tepi sungai, danau, atau kolam.', (UTP, utp('Garcinia mangostana'))),
  ('10.1038/s41598-022-13706-z', 'Membaca DNA mitokondria manggis Mesta dari Malaysia, yang rasanya lebih manis.')),
'pala': (('10.18343/jipi.25.2.292', 'Membandingkan buah pala Banda dengan pala hutan Ambon, kerabatnya.'),
  (P, 'Pohon pala', 'Pohonnya harum dan tumbuh pelan, 3 sampai 15 meter, tajuknya rapat mengerucut, di tanah rendah vulkanik yang lembap. Ia berbuah umur delapan sampai sepuluh tahun dan bisa dipanen 30 sampai 40 tahun, kadang 70.', (UTP, utp('Myristica fragrans'))),
  ('10.25081/josac.2021.v30.i2.7250', 'Sejarah dan penyebaran pala: dari Maluku, kini ditanam di sekitar 12 negara.')),
'cengkeh': (('10.1016/s2221-1691(14)60215-x', 'Ulasan cengkeh sebagai pengawet makanan dan obat; ia salah satu sumber eugenol yang paling kaya.'),
  (P, 'Pohon cengkeh', 'Pohonnya rapat dan selalu hijau, sekitar 20 meter. Ia bisa hidup lebih dari seratus tahun; yang tertua tercatat 375 tahun, di Indonesia. Bumbunya adalah kuncup bunga yang belum mekar.', (UTP, utp('Syzygium aromaticum'))),
  ('10.4308/hjb.26.4.156', 'Mendata ciri cengkeh hutan, cengkeh liar dari Maluku.')),
'gandaria': (('10.1051/fruits/2015046', 'Membandingkan antioksidan di buah gandaria yang muda dan yang matang.'),
  (P, 'Pohon gandaria', 'Pohonnya bisa 27 meter dengan daun yang sangat rapat. Di hutan dataran rendah ia tinggal di bawah tajuk pohon yang lebih tinggi. Kayu terasnya cokelat gelap bergaris hitam, dan satu pohon pernah memberi 200 kilogram buah.', (UTP, utp('Bouea macrophylla'))),
  ('10.13057/biodiv/d170224', 'Menguji cara membaca keragaman DNA gandaria, buah asli Asia Tenggara yang perlu dilestarikan.')),
'kluwek': (('10.1021/jf981287a', 'Apa yang terjadi pada antioksidan di biji kluwek waktu ia mulai bertunas.'),
  (P, 'Pohon kluwek', 'Tajuknya bisa selebar 50 meter, tingginya biasanya 25, kadang 60. Bunganya yang harum muncul setiap kali daun baru keluar, dan buah pertamanya ditunggu 10 sampai 15 tahun. Orang sering menanamnya di kampung.', (UTP, utp('Pangium edule'))),
  ('10.24259/jhm.v9i2.3039', 'Di Desa Watu Toa, Soppeng, semua bagian pohon ini terpakai: batangnya untuk bangunan, daun mudanya sayur, kulitnya racun ikan.')),
'menteng': (('10.26656/fr.2017.3(6).165', 'Mengukur antioksidan di daging buah menteng, yang di tulisan ini disebut kepundung.'),
  (P, 'Pohon menteng', 'Bisa semak tiga meter atau pohon sedang, tajuknya rapat tak beraturan. Kayunya untuk rumah, perahu, dan mebel, dan pohon semarganya jadi sandaran rotan.', (UTP, utp('Baccaurea racemosa'))),
  ('10.5962/p.295194', 'Tulisan lama tentang marga menteng, Baccaurea, dan kegunaannya.')),
'lobi-lobi': (('10.1063/5.0135756', 'Bentuk dan kandungan buah lobi-lobi di tiap tingkat kematangannya.'),
  (P, 'Pohon lobi-lobi', 'Pohonnya pendek dan rimbun, tajuknya bulat padat, 7,5 sampai 9 meter. Ia suka dataran rendah yang panas dan lembap, dan kabarnya hidup sekitar 20 tahun saja. Yang dirawat baik bisa memberi 170 sampai 262 kilogram buah.', (UTP, utp('Flacourtia inermis'))),
  ('10.1023/b:myco.0000012208.71895.a4', 'Dua jamur yang membuat buah lobi-lobi busuk di Sri Lanka, tempat ia disebut ugurassa.')),
'bambangan': (('10.1016/j.foodchem.2008.07.081', 'Di antara bagian buah yang diuji, inti biji bambangan paling kuat antioksidannya.'),
  (P, 'Pohon bambangan', 'Pohonnya 15 sampai 33 meter, tanpa banir. Di alam ia jarang, lebih sering di kebun, dan tahun 2013 dinilai rentan. Getahnya bisa membuat kulit melepuh.', (UTP, utp('Mangifera pajang'))),
  ('10.17660/actahortic.1993.341.5', 'Tentang mangga-mangga liar dan apa yang bisa mereka sumbangkan bagi kebun mangga.')),
'kepel': (('10.3923/rjmp.2012.180.188', 'Menguji buah kepel sebagai pewangi badan yang dimakan.'),
  (P, 'Pohon kepel', 'Pohonnya tegak, sampai 25 meter, dan buahnya menempel di sepanjang batang. Ia tumbuh pelan di tanah liat yang dalam dan lembap, sering di antara rumpun bambu, tempat pohon lain sulit bersaing.', (UTP, utp('Stelechocarpus burahol'))),
  ('10.13057/biodiv/d260904', 'Memetakan kepel di 16 kabupaten di Jawa: ia masih cukup banyak di Kebumen, Purworejo, Blitar, dan Meru Betiri.')),
'mahkota-dewa': (('10.1186/1472-6882-11-110', 'Menguji kulit, daging, dan biji buahnya di laboratorium: ada antioksidan dan zat antiradang, dan semuanya meracuni sel yang diuji.'),
  (P, 'Pohon mahkota dewa', 'Semak atau pohon kecil sampai 18 meter, dahan mudanya berongga, di hutan sampai 1.000 meter di atas laut. Di Pulau Papua kulit kayunya dijadikan tali untuk tas.', (PRO, pro('Phaleria_macrocarpa_(PROSEA)'))),
  ('10.4103/0973-7847.112853', 'Ulasan tentang tanaman ini, pemakaiannya dalam pengobatan, dan penelitian racunnya.')),
'lai': (('10.1016/j.scienta.2017.03.041', 'Membandingkan aroma beberapa lai dan durian yang ditanam di Indonesia.'),
  (P, 'Pohon lai', 'Banirnya rendah membulat, dan ia sudah bisa berbuah waktu baru setinggi empat atau lima meter. Bunganya keluar di cabang tua. Rumahnya hutan perbukitan sampai 1.300 meter; tahun 2009 ia dinilai rentan.', (UTP, utp('Durio kutejensis'))),
  ('10.13057/biodiv/d180212', 'Membandingkan DNA delapan lai lokal dari Batuah, Kutai Kartanegara, salah satu pusat asal dan ragam lai.')),
'beri-jingga': (('10.1186/s13002-020-0355-7', 'Orang Monpa di Mêdog, Tibet, juga memetiknya dari alam untuk dimakan; mereka menyebutnya ga-bu-dong-tse-gong.'),
  (S, 'Semak beri', 'Batang dan cabangnya penuh bulu panjang, dua sampai empat milimeter, yang ujungnya berkelenjar. Daunnya terbagi lima atau tujuh helai. Bunganya kecil dan putih, mahkotanya cuma sekitar lima milimeter.', ('Flora of Bhutan (eFlora of India)', 'https://efloraofindia.com/efi/rubus-sumatranus/')),
  ('10.1080/23802359.2024.2438277', 'Membaca DNA kloroplas jenis ini; ia disebut calon baik untuk membiakkan beri yang tahan panas.')),
'mentigi': (('10.18502/kls.v3i4.685', 'Meneliti akar, batang, daun, bunga, dan buahnya di Gunung Batok, untuk pelestariannya.'),
  (S, 'Semak cantigi', 'Di Gunung Batok dan Bromo ia menguasai lereng subalpin di antara 1.800 dan 2.000 meter. Batang mudanya merah berbulu halus, batang tuanya cokelat. Nama lainnya di sana manis rejo.', ('KnE Life Sciences', 'https://knepublishing.com/index.php/KnE-Life/article/view/685/2081')),
  ('10.13057/biodiv/d260712', 'Bentuk dan kandungan cantigi di Gunung Lawu, semak subalpin di atas 2.000 meter.')),
'rose-kandis': (('10.4103/japtr.japtr_344_23', 'Menguji sari kulit buah kandis dan mundu: kandungannya, daya antioksidannya, dan pengaruhnya pada enzim elastase.'),
  (P, 'Pohon kandis', 'Di hutan pernah tercatat hampir 18 meter, tetapi yang ditanam jarang lebih dari enam. Batangnya lurus dan sering tersembunyi di balik daun; kulit dalamnya bergetah kuning. Bunganya membuka malam hari dan diserbuki serangga.', (WE, we('Garcinia_forbesii'))),
  ('10.54207/bsmps2000-1998-111l88', 'Mencatat pohon buah ini untuk pertama kali di India.')),
'belimbing-hutan': (('10.1016/j.foodchem.2014.09.122', 'Mengukur antioksidan di tiap bagian buahnya; hasilnya sebanding dengan bluberi yang dijual di toko.'),
  (P, 'Pohon belimbing hutan', 'Pohonnya 6 sampai 21 meter, tajuknya rapat, dan ada yang jantan ada yang betina. Di foto ini buahnya memenuhi batang, dan seseorang memanjat untuk memetiknya.', (UTP, utp('Baccaurea angulata'))),
  ('10.26418/jhl.v11i1.54085', 'Mendata pohon ini di Kebun Raya Sambas: 671 batang per hektare, paling banyak di dataran rendahnya.')),
'parijoto': (('10.3389/fnut.2024.1398809', 'Mencari cara membuat sari parijoto menjadi emulsi sangat halus yang stabil.'),
  (R, 'Rumpun parijoto', 'Semak kecil, rata-rata 45 sampai 60 sentimeter, yang menumpang di pohon lain. Bunganya merah muda dalam tandan menggantung; buahnya merah muda lalu ungu kebiruan. Ia suka hutan pegunungan yang teduh dan lembap.', (WE, we('Medinilla_speciosa'))),
  ('10.24014/jnsi.v8i2.38083', 'Pengetahuan orang lereng Gunung Muria tentang parijoto, dan cara membuat sirupnya.')),
'buah-merah': (('10.1016/j.jfca.2020.103722', 'Meneliti zat warna merahnya: karotenoidnya serupa dengan cabai merah.'),
  (P, 'Pohon buah merah', 'Pohonnya berduri, 3 sampai 10 meter, berdiri di atas akar tunjang. Daunnya seperti pedang, sekitar 170 sentimeter. Ada pohon jantan dan ada pohon betina.', (UTP, utp('Pandanus conoideus'))),
  ('10.13057/biodiv/d130304', 'Mengumpulkan beragam buah merah di Papua: panjang buahnya 21 sampai 71 sentimeter, warnanya merah sampai merah tua.')),
'cupak': (('10.54910/sabrao2024.56.4.7', 'Pohon kekerabatan buah-buah liar semarga cupak di Sumatra Barat.'),
  (P, 'Pohon cupak', 'Tajuknya rapat, dan rumahnya hutan hujan antara 90 dan 700 meter. Di marganya bunga dan buah keluar langsung dari batang. Foto pohon cupak yang boleh dipakai belum kami temukan, jadi ini menteng, kerabat semarganya.', (UTP, utp('Baccaurea dulcis'))),
  ('10.5539/ijb.v6n1p17', 'Ragam bentuk dan sebaran cupak di Jawa Barat.')),
'ara-padang': (('10.1017/s1464793101005760', 'Ulasan sedunia tentang hewan pemakan buah ara, dari lebih dari 75 negara.'),
  (P, 'Pohon ara Padang', 'Cabangnya sedikit, tingginya sampai 13 meter. Ia tumbuh di hutan sekunder dan kebun yang ditinggalkan, sampai 1.500 meter. Serat kulitnya dijadikan tali.', (UTP, utp('Ficus padana'))),
  ('10.1111/j.1365-2699.1996.tb00019.x', 'Bagaimana pohon-pohon ara kembali ke Krakatau sesudah letusan 1883, dibawa burung dan kelelawar.')),
'ara-sulawesi': (('10.1038/33580', 'Mengapa hewan hutan tetap memilih buah ara walau makanan lain berlimpah: mungkin karena kalsiumnya tinggi.'),
  (P, 'Pohon ara Minahasa', 'Daunnya ramping dan kaku, 4 sampai 14 sentimeter, dan buah aranya cuma 0,4 sentimeter, kekuningan saat masak. Soal tingginya sumber kami berbeda: satu menulis lima meter, NParks Singapura menulis sampai 25.', ('NParks Singapura', 'https://www.nparks.gov.sg/florafaunaweb/flora/2/9/2904')),
  ('10.2307/4088909', 'Tentang julang Sulawesi, burung rangkong yang mengikuti pohon-pohon ara yang sedang berbuah.')),
'pandan-maluku': (('10.11646/phytotaxa.112.2.4', 'Tentang Benstonea, marga pandan yang namanya ia pinjam: Benjamin Stone sudah mengelompokkannya dari bentuknya saja, dan DNA kini mendukungnya.'),
  (P, 'Pohon pandan benston', 'Tentang pohonnya sendiri hampir belum ada tulisan terbuka. Yang berlaku untuk marganya: pandan biasanya punya akar tunjang yang kaku, daunnya berpilin dalam tiga baris, dan tiap pohon hanya jantan atau hanya betina.', (PRO, pro('Pandanus_(PROSEA_Fruits_and_nuts)'))),
  ('10.15553/c2015v702a2', 'Mendata pandan di Pulau Halmahera, dengan tiga jenis baru, termasuk yang ini.')),
'mangga-lalijiwa': (('10.1177/1179543317717735', 'Memeriksa lalat buah di mangga lalijiwa dan mangga kasturi, dua mangga asli Indonesia.'),
  (P, 'Pohon mangga lalijiwa', 'Menurut sumber ini pohonnya bisa 40 meter dengan batang 80 sentimeter, jauh lebih besar daripada yang di kebun. Diragukan apakah ia masih hidup liar, karena hutan dataran rendah Jawa hampir habis.', (UTP, utp('Mangifera lalijiwa'))),
  ('10.1007/bf02861039', 'Tulisan lama yang banyak dirujuk tentang asal-usul mangga.')),
'eboni': (('10.1016/j.arabjc.2017.12.033', 'Kandungan kayu eboni dan kegunaannya.'),
  (P, 'Pohon eboni', 'Sampai 40 meter dengan banir setinggi empat meter. Ia berbunga umur lima sampai tujuh tahun, dan anakannya tumbuh sangat pelan. Karena kayunya terlalu banyak diambil, statusnya rentan.', (UTP, utp('Diospyros celebica'))),
  ('10.11598/btb.2017.24.3.562', 'Serbuk sarinya bisa sampai ke pohon yang 166 meter jauhnya, dan bijinya kebanyakan hasil kawin silang antarpohon.')),
'ranti-gunung': (('10.3897/phytokeys.106.21991', 'Ulasan kelompok ranti hitam di luar Amerika: 19 jenis, termasuk ranti gunung.'),
  (T, 'Tanaman ranti gunung', 'Terna berbulu halus dengan bunga ungu berbentuk bintang, di padang rumput tepi hutan antara 1.700 dan 3.100 meter, di Jawa, Bali, dan Lombok. Label herbarium menulis buah mudanya bisa dimakan, tetapi agak pahit. Tingginya belum pernah ditulis, dan penelitinya memperkirakan ia rentan.', ('PhytoKeys, 2018', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6070582')),
  ('10.1163/9789047418689', 'Buku tentang tumbuhan gunung Jawa. Menurut penelitian 2018, gambar Solanum nigrum di dalamnya kemungkinan ranti gunung ini.')),
'pandan-beguin': (('10.1016/j.ympev.2014.11.002', 'Keluarga pandan tampaknya menyebar jauh menyeberangi laut; pada satu kelompoknya karena bijinya bisa hanyut.'),
  (P, 'Pohon pandan Beguin', 'Belum ada tulisan terbuka tentang tanamannya; di foto terlihat daunnya yang lebar di lantai hutan yang gelap. Buah pandan sebenarnya gabungan banyak buah kecil, yang masak jadi kuning, jingga, atau merah.', (PRO, pro('Pandanus_(PROSEA_Fruits_and_nuts)'))),
  ('10.15553/c2015v702a2', 'Mendata pandan di Pulau Halmahera, dengan tiga jenis baru, termasuk yang ini.')),
'beri-emas': (('10.11594/jtls.08.01.13', 'Mengukur gizi beri-beri liar pegunungan di Kebun Raya Cibodas, termasuk jenis ini.'),
  (T, 'Sulur beri daun emas', 'Sulurnya besar sekali: cabangnya bisa sepuluh meter. Ia tumbuh di 1.000 sampai 3.000 meter. Di Sumatra disebut kupi-kupi atau pingat, di Jawa grunggung kepok. Mengebunkannya tidak mudah karena tumbuhnya sulit dikendalikan.', (PRO, pro('Rubus_(PROSEA_Fruits)'))),
  ('10.11594/jtls.07.01.12', 'Memperbanyak jenis ini dan kerabatnya dari potongan kecil di laboratorium.')),
'dengen': (('10.1016/j.focha.2025.101026', 'Pektin dari kulit buah dengen dan minyak ikan dicoba menjadi lapisan pembungkus yang bisa dimakan.'),
  (P, 'Pohon dengen', 'Pohonnya bisa 30 meter dengan batang setebal 70 sentimeter. Rumahnya hutan primer yang rapat di dataran rendah, sampai 180 meter di atas laut. Buah dan kayunya diambil dari hutan, tetapi kadang ia juga ditanam.', (UTP, utp('Dillenia serrata'))),
  ('10.5552/drvind.2025.0185', 'Mengukur kayu dengen dari Luwu Timur: beratnya sedang, menyusut banyak, dan bisa dipakai untuk bangunan dan kayu lapis.')),
'simpur-sulawesi': (('10.2139/ssrn.7238611', 'Meneliti ulang jenis ini; buah dan bijinya yang matang baru kali ini tercatat. Masih naskah awal, belum dinilai peneliti lain.'),
  (P, 'Pohon simpur Sulawesi', 'Sejak diberi nama tahun 1952 ia jarang dikumpulkan dan sering tertukar dengan dengen, kerabat dekatnya. Survei 2024 dan 2025 menemukannya di tempat-tempat baru, dan tanah ultrabasa Sulawesi tampaknya cocok baginya. Penelitinya mengusulkan statusnya turun dari terancam menjadi rentan.', ('SSRN, naskah awal 2026', 'https://doi.org/10.2139/ssrn.7238611')),
  ('10.63357/fornature.v1i2.13', 'Menghitung apa yang sudah ditulis tentang marga simpur, Dillenia, dan mendata jenisnya di Sulawesi.')),
'pinang-jawa': (('10.1046/j.1440-1703.2002.00492.x', 'Tentang kerabatnya di Gunung Halimun, Pinanga coronata: bagaimana palem kecil menata daunnya di tempat teduh.'),
  (L, 'Palem pinang Jawa', 'Selalu tumbuh sendirian, tidak berumpun, batangnya 4 sampai 10 meter dengan sekitar sepuluh daun. Buahnya merah tua lalu hitam. Ia di 800 sampai 1.700 meter, tetapi tidak di punggung gunungnya.', ('Palms 46(4)', 'https://palms.org/wp-content/uploads/2016/05/vol46n4p193-202.pdf')),
  ('10.13057/biodiv/d200314', 'Menghitungnya di lereng selatan Gunung Slamet: 1.023 batang dewasa, sedangkan semainya banyak yang mati, terutama dimakan hewan.')),
'pinang-yaki': (('10.35799/jm.4.1.2015.6903', 'Memisahkan satu flavonoid dari biji pinang yaki.'),
  (L, 'Palem pinang yaki', 'Berumpun, sampai sepuluh meter, di atas akar tunjang. Warnanya paling menyala di antara 600 dan 1.200 meter. Dari kulit daun mudanya orang membuat benang putih halus untuk pakaian, dan di Tondano empulurnya dijadikan tali.', (PRO, 'https://plantuse.plantnet.org/en/Areca_vestiaria_(PROSEA)')),
  ('10.22487/bioceb.v14i2.15265', 'Mencatat tempat tumbuhnya di hutan Ngata Toro, Taman Nasional Lore Lindu: cahayanya, tanahnya, dan pohon tetangganya.')),
'honje-hitam': (('10.24198/ijpst.v10i1.35453', 'Orang Pangandaran membuat minuman segar dari bunganya; penelitian ini menguji sarinya terhadap enzim pemecah gula.'),
  (R, 'Rumpun honje hitam', 'Rumpunnya tiga sampai enam meter. Daun mudanya hijau di atas dan merah tua sampai ungu di bawah. Satu karangan punya 40 sampai 50 bunga yang mekar bergiliran, dan buahnya makanan penting bagi hewan pengerat.', ('NParks Singapura', 'https://nparks.gov.sg/florafaunaweb/flora/4/9/4943')),
  ('10.24114/jbio.v3i3.8108', 'Mencari cara membedakan honje ini dari kecombrang waktu keduanya belum berbunga.')),
'honje-matahari': (('10.14203/reinwardtia.v18i1.3729', 'Tentang kerabat-kerabatnya di Sulawesi, dengan satu jenis baru dari Gunung Gandangdewata.'),
  (R, 'Rumpun honje matahari', 'Batang daunnya tegak sampai lima meter dari rimpang yang gemuk. Bunganya keluar di tangkai pendek sendiri, langsung dari rimpang.', (UTP, utp('Etlingera solaris'))),
  ('10.1007/s00606-004-0126-2', 'Pohon kekerabatan honje dan saudara-saudaranya di keluarga jahe.')),
'pala-merah': (('10.1177/194008291300600503', 'Siapa yang memakan buah keluarga pala di Asia Pasifik: burung besar seperti rangkong dan merpati hutan penyebar bijinya yang utama.'),
  (P, 'Pohon pala hutan merah', 'Fotonya baru daunnya. Pohon semarganya, Horsfieldia, biasanya kecil atau sedang dan tumbuh di hutan hujan dataran rendah.', ('Pensoft', 'https://ab.pensoft.net/article_preview.php?id=1141')),
  ('10.1002/j.1537-2197.1978.tb06091.x', 'Mengurai bentuk bunga kerabat-kerabatnya, marga Horsfieldia.')),
'pandan-rambat': (('10.1086/283970', 'Tentang hewan bertulang belakang yang menyerbuki marga ini, dan mengapa tanaman jantan dan betinanya terpisah.'),
  (T, 'Tanaman pandan rambat', 'Marganya liana berkayu yang memeluk pohon dengan akar udara; beberapa kerabatnya naik sampai 15 meter. Kerabat-kerabatnya diserbuki kalong, kelelawar, tupai, dan burung, dan akarnya dijadikan tali yang kuat.', (PRO, pro('Freycinetia_Gaudich._(PROSEA)'))),
  ('10.3767/blumea.2022.67.02.06', 'Memberi nama kerabat barunya dari Halmahera, Freycinetia halmaherensis.')),
'keladi-sulawesi': (('10.1111/j.1442-1984.2005.00139.x', 'Pada kerabatnya di Okinawa, dua jenis lalat kecil yang sama menyerbuki dua keladi yang berbeda.'),
  (T, 'Tanaman keladi Sulawesi', 'Tanamannya satu sampai tiga meter. Daunnya berbentuk mata panah, 50 sampai 100 sentimeter, di atas tangkai yang hampir sama panjang. Kadang ia juga di hutan rawa dan di lereng.', ('Aroidpedia', 'https://www.aroidpedia.com/journal/alocasia-balgooyi')),
  ('10.1016/j.ympev.2011.12.011', 'Pohon kekerabatan marga keladi ini: kebanyakan penyebarannya bermula di Pulau Kalimantan.')),
'kapulaga-merah': (('10.12705/671.2', 'Menata ulang marga kapulaga, Amomum, menjadi beberapa marga berdasarkan DNA dan bentuknya.'),
  (R, 'Rumpun kapulaga hutan merah', 'Batang daunnya ramping dan melengkung di ujungnya, dengan sampai 19 helai daun hijau cerah yang bergelombang. Satu bongkol punya sampai 60 bunga. Penelitinya menyebutnya Amomum yang aneh sekali: akar tunjangnya mirip marga Hornstedtia, bunganya mirip Etlingera.', ('Edinburgh Journal of Botany', 'https://journals.rbge.org.uk/ejb/article/download/1547/1438')),
  ('10.1017/s0960428614000043', 'Mendata semua kapulaga Amomum di Sumatra: 24 jenis, dua di antaranya baru dinamai.')),
'kasturi': (('10.1038/s41598-021-99381-y', 'DNA-nya menunjukkan kasturi sangat mungkin lahir dari persilangan beberapa jenis mangga.'),
  (P, 'Pohon kasturi', 'Batangnya lurus dan bersih dari cabang sampai 15 meter, setebal 40 sampai 115 sentimeter. Ia suka daerah yang banyak hujan tanpa musim kering. Umur sepuluh tahun ia bisa berbuah teratur, sering dua kali setahun, dan satu bijinya bisa menumbuhkan beberapa anakan.', (UTP, utp('Mangifera casturi'))),
  ('10.13057/biodiv/d250410', 'Pengetahuan orang Banjar tentang kasturi: untuk makanan, kayu bangunan, dan obat.')),
'bangkai-jawa': (('10.1080/15592324.2021.1991712', 'Ulasan bau bunga marga ini: kebanyakan meniru bangkai untuk menipu serangga, dan baunya bisa berbeda-beda di dalam satu jenis.'),
  (T, 'Bunga bangkai Jawa', 'Daunnya cuma satu: tangkainya 2 sampai 3,5 meter, helainya selebar 3 sampai 4 meter. Foto ini dari Lampung; pengamat iNaturalist mengenalinya sebagai jenis ini, padahal sumber kami menulis ia hanya di Jawa Barat. Bisa jadi ini kerabatnya.', ('Aroidpedia', 'https://www.aroidpedia.com/journal/amorphophallus-decus-silvae')),
  ('10.13057/biodiv/d090411', 'Menyerbukinya dengan tangan di Bogor: dengan serbuk sendiri tidak jadi buah, dengan serbuk tanaman lain buahnya banyak.')),
'bunga-bangkai': (('10.1111/j.1438-8677.2008.00147.x', 'Kamera panas menangkap tongkolnya memanas berdenyut sampai 36 derajat, seirama dengan keluarnya bau bangkai.'),
  (T, 'Bunga bangkai saat berdaun', 'Sebagian besar waktunya ia satu daun raksasa yang tampak seperti pohon, daun terbesar di dunia. Tangkainya berbercak putih dan bercabang tiga. Sesudah sekitar delapan bulan daunnya mati, lalu umbinya tidur tiga sampai enam bulan.', ('Royal Botanic Gardens, Kew', 'https://kew.org/read-and-watch/the-giant-pongy-plant-titan-arum')),
  ('10.1007/s10531-022-02366-0', 'Mencari di mana ia masih tumbuh di Sumatra: ancaman utamanya pengambilan dan pembukaan lahan.')),
}

# Yang tertulis kurang rapi di Crossref (huruf besar semua, spasi hilang, tahunnya kosong), dirapikan di sini. Isinya tidak diubah.
RAPIKAN = {
'10.1111/j.0014-3820.2004.tb00413.x': {'judul': 'Evolution of mouthbrooding and life-history correlates in the fighting fish genus Betta'},
'10.1111/j.1558-5646.2008.00447.x': {'judul': 'Adaptive sympatric speciation of polychromatic “roundfin” sailfin silverside fish in Lake Matano (Sulawesi)'},
'10.15578/bawal.1.5.2007.177-181': {'judul': 'Ikan dui dui (Dermogenys megarrhamphus) ikan endemik di Danau Towuti Sulawesi Selatan', 'di': 'Bawal 1(5)', 'tahun': 2007},
'10.15578/bawal.1.1.2006.1-9': {'judul': 'Sumber daya perikanan perairan Sungai Batang Hari Jambi', 'di': 'Bawal 1(1)', 'tahun': 2006},
'10.33019/joaa.v9i1.5371': {'judul': 'Karakterisasi morfologis Betta edithae yang terdapat di Kabupaten Bangka Tengah dan Kabupaten Bangka Selatan'},
'10.26418/jhl.v8i1.39389': {'judul': 'Studi habitat buaya senyulong (Tomistoma schlegelii) di Sungai Sekonyer Taman Nasional Tanjung Puting Kalimantan Tengah', 'di': 'Jurnal Hutan Lestari'},
'10.26418/jhl.v11i1.54085': {'judul': 'Studi habitat dan pola sebaran tumbuhan belimbing darah (Baccaurea angulata) di kawasan Kebun Raya Sambas', 'di': 'Jurnal Hutan Lestari'},
'10.24832/papua.v12i2.292': {'judul': 'Tipologi gambar cadas di kawasan Danau Kamaka dan Esrotnamba, Kaimana'},
'10.1002/(sici)1097-4687(199712)234:3<295::aid-jmor7>3.0.co;2-8': {'judul': 'Viviparity in the halfbeak genera Dermogenys and Nomorhamphus (Teleostei: Hemiramphidae)'},
'10.1002/jmor.1052250305': {'judul': 'Testis morphology and spermatozeugma formation in three genera of viviparous halfbeaks: Nomorhamphus, Dermogenys, and Hemirhamphodon (Teleostei: Hemiramphidae)'},
'10.1111/jfb.15572': {'judul': 'Contrasting genetic and morphological differentiation among geographical lineages of a stenotopic miniature rasborine, Boraras maculatus, in Peninsular Malaysia'},
'10.1007/bf00005028': {'judul': 'Biology of the rainbowfish, Glossolepis multisquamatus (Melanotaeniidae), from the Sepik River floodplains, Papua New Guinea'},
'10.53846/goediss-4078': {'di': 'disertasi, Universitas Göttingen', 'tahun': 2013},
'10.56942/ifs.v1i1.35': {'judul': 'Analisis karakter morfologi dan morfoanatomi (gonad) ikan rainbow Sorong Melanotaenia fredericki berdasarkan tekanan ekologi habitat Sungai Hutan Lindung dan Sungai Malasaum', 'di': 'Integrated of Fisheries Science'},
'10.1163/22134379-90003841': {'di': 'Bijdragen tot de Taal-, Land- en Volkenkunde'},
'10.56099/ophiolite.v4i2.28854': {'di': 'Ophiolite: Jurnal Geologi Terapan'},
'10.31957/jap.v1i2.1668': {'di': 'Cenderawasih: Jurnal Antropologi Papua'},
'10.29244/haj.6.2.43': {'judul': 'Fish inventory in the Cikaniki area of Mount Halimun Salak National Park'},
'10.1590/s0100-29452001000200045': {'judul': 'Physicochemical characteristics of bilimbi (Averrhoa bilimbi L.)'},
'10.1016/j.tifs.2019.01.018': {'judul': 'Rambutan (Nephelium lappaceum L.): Nutritional and functional properties'},
'10.31603/pharmacy.v7i1.4240': {'judul': 'Potential of matoa fruit extract (Pometia pinnata) as antioxidant source'},
'10.54910/sabrao2023.55.6.8': {'judul': 'Genetic diversity of matoa (Pometia pinnata) species based on RAPD markers'},
'10.17660/actahortic.1993.341.5': {'judul': 'The genus Mangifera re-discovered: the potential contribution of wild species to mango cultivation'},
'10.54910/sabrao2024.56.4.7': {'judul': 'Phylogenetic analysis of potential wild fruits of Baccaurea spp. (Phyllanthaceae) indigenous to West Sumatra, Indonesia'},
'10.11598/btb.2017.24.3.562': {'judul': 'High outcrossing rate and pollen dispersal distance of Diospyros celebica Bakh. (Ebenaceae), an endemic tree species in Sulawesi Island, Indonesia', 'di': 'Biotropia'},
'10.13057/biodiv/d180212': {'judul': 'Assessment of genetic diversity in lai (Durio kutejensis) local cultivars of Batuah (Indonesia) using ISSR marker'},
'10.22487/bioceb.v14i2.15265': {'judul': 'Kajian autekologi Areca vestiaria Giseke pada hutan pegunungan bawah Ngata Toro kawasan Taman Nasional Lore Lindu Sulawesi Tengah'},
'10.24114/jbio.v3i3.8108': {'judul': 'Karakter vegetatif sebagai ciri pembeda Etlingera elatior (Jack) R.M. Sm. dan Etlingera hemisphaerica (Blume) R.M. Sm. pada saat belum berbunga', 'di': 'Jurnal Biosains'},
'10.14203/reinwardtia.v18i1.3729': {'judul': 'An update of the genus Etlingera (Zingiberaceae) in Sulawesi including the description of a new species', 'di': 'Reinwardtia'},
'10.1002/j.1537-2197.1978.tb06091.x': {'judul': 'Floral morphology of Horsfieldia (Myristicaceae)'},
'10.1017/s0960428614000043': {'judul': 'A revision of Amomum (Zingiberaceae) in Sumatra'},
'10.1163/9789047418689': {'di': 'buku, Brill'},
'10.1111/j.1463-6409.2009.00409.x': {'judul': 'Phylogenetic analysis of the genus Rasbora (Teleostei: Cyprinidae)'},
'10.1051/alr/2012008': {'judul': 'Biology and culture of the clown loach Chromobotia macracanthus (Cypriniformes, Cobitidae): 1- Hormonal induced breeding, unusual latency response and egg production in two populations from Sumatra and Borneo Islands'},
'10.1021/jf981287a': {'judul': 'Antioxidant activity associated with lipid and phenolic mobilization during seed germination of Pangium edule Reinw.'},
'10.1080/15592324.2021.1991712': {'judul': 'Odor polymorphism in deceptive Amorphophallus species - a review'},
'10.12705/671.2': {'penulis': ['de Boer', 'Newman', 'Poulsen']},
'10.2139/ssrn.7238611': {'di': 'SSRN, naskah awal'},
}


def dipakai():
    """DOI yang dipakai, urut menurut kartunya."""
    d = [v[0] for v in IKAN.values()] + [v[3] for v in TEMPAT.values()]
    for a, _, b in BUAH.values():
        d += [a[0], b[0]]
    return list(dict.fromkeys(d))


def rapi(s):
    s = re.sub(r'<[^>]+>', '', html.unescape(html.unescape(s or '')))
    s = re.sub(r'\s+', ' ', s).strip()
    return re.sub(r'\( ', '(', re.sub(r' ([),.:;])', r'\1', s)).replace('Butterﬂy', 'Butterfly')


def nama(s):
    """HERAWATI menjadi Herawati; yang sudah campuran dibiarkan."""
    return ' '.join(p.capitalize() if p.isupper() and len(p) > 2 else p for p in s.split(' '))


def tanya(alamat):
    r = urllib.request.Request('https://api.crossref.org/works' + alamat, headers={'User-Agent': 'paper-lookup/1.0'})
    for k in range(5):
        try:
            return json.loads(urllib.request.urlopen(r, timeout=60).read())['message']
        except Exception:
            if k == 4:
                raise
            time.sleep(4 * (k + 1))


def ambil():
    """Mengisi makalah.json dari Crossref, empat puluh DOI sekali tanya; yang tidak terjawab ditanya satu per satu."""
    perlu, jawab = dipakai(), {}
    for i in range(0, len(perlu), 40):
        saring = ','.join('doi:' + d for d in perlu[i:i + 40])
        for m in tanya('?rows=100&select=DOI,title,author,issued,container-title,is-referenced-by-count&filter=' + urllib.parse.quote(saring, safe=''))['items']:
            jawab[m['DOI'].lower()] = m
        time.sleep(1)
    hasil = {}
    for d in perlu:
        m = jawab.get(d.lower()) or tanya('/' + urllib.parse.quote(d, safe=''))
        # sebagian jurnal menaruh alamat kampusnya di daftar penulis: yang berkoma atau terlalu panjang dibuang
        orang = [nama(rapi(a.get('family') or a.get('name') or '')) for a in m.get('author', [])]
        hasil[d] = {'judul': rapi((m.get('title') or [''])[0]), 'penulis': [o for o in orang if o and ',' not in o and len(o) < 40],
                    'tahun': ((m.get('issued') or {}).get('date-parts') or [[None]])[0][0], 'di': rapi((m.get('container-title') or [''])[0]), 'kutipan': m.get('is-referenced-by-count', 0)}
    with open(f'{SINI}/makalah.json', 'w', encoding='utf8') as f:
        f.write('{\n' + ',\n'.join(f'{json.dumps(d)}: {json.dumps(v, ensure_ascii=False)}' for d, v in hasil.items()) + '\n}\n')
    print(len(hasil), 'makalah dari Crossref')


def oleh(orang):
    return orang[0] if len(orang) == 1 else ' & '.join(orang) if len(orang) == 2 else orang[0] + ' dkk.'


def tulis():
    data = open(f'{AKAR}/js/koleksi-data.js', encoding='utf8').read()
    ids = re.findall(r'\bid: "([^"]+)"', data)
    pustaka, foto, salah, M = json.load(open(f'{SINI}/makalah.json', encoding='utf8')), {(b['jenis'], b['kunci']): b for b in baca()}, [], {}
    cek = lambda syarat, pesan: None if syarat else salah.append(pesan)

    def makalah(k, d, isi):
        m = {**pustaka.get(d, {}), **RAPIKAN.get(d, {})}
        cek(m.get('judul') and m.get('penulis') and m.get('tahun') and m.get('di'), f'{k}: data {d} belum lengkap; jalankan --ambil')
        cek(4 <= len(isi.split()) <= 32 and '\u2014' not in isi, f'{k}: kalimat makalahnya {len(isi.split())} kata')
        if m.get('penulis'):
            M[d] = [m['judul'], oleh(m['penulis']), m['tahun'], m['di'], m['kutipan']]
        return [d, isi]

    def gambar(k, jenis):
        b, berkas = foto.get((jenis, k)), f'{AKAR}/assets/koleksi/{jenis}/{k}.webp'
        if not b or not os.path.exists(berkas):
            return salah.append(f'{k}: fotonya belum ada')
        cek(LISENSI.match(b['lisensi']), f'{k}: lisensi fotonya tidak dikenal')
        with Image.open(berkas) as f:
            return [f'{jenis}/{k}', b['keterangan'], b['pembuat'], b['lisensi'], alamat(b['sumber']), round(f.width / f.height, 2)]

    def isi(k, teks, sumber):
        cek(12 <= len(teks.split()) <= 62 and '\u2014' not in teks, f'{k}: tulisannya {len(teks.split())} kata')
        cek(sumber and len(sumber) % 2 == 0 and all(u.startswith('https://') for u in sumber[1::2]), f'{k}: sumbernya salah')
        return {'teks': teks, 'sumber': list(sumber)}

    KARTU, tempat = {}, {}
    for i in ids:
        if i in IKAN:
            d, kata, t, *juga = IKAN[i]
            cek(t in TEMPAT, f'{i}: tempat {t} tidak ada')
            KARTU[i] = {'makalah': makalah(i, d, kata), 'tempat': t, **({'juga': juga[0]} if juga else {})}
        elif i in BUAH:
            a, (tab, judul, teks, sumber), b = BUAH[i]
            KARTU[i] = {'makalah': makalah(i, *a), 'dua': {'tab': tab, 'judul': judul, **isi(i, teks, sumber), 'foto': gambar(i, 'pohon'), 'makalah': makalah(i, *b)}}
        else:
            salah.append(f'{i}: belum ada')
    for t, (judul, teks, sumber, d, kata) in TEMPAT.items():
        cek(any(k.get('tempat') == t for k in KARTU.values()), f'{t}: tidak dipakai')
        tempat[t] = {'judul': judul, **isi(t, teks, sumber), 'foto': gambar(t, 'habitat'), 'makalah': makalah(t, d, kata)}
    for i in [*IKAN, *BUAH]:
        cek(i in ids, f'{i}: tidak ada di koleksi')
    if salah:
        print('\n'.join(salah))
    baris = lambda D: ''.join(f'{json.dumps(k)}: {json.dumps(v, ensure_ascii=False)},\n' for k, v in D.items())
    with open(f'{AKAR}/js/koleksi-kartu.js', 'w', encoding='utf8') as f:
        f.write('// DIBUAT OLEH scripts/koleksi/kartu.py. Ubah di sana, bukan di sini.\n'
                '// KARTU[id]     buah: { makalah, dua: { tab, judul, teks, sumber, foto, makalah } } · ikan: { makalah, tempat, juga }\n'
                '// TEMPAT[nama]  danau, sungai, atau rawa: { judul, teks, sumber, foto, makalah }\n'
                '//   sumber = [nama, alamat, …] · foto = [berkas, keterangan, pembuat, lisensi, alamat, lebar dibagi tinggi] · makalah = [doi, isinya dalam satu kalimat]\n'
                '// MAKALAH[doi] = [judul, penulis, tahun, terbitan, jumlah rujukan menurut KUTIPAN]\n'
                f'export const KUTIPAN = {json.dumps(KUTIPAN)};\nexport const KARTU = {{\n{baris(KARTU)}}};\nexport const TEMPAT = {{\n{baris(tempat)}}};\nexport const MAKALAH = {{\n{baris(M)}}};\n')
    print(len(KARTU), 'kartu,', len(tempat), 'tempat,', len(M), 'makalah,', os.path.getsize(f'{AKAR}/js/koleksi-kartu.js') // 1024, 'KB')
    return not salah


if __name__ == '__main__':
    if '--ambil' in sys.argv:
        ambil()
    sys.exit(0 if tulis() else 1)
