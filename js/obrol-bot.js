// Bot: jawaban hafalan Ngunguk & Cegu untuk kotak obrolan di halaman depan (js/obrol.js). Tanpa AI, tanpa internet.
// Hampir semua kalimatnya dari lib/ngunguk-cegu/lines.js (isinya mengikuti sheet Dialog, lihat docs/ingatan-ngunguk-cegu.md).
// Di sini hanya aturannya: kata apa memanggil kalimat yang mana, siapa yang menjawab, dan tombol apa yang ikut ditawarkan.
// Yang ditulis di berkas ini sendiri hanya kalimat di KATA (untuk hal yang belum ada di sheet). Modul ini murni: diuji tests/obrol.test.mjs.
import { say, WHO } from '../lib/ngunguk-cegu/lines.js';
import { cariKenangan, cariMirip } from './hafalan.js';

/** [niat, pola]: yang pertama cocok yang dipakai. Polanya diuji pada pesan yang sudah dirapikan (huruf kecil, tanda baca menjadi spasi), jadi tulis "tebak tebakan", bukan "tebak-tebakan".
 *  Menambah niat: satu baris di sini dan satu `case` di jawabBot(). */
export const NIAT = [
  ['siapa', /\b(siapa (kamu|kalian)|(kamu|kalian) (itu )?siapa|bisa apa|(kamu|kalian|ini) bot|bot ya|pakai ai|gemini|claude|hafalan)\b/],
  ['makasih', /\b(makasih|terima ?kasih|trims|thanks?|thx|suwun|nuwun|tengkyu)\b/],
  ['sayang', /\b(sayang|kangen|rindu|love|peluk|gemas|gemes|imut|lucu banget|kalian keren|kalian hebat)\b/],
  ['lelucon', /\b(lelucon|lucu|jokes?|lawak|ngelawak|receh|tebak ?tebakan|hibur|ketawa|ngakak)\b/],
  ['fakta', /\b(fakta|tahukah|tau (nggak|gak|ga)|ceritakan|cerita dong|sejarah|antropolog\w*|etnograf\w*)\b/],
  ['malam', /\b(ngantuk|mau tidur|bobo|begadang|insomnia|susah tidur)\b/],
  ['lelah', /\b(cape|capek|lelah|letih|sedih|stres+|pusing|mumet|malas|males|bosan|bosen|galau|takut|cemas|khawatir|nangis|kesal|kesel|burn ?out|kewalahan|overwhelm\w*|gagal|ditolak|menyerah|nyerah|kesepian|sendirian)\b/],
  ['tenggat', /\b(deadline|tenggat|batas waktu|jatuh tempo|kapan tutup|pelacak)\b/],
  ['peluang', /\b(peluang|beasiswa|lowongan|phd|s3|doktor|doktoral|grant|hibah|funding|pendanaan|scholarship|fellowship)\b/],
  ['pelajaran', /\b(belajar|pelajaran|kuis|materi|pulau|unit)\b/],
  ['bacaan', /\b(baca|bacaan|paper|artikel|jurnal|makalah)\b/],
  ['berkas', /\b(berkas|file|unggah|upload|cv|dokumen|drive|catatan lapangan|rekaman)\b/],
  ['main', /\b(main|game|permainan|tangkap buah)\b/],
  ['kabar', /\b(apa kabar|kabarmu|kabar kalian|lagi apa|lagi ngapain|ngapain)\b/],
  ['sapa', /^(hai+|halo+|hello+|hi+|hey+|hei+|oi+|pagi+|siang+|sore+|malam+|selamat (pagi|siang|sore|malam)|assalamu ?alaikum|permisi|tes|test|p)\b/],
];
// kalimat yang belum ada di sheet Dialog. {call} = panggilan mereka untuk Berta.
const KATA = {
  bingung: {
    ngunguk: ['Hehe, yang itu aku belum hafal, {call}. Aku hafalnya soal peluang, pelajaran, bacaan, sama lelucon.', 'Waduh, itu di luar hafalanku. Kalau mau ngobrol yang nyambung, pilih Claude atau Gemini di atas ya. Nanti aku ikut hafal.'],
    cegu: ['Cegu belum punya jawaban untuk itu. Tapi Cegu mendengar.', 'Itu di luar hafalan Cegu. Tanyakan ke Claude atau Gemini di atas sekali, nanti Cegu ikut ingat.'],
  },
  makasih: { ngunguk: ['Sama-sama, {call}! Bayarnya pakai pisang ya. Hehe.', 'Sama-samaaa! Aku senang bisa bantu.'], cegu: ['Oyi. Sama-sama, {call}.', 'Sama-sama. Cegu di sini terus.'] },
  siapa: {
    ngunguk: ['Aku Ngunguk! Sekarang lagi mode hafalan, jadi jawabanku itu-itu aja. Tapi lucunya asli.'],
    cegu: ['Cegu. Di mode Bot kami menjawab dari hafalan dan dari obrolan kita yang dulu, tanpa internet. Kalau mau kami benar-benar menyimak, pilih Claude atau Gemini di atas.'],
  },
  ingat: { ngunguk: ['Eh, soal itu aku ingat, {call}! Catatanku:', 'Itu ada di ingatanku, {call}:'], cegu: ['Soal itu Cegu ingat sesuatu:', 'Cegu masih menyimpan yang ini:'] },
  main: { ngunguk: ['Main? MAU! Lempar buahnya, {call}, aku yang tangkap!'], cegu: ['Boleh. Cegu pegang keranjangnya.'] },
  tenggat: { ngunguk: ['Di pelacakmu belum ada tenggat yang dekat, {call}. Aman!'], cegu: ['Belum ada tenggat yang dekat di pelacakmu. Kita bisa bernapas.'] },
  peluang: { ngunguk: ['Aku belum pegang peluang baru, {call}. Mau lihat daftarnya bareng?'], cegu: ['Belum ada yang baru di tangan Cegu. Daftarnya tetap bisa kamu buka.'] },
  pelajaran: { ngunguk: ['Pelajaranmu udah beres semua, {call}! Mau jalan-jalan di kepulauannya?'], cegu: ['Semua pelajaranmu sudah selesai. Kepulauannya masih enak untuk dilihat lagi.'] },
  bacaan: { ngunguk: ['Bacaan hari ini belum kuambil, {call}. Kita lihat di ruang baca yuk?'], cegu: ['Bacaan hari ini belum Cegu siapkan. Ruang bacanya terbuka.'] },
};
const acak = a => a[Math.floor(Math.random() * a.length)], LAIN = { ngunguk: 'cegu', cegu: 'ngunguk' };
const RASA = { happy: 'senang', think: 'mikir', sleep: 'ngantuk' };
const rapi = t => ' ' + String(t || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim() + ' ';

/** Niat sebuah pesan ('lelucon', 'peluang', …), atau 'lain' kalau tidak ada pola yang cocok. */
export function niat(teks) { const t = rapi(teks).trim(); if (!t) return 'lain'; for (const [n, pola] of NIAT) if (pola.test(t)) return n; return 'lain'; }
/** Kalau pesannya menyebut salah satu dari mereka, dia yang menjawab. */
export function dipanggil(teks) { const t = rapi(teks), n = /\b(ngunguk|dedek)\b/.test(t), c = /\b(cegu|kakak cegu|kak cegu)\b/.test(t); return n === c ? null : n ? 'ngunguk' : 'cegu'; }

const dari = (w, l) => ({ siapa: w, teks: l.aside ? `${l.text}\n${l.aside}` : l.text, gerak: l.fidget || null, rasa: RASA[l.mood] || 'biasa' });
const kata = (w, apa, rasa = 'biasa', gerak = null) => ({ siapa: w, teks: acak(KATA[apa][w]).split('{call}').join(WHO[w].call), gerak, rasa });

/** Niat yang jawabannya harus dari keadaan sekarang atau perlu kelembutan: tidak pernah diganti jawaban lama. */
const TETAP = new Set(['siapa', 'makasih', 'sayang', 'lelucon', 'malam', 'lelah', 'tenggat', 'peluang', 'main', 'kabar']), MIRIP = .5, SANGAT_MIRIP = .72;
/** Dari obrolan AI yang dulu, atau null. n = niat pesannya: kalau ada hafalan bawaan yang cocok, obrolan lamanya harus sangat mirip. */
function dariIngatan(teks, h, n, w, sebut) {
  if (!h || NIAT.some(([a, pola]) => TETAP.has(a) && pola.test(rapi(teks).trim()))) return null; const m = cariMirip(h, teks), pilih = m && m.nilai >= (n === 'lain' ? MIRIP : SANGAT_MIRIP) ? m.p.b.filter(b => !sebut || b.s === sebut) : [];
  if (pilih.length) return { balasan: pilih.slice(0, 3).map(b => ({ siapa: b.s, teks: b.x, gerak: b.s === 'cegu' ? 'nod' : 'bounce', rasa: 'biasa' })), aksi: [], ingatan: { jenis: 'obrolan', at: m.p.at } };
  const k = n === 'lain' && cariKenangan(h, teks); if (!k) return null; const s = sebut || (k.m === 'ngunguk' || k.m === 'cegu' ? k.m : w), b = kata(s, 'ingat', 'biasa', s === 'cegu' ? 'nod' : 'peek');
  return { balasan: [{ ...b, teks: `${b.teks} ${k.r}` }], aksi: [], ingatan: { jenis: 'kenangan' } };
}

/**
 * Jawaban hafalan untuk satu pesan.
 * ctx: lihat konteksUcapan() di js/asisten.js (hour, opp, newCount, deadline, lesson, paper, jokes, energy).
 * o.utama: siapa yang lebih dulu menjawab (bawaan: acak; kalah oleh nama yang disebut di pesannya) · o.paksa: niat yang dipaksakan (tombol "Lagi dong") · o.bingung: sudah berapa kali mereka tidak paham · o.hafalan: bahan dari obrolan AI yang dulu (js/hafalan.js).
 * → { niat, balasan: [{ siapa, teks, gerak, rasa }], aksi: [{ label, href } | { label, act }], ingatan? } (ingatan: jawabannya dari obrolan atau kenangan lama)
 */
export function jawabBot(teks, ctx = {}, o = {}) {
  const n = o.paksa || niat(teks), sebut = dipanggil(teks), w = sebut || o.utama || (Math.random() < .5 ? 'ngunguk' : 'cegu'), l = LAIN[w], c = { ...ctx, call: undefined };
  const baris = (siapa, kind) => say(siapa, kind, c), satu = (kind, lawan) => { const a = baris(w, kind), b = [dari(w, a)]; if (lawan && !sebut) b.push(lawan); return { balasan: b, aksi: a.actions || [] }; };
  const kosong = (apa, aksi) => ({ balasan: [kata(w, apa)], aksi });
  const lama = o.paksa ? null : dariIngatan(teks, o.hafalan, n, w, sebut); if (lama) return { niat: 'ingatan', ...lama };
  let hasil;
  switch (n) {
    case 'sapa': case 'kabar': { const a = baris(w, 'greet'), b = [dari(w, a)]; if (!sebut) b.push({ siapa: l, teks: baris(l, 'greet').text.split('\n')[0], gerak: l === 'cegu' ? 'paw' : 'wave', rasa: 'senang' }); hasil = { balasan: b, aksi: a.actions || [] }; break; }
    case 'lelucon': hasil = satu('joke'); break;
    case 'fakta': hasil = satu('fact'); break;
    case 'malam': hasil = satu('night'); break;
    case 'lelah': { const larut = ctx.hour >= 23 || ctx.hour < 4, a = baris('cegu', larut ? 'night' : 'low'), b = baris('ngunguk', 'cheer'); hasil = { balasan: sebut ? [dari(sebut, sebut === 'cegu' ? a : b)] : [dari('cegu', a), dari('ngunguk', b)], aksi: [] }; break; }
    case 'sayang': hasil = { balasan: sebut ? [dari(sebut, baris(sebut, 'cheer'))] : [dari('ngunguk', baris('ngunguk', 'cheer')), dari('cegu', baris('cegu', 'cheer'))], aksi: [] }; break;
    case 'tenggat': hasil = ctx.deadline && ctx.deadline.days != null ? satu('deadline') : kosong('tenggat', [{ label: 'Buka pelacak', href: '#/radar/tracker' }]); break;
    case 'peluang': hasil = ctx.opp ? satu(ctx.newCount > 1 && Math.random() < .35 ? 'oppMany' : 'opp') : kosong('peluang', [{ label: 'Semua peluang', href: '#/radar' }]); break;
    case 'pelajaran': hasil = ctx.lesson ? satu('lesson') : kosong('pelajaran', [{ label: 'Ke Belajar', href: '#/learn' }]); break;
    case 'bacaan': hasil = ctx.paper ? satu('paper') : kosong('bacaan', [{ label: 'Ruang baca', href: '#/read' }]); break;
    case 'berkas': hasil = satu('upload'); break;
    case 'main': hasil = { balasan: sebut ? [kata(sebut, 'main', 'senang')] : [kata('ngunguk', 'main', 'senang', 'bounce'), kata('cegu', 'main')], aksi: [{ label: 'Main tangkap buah', act: 'main' }] }; break;
    case 'makasih': hasil = { balasan: sebut ? [kata(sebut, 'makasih', 'senang')] : [kata('ngunguk', 'makasih', 'senang', 'wiggle'), kata('cegu', 'makasih', 'senang', 'nod')], aksi: [] }; break;
    case 'siapa': hasil = { balasan: sebut ? [kata(sebut, 'siapa')] : [kata('ngunguk', 'siapa', 'senang', 'wave'), kata('cegu', 'siapa')], aksi: [] }; break;
    default: {      // tidak paham: jujur dua kali pertama, sesudah itu cukup menawarkan hal yang paling berguna sekarang
      const a = baris(sebut ? w : l, 'tap'), b = (o.bingung || 0) < 2 ? [kata(w, 'bingung', 'mikir', w === 'cegu' ? 'tilt' : 'peek')] : [];
      if (!sebut || !b.length) b.push(dari(sebut ? w : l, a)); hasil = { balasan: b, aksi: a.actions || [] };
    }
  }
  return { niat: NIAT.some(x => x[0] === n) ? n : 'lain', ...hasil };
}
