// node tests/pindah.test.mjs: ke mana halaman lama pergi (js/pindah.js), dan pilihan Berta
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tempat, rute, URUT, caraPindah } from '../js/pindah.js';

const samping = (a, b, arah) => assert.deepEqual(rute(a, b), { gerak: 'samping', arah }, `${a} → ${b}`);
// maju di menu = halaman lama ke kiri, mundur = ke kanan
samping('learn', 'peta', -1); samping('#/peta', '#/learn', 1); samping('radar', 'settings', -1); samping('settings', 'home', 1); samping('', 'peta', -1);
// masuk lebih dalam, lalu keluar lagi
for (const [a, b] of [['learn', 'lesson/u3l1'], ['radar', 'radar/item/x'], ['read', 'read/paper/x'], ['settings', 'perjalanan']]) {
  assert.deepEqual(rute(a, b), { gerak: 'masuk', arah: -1 }, `${a} → ${b}`); samping(b, a, 1);
}
// tidak diantar: halaman yang sama, ganti bagian di dalamnya, atau alamat yang tidak dikenal
for (const [a, b] of [['radar', 'radar/pelacak'], ['radar/item/a', 'radar/item/b'], ['settings', 'connect/x'], ['setup', 'learn'], ['learn', 'entah']]) assert.equal(rute(a, b), null, `${a} → ${b}`);
// dari pelajaran langsung ke halaman lain tetap menyamping
samping('lesson/u1l1', 'radar', -1);
assert.equal(tempat('#/lesson/u1l1').page, 'learn'); assert.equal(tempat('#/perjalanan').dalam, true);
assert.equal(caraPindah(), 'antar');          // tanpa penyimpanan: bawaan
// urutannya harus sama dengan menu di index.html, dua-duanya
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8'), menu = [...html.matchAll(/data-nav="(\w+)"/g)].map(m => m[1]);
assert.deepEqual(menu, [...URUT, ...URUT]);
console.log('pindah: ok');
