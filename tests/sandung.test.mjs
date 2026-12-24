// node tests/sandung.test.mjs: sesekali tersandung pulau di Belajar (js/sandung.js), dan besar Ngunguk dibanding Cegu
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SIZE } from '../lib/ngunguk-cegu/characters.js';
import { UNITS } from '../js/lessons.js';
import { JEJAK, PULAU } from '../js/dunia-data.js';
import { titik } from '../js/pulau.js';
import { GANTUNG, TEBING, giliran, jarak } from '../js/sandung.js';
import { LEBAR, ADIK } from '../js/hinggap.js';

const css = n => readFileSync(new URL(`../css/${n}.css`, import.meta.url), 'utf8');
// Ngunguk adiknya: di pojok, di pelajaran, dan di panggung ukurannya satu angka dengan pustakanya
assert.equal(SIZE.cegu, 1); const u = css('asisten').match(/\[data-who=ngunguk\]\{--u:([\d.]+)\}/); assert.ok(u && +u[1] === SIZE.ngunguk, `--u di css/asisten.css (${u && u[1]}) tidak sama dengan SIZE.ngunguk (${SIZE.ngunguk})`);
{ const s = css('asisten'), px = r => s.match(r).slice(1).map(Number), [bicara] = px(/\.asisten\.big\[data-who=ngunguk\]:not\(\.coach\)\{--u:([\d.]+)\}/), [besar, besarHp] = [...s.matchAll(/\.asisten\.big\{--w:calc\((\d+)px\*var\(--u\)\)/g)].map(m => +m[1]), [diam, diamHp] = [...s.matchAll(/\.as-kawan\{[^}]*--w:calc\((\d+)px\*var\(--u\)\)/g)].map(m => +m[1]);
  for (const [b, d] of [[besar, diam], [besarHp, diamHp]]) assert.ok(b * bicara < d * .86 && b * bicara > d * u[1] * 1.1, `Ngunguk yang bicara ${b * bicara} px di samping Cegu ${d} px`); }      // waktu bicara ia membesar, tetapi tetap adiknya

// selama bergelantungan Ngunguk hampir tidak menutupi batu pijakan mana pun: ketukannya tembus, tetapi angkanya juga harus tetap terbaca
const banyak = n => n === 'tema' ? [1, 2, 3, 4, 5, 6, 7, 8] : [UNITS.find(x => PULAU[x.id] === n).lessons.length]; let paling = 0;
for (const [c, w] of [662, 588, 573, 464, 421, 389].map(w => [w * LEBAR.pulau * ADIK, w])) for (const [n, J] of Object.entries(JEJAK)) for (const k of banyak(n)) {      // lebar kanvas Ngunguk (sejak 1.33 mengikuti lebar pulaunya, js/hinggap.js) dan lebar pulau: laptop 1440, 1280, 1024; HP 430, 390, 360
  const b = Math.min(16.5, 108 / k) / 100 * w, X = TEBING.kiri[0] * w, Y = TEBING.kiri[1] * w * 1.1, [l, t, r, d] = GANTUNG.map((g, i) => (i % 2 ? Y : X) + g * c);
  for (let i = 0; i < k; i++) {
    const [x, y] = titik(J, k === 1 ? .5 : (i + .5) / k), cx = x * w, cy = y * w * 1.1; let di = 0, N = 0;      // daerah ketuk = elips .node-in::before di css/pulau.css
    for (let p = -20; p <= 20; p++) for (let q = -20; q <= 20; q++) if (p * p + q * q <= 400) { N++; const px = cx + p / 20 * b * .46, py = cy + q / 20 * b * .28; di += px > l && px < r && py > t && py < d; }
    assert.ok(di / N < .22 && !(cx > l && cx < r && cy > t && cy < d), `${n}: batu ${i + 1} dari ${k} tertutup ${(100 * di / N).toFixed(0)}%`); paling = Math.max(paling, di / N);
  }
}
// tempatnya di tepi pulau: kiri di dinding kiri, kanan di dinding kanan, bawah di sisi bawah yang miring
assert.ok(TEBING.kiri[0] < .15 && TEBING.kanan[0] > .88 && TEBING.bawah[1] > .84);

// tidak pernah adegan yang sama dua kali berturut-turut, ketiganya kebagian, dan yang berdua paling jarang
let biji = 7; const acak = () => (biji = biji * 16807 % 2147483647) / 2147483647;
const H = {}; let lalu = ''; for (let i = 0; i < 6000; i++) { const n = giliran(lalu, acak()); assert.notEqual(n, lalu); H[n] = (H[n] || 0) + 1; lalu = n; }
assert.deepEqual(Object.keys(H).sort(), ['ditangkap', 'menabrak', 'tersandung']); assert.ok(H.ditangkap < H.menabrak && H.ditangkap < H.tersandung, JSON.stringify(H));
// kejutan, bukan kebiasaan: yang pertama sesudah petanya sempat dilihat, selanjutnya paling cepat satu setengah menit
for (const a of [0, .5, .999]) { assert.ok(jarak(true, a) >= 6000 && jarak(true, a) <= 12000); assert.ok(jarak(false, a) >= 90e3 && jarak(false, a) <= 240e3); }
console.log(`sandung: ok (batu tertutup paling banyak ${(100 * paling).toFixed(0)}%)`);
