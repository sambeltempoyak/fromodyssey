// Natal: pohon Natal kecil tumbuh, Cegu datang, kado dari Cegu bergoyang-goyang, tutupnya terbang, Ngunguk melompat keluar, lalu keduanya mengucapkan selamat.
// Adegannya hanya menghitung letak dan gerak; yang menggambar js/sapaan.js. Hiasan pohonnya milik mereka: bola, lampu, dan pisang-pisang kesukaan Ngunguk.
import { buildGraph } from '../../lib/ngunguk-cegu/geo.js';
import { CHARACTERS, sizeScale } from '../../lib/ngunguk-cegu/characters.js';
import { Bahan, model, warna, campur } from './bahan.js';

const TAU = Math.PI * 2, jepit = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), halus = u => u * u * (3 - 2 * u), antara = (t, a, b) => jepit((t - a) / (b - a));
const membal = u => { const x = u - 1; return u <= 0 ? 0 : u >= 1 ? 1 : 1 + 2.9 * x ** 3 + 1.9 * x ** 2; };                         // muncul, lewat sedikit, lalu pas
const MERAH = '#C8372F', EMAS = '#F2BE45', TOSKA = '#7CCBD2', KREM = '#FFF3DC';
const KADO = [0, 0, .42], KADO_U = [1.24, .84, 1.0], POHON = [0, 0, -1.0], CEGU = [1.08, .12], NGUNGUK = [-1.12, .3];
const BUKA = 3.0, SAMPAI = 3.95, UCAP = 4.25;                                                                                        // detik

/* ---------- pohonnya ---------- */
const SUSUN = [[.42, 1.42, 1.22], [1.06, 1.98, .99], [1.62, 2.50, .76], [2.12, 3.02, .53]];      // [bibir bawah, pucuk, jari-jari] tiap susun
const LEKUK = [11, 10, 8, 7];
/** Titik di susun s: u 0 (pucuk) .. 1 (bibir), sudut a. */
function dahan(s, u, a) { const [b, p, R] = SUSUN[s], k = Math.abs(Math.sin(a * LEKUK[s] / 2)), r = R * (.10 + .90 * u ** 1.12) * (1 + .07 * u * u * (k - .5)); return [Math.sin(a) * r, p + (b - p) * (u ** .86) - .085 * u ** 4 * (1 - k), Math.cos(a) * r]; }
function pohon() {
  const tua = warna('#1F6A3C'), muda = warna('#5DB457'), pucuk = warna('#8AD06A'), simpul = [], lampu = [], batang = new Bahan();
  batang.permukaan((u, v) => { const r = .2 - .05 * u, a = v * TAU; return [Math.sin(a) * r, u * .7, Math.cos(a) * r]; }, 3, 14, warna('#8A5A35'), { balik: true });
  simpul.push({ nama: 'pohon', bahan: batang });
  const nyala = [new Bahan(), new Bahan(), new Bahan()], LAMPU = [warna('#FFE08A', 1.5), warna('#FFB08A', 1.5), warna('#A8F0E6', 1.4)];
  SUSUN.forEach(([b, p, R], s) => {
    const m = new Bahan(), n = LEKUK[s] * 8;
    m.permukaan((u, v) => { const a = v * TAU; if (u <= .8) return dahan(s, u / .8, a); const t = (u - .8) / .2, q = dahan(s, 1, a), k = 1 - .55 * t; return [q[0] * k, q[1] - .02 + .10 * t, q[2] * k]; }, 15, n,
      (u, v) => { const t = jepit(u / .8), k = Math.abs(Math.sin(v * TAU * LEKUK[s] / 2)); return u > .8 ? campur(muda, tua, jepit((u - .8) / .06)) : campur(campur(tua, muda, t ** 1.4), pucuk, t ** 5 * (.35 + .65 * k)); }, { balik: true });
    // hiasan: bola dan pisang di bibir dahan, lampu di lengkung di antaranya; hanya yang menghadap ke depan
    const J = [6, 5, 4, 3][s], bola = [MERAH, EMAS, TOSKA, '#F08A78'];
    for (let i = 0; i < J; i++) {
      const a = ((i + .5) / J - .5) * 2.5 + (s % 2 ? .1 : -.06), q = dahan(s, .93, a), kel = [q[0] * 1.03, q[1] - .05, q[2] * 1.03];
      if ((i + s) % 4 === 1) for (const [g, w] of [[0, warna('#FFD94A')], [.09, warna('#FFE67A')]]) m.permukaan((u, v) => { const t = (u - .5) * 2, r = .042 * Math.sqrt(Math.max(0, 1 - t ** 6)) + .004, b = v * TAU; return [kel[0] + g - .05 + .075 * t * t + Math.sin(b) * r, kel[1] - .02 + t * .125, kel[2] + .02 + Math.cos(b) * r]; }, 8, 8, u => u < .06 || u > .94 ? warna('#7A5A22') : w, { kilap: .2, balik: true });
      else { m.bola(kel, .092 - s * .008, warna(bola[(i * 3 + s) % 4]), { kilap: .9 }); m.bola([kel[0], kel[1] + .095 - s * .008, kel[2]], .022, warna(EMAS), { n: 5 }); }
    }
    const L = [9, 8, 6, 4][s]; for (let i = 0; i < L; i++) { const a = (i / (L - 1) - .5) * 2.7, u = .60 + .13 * Math.cos(i * Math.PI), q = dahan(s, u, a), k = (i + s) % 3, t = [q[0] * 1.045, q[1] + .02, q[2] * 1.045]; nyala[k].bola(t, .034, LAMPU[k], { n: 5, kilap: 0 }); lampu.push({ p: t, k, s }); }
    simpul.push({ nama: 'susun' + s, induk: 'pohon', poros: [0, b, 0], bahan: m });
  });
  nyala.forEach((b, k) => simpul.push({ nama: 'nyala' + k, induk: 'pohon', poros: [0, 0, 0], bahan: b }));
  simpul.push({ nama: 'bintang', induk: 'pohon', poros: [0, 3.0, 0], bahan: new Bahan().bintang([0, 3.2, .02], .30, warna('#FFD257', 1.18)) });
  return { m: model('pohon', simpul, 3.4), lampu };
}

/* ---------- kado dari Cegu: pitanya sewarna kalungnya, bandulnya huruf C, dan tutupnya bertelinga ---------- */
function kado() {
  const [w, h, d] = KADO_U, merah = warna(MERAH), gelap = warna('#4A1512'), badan = new Bahan(), tutup = new Bahan(), pita = warna(TOSKA), y = h + .07;
  badan.kotak([0, h / 2, 0], [w, h, d], .07, merah, { atas: p => Math.abs(p[0]) < w / 2 - .09 && Math.abs(p[2]) < d / 2 - .09 ? gelap : merah }).kotak([0, h / 2 - .01, 0], [.21, h - .01, d + .035], .03, pita).kotak([0, h / 2 - .01, 0], [w + .035, h - .01, .21], .03, pita);
  tutup.kotak([0, y, 0], [w + .12, .22, d + .12], .06, warna('#D8463B')).kotak([0, y, 0], [.21, .25, d + .15], .03, pita).kotak([0, y, 0], [w + .15, .25, .21], .03, pita);
  const g = buildGraph({ name: 'hias', nodes: [{ name: 'tutup' }, { name: 'badan' }], parts: [
    ...[-1, 1].flatMap(s => [
      { node: 'tutup', type: 'ellip', id: 'k' + s, c: [s * .40, y + .25, -.05], r: [.20, .23, .065], rot: [0, 0, s * -14], deform: [['cone', .74, 1.15]], lat: 9, color: '#DFA35E' },
      { node: 'tutup', type: 'patch', on: 'k' + s, at: [s * .405, y + .245, 0], outline: ['ell', [.115, .135, 2, s * -14]], rings: 3, segs: 18, off: .004, puff: .005, color: '#F2B2BA' },
      { node: 'tutup', type: 'tube', pts: [[0, y + .13, .05], [s * .10, y + .27, .07], [s * .235, y + .29, .08], [s * .245, y + .18, .09], [s * .11, y + .125, .08], [0, y + .13, .06]], r: [.05, .05], flat: 1.7, seg: 10, k: 18, cap: [1, 1], color: '#8ED6DC' },
      { node: 'tutup', type: 'tube', pts: [[0, y + .13, .08], [s * .10, y + .13, .22], [s * .19, y + .125, .36]], r: [.034, .045], flat: 1.5, seg: 8, k: 8, cap: [.6, .4], color: '#7CCBD2' },
    ]),
    { node: 'tutup', type: 'ellip', c: [0, y + .16, .08], r: [.075, .065, .07], lat: 7, color: '#6BBCC4' },
    { node: 'badan', type: 'ellip', id: 'cakram', c: [0, h * .55, d / 2 + .045], r: [.15, .15, .032], lat: 9, color: '#E8C03A', gloss: .7 },
    { node: 'badan', type: 'stroke', on: 'cakram', at: [0, h * .55, d / 2 + .05], r: .015, off: .006, k: 14, color: '#8F6410', pts: Array.from({ length: 9 }, (_, i) => { const a = (55 + 250 * i / 8) * Math.PI / 180; return [Math.cos(a) * .078, Math.sin(a) * .078]; }) },
  ] });
  const m = model('kado', [{ nama: 'kado' }, { nama: 'badan', induk: 'kado', bahan: badan }, { nama: 'tutup', induk: 'kado', poros: [0, h, 0], bahan: tutup }], h);
  for (const n of g.nodes) m.nodes.push({ ...n, name: 'hias_' + n.name, parent: n.name, pivot: [0, 0, 0] });
  return m;
}

/* ---------- lempeng rumput tempat mereka berdiri; bayangan bendanya dilukis di permukaannya ---------- */
function tanah() {
  const b = new Bahan(), rumput = warna('#7DBB55', 1.12), tepi = warna('#A6D66E', 1.1), bumi = warna('#9A6A40'), R = 2.02;
  const teduh = p => { let k = 0; for (const [x, z, r, q] of [[POHON[0], POHON[2], 1.35, .5], [KADO[0], KADO[2], .95, .5], [CEGU[0], CEGU[1], .78, .5]]) k = Math.max(k, q * (1 - halus(jepit((Math.hypot(p[0] - x, (p[2] - z) * 1.05) - r * .45) / (r * .6))))); return 1 - k; };
  b.permukaan((u, v) => { const a = v * TAU, g = 1 + .025 * Math.sin(a * 5 + 1) + .02 * Math.sin(a * 9); if (u < .7) { const r = R * u / .7 * g; return [Math.sin(a) * r, -.0 - .03 * (u / .7) ** 6, Math.cos(a) * r * .9]; } const t = (u - .7) / .3, r = R * g * (1 + .03 * Math.sin(t * Math.PI) - .34 * t * t); return [Math.sin(a) * r, -.03 - .50 * t, Math.cos(a) * r * .9]; }, 26, 72,
    (u, v, p) => u < .7 ? campur(rumput, tepi, (u / .7) ** 5).map(x => x * teduh(p)) : campur(tepi, bumi, halus(jepit((u - .72) / .09 + .25 * Math.sin(v * TAU * 17)))), { balik: true });
  return model('tanah', [{ nama: 'tanah', bahan: b }], 1);
}
const bayang = () => model('bayang', [{ nama: 'bayang', bahan: new Bahan().permukaan((u, v) => { const a = v * TAU; return [Math.sin(a) * u * .5, .006, Math.cos(a) * u * .42]; }, 5, 24, u => campur(warna('#48732F'), warna('#7DBB55', 1.12), halus(u)), { balik: true }) }], 1);

/** Topi Natal kecil untuk Cegu, di antara kedua telinganya. */
function bertopi(m) {
  const g = buildGraph({ name: 'topi', nodes: [{ name: 'topi', pivot: [0, 1.40, -.1] }], parts: [
    { node: 'topi', type: 'tube', pts: [[0, 1.40, -.10], [.01, 1.52, -.11], [.06, 1.63, -.10], [.15, 1.70, -.06], [.24, 1.65, -.02]], r: t => .165 * (1 - t) ** .75 + .028, seg: 16, k: 12, cap: [.2, .6], color: MERAH },
    { node: 'topi', type: 'tube', closed: true, raw: true, pts: Array.from({ length: 24 }, (_, i) => [Math.sin(i / 24 * TAU) * .17, 1.425 - .015 * Math.cos(i / 24 * TAU), -.10 + Math.cos(i / 24 * TAU) * .15]), r: [.043, .043], seg: 9, color: KREM },
    { node: 'topi', type: 'ellip', c: [.26, 1.61, -.01], r: [.072, .072, .072], lat: 7, color: KREM },
  ] });
  m.nodes.push({ ...g.nodes[0], parent: 'body' }); return m;
}

export function adegan({ rig, tenang = false, singkat = false, mutu = .8, seru = {} }) {
  const { m: mPohon, lampu } = pohon(), N = rig.ngunguk, C = rig.cegu, skala = sizeScale('ngunguk'), tanda = new Set(), pada = (t, k, w, f) => { if (t >= w && !tanda.has(k)) { tanda.add(k); f(); } };
  const kertas = []; let t0 = singkat ? BUKA - .75 : 0;
  for (const r of [N, C]) { r.autoFidget = false; r.setState('idle'); }
  if (tenang) t0 = 60;
  const awalKertas = () => { for (let i = 0; i < 70; i++) { const a = Math.random() * TAU, l = .5 + Math.random() * 1.7; kertas.push({ p: [KADO[0] + (Math.random() - .5) * .7, KADO_U[1], KADO[2] + (Math.random() - .5) * .5], v: [Math.sin(a) * l * .75, 3.1 + Math.random() * 2.7, Math.cos(a) * l * .5 + .3], w: ['#FFD257', '#FF8F7A', '#8FE3DC', '#FFF3DC', '#9BD86A'][i % 5], u: 0, f: 5 + Math.random() * 9, g: Math.random() * TAU, b: .035 + Math.random() * .035 }); } };
  return {
    aktor: [['tanah', tanah(), 1], ['bayang', bayang(), 1], ['pohon', mPohon, 1], ['kado', kado(), 1], ['cegu', bertopi(buildGraph(CHARACTERS.cegu, { quality: mutu })), 1], ['ngunguk', buildGraph(CHARACTERS.ngunguk, { quality: mutu }), skala]],
    bingkai: { tegak: { w: 3.85, h: 4.35, cy: 1.52 }, lebar: { w: 3.85, h: 5.9, cy: .96 } }, pitch: .17, ucapPada: tenang ? 0 : UCAP - t0, usai: tenang ? 5 : UCAP - t0 + 4.6, kepala: { ngunguk: [NGUNGUK[0], 0, NGUNGUK[1]], cegu: [CEGU[0], 0, CEGU[1]] }, dasar: [0, -.5, 1.6],
    /** t = detik sejak mulai. Mengembalikan pose dan letak semuanya. */
    maju(t, dt) {
      t += t0; const P = {}, L = {};
      // pohon: susun demi susun, lalu bintangnya
      const po = P.pohon = { pohon: { rz: Math.sin(t * .8) * .008 } }; SUSUN.forEach((_, s) => { const e = membal(antara(t, .15 + s * .17, .75 + s * .17)); po['susun' + s] = { sx: .001 + e, sy: .001 + e, sz: .001 + e, ry: Math.sin(t * .7 + s) * .02 }; });
      const adaLampu = antara(t, 1.15, 1.5); for (let k = 0; k < 3; k++) po['nyala' + k] = { hidden: adaLampu <= 0 };
      const eb = membal(antara(t, .95, 1.45)); po.bintang = { sx: .001 + eb, sy: .001 + eb, sz: .001 + eb, ry: (1 - eb) * 4 + Math.sin(t * 1.1) * .22 }; L.pohon = { x: POHON[0], z: POHON[2] };
      // kado: jatuh, menggepeng, lalu bergoyang karena ada yang cekikikan di dalamnya
      const j = antara(t, .55, .95), hentak = t > .95 ? Math.exp(-(t - .95) * 7) * Math.cos((t - .95) * 19) : 0, goyang = t < BUKA ? antara(t, 1.75, 2.1) * (.5 + .5 * Math.sin(t * 5.2)) : 0, siap = halus(antara(t, BUKA - .28, BUKA)) * (t < BUKA ? 1 : Math.exp(-(t - BUKA) * 9)), lenting = t >= BUKA ? Math.exp(-(t - BUKA) * 6) * Math.sin((t - BUKA) * 20) * .13 : 0;
      const sy = 1 - .16 * hentak - .15 * siap + lenting; P.kado = { kado: { hidden: j <= 0, sy, sx: 1 + (1 - sy) * .5, sz: 1 + (1 - sy) * .5, rz: Math.sin(t * 27) * .035 * goyang, py: 2.9 * (1 - j * j) + Math.abs(Math.sin(t * 13.5)) * .045 * goyang } };
      const g = antara(t, BUKA, BUKA + 1.0), tutup = P.kado.tutup = { rz: Math.sin(t * 31) * .05 * goyang, py: Math.abs(Math.sin(t * 27)) * .05 * goyang };
      if (g > 0) Object.assign(tutup, terbang(g)); for (const n of ['badan', 'tutup', 'kado']) if (j <= 0) P.kado[n] = { ...P.kado[n], hidden: true }; for (const n of ['hias_badan', 'hias_tutup']) P.kado[n] = { hidden: j <= 0 }; L.kado = { x: KADO[0], z: KADO[2] };
      // Cegu melompat-lompat kecil masuk dari kanan
      const cu = antara(t, .9, 1.75), lompat = Math.abs(Math.sin(cu * Math.PI * 3)) * .24 * (1 - cu * .4); L.cegu = { x: CEGU[0] + (1 - cu) * 2.6, z: CEGU[1], py: cu < 1 ? lompat : 0, ry: t < UCAP - .3 ? -.42 : -.42 + .27 * halus(antara(t, UCAP - .3, UCAP + .2)), rz: cu < 1 ? -.07 * Math.cos(cu * Math.PI * 6) : 0 };
      pada(t, 'lihat', 1.8, () => { C.look(-.9, -.2); C.fidget('tilt'); }); pada(t, 'telinga', 2.6, () => C.twitchEar('both'));
      // Ngunguk: berjongkok di dalam, melenting keluar, berputar sekali di udara, mendarat di kiri
      const nu = antara(t, BUKA, SAMPAI), kena = t > SAMPAI ? Math.exp(-(t - SAMPAI) * 8) * Math.cos((t - SAMPAI) * 17) : 0, e = halus(jepit((nu - .22) / .78));
      L.ngunguk = { x: KADO[0] + (NGUNGUK[0] - KADO[0]) * e, z: KADO[2] + (NGUNGUK[1] - KADO[2]) * e + .55 * Math.sin(Math.PI * e), py: -.55 * (1 - nu) + 7.25 * nu * (1 - nu), ry: (t < UCAP - .3 ? .35 : .35 - .15 * halus(antara(t, UCAP - .3, UCAP + .2))) + (1 - halus(jepit((nu - .3) / .66))) * -TAU, rz: .22 * Math.sin(nu * Math.PI) };
      pada(t, 'buka', BUKA, () => { if (tenang) return; awalKertas(); N.fidget('cheer'); C.fidget('earflap'); }); pada(t, 'senang', SAMPAI + .1, () => { N.look(.3, 0); C.look(-.3, 0); N.setState('happy'); C.setState('happy'); });
      N.update(dt); C.update(dt); if (nu < 1) { N.hopT = -1; }
      P.ngunguk = N.pose; P.cegu = C.pose; const pn = P.ngunguk.ngunguk, q = 1 - .2 * kena + (nu > 0 && nu < 1 ? .14 * Math.sin(Math.PI * jepit(nu * 1.6)) : 0); pn.sy *= q; pn.sx /= Math.sqrt(q); pn.sz /= Math.sqrt(q);
      if (nu > 0 && nu < 1) { const v = Math.sin(Math.PI * jepit(nu * 1.15)); P.ngunguk.arm_L.rz = -2.3 * v; P.ngunguk.arm_R.rz = 2.3 * v; }
      if (nu <= 0) for (const n of this.aktor[5][1].nodes) P.ngunguk[n.name] = { ...P.ngunguk[n.name], hidden: true };
      const tinggi = Math.max(0, L.ngunguk.py); L.bayang = { x: L.ngunguk.x, z: L.ngunguk.z, py: 0 }; const kb = nu > .45 ? jepit(1.25 - tinggi * .45, .3, 1.25) : .001; P.bayang = { bayang: { sx: kb, sz: kb } };
      // kertas warna
      for (const k of kertas) { k.u += dt; k.v[1] -= 5.2 * dt; const r = Math.exp(-dt * 1.3); k.v[0] *= r; k.v[2] *= r; k.v[1] = Math.max(k.v[1], -1.15); for (let i = 0; i < 3; i++) k.p[i] += k.v[i] * dt; k.p[0] += Math.sin(k.u * 3 + k.g) * .22 * dt; }
      return { pose: P, letak: L, t };
    },
    /** Cahaya dan kertas di kanvas depan. titik(p) → { x, y, s } (s = piksel per satuan). */
    hias(g, titik, t) {
      g.globalCompositeOperation = 'lighter'; const T = t, ada = antara(T, 1.15, 1.6);
      if (ada > 0) for (const l of lampu) { if (l.s < 2 && ((Math.abs(l.p[0]) < .68 && l.p[1] < 1.05) || (l.p[0] > .5 && l.p[1] < 1.6))) continue; const q = titik([l.p[0] + POHON[0], l.p[1], l.p[2] + POHON[2]]), n = tenang ? .7 : .45 + .55 * Math.sin(T * 2.6 + l.k * 2.1 + l.s) ** 2; sinar(g, q.x, q.y, q.s * .19, ['255,205,110', '255,150,110', '150,240,225'][l.k], ada * n * .62); }
      const b = titik([POHON[0], 3.2, POHON[2] + .1]), k = antara(T, .95, 1.5); if (k > 0) sinar(g, b.x, b.y, b.s * (.95 + .08 * Math.sin(T * 2)), '255,214,120', k * .5);
      const kl = T > BUKA - .05 && !tenang ? Math.exp(-Math.max(0, T - BUKA) * 2.4) : 0; if (kl > .02) { const q = titik([KADO[0], KADO_U[1] + .1, KADO[2]]); sinar(g, q.x, q.y, q.s * 1.5, '255,224,150', kl * .75); }
      g.globalCompositeOperation = 'source-over';
      for (const c of kertas) { if (c.p[1] < .02) continue; const q = titik(c.p), a = jepit((c.p[1] - .02) / .5); g.save(); g.translate(q.x, q.y); g.rotate(c.g + c.u * c.f * .4); g.scale(1, Math.cos(c.u * c.f)); g.globalAlpha = a; g.fillStyle = c.w; g.fillRect(-c.b * q.s, -c.b * q.s * .62, c.b * 2 * q.s, c.b * 1.24 * q.s); g.restore(); }
    },
    /** Diketuk sebelum air terjunnya siap: mereka melonjak. */
    sentuh(w) { (w === 'cegu' ? C : N).poke(.6); },
    ucap(baris) { N.setState('happy'); C.setState('happy'); N.say(baris.join(' ')); C.say(baris.join(' ')); setTimeout(() => { if (!tenang) { N.fidget('cheer'); C.fidget('earflap'); } }, 250); },
    seru: tenang ? [] : [[2.0 - t0, 'kado', seru.ngunguk || 'Hihi!'], [2.55 - t0, 'cegu', seru.cegu || 'Hm?']], titikSeru: { kado: [KADO[0] - .1, 1.45, KADO[2]], cegu: [CEGU[0], 1.95, CEGU[1]] },
  };
}
/** Tutupnya: terlempar ke atas, berputar, lalu rebah bersandar di depan kanan kado. */
function terbang(g) { const e = halus(g), y = 4 * 1.5 * g * (1 - g) - (KADO_U[1] - .02) * e * e; return { px: .66 * e, pz: 1.0 * e, py: y, rz: -TAU * e, rx: .22 * Math.sin(g * Math.PI), ry: .35 * e }; }
function sinar(g, x, y, r, w, a) { const h = g.createRadialGradient(x, y, 0, x, y, r); h.addColorStop(0, `rgba(${w},${a})`); h.addColorStop(.35, `rgba(${w},${a * .36})`); h.addColorStop(1, `rgba(${w},0)`); g.fillStyle = h; g.fillRect(x - r, y - r, r * 2, r * 2); }
