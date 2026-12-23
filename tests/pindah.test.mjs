// node tests/pindah.test.mjs: ke mana halaman lama pergi (js/pindah.js), dan pilihan Berta
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rute, caraPindah } from '../js/pindah.js';
import { tempat, URUT, SISI, NAMA, INDUK, sisiDari, mejaDari } from '../js/ruang.js';

const samping = (a, b, arah) => assert.deepEqual(rute(a, b), { gerak: 'samping', arah }, `${a} → ${b}`);
// maju di menu = halaman lama ke kiri, mundur = ke kanan
samping('learn', 'home', -1); samping('#/peta', '#/learn', 1); samping('radar', 'peta', -1); samping('radar', 'settings', -1); samping('settings', 'home', 1); samping('', 'kerja', -1);
// masuk lebih dalam, lalu keluar lagi
for (const [a, b] of [['learn', 'lesson/u3l1'], ['radar', 'radar/item/x'], ['read', 'read/paper/x'], ['settings', 'perjalanan'], ['home', 'ngobrol'], ['kerja', 'radar'], ['kerja', 'files'], ['kerja', 'kanvas']]) {
  assert.deepEqual(rute(a, b), { gerak: 'masuk', arah: -1 }, `${a} → ${b}`); samping(b, a, 1);
}
// tidak diantar: halaman yang sama, ganti bagian di dalamnya, atau alamat yang tidak dikenal
for (const [a, b] of [['radar', 'radar/pelacak'], ['radar/item/a', 'radar/item/b'], ['settings', 'connect/x'], ['files', 'kanvas'], ['setup', 'learn'], ['learn', 'entah']]) assert.equal(rute(a, b), null, `${a} → ${b}`);
// dari pelajaran langsung ke halaman lain tetap menyamping
samping('lesson/u1l1', 'radar', -1);
assert.equal(tempat('#/lesson/u1l1').page, 'learn'); assert.equal(tempat('#/perjalanan').dalam, true);
assert.equal(caraPindah(), 'antar');          // tanpa penyimpanan: bawaan
// Kanvas punya petaknya sendiri, tapi tinggal di Berkas; Ngobrol di dalam Rimba
assert.deepEqual([tempat('#/kanvas').asal, tempat('#/kanvas').page, tempat('#/kanvas').dalam], ['kanvas', 'files', false]);
assert.deepEqual([tempat('#/ngobrol').page, tempat('#/ngobrol').dalam], ['home', true]);
// tiap ruang ada di tepat satu sisi dan punya nama; hanya Kerja yang punya meja depan
for (const r of URUT) { assert.equal(SISI.filter(s => s.ke === r || s.ruang.includes(r)).length, 1, r); assert.ok(NAMA[r], r); }
for (const r of Object.values(INDUK)) assert.ok(URUT.includes(r), r);
assert.equal(sisiDari('peta').id, 'kerja'); assert.equal(mejaDari('peta'), 'kerja'); assert.equal(mejaDari('kerja'), null); assert.equal(mejaDari('home'), null);
// menu di index.html harus sama dengan js/ruang.js: menu samping memuat semua ruang, menu bawah tiga pintu
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
assert.deepEqual([...html.matchAll(/href="#\/(\w+)" data-nav="(\w+)"/g)].map(m => [m[1], m[2]]), URUT.map(r => [r, r]));
assert.deepEqual([...html.matchAll(/href="#\/(\w+)" data-sisi="(\w+)"><span>[^<]+<\/span>([^<]+)</g)].map(m => m.slice(1)), SISI.map(s => [s.ke, s.id, s.nama]));
console.log('pindah: ok');
