// lines.js — what Ngunguk and Cegu say. Pure data + small templates, no DOM, so a game or another app can reuse it.
//
//   import { say, WHO } from './lines.js';
//   const line = say('ngunguk', 'greet', ctx);   // -> { text, aside?, actions:[{label, href}|{label, act}], mood, fidget? }
//
// ctx (all optional): { call (how they address the person; default Berta), name, hour, page, energy:'low'|'normal', streak,
//   opp:{title, href, days}, oppCount, newCount, deadline:{title, days, href}, lesson:{title, href},
//   paper:{title, year, href}, jokes:[string] }
// kinds: greet · tap · poke · opp · deadline · upload · lesson · paper · fact · joke · cheer · night · page
// 1.1 teaching kinds (a lesson coach, like Duolingo's owl): l_start · l_right · l_streak · l_wrong · l_reflect · l_done · l_perfect
//   ctx: { title (lesson), n (streak length), score (0-100) }
//
// Voices
//   Dedek Ngunguk (ENFP — "nakal dan lucu"): the little sister. Quick, cheeky, over-excited about ideas, teases,
//     winks, sticks her tongue out, a bit of London slang. Calls her "Kak Berta". Moves: hops, spins, wiggles.
//   Kakak Cegu (INFJ — calm and wise, still cute): the big brother who stays with Berta. Few words, warm, notices how
//     she is, gentle reminders, a little Malang walikan ("oyi", "ojok lali"). His quiet hood face sometimes adds an
//     aside. Calls her "Berta". Moves: slow blinks, nods, a small paw.

export const WHO = {
  ngunguk: { name: 'Dedek Ngunguk', short: 'Ngunguk', emoji: '🐒', call: 'Kak Berta', persona: 'ENFP · nakal dan lucu' },
  cegu: { name: 'Kakak Cegu', short: 'Cegu', emoji: '🐶', call: 'Berta', persona: 'INFJ · tenang dan bijak' },
};

const pick = a => a[Math.floor(Math.random() * a.length)];
const recent = [];                               // avoid repeating the same line too soon
function fresh(list) {
  const pool = list.filter(x => !recent.includes(x));
  const v = pick(pool.length ? pool : list); recent.push(v); if (recent.length > 40) recent.shift(); return v;
}
const T = (s, ctx) => s.replace(/\{(\w+)\}/g, (_, k) => ctx[k] ?? '');
const dayWord = d => d === 0 ? 'hari ini' : d === 1 ? 'besok' : `${d} hari lagi`;
const shortT = (t = '', n = 70) => t.length > n ? t.slice(0, n - 1).trim() + '…' : t;

/* ---------------- fun facts (checked; shared by both, framed in their own voice) ---------------- */
export const FACTS = [
  'Waktu Perang Dunia I pecah, Malinowski sedang di Australia. Sebagai warga Austria-Hongaria ia boleh tetap meneliti, dan lama tinggal di Kepulauan Trobriand. Dari "terjebak" itu lahir gaya observasi partisipan.',
  'Dalam kula di Trobriand, kalung kerang (soulava) beredar searah jarum jam antarpulau, gelang kerang (mwali) berlawanan arah. Benda berputar, yang tumbuh adalah relasi.',
  'Geertz baru benar-benar diterima di desa Bali setelah ikut kabur bersama warga waktu polisi merazia sabung ayam (1958). Kadang akses lapangan datang dari momen paling tidak terduga.',
  '"The Religion of Java" (1960) lahir dari lapangan Geertz di Pare, Kediri, yang ia samarkan sebagai "Modjokuto". Masih Jawa Timur, tidak jauh dari Malang.',
  'Istilah "thick description" dipinjam Geertz dari filsuf Gilbert Ryle: kedutan dan kedipan mata terlihat sama, maknanya beda total.',
  'Lévi-Strauss membuka "Tristes Tropiques" (1955) dengan kalimat "Aku benci bepergian dan para penjelajah." Lalu menulis buku perjalanan yang terkenal.',
  'Zora Neale Hurston, novelis "Their Eyes Were Watching God", belajar antropologi bersama Franz Boas dan mengumpulkan folklor di Florida untuk "Mules and Men" (1935).',
  'Dalam "Sound and Sentiment" (1982), Steven Feld menunjukkan bagaimana tangis dan nyanyian orang Kaluli di Bosavi, Papua Nugini, terjalin dengan suara burung hutan.',
  'Istilah "soundscape" dipopulerkan komponis R. Murray Schafer lewat "The Tuning of the World" (1977).',
  '"Chronique d\'un été" (1961) karya Jean Rouch dan Edgar Morin jadi tonggak cinéma vérité: kamera bertanya, orang-orang ikut menonton dan menanggapi filmnya sendiri.',
  'Film "Dead Birds" (1964) karya Robert Gardner direkam di Lembah Baliem, Papua, bersama orang Dani.',
  'Anna Tsing menulis tentang jamur matsutake yang tumbuh di hutan rusak dalam "The Mushroom at the End of the World" (2015). Hidup bersama di reruntuhan.',
  'Sebelum jamur, Anna Tsing meneliti di Pegunungan Meratus, Kalimantan Selatan: "In the Realm of the Diamond Queen" (1993).',
  'Dalam "Land\'s End" (2014), Tania Li mengikuti petani dataran tinggi Lauje di Sulawesi Tengah yang menanam kakao, dan bagaimana tanah bersama pelan-pelan jadi milik pribadi.',
  'Eduardo Kohn, "How Forests Think" (2013): bersama orang Runa di Amazon Ekuador ia bertanya bagaimana hutan, anjing, dan jaguar ikut "berpikir" lewat tanda.',
  'Lukisan gua di Leang Karampuang, Maros, Sulawesi, berumur sedikitnya 51.200 tahun (diterbitkan di Nature, 2024): manusia dan babi hutan dalam satu adegan, salah satu cerita bergambar tertua di dunia.',
  'Homo floresiensis ditemukan tahun 2003 di Liang Bua, Flores. Tingginya sekitar satu meter, dan ia memaksa kita menulis ulang peta evolusi manusia di Nusantara.',
  '"Writing Culture" (1986), suntingan James Clifford dan George Marcus, membuat antropolog bertanya: siapa yang menulis, untuk siapa, dengan suara siapa.',
  'Koentjaraningrat sering disebut bapak antropologi Indonesia. Ia ikut membangun jurusan antropologi di Universitas Indonesia.',
  'Esai Marcel Mauss tentang pemberian (1925) bilang tidak ada hadiah yang benar-benar gratis: memberi, menerima, dan membalas mengikat orang.',
  'Tahun 1912 Franz Boas mengukur kepala anak-anak imigran di Amerika dan menemukan bentuknya berubah dari generasi orang tuanya. Pukulan telak untuk teori ras yang kaku.',
  'Slogan Donna Haraway di "Staying with the Trouble" (2016): "Make kin, not babies". Kerabat bisa lintas spesies.',
  'Zapatista menyebut cita-cita "dunia tempat banyak dunia muat". Arturo Escobar membawanya ke "Designs for the Pluriverse" (2018).',
  'Buku harian lapangan Malinowski terbit tahun 1967, setelah ia wafat, dan bikin heboh: ternyata sang bapak observasi partisipan sering kesal dan kesepian. Refleksivitas dimulai dari kejujuran.',
  'Tim Ingold, "Lines: A Brief History" (2007): berjalan, menenun, bernyanyi, dan menulis semuanya membuat garis. Hidup adalah garis yang terus memanjang.',
];

/* ---------------- character lines ---------------- */
const L = {
  ngunguk: {
    greet: {
      pagi: ['Pagiii, {call}! Aku udah bangun dari tadi, bayemku juga udah disiram.', 'Selamat pagi, {call}! Kopi dulu, baru kita nakal bareng.', 'Morning, {call}! Kata orang London, "lovely day". Padahal mendung. Hehe.'],
      siang: ['Siang, {call}! Udah makan belum? Jangan cuma makan jurnal ya.', 'Halo {call}! Ngunguk datang bawa kabar, sama sedikit iseng.', 'Siaaang! Aku lompat dulu ya, biar semangat.'],
      sore: ['Sore, {call}! Jam segini enaknya ngeteh sambil intip peluang.', 'Eh {call} datang! Aku pura-pura nggak nungguin, padahal iya.', 'Sore-sore begini, Ngunguk paling suka goda orang rajin. Kamu orangnya!'],
      malam: ['Malam, {call}! Sebentar aja ya, terus bobo.', 'Malam-malam buka aplikasi... rajin apa kangen aku nih?', 'Halo {call}! Bintang di sini ketutup awan, jadi aku lihat kamu aja.'],
      swap: ['Giliran Ngunguk! Kak Cegu lagi tidur siang, hehe.', 'Aku datang! Cegu titip pesan: jangan nakal. Ya nggak janji.', 'Tadaaa! Yang imut sudah tiba.'],
      again: ['Balik lagi! Kangen ya? Ngaku aja.', 'Eh {call} lagi! Kita ketemu terus, kayak takdir.', 'Selamat datang kembali, {call}! Aku nggak ngapa-ngapain kok selama kamu pergi. (Bohong.)'],
    },
    poke: ['Hihi, geli!', 'Eh eh, jangan colek bayemku!', 'Lagi? Oke, satu lompatan lagi!', 'Ngunguk siap lapor!', 'Aduh, aku kaget, tapi senang.', 'Colek-colek, emangnya aku tombol?', 'Wink! 😉'],
    opp: ['Psst, {call}! Ada yang cocok banget: "{title}". Aku sampai lompat-lompat bacanya.', 'Aku nemu "{title}". Feeling-ku bilang ini kamu banget!', 'Kak, intip "{title}" deh. Kalau nggak cocok, aku yang nanggung malu.'],
    oppMany: ['Ada {newCount} peluang baru minggu ini! Aku nggak sanggup baca semua, kakak aja ya.', '{newCount} peluang baru masuk. Ayo pilih satu, sisanya biar aku kunyah.'],
    deadline: ['Kak, "{title}" tutup {days}! Aku ingetin sekarang biar nanti nggak panik bareng.', 'Alarm Ngunguk bunyi: "{title}" tinggal {days}. Satu langkah kecil hari ini, ya?'],
    upload: ['Kak, catatan lapangan atau foto kemarin udah diunggah? Biar nggak nyasar kayak pisangku.', 'Ada berkas nganggur di HP? Lempar ke Berkas aja, nanti dirapikan otomatis.', 'Rekaman wawancara jangan cuma disimpan di galeri ya, Kak. Taruh di Berkas, aman di Drive.'],
    lesson: ['Pelajaran berikutnya: "{title}". Lima menit doang, abis itu kita main lagi.', 'Yuk belajar "{title}"! Aku duduk manis di pojok, janji nggak ganggu. Sedikit.'],
    paper: ['Ada bacaan baru nih: "{title}" ({year}). Aku cuma baca judulnya, kakak yang baca isinya ya.', 'Fresh dari OpenAlex: "{title}". Kayaknya pintar banget. Kayak kakak.'],
    fact: ['Fakta iseng dari Ngunguk:', 'Tau nggak, Kak?', 'Aku baru tahu dong!'],
    jokes: [
      'Kenapa monyet nggak pernah telat setor proposal? Karena selalu "go bananas" sebelum tenggat. Hehe.',
      'Bayem di kepalaku bukan hiasan, Kak. Ini ontologi alternatif.',
      'Aku mau daftar PhD juga. Topik: "Etnografi pisang dalam rantai pasok global". Pembimbing: Kakak.',
      'Reviewer 2 bilang aku terlalu imut untuk dijadikan data. Aku banding.',
      'Kata orang Inggris, "it\'s not raining, it\'s just drizzle". Aku catat sebagai emik.',
      'Aku coba observasi partisipan di kebun binatang. Malah aku yang diobservasi.',
      'Thick description? Kalau aku, thick snacking.',
      'Ngunguk lagi nulis memo lapangan: "Hari ini kakak tersenyum 3 kali." Validitasnya tinggi.',
    ],
    cheer: ['{call} tuh keren, beneran. Aku monyet, aku jujur.', 'Satu langkah kecil hari ini udah dihitung kok. Aku yang ngitung!', 'Kalau capek, istirahat. Kalau bosan, panggil aku. Kalau sedih, peluk Cegu.'],
    night: ['Kak, udah malam banget. Bayemku aja udah layu. Bobo yuk?', 'Begadang boleh, tapi besok jangan salahin aku kalau ngantuk ya.'],
    low: ['Mode kura-kura ya hari ini? Oke, aku juga pelan. Pura-puranya.', 'Hari pelan juga hari yang sah, Kak. Aku temenin.'],
    teach: {
      l_start: ['Pelajaran "{title}"! Aku duduk di sini, Kak. Kalau salah, aku yang ketawa duluan, biar kakak nggak malu.', 'Yuk "{title}"! Lima menit, terus kita jajan.', 'Siap, {call}? Aku udah pemanasan ekor.'],
      l_right: ['Betul! Aku lompat ya!', 'Yesss, {call}!', 'Bener banget. Otak kakak wangi bayem.', 'Tepat! Aku pura-pura kaget, padahal udah yakin.', 'Mantap. Catat di memo lapangan!'],
      l_streak: ['{n} kali bener berturut-turut! Aku joget dulu.', 'Combo {n}! Kakak lagi on fire. Aman, aku bawa air.', '{n} beruntun! Ini sudah masuk kategori legendaris.'],
      l_wrong: ['Aduh, meleset dikit. Aku juga sering, malah tiap hari.', 'Hampir! Soal ini bakal balik lagi nanti, kita tangkap.', 'Nggak apa-apa, Kak. Salah itu data juga.', 'Ups. Aku tutup mata, anggap nggak lihat. Hehe.'],
      l_reflect: ['Sekarang bagian nulis. Aku diam. Beneran diam. (Coba.)', 'Tulis jujur aja, Kak. Nggak ada yang nilai, cuma aku yang kepo.'],
      l_done: ['Selesai! "{title}" kelar, skor {score}%. Aku joget kemenangan!', 'Tamat! {score}%. Kakak hebat, aku cuma ikut senang.', 'Beres "{title}". Sekarang istirahat, atau satu lagi? Aku ikut dua-duanya.'],
      l_perfect: ['SEMPURNA! 100%! Aku muter-muter sampai pusing.', 'Seratus! Kak, ini harus difoto. Eh aku yang difoto.'],
    },
    page: {
      radar: ['Tips Ngunguk: lihat lencana "Mulai dari sini" dulu. Sisanya buat camilan.', 'Kalau peluangnya nggak cocok, tandai aja. Aku belajar dari situ juga.'],
      files: ['Lemari berkas! Lempar foto, catatan, rekaman. Aku yang jaga (sambil makan pisang).', 'Kak, catatan lapangan terakhir udah masuk sini belum?'],
      read: ['Bacaan hari ini udah dipilihkan. Aku nggak baca, aku cuma bawa.', 'Simpan yang bagus ke Perpustakaanku ya, biar gampang dicari lagi.'],
      learn: ['Belajar dikit-dikit, lama-lama jadi profesor. Aku asistennya.', 'Pelajaran pendek, pahala panjang. Hehe.'],
      settings: ['Di sini bisa tambah kata kunci. Tulis "pisang" juga boleh, siapa tahu ada beasiswanya.'],
      kanvas: ['Kanvas! Semua artifak Claude-mu di satu meja. Seret-seret kayak main puzzle.', 'Kak, kartu yang nyasar bisa dipindah ke folder lain. Aku nggak ikut campur. Cuma nonton.'],
    },
  },
  cegu: {
    greet: {
      pagi: ['Selamat pagi, {call}. Tarik napas dulu, hari ini pelan-pelan saja.', 'Pagi, {call}. Cegu sudah jaga rumah dari subuh.', 'Pagi. Matahari Malang sudah naik, kamu juga.'],
      siang: ['Siang, {call}. Sudah nakam? Eh, makan maksudnya.', 'Halo, {call}. Siang begini, satu hal kecil saja dulu.', 'Siang. Cegu di sini kalau kamu butuh teman diam.'],
      sore: ['Sore, {call}. Hari ini berat atau ringan?', 'Sore. Cahaya sore bagus untuk menulis satu paragraf saja.', 'Sore, {call}. Pelan-pelan, sampai juga.'],
      malam: ['Malam, {call}. Jangan terlalu larut, ya.', 'Malam. Cegu temani sebentar, lalu kita istirahat.', 'Malam, {call}. Apa yang paling kamu syukuri hari ini?'],
      swap: ['Gantian, Cegu yang menemani sekarang. Ngunguk sedang main di luar.', 'Cegu di sini. Ngunguk titip pesan: jangan lupa senyum.', 'Biar Cegu yang jaga. Ngunguk butuh tidur siang, katanya.'],
      again: ['Kamu kembali. Cegu senang.', 'Oyi, {call}. Masih di sini.', 'Selamat datang lagi. Tidak ada yang lari, semua masih menunggu dengan sabar.'],
    },
    asides: ['(kepala atasku bilang: dia rindu kamu juga)', '(bisik kepala atas: jangan lupa minum air)', '(kepala atas mengangguk setuju)', '(kepala atas: oyi, oyi)', '(kepala atas pura-pura tidur, padahal mendengar)'],
    poke: ['Hm? Cegu di sini.', 'Pelan-pelan, bulu Cegu baru disisir.', 'Iya, {call}?', 'Cegu bangun. Ada apa?', 'Hehe. Geli juga ternyata.'],
    opp: ['Ada satu yang mungkin pas: "{title}". Baca pelan-pelan, rasakan cocok atau tidak.', 'Cegu menyimpan ini untukmu: "{title}". Tidak harus hari ini, tapi jangan sampai lupa.', 'Peluang bukan perlombaan, tapi "{title}" layak dilirik.'],
    oppMany: ['Ada {newCount} peluang baru. Pilih satu saja yang paling terasa hangat.', '{newCount} peluang baru masuk. Tidak perlu semuanya. Satu yang tepat sudah cukup.'],
    deadline: ['"{title}" tutup {days}. Satu langkah kecil sekarang akan menolong {call} yang nanti.', 'Ojok lali, "{title}" tinggal {days}. Cegu temani menyiapkannya.'],
    upload: ['Kalau ada catatan lapangan yang belum disimpan, simpan sekarang. Ingatan itu rapuh, berkas tidak.', 'Rekaman dan foto kemarin, sudah aman di Berkas? Cegu tenang kalau semuanya di tempatnya.', 'Satu berkas sehari, lemari lapangan jadi rapi sendiri.'],
    lesson: ['Pelajaran berikutnya: "{title}". Lima menit, lalu biarkan ia mengendap.', '"{title}" menunggu. Belajar bukan soal cepat, tapi soal kembali.'],
    paper: ['Ada bacaan baru: "{title}" ({year}). Mungkin ada satu kalimat di sana yang memang untukmu.', 'Cegu menemukan "{title}" ({year}). Baca abstraknya dulu, sambil minum teh.'],
    fact: ['Cegu suka cerita ini:', 'Satu cerita kecil dari sejarah antropologi:', 'Sambil istirahat, dengar ini:'],
    jokes: [
      'Cegu punya dua wajah, tapi tidak bermuka dua. Itu namanya refleksivitas.',
      'Wajah bawahku yang bicara, wajah atasku yang berpikir. Pembagian kerja yang adil.',
      'Kata Mauss, setiap pemberian harus dibalas. Jadi kalau Cegu memberi semangat, balasnya senyum, ya.',
      'Corgi itu kakinya pendek, tapi sampai juga. Seperti PhD.',
      'Cegu tidak takut reviewer. Cegu takut lupa menyimpan dokumen.',
      'Wawancara dengan Cegu selalu lancar. Jawabannya cuma "guk", tapi maknanya tebal.',
    ],
    cheer: ['Kamu sudah melangkah sejauh ini. Itu bukan kebetulan.', 'Tidak apa-apa pelan. Akar juga tumbuh tanpa terlihat.', 'Cegu percaya padamu, {call}. Dari dulu.'],
    night: ['Sudah larut. Istirahat juga bagian dari riset.', 'Tulisanmu masih ada besok pagi. Kamu juga harus ada.'],
    low: ['Hari kura-kura. Itu sah. Cegu juga suka berbaring.', 'Kalau hari ini cukup satu hal, biar satu itu saja.'],
    teach: {
      l_start: ['"{title}". Pelan-pelan saja, Cegu menemani.', 'Kita mulai, {call}. Tidak perlu cepat.', 'Tarik napas. "{title}" tidak ke mana-mana.'],
      l_right: ['Benar.', 'Iya, tepat.', 'Bagus, {call}.', 'Itu dia.', 'Cegu mengangguk.'],
      l_streak: ['{n} benar berturut-turut. Kamu sedang mengalir.', '{n} kali tepat. Cegu bertepuk, pelan tapi tulus.'],
      l_wrong: ['Belum tepat. Tidak apa-apa, ia akan kembali untuk diulang.', 'Hampir. Baca lagi kalimatnya pelan-pelan nanti.', 'Salah itu bagian dari belajar. Cegu juga dulu begitu.'],
      l_reflect: ['Bagian refleksi. Tulis apa yang benar-benar kamu pikirkan.', 'Tidak ada jawaban salah di sini. Cegu mendengarkan.'],
      l_done: ['"{title}" selesai, {score}%. Biarkan ia mengendap.', 'Selesai. {score}%. Kamu kembali, dan itu yang penting.'],
      l_perfect: ['Sempurna. Cegu bangga, tanpa banyak kata.', 'Seratus persen. Oyi, {call}.'],
    },
    page: {
      radar: ['Baca kalimat bukti di setiap peluang. Mesin bisa salah, perasaanmu jarang.', 'Yang ditandai "Kayaknya bukan buatmu" boleh dilepas tanpa rasa bersalah.'],
      files: ['Di sini semua catatanmu punya rumah. Unggah saja, nanti dirapikan.', 'Ingat etika data partisipan, ya. Cegu menjaga, tapi kamu yang memutuskan.'],
      read: ['Satu bacaan yang dibaca utuh lebih berarti dari sepuluh yang disimpan.', 'Simpan kutipan yang membuatmu berhenti sejenak. Itu tandanya penting.'],
      learn: ['Belajar sedikit tapi setiap hari, seperti air menetes ke batu.', 'Kalau ada soal yang salah, tidak apa-apa. Ia akan kembali untuk diulang.'],
      settings: ['Kata kunci di sini membantu Cegu dan Ngunguk mencarikan yang tepat untukmu.'],
      kanvas: ['Di Kanvas, setiap tulisanmu punya meja sendiri. Rapikan kalau sempat, tidak harus sekarang.'],
    },
  },
};

/* ---------------- composing a line ---------------- */
function greetSlot(h) { return h < 11 ? 'pagi' : h < 15 ? 'siang' : h < 19 ? 'sore' : 'malam'; }

// one "hook" after a greeting or on tap: the most useful thing to say right now, with a little randomness
function hookKinds(ctx) {
  const k = [];
  if (ctx.deadline && ctx.deadline.days != null && ctx.deadline.days <= 7) k.push('deadline', 'deadline');
  if (ctx.newCount > 1) k.push('oppMany');
  if (ctx.opp) k.push('opp', 'opp');
  k.push('upload');
  if (ctx.lesson) k.push('lesson');
  if (ctx.paper) k.push('paper');
  k.push('fact', 'joke', 'cheer');
  return k;
}

function build(who, kind, ctx) {
  const V = L[who], c = { ...ctx, call: ctx.call || WHO[who].call };
  const actions = [];
  let text = '', mood = 'talk', fidget = null;
  switch (kind) {
    case 'opp': text = T(fresh(V.opp), { ...c, title: shortT(ctx.opp.title) }); actions.push({ label: 'Lihat peluangnya', href: ctx.opp.href }, { label: 'Semua peluang', href: '#/radar' }); mood = 'happy'; break;
    case 'oppMany': text = T(fresh(V.oppMany), c); actions.push({ label: 'Intip 5 menit', href: '#/radar/digest' }); mood = 'happy'; break;
    case 'deadline': text = T(fresh(V.deadline), { ...c, title: shortT(ctx.deadline.title), days: dayWord(ctx.deadline.days) }); actions.push({ label: 'Buka pelacak', href: ctx.deadline.href || '#/radar/tracker' }); mood = 'think'; break;
    case 'upload': text = fresh(V.upload); actions.push({ label: 'Buka Berkas', href: '#/files' }); break;
    case 'lesson': text = T(fresh(V.lesson), { ...c, title: shortT(ctx.lesson.title, 60) }); actions.push({ label: 'Mulai', href: ctx.lesson.href }); break;
    case 'paper': text = T(fresh(V.paper), { ...c, title: shortT(ctx.paper.title, 80), year: ctx.paper.year || 'baru' }); actions.push({ label: 'Baca', href: ctx.paper.href || '#/read/hari-ini' }); mood = 'think'; break;
    case 'fact': text = `${pick(V.fact)} ${fresh(FACTS)}`; actions.push({ label: 'Fakta lain', act: 'fact' }); mood = 'think'; fidget = who === 'cegu' ? 'nod' : 'peek'; break;
    case 'joke': text = fresh([...V.jokes, ...(ctx.jokes || [])]); actions.push({ label: 'Lagi dong', act: 'joke' }); mood = 'happy'; fidget = who === 'cegu' ? 'slowblink' : pick(['wiggle', 'raspberry']); break;
    case 'cheer': text = fresh(V.cheer); mood = 'happy'; fidget = who === 'cegu' ? 'paw' : 'bounce'; break;
    case 'night': text = fresh(V.night); mood = 'sleep'; break;
    case 'low': text = fresh(V.low); break;
    case 'poke': text = fresh(V.poke); mood = 'happy'; break;
    case 'l_start': case 'l_right': case 'l_streak': case 'l_wrong': case 'l_reflect': case 'l_done': case 'l_perfect': {
      const TM = { l_start: ['talk', 'wave', 'paw'], l_right: ['happy', 'cheer', 'wag'], l_streak: ['happy', 'dance', 'clap'], l_wrong: ['think', 'shake', 'tilt'],
        l_reflect: ['listen', 'peek', 'whisper'], l_done: ['happy', 'dance', 'cheer'], l_perfect: ['happy', 'spin', 'dance'] }[kind];
      text = T(fresh(V.teach[kind]), { ...c, title: shortT(ctx.title || '', 50), n: ctx.n ?? '', score: ctx.score ?? '' });
      mood = TM[0]; fidget = who === 'cegu' ? TM[2] : TM[1]; break;
    }
    case 'page': { const list = V.page[ctx.page]; if (!list) return build(who, 'tap', ctx); text = fresh(list); break; }
    default: return null;
  }
  return { text: T(text, c), actions, mood, fidget };
}

export function say(who, kind, ctx = {}) {
  const V = L[who];
  if (kind === 'greet') {
    const h = ctx.hour ?? new Date().getHours(), slot = ctx.swap ? 'swap' : ctx.again ? 'again' : greetSlot(h);
    const hi = T(fresh(V.greet[slot]), { call: ctx.call || WHO[who].call });
    let next = (h >= 23 || h < 4) ? 'night' : ctx.energy === 'low' ? 'low' : pick(hookKinds(ctx).filter(k => k !== 'cheer'));
    const body = build(who, next, ctx) || { text: '', actions: [] };
    return { text: hi + (body.text ? '\n' + body.text : ''), aside: asideFor(who, 0.5), actions: body.actions, mood: who === 'ngunguk' ? 'happy' : 'talk', fidget: who === 'ngunguk' ? 'wave' : 'paw' };
  }
  if (kind === 'tap') { const line = build(who, pick(hookKinds(ctx)), ctx); return { ...line, aside: asideFor(who, 0.25) }; }
  const line = build(who, kind, ctx);
  return line ? { ...line, aside: asideFor(who, kind === 'poke' ? 0.15 : 0.2) } : say(who, 'tap', ctx);
}
function asideFor(who, p) { return who === 'cegu' && Math.random() < p ? fresh(L.cegu.asides) : undefined; }

export const LINES = L;
