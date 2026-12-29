// node tests/pilih-model.test.mjs: Otomatis, model Claude, model Gemini, atau Bot (js/pilih-model.js), sampai ke server (Claude.gs di atas tiruan).
import assert from 'node:assert/strict';
import { dariSimpanan, kelompok, namaPilihan, pilihOtomatis, untukServer } from '../js/pilih-model.js';
import { susunHafalan } from '../js/hafalan.js';
import { buatServer } from './gas-mock.mjs';
let n = 0; const ok = (nama, f) => { f(); n++; console.log(' ok ', nama); };
const chat = { mode: 'bersama', text: 'Halo', turns: [], hour: 10, ingat: true, rumah: {} };

ok('bawaannya Otomatis; Bot yang sudah dipilih tetap; pilihan baru dihormati', () => {
  for (const s of [null, {}, { mesin: 'claude', claude: true }, { mesin: 'gemini' }, { v: 2, mesin: 'aneh' }]) assert.equal(dariSimpanan(s).mesin, 'auto');
  assert.equal(dariSimpanan({ mesin: 'bot' }).mesin, 'bot'); assert.deepEqual(dariSimpanan({ v: 2, mesin: 'claude', model: 'claude-haiku-5-5' }), { mesin: 'claude', model: 'claude-haiku-5-5' });
});
ok('Otomatis: yang ringan ke Bot, yang sungguh-sungguh ke AI', () => {
  for (const t of ['halo', 'Haiii kalian!', 'makasih ya', 'ada lelucon?', 'main yuk', 'ada tenggat dekat?', 'ada peluang baru?']) assert.equal(pilihOtomatis(t), 'bot', t);
  for (const t of ['halo, aku capek banget hari ini', 'aku sedih', 'aku kangen kalian', 'makasih ya, tapi aku masih bingung soal bab dua', 'menurutmu peluang riset di Sumba gimana kalau aku mulai dari tenun?', 'kenapa?', 'apa itu pluriverse', '']) assert.equal(pilihOtomatis(t), 'ai', t);
});
ok('Otomatis: pertanyaan yang nyaris sama dijawab dari ingatan, kecuali baru saja ditanyakan', () => {
  const hafalan = susunHafalan({ pasangan: [{ at: 1, q: 'Apa bedanya etnografi dan antropologi?', b: [{ s: 'cegu', x: 'Yang satu menulis.' }] }] });
  assert.equal(pilihOtomatis('apa beda etnografi dan antropologi', { hafalan }), pilihOtomatis('apa bedanya etnografi dan antropologi', { hafalan })); assert.equal(pilihOtomatis('apa bedanya etnografi dan antropologi', { hafalan }), 'bot');
  assert.equal(pilihOtomatis('apa bedanya etnografi dan antropologi', { hafalan, baru: ['Apa bedanya etnografi dan antropologi?'] }), 'ai'); assert.equal(pilihOtomatis('etnografi dan antropologi di Sumba', { hafalan }), 'ai');
});
ok('menu: model dari server, sisa jatah, dan yang belum bisa dipilih', () => {
  const s = buatServer({ claude: 'k' }), k = kelompok(s.minta('ngobrol.versi'), true); assert.deepEqual(k[1].isi.map(x => x.nama), ['Opus 5.6', 'Sonnet 5.6', 'Haiku 5.5']); assert.equal(k[2].isi[1].model, 'Gemini Helium'); assert.match(k[2].isi[1].ket, /Sisa 20/);
  assert.equal(namaPilihan({ mesin: 'claude', model: 'claude-sonnet-5-6' }, k), 'Sonnet 5.6'); assert.ok(kelompok(null, false)[1].isi.every(x => x.mati)); assert.ok(kelompok(null, false)[0].isi.every(x => !x.mati));
  assert.ok(kelompok(buatServer().minta('ngobrol.versi'), true)[1].isi.every(x => x.mati)); assert.equal(kelompok({ claude: { ada: true } }, true)[1].isi[0].model, '', 'server lama'); assert.equal(kelompok({ claude: { ada: true }, meter: { gemini: [{ nama: 'X', n: 0, batas: 5 }] } }, true)[2].isi.length, 1);
});
ok('server: model Claude yang dipilih dipakai, dengan harganya sendiri', () => {
  const s = buatServer({ claude: 'k' }), ids = []; s.st.claude = b => { ids.push(b.model); return {}; };
  for (const model of ['claude-haiku-5-5', 'claude-sonnet-5-6', 'claude-palsu']) s.minta('ngobrol', { ...chat, ...untukServer({ mesin: 'claude', model }) }); s.minta('ngobrol', { ...chat, ...untukServer({ mesin: 'auto', model: '' }) });
  assert.deepEqual(ids, ['claude-haiku-5-5', 'claude-sonnet-5-6', 'claude-opus-5-6', 'claude-opus-5-6']); assert.deepEqual(s.tab('Pemakaian AI').map(t => t['Biaya (USD)']), ['0.0003', '0.0070', '0.0140', '0.0140']);
  const u = s.minta('ngobrol.versi', { rinci: true }).meter.uji; assert.ok(!u || !u.model.length || u.model.length === 3);
});
ok('server: model Gemini yang dipilih dicoba dulu; kalau penuh, yang lain meneruskan', () => {
  const s = buatServer({ claude: 'k' }), g = { ...chat, ...untukServer({ mesin: 'gemini', model: 'Gemini 3.8 Flash' }) }; let r; for (let i = 0; i < 5; i++) { r = s.minta('ngobrol', g); assert.equal(r.model, 'Gemini 3.8 Flash'); }
  assert.equal(s.minta('ngobrol', g).model, 'Gemini Helium'); assert.equal(s.minta('ngobrol.versi').meter.gemini[0].nama, 'Gemini Helium'); assert.equal(s.minta('ngobrol', { ...chat, mesin: 'gemini' }).model, 'Gemini Helium');
});
ok('masa uji: tiap model Claude punya kolomnya sendiri, yang gagal masuk ke modelnya', () => {
  const s = buatServer({ claude: 'k' }); s.st.jam = Date.UTC(2026, 11, 30, 3); s.minta('ngobrol', chat); s.minta('ngobrol', { ...chat, mesin: 'claude', model: 'claude-haiku-5-5' }); s.st.claude = () => ({ henti: 'refusal', isi: '' }); s.minta('ngobrol', { ...chat, mesin: 'claude', model: 'claude-haiku-5-5' });
  assert.deepEqual(s.minta('ngobrol.versi', { rinci: true }).meter.uji.model.map(m => [m.nama, m.n, m.gagal]), [['Claude Haiku 5.5', 1, 1], ['Claude Opus 5.6', 1, 0]]);
});
console.log(`pilih-model: ${n} uji lulus`);
