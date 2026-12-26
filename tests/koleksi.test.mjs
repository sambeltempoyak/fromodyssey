// Uji Koleksi dan Tangkap Ikan: node tests/koleksi.test.mjs
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { IKAN, BUAH } from '../js/koleksi-data.js';
import { MODAL, DAFTAR, STATUS, PELUANG, SABAR, ukuran, terbuka, menunggu, terbaru, sisa, ajakBuka, jalanBuka, langkahBerikut, tetapkan, dapat, gabung, peluangBaru, kartuDua } from '../js/koleksi.js';
import { Baru } from '../js/mata-jitu/baru.js';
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

// dua langkah: pelajaran melepas yang baru, permainannya yang memberikannya. Selama belum ada catatannya (sebelum 1.44): yang terbuka dulu tetap terbuka
const s = (n, koleksi) => ({ lessons: Object.fromEntries(Array.from({ length: n }, (_, i) => ['p' + i, { done: true }]).concat([['belum', { done: false }], ['kosong', null]])), ...(koleksi && { koleksi }) }), id = L => L.map(x => x.id);
assert.equal(ukuran({}), 0); assert.equal(ukuran(null), 0); assert.equal(ukuran(s(7)), 7);
for (const j of ['ikan', 'buah']) {
  for (const [n, banyak] of [[0, MODAL], [3, 3], [10, 10], [99, 50]]) { assert.deepEqual(terbuka(j, s(n)), DAFTAR[j].slice(0, banyak)); assert.deepEqual(menunggu(j, s(n)), []); }
  assert.equal(terbaru(j, s(2)), null); assert.equal(terbaru(j, s(10)), DAFTAR[j][9]);
  // sebuah pelajaran selesai: yang sudah miliknya tetap, yang baru menunggu, dan baru jadi miliknya sesudah tertangkap
  const q = s(10); tetapkan(q); const beku = JSON.stringify(q.koleksi); tetapkan(q); assert.equal(JSON.stringify(q.koleksi), beku); q.lessons.a = { done: true }; tetapkan(q); q.lessons.b = { done: true };
  assert.deepEqual(terbuka(j, q), DAFTAR[j].slice(0, 10)); assert.deepEqual(menunggu(j, q), DAFTAR[j].slice(10, 12)); assert.deepEqual(sisa(j, q).slice(0, 4).map(k => k.perlu), ['tangkap', 'tangkap', 1, 2]); assert.equal(sisa(j, q).at(-1).perlu, 38); assert.deepEqual(sisa(j, q).map(k => k.x), DAFTAR[j].slice(10));
  assert.equal(dapat(j, DAFTAR[j][12].id, q, 5e3), false); assert.equal(dapat(j, 'tidak-ada', q, 5e3), false); assert.equal(dapat(j, DAFTAR[j][10].id, q, 5e3), true); assert.equal(dapat(j, DAFTAR[j][10].id, q, 9e3), false); assert.equal(terbaru(j, q), DAFTAR[j][10]); assert.equal(terbuka(j, q).length, 11); assert.equal(q.koleksi[j][DAFTAR[j][10].id], 5e3);
  assert.equal(dapat(j, DAFTAR[j][11].id, q, 6e3), true); assert.equal(terbaru(j, q), DAFTAR[j][11]); assert.deepEqual(menunggu(j, q), []); assert.equal(terbuka(j === 'ikan' ? 'buah' : 'ikan', q).length, 10);
  // dari nol: tiga hadiahnya ada sejak awal, dan yang pertama menunggu datang dari pelajaran keempat. Tidak pernah lebih banyak daripada daftarnya
  const baru = s(0); assert.equal(sisa(j, baru)[0].perlu, 4); for (let n = 1; n <= 53; n++) { tetapkan(baru); baru.lessons['l' + n] = { done: true }; assert.equal(menunggu(j, baru).length, Math.max(0, Math.min(50, n) - MODAL)); assert.equal(terbuka(j, baru).length, MODAL); }
}
{ // melihat saja tidak pernah mengubah apa pun, juga catatan yang rusak atau berisi id yang tidak dikenal
  const beku = o => { Object.values(o).forEach(v => v && typeof v === 'object' && beku(v)); return Object.freeze(o); }; for (const o of [{ lessons: {} }, s(12), s(5, { ikan: { 'ikan-masa-depan': 7 } }), s(5, []), s(5, { ikan: 3, buah: null })].map(beku)) for (const j of ['ikan', 'buah']) { for (const f of [terbuka, menunggu, terbaru, sisa]) f(j, o); assert.ok(terbuka(j, o).length >= MODAL && terbuka(j, o).length + sisa(j, o).length === 50); } langkahBerikut(beku(s(4))); }
{ // dua perangkat: tertangkap di salah satunya = miliknya, apa pun urutannya, dan digabung berkali-kali hasilnya sama
  const ke = (n, tangkap) => { const q = s(n); tetapkan(q); for (let k = 0; k < tangkap; k++) q.lessons['t' + k] = { done: true }; return q; }, hp = ke(10, 2), laptop = ke(10, 2); dapat('ikan', IKAN[10].id, hp, 100); dapat('ikan', IKAN[10].id, laptop, 200); dapat('ikan', IKAN[11].id, laptop, 300); dapat('buah', BUAH[10].id, hp, 150);
  const g = gabung(hp, laptop); assert.deepEqual(gabung(laptop, hp), g); assert.deepEqual(gabung({ ...hp, koleksi: g }, laptop), g); assert.equal(g.ikan[IKAN[10].id], 100); assert.equal(g.ikan[IKAN[11].id], 300); assert.equal(g.buah[BUAH[10].id], 150); assert.equal(Object.keys(g.ikan).length, 12); assert.equal(Object.keys(g.buah).length, 11);
  assert.equal(gabung(s(4), s(9)), undefined);      // keduanya belum punya catatan: tetap aturan lama
  const lama = s(14), h = gabung(hp, lama); assert.equal(terbuka('ikan', { ...hp, koleksi: h }).length, 14); assert.equal(gabung(s(1, { ikan: { 'ikan-masa-depan': 7 } }), s(1)).ikan['ikan-masa-depan'], 7); }
// kata-katanya: apa yang harus dilakukan, dan ke mana
assert.deepEqual([ajakBuka('buah', 'tangkap'), ajakBuka('ikan', 'tangkap'), ajakBuka('ikan', 2)], ['Petik buahnya', 'Tangkap ikannya', 'Selesaikan 2 pelajaran lagi']); assert.deepEqual([jalanBuka('buah', 'tangkap'), jalanBuka('ikan', 'tangkap'), jalanBuka('buah', 3)], ['#/depan/buah', '#/depan/ikan', '#/learn']);
{ const q = s(10); tetapkan(q); assert.match(langkahBerikut(q), /^Selesaikan satu pelajaran lagi, lalu tangkap/); q.lessons.a = { done: true }; assert.equal(langkahBerikut(q), '1 buah dan 1 ikan baru menunggu ditangkap di Main.'); dapat('ikan', IKAN[10].id, q); assert.equal(langkahBerikut(q), '1 buah baru menunggu dipetik di Main.'); assert.match(langkahBerikut(s(1)), /^Tiga yang pertama hadiah/); assert.match(langkahBerikut(s(60)), /Lengkap!$/); }
// munculnya: sekali dalam dua puluh, naik pelan-pelan kalau lama tidak datang, tidak pernah berdua, dan yang lolos pasti datang lagi
assert.equal(PELUANG, .05); for (let n = 0; n <= SABAR; n++) assert.equal(peluangBaru(n), PELUANG); assert.ok(peluangBaru(SABAR + 1) > PELUANG && peluangBaru(1e3) === 1);
{ let kacau = 7; const rnd = () => (kacau = kacau * 16807 % 2147483647) / 2147483647, K = { emas: null, awal: { id: 'x' }, peluang: peluangBaru, berikut: () => new Promise(() => {}), dapat() {} }, B = new Baru('ikan', K), jarak = []; let sejak = 0; for (let k = 0; k < 6e4; k++) { sejak++; if (B.giliran(false, rnd)) { jarak.push(sejak); sejak = 0; } }
  const rata = jarak.reduce((a, b) => a + b, 0) / jarak.length; assert.ok(rata > 12 && rata < 18, `rata-rata tiap ${rata.toFixed(1)}`); assert.ok(Math.max(...jarak) <= SABAR + 20); assert.equal(B.giliran(true, () => 0), false); assert.equal(B.giliran(false, () => .9), false); B.pulang(); assert.equal(B.giliran(false, () => .9), true);
  assert.equal(B.dapat().id, 'x'); assert.equal(B.emas, 'x'); assert.equal(B.id, null); assert.equal(B.giliran(false, () => 0), false); assert.deepEqual(id(B.dapatan), ['x']); B.ulang(); assert.equal(B.dapatan.length, 0); assert.equal(new Baru('buah', null).giliran(false, () => 0), false); }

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

// raknya: berselang-seling buah dan ikan, tiap sepuluh pelajaran satu tanda, dan yang belum terbuka hanya sampai akhir puluhannya. Yang menunggu ditangkap selalu ada
{ const R = (n, tunggu = 0, saring) => { const q = s(n); tetapkan(q); for (let k = 0; k < tunggu; k++) q.lessons['t' + k] = { done: true }; return susunRak(terbuka('ikan', q), terbuka('buah', q), { ikan: sisa('ikan', q), buah: sisa('buah', q) }, saring); }; assert.deepEqual([359, 390, 820, 1180].map(kolom), [3, 3, 5, 7]);
  for (const [n, w] of [[3, 0], [10, 0], [14, 0], [14, 1], [18, 5], [9, 41], [49, 0], [50, 0]]) { const L = R(n, w), isi = L.filter(q => q.x), akhir = Math.min(50, (Math.floor((n + w) / 10) + 1) * 10), di = `${n} dan ${w} menunggu`; assert.equal(isi.length, n * 2, di); assert.equal(L.filter(q => q.perlu).length, (akhir - n) * 2, di); assert.equal(L.filter(q => q.perlu === 'tangkap').length, w * 2, di); assert.equal(L.filter(q => q.tanda).length, akhir / 10, di); assert.deepEqual(L.filter(q => !q.tanda).slice(0, 8).map(q => q.jenis + q.i), ['buah0', 'ikan0', 'buah1', 'ikan1', 'buah2', 'ikan2', 'buah3', 'ikan3']); }
  assert.ok(R(50, 0, 'ikan').every(q => q.tanda || q.jenis === 'ikan')); assert.equal(R(50, 0, 'buah').filter(q => q.x).length, 50);
  assert.deepEqual(berkasDi('assets/koleksi/rak/'), [...IKAN, ...BUAH].map(x => x.id).concat('bingkai-kosong', 'tunas-a', 'tunas-b', 'tunas-c').sort()); for (const [n, w] of [['sinar', 216], ['pendar', 112]]) assert.deepEqual(ukuranWebp(`assets/koleksi/${n}.webp`).slice(0, 2), [w, w]); }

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
// tamunya: bayangan ikan yang belum terbuka berenang di wilayahnya sendiri, tidak menggeser yang sudah ada keluar wilayahnya, dan tulisan di atasnya muat di dalam air
for (const [w, h] of [[360, 640], [390, 780], [1280, 760]]) for (const [n, tunggu] of [[3, 0], [14, 1], [14, 5], [10, 40]]) {
  const T = tata(w, h), tamu = IKAN.slice(n, n + tunggu + 1).map((x, k) => ({ id: x.id, perlu: k < tunggu ? 'tangkap' : 1 })), K = susunAir([...IKAN.slice(0, n), ...tamu], T), di = `${n} ikan, ${tunggu} menunggu, ${w} x ${h}`;
  assert.deepEqual(K.ikan.map(f => f.id), IKAN.slice(0, n + tamu.length).map(x => x.id), di); assert.equal(K.ikan.filter(f => f.perlu).length, tamu.length); for (const f of K.ikan) assert.ok(K.wilayah[wilayahDi(K, f.x)].ikan.includes(f.id), `${f.id} salah wilayah, ${di}`);
  for (const f of K.ikan.filter(f => f.perlu)) for (let t = 0; t < 40; t += .61) { const p = renang(f, t); assert.ok(p.y - f.h / 2 - 7 - 35 > T.yAir, `tulisan ${f.id} keluar dari air, ${di}`); assert.ok(p.y + f.h / 2 < T.yAir + T.hAir, f.id); }
}
// mejanya: tunas mengisi sisa layar, dan pot yang diketuk adalah pot yang tampak
assert.equal(banyakTunas(50, 50, 11), 0); assert.ok(banyakTunas(3, 50, 11) >= 6 && 3 + banyakTunas(3, 50, 11) >= 9); assert.equal(banyakTunas(48, 50, 11), 2); assert.equal(banyakTunas(14, 50, 3, 9), 11); assert.equal(banyakTunas(10, 50, 3, 40), 40);      // semua yang menunggu dipetik dipajang
{ const T = tata(1280, 760); for (const i of [0, 7, 49]) { const cam = letakPot(i) - 5; assert.equal(potDi(T, cam, 50, 5 * T.s, T.yMeja - 40), i); assert.equal(potDi(T, cam, 50, 5 * T.s, T.yMeja + BIBIR[1] * T.s * .6), i); assert.equal(potDi(T, cam, 50, 5 * T.s, T.yMeja + 80), -1); assert.equal(potDi(T, cam, i, 5 * T.s, T.yMeja - 40), -1); } assert.ok(panjangMeja(50) > letakPot(49)); }
console.log('koleksi: ok');
