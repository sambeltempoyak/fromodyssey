// Akuarium panjang di #/koleksi (sejak 1.37, rupa lukis sejak 1.41): satu tangki yang bisa digeser dari barat ke timur Nusantara. Tiap wilayah punya warna air,
// batu, dan tumbuhannya sendiri, dan baru ada kalau salah satu ikannya sudah terbuka. Panjangnya mengikuti jumlah ikan, jadi tidak pernah penuh sesak.
// Tamunya (sejak 1.44) ikan yang belum terbuka: bayangannya saja, di wilayahnya sendiri, dengan apa yang membukanya di atasnya. Yang tinggal ditangkap bercahaya.
//
//   susunAir(ikan, T)      letak semuanya untuk ukuran layar T: { panjang, wilayah, ikan, hiasan }. Ajek: ikan yang sama selalu di tempat yang sama. ikan = [{ id }], tamu = [{ id, perlu }]
//   renang(f, t)           ikan f ada di mana pada detik t: { x, y, hadap (-1 kiri .. 1 kanan), laju, naik }
//   lukisAir(L, T, cam, t, dt, A, K)   ikanDi(T, cam, K, x, y)   wilayahDi(K, x)   acuan(s, m, W)   geserUntuk(x, m, W)
//
// Letak dalam px dari ujung kiri tangki. d = jauhnya dari kaca depan, 0..1: yang jauh lebih kecil, lebih pudar oleh airnya, dan bergeser lebih pelan.
import { AIR } from './peta.js';
import { FOTO } from './foto.js';
import { TUMBUH, IKAN, sinari } from './lukis.js';

const hex = s => s.split(' ').map(x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16) / 255));
/** Dari barat ke timur. Keenam airnya satu keluarga hijau, toska, dan biru yang teduh; hanya air rawa yang sewarna teh.
 *  air: warna atas, tengah, dasar; pasir: muka dan depannya; rona: pengali warna batu, kayu, dan tumbuhannya; dekat, tengah, jauh: isi tiga lapisannya (nama potongan di peta.js). */
export const WILAYAH = [
  { id: 'rawa', nama: 'Rawa gambut', ikan: 'seluang-kalbar cupang-enisae wader-garis botia cupang-edith harlequin-emas cokelat-pedang parosphromenus-bintan cupang-pangkalanbun cupang-albi gurami-vaillant seluang-nyamuk cupang-toba cupang-bangka',
    air: '#B8944F #735A2E #2C2A19', pasir: '#94774B #3E301C', rona: '#FFEBC8', dekat: 'kayu_b merah serasah pakis merah kayu_a serasah roset', tengah: 'kayu_a pakis kayu_b', jauh: 'jauh_kayu jauh_kayu jauh_batang' },
  { id: 'jawa', nama: 'Sungai Jawa', ikan: 'wader-jawa padi-jawa cupang-jawa',
    air: '#74B08F #2F7560 #163F38', pasir: '#A3A27F #4A6350', rona: '#F6FFEC', dekat: 'batu_a pita batu_c kerikil batang', tengah: 'batu_b pita_b batu_c', jauh: 'jauh_batu jauh_pita' },
  { id: 'sulawesi', nama: 'Mata air Sulawesi', ikan: 'julung-ebrardt julung-cokelat julung-kolonodale julung-merah beseng padi-neon',
    air: '#6CBDB4 #2C848A #15525C', pasir: '#B4C2AA #527C79', rona: '#F4FFFB', dekat: 'otelia batu_c kerikil otelia batu_a pita_b', tengah: 'batu_b otelia batu_c', jauh: 'jauh_batu jauh_batang' },
  { id: 'poso', nama: 'Danau Poso', ikan: 'padi-poso-hitam padi-moncong padi-awan buntingi buntingi-besar',
    air: '#62A8B8 #28708C #133E58', pasir: '#95AAA6 #3D6374', rona: '#EEF8FF', dekat: 'batu_a otelia kerikil batu_b roset', tengah: 'batu_c batu_a pita_b', jauh: 'jauh_batu jauh_batu jauh_pita', siput: true },
  { id: 'malili', nama: 'Danau Malili', ikan: 'opudi opudi-bonti gobi-hitam padi-matano opudi-garis tominanga-emas julung-towuti julung-moncong opudi-antoniae opudi-sarasin tominanga-merah gobi-kuning gobi-sirip-kuning',
    air: '#559BB6 #236089 #113453', pasir: '#8E9A98 #395566', rona: '#EAF4FF', dekat: 'batu_b kerikil otelia batu_a batu_c roset', tengah: 'batu_a batu_c batu_b', jauh: 'jauh_batu jauh_batu', siput: true, udang: true },
  { id: 'papua', nama: 'Danau Papua', ikan: 'pelangi-fredericki pelangi-ifaten pelangi-kamaka pelangi-bleher pelangi-lakamora pelangi-neon pelangi-merah pelangi-grime pelangi-boeseman',
    air: '#4DA6A6 #22707F #123F52', pasir: '#93B09B #3F6A6C', rona: '#FFFFFF', dekat: 'pita batu_a roset kerikil batu_c pita kayu_a roset', tengah: 'pita_b batu_b batang', jauh: 'jauh_pita jauh_batu jauh_pita' },
].map(w => ({ ...w, ikan: w.ikan.split(' '), warna: [...hex(w.air), ...hex(w.pasir), hex(w.rona)[0]], ...Object.fromEntries(['dekat', 'tengah', 'jauh'].map(k => [k, w[k].split(' ')])) }));
/** Malam hari: tiap warna meredup ke biru tua, yang di atas paling banyak. Urutannya sama dengan `warna`: air atas, tengah, dasar, muka pasir, depan pasir, rona. */
const REDUP = [[.38, .54, .63], [.50, .54, .60], [.56, .57, .60], [.38, .50, .58], [.42, .49, .54], [.52, .66, .74]];
for (const w of WILAYAH) w.malam = w.warna.map((c, k) => c.map((v, i) => v * REDUP[k][i]));
const SINAR = hex('#DFF7E6')[0], SINAR_MALAM = hex('#A9D6DC')[0], KELAM = hex('#04191F')[0];

/** Panjang badannya kira-kira, dalam cm: yang kecil digambar lebih kecil, tetapi selisihnya jauh dihaluskan (botia dua puluh kali seluang nyamuk). */
const CM = { 'wader-jawa': 8, 'seluang-kalbar': 2.5, 'padi-jawa': 2.2, 'opudi-bonti': 6.5, 'gobi-hitam': 4.3, 'padi-poso-hitam': 5.5, 'julung-ebrardt': 9, 'cupang-jawa': 5, 'padi-matano': 4.5, 'padi-moncong': 5.5, 'opudi-garis': 17, 'tominanga-emas': 5.5, 'julung-moncong': 12, 'padi-awan': 3.3, 'pelangi-fredericki': 12, 'wader-garis': 10, botia: 24, 'tominanga-merah': 5.4, 'gobi-kuning': 3.3, 'gobi-sirip-kuning': 5.7, buntingi: 8.5, 'buntingi-besar': 17, 'harlequin-emas': 3, 'cokelat-pedang': 4.5, 'parosphromenus-bintan': 2.7, 'cupang-pangkalanbun': 3.6, 'cupang-albi': 3, 'pelangi-bleher': 12, 'seluang-nyamuk': 2, 'cupang-toba': 4.2, 'padi-neon': 3, 'cupang-bangka': 3.6, 'pelangi-merah': 15, 'pelangi-grime': 10, 'pelangi-boeseman': 11 };
const besar = id => Math.min(1.42, Math.pow((CM[id] || 7) / 7, .27));
/** Kebiasaannya: di bawah muka air, di dasar, tenang di dekat tumbuhan, atau berkelana di tengah. */
export const lakuDari = id => /^(julung|padi|buntingi)/.test(id) ? 'atas' : /^(gobi|botia)/.test(id) ? 'dasar' : /^(cupang|paros|gurami|cokelat)/.test(id) ? 'tenang' : 'tengah';
const RUANG = { atas: [.17, .40], tengah: [.27, .60], tenang: [.38, .66], dasar: [.715, .755] };      // tinggi berenangnya, bagian dari tinggi airnya
const RENDAH = ['kerikil', 'serasah', 'siput', 'udang'];
const AYUN = .22;      // seberapa pelan yang paling jauh ikut bergeser

const acak = (i, s = 0) => { const x = Math.sin(i * 91.7 + s * 47.3 + 3.1) * 24634.6345; return x - Math.floor(x); };
const jepit = (x, a, b) => Math.max(a, Math.min(b, x)), halus = u => u * u * (3 - 2 * u);

export function susunAir(buka, T) {
  const l = T.ikan, W = T.w, ikan = [], hiasan = [], wilayah = []; let x = 0;
  const ada = WILAYAH.map(w => ({ w, isi: buka.map((f, i) => ({ f, i })).filter(o => w.ikan.includes(o.f.id)) })).filter(o => o.isi.length);
  const lapang = o => o.f.perlu ? 1.4 : 1, jumlah = isi => isi.reduce((a, o) => a + lapang(o), 0);      // tamunya bertulisan: perlu tempat lebih lebar
  const sela = l * .55, jarak = l * 1.0, lebar = ada.map(o => Math.max(jumlah(o.isi) * jarak + sela * 2, Math.min(W * .74, l * 3.2))), kurang = W * 1.12 - lebar.reduce((a, b) => a + b, 0);
  ada.forEach(({ w, isi }, n) => {
    const p = lebar[n] + Math.max(0, kurang) / ada.length, langkah = (p - sela * 2) / jumlah(isi); let maju = 0; wilayah.push({ ...w, x0: x, x1: x + p, buka: isi.length });
    isi.forEach(({ f, i }, k) => {
      const laku = lakuDari(f.id), tamu = !!f.perlu, [a, b] = tamu && laku !== 'dasar' ? [.40, .62] : RUANG[laku], x1 = maju + lapang({ f }) / 2, s = i * 7 + 1, d = laku === 'dasar' ? .06 + .16 * acak(s, 1) : [.04, .50, .26, .66][(k + n) % 4] + .10 * acak(s, 1), [lw, lh] = FOTO.ikan[f.id], pj = l * besar(f.id), skala = Math.min(1, l * .86 / (pj * lh / lw));
      const R = { atas: .40, tengah: .62, tenang: .22, dasar: .30 }[laku] * jarak * (.8 + .5 * acak(s, 2)) * (tamu ? .45 : 1), w1 = { atas: .30, tengah: .40, tenang: .26, dasar: .1 }[laku] * (.8 + .45 * acak(s, 3));
      maju += lapang({ f }); ikan.push({ id: f.id, i, perlu: f.perlu, laku, d: tamu ? .10 : d, x: x + sela + x1 * langkah + (acak(s, 4) - .5) * langkah * .28, y: T.yAir + T.hAir * (a + (b - a) * ((k * .618 + acak(s, 5) * .25) % 1)), l: pj * skala, h: pj * skala * lh / lw, R, r: { atas: 4, tengah: 9, tenang: 6, dasar: 0 }[laku], w1, w2: w1 * 2.63, w3: .5 + .4 * acak(s, 6), p: acak(s, 7) * 6.283, T0: 5 + 4 * acak(s, 8), s, fase: acak(s, 9) * 6, kejut: 0 });
    });
    // Batu, kayu, dan tumbuhannya: siluet kabur di kejauhan, sedikit di tengah, dan yang jelas di dekat kaca. Jarang, dan yang tinggi berdiri di belakang separuh ikannya:
    // yang dilihat ikannya. Hanya yang rendah (kerikil, serasah, siput, udang) yang boleh di depan mereka. k = seberapa pudar oleh airnya
    const u = T.sAir, tabur = (isi, jarak, d, k, y, skala, sel, awal = .5) => { const m = Math.max(1, Math.round(p / (jarak * u))); for (let a = 0; a < m; a++) { const g = isi[(a + n) % isi.length], z = n * 53 + a * 3 + sel, rendah = RENDAH.includes(g); hiasan.push({ g, k, x: x + (a + awal + (acak(z, 1) - .5) * .4) * p / m, y: T.yAir + T.hAir * (y + (rendah && d < .5 ? .03 : 0) + .016 * acak(z, 6)), d: (rendah && d < .5 ? .01 : d) + .04 * acak(z, 2), s: skala * (.88 + .24 * acak(z, 3)), balik: acak(z, 4) > .5 ? 1 : -1, fase: acak(z, 5) * 6 }); } };
    tabur(w.jauh, 3.4, .80, 1, .80, 1.08, 11); tabur(w.tengah, 3.6, .56, .52, .825, .74, 23); tabur(w.dekat, 1.9, .32, .07, .882, .88, 37);
    if (w.siput) tabur(['siput'], 9, 0, 0, .925, .82, 53, .30); if (w.udang) tabur(['udang'], 9, 0, 0, .905, .74, 59, .78);      // satu-satu saja: kejutan kecil, bukan pola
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
  const a = f.w1 * t + f.p, b = f.w2 * t + f.p * 2.3, v = f.R * (.88 * f.w1 * Math.cos(a) + .12 * f.w2 * Math.cos(b)), v0 = f.R * f.w1 * .10, c = t * f.w3 + f.p * 1.7;      // meluncur panjang, jarang berbalik
  return { x: f.x + f.R * (.88 * Math.sin(a) + .12 * Math.sin(b)), y: f.y + f.r * (Math.sin(c) + .4 * Math.sin(c * 2.3 + 1)), hadap: Math.tanh(v / v0), laju: Math.abs(v), naik: f.r * f.w3 * Math.cos(c) };
}

/** Letak di layar dari letak di tangki: yang jauh bergeser lebih pelan. */
const kolom = (T, cam, x, d) => T.w / 2 + (x - cam - T.w / 2) * (1 - AYUN * d);
const campur = (a, b, u) => a.map((x, i) => x + (b[i] - x) * u);
/** Warna air di titik x: membaur di sekitar batas dua wilayah. */
export function warnaDi(K, x, gelap) {
  const Z = K.wilayah, w = gelap ? 'malam' : 'warna'; let i = Z.findIndex(z => x < z.x1); if (i < 0) i = Z.length - 1; const z = Z[i], C = z[w], lebar = 190;
  const j = i && x - z.x0 < lebar ? i - 1 : i < Z.length - 1 && z.x1 - x < lebar ? i + 1 : -1; if (j < 0) return C;
  const u = .5 + .5 * halus(jepit((j < i ? x - z.x0 : z.x1 - x) / lebar, 0, 1)); return C.map((c, k) => campur(Z[j][w][k], c, u));
}
export const wilayahDi = (K, x) => { const i = K.wilayah.findIndex(w => x < w.x1); return i < 0 ? K.wilayah.length - 1 : i; };
/** Titik di tangki yang menentukan nama wilayahnya, untuk geseran s dari 0 sampai m di layar selebar W: tengah layar, tetapi di dekat kedua ujung ia ikut ke tepi.
 *  Kalau selalu tengah layar, di layar lebar wilayah paling ujung tidak pernah terpilih dan panahnya tampak macet. geserUntuk = kebalikannya. */
export const acuan = (s, m, W) => { const h = Math.min(W, m) / 2; return m < 2 ? W / 2 : s < h ? s * (1 + W / 2 / h) : s > m - h ? m + W - (m - s) * (1 + W / 2 / h) : s + W / 2; };
export const geserUntuk = (x, m, W) => { const h = Math.min(W, m) / 2, k = 1 + W / 2 / h; return m < 2 ? 0 : x < h * k ? x / k : x > m + W - h * k ? m - (m + W - x) / k : x - W / 2; };

const letak = {};      // letak tiap ikan di bingkai terakhir, untuk ketukan: id → { x, y, l, h }
/** A: { air, percik, foto: {id: tekstur}, label, cahaya: { aura, sinar } }   K: hasil susunAir + { tunjuk, emas: id yang paling akhir tertangkap, gelap }. dt = 0: gambar diam. */
export function lukisAir(L, T, cam, t, dt, A, K) {
  const W = T.w, y0 = T.yAir, h = T.hAir, u = T.sAir, G = A.air, R = AIR.isi, P = A.percik, gelap = K.gelap, [a, b, c] = [0, W / 2, W].map(x => warnaDi(K, cam + x, gelap)), sinar = gelap ? SINAR_MALAM : SINAR;
  L.petak(y0, y0 + h); L.bidang('air', { z0: [...a[0], gelap ? .07 : .15], z1: a[1], z2: a[2], z3: b[0], z4: b[1], z5: b[2], z6: c[0], z7: c[1], z8: c[2], z9: [...sinar, cam] });
  /** Warna ke-k di kolom layar x, membaur dari kiri ke tengah ke kanan. */
  const di = (x, k) => { const v = jepit(x / W, 0, 1); return v < .5 ? campur(a[k], b[k], v * 2) : campur(b[k], c[k], v * 2 - 1); }, air = (x, y) => { const v = jepit((y - y0) / h, 0, 1); return v < .42 ? campur(di(x, 0), di(x, 1), v / .42) : campur(di(x, 1), di(x, 2), (v - .42) / .58); };
  const sorot = (x, y, l, g, alfa, warna = KELAM) => L.benda(P, P.sorot, x, y, { ukuran: [l, g], pangkal: [.5, .5], kabut: [...warna, 1], alfa });
  const hias = o => {
    const x = kolom(T, cam, o.x, o.d), Q = R[o.g], jauh = o.d > .7, s = u * o.s, l = Q[2] / Q[6] * s; if (x < -l || x > W + l) return;
    if (jauh) { L.benda(G, Q, x, o.y, { s, cermin: o.balik, rona: campur(di(x, 1), di(x, 2), .55), alfa: .50 }); return; }
    const kabut = [...air(x, o.y - Q[5] / Q[6] * s * .5), o.k], e = { s, cermin: o.balik, rona: di(x, 5), kabut };
    if (o.g === 'siput') { const m = Math.sin(t * .02 + o.fase); L.benda(G, Q, x + m * 24, o.y, { ...e, cermin: Math.cos(t * .02 + o.fase) > 0 ? 1 : -1 }); return; }
    if (o.g === 'udang') { const k = Math.floor(t / 4 + o.fase), v = t / 4 + o.fase - k, loncat = v > .88 ? Math.sin((v - .88) / .12 * Math.PI) : 0; L.benda(G, Q, x + (acak(k, 5) - .5) * 24, o.y - loncat * 10, { ...e, putar: -loncat * .3 }); return; }
    const daun = /pita|roset|merah|otelia|batang|pakis/.test(o.g); if (!/serasah|kerikil/.test(o.g)) sorot(x + .05 * u, o.y + .02 * u, l * (daun ? 1.05 : 1.22), .26 * u * o.s, .56 * (1 - o.d));      // bayangan di kakinya
    L.benda(G, Q, x, o.y, daun ? { ...e, jenis: TUMBUH, kuat: (o.g.startsWith('pita') ? 7.5 : 4) * u / 100, fase: o.fase, laju: .62, rambat: 1.8 } : e);
  };
  const urut = K.hiasan; let q = 0; const sampai = d => { while (q < urut.length && urut[q].d >= d) { if (G) hias(urut[q]); q++; } };
  sampai(.7);
  L.petak(y0 + h * .74, y0 + h); L.bidang('pasir', { z0: a[3], z1: a[4], z2: b[3], z3: b[4], z4: c[3], z5: c[4], z6: [y0, h, cam, gelap ? .035 : .075], z7: [...sinar, gelap ? .12 : .34] }); L.petak(y0, y0 + h);
  // ikan, dari yang paling jauh; batu dan tumbuhan yang jaraknya sama diselipkan di antaranya
  let tengah = false, muka = false; const tegur = [];
  for (const f of K.urut) {
    if (!tengah && f.d < .56) { sampai(.55); tengah = true; }
    if (!muka && f.d < .32) { sampai(.31); muka = true; }
    const p = renang(f, t); f.kejut *= Math.exp(-dt * 1.6); const x = kolom(T, cam, p.x + f.kejut * 60, f.d), y = p.y, s = 1 - .24 * f.d, l = f.l * s, tb = f.h * s, o = letak[f.id] ||= {}; o.x = x; o.y = y; o.l = l; o.h = tb; o.d = f.d; o.tulisan = null;
    if (x < -l || x > W + l) continue;
    f.fase = (f.fase + dt * (3.2 + p.laju * .16 + Math.abs(f.kejut) * 14)) % 628.3; const tx = A.foto[f.id]; if (!tx) continue;
    const muncul = jepit((t - tx.sejak) * 2.2, 0, 1), ini = K.tunjuk === f.id, yp = y0 + h * (.905 - .10 * f.d), j = jepit((yp - y) / h, 0, 1), k = ini ? 1.06 : 1, r = gelap ? [.86, .92, .97] : [1, 1, 1];
    const siap = f.perlu === 'tangkap', bayangan = f.perlu && [...(siap ? KELAM : campur(air(x, y), KELAM, ini ? .80 : .62)), 1]; if (siap || f.id === K.emas) sinari(L, A.cahaya, x, y, l * (siap ? .40 : .42), t, siap, muncul * (gelap ? .84 : 1));
    sorot(x + (yp - y) * .14, yp, l * Math.max(.35, Math.abs(p.hadap)) * (.9 + .5 * j), l * .16, .42 * (1 - j * .92));
    L.benda(tx, [0, 0, tx.w, tx.h, tx.w * .55, tx.h / 2, 1], x, y, { ukuran: [l * k, tb * k], pangkal: [.55, .5], jenis: IKAN, cermin: Math.sign(p.hadap || 1) * Math.max(.15, Math.abs(p.hadap)), kuat: .38 + .60 * jepit(p.laju / 46 + Math.abs(f.kejut), 0, 1), fase: Math.sin(t * .5 + f.p) > 0 ? 1 : -1, laju: f.fase, putar: jepit(p.naik / (p.laju + 26), -.4, .4) * Math.sign(p.hadap || 1) * .5, rona: ini ? r.map(v => v * 1.08) : r, kabut: bayangan || [...air(x, y), ini ? 0 : .20 * f.d], alfa: muncul * (f.perlu ? .88 : 1) });
    if (ini || f.perlu) tegur.push([f, x, y - tb / 2]);
  }
  sampai(-1);
  // gelembung dari sela batu, dan beberapa butir plankton (malam hari berpendar sebentar-sebentar)
  for (let c = Math.floor((cam - 200) / 760); c * 760 < cam + W + 200; c++) for (let k = 0; k < 4; k++) { const v = (t * (.060 + .015 * acak(c, 3)) + k / 4 + acak(c, 4)) % 1, x = kolom(T, cam, (c + .5 + .3 * acak(c, 5)) * 760, .1) + Math.sin(t * 1.2 + k * 2 + v * 9) * 5, z = (6 + 6 * acak(c * 7 + k, 6)) * (.7 + .5 * v); if (x > -20 && x < W + 20) L.benda(P, P.gelembung, x, y0 + h * (.86 - .78 * v), { ukuran: [z, z], pangkal: [.5, .5], alfa: Math.min(1, v * 8, (1 - v) * 9) * .62 }); }
  for (let k = 0; k < 8; k++) { const r = acak(k, 21), x = ((r * 1.3 + t * .004 * (r - .5) - cam / W * (.75 + .2 * r)) % 1.2 + 1.2) % 1.2 * W - W * .1, z = (gelap ? 5 : 2.5) + 2.5 * acak(k, 22); sorot(x, y0 + h * ((acak(k, 23) + t * .005) % .9), z, z, gelap ? .5 * Math.pow(Math.max(0, Math.sin(t * (.4 + r) + k * 2)), 4) : .22, gelap ? [.6, 1, .92] : sinar); }
  for (const r of K.riak || []) { const q = (t - r.t) / .9; for (const [m, z] of [[0, 104], [.16, 62]]) { const v = jepit((q - m) / (1 - m), 0, 1), b = 14 + z * (1 - Math.pow(1 - v, 2.4)); if (v > 0 && v < 1) L.benda(P, P.gelembung, r.x - cam, r.y, { ukuran: [b, b], pangkal: [.5, .5], alfa: (1 - v) * .6 }); } }      // ketukan di air
  L.bidang('permukaan', { z0: [...sinar, gelap ? .22 : .42], z1: [...KELAM, cam] });
  for (const [f, x, y] of tegur) { const l = A.label && A.label[f.id], o = letak[f.id]; if (!l) continue; const tx = f.perlu ? x : jepit(x, l.lebar / 2 + 6, W - l.lebar / 2 - 6), ty = Math.max(y - 7, y0 + l.tinggi + 4) - l.tinggi / 2; L.tulis(l, tx, ty); if (f.perlu) o.tulisan = [tx, ty, l.lebar / 2 + 4, l.tinggi / 2 + 5]; }
}
/** Ikan paling dekat ke kaca di titik layar (x, y); bidang sentuhnya paling kecil 48 x 44 px. Tulisan di atas tamunya ikut dihitung: itu tombolnya. */
export function ikanDi(T, cam, K, x, y) {
  for (const f of K.ikan) { const o = f.perlu && letak[f.id], q = o && o.tulisan; if (q && Math.abs(x - q[0]) < q[2] && Math.abs(y - q[1]) < q[3]) return f.id; }
  let id = null, j = 1; for (const f of K.ikan) { const o = letak[f.id]; if (!o) continue; const a = Math.abs(x - o.x) / Math.max(24, o.l * .5 + 4), b = Math.abs(y - o.y) / Math.max(22, o.h * .5 + 5), r = Math.max(a, b) + o.d * .05; if (Math.max(a, b) < 1 && r < j + .05) { j = r; id = f.id; } } return id;
}
/** Ketukan di air: ikan di dekatnya menyingkir sebentar. */
export function kejutkan(T, K, x, y) { for (const f of K.ikan) { const o = letak[f.id]; if (!o) continue; const dx = o.x - x, dy = o.y - y, r = Math.hypot(dx, dy); if (r < 190) f.kejut = jepit(f.kejut + Math.sign(dx || 1) * (1 - r / 190), -1, 1); } }
