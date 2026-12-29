// node tests/obrol.test.mjs: Bot di kotak obrolan halaman depan (js/obrol-bot.js). Jawabannya hafalan, tanpa AI dan tanpa internet.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NIAT, niat, dipanggil, jawabBot } from '../js/obrol-bot.js';
import { WHO } from '../lib/ngunguk-cegu/lines.js';
import { JOKES } from '../js/jokes.js';

let n = 0; const ok = (nama, f) => { try { f(); n++; } catch (e) { console.error('GAGAL:', nama); throw e; } };
const CTX = {
  name: 'Berta', hour: 10, energy: 'ok', jokes: JOKES, newCount: 3,
  opp: { title: 'Beasiswa Uji Coba', href: '#/radar/item/uji', days: 12 }, deadline: { title: 'Hibah Uji Coba', days: 6, href: '#/radar/tracker' },
  lesson: { title: 'Kerajinan catatan lapangan', href: '#/lesson/u9l1' }, paper: { title: 'Makalah Uji Coba', year: 2024, href: '#/read/hari-ini' },
};
const berulang = (f, kali = 40) => { for (let i = 0; i < kali; i++) f(i); };
/** Bentuk yang dijanjikan ke js/obrol.js, dan tidak ada tempelan yang bocor ke kalimatnya. */
function rapi(j, pesan) {
  assert.ok(NIAT.some(x => x[0] === j.niat) || j.niat === 'lain', pesan);
  assert.ok(j.balasan.length >= 1 && j.balasan.length <= 2, `${pesan}: ${j.balasan.length} balasan`);
  for (const b of j.balasan) {
    assert.ok(b.siapa === 'ngunguk' || b.siapa === 'cegu', pesan); assert.equal(typeof b.teks, 'string'); assert.ok(b.teks.trim().length > 1, pesan);
    assert.doesNotMatch(b.teks, /\bundefined\b|\bnull\b|\{\w+\}|\[object/, `${pesan}: ${b.teks}`); assert.equal(typeof b.rasa, 'string');
  }
  assert.ok(Array.isArray(j.aksi), pesan);
  for (const a of j.aksi) { assert.ok(a.label, pesan); assert.ok(a.act ? ['main', 'joke', 'fact'].includes(a.act) : /^#\//.test(a.href), `${pesan}: ${JSON.stringify(a)}`); }
}

ok('niat: kata apa memanggil jawaban yang mana', () => {
  const T = {
    sapa: ['halo', 'Haiii!', 'Selamat pagi', 'pagi kalian', 'tes'], kabar: ['apa kabar?', 'kalian lagi ngapain'], lelucon: ['ada lelucon?', 'hibur aku dong', 'tebak-tebakan yuk'],
    fakta: ['cerita dong', 'ada fakta antropologi?'], malam: ['aku ngantuk', 'begadang lagi nih'], lelah: ['aku capek banget', 'lamaranku ditolak', 'lagi kewalahan'],
    tenggat: ['deadline terdekat kapan?', 'ada tenggat minggu ini?'], peluang: ['ada beasiswa baru?', 'info PhD dong', 'hibah riset'], pelajaran: ['mau belajar', 'lanjut pelajaran'],
    bacaan: ['ada bacaan hari ini?', 'paper apa yang bagus'], berkas: ['unggah CV', 'catatan lapangan ditaruh di mana'], main: ['main yuk', 'tangkap buah'],
    makasih: ['makasih ya', 'Terima kasih!', 'suwun'], sayang: ['kangen kalian', 'kalian keren'], siapa: ['kalian siapa sih?', 'ini bot ya', 'kamu pakai Gemini?'],
    lain: ['', '   ', 'xyzzy plugh', '12345', '🙂'],
  };
  for (const [mau, daftar] of Object.entries(T)) for (const t of daftar) assert.equal(niat(t), mau, JSON.stringify(t));
  // urutan: yang lebih khusus menang
  assert.equal(niat('makasih, kalian lucu banget'), 'makasih'); assert.equal(niat('aku capek belajar'), 'lelah'); assert.equal(niat('deadline beasiswa'), 'tenggat');
});

ok('dipanggil: yang disebut namanya yang menjawab', () => {
  assert.equal(dipanggil('Ngunguk, ada lelucon?'), 'ngunguk'); assert.equal(dipanggil('dedek lagi apa'), 'ngunguk'); assert.equal(dipanggil('kak cegu apa kabar'), 'cegu'); assert.equal(dipanggil('CEGU!'), 'cegu');
  assert.equal(dipanggil('ngunguk dan cegu'), null); assert.equal(dipanggil('halo'), null); assert.equal(dipanggil(''), null);
});

ok('jawaban: selalu satu atau dua balasan yang utuh, apa pun pesannya dan apa pun yang sedang ada', () => {
  const PESAN = ['halo', 'apa kabar', 'ada lelucon?', 'cerita dong', 'aku ngantuk', 'aku capek', 'deadline kapan', 'ada beasiswa?', 'mau belajar', 'ada bacaan?', 'unggah cv', 'main yuk', 'makasih', 'kangen', 'kalian siapa', 'xyzzy', '', 'Cegu, aku capek', 'Ngunguk main yuk'];
  for (const ctx of [CTX, {}, { hour: 2 }, { ...CTX, energy: 'low' }, { ...CTX, opp: null, lesson: null, paper: null, deadline: null }])
    for (const p of PESAN) berulang(i => rapi(jawabBot(p, ctx, { utama: i % 2 ? 'ngunguk' : 'cegu', bingung: i % 4 }), `${JSON.stringify(p)} ${Object.keys(ctx)}`), 12);
});

ok('yang disebut namanya menjawab sendirian, dengan panggilannya sendiri untuk Berta', () => {
  berulang(() => {
    for (const p of ['Cegu, makasih ya', 'Cegu, aku capek', 'Cegu main yuk', 'kak cegu kalian siapa', 'cegu, kangen']) { const j = jawabBot(p, CTX); assert.deepEqual(j.balasan.map(b => b.siapa), ['cegu'], p); }
    for (const p of ['Ngunguk, makasih ya', 'Ngunguk halo', 'dedek, ada lelucon?']) { const j = jawabBot(p, CTX); assert.deepEqual(j.balasan.map(b => b.siapa), ['ngunguk'], p); }
  });
  const semua = w => { const s = new Set(); berulang(() => s.add(jawabBot(`${w}, makasih`, CTX).balasan[0].teks), 60); return [...s].join(' '); };
  assert.match(semua('ngunguk'), new RegExp(WHO.ngunguk.call)); assert.match(semua('cegu'), new RegExp(`\\b${WHO.cegu.call}\\b`)); assert.doesNotMatch(semua('cegu'), /Kak Berta/);
});

ok('tanpa nama: yang ditunjuk o.utama menjawab lebih dulu', () => {
  berulang(() => { for (const w of ['ngunguk', 'cegu']) for (const p of ['ada lelucon?', 'halo', 'ada beasiswa?', 'xyzzy']) assert.equal(jawabBot(p, CTX, { utama: w }).balasan[0].siapa, w, `${p} ${w}`); });
});

ok('yang sedang ada ikut disebut: peluang, tenggat, pelajaran, bacaan', () => {
  const sebut = (p, pola) => { let kena = 0; berulang(() => { if (pola.test(jawabBot(p, CTX).balasan.map(b => b.teks).join(' '))) kena++; }, 30); assert.ok(kena > 0, `${p}: tidak pernah menyebut ${pola}`); };
  sebut('ada beasiswa?', /Beasiswa Uji Coba|3 peluang|peluang baru/); sebut('deadline kapan', /Hibah Uji Coba/); sebut('mau belajar', /Kerajinan catatan lapangan/); sebut('ada bacaan?', /Makalah Uji Coba/);
  berulang(() => {
    assert.ok(jawabBot('mau belajar', CTX).aksi.some(a => a.href === CTX.lesson.href)); assert.ok(jawabBot('ada bacaan?', CTX).aksi.some(a => a.href === CTX.paper.href));
    assert.ok(jawabBot('deadline kapan', CTX).aksi.some(a => a.href === '#/radar/tracker'));
  }, 10);
});

ok('kalau belum ada apa-apa, mereka bilang begitu dan menunjukkan pintunya', () => {
  const pintu = { 'deadline kapan': '#/radar/tracker', 'ada beasiswa?': '#/radar', 'mau belajar': '#/learn', 'ada bacaan?': '#/read' };
  for (const [p, href] of Object.entries(pintu)) berulang(() => { const j = jawabBot(p, { hour: 10 }); assert.equal(j.balasan.length, 1, p); assert.deepEqual(j.aksi.map(a => a.href), [href], p); }, 10);
});

ok('main: tombolnya membuka permainan buah', () => { berulang(() => assert.deepEqual(jawabBot('main yuk', CTX).aksi, [{ label: 'Main tangkap buah', act: 'main' }]), 10); });

ok('lelah: Cegu menenangkan dulu, Ngunguk menyemangati; larut malam Cegu mengajak tidur', () => {
  berulang(() => { assert.deepEqual(jawabBot('aku capek banget', CTX).balasan.map(b => b.siapa), ['cegu', 'ngunguk']); assert.deepEqual(jawabBot('aku capek banget', { ...CTX, hour: 1 }).balasan.map(b => b.siapa), ['cegu', 'ngunguk']); }, 10);
});

ok('tidak paham: jujur dua kali, sesudah itu cukup menawarkan sesuatu', () => {
  berulang(() => {
    const a = jawabBot('xyzzy plugh', CTX, { utama: 'ngunguk', bingung: 0 }); assert.equal(a.niat, 'lain'); assert.equal(a.balasan.length, 2); assert.match(a.balasan[0].teks, /hafal/i); assert.equal(a.balasan[1].siapa, 'cegu');
    const b = jawabBot('xyzzy plugh', CTX, { utama: 'ngunguk', bingung: 2 }); assert.equal(b.balasan.length, 1); assert.doesNotMatch(b.balasan[0].teks, /di luar hafalan|belum hafal|belum punya jawaban/);
  }, 20);
});

ok('tombol "Lagi dong": niatnya dipaksa, apa pun tulisannya', () => {
  berulang(() => { assert.equal(jawabBot('Lagi dong', CTX, { paksa: 'lelucon' }).niat, 'lelucon'); assert.equal(jawabBot('Satu lagi', CTX, { paksa: 'fakta' }).niat, 'fakta'); }, 10);
});

ok('modulnya murni: tidak menyimpan dan tidak mengirim apa pun', () => {
  const src = readFileSync(new URL('../js/obrol-bot.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /\bfetch\s*\(|XMLHttpRequest|WebSocket|localStorage|sessionStorage|indexedDB|navigator\.|document\.|import\s*\(/);
  assert.deepEqual([...src.matchAll(/^import .* from '([^']+)';$/gm)].map(m => m[1]), ['../lib/ngunguk-cegu/lines.js', './hafalan.js']);
});

console.log(`obrol: ${n} uji lulus`);
