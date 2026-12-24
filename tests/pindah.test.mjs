// node tests/pindah.test.mjs: ke mana halaman lama pergi (js/pindah.js), dan pilihan Berta
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rute, caraPindah } from '../js/pindah.js';
import { tempat, URUT, SISI, NAMA, INDUK, sisiDari, mejaDari, PULAU3, NAMA_PULAU, pulauDari, jalanKeluar } from '../js/ruang.js';

const samping = (a, b, arah) => assert.deepEqual(rute(a, b), { gerak: 'samping', arah }, `${a} → ${b}`);
// maju di menu = halaman lama ke kiri, mundur = ke kanan
samping('learn', 'kerja', -1); samping('#/peta', '#/learn', 1); samping('radar', 'peta', -1); samping('radar', 'settings', -1); samping('settings', 'learn', 1); samping('', 'kerja', -1);
// masuk lebih dalam, lalu keluar lagi
for (const [a, b] of [['learn', 'lesson/u3l1'], ['radar', 'radar/item/x'], ['read', 'read/paper/x'], ['settings', 'perjalanan'], ['kerja', 'radar'], ['kerja', 'files'], ['kerja', 'kanvas']]) {
  assert.deepEqual(rute(a, b), { gerak: 'masuk', arah: -1 }, `${a} → ${b}`); samping(b, a, 1);
}
// tidak diantar: halaman yang sama, ganti bagian di dalamnya, atau alamat yang tidak dikenal
for (const [a, b] of [['radar', 'radar/pelacak'], ['radar/item/a', 'radar/item/b'], ['settings', 'connect/x'], ['files', 'kanvas'], ['setup', 'learn'], ['learn', 'entah'], ['learn', 'home'], ['ngobrol', 'learn']]) assert.equal(rute(a, b), null, `${a} → ${b}`);
// dari pelajaran langsung ke halaman lain tetap menyamping
samping('lesson/u1l1', 'radar', -1);
assert.equal(tempat('#/lesson/u1l1').page, 'learn'); assert.equal(tempat('#/perjalanan').dalam, true);
assert.equal(caraPindah(), 'antar');          // tanpa penyimpanan: bawaan
// Kanvas punya petaknya sendiri, tapi tinggal di Berkas; halaman Ngobrol yang lengkap ada di luar kedua dunia (dibuka dari obrolan di air terjun)
assert.deepEqual([tempat('#/kanvas').asal, tempat('#/kanvas').page, tempat('#/kanvas').dalam], ['kanvas', 'files', false]);
assert.deepEqual([tempat('#/ngobrol').page, tempat('#/ngobrol').i, tempat('#/ngobrol').dalam], ['ngobrol', -1, true]);
// Rimba disimpan dulu sejak 1.32: tidak ada di susunan mana pun (alamatnya membuka air terjun, js/app.js)
assert.equal(sisiDari('home'), null); assert.ok(!URUT.includes('home')); assert.equal(tempat('#/home').i, -1);
// tiap ruang ada di tepat satu sisi dan punya nama; hanya Kerja yang punya meja depan
for (const r of URUT) { assert.equal(SISI.filter(s => s.ke === r || s.ruang.includes(r)).length, 1, r); assert.ok(NAMA[r], r); }
for (const r of Object.values(INDUK)) assert.ok(URUT.includes(r), r);
assert.equal(sisiDari('peta').id, 'kerja'); assert.equal(mejaDari('peta'), 'kerja'); assert.equal(mejaDari('kerja'), null); assert.equal(mejaDari('home'), null);
// sejak 1.33 tidak ada dok: di kiri atas ada tiga tombol pulau, urut seperti letaknya di dunia, dan tiap halaman menampilkan dua di antaranya
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
assert.ok(!/id="tabbar"|class="dok"/.test(html), 'dok sudah tidak ada');
const tombol = [...html.matchAll(/<a href="#\/(\w+)" data-pulau="(\w+)"[^>]*>[\s\S]*?<span>([^<]+)<\/span>/g)].map(m => m.slice(1));
assert.deepEqual(tombol, PULAU3.map(p => [p, p, NAMA_PULAU[p]]), 'tombol pulau di index.html');
for (const [dari, ke] of [['#/learn', ['depan', 'kerja']], ['#/kerja', ['learn', 'depan']], ['#/radar', ['depan', 'kerja']], ['#/peta', ['depan', 'kerja']], ['#/read/paper/x', ['depan', 'kerja']], ['#/kanvas', ['depan', 'kerja']],
  ['#/learn/buku', ['learn', 'depan']], ['#/learn/tema', ['learn', 'depan']], ['#/lesson/u1l1', ['learn', 'depan']]]) assert.deepEqual(jalanKeluar(dari), ke, `tombol pulau di ${dari}`);
// halaman yang bukan milik Belajar maupun Kerja: pulang ke dunia yang terakhir dibuka, atau ke air terjun
assert.deepEqual(jalanKeluar('#/settings', 'kerja'), ['depan', 'kerja']); assert.deepEqual(jalanKeluar('#/settings', 'main'), ['learn', 'depan']); assert.deepEqual(jalanKeluar('#/perjalanan'), ['learn', 'depan']); assert.deepEqual(jalanKeluar('#/ngobrol', 'kerja'), ['depan', 'kerja']);
for (const k of [...new Set([...URUT, 'kerja', 'lesson', 'kanvas', 'ngobrol', 'perjalanan', 'connect'])]) { const j = jalanKeluar('#/' + k); assert.equal(j.length, 2, k); assert.ok(j.includes('depan'), `${k}: air terjun selalu bisa dituju`); assert.ok(PULAU3.indexOf(j[0]) < PULAU3.indexOf(j[1]), `${k}: urut kiri ke kanan`); }
// hanya muka sebuah pulau yang dilompati; bagian di dalamnya tidak
assert.deepEqual(['#/learn', 'learn', '#/depan', '', '#/', '#/kerja'].map(pulauDari), ['learn', 'learn', 'depan', 'depan', 'depan', 'kerja']);
for (const h of ['#/learn/buku', '#/learn/tema', '#/lesson/u1l1', '#/radar', '#/settings', '#/depan/ngobrol', '#/entah']) assert.equal(pulauDari(h), null, h);
// tiap ruang Kerja tetap punya pintu: pos di gambar Kemah (js/kerja.js menggambarnya dari SISI)
assert.deepEqual(SISI.find(s => s.id === 'kerja').ruang, ['radar', 'peta', 'read', 'files']);
assert.match(html, /<header class="hud"[\s\S]*href="#\/depan"[\s\S]*href="#\/peta"[\s\S]*href="#\/settings"[\s\S]*<\/header>/);
// ruang Koleksi (1.34): dilompati seperti pulau, letaknya di sisi Belajar, tetapi bukan salah satu dari tiga pulau
assert.equal(pulauDari('#/koleksi'), 'koleksi'); assert.ok(!PULAU3.includes('koleksi')); assert.deepEqual(jalanKeluar('#/koleksi'), ['learn', 'depan']);
console.log('pindah: ok');
