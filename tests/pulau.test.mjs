// node tests/pulau.test.mjs: kepulauan pelajaran, Kemah, dan gambar-gambarnya (js/pulau.js, js/dunia-data.js, assets/dunia/)
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { UNITS } from '../js/lessons.js';
import { JEJAK, POS, PULAU } from '../js/dunia-data.js';
import { titik } from '../js/pulau.js';
import { BANYAK, diGambar, kunang } from '../js/kunang.js';
import { PAPAN } from '../js/tempat.js';
import { SISI } from '../js/ruang.js';

const D = new URL('../assets/dunia/', import.meta.url), ada = n => assert.ok(existsSync(new URL(n, D)), 'gambar tidak ada: ' + n);
// tiap unit punya pulau sendiri, lengkap dengan gambar HP dan peta datanya
assert.equal(new Set(Object.values(PULAU)).size, UNITS.length);
for (const u of UNITS) assert.ok(JEJAK[PULAU[u.id]], u.id + ' belum punya pulau');
for (const n of Object.keys(JEJAK)) for (const x of ['', '-b', '-k', '-d']) ada(`pulau/${n}${x}.webp`);
// batu pijakan: tetap di dalam pulau, berurutan di jalannya, dan tidak saling menutupi (tema dari Claude boleh sampai 8 pelajaran)
const banyak = n => n === 'tema' ? [1, 3, 5, 8] : [UNITS.find(u => PULAU[u.id] === n).lessons.length];
for (const [n, J] of Object.entries(JEJAK)) for (const k of banyak(n)) {
  const b = Math.min(16.5, 108 / k) / 100, P = Array.from({ length: k }, (_, i) => titik(J, k === 1 ? .5 : (i + .5) / k));
  P.forEach(([x, y], i) => { assert.ok(x > .1 && x < .9 && y > .5 && y < .8, `${n}: batu ${i + 1} dari ${k} keluar dari pulau`); if (i) assert.ok(Math.hypot((x - P[i - 1][0]) / b, (y - P[i - 1][1]) * 1.1 / b) > .6, `${n}: batu ${i} dan ${i + 1} dari ${k} bertumpuk`); });
}
// kunang-kunang: sedikit, selalu di dalam gambarnya, melayang pelan, dan tidak pernah lama gelap semua
assert.ok(BANYAK <= 7); let nyala = 0, gelap = 0, N = 0;
for (let pulau = 0; pulau < 11; pulau++) for (let d = 0; d < 240; d += .5) {
  let n = 0; N++;
  for (let i = 0; i < BANYAK; i++) {
    const a = kunang(i, d, pulau), b = kunang(i, d + .1, pulau); n += a.terang > .2;
    assert.ok(a.x > .08 && a.x < .92 && a.y > .15 && a.y < .85 && a.dekat > .1 && a.dekat < .9 && a.terang >= 0 && a.terang <= 1, JSON.stringify(a)); assert.ok(Math.hypot(b.x - a.x, b.y - a.y) < .012, 'terlalu cepat');
  }
  nyala += n; gelap += !n;
}
assert.ok(nyala / N > 2 && nyala / N < 4.5 && gelap / N < .03, `${(nyala / N).toFixed(2)} menyala, ${(gelap / N).toFixed(3)} gelap`);
// letaknya cocok dengan kamera perendernya: ujung jalan pulau pertama jatuh di tempat yang sama dengan yang ditulis Blender
{ const [x, y] = diGambar(-1.02, .02, .17); assert.ok(Math.abs(x - .1656) < .002 && Math.abs(y - .600) < .03, x + ' ' + y); }
// Kemah: tiap ruang Kerja punya pos dan potongan gambarnya
for (const x of ['kemah.webp', 'kemah-k.webp', 'kemah-d.webp', 'papan.webp', 'rumput.webp', 'kayu.webp']) ada(x);
assert.deepEqual(Object.keys(POS).filter(n => n !== 'unggun').sort(), ['baca', 'berkas', 'peluang', 'peta']); assert.equal(SISI.find(s => s.id === 'kerja').ruang.length, 4);
for (const n of ['peluang', 'peta', 'baca', 'berkas']) { ada(`kemah/${n}.webp`); const [x, y, w, h] = POS[n].kotak; assert.ok(x > 0 && y > 0 && x + w < 1 && y + h < 1, n); }
// ikon di tombol pulau dan papan nama
for (const [, n] of Object.values(PAPAN)) ada(`ikon/${n}.webp`);
for (const m of readFileSync(new URL('../index.html', import.meta.url), 'utf8').matchAll(/assets\/dunia\/([\w/-]+\.webp)/g)) ada(m[1]);
// seluruh dunia tetap wajar; yang diunduh hanya pulau yang tampak, satu ukuran saja
const besar = d => readdirSync(d, { withFileTypes: true }).reduce((a, f) => a + (f.isDirectory() ? besar(new URL(f.name + '/', d)) : statSync(new URL(f.name, d)).size), 0);
assert.ok(besar(D) < 11e6, `assets/dunia ${(besar(D) / 1e6).toFixed(1)} MB`);
console.log(`pulau: ok (${(besar(D) / 1e6).toFixed(1)} MB)`);
