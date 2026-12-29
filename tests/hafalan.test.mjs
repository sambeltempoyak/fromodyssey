// node tests/hafalan.test.mjs: Bot belajar dari obrolan AI (js/hafalan.js + igHafalan_ di server) dan layar pemakaian (js/pakai.js lewat server tiruan).
import assert from 'node:assert/strict';
import { cariKenangan, cariMirip, susunHafalan } from '../js/hafalan.js';
import { jawabBot } from '../js/obrol-bot.js';
import { buatServer } from './gas-mock.mjs';
let n = 0; const ok = (nama, f) => { f(); n++; console.log(' ok ', nama); };
const b = (x, s = 'cegu') => [{ s, x }], P = (q, x, s) => ({ at: 1, q, b: b(x, s) });
const H = susunHafalan({ pasangan: [
  P('Gimana cara menulis catatan lapangan yang bagus?', 'Tulis yang kamu dengar dulu, baru yang kamu tafsirkan.'), P('Aku suka kopi Toraja', 'Harumnya sampai sini.', 'ngunguk'), P('Apa bedanya etnografi dan antropologi?', 'Etnografi menulis, antropologi bertanya bersama.'),
  P('Menurut kalian hujan di hutan itu bunyinya apa?', 'Seperti ribuan tepuk tangan kecil.'), P('jadwal menulis bab pertama', 'Besok pagi kita mulai ya.'), P('hai kalian', 'Hai juga.'), P('Aku ingin belajar tenun ikat Sumba', 'Mulai dari namanya dulu.') ],
  kenangan: [{ j: 'Bukit Duabelas', r: 'Berta pernah mengajar anak rimba di Bukit Duabelas.', m: 'cegu' }] });
const bot = (t, o = {}) => jawabBot(t, { hour: 10 }, { hafalan: H, ...o });

ok('pertanyaan yang mirip dijawab dengan jawaban yang dulu', () => {
  for (const t of ['cara menulis catatan lapangan yang bagus gimana ya', 'Gimana menulis catatan lapangan bagus?']) assert.match(bot(t).balasan[0].teks, /kamu dengar dulu/, t);
  assert.match(bot('bunyi hujan di hutan').balasan[0].teks, /tepuk tangan/); assert.equal(bot('bunyi hujan di hutan').niat, 'ingatan'); assert.match(bot('apa beda etnografi dan antropologi').balasan[0].teks, /bertanya bersama/);
});
ok('yang tidak cukup mirip tidak dijawab asal-asalan', () => { for (const t of ['aku suka film horor', 'hujan', 'catatan utang warung', 'kopi', 'xyzzy plugh', '', 'menulis lagu untuk hujan badai semalam']) assert.notEqual(bot(t).niat, 'ingatan', t); });
ok('kalimat kebalikannya bukan pertanyaan yang sama', () => { assert.equal(bot('aku suka kopi toraja').niat, 'ingatan'); assert.notEqual(bot('aku nggak suka kopi toraja').niat, 'ingatan'); });
ok('jawaban yang hanya benar hari itu dan sapaan pendek tidak dihafal', () => { assert.equal(H.pasangan.length, 5); assert.equal(cariMirip(H, 'jadwal menulis bab pertama')?.nilai >= .5, false); });
ok('niat yang perlu keadaan sekarang atau kelembutan tidak diganti jawaban lama', () => {
  const h = susunHafalan({ pasangan: [P('aku capek menulis tesis', 'Ayo push terus!'), P('ada beasiswa antropologi Belanda', 'Ada, yang di Leiden.')] });
  assert.equal(jawabBot('aku capek menulis tesis', {}, { hafalan: h }).niat, 'lelah'); assert.notEqual(jawabBot('ada beasiswa antropologi Belanda', {}, { hafalan: h }).niat, 'ingatan');
});
ok('yang disebut namanya saja yang menjawab', () => { assert.notEqual(bot('Ngunguk, bunyi hujan di hutan').niat, 'ingatan'); assert.equal(bot('Cegu, bunyi hujan di hutan').balasan[0].siapa, 'cegu'); });
ok('kenangan: topiknya disebut, ringkasannya dibacakan', () => { const j = bot('kamu ingat bukit duabelas?'); assert.match(j.balasan[0].teks, /anak rimba/); assert.equal(j.ingatan.jenis, 'kenangan'); assert.equal(cariKenangan(H, 'gunung'), null); });
ok('tanpa hafalan: persis seperti dulu', () => assert.equal(jawabBot('bunyi hujan di hutan', {}, {}).niat, 'lain'));

const chat = { mode: 'bersama', turns: [], hour: 10, ingat: true, rumah: {} };
ok('server: obrolan AI jadi hafalan, terbaru dulu; rahasia, kolom Bot "tidak", dan yang dilupakan tidak ikut', () => {
  const s = buatServer(); s.ctx.pasangIngatan(); s.st.jam = Date.UTC(2026, 11, 29, 3); const kirim = (text, x = {}) => { s.st.jam += 60000; s.minta('ngobrol', { ...chat, text, ...x }); };
  kirim('Bunyi hujan di hutan'); kirim('RAHASIAKU soal hujan', { ingat: false }); kirim('Kopi Toraja enak'); kirim('mantan pacar lama bernama Budi'); kirim('jangan dihafal ya kalimat ini'); kirim('p'.repeat(300));
  s.ctx.ngWrite_('', 'INDEX.json', JSON.stringify({ v: 1, notes: [{ id: 'a', title: 'mantan pacar Budi', gist: '', forgotten: true }, { id: 'b', title: 'Hujan', gist: 'Berta suka hujan', who: 'cegu' }] })); s.cache['ng.index'] = undefined; delete s.cache['ng.index'];
  const l = s.lembar('Obrolan'); l.baris[0].push('Bot'); l.baris.find(r => r && /jangan dihafal/.test(r[4]))[7] = 'tidak';
  const h = s.minta('ingatan.hafalan'); assert.deepEqual(h.pasangan.map(p => p.q), ['Kopi Toraja enak', 'Bunyi hujan di hutan']); assert.deepEqual(h.pasangan[0].b.map(x => x.s), ['ngunguk', 'cegu']); assert.deepEqual(h.kenangan, [{ j: 'Hujan', r: 'Berta suka hujan', m: 'cegu' }]); assert.doesNotMatch(JSON.stringify(h), /RAHASIAKU/);
});
ok('server: meteran Claude per bulan, Gemini per hari, pesan per hari, dan jawaban terakhir', () => {
  const s = buatServer({ claude: 'k' }); s.st.jam = Date.UTC(2026, 11, 29, 14); s.minta('ngobrol', { ...chat, text: 'a' }); s.st.jam += 60000; s.minta('ngobrol', { ...chat, text: 'b', mesin: 'gemini' });
  const m = s.minta('ngobrol.versi', { rinci: true }).meter; assert.equal(m.claude.batas, 50); assert.equal(m.claude.n, 1); assert.equal(m.claude.sampai, Date.UTC(2027, 0, 1));
  assert.deepEqual(m.gemini[0], { nama: 'Gemini Helium', n: 1, batas: 20, cadangan: false, habis: false }); assert.ok(m.gemini.some(x => x.cadangan)); assert.equal(m.geminiSampai, Date.UTC(2026, 11, 30, 8)); assert.equal(m.pesan.n, 2); assert.equal(m.pesan.sampai, Date.UTC(2026, 11, 29, 17));
  assert.deepEqual(m.akhir.map(a => [a.nama, a.masuk, a.total]), [['Gemini Helium', 0, 900], ['Claude Opus 5.6', 1000, 0]]); assert.equal(m.akhir[1].at, Date.UTC(2026, 11, 29, 14));
  assert.equal(s.minta('ngobrol.versi').meter.akhir, undefined); assert.equal(buatServer().minta('ngobrol.versi').meter.claude, null);
});
console.log(`hafalan: ${n} uji lulus`);
