// Hari-hari yang disapa Ngunguk & Cegu selagi air terjun Mata Jitu dimuat (sejak 1.35). Hanya data dan tanggal, tanpa DOM: diuji tests/sapaan.test.mjs.
// Yang dihitung tanggal di perangkat Berta. Hanya hari yang sudah dipilih Ejak yang ditaruh di sini.
//
//   id       nama adegannya, sekaligus yang ditulis di alamat untuk mencobanya kapan saja: ?sapaan=natal
//   dari     'BB-TT' atau 'BB-TT JJ' (mulai jam itu); hari yang berpindah tiap tahun: 'TTTT-BB-TT'. sampai = hari terakhirnya (ikut dihitung penuh)
//   ucap     yang mereka ucapkan berdua, baris demi baris. Ini bawaannya saja: yang dipakai kalimat di ingatan bersama mereka (Google Sheets,
//            docs/ingatan-ngunguk-cegu.md), tab Dialog Ngunguk dan Dialog Cegu, "Kapan" = sapaan.<id>; seruan kecil mereka: sapaan.<id>.seru
//   seru     seruan kecil sebelum ucapannya, satu untuk tiap boneka
//   rona     warna gelembung ucapannya, diambil dari adegannya (mengalir pelan dari satu ke berikutnya); tinta = warna baris pertama dan baris berikutnya.
//            Tiap tinta harus terbaca di atas tiap rona (4,5:1; dijaga tests/sapaan.test.mjs)
//   adegan   memuat adegannya (js/sapaan/…); baru diunduh kalau harinya tiba. Natal punya adegannya sendiri; hari lain memakai panggung bersama
//            (js/sapaan/panggung.js) dengan benda = [nama, pilihan] dari js/sapaan/benda.js, suasana 'hening' untuk hari mengenang, dan langit
//   juga     tanggal lain untuk hari yang sama (Galungan dan Saraswati datang tiap 210 hari)
//   musim    true = rentang panjang (musim buah, Pasola, Wulla Poddu): hanya muncul kalau tidak ada hari bertanggal, paling sering sekali dalam
//            empat hari, bergiliran. Bulan musim buah itu kira-kira saja dan berbeda tiap daerah
//   dari 'ingatan' = tanggalnya tidak ditulis di repo (repo ini publik): dibaca dari ingatan bersama, "Kapan" = sapaan.<id>.tanggal, isinya memuat BB-TT
// Hari yang berpindah tiap tahun baru diisi untuk 2027: tiap akhir tahun perlu diisi lagi. Lebaran menunggu sidang isbat.
const ROMBAK = () => import('./sapaan/panggung.js');
const RONA = {
  pesta: ['#9E2F2B', '#7E1B45', '#1E5F6A', '#2A4F85'], islam: ['#0F5B4A', '#12605C', '#1B4E6B', '#2A5A3A'], bali: ['#7C4310', '#7A2E1E', '#55551C', '#1E5A4A'], imlek: ['#A01F24', '#8A1A2E', '#733608', '#932810'],
  ungu: ['#5B2A7A', '#7A2468', '#3A3A8A', '#852848'], kiri: ['#8E1F1F', '#6E1B2B', '#4A2A2A', '#763010'], tanah: ['#65461C', '#3F5A2A', '#1F5A52', '#5A3A2A'], hutan: ['#1F5A32', '#2A5A1E', '#145A4A', '#3A4A1A'],
  hening: ['#1E2A44', '#2A2A4A', '#1F3A4A', '#2E2438'], merahputih: ['#9E1B1B', '#7A1F2B', '#8A2A1A', '#5A1F2A'], mangga: ['#7E440C', '#665610', '#2F5A1E', '#763810'],
};
const TINTA = ['#FFF8E7', '#FFE08A'], PUCAT = ['#F4EEE0', '#D8C89A'];
/** h(id, nama, dari, rona, benda, ucap, lainnya) */
const h = (id, nama, dari, rona, benda, ucap, x = {}) => ({ id, nama, dari, ucap, rona: RONA[rona], tinta: x.suasana === 'hening' ? PUCAT : TINTA, benda, adegan: ROMBAK, ...x });
const ultah = (id, nama, dari, rona, ucap, w) => h(id, nama, dari, rona, ['buku', { atas: 'lilin', w }], ucap);
const SUNYI = { suasana: 'hening', langit: 'bintang' }, T = ['#8A5A35', '#2F6F73', '#C89A3A', '#B9573F'], U = ['#5B3A8A', '#B9578A', '#E0A93B', '#3A5A9A'], K = ['#A02A2A', '#3A3A3A', '#C89A3A', '#7A2A3A'];

export const SAPAAN = [
  { id: 'natal', nama: 'Natal', dari: '12-24 18', sampai: '12-26', ucap: ['Selamat Natal, Bertaa!', 'Damai Kristus.'], seru: { ngunguk: 'Hihi!', cegu: 'Hm?' },
    rona: ['#A8262B', '#7E1B33', '#1D6A45', '#135A5A'], tinta: TINTA, adegan: () => import('./sapaan/natal.js') },
  h('ultah', 'Ulang tahun Berta', 'ingatan', 'pesta', ['kue', { s: 1.1 }], ['Selamat ulang tahun, Bertaa!', 'Kami sayang Kakak.']),
  h('tahunbaru', 'Tahun Baru', '01-01', 'pesta', ['balon', { w: ['#F2C445', '#E8504A', '#5AB8C8'] }], ['Selamat tahun baru, Bertaa!', 'Pelan-pelan, sampai juga.'], { langit: 'kembangapi' }),
  h('isra', 'Isra Mikraj', '2027-01-05', 'islam', ['sabit'], ['Selamat Isra Mikraj, Kak.', 'Malamnya panjang dan terang.'], { langit: 'bintang' }),
  ultah('hurston', 'Zora Neale Hurston', '01-07', 'tanah', ['Zora Neale Hurston ulang tahun!', 'Ia meneliti cerita rakyat', 'kampungnya sendiri, dari dalam.'], T),
  ultah('beauvoir', 'Simone de Beauvoir', '01-09', 'ungu', ['Simone de Beauvoir ulang tahun!', 'Le Deuxième Sexe: perempuan itu', 'menjadi, bukan dilahirkan.'], U),
  h('galungan', 'Galungan', '2027-01-13', 'bali', ['penjor'], ['Rahajeng Galungan, Kak!', 'Penjornya sudah melengkung.'], { juga: ['2027-08-11'] }),
  h('sakola', 'Sakola Istri Dewi Sartika', '01-16', 'ungu', ['buku', { atas: 'pensil', w: U }], ['Hari ini, 1904, Dewi Sartika', 'membuka Sakola Istri.']),
  h('kamisan', 'Aksi Kamisan', '01-18', 'hening', ['payung'], ['Payung hitamnya masih terbuka.', 'Kita ikut berdiri, Kak.'], { suasana: 'hening', langit: 'hujan' }),
  h('imlek', 'Imlek', '2027-02-06', 'imlek', ['lampion'], ['Gong xi fa cai, Bertaa!', 'Selamat Imlek.']),
  ultah('pram', 'Pramoedya Ananta Toer', '02-06', 'kiri', ['Pram ulang tahun!', 'Bumi Manusia ia ceritakan lisan', 'di Buru sebelum ditulis.'], K),
  ultah('graeber', 'David Graeber', '02-12', 'tanah', ['David Graeber ulang tahun!', 'Ia menulis sejarah utang, dan', 'bahwa dunia bisa disusun ulang.'], T),
  h('prt', 'Hari Pekerja Rumah Tangga', '02-15', 'ungu', ['kain'], ['Kerja rumah itu kerja, Kak.', 'Selamat Hari PRT.']),
  h('antroday', 'Hari Antropologi Sedunia', '02-18', 'tanah', ['buku', { atas: 'bintang', w: T }], ['Selamat Hari Antropologi,', 'Bu Antropolog!']),
  h('bahasaibu', 'Hari Bahasa Ibu', '02-21', 'tanah', ['buku', { atas: 'bunga', w: T }], ['Selamat Hari Bahasa Ibu!', 'Sapa kami pakai bahasamu, Kak.']),
  ultah('butet', 'Butet Manurung', '02-21', 'hutan', ['Selamat ulang tahun, Kak Butet!', 'Perintis Sokola Rimba: sekolah', 'yang datang ke rimba.'], ['#2F6F3A', '#C89A3A', '#8A5A35']),
  ultah('luxemburg', 'Rosa Luxemburg', '03-05', 'kiri', ['Rosa Luxemburg ulang tahun!', 'Yang bergerak, terasa rantainya.'], K),
  h('iwd', 'Hari Perempuan Internasional', '03-08', 'ungu', ['bendera', { w: ['#7A3AA8'] }], ['Selamat Hari Perempuan, Bertaa!', 'Panjang umur perlawanan.']),
  h('nyepi', 'Nyepi', '2027-03-08', 'hening', ['kosong'], ['(berbisik) Selamat Nyepi, Kak.', 'Hari ini kita diam dulu.'], SUNYI),
  h('lebaran', 'Lebaran', '2027-03-10', 'islam', ['ketupat'], ['Selamat Lebaran, Bertaa!', 'Maaf lahir batin.'], { sampai: '2027-03-11' }),
  h('hkman', 'Hari Kebangkitan Masyarakat Adat Nusantara', '03-17', 'hutan', ['pohon', { n: 3 }], ['Selamat Hari Kebangkitan', 'Masyarakat Adat Nusantara!']),
  h('paskah', 'Paskah', '2027-03-28', 'pesta', ['telur', { s: 1.2 }], ['Selamat Paskah, Bertaa!', 'Kristus bangkit.']),
  ultah('malinowski', 'Bronisław Malinowski', '04-07', 'tanah', ['Malinowski ulang tahun!', 'Ia memulai kerja lapangan lama:', 'tinggal dan ikut hidup di sana.'], T),
  h('petani', 'Hari Perjuangan Petani Internasional', '04-17', 'hutan', ['caping'], ['Hari Perjuangan Petani, Kak.', 'Tanah untuk yang menggarapnya.']),
  h('kartini', 'Hari Kartini', '04-21', 'ungu', ['surat'], ['Selamat Hari Kartini!', 'Suratnya masih sampai, Kak.']),
  h('bumi', 'Hari Bumi', '04-22', 'hutan', ['bumi'], ['Selamat Hari Bumi, Kak!', 'Rumah kita cuma satu.']),
  h('mayday', 'Hari Buruh', '05-01', 'kiri', ['bendera', { w: ['#D2262B'] }], ['Selamat Hari Buruh, Bertaa!', 'Istirahat juga hak.']),
  h('hardiknas', 'Hari Pendidikan Nasional', '05-02', 'tanah', ['buku', { atas: 'pensil', w: T }], ['Selamat Hardiknas, Bu Guru!', 'Belajar itu memerdekakan.']),
  h('marsinah', 'Marsinah', '05-08', 'hening', ['lilin'], ['Kami ingat Marsinah.', '8 Mei 1993.'], SUNYI),
  h('mk35', 'Putusan MK 35', '05-16', 'hutan', ['pohon', { n: 3 }], ['Putusan MK 35, tahun 2013:', 'hutan adat bukan hutan negara!']),
  h('iduladha', 'Idul Adha', '2027-05-17', 'islam', ['ketupat'], ['Selamat Idul Adha, Kak!', 'Berbagi itu enak.']),
  h('waisak', 'Waisak', '2027-05-20', 'hening', ['teratai', { s: 1.25 }], ['Selamat Waisak, Kak.', 'Semoga semua makhluk berbahagia.'], SUNYI),
  h('reformasi', 'Reformasi', '05-21', 'kiri', ['lilin'], ['Mei 1998, Kak.', 'Reformasi belum selesai.'], { suasana: 'hening' }),
  h('saraswati', 'Hari Saraswati', '2027-05-29', 'bali', ['buku', { atas: 'bunga', w: ['#8A5A35', '#C89A3A', '#B9573F'] }], ['Rahajeng Saraswati!', 'Bukunya istirahat dulu.'], { juga: ['2027-12-25'] }),
  h('pancasila', 'Hari Lahir Pancasila', '06-01', 'merahputih', ['bendera'], ['Selamat Hari Lahir Pancasila,', 'Kak!']),
  ultah('tanmalaka', 'Tan Malaka', '06-02', 'kiri', ['Tan Malaka ulang tahun! Katanya.', 'Dia memang suka menyamar.'], K),
  ultah('benedict', 'Ruth Benedict', '06-05', 'tanah', ['Ruth Benedict ulang tahun!', 'Patterns of Culture: tiap budaya', 'punya polanya sendiri.'], T),
  h('suro', 'Tahun Baru Hijriah, 1 Suro', '2027-06-06', 'islam', ['sabit'], ['Selamat Tahun Baru Hijriah, Kak.', 'Sugeng warsa enggal.'], { langit: 'bintang' }),
  ultah('koen', 'Koentjaraningrat', '06-15', 'tanah', ['Pak Koentjaraningrat ulang tahun!', 'Ia membangun antropologi', 'Indonesia dan jurusannya di UI.'], T),
  ultah('boas', 'Franz Boas', '07-09', 'tanah', ['Franz Boas ulang tahun!', 'Ia melawan rasisme ilmiah: budaya', 'bukan anak tangga.'], T),
  ultah('fanon', 'Frantz Fanon', '07-20', 'kiri', ['Frantz Fanon ulang tahun!', 'Ia membedah luka batin', 'penjajahan. Selalu bertanya.'], K),
  h('anak', 'Hari Anak Nasional', '07-23', 'pesta', ['balon'], ['Selamat Hari Anak!', 'Yang di dalam Kakak juga.']),
  h('adat', 'Hari Masyarakat Adat Internasional', '08-09', 'hutan', ['pohon'], ['Selamat Hari Masyarakat Adat', 'Sedunia!']),
  h('maulid', 'Maulid Nabi', '2027-08-15', 'islam', ['sabit'], ['Selamat Maulid Nabi, Kak!', 'Selawat dan salam.'], { langit: 'bintang' }),
  h('merdeka', 'Hari Kemerdekaan', '08-17', 'merahputih', ['bendera'], ['Merdeka, Bertaa!', 'Dirgahayu Indonesia.']),
  ultah('geertz', 'Clifford Geertz', '08-23', 'tanah', ['Clifford Geertz ulang tahun!', 'Deskripsi tebal: membaca makna,', 'kedipan atau kedutan?'], T),
  h('munir', 'Munir', '09-07', 'hening', ['lilin'], ['Cak Munir masih ada,', 'dan berlipat ganda.'], SUNYI),
  h('aksara', 'Hari Aksara Internasional', '09-08', 'tanah', ['buku', { atas: 'pensil', w: T }], ['Selamat Hari Aksara,', 'Bu Guru rimba!']),
  ultah('freire', 'Paulo Freire', '09-19', 'kiri', ['Paulo Freire ulang tahun!', 'Pendidikan kaum tertindas:', 'yang mengajar juga belajar.'], K),
  h('tani', 'Hari Tani Nasional', '09-24', 'hutan', ['caping'], ['Selamat Hari Tani!', 'Tanah untuk rakyat, Kak.']),
  ultah('hooks', 'bell hooks', '09-25', 'ungu', ['bell hooks ulang tahun!', 'Feminisme untuk semua orang.', 'Cinta itu kata kerja.'], U),
  h('65', '1965', '09-30', 'hening', ['lilin', { n: 3 }], ['Kami ingat, Kak.', 'Semua cerita diberi tempat.'], SUNYI),
  h('batik', 'Hari Batik Nasional', '10-02', 'tanah', ['kain', { batik: true, w: ['#6A3A1E', '#1F3A5A', '#7A4A1E'] }], ['Selamat Hari Batik, Kak!', 'Hari ini pakai yang mana?']),
  h('kebudayaan', 'Hari Kebudayaan Nasional', '10-17', 'bali', ['gunungan'], ['Selamat Hari Kebudayaan, Kak!', 'Budaya itu yang kita hidupi.']),
  h('pahlawan', 'Hari Pahlawan', '11-10', 'merahputih', ['bendera'], ['Selamat Hari Pahlawan!', 'Pahlawan kecil juga dihitung.']),
  h('haktp', '16 Hari Anti Kekerasan terhadap Perempuan', '11-25', 'ungu', ['lilin', { n: 3 }], ['16 Hari Anti Kekerasan', 'terhadap Perempuan dimulai.', 'Kami ikut, Kak.'], { suasana: 'hening' }),
  h('guru', 'Hari Guru Nasional', '11-25', 'tanah', ['buku', { atas: 'apel', w: T }], ['Selamat Hari Guru,', 'Bu Guru Bertaa!']),
  ultah('levi', 'Claude Lévi-Strauss', '11-28', 'tanah', ['Lévi-Strauss ulang tahun!', 'Strukturalisme: mitos dan', 'kekerabatan punya tata bahasa.'], T),
  h('ham', 'Hari HAM Sedunia', '12-10', 'hening', ['lilin'], ['Selamat Hari HAM, Kak.', 'Hak itu milik semua orang.'], { suasana: 'hening' }),
  ultah('mead', 'Margaret Mead', '12-16', 'tanah', ['Margaret Mead ulang tahun!', 'Dari Samoa ia tunjukkan: remaja', 'dan gender dibentuk budaya.'], T),
  h('ibu', 'Hari Ibu', '12-22', 'ungu', ['bunga'], ['Selamat Hari Ibu, Bertaa!', 'Hari pergerakan perempuan.']),
  // hari sumbangan besar bagi antropologi (ditambahkan atas permintaan Ejak, 24 Des 2026; tanggalnya sudah diperiksa)
  h('ilo169', 'Konvensi ILO 169', '06-27', 'hutan', ['pohon'], ['Hari ini, 1989: Konvensi ILO 169', 'tentang masyarakat adat lahir.']),
  h('meadsamoa', 'Mead tiba di Samoa', '08-31', 'tanah', ['buku', { atas: 'bintang', w: T }], ['Hari ini, 1925, Margaret Mead', 'tiba di Samoa untuk meneliti.', 'Umurnya baru 23 tahun!']),
  h('undrip', 'Deklarasi PBB tentang Hak Masyarakat Adat', '09-13', 'hutan', ['pohon', { n: 3 }], ['Hari ini, 2007: Deklarasi PBB', 'tentang Hak Masyarakat Adat.']),
  h('hurstonbuku', 'Their Eyes Were Watching God terbit', '09-18', 'tanah', ['buku', { atas: 'bunga', w: T }], ['Hari ini, 1937, novel Zora terbit', 'Their Eyes Were Watching God.']),
  h('boasmatamata', 'Surat Boas: ilmuwan bukan mata-mata', '12-20', 'tanah', ['surat'], ['Hari ini, 1919, Boas menulis:', 'antropolog bukan mata-mata.', 'Etika dulu, Kak.']),
  // musim: rentang panjang, bergiliran
  h('pasola', 'Musim Pasola, Sumba', '02-01', 'tanah', ['uma'], ['Musim Pasola di Sumba, Kak!', 'Nyale-nya ditunggu para Rato.'], { sampai: '03-31', musim: true }),
  h('wulla', 'Wulla Poddu, Sumba', '10-15', 'hening', ['uma'], ['Wulla Poddu, Kak.', 'Kita pelankan suara.'], { sampai: '11-15', musim: true, ...SUNYI }),
  h('mangga', 'Musim mangga', '10-01', 'mangga', ['buah', { s: 1.4, jenis: 'mangga' }], ['Musim mangga, Kak!', 'Yang paling manis buat Kakak.'], { sampai: '11-30', musim: true }),
  h('durian', 'Musim durian', '12-01', 'hutan', ['buah', { s: 1.4, jenis: 'durian' }], ['Musim durian, Kak!', 'Ngunguk mau, Cegu tutup hidung.'], { sampai: '01-31', musim: true }),
  h('rambutan', 'Musim rambutan', '01-01', 'imlek', ['buah', { s: 1.4, jenis: 'rambutan' }], ['Musim rambutan, Kak!', 'Rambutnya mirip Ngunguk.'], { sampai: '02-28', musim: true }),
  h('manggis', 'Musim manggis', '02-01', 'ungu', ['buah', { s: 1.4, jenis: 'manggis' }], ['Musim manggis, Kak!', 'Tebak isinya berapa?'], { sampai: '03-31', musim: true }),
  h('duku', 'Musim duku', '03-01', 'mangga', ['buah', { s: 1.4, jenis: 'duku' }], ['Musim duku, Kak!', 'Satu lagi, satu lagi...'], { sampai: '04-30', musim: true }),
  h('semangka', 'Musim semangka', '07-01', 'hutan', ['buah', { s: 1.4, jenis: 'semangka' }], ['Musim semangka, Kak!', 'Segar, pas kemarau.'], { sampai: '08-31', musim: true }),
];

const dua = n => String(n).padStart(2, '0');
const dariIngatan = (id, dialog) => { for (const w of ['ngunguk', 'cegu']) { const a = dialog && dialog[w] && dialog[w][`sapaan.${id}.tanggal`], m = Array.isArray(a) && /(\d{1,2})-(\d{1,2})/.exec(String(a[0] || '')); if (m && +m[1] >= 1 && +m[1] <= 12 && +m[2] >= 1 && +m[2] <= 31) return `${dua(m[1])}-${dua(m[2])}`; } return ''; };
/** Apakah hari s jatuh pada saat ini. */
function cocok(s, kini, dialog) {
  const hari = `${dua(kini.getMonth() + 1)}-${dua(kini.getDate())}`, jam = dua(kini.getHours()), penuh = `${kini.getFullYear()}-${hari}`, awal = s.dari === 'ingatan' ? dariIngatan(s.id, dialog) : s.dari; if (!awal) return false;
  if ((s.juga || []).includes(penuh)) return true;
  const pas = awal.length > 8 ? penuh : hari, [d, j = '00'] = awal.split(' '), akhir = s.sampai || d;
  if (akhir < d) return pas >= d || pas <= akhir;                                  // rentang yang melewati tahun baru (musim durian)
  return pas >= d && pas <= akhir && (pas > d || jam >= j);
}
/** Sapaan untuk saat ini, atau null. paksa = id dari alamat (?sapaan=…), untuk mencoba di luar harinya. Musim tidak dihitung di sini. */
export function sapaanUntuk(kini = new Date(), paksa = '', daftar = SAPAAN, dialog = null) {
  if (paksa) return daftar.find(s => s.id === paksa) || null;
  return daftar.find(s => !s.musim && cocok(s, kini, dialog)) || null;
}
const nomorHari = d => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
/** Yang tampil sekarang, dengan catatan yang sudah pernah tampil (isi kunci fromodyssey.sapaan). → { acara, singkat, catatan } atau null.
 *  Dua hari di tanggal yang sama bergiliran tiap aplikasinya dibuka. Musim: hanya kalau tidak ada hari bertanggal, paling sering sekali dalam empat hari. */
export function pilihSapaan(kini = new Date(), paksa = '', dialog = null, catatan = null, daftar = SAPAAN) {
  if (paksa) { const acara = daftar.find(s => s.id === paksa); return acara ? { acara, singkat: false, catatan: null } : null; }
  const c = catatan && typeof catatan === 'object' ? catatan : {}, n = nomorHari(kini), sudah = c.n === n && Array.isArray(c.sudah) ? c.sudah : [], musim = c.musim && typeof c.musim === 'object' ? c.musim : {};
  const hari = daftar.filter(s => !s.musim && cocok(s, kini, dialog));
  if (hari.length) {
    const baru = hari.find(s => !sudah.includes(s.id)), acara = baru || hari[(hari.findIndex(s => s.id === c.id) + 1) % hari.length];
    return { acara, singkat: !baru, catatan: { id: acara.id, n, sudah: [...new Set([...sudah, acara.id])], musim } };
  }
  const terakhir = Math.max(-1e9, ...Object.values(musim).filter(Number.isFinite)); if (n - terakhir < 4 && n >= terakhir) return null;
  const m = daftar.filter(s => s.musim && cocok(s, kini, dialog)).sort((a, b) => (musim[a.id] || 0) - (musim[b.id] || 0))[0]; if (!m) return null;
  return { acara: m, singkat: false, catatan: { id: m.id, n, sudah, musim: { ...musim, [m.id]: n } } };
}

/** Kalimat sapaan dari ingatan bersama (dialog = isi `dialog` di kunci fromodyssey.ingatan, lihat js/ingatan.js), atau bawaannya kalau di sana kosong.
 *  Ucapannya diucapkan berdua: yang dipakai baris di Dialog Ngunguk; kalau di sana tidak ada, baris di Dialog Cegu. Seruannya milik masing-masing. */
export function kalimatSapaan(acara, dialog) {
  const baris = (w, k, n, pj) => { const a = dialog && dialog[w] && dialog[w][k]; return (Array.isArray(a) ? a : []).filter(x => typeof x === 'string' && x.trim()).map(x => x.trim().slice(0, pj)).slice(0, n); };
  const k = 'sapaan.' + acara.id, n = baris('ngunguk', k, 3, 80), c = baris('cegu', k, 3, 80), seru = {};
  for (const w of ['ngunguk', 'cegu']) seru[w] = baris(w, k + '.seru', 1, 24)[0] || (acara.seru || {})[w] || '';
  return { ucap: n.length ? n : c.length ? c : acara.ucap, seru };
}
