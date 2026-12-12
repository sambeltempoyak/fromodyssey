// Uji ringan aksi belajar.tanggap (apps-script/Code.gs v5 + lib/ngunguk-cegu/server/Ngobrol.gs) di Node dengan tiruan Apps Script.
// Bukan pengganti uji di Apps Script asli: Gemini dan Drive di sini palsu.
import fs from 'node:fs'; import vm from 'node:vm'; import assert from 'node:assert/strict';
const props = { GEMINI_API_KEY: 'x', NGOBROL_AKTIF: 'ya' };
const soul = JSON.parse(fs.readFileSync(new URL('../lib/ngunguk-cegu/soul/soul.json', import.meta.url), 'utf8'));
const calls = [];
let reply = { balasan: [{ siapa: 'ngunguk', teks: 'Aku suka bagian "suara hujan di pondok"!', gerak: 'bounce', rasa: 'senang' }, { siapa: 'cegu', teks: 'Tapi siapa yang merasa aneh, kamu atau mereka? Coba tulis itu.', gerak: 'nod', rasa: 'tenang' }] };
let status = 200;
const ctx = {
  console, JSON, Date, Math, String, Number, Array, Object, parseInt, isNaN,
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] ?? null, setProperty: (k, v) => { props[k] = v; }, deleteProperty: k => { delete props[k]; } }) },
  CacheService: { getScriptCache: () => ({ get: () => null, put: () => {} }) },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  Utilities: { formatDate: (d, tz, f) => f === 'H' ? '10' : f === 'HH:mm:ss' ? '10:00:00' : '2026-12-12', sleep() {} },
  DriveApp: { getFolderById() { throw new Error('tanpa Drive di uji'); } },
  ContentService: { createTextOutput: t => ({ t, setMimeType() { return this; } }), MimeType: { JSON: 1 } },
  UrlFetchApp: { fetch(url, o) {
    if (/soul\.json/.test(url)) return { getResponseCode: () => 200, getContentText: () => JSON.stringify(soul) };
    const body = JSON.parse(o.payload); calls.push({ url, body });
    return { getResponseCode: () => status, getContentText: () => status === 200 ? JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(reply) }] } }], usageMetadata: { totalTokenCount: 900 } }) : '{"error":{"message":"quota"}}' };
  } },
};
vm.createContext(ctx);
const code = fs.readFileSync(new URL('../apps-script/Code.gs', import.meta.url), 'utf8');
const ng = fs.readFileSync(new URL('../lib/ngunguk-cegu/server/Ngobrol.gs', import.meta.url), 'utf8');
vm.runInContext(code + '\n' + ng + '\nthis.__t={belajarTanggap_, VERSION};', ctx);
const T = ctx.__t;
let n = 0; const ok = (name, fn) => { fn(); n++; console.log(' ok ', name); };

ok('versi server 5', () => assert.equal(T.VERSION, 5));
ok('jawaban kosong ditolak tanpa memanggil Gemini', () => {
  const r = T.belajarTanggap_({ q: 'Apa?', jawab: '  ' }); assert.equal(r.ok, false); assert.equal(calls.length, 0);
});
ok('tanggapan pertama: jiwa + tugas + jawaban di system, balasan bersih', () => {
  const r = T.belajarTanggap_({ judul: 'Apa yang ditanyakan antropologi', unit: 'Dasar', isi: 'Ingold: antropologi bukan hanya etnografi', q: 'Kapan yang wajar terasa aneh?', hint: 'Mulai dari momen konkret', jawab: 'Waktu hujan di pondok di Bukit Duabelas…', turns: [] });
  assert.equal(r.ok, true, JSON.stringify(r)); assert.equal(r.balasan.length, 2); assert.equal(r.balasan[1].siapa, 'cegu');
  const sys = calls[0].body.systemInstruction.parts[0].text;
  assert.match(sys, /Tugas sekarang: teman belajar/); assert.match(sys, /Waktu hujan di pondok/); assert.match(sys, /Ingold/);
  assert.ok(sys.indexOf('## Tugas sekarang') < sys.lastIndexOf('## Format'), 'format tetap paling akhir');
  assert.match(calls[0].url, /gemini-4-hydrogen/, 'mulai dari model teratas di daftar');
  const last = calls[0].body.contents.at(-1); assert.equal(last.role, 'user'); assert.match(last.parts[0].text, /Gimana menurut kalian/);
});
ok('diskusi lanjutan membawa giliran sebelumnya', () => {
  calls.length = 0;
  const r = T.belajarTanggap_({ judul: 'X', q: 'Q', jawab: 'J', turns: [{ role: 'ngunguk', text: 'Hai' }, { role: 'cegu', text: 'Kenapa?' }], text: 'Karena aku orang kota.' });
  assert.equal(r.ok, true); const c = calls[0].body.contents;
  assert.equal(c[0].role, 'user'); assert.equal(c.at(-1).parts[0].text.includes('Karena aku orang kota.'), true);
});
ok('kuota habis di semua model → sibuk, pesan ramah', () => {
  status = 429; calls.length = 0;
  const r = T.belajarTanggap_({ judul: 'X', q: 'Q', jawab: 'J' });
  assert.equal(r.ok, false); assert.equal(r.sibuk, true); assert.match(r.error, /Claude/); assert.ok(calls.length >= 1);
  status = 200;
});
ok('Ngobrol dimatikan → mati', () => {
  props.NGOBROL_AKTIF = 'tidak'; const r = T.belajarTanggap_({ q: 'Q', jawab: 'J' }); assert.equal(r.mati, true); props.NGOBROL_AKTIF = 'ya';
});
console.log(`\n${n} uji lulus`);

// sync: dua perubahan catatan di hari yang sama (diskusi lanjut di HP) → yang `upd`-nya lebih baru menang
const { mergeLearning } = await import('../js/sync-merge.js');
{
  const a = { notes: { 'l:1': { text: 'J', at: '2026-12-12', upd: 100, diskusi: [] } } };
  const b = { notes: { 'l:1': { text: 'J', at: '2026-12-12', upd: 200, diskusi: [{ role: 'cegu', text: 'hai' }] } } };
  assert.equal(mergeLearning(a, b).state.notes['l:1'].diskusi.length, 1);
  assert.equal(mergeLearning(b, a).state.notes['l:1'].diskusi.length, 1);
  const old = { notes: { 'l:1': { text: 'lama', at: '2026-12-11' } } };
  assert.equal(mergeLearning(old, b).state.notes['l:1'].upd, 200);
  console.log(' ok  sinkron: diskusi terbaru di hari yang sama menang');
}
