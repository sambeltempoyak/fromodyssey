// Rumah kaca di #/koleksi (sejak 1.37, rupa lukis sejak 1.41): bibit yang sudah berbuah berjajar di satu meja panjang, urut dari yang pertama terbuka, lalu tunas
// yang belum, masing-masing dengan apa yang membukanya di bibir meja (sejak 1.44). Berkas ini hanya tahu letak dan rupa; yang memuat gambar dan memutar jamnya js/ruang-koleksi.js. 1 satuan = T.s px di layar.
// Dari belakang ke depan: dinding, pohon dan belukar kabur, cahaya dan kusen, papan di bawah meja, meja, lalu pot, daun, buah, dan namanya di bibir meja.
import { RUMAH, TANAMAN } from './peta.js';
import { FOTO } from './foto.js';
import { TUMBUH, sinari } from './lukis.js';

export const JARAK = 1.13, TEPI = .74, TANAH = 124 / 300;      // jarak antarpot; sela di kedua ujung meja; tinggi tanah di atas alas potnya
export const BIBIR = [.075, .365], PUNCAK = 1.43;              // bibir meja tempat namanya: dari dan sampai berapa satuan di bawah alas pot; tinggi tanaman tertinggi di atasnya
const POT = ['a', 'b', 'c'];
/** Pot untuk buah ke-i: selang-seling, tetapi buah yang sama selalu di pot yang sama. */
export const potDari = i => POT[(i * 2 + (i / 3 | 0)) % 3];

/** Bentuk tanaman tiap buah (gambarnya di scripts/lukis/seni.mjs: TANAMAN). Yang tidak disebut: rimbun. */
const DAUN = {
  mangga: 'kweni bambangan mangga-lalijiwa kasturi gandaria durian lai eboni ara-sulawesi', sirip: 'duku wuluh belimbing rambutan matoa kecapi', palem: 'salak pinang-jawa pinang-yaki',
  pandan: 'buah-merah pandan-maluku pandan-beguin pandan-rambat', jahe: 'honje-hitam honje-matahari kapulaga-merah', talas: 'keladi-sulawesi', bangkai: 'bangkai-jawa bunga-bangkai',
  perdu: 'beri-jingga beri-emas ranti-gunung parijoto mentigi mahkota-dewa', besar: 'cempedak kluwek ara-padang dengen simpur-sulawesi kepel',
};
const BENTUK = Object.fromEntries(Object.entries(DAUN).flatMap(([b, isi]) => isi.split(' ').map(id => [id, b])));
export const bentukDari = id => BENTUK[id] || 'rimbun';
/** Buahnya di antara daun belakang dan daun depan: tinggi tengahnya di atas tanah pot, dalam satuan. Sisi terpanjangnya selalu sama, jadi semuanya sama mudah dilihat. */
const TENGAH = { bangkai: .653, pandan: .587, palem: .587, jahe: .573 }, BIASA = .56, BESAR = .815, TEGAK = { 'bunga-bangkai': [-.27, .055] };      // TEGAK: fotonya miring. Tongkolnya diputar sampai berdiri, lalu diturunkan ke tangkainya
/** Letak buahnya di tanamannya: { tengah: tinggi tengahnya di atas tanah pot, besar: sisi terpanjangnya, miring: radian }, dalam satuan. Dipakai juga oleh scripts/lukis/rak.mjs. */
export const letakBuah = id => { const [miring, turun] = TEGAK[id] || [0, 0]; return { tengah: (TENGAH[bentukDari(id)] || BIASA) - turun, besar: BESAR, miring }; };

/** Letak pot ke-i, dan panjang mejanya untuk n pot. */
export const letakPot = i => TEPI + (i + .5) * JARAK;
export const panjangMeja = n => TEPI * 2 + n * JARAK;
/** Tunas yang ikut dipajang: paling sedikit enam, semua yang menunggu dipetik (tunggu) dan dua sesudahnya, dan cukup untuk memenuhi layar selebar `layar` satuan. */
export const banyakTunas = (buka, semua, layar, tunggu = 0) => Math.min(semua - buka, Math.max(6, tunggu + 2, Math.ceil((layar - TEPI * 2) / JARAK) + 1 - buka));

const acak = (i, s = 0) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); }, w = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
// dinding: atas, tengah, bawah · cahaya, kusen, papan di bawah meja (tepi, tengah) · pohon, belukar · rona = pengali warna kayu, pot, dan daun
const SIANG = { atas: w('#8fb3a2'), tengah: w('#6f9a88'), bawah: w('#43695b'), cahaya: [...w('#eef0c6'), .74], kusen: [...w('#c3d6c0'), .40], panil: [w('#1c332d'), w('#2b4a41')], pohon: w('#5d8a78'), belukar: w('#4a7565'), rona: [1, 1, 1], buah: [1, 1, 1], berkas: .20 };
const MALAM = { atas: w('#1d3f4a'), tengah: w('#17353d'), bawah: w('#10262b'), cahaya: [...w('#9fc4cf'), .46], kusen: [...w('#5d8488'), .30], panil: [w('#0d1f20'), w('#16302f')], pohon: w('#1b3e45'), belukar: w('#15333a'), rona: [.80, .87, .92], buah: [.95, .97, 1], berkas: .05 };

/**
 * T   tata letak (js/ruang-koleksi.js: tata())      cam  geseran meja dalam satuan      t  detik
 * A   { rumah, bentuk: {nama: tekstur}, buah: {id: tekstur}, label: {id: tekstur}, percik, cahaya: { aura, sinar } }
 * K   { buah, sisa: [{ x, perlu }] yang belum terbuka, tunas: berapa darinya yang dipajang, emas: id yang paling akhir dipetik, tunjuk, angin, gelap }
 */
export function lukisRumah(L, T, cam, t, A, K) {
  const s = T.s, yM = T.yMeja, W = T.w, R = RUMAH.isi, Z = K.gelap ? MALAM : SIANG, G = A.rumah, geser = cam * s, rona = Z.rona, P = A.percik;
  /** Ulangi satu gambar yang menyambung sampai layarnya penuh; d = seberapa ikut bergeser. */
  const ulang = (Q, d, y, o) => { const p = Q[2] / Q[6] * s * (o.besar || 1), x0 = -geser * d; for (let k = Math.floor(-x0 / p); x0 + k * p < W; k++) L.benda(G, Q, x0 + k * p, y, { ...o, s: s * (o.besar || 1) }); };
  const bayang = (x, y, l, h, alfa, c = [.10, .05, .02]) => L.benda(P, P.sorot, x, y, { ukuran: [l, h], pangkal: [.5, .5], kabut: [...c, 1], alfa });

  L.petak(0, yM - .16 * s); L.bidang('dinding', { z0: Z.atas, z1: Z.tengah, z2: Z.bawah });
  if (G) { ulang(R.pohon, .16, yM, { rona: Z.pohon, alfa: .9 }); ulang(R.belukar, .30, yM, { rona: Z.belukar, alfa: .85 }); }
  L.bidang('kusen', { z0: Z.cahaya, z1: Z.kusen, z2: [geser * .62, 2.3 * s, yM - 2.05 * s, Z.berkas], z3: [W * .29, T.judul + .16 * (yM - T.judul), Math.max(W * .46, yM * 1.05)], z4: [.086, .188, .165, K.gelap ? .50 : .62], z5: [(T.judul - 14) / yM, (T.judul + .55 * (yM - T.judul)) / yM, .55, .50] });
  L.petak(yM, T.yDek + 1); L.bidang('panil', { z0: Z.panil[0], z1: Z.panil[1], z2: [geser, .30 * s] });
  if (!G) return;
  L.petak(0, T.yDek + 1); ulang(R.meja, 1, yM, { rona });

  const n = K.buah.length, akhir = n + K.tunas, i0 = Math.max(0, Math.floor((cam - TEPI) / JARAK - 1)), i1 = Math.min(akhir - 1, Math.ceil((cam + W / s - TEPI) / JARAK + .6)), yT = yM - TANAH * s;
  for (let i = i0; i <= i1; i++) bayang(letakPot(i) * s - geser + .06 * s, yM + .012 * s, .98 * s, .19 * s, .62);
  const label = id => { const l = A.label[id]; if (l) L.tulis(l, letakLabel * s - geser, yM + (BIBIR[0] + BIBIR[1]) / 2 * s, K.gelap ? .92 : 1); }; let letakLabel = 0;
  for (let i = i0; i <= i1; i++) {
    letakLabel = letakPot(i); const x = letakLabel * s - geser, pot = R['pot_' + potDari(i)], tunjuk = K.tunjuk === i ? 1 : 0, g = { jenis: TUMBUH, fase: i * 1.7, laju: .75 + .25 * acak(i, 4), rambat: .5 };
    if (i >= n) {      // belum terbuka: tunas kecil. Yang tinggal dipetik di permainannya bercahaya; yang menunggu pelajaran lebih redup, supaya mata tetap ke yang sudah berbuah
      const q = K.sisa[i - n], siap = q.perlu === 'tangkap', k = siap ? 1 + .08 * tunjuk : .70 + .16 * tunjuk, besar = 1 + .03 * tunjuk; if (siap) sinari(L, A.cahaya, x, yT - .10 * s, .40 * s, t, true, K.gelap ? .86 : 1);
      L.benda(G, pot, x, yM, { s: s * .90 * besar, rona: rona.map(v => v * k) }); L.benda(G, R.tunas, x, yM - TANAH * .9 * s * besar, { ...g, s: s * (.80 + .22 * acak(i, 2)) * besar, kuat: 1.3 * s / 100, rona: rona.map(v => v * (siap ? 1.06 : .86)), cermin: acak(i, 6) > .5 ? 1 : -1 }); label(q.x.id); continue;
    }
    const id = K.buah[i].id, b = bentukDari(id), M = A.bentuk[b], Q = TANAMAN[b], besar = 1 + .03 * tunjuk, terang = tunjuk ? rona.map(v => v * 1.09) : rona, daun = { ...g, s: s * besar, kuat: (1.7 + 6 * K.angin + 1.6 * tunjuk) * s / 100, rona: terang };
    const baru = id === K.emas ? (K.gelap ? .84 : 1) : 0, yB = yT - letakBuah(id).tengah * s; if (baru) sinari(L, A.cahaya, x, yB, .60 * s, t, false, baru);      // yang paling akhir dipetik: cahayanya di belakang tanamannya, dan sedikit di belakang buahnya
    L.benda(G, pot, x, yM, { s: s * besar, rona: terang }); if (M) L.benda(M, Q.b, x, yT, daun);
    const f = A.buah[id], F = FOTO.buah[id], q = Math.sin(t * g.laju + g.fase - .25) * daun.kuat * .30, u = f ? Math.min(1, (t - f.sejak) * 2.6) : 0;
    if (f && M) {
      const { tengah, besar: sisi, miring } = letakBuah(id), k = sisi * s * besar * (1 + .04 * tunjuk) * (1 - .10 * Math.pow(1 - u, 3)) / Math.max(F[0], F[1]), y = yT - tengah * s * besar, a = Math.min(1, u * 1.6);
      if (baru) sinari(L, A.cahaya, x + q, y, .34 * s, t, false, a * baru * .55);
      bayang(x + q + .015 * s, y + .06 * s, F[0] * k * 1.34, F[1] * k * 1.30, .52 * a, [.043, .122, .098]);      // bayangannya di daun belakangnya
      L.benda(f, [0, 0, f.w, f.h, f.w / 2, f.h / 2, 1], x + q, y, { ukuran: [F[0] * k, F[1] * k], putar: q * .010 + miring, rona: Z.buah.map(v => v * (1 + .05 * tunjuk)), alfa: a });
    }
    if (M) L.benda(M, Q.d, x, yT, { ...daun, kuat: daun.kuat * .7 });
    label(id);
  }

  // debu yang melayang di cahayanya; malam hari: beberapa kunang-kunang
  for (let i = 0; i < (K.gelap ? 6 : 9); i++) {
    const v = .10 + .14 * acak(i, 8), rx = (acak(i, 9) * 1.3 + t * .005 * (acak(i, 10) - .3) - geser * .0007 * (.7 + v)) % 1.2, x = ((rx + 1.2) % 1.2 - .1) * W + Math.sin(t * v * 3 + i) * 12, y = yM * (.30 + .62 * ((acak(i, 11) + .05 * Math.sin(t * v * 2.1 + i * 2)) % 1));
    const u = K.gelap ? .8 * Math.pow(Math.max(0, Math.sin(t * (.4 + v * 2) + i * 2.4)), 3) : .13 + .10 * Math.sin(t * (.5 + v * 3) + i * 1.7), z = K.gelap ? 20 : 4 + 3 * acak(i, 12); if (u > .02) L.benda(P, P.sorot, x, y, { ukuran: [z, z], pangkal: [.5, .5], kabut: K.gelap ? [1, .86, .42, 1] : [1, .98, .86, 1], alfa: u });
  }
}

/** Papan di antara kedua ruang, tempat Ngunguk & Cegu berdiri: diam di tempat. Dilukis sesudah akuariumnya. */
export function lukisDek(L, T, A, gelap) {
  if (!A.rumah) return; const P = RUMAH.isi.dek, k = 480; L.petak(T.yDek, T.yAir);
  for (let x = 0; x < T.w; x += k) L.benda(A.rumah, P, x, T.yDek, { ukuran: [k, T.dek], pangkal: [0, 0], rona: (gelap ? MALAM : SIANG).rona });
}

/** Pot ke berapa yang ada di titik layar (x, y)? -1 = tidak ada. */
export function potDi(T, cam, n, x, y) {
  if (y > T.yMeja + BIBIR[1] * T.s || y < T.yMeja - 1.5 * T.s) return -1; const i = Math.round((x / T.s + cam - TEPI) / JARAK - .5) || 0; return i >= 0 && i < n && Math.abs(letakPot(i) - x / T.s - cam) < .54 ? i : -1;
}
