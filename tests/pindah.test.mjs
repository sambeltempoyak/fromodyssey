// node tests/pindah.test.mjs: ke mana halaman lama pergi (js/pindah.js), dan pilihan Berta
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rute, caraPindah } from '../js/pindah.js';
import { tempat, URUT, SISI, NAMA, INDUK, sisiDari, mejaDari } from '../js/ruang.js';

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
// dok di index.html harus sama dengan js/ruang.js: tiap dunia memuat ruangnya sendiri (Kerja diawali Kemah), plus satu tombol ke dunia satunya; Aku lewat gir di atas
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const dok = Object.fromEntries([...html.matchAll(/<div class="dok"[^>]*data-dunia="(\w+)"[^>]*>([\s\S]*?)<\/div>/g)].map(m => [m[1], [...m[2].matchAll(/href="#\/(\w+)" data-nav="(\w+)"[^>]*>[\s\S]*?<span>([^<]+)<\/span>/g)].map(x => x.slice(1))]));
for (const s of SISI.filter(s => s.id !== 'aku')) {
  assert.deepEqual(dok[s.id], (s.ruang.includes(s.ke) ? s.ruang : [s.ke, ...s.ruang]).map(r => [r, r, NAMA[r]]), `dok ${s.id}`);
  assert.match(html, new RegExp(`href="#/${s.ke}"[^>]*data-sisi="${s.id}"[^>]*>[\\s\\S]*?<span>${s.nama}</span>`), `tombol ke ${s.nama}`);
}
assert.match(html, /<header class="hud"[\s\S]*href="#\/depan"[\s\S]*href="#\/peta"[\s\S]*href="#\/settings"[\s\S]*<\/header>/);
console.log('pindah: ok');
