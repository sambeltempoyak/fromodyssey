// Akuarium panjang di #/koleksi (sejak 1.37): satu tangki yang bisa digeser dari barat ke timur Nusantara. Tiap wilayah punya warna air, batu, dan
// tumbuhannya sendiri, dan baru ada kalau salah satu ikannya sudah terbuka. Panjangnya mengikuti jumlah ikan, jadi tidak pernah penuh sesak.
//
//   susunAir(ikan, T)      letak semuanya untuk ukuran layar T: { panjang, wilayah, ikan, hiasan }. Ajek: ikan yang sama selalu di tempat yang sama
//   renang(f, t)           ikan f ada di mana pada detik t: { x, y, hadap (-1 kiri .. 1 kanan), laju, naik }
//   lukisAir(L, T, cam, t, dt, A, K)   ikanDi(T, cam, K, x, y)   wilayahDi(K, x)   acuan(s, m, W)   geserUntuk(x, m, W)
//
// Letak dalam px dari ujung kiri tangki. d = jauhnya dari kaca depan, 0..1: yang jauh lebih kecil, lebih pudar oleh airnya, dan bergeser lebih pelan.
import { AIR, FOTO } from './peta.js';
import { TUMBUH, GANTUNG, IKAN } from './lukis.js';

const hex = s => s.split(' ').map(x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16) / 255));
/** Warna yang sama di malam hari: danau dan sungai condong ke biru tua, air rawa tetap sewarna teh. */
const REDUP = { biru: [[.30, .42, .54], [.20, .35, .47], [.24, .36, .50], [.46, .60, .78]], teh: [[.44, .38, .34], [.40, .32, .28], [.42, .34, .34], [.60, .56, .56]] };
const malam = (air, teh) => air.map((c, k) => k > 3 ? c : c.map((v, i) => v * REDUP[teh ? 'teh' : 'biru'][k][i] + [.006, .014, .034][i]));
/** Dari barat ke timur. air: warna atas, tengah, dan dasarnya, lalu warna sinarnya; hias: isi lapisan jauh, tengah, dan depan (nama potongan di peta.js). */
export const WILAYAH = [
  { id: 'rawa', nama: 'Rawa gambut', ikan: 'seluang-kalbar cupang-enisae wader-garis botia cupang-edith harlequin-emas cokelat-pedang parosphromenus-bintan cupang-pangkalanbun cupang-albi gurami-vaillant seluang-nyamuk cupang-toba cupang-bangka',
    air: '#FFDC8E #D98F3C #6E3614 #FFE3A0', hias: ['kayu_b kayu_a kayu_b', 'kayu_a pakis_air kayu_b daun_merah', 'daun_merah pakis_air daun_air daun_merah'], serasah: true, akar: true, pasir: .50 },
  { id: 'jawa', nama: 'Sungai Jawa', ikan: 'wader-jawa padi-jawa cupang-jawa',
    air: '#E2F7C4 #86CDA0 #2E7A68 #FFF7CF', hias: ['batu_a batu_c', 'batu_b rumput_air batu_a batang_air', 'daun_air rumput_air batu_b'] },
  { id: 'sulawesi', nama: 'Mata air Sulawesi', ikan: 'julung-ebrardt julung-cokelat julung-kolonodale julung-merah beseng padi-neon',
    air: '#D8FFF6 #62D6DC #17829F #F2FFF4', hias: ['batu_c batu_a', 'batu_c otelia batu_b rumput_air', 'otelia batu_b daun_air'], teratai: true },
  { id: 'poso', nama: 'Danau Poso', ikan: 'padi-poso-hitam padi-moncong padi-awan buntingi buntingi-besar',
    air: '#CDEFFF #57AEE0 #1C5796 #EFFBFF', hias: ['batu_a batu_a batu_c', 'batu_a otelia batu_b', 'batu_b daun_air otelia'], siput: true },
  { id: 'malili', nama: 'Danau Malili', ikan: 'opudi opudi-bonti gobi-hitam padi-matano opudi-garis tominanga-emas julung-towuti julung-moncong opudi-antoniae opudi-sarasin tominanga-merah gobi-kuning gobi-sirip-kuning',
    air: '#D2F6FF #44A9E4 #154A98 #F0FCFF', hias: ['batu_c batu_a batu_b', 'batu_a otelia batu_c batu_b', 'batu_b otelia daun_air batu_b'], siput: true, udang: true },
  { id: 'papua', nama: 'Danau Papua', ikan: 'pelangi-fredericki pelangi-ifaten pelangi-kamaka pelangi-bleher pelangi-lakamora pelangi-neon pelangi-merah pelangi-grime pelangi-boeseman',
    air: '#E6FCD6 #5CCBAA #136A6C #FBFFE2', hias: ['kayu_a batu_a rumput_air', 'rumput_air batang_air batu_b kayu_a', 'batang_air daun_air rumput_air'], teratai: true },
].map(w => { const air = [...hex(w.air), [w.pasir || .09, 0, 0]]; return { ...w, ikan: w.ikan.split(' '), hias: w.hias.map(h => h.split(' ')), air, malam: malam(air, !!w.serasah) }; });      // yang kelima: seberapa banyak pasirnya diwarnai dasar airnya

/** Panjang badannya kira-kira, dalam cm: yang kecil digambar lebih kecil, tetapi selisihnya jauh dihaluskan (botia dua puluh kali seluang nyamuk). */
const CM = { 'wader-jawa': 8, 'seluang-kalbar': 2.5, 'padi-jawa': 2.2, 'opudi-bonti': 6.5, 'gobi-hitam': 4.3, 'padi-poso-hitam': 5.5, 'julung-ebrardt': 9, 'cupang-jawa': 5, 'padi-matano': 4.5, 'padi-moncong': 5.5, 'opudi-garis': 17, 'tominanga-emas': 5.5, 'julung-moncong': 12, 'padi-awan': 3.3, 'pelangi-fredericki': 12, 'wader-garis': 10, botia: 24, 'tominanga-merah': 5.4, 'gobi-kuning': 3.3, 'gobi-sirip-kuning': 5.7, buntingi: 8.5, 'buntingi-besar': 17, 'harlequin-emas': 3, 'cokelat-pedang': 4.5, 'parosphromenus-bintan': 2.7, 'cupang-pangkalanbun': 3.6, 'cupang-albi': 3, 'pelangi-bleher': 12, 'seluang-nyamuk': 2, 'cupang-toba': 4.2, 'padi-neon': 3, 'cupang-bangka': 3.6, 'pelangi-merah': 15, 'pelangi-grime': 10, 'pelangi-boeseman': 11 };
const besar = id => Math.min(1.42, Math.pow((CM[id] || 7) / 7, .27));
/** Kebiasaannya: di bawah muka air, di dasar, tenang di dekat tumbuhan, atau berkelana di tengah. */
export const lakuDari = id => /^(julung|padi|buntingi)/.test(id) ? 'atas' : /^(gobi|botia)/.test(id) ? 'dasar' : /^(cupang|paros|gurami|cokelat)/.test(id) ? 'tenang' : 'tengah';
const RUANG = { atas: [.17, .40], tengah: [.27, .60], tenang: [.38, .66], dasar: [.715, .755] };      // tinggi berenangnya, bagian dari tinggi airnya
const AYUN = .22;      // seberapa pelan yang paling jauh ikut bergeser

const acak = (i, s = 0) => { const x = Math.sin(i * 91.7 + s * 47.3 + 3.1) * 24634.6345; return x - Math.floor(x); };
const jepit = (x, a, b) => Math.max(a, Math.min(b, x)), halus = u => u * u * (3 - 2 * u);

export function susunAir(buka, T) {
  const l = T.ikan, W = T.w, ikan = [], hiasan = [], wilayah = []; let x = 0;
  const ada = WILAYAH.map(w => ({ w, isi: buka.map((f, i) => ({ f, i })).filter(o => w.ikan.includes(o.f.id)) })).filter(o => o.isi.length);
  const sela = l * .55, jarak = l * 1.0, lebar = ada.map(o => Math.max(o.isi.length * jarak + sela * 2, Math.min(W * .74, l * 3.2))), kurang = W * 1.12 - lebar.reduce((a, b) => a + b, 0);
  ada.forEach(({ w, isi }, n) => {
    const p = lebar[n] + Math.max(0, kurang) / ada.length, langkah = (p - sela * 2) / isi.length; wilayah.push({ ...w, x0: x, x1: x + p, buka: isi.length });
    isi.forEach(({ f, i }, k) => {
      const laku = lakuDari(f.id), [a, b] = RUANG[laku], s = i * 7 + 1, d = laku === 'dasar' ? .06 + .16 * acak(s, 1) : [.04, .62, .30, .84][(k + n) % 4] + .10 * acak(s, 1), F = FOTO.ikan[f.id];
      const lw = F[5], lh = F[6], pj = l * besar(f.id), skala = Math.min(1, l * .86 / (pj * lh / lw));      // ukurannya sesudah badannya diluruskan
      const R = { atas: .40, tengah: .62, tenang: .22, dasar: .30 }[laku] * jarak * (.8 + .5 * acak(s, 2)), w1 = { atas: .30, tengah: .40, tenang: .26, dasar: .1 }[laku] * (.8 + .45 * acak(s, 3));
      ikan.push({ id: f.id, i, laku, d, x: x + sela + (k + .5) * langkah + (acak(s, 4) - .5) * langkah * .28, y: T.yAir + T.hAir * (a + (b - a) * ((k * .618 + acak(s, 5) * .25) % 1)), l: pj * skala, h: pj * skala * lh / lw, R, r: { atas: 4, tengah: 9, tenang: 6, dasar: 0 }[laku], w1, w2: w1 * 2.63, w3: .5 + .4 * acak(s, 6), p: acak(s, 7) * 6.283, T0: 5 + 4 * acak(s, 8), s, fase: acak(s, 9) * 6, kejut: 0 });
    });
    // batu, kayu, dan tumbuhannya: tiga lapis
    const u = T.sAir, tabur = (L, jrk, d, y, sk, sel) => { const m = Math.max(1, Math.round(p / (jrk * u))); for (let k = 0; k < m; k++) { const g = L[(k + n) % L.length], z = n * 53 + k * 3 + sel; hiasan.push({ g, x: x + (k + .5 + (acak(z, 1) - .5) * .55) * p / m, y, d: d + .12 * acak(z, 2), s: sk * (.84 + .34 * acak(z, 3)), balik: acak(z, 4) > .5 ? 1 : -1, fase: acak(z, 5) * 6 }); } };
    tabur(w.hias[0], 1.9, .84, T.yAir + T.hAir * .765, 1.12, 11); tabur(w.hias[1], 1.75, .42, T.yAir + T.hAir * .815, .92, 23); tabur(w.hias[2], 1.55, .0, T.yAir + T.hAir * .905, .80, 37);
    if (w.akar) tabur(['akar_atas'], 2.6, .36, T.yAir - .06 * u, .92, 41); if (w.teratai) tabur(['teratai'], 4.4, .22, T.yAir + .10 * u, .98, 47);
    if (w.siput) tabur(['siput'], 3.4, .05, T.yAir + T.hAir * .875, 1, 53); if (w.udang) tabur(['udang'], 2.9, .16, T.yAir + T.hAir * .845, 1, 59);
    x += p;
  });
  hiasan.sort((a, b) => b.d - a.d); const urut = ikan.slice().sort((a, b) => b.d - a.d);
  return { panjang: Math.round(x), wilayah, ikan: ikan.sort((a, b) => a.i - b.i), urut, hiasan };
}

/** Jalan renangnya: ajek dari jam, jadi tidak ada keadaan yang harus disimpan. Yang di dasar diam lama lalu meluncur sebentar. */
export function renang(f, t) {
  if (f.laku === 'dasar') {
    const u = t / f.T0 + f.p, k = Math.floor(u), e = u - k, ke = n => acak(f.s * 13 + n, 3) * 2 - 1, a = ke(k), b = ke(k + 1), z = ke(k - 1), g = jepit((e - .74) / .26, 0, 1), dulu = Math.sign(a - z) || 1, kini = Math.sign(b - a) || 1, m = jepit((e - .70) / .08, 0, 1);
    return { x: f.x + f.R * (a + (b - a) * halus(g)), y: f.y - Math.sin(g * Math.PI) * f.l * .10, hadap: dulu + (kini - dulu) * halus(m), laju: g > 0 && g < 1 ? Math.abs(b - a) * f.R / (.26 * f.T0) * 1.5 * Math.sin(g * Math.PI) : 0, naik: 0 };
  }
  const a = f.w1 * t + f.p, b = f.w2 * t + f.p * 2.3, v = f.R * (.74 * f.w1 * Math.cos(a) + .26 * f.w2 * Math.cos(b)), v0 = f.R * f.w1 * .14, c = t * f.w3 + f.p * 1.7;
  return { x: f.x + f.R * (.74 * Math.sin(a) + .26 * Math.sin(b)), y: f.y + f.r * (Math.sin(c) + .4 * Math.sin(c * 2.3 + 1)), hadap: Math.tanh(v / v0), laju: Math.abs(v), naik: f.r * f.w3 * Math.cos(c) };
}

/** Letak di layar dari letak di tangki: yang jauh bergeser lebih pelan. */
const kolom = (T, cam, x, d) => T.w / 2 + (x - cam - T.w / 2) * (1 - AYUN * d);
const campur = (a, b, u) => a.map((x, i) => x + (b[i] - x) * u);
/** Warna air di titik x: membaur di sekitar batas dua wilayah. */
export function warnaDi(K, x, gelap) {
  const Z = K.wilayah, w = gelap ? 'malam' : 'air'; let i = Z.findIndex(z => x < z.x1); if (i < 0) i = Z.length - 1; const z = Z[i], C = z[w], lebar = 190;
  const j = i && x - z.x0 < lebar ? i - 1 : i < Z.length - 1 && z.x1 - x < lebar ? i + 1 : -1; if (j < 0) return C;
  const u = .5 + .5 * halus(jepit((j < i ? x - z.x0 : z.x1 - x) / lebar, 0, 1)); return C.map((c, k) => campur(Z[j][w][k], c, u));
}
export const wilayahDi = (K, x) => { const i = K.wilayah.findIndex(w => x < w.x1); return i < 0 ? K.wilayah.length - 1 : i; };
/** Titik di tangki yang menentukan nama wilayahnya, untuk geseran s dari 0 sampai m di layar selebar W: tengah layar, tetapi di dekat kedua ujung ia ikut ke tepi.
 *  Kalau selalu tengah layar, di layar lebar wilayah paling ujung tidak pernah terpilih dan panahnya tampak macet. geserUntuk = kebalikannya. */
export const acuan = (s, m, W) => { const h = Math.min(W, m) / 2; return m < 2 ? W / 2 : s < h ? s * (1 + W / 2 / h) : s > m - h ? m + W - (m - s) * (1 + W / 2 / h) : s + W / 2; };
export const geserUntuk = (x, m, W) => { const h = Math.min(W, m) / 2, k = 1 + W / 2 / h; return m < 2 ? 0 : x < h * k ? x / k : x > m + W - h * k ? m - (m + W - x) / k : x - W / 2; };

const letak = {};      // letak tiap ikan di bingkai terakhir, untuk ketukan: id → { x, y, l, h }
/** A: { air, percik, foto: {id: tekstur}, label }   K: hasil susunAir + { tunjuk, gelap }. dt = 0: gambar diam. */
export function lukisAir(L, T, cam, t, dt, A, K) {
  const W = T.w, y0 = T.yAir, h = T.hAir, u = T.sAir, G = A.air, R = AIR.isi, gelap = K.gelap, cl = warnaDi(K, cam, gelap), cm = warnaDi(K, cam + W / 2, gelap), cr = warnaDi(K, cam + W, gelap), sinar = cm[3], terang = gelap ? .58 : .88, kilau = gelap ? .34 : .56;
  L.petak(y0, y0 + h); L.bidang('air', { z0: cl[0], z1: cl[1], z2: cl[2], z3: cm[0], z4: cm[1], z5: cm[2], z6: cr[0], z7: cr[1], z8: cr[2], z9: [...sinar.map(c => c * (gelap ? .55 : 1)), cam] });
  if (!G) return;
  // warna air pada kedalaman d di titik layar (x, y): benda yang jauh membaur ke sana
  const kabut = (x, y, d, k = .62) => { const a = jepit(x / W, 0, 1), v = jepit((y - y0) / h, 0, 1), i = v < .46 ? 0 : 1, f = v < .46 ? v / .46 : (v - .46) / .54, [p, q, b] = a < .5 ? [cl, cm, a * 2] : [cm, cr, a * 2 - 1], c = campur(campur(p[i], q[i], b), campur(p[i + 1], q[i + 1], b), f); return [...c, jepit(.05 + k * d, 0, .92)]; };
  const pasir = (d, y, sk, kbt) => { const p = 4.655 * u * sk, g = -cam * (1 - AYUN * d) + W / 2 * AYUN * d; for (let k = Math.floor(-g / p); g + k * p < W; k++) { const x = g + (k + .5) * p; L.benda(G, R.pasir, x, y, { s: u * sk, sy: 1.15, terang: terang * (1.0 - .04 * (1 - d)), kilau: kilau * (.78 - .3 * d), kabut: d ? kabut(W / 2, y, kbt) : [...cm[2], cm[4][0]] }); } };
  const serasah = () => { const p = 4.655 * u; for (const w of K.wilayah) if (w.serasah) for (let k = 0; k * p < w.x1 - w.x0 + p * .2; k++) { const x = w.x0 + (k + .5) * p - cam; if (x > -p && x < W + p && x + p * .3 < w.x1 - cam) L.benda(G, R.serasah, x, y0 + h * .905, { s: u, terang, kilau }); } };
  const hias = o => {
    const x = kolom(T, cam, o.x, o.d), P = R[o.g], s = u * o.s * (1 - .20 * o.d), lb = P[2] / P[6] * s; if (x < -lb || x > W + lb) return;
    const daun = /rumput|batang|otelia|pakis|daun_/.test(o.g), gantung = o.g === 'akar_atas' || o.g === 'teratai', e = { s, cermin: o.balik, terang, kilau: kilau * (.70 - .35 * o.d), kabut: kabut(x, o.y - P[5] / P[6] * s * .5, o.d, .80) };
    if (o.g === 'siput') { const m = Math.sin(t * .02 + o.fase); L.benda(G, P, x + m * 26, o.y, { ...e, cermin: Math.cos(t * .02 + o.fase) > 0 ? -1 : 1 }); return; }
    if (o.g === 'udang') { const k = Math.floor(t / 4 + o.fase), v = t / 4 + o.fase - k, loncat = v > .88 ? Math.sin((v - .88) / .12 * Math.PI) : 0; L.benda(G, P, x + (acak(k, 5) - .5) * 24 * 1, o.y - loncat * 12, { ...e, putar: -loncat * .3 }); return; }
    if (!gantung && o.d < .5) L.benda(A.percik, A.percik.sorot, x + .06 * u, o.y - .01 * u, { ukuran: [lb * (daun ? .95 : 1.16), .20 * u * o.s], pangkal: [.5, .5], kabut: [cm[2][0] * .28, cm[2][1] * .28, cm[2][2] * .28, 1], alfa: .52 * (1 - o.d) });      // bayangan di kakinya
    L.benda(G, P, x, o.y, { ...e, sy: o.g === 'teratai' ? h * .80 / (P[3] / P[6] * s) : 1, jenis: gantung ? GANTUNG : daun ? TUMBUH : 0, kuat: gantung ? (o.g === 'teratai' ? 5 : 4) * u / 100 : 8.5 * u / 100, fase: o.fase, laju: gantung ? .55 : .85, rambat: gantung ? 1.2 : 2.5 });
  };
  const bayang = (x, y, l, d) => { const yp = y0 + h * (.90 - .11 * d), j = jepit((yp - y) / h, 0, 1); L.benda(A.percik, A.percik.sorot, x + (yp - y) * .16, yp, { ukuran: [l * (.86 + .5 * j), l * .17], pangkal: [.5, .5], kabut: [cl[2][0] * .3, cl[2][1] * .3, cl[2][2] * .3, 1], alfa: .40 * (1 - j * .92) }); };

  L.adegan({ cahaya: 0, geser: cam * .8, skala: .0052 });
  pasir(.9, y0 + h * .745, 1.22, .80);
  const hsl = K.hiasan; let q = 0; const sampai = d => { while (q < hsl.length && hsl[q].d >= d) hias(hsl[q++]); };
  sampai(.7);
  // ikan, dari yang paling jauh; batu dan tumbuhan yang jaraknya sama diselipkan di antaranya
  let tengah = false, depan = false; const tegur = [];
  for (const f of K.urut) {
    if (!tengah && f.d < .56) { sampai(.36); tengah = true; } if (!depan && f.d < .28) { sampai(.13); pasir(0, y0 + h * .865, 1, 0); serasah(); depan = true; }
    const p = renang(f, t); f.kejut *= Math.exp(-dt * 1.6); const x = kolom(T, cam, p.x + f.kejut * 60, f.d), y = p.y, s = 1 - .27 * f.d, l = f.l * s, tb = f.h * s, o = letak[f.id] ||= {}; o.x = x; o.y = y; o.l = l; o.h = tb; o.d = f.d;
    if (x < -l || x > W + l) continue;
    f.fase = (f.fase + dt * (3.6 + p.laju * .17 + Math.abs(f.kejut) * 14)) % 628.3; const tx = A.foto[f.id]; if (!tx) continue;
    const muncul = jepit((t - tx.sejak) * 2.2, 0, 1), ini = K.tunjuk === f.id; bayang(x, y, l * Math.max(.35, Math.abs(p.hadap)), f.d);
    L.benda(tx, [0, 0, tx.w, tx.h, tx.w * .55, tx.h / 2, 1], x, y, { ukuran: [l * (ini ? 1.07 : 1), l * (ini ? 1.07 : 1) * tx.h / tx.w], pangkal: [.55, .5], jenis: IKAN, cermin: Math.sign(p.hadap || 1) * Math.max(.15, Math.abs(p.hadap)), kuat: .42 + .62 * jepit(p.laju / 46 + Math.abs(f.kejut), 0, 1), fase: Math.sin(t * .5 + f.p) > 0 ? 1 : -1, laju: f.fase, putar: jepit(p.naik / (p.laju + 26), -.4, .4) * Math.sign(p.hadap || 1) * .5, terang: (gelap ? .74 : 1.0) + (ini ? .14 : 0), kilau: kilau * .42, kabut: kabut(x, y, f.d, ini ? .08 : .27), alfa: muncul });
    if (ini) tegur.push([f, x, y - tb / 2]);
  }
  if (!tengah) sampai(.36); if (!depan) { sampai(.13); pasir(0, y0 + h * .865, 1, 0); serasah(); } sampai(-1);
  // gelembung dari sela batu, dan debu air (malam hari: jasad renik yang berpendar sebentar-sebentar)
  for (let c = Math.floor((cam - 200) / 640); c * 640 < cam + W + 200; c++) for (let k = 0; k < 6; k++) { const v = (t * (.085 + .02 * acak(c, 3)) + k / 6 + acak(c, 4)) % 1, x = kolom(T, cam, (c + .5 + .3 * acak(c, 5)) * 640, .2) + Math.sin(t * 1.6 + k * 2 + v * 9) * 5, z = (5 + 8 * acak(c * 7 + k, 6)) * (.7 + .5 * v); if (x > -20 && x < W + 20) L.benda(A.percik, A.percik.gelembung, x, y0 + h * (.84 - .78 * v), { ukuran: [z, z], pangkal: [.5, .5], alfa: Math.min(1, v * 8, (1 - v) * 9) * .8 }); }
  for (let k = 0; k < 12; k++) { const r = acak(k, 21), x = ((r * 1.3 + t * .004 * (r - .5) - cam / W * (.75 + .2 * r)) % 1.2 + 1.2) % 1.2 * W - W * .1, z = (gelap ? 5 : 2.5) + 3 * acak(k, 22); L.benda(A.percik, A.percik.sorot, x, y0 + h * ((acak(k, 23) + t * .006) % .95), { ukuran: [z, z], pangkal: [.5, .5], kabut: gelap ? [.55, 1, .92, 1] : [1, 1, .94, 1], alfa: gelap ? .12 + .6 * Math.pow(Math.max(0, Math.sin(t * (.5 + r) + k * 2)), 4) : .30 }); }
  for (const r of K.riak || []) { const q = (t - r.t) / .9; for (const [m, z] of [[0, 104], [.16, 62]]) { const v = jepit((q - m) / (1 - m), 0, 1), b = 14 + z * (1 - Math.pow(1 - v, 2.4)); if (v > 0 && v < 1) L.benda(A.percik, A.percik.gelembung, r.x - cam, r.y, { ukuran: [b, b], pangkal: [.5, .5], alfa: (1 - v) * .75 }); } }      // ketukan di air
  L.bidang('permukaan', { z0: [...sinar.map(c => c * (gelap ? .5 : .95)), cam] });
  for (const [f, x, y] of tegur) { const l = A.label && A.label[f.id]; if (l) L.benda(l, [0, 0, l.w, l.h, l.w / 2, l.h, 1], jepit(x, l.lebar / 2 + 6, W - l.lebar / 2 - 6), Math.max(y - 7, y0 + l.tinggi + 4), { ukuran: [l.lebar, l.tinggi], terang: 1 }); }
}
/** Ikan paling dekat ke kaca di titik layar (x, y); bidang sentuhnya paling kecil 48 x 44 px. */
export function ikanDi(T, cam, K, x, y) {
  let id = null, j = 1; for (const f of K.ikan) { const o = letak[f.id]; if (!o) continue; const a = Math.abs(x - o.x) / Math.max(24, o.l * .5 + 4), b = Math.abs(y - o.y) / Math.max(22, o.h * .5 + 5), r = Math.max(a, b) + o.d * .05; if (Math.max(a, b) < 1 && r < j + .05) { j = r; id = f.id; } } return id;
}
/** Ketukan di air: ikan di dekatnya menyingkir sebentar. */
export function kejutkan(T, K, x, y) { for (const f of K.ikan) { const o = letak[f.id]; if (!o) continue; const dx = o.x - x, dy = o.y - y, r = Math.hypot(dx, dy); if (r < 190) f.kejut = jepit(f.kejut + Math.sign(dx || 1) * (1 - r / 190), -1, 1); } }
