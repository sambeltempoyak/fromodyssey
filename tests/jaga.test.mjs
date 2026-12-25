// Penjaga aplikasi yang macet (js/jaga.js): kapan boleh memuat ulang, dan kapan harus menunggu supaya yang dikerjakan Berta tidak hilang.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boleh, tunda, RINGAN, BATAS, JENDELA } from '../js/jaga.js';

const kini = 1e12, biasa = { sebab: 'grafis', page: 'depan', menulis: false, terbuka: false, sibuk: false };
assert.ok(boleh(undefined, kini)); assert.ok(boleh([kini - 1000], kini));
assert.ok(!boleh(Array(BATAS).fill(kini - 1000), kini), 'tidak berputar-putar memuat ulang');
assert.ok(boleh(Array(BATAS).fill(kini - JENDELA - 1), kini), 'sesudah jendelanya lewat boleh lagi');
assert.ok(boleh([kini + 9e9, kini + 9e9], kini), 'jam HP yang pernah salah tidak mengunci penjaganya');

for (const page of RINGAN) assert.ok(!tunda({ ...biasa, page }), page);
for (const page of ['lesson', 'read', 'files', 'kanvas', 'ngobrol', 'settings', 'perjalanan', 'connect']) assert.ok(tunda({ ...biasa, page }), page + ' menunggu');
for (const k of ['menulis', 'terbuka', 'sibuk']) assert.ok(tunda({ ...biasa, [k]: true }), k + ' menunggu');
assert.ok(!tunda({ ...biasa, sebab: 'layar', page: 'lesson', menulis: true }), 'layar yang mati selalu dimuat ulang');

const baca = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
assert.ok(baca('js/latar.js').includes("'fromodyssey:latar-hilang'") && baca('js/jaga.js').includes("'fromodyssey:latar-hilang'"), 'nama acaranya sama');
assert.ok(baca('sw.js').includes("'js/jaga.js'"));
console.log('jaga: ok');
