// Uji Koleksi dan Tangkap Ikan: node tests/koleksi.test.mjs
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { IKAN, BUAH } from '../js/koleksi-data.js';
import { MODAL, DAFTAR, STATUS, ukuran, berapa, terbuka, kartuDua } from '../js/koleksi.js';
import { MUAT, lengkung, irama, berikutnya, urutanCari } from '../js/mata-jitu/tangkap-ikan.js';
import { CERITA } from '../js/koleksi-cerita.js';
import { KARTU, TEMPAT, MAKALAH, KUTIPAN } from '../js/koleksi-kartu.js';
import { kolom, susunRak } from '../js/rak-koleksi.js';
import { RUMAH, AIR, TANAMAN } from '../js/kaca/peta.js';
import { FOTO } from '../js/kaca/foto.js';
import { WILAYAH, susunAir, renang, wilayahDi, acuan, geserUntuk } from '../js/kaca/air.js';
import { bentukDari, potDari, potDi, letakPot, panjangMeja, banyakTunas, BIBIR, PUNCAK } from '../js/kaca/rumah.js';
import { tata } from '../js/ruang-koleksi.js';
import { TINGGI } from '../js/hinggap.js';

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
// ceritanya: satu paragraf untuk tiap ikan dan buah, dengan sumber yang bisa dibuka
assert.deepEqual(Object.keys(CERITA).sort(), [...IKAN, ...BUAH].map(x => x.id).sort());
for (const [id, [isi, ...sumber]] of Object.entries(CERITA)) {
  const kata = isi.split(/\s+/).length; assert.ok(kata >= 30 && kata <= 95, `${id}: ${kata} kata`); assert.ok(!/[—<>]/.test(isi), id); assert.match(isi, /[.!?”]$/, id);
  assert.ok(sumber.length === 2 || sumber.length === 4, id); for (let k = 0; k < sumber.length; k += 2) { assert.ok(sumber[k].length > 2, id); assert.match(sumber[k + 1], /^https:\/\/[^\s"<>]+$/, id); }
}

// kartu keduanya: tiap buah punya pohonnya sendiri, tiap ikan punya satu tempat hidup; semuanya bersumber, berfoto dengan lisensi yang boleh, dan punya satu makalah
const ukuranWebp = n => { const b = readFileSync(new URL(n, akar)); if (b.toString('latin1', 12, 16) === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1, b.length]; assert.equal(b.toString('latin1', 12, 16), 'VP8 ', n); return [b.readUInt16LE(26) & 16383, b.readUInt16LE(28) & 16383, b.length]; };
const berkasDi = f => readdirSync(new URL(f, akar)).map(n => n.replace(/\.webp$/, '')).sort(), D = { CERITA, KARTU, TEMPAT, MAKALAH }, dirujuk = new Set();
const makalah = ([doi, isi], di) => { assert.ok(MAKALAH[doi], `${di}: ${doi} tidak ada di MAKALAH`); dirujuk.add(doi); assert.ok(isi.length > 15 && !/[—<>]/.test(isi), di); };
assert.deepEqual(Object.keys(KARTU).sort(), [...IKAN, ...BUAH].map(x => x.id).sort()); assert.match(KUTIPAN, /^Crossref, /);
for (const x of [...IKAN, ...BUAH]) {
  const k = KARTU[x.id], q = kartuDua(D, x.id), ikan = IKAN.includes(x); makalah(k.makalah, x.id); assert.equal(!!k.tempat, ikan, x.id); assert.equal(!!k.dua, !ikan, x.id); assert.ok(q && q.judul && q.teks.length > 60 && !/[—<>]/.test(q.teks), x.id); if (!ikan) assert.match(q.tab, /nya$/, x.id);
  assert.ok(q.sumber.length >= 2 && q.sumber.length % 2 === 0 && q.sumber.every((s, i) => i % 2 ? /^https:\/\/[^\s"<>]+$/.test(s) : s.length > 2), `${x.id}: sumber`); makalah(q.makalah, x.id);
  const [berkas, ket, pembuat, lisensi, url, r] = q.foto, [w, h, berat] = ukuranWebp(`assets/koleksi/${berkas}.webp`); assert.ok(ket && pembuat, x.id); assert.match(lisensi, /^(CC0|Domain publik|CC BY(-NC)?(-SA)?( \d\.\d( IGO)?)?)$/, x.id); assert.match(url, /^https:\/\/(www\.inaturalist\.org|commons\.wikimedia\.org)\//, x.id);
  assert.ok(Math.abs(w / h - r) < .006, `${x.id}: bentuk fotonya ${w} x ${h}, tercatat ${r}`); assert.ok(Math.max(w, h) <= 820 && berat < 220e3, `${x.id}: fotonya ${berat}`);
}
for (const [doi, [judul, oleh, tahun, di, n]] of Object.entries(MAKALAH)) { assert.match(doi, /^10\.\d{4,}\/\S+$/); assert.ok(judul && oleh && di && tahun > 1900 && tahun < 2030 && n >= 0 && !/<|&\w+;/.test(judul), doi); assert.ok(dirujuk.has(doi), `${doi} tidak dipakai kartu mana pun`); }
assert.deepEqual(berkasDi('assets/koleksi/pohon/'), BUAH.map(x => x.id).sort()); assert.deepEqual(berkasDi('assets/koleksi/habitat/'), Object.keys(TEMPAT).sort());

// raknya: berselang-seling buah dan ikan, tiap sepuluh pelajaran satu tanda, dan yang belum terbuka hanya sampai akhir puluhannya
{ const R = n => susunRak(IKAN.slice(0, n), BUAH.slice(0, n)); assert.deepEqual([359, 390, 820, 1180].map(kolom), [3, 3, 5, 7]);
  for (const n of [3, 10, 14, 49, 50]) { const L = R(n), isi = L.filter(q => q.x), akhir = Math.min(50, (Math.floor(n / 10) + 1) * 10); assert.equal(isi.length, n * 2); assert.equal(L.filter(q => q.kunci).length, (akhir - n) * 2, n); assert.equal(L.filter(q => q.tanda).length, akhir / 10); assert.deepEqual(isi.slice(0, 4).map(q => q.jenis + q.i), ['buah0', 'ikan0', 'buah1', 'ikan1']); }
  assert.ok(susunRak(IKAN, BUAH, 'ikan').every(q => q.tanda || q.jenis === 'ikan')); assert.equal(susunRak(IKAN, BUAH, 'buah').filter(q => q.x).length, 50);
  assert.deepEqual(berkasDi('assets/koleksi/rak/'), [...IKAN, ...BUAH].map(x => x.id).concat('bingkai-kosong', 'tunas-a', 'tunas-b', 'tunas-c').sort()); }

// gambar rumah kaca dan akuarium: berkasnya seukuran petanya, dan tiap potongan ada di dalamnya
const webp = n => { const b = readFileSync(new URL(`assets/dunia/kaca/${n}.webp`, akar)); assert.equal(b.toString('latin1', 12, 16), 'VP8X', n); return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1]; };
for (const [n, P, isi] of [['rumah', RUMAH, Object.values(RUMAH.isi)], ['air', AIR, Object.values(AIR.isi)], ...Object.entries(TANAMAN).map(([b, P]) => ['tn-' + b, P, [P.b, P.d]])]) {
  assert.deepEqual(webp(n), [P.w, P.h], n); assert.ok(P.w <= 2048 && P.h <= 2048, n); for (const [x, y, w, h, , , px] of isi) assert.ok(x >= 0 && y >= 0 && x + w <= P.w && y + h <= P.h && px > 0, n);
}
// yang tampil di ruangannya lukisan dari foto itu: satu berkas kecil per jenis, seukuran petanya
for (const j of ['ikan', 'buah']) {
  assert.deepEqual(Object.keys(FOTO[j]).sort(), DAFTAR[j].map(x => x.id).sort()); assert.equal(readdirSync(new URL(`assets/koleksi/lukis/${j}/`, akar)).length, 50, j);
  for (const [id, [w, h]] of Object.entries(FOTO[j])) { const [a, b, berat] = ukuranWebp(`assets/koleksi/lukis/${j}/${id}.webp`); assert.deepEqual([a, b], [w, h], id); assert.ok(Math.max(w, h) <= 324 && berat < 30e3, `${id}: ${w} x ${h}, ${berat}`); }
}
assert.ok(BUAH.every(x => TANAMAN[bentukDari(x.id)])); assert.ok([0, 1, 2, 3, 4, 5, 49].every(i => RUMAH.isi['pot_' + potDari(i)]));
// tiap ikan punya tepat satu wilayah, dan hiasannya ada gambarnya
assert.deepEqual(WILAYAH.flatMap(w => w.ikan).sort(), IKAN.map(x => x.id).sort()); assert.ok(WILAYAH.every(w => [...w.dekat, ...w.tengah, ...w.jauh, 'siput', 'udang'].every(g => AIR.isi[g]) && w.warna.length === 6 && [...w.warna, ...w.malam].flat().every(v => v >= 0 && v <= 1)));
// latarnya lebih gelap daripada cahaya siang di dalamnya, dan malamnya lebih gelap daripada siangnya
{ const terang = c => .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; for (const w of WILAYAH) { assert.ok(terang(w.warna[0]) < .70 && terang(w.warna[1]) < .50 && terang(w.warna[2]) < .32, `${w.id} terlalu terang`); w.warna.forEach((c, k) => assert.ok(terang(w.malam[k]) < terang(c), w.id)); } }

// akuariumnya memanjang mengikuti isinya: tidak pernah penuh sesak, dan ikannya selalu di dalam air
for (const [w, h] of [[360, 640], [390, 780], [820, 1180], [1280, 760], [1366, 650], [1920, 1080]]) for (const n of [3, 10, 25, 50]) {
  const T = tata(w, h), K = susunAir(IKAN.slice(0, n), T), di = `${n} ikan di ${w} x ${h}`; assert.equal(K.ikan.length, n); assert.ok(K.panjang >= w, di); assert.deepEqual(susunAir(IKAN.slice(0, n), T), K, 'ajek');
  // urutannya dari atas ke bawah: judul, tanaman, bibir meja dengan namanya, mereka berdua, papan, air. Tidak ada yang saling menutupi
  assert.ok(T.yMeja - PUNCAK * T.s >= T.judul - 1 || T.s === 70, `tanamannya menutupi judul, ${di}`); assert.ok(T.yMeja + BIBIR[1] * T.s <= T.yDek - T.boneka * TINGGI + 1.5, `nama buahnya tertutup boneka, ${di}`); assert.ok(T.s >= 70 && T.hAir >= 200, di);
  // yang tinggi (batu, kayu, tumbuhan) berdiri di belakang ikan yang paling depan; hanya yang rendah boleh di depannya
  assert.ok(K.hiasan.every(o => AIR.isi[o.g] && (o.d >= .3 || /kerikil|serasah|siput|udang/.test(o.g))), di);
  assert.ok(K.wilayah.every((z, k) => k ? z.x0 === K.wilayah[k - 1].x1 : z.x0 === 0)); for (const f of K.ikan) assert.ok(K.wilayah[wilayahDi(K, f.x)].ikan.includes(f.id), `${f.id} salah wilayah, ${di}`);
  // panah wilayahnya: tiap wilayah bisa dituju di semua ukuran layar, juga yang paling ujung
  const m = K.panjang - w; if (m >= 2) { K.wilayah.forEach((z, k) => { const s = geserUntuk((z.x0 + z.x1) / 2, m, w); assert.ok(s >= -.001 && s <= m + .001, di); assert.equal(wilayahDi(K, acuan(Math.round(s), m, w)), k, `${z.nama} tidak terpilih, ${di}`); });
    assert.equal(acuan(0, m, w), 0); assert.ok(Math.abs(acuan(m, m, w) - K.panjang) < .001); let lalu = -1; for (let s = 0; s <= m; s += m / 40) { const a = acuan(s, m, w); assert.ok(a > lalu, di); lalu = a; } }
  for (let x = 0; x <= K.panjang - w; x += w / 4) { const tampak = K.ikan.filter(f => f.x > x && f.x < x + w).length; assert.ok(tampak <= Math.ceil(w / T.ikan) + 2, `${tampak} ikan sekaligus, ${di}`); }
  for (const f of K.ikan) for (let t = 0; t < 60; t += .37) { const p = renang(f, t); assert.ok(p.y - f.h / 2 > T.yAir - 2 && p.y + f.h / 2 < T.yAir + T.hAir, `${f.id} keluar dari air, ${di}`); assert.ok(Math.abs(p.x - f.x) <= f.R * 1.01 && Math.abs(p.hadap) <= 1 && p.laju >= 0 && p.laju < 400, f.id); }
}
// mejanya: tunas mengisi sisa layar, dan pot yang diketuk adalah pot yang tampak
assert.equal(banyakTunas(50, 50, 11), 0); assert.ok(banyakTunas(3, 50, 11) >= 6 && 3 + banyakTunas(3, 50, 11) >= 9); assert.equal(banyakTunas(48, 50, 11), 2);
{ const T = tata(1280, 760); for (const i of [0, 7, 49]) { const cam = letakPot(i) - 5; assert.equal(potDi(T, cam, 50, 5 * T.s, T.yMeja - 40), i); assert.equal(potDi(T, cam, 50, 5 * T.s, T.yMeja + BIBIR[1] * T.s * .6), i); assert.equal(potDi(T, cam, 50, 5 * T.s, T.yMeja + 80), -1); assert.equal(potDi(T, cam, i, 5 * T.s, T.yMeja - 40), -1); } assert.ok(panjangMeja(50) > letakPot(49)); }
console.log('koleksi: ok');
