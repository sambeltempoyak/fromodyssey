// Rumah kaca di #/koleksi (sejak 1.37): bibit yang sudah berbuah berjajar di satu meja panjang, urut dari yang pertama terbuka, lalu tunas yang belum.
// Berkas ini hanya tahu letak dan rupa; yang memuat gambar dan memutar jamnya js/ruang-koleksi.js. 1 satuan = T.s px di layar.
// Dari belakang ke depan: langit, hutan di luar, dinding kaca, tanaman gantung, meja, pot dan tanamannya, berkas matahari, kanopi di atas.
import { RUMAH, TANAMAN, FOTO } from './peta.js';
import { TUMBUH, GANTUNG } from './lukis.js';

export const JARAK = 1.08, TEPI = .74, TANAH = .41;      // jarak antarpot; sela di kedua ujung meja; tinggi tanah di atas alas potnya
const POT = ['a', 'b', 'c'];
/** Pot untuk buah ke-i: selang-seling, tetapi buah yang sama selalu di pot yang sama. */
export const potDari = i => POT[(i * 2 + (i / 3 | 0)) % 3];

/** Bentuk tanaman tiap buah (gambarnya di scripts/dunia/kaca.py: BENTUK). Yang tidak disebut: rimbun. */
const DAUN = {
  mangga: 'kweni bambangan mangga-lalijiwa kasturi gandaria durian lai eboni ara-sulawesi', sirip: 'duku wuluh belimbing rambutan matoa kecapi', palem: 'salak pinang-jawa pinang-yaki',
  pandan: 'buah-merah pandan-maluku pandan-beguin pandan-rambat', jahe: 'honje-hitam honje-matahari kapulaga-merah', talas: 'keladi-sulawesi', bangkai: 'bangkai-jawa bunga-bangkai',
  perdu: 'beri-jingga beri-emas ranti-gunung parijoto mentigi mahkota-dewa', besar: 'cempedak kluwek ara-padang dengen simpur-sulawesi kepel',
};
const BENTUK = Object.fromEntries(Object.entries(DAUN).flatMap(([b, isi]) => isi.split(' ').map(id => [id, b])));
export const bentukDari = id => BENTUK[id] || 'rimbun';
/** Buahnya di antara daun belakang dan daun depan: tinggi tengahnya di atas tanah pot, dan sisi terpanjangnya, dalam satuan. */
const BUAH = { bangkai: [.40, .92], jahe: [.36, .74], palem: [.46, .70], pandan: [.46, .72] }, BIASA = [.47, .64];

/** Letak pot ke-i, dan panjang mejanya untuk n pot. */
export const letakPot = i => TEPI + (i + .5) * JARAK;
export const panjangMeja = n => TEPI * 2 + n * JARAK;
/** Tunas yang ikut dipajang: paling sedikit enam, dan cukup untuk memenuhi layar selebar `layar` satuan. */
export const banyakTunas = (buka, semua, layar) => Math.min(semua - buka, Math.max(6, Math.ceil((layar - TEPI * 2) / JARAK) + 1 - buka));

const acak = (i, s = 0) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
const SIANG = { z0: [.62, .90, .86, 0], z1: [.80, .95, .80, 0], z2: [.55, .80, .52, 0], z4: [1, .93, .68], hutan: [.80, .95, .84], berkas: [1, .93, .66], terang: .86, kilau: .42, atas: .74 };
const MALAM = { z0: [.045, .13, .20, 0], z1: [.07, .21, .25, 0], z2: [.05, .16, .15, 0], z4: [.62, .80, .92], hutan: [.07, .20, .23], berkas: [.42, .62, .78], terang: .50, kilau: .13, atas: .30 };
const LENTERA = 4.32;      // satu lentera di tiap ruas dinding

/**
 * T   tata letak (js/ruang-koleksi.js: tata())      cam  geseran meja dalam satuan      t  detik
 * A   { rumah, bentuk: {nama: tekstur}, buah: {id: tekstur}, label: {id: tekstur}, percik }      K  { buah, tunas, tunjuk, angin, gelap }
 */
export function lukisRumah(L, T, cam, t, A, K) {
  const s = T.s, yM = T.yMeja, W = T.w, R = RUMAH.isi, w = K.gelap ? MALAM : SIANG, G = A.rumah, geser = cam * s, angin = 1 + K.angin * 3;
  L.petak(0, T.yDek + 4);
  L.bidang('langit', { z0: [w.z0[0], w.z0[1], w.z0[2], geser * .12], z1: w.z1, z2: w.z2, z3: [W * .22, T.yMeja * .16, T.yMeja * .52, K.gelap ? .55 : .9], z4: w.z4 });
  if (!G) return;
  const lampu = K.gelap ? { x: 1.08 * s - geser, jarak: LENTERA * s, y: yM - 1.55 * s, jari: 1.30 * s, kuat: .56 + .03 * Math.sin(t * 3.1) + .02 * Math.sin(t * 7.7) } : null;
  /** Ulangi satu gambar menyamping sampai layarnya penuh; d = seberapa ikut bergeser. */
  const ulang = (P, lebar, d, y, o, awal = 0) => { const p = lebar * s * (o.besar || 1), x0 = awal * s - geser * d; for (let k = Math.floor(-x0 / p); x0 + k * p < W; k++) L.benda(G, Array.isArray(P[0]) ? P[((k % P.length) + P.length) % P.length] : P, x0 + (k + .5) * p, y, { ...o, s: s * (o.besar || 1) }); };

  // hutan di luar, dua lapis berkabut: makin jauh makin menyatu dengan langitnya
  L.adegan({ cahaya: 1, geser: geser * .3, skala: .0021 });
  const penuh = (P, turun, paling) => Math.max(paling, (yM / s + turun + .06) * P[6] / P[5]);      // sebesar apa supaya puncaknya lewat dari tepi atas layar
  ulang(R.rimba, 8.6, .22, yM + .1 * s, { besar: penuh(R.rimba, .1, .74), kabut: [...w.hutan, .66], terang: w.terang }, 2.6);
  ulang(R.rimba, 8.6, .40, yM + .5 * s, { besar: penuh(R.rimba, .5, 1.04), kabut: [...w.hutan, .38], terang: w.terang * .96, kilau: w.kilau * .6 });
  // dinding kacanya: sedikit lebih jauh daripada mejanya, jadi lebih kecil dan bergeser sedikit lebih pelan
  L.adegan({ cahaya: 1, geser: geser * .84, skala: .0030, lampu: lampu && { ...lampu, x: 1.08 * s - geser * .84, jarak: LENTERA * T.dinding * s, jari: 1.35 * s, kuat: lampu.kuat * .8 } });
  ulang(R.dinding, LENTERA, .84, yM + .04 * s, { besar: T.dinding, terang: w.terang + .06, kilau: w.kilau });
  // yang bergantung di palangnya
  L.adegan({ cahaya: 1, geser: geser * .92, skala: .0034, lampu: lampu && { ...lampu, x: .5 * LENTERA * T.dinding * s - geser * .84, jarak: LENTERA * T.dinding * s } });
  const GT = ['gantung_pakis', 'gantung_kantong', 'gantung_sulur', 'gantung_anggrek'], jg = 3.05 * T.gantung;
  for (let k = Math.floor((geser * .92 / s - 2) / jg); (k + .1) * jg - 1 < geser * .92 / s + W / s; k++) {
    const x = (k + .62 + .24 * acak(k, 3)) * jg * s - geser * .92, n = GT[((k % 4) + 4) % 4], y = T.yAtas + (.10 + .34 * acak(k, 5)) * s;
    L.benda(G, R[n], x, y, { s: s * .92 * T.gantung, jenis: GANTUNG, kuat: (3.2 + 5 * K.angin) * s / 100, fase: k * 1.9, laju: .8 + .25 * acak(k, 7), rambat: .5, terang: w.terang, kilau: w.kilau });
  }
  if (lampu) for (let k = Math.floor((geser * .84 / s - 1) / (LENTERA * T.dinding)); k * LENTERA * T.dinding * s - geser * .84 < W + s; k++) L.benda(G, R.lentera, (k + .5) * LENTERA * T.dinding * s - geser * .84, yM - 2.02 * s * T.dinding / .82, { s: s * 1.15, jenis: GANTUNG, kuat: 2.2 * angin * .5, fase: k, laju: 1.1, terang: 1.55 });
  L.bidang('berkas', { z0: [0, 0, K.gelap ? -.42 : .62, K.gelap ? .18 : .66], z1: [...w.berkas, geser * .7] });

  // meja panjangnya, lalu tiap pot
  L.adegan({ cahaya: 1, geser, skala: .0040, lampu: lampu && { ...lampu, y: yM - .75 * s, jari: 1.45 * s } });
  ulang([R.meja_a, R.meja_b], 4.32, 1, yM, { terang: w.terang + .04, kilau: w.kilau * .9 });
  const n = K.buah.length, akhir = n + K.tunas, i0 = Math.max(0, Math.floor((cam - TEPI) / JARAK - 1)), i1 = Math.min(akhir - 1, Math.ceil((cam + W / s - TEPI) / JARAK + .6));
  const yT = yM - TANAH * s, bayang = i => L.benda(A.percik, A.percik.sorot, letakPot(i) * s - geser + .03 * s, yM + .01 * s, { ukuran: [.98 * s, .25 * s], pangkal: [.5, .5], kabut: [.10, .06, .02, 1], alfa: K.gelap ? .5 : .42 });
  for (let i = i0; i <= i1; i++) bayang(i);
  for (let i = i0; i <= i1; i++) {
    const x = letakPot(i) * s - geser, besar = .97 + .06 * acak(i, 1), pot = R['pot_' + potDari(i)], tunjuk = K.tunjuk === i ? 1 : 0, sorot = tunjuk ? .16 : 0;
    if (i >= n) {      // belum berbuah: tunas kecil di pot yang masih redup
      L.benda(G, pot, x, yM, { s: s * .9, terang: w.terang * .80, kilau: w.kilau * .5, kabut: [.36, .42, .34, .30] });
      L.benda(G, R.tunas, x, yM - TANAH * .9 * s, { s: s * (.86 + .3 * acak(i, 2)), jenis: TUMBUH, kuat: 1.6 * angin, fase: i, laju: 1.3, terang: w.terang, kilau: w.kilau }); continue;
    }
    const id = K.buah[i].id, b = bentukDari(id), M = A.bentuk[b], P = TANAMAN[b], goyang = { jenis: TUMBUH, kuat: (2.6 + 7 * K.angin + 2.5 * tunjuk) * s / 100, fase: i * 1.7, laju: 1.0 + .35 * acak(i, 4), rambat: .5, terang: w.terang + sorot, kilau: w.kilau, cermin: acak(i, 6) > .5 ? 1 : -1 };
    L.benda(G, pot, x, yM, { s: s * besar, terang: w.terang + sorot, kilau: w.kilau * .8 });
    const f = A.buah[id], F = FOTO.buah[id], [tg, uk] = BUAH[b] || BIASA, q = Math.sin(t * goyang.laju + goyang.fase - .2) * goyang.kuat * .30, tumbuh = f ? Math.min(1, (t - f.sejak) * 2.6) : 0, membal = f ? 1 - Math.pow(1 - tumbuh, 3) * Math.cos(tumbuh * 7) : 0;
    if (M) L.benda(M, P.b, x, yT + .02 * s, { ...goyang, s: s * besar * (1 + .02 * tunjuk) });
    if (f && M) {
      const k = uk * s * besar * (1 + .10 * tunjuk) * (.6 + .4 * membal) / Math.max(F[0], F[1]), y = yT - tg * s * besar, a = Math.min(1, tumbuh * 1.6);
      L.benda(A.percik, A.percik.sorot, x + q, y + .05 * s, { ukuran: [F[0] * k * 1.18, F[1] * k * 1.18], pangkal: [.5, .5], kabut: [.06, .14, .03, 1], alfa: .46 * a });      // bayangan di daun belakangnya
      L.benda(f, [0, 0, f.w, f.h, f.w / 2, f.h / 2, 1], x + q, y, { ukuran: [F[0] * k, F[1] * k], putar: q * .012, terang: K.gelap ? .78 : 1.02, kilau: w.kilau * .35, alfa: a });
    }
    if (M) L.benda(M, P.d, x, yT + .02 * s, { ...goyang, kuat: goyang.kuat * .7, s: s * besar * (1 + .02 * tunjuk) });
    const l = A.label[id]; if (l) L.benda(l, [0, 0, l.w, l.h, l.w / 2, l.h / 2, 1], x, yM - .175 * s, { ukuran: [l.lebar, l.tinggi], terang: K.gelap ? .90 : 1 });
  }

  // debu yang melayang di berkas matahari; malam hari: kunang-kunang
  const m = K.gelap ? 9 : 16;
  for (let i = 0; i < m; i++) {
    const v = .10 + .14 * acak(i, 8), rx = (acak(i, 9) * 1.3 + t * .006 * (acak(i, 10) - .3) - geser * .0007 * (.7 + v)) % 1.2, x = ((rx + 1.2) % 1.2 - .1) * W + Math.sin(t * v * 3 + i) * 14, y = T.yAtas + (yM - T.yAtas) * ((acak(i, 11) + .06 * Math.sin(t * v * 2.1 + i * 2)) % 1);
    const u = K.gelap ? Math.pow(Math.max(0, Math.sin(t * (.5 + v * 2) + i * 2.4)), 3) : .24 + .22 * Math.sin(t * (.6 + v * 3) + i * 1.7), z = K.gelap ? 24 : 5 + 4 * acak(i, 12);
    if (u > .02) L.benda(A.percik, A.percik.sorot, x, y, { ukuran: [z, z], pangkal: [.5, .5], kabut: K.gelap ? [1.0, .86, .34, 1] : [1, .97, .80, 1], alfa: u });
  }
  // kanopi yang menjuntai paling depan, di balik judulnya
  L.adegan({ cahaya: 1, geser: geser * 1.12, skala: .0026 });
  ulang(R.atas, 4.32, 1.12, T.yAtas - .52 * s, { besar: T.kanopi, jenis: GANTUNG, kuat: (2.4 + 6 * K.angin) * s / 100, fase: .4, laju: .7, rambat: .6, terang: w.atas, kilau: w.kilau * .7 }, -1.3);
}

/** Papan di antara kedua ruang, tempat Ngunguk & Cegu berdiri: diam di tempat, dan bayangannya jatuh ke air. Dilukis sesudah akuariumnya. */
export function lukisDek(L, T, A, gelap) {
  if (!A.rumah) return; const w = gelap ? MALAM : SIANG, P = RUMAH.isi.dek, k = 100 * P[2] / P[6], tinggi = T.dek + 3;
  L.petak(T.yDek - 1, T.yAir + 40); L.adegan({ cahaya: 1, geser: 0, skala: .0034 });
  L.benda(A.percik, A.percik.sorot, T.w / 2, T.yAir + 2, { ukuran: [T.w * 2.4, 66], pangkal: [.5, .5], kabut: [.01, .08, .12, 1], alfa: .62 });
  for (let x = 0; x < T.w; x += k) L.benda(A.rumah, P, x + k / 2, T.yDek, { ukuran: [k, tinggi], pangkal: [.5, 0], terang: gelap ? .47 : .90, kilau: w.kilau * .55 });
}

/** Pot ke berapa yang ada di titik layar (x, y)? -1 = tidak ada. */
export function potDi(T, cam, n, x, y) {
  if (y > T.yMeja + 10 || y < T.yMeja - 1.62 * T.s) return -1; const i = Math.round((x / T.s + cam - TEPI) / JARAK - .5); return i >= 0 && i < n && Math.abs(letakPot(i) - x / T.s - cam) < .5 ? i : -1;
}
