// Uji Koleksi dan Tangkap Ikan: node tests/koleksi.test.mjs
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { IKAN, BUAH } from '../js/koleksi-data.js';
import { MODAL, DAFTAR, STATUS, ukuran, berapa, terbuka } from '../js/koleksi.js';
import { MUAT, lengkung, irama, berikutnya, urutanCari } from '../js/mata-jitu/tangkap-ikan.js';

const akar = new URL('..', import.meta.url);
// daftarnya: 50 dan 50, id unik, gambarnya ada, kreditnya lengkap dan boleh diubah
assert.equal(IKAN.length, 50); assert.equal(BUAH.length, 50);
for (const [jenis, L] of Object.entries(DAFTAR)) {
  assert.equal(new Set(L.map(x => x.id)).size, L.length, jenis); assert.equal(new Set(L.map(x => x.latin)).size, L.length, jenis);
  for (const x of L) {
    assert.match(x.id, /^[a-z-]+$/); assert.ok(x.nama && x.latin && x.asal && x.cat && x.foto && x.lisensi, x.id); assert.equal(typeof x.endemik, 'boolean');
    assert.ok(!/ND/.test(x.lisensi), `${x.id}: lisensi ND tidak boleh diubah`); assert.match(x.url, /^https:\/\/(www\.inaturalist\.org|commons\.wikimedia\.org)\//);
    assert.ok(!x.status || STATUS[x.status], x.id); const f = new URL(`assets/koleksi/${jenis}/${x.id}.png`, akar); assert.ok(existsSync(f), `${x.id}.png`);
    const b = readFileSync(f); assert.equal(b.toString('latin1', 1, 4), 'PNG'); assert.ok(b.length < 80e3, `${x.id} terlalu berat`);
  }
  assert.equal(readdirSync(new URL(`assets/koleksi/${jenis}/`, akar)).length, L.length, 'ada gambar yang tidak terdaftar');
}
// ikannya endemik semua; buah yang tidak endemik hanya mengisi tempat-tempat awal
assert.ok(IKAN.every(x => x.endemik)); assert.equal(BUAH.filter(x => x.endemik).length, 27); assert.ok(BUAH.slice(28).every(x => x.endemik));

// yang terbuka mengikuti jumlah pelajaran yang selesai
const s = n => ({ lessons: Object.fromEntries(Array.from({ length: n }, (_, i) => ['p' + i, { done: true }]).concat([['belum', { done: false }], ['kosong', null]])) });
assert.equal(ukuran({}), 0); assert.equal(ukuran(null), 0); assert.equal(ukuran(s(7)), 7);
for (const j of ['ikan', 'buah']) { assert.equal(berapa(j, s(0)), MODAL); assert.equal(berapa(j, s(3)), 3); assert.equal(berapa(j, s(10)), 10); assert.equal(berapa(j, s(99)), 50); assert.deepEqual(terbuka(j, s(10)), DAFTAR[j].slice(0, 10)); }
const beku = Object.freeze({ lessons: Object.freeze({}) }); terbuka('ikan', beku);      // hanya membaca

// lompatannya mulai dan berakhir di air, puncaknya di tengah
const i = { x0: 100, y0: 500, dx: 80, tinggi: 200 }; assert.equal(lengkung(i, 0).y, 500); assert.equal(lengkung(i, 1).y, 500); assert.equal(lengkung(i, .5).y, 300); assert.ok(lengkung(i, .1).sudut < 0 && lengkung(i, .9).sudut > 0); assert.equal(lengkung({ ...i, dx: -80 }, .5).cermin, -1);
for (let n = 0; n <= MUAT; n++) { const a = irama(n); assert.ok(a.lama >= 1.5 && a.ramai >= 4 && a.ramai <= 8 && a.jeda > .3); }
// yang dicari selalu datang, dan urutannya mendahulukan yang belum pernah tertangkap
assert.equal(berikutnya(['a', 'b'], 'a', 9, [], () => .99), 'a'); assert.equal(berikutnya(['a', 'b'], 'a', 0, [], () => .99), 'b'); assert.equal(berikutnya(['a'], 'a', 0, [], () => .99), 'a');
const semua = 'abcdefghijklmno'.split(''); for (let k = 0; k < 40; k++) { const u = urutanCari(semua, { a: 1, b: 2 }); assert.equal(u.length, MUAT); assert.ok(!u.includes('a') && !u.includes('b')); }
for (let k = 0; k < 40; k++) { const u = urutanCari(['x', 'y', 'z'], {}); assert.equal(u.length, MUAT); assert.ok(u.every((v, n) => !n || v !== u[n - 1])); }
console.log('koleksi: ok');
