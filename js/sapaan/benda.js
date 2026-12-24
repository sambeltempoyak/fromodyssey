// Benda-benda kecil untuk panggung sapaan (js/sapaan/panggung.js): setumpuk buku, lilin, lampion, ketupat, bendera, buah musiman, dan lainnya.
// Semuanya dihitung dari persamaan, berdiri di (0, 0, 0), tingginya paling banyak kira-kira 2,6. Tiap benda: (b, o, S) → mengisi Bahan b;
// S.sinar = cahaya yang dilukis di kanvas depan: [titik, jari-jari, 'r,g,b', kuat]; S.r = jari-jari bayangannya di rumput.
import { warna, campur } from './bahan.js';

const TAU = Math.PI * 2, jepit = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), halus = u => u * u * (3 - 2 * u);
const silang = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], satu = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); };
const W = (c, t) => Array.isArray(c) ? c : warna(c, t);

/** Garis patah [[r, y], …] menjadi profil(u). */
const garis = pts => u => { const x = jepit(u) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(x)), t = x - i; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]; };
/** Benda putar: profil(u) → [jari-jari, tinggi], dari bawah ke atas. segi > 2 = penampangnya makin persegi; sz = digepengkan ke depan-belakang. */
export function putar(b, c, profil, w, { segi = 2, sx = 1, sz = 1, nu = 12, nv = 22, kilap = 0 } = {}) {
  if (Array.isArray(profil)) { nu = Math.max(nu, (profil.length - 1) * 3); profil = garis(profil); }
  return b.permukaan((u, v) => { const [r, y] = profil(u), a = v * TAU, s = Math.sin(a), k = Math.cos(a), q = segi === 2 ? 1 : 1 / (Math.abs(s) ** segi + Math.abs(k) ** segi) ** (1 / segi); return [c[0] + s * r * q * sx, c[1] + y, c[2] + k * r * q * sz]; }, nu, nv, w, { kilap, balik: true });
}
/** Bulatan lonjong, boleh dimiringkan (rz, lalu ry) dan berbenjol: benjol(a, b) → pengali jari-jari. */
export function lonjong(b, c, r, w, { rz = 0, ry = 0, kilap = .3, n = 8, benjol = null } = {}) {
  const cz = Math.cos(rz), sz = Math.sin(rz), cy = Math.cos(ry), sy = Math.sin(ry);
  return b.permukaan((u, v) => { const a = (u - .5) * Math.PI, g = v * TAU, k = benjol ? benjol(a, g) : 1, x0 = Math.sin(g) * Math.cos(a) * r[0] * k, y0 = Math.sin(a) * r[1] * k, z0 = Math.cos(g) * Math.cos(a) * r[2] * k, x1 = x0 * cz - y0 * sz, y1 = x0 * sz + y0 * cz; return [c[0] + x1 * cy + z0 * sy, c[1] + y1, c[2] - x1 * sy + z0 * cy]; }, n, n * 2, w, { kilap, balik: true });
}
/** Pipa sepanjang kurva(t) → [x, y, z]; r angka atau r(t). */
export function pipa(b, kurva, r, w, { nu = 10, nv = 8, kilap = 0 } = {}) {
  const R = typeof r === 'function' ? r : () => r, e = 1e-3;
  return b.permukaan((u, v) => { const p = kurva(u), q0 = kurva(Math.max(0, u - e)), q1 = kurva(Math.min(1, u + e)), T = satu([q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2]]), acu = Math.abs(T[2]) > .9 ? [1, 0, 0] : [0, 0, 1], e1 = satu(silang(T, acu)), e2 = silang(e1, T), a = v * TAU, k = R(u); return [0, 1, 2].map(i => p[i] + (e1[i] * Math.sin(a) + e2[i] * Math.cos(a)) * k); }, nu, nv, w, { kilap, balik: true });
}
const lurus = (a, c) => t => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t];
const tiang = (b, a, c, r, w, o) => pipa(b, lurus(a, c), r, W(w), { nu: 2, ...o });
/** Lembaran yang sedikit bergelombang, menghadap ke depan: sudut kiri atasnya di p. */
function lembar(b, p, l, t, w, { ombak = .05, kali = 6 } = {}) {
  for (const s of [1, -1]) b.permukaan((u, v) => [p[0] + u * l, p[1] - v * t + .02 * Math.sin(u * kali) * u, p[2] + s * .012 + ombak * Math.sin(u * kali + v * 2) * (.3 + u)], 10, 6, w, { balik: s > 0 });
  return b;
}
function nyala(b, p, s, S) { lonjong(b, [p[0], p[1] + s * 1.1, p[2]], [s * .55, s * 1.15, s * .55], (u) => campur(warna('#FF9A3C', 1.5), warna('#FFE9A0', 1.6), u), { kilap: 0, n: 6 }); S.sinar.push([[p[0], p[1] + s, p[2]], s * 9, '255,196,110', .55]); }
function kepalaBunga(b, p, r, w, tengah = '#F2C445') { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; lonjong(b, [p[0] + Math.cos(a) * r * .95, p[1] + Math.sin(a) * r * .95, p[2]], [r * .8, r * .5, r * .28], W(w), { rz: a, n: 5, kilap: .15 }); } b.bola([p[0], p[1], p[2] + r * .2], r * .5, W(tengah), { n: 6, kilap: .2 }); }
const daun = (b, p, r, rz, w = '#4E9A4A') => lonjong(b, p, [r, r * .42, r * .16], W(w), { rz, n: 5, kilap: .1 });

/** Hiasan di puncak tumpukan buku. */
function atasan(b, jenis, p, S) {
  const [x, y, z] = p;
  if (jenis === 'lilin') { putar(b, [x, y, z], [[0, 0], [.055, 0], [.055, .34], [0, .36]], (u, v) => Math.floor(u * 7 + v * 2) % 2 ? warna('#FFF3DC') : warna('#F08A78'), { nv: 10 }); nyala(b, [x, y + .37, z], .075, S); }
  else if (jenis === 'bintang') b.bintang([x, y + .3, z], .3, warna('#FFD257', 1.15));
  else if (jenis === 'bunga') { kepalaBunga(b, [x - .2, y + .2, z + .1], .15, '#F2A0B4'); kepalaBunga(b, [x + .22, y + .17, z + .05], .13, '#FFF3DC'); daun(b, [x, y + .06, z + .1], .2, .2); }
  else if (jenis === 'apel') { b.bola([x, y + .2, z], .21, warna('#D2362F'), { kilap: .8, gepeng: .92 }); tiang(b, [x, y + .36, z], [x + .04, y + .48, z], .016, '#6A4A22'); daun(b, [x + .12, y + .46, z], .1, .4); }
  else if (jenis === 'pensil') { const k = t => [x - .42 + .84 * t, y + .06 + .5 * t, z + .1]; pipa(b, k, t => t > .9 ? .05 * (1 - t) / .1 + .004 : .05, (u) => u > .9 ? warna('#3A2A1A') : u > .8 ? warna('#F0D2A0') : u < .1 ? warna('#F08A9A') : warna('#F2B93B'), { nu: 14, nv: 6 }); }
}

export const BENDA = {
  /** Setumpuk buku. o.w = warna sampulnya dari bawah; o.atas = lilin (ulang tahun), bintang, bunga, apel, pensil. */
  buku(b, o, S) {
    const w = o.w || ['#B9573F', '#2F6F73', '#E0A93B', '#5B4A8A']; let y = 0;
    w.forEach((c, i) => { const l = 1.25 - .11 * i, x = (i % 2 ? .07 : -.05), h = .25 - .02 * i; b.kotak([x, y + h / 2, 0], [l, h, .84], .05, warna(c)); b.kotak([x + .035, y + h / 2, .025], [l - .01, h - .09, .84], .03, warna('#FFF6E0')); y += h; });
    atasan(b, o.atas || 'lilin', [0, y, .05], S); S.r = .9;
  },
  /** Lilin peringatan: o.n batang (1 atau 3). */
  lilin(b, o, S) {
    const n = o.n || 1, w = warna(o.w || '#FFF3DC');
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * .46, h = n > 1 ? [.75, 1.05, .6][i] : 1.0, r = .15; putar(b, [x, 0, i % 2 ? -.1 : .08], [[0, 0], [r * 1.9, 0], [r * 1.9, .05], [r, .07], [r, h], [r * .6, h + .03], [0, h + .01]], (u) => u < .2 ? warna('#B58A52') : w, { nu: 18 }); tiang(b, [x, h, i % 2 ? -.1 : .08], [x, h + .09, i % 2 ? -.1 : .08], .012, '#3A2A1A'); nyala(b, [x, h + .07, i % 2 ? -.1 : .08], .1, S); }
    S.r = .5 + n * .12;
  },
  /** Payung hitam Aksi Kamisan. */
  payung(b, o, S) {
    tiang(b, [0, 0, 0], [0, 2.3, 0], .035, '#6A5A4A'); pipa(b, t => [.12 - .12 * Math.cos(t * Math.PI), -.02 - .12 * Math.sin(t * Math.PI), 0], .035, warna('#3A2A22'), { nu: 8 });
    putar(b, [0, 1.62, 0], u => [1.2 * Math.cos(u * Math.PI / 2) ** .8, .62 * Math.sin(u * Math.PI / 2)], (u, v) => warna('#26262E', 1 + .25 * Math.abs(Math.sin(v * TAU * 4))), { nu: 10, nv: 32, kilap: .25 });
    b.bola([0, 2.3, 0], .05, warna('#26262E')); S.r = 1.0;
  },
  /** Dua lampion di tiang bambu. */
  lampion(b, o, S) {
    const bambu = '#B8A45A'; tiang(b, [0, 0, 0], [0, 2.45, 0], .05, bambu); tiang(b, [-.75, 2.25, 0], [.75, 2.25, 0], .035, bambu);
    for (const s of [-1, 1]) { const x = s * .62, y = 1.6 + (s > 0 ? .08 : -.1); tiang(b, [x, 2.25, 0], [x, y + .3, 0], .012, '#8A1A1A'); lonjong(b, [x, y, 0], [.36, .31, .36], (u, v) => warna('#D4282A', 1 + .12 * Math.cos(v * TAU * 8)), { kilap: .6, n: 10 });
      for (const k of [-1, 1]) putar(b, [x, y + k * .29 - .035, 0], [[0, 0], [.16, 0], [.16, .07], [0, .07]], warna('#E8B93A'), { nv: 12, kilap: .5 }); tiang(b, [x, y - .32, 0], [x, y - .62, 0], .03, '#E8B93A'); S.sinar.push([[x, y, .2], .75, '255,120,80', .4]); }
    S.r = .6;
  },
  /** Dua ketupat bergantung. */
  ketupat(b, o, S) {
    const bambu = '#9AA85A'; tiang(b, [0, 0, 0], [0, 2.45, 0], .05, bambu); tiang(b, [-.75, 2.25, 0], [.75, 2.25, 0], .035, bambu);
    for (const s of [-1, 1]) { const x = s * .6, y = 1.5 + (s > 0 ? .12 : -.08), anyam = (u, v) => (Math.floor(u * 7) + Math.floor(v * 14)) % 2 ? warna('#B9CF5A') : warna('#E9E08A');
      tiang(b, [x, 2.25, 0], [x, y + .4, 0], .014, '#7A8A3A');
      b.permukaan((u, v) => { const a = (u - .5) * Math.PI, g = v * TAU, sp = (t, n) => Math.sign(t) * Math.abs(t) ** n, x0 = sp(Math.sin(g), .6) * sp(Math.cos(a), .6) * .34, y0 = sp(Math.sin(a), .6) * .34, z0 = sp(Math.cos(g), .6) * sp(Math.cos(a), .6) * .2, q = Math.SQRT1_2; return [x + (x0 - y0) * q, y + (x0 + y0) * q, z0]; }, 12, 24, anyam, { balik: true });
      for (const k of [-1, 1]) pipa(b, t => [x + k * .09 * t, y - .4 - .3 * t, .02], .02, warna('#B9CF5A'), { nu: 3, nv: 5 }); }
    S.r = .6;
  },
  /** Bulan sabit dan bintang. */
  sabit(b, o, S) {
    const c = [-.1, 1.55, 0], R = .7; pipa(b, t => { const a = (55 + 250 * t) * Math.PI / 180; return [c[0] + Math.cos(a) * R, c[1] + Math.sin(a) * R, 0]; }, t => .012 + .2 * Math.sin(Math.PI * t) ** .8, warna('#F4C84A', 1.12), { nu: 28, nv: 12, kilap: .6 });
    b.bintang([.42, 1.62, 0], .24, warna('#FFE08A', 1.15)); S.sinar.push([[0, 1.55, .1], 1.5, '255,214,130', .32]); S.r = .01; S.melayang = true;
  },
  /** Penjor Galungan. */
  penjor(b, o, S) {
    const k = t => [-.55 + 1.5 * t ** 2.6, 2.75 * (1 - (1 - t) ** 1.7) - .5 * t ** 7, 0]; pipa(b, k, t => .065 - .045 * t, (u, v) => warna('#D9C36A', 1 - .12 * (Math.floor(u * 14) % 2)), { nu: 30 });
    for (let i = 3; i < 12; i++) { const p = k(i / 12); for (const s of [-1, 1]) lonjong(b, [p[0] + s * .02, p[1] - .13, p[2] + s * .07], [.05, .15, .03], warna(i % 2 ? '#F0E08A' : '#C8D86A'), { rz: s * .25, n: 4, kilap: .1 }); }
    const u = k(1); tiang(b, u, [u[0], u[1] - .45, 0], .012, '#C8B45A'); for (let i = 0; i < 3; i++) lonjong(b, [u[0], u[1] - .18 - i * .16, 0], [.11 - i * .02, .07, .05], warna(['#F0E08A', '#E8833A', '#F0E08A'][i]), { n: 5 });
    b.kotak([-.55, .12, .0], [.42, .24, .42], .05, warna('#C89A5A')); kepalaBunga(b, [-.55, .3, .12], .09, '#F2A0B4'); S.r = .5;
  },
  /** Bendera di tiang. o.w = warna dari atas ke bawah (bawaan merah putih). */
  bendera(b, o, S) {
    const w = o.w || ['#D2262B', '#FFFFFF'], t = .62 / w.length; tiang(b, [-.55, 0, 0], [-.55, 2.6, 0], .04, '#C9B78A'); b.bola([-.55, 2.63, 0], .07, warna('#E8B93A'), { kilap: .7 });
    w.forEach((c, i) => lembar(b, [-.52, 2.52 - i * t, 0], 1.15, t, warna(c, c === '#FFFFFF' ? .97 : 1), { ombak: .06 })); putar(b, [-.55, 0, 0], [[0, 0], [.22, 0], [.16, .1], [0, .1]], warna('#8A7A5A')); S.r = .45;
  },
  /** Serumpun bunga. o.w = warna kelopaknya. */
  bunga(b, o, S) {
    const w = o.w || ['#F2A0B4', '#FFF3DC', '#B98AD8', '#F2C445', '#F08A78'], K = [[-.62, 1.25], [-.28, 1.8], [.08, 1.45], [.42, 1.95], [.7, 1.3]];
    K.forEach(([x, y], i) => { const k = t => [x * t ** 1.4 * 1, y * t, .25 * Math.sin(t * Math.PI) * (i % 2 ? 1 : .4)]; pipa(b, k, .028, warna('#4E9A4A'), { nu: 8, nv: 6 }); kepalaBunga(b, [x, y, .06], .2, w[i % w.length], i % 2 ? '#F2C445' : '#E8833A'); const d = k(.5); daun(b, [d[0] + (i % 2 ? .13 : -.13), d[1], d[2]], .17, i % 2 ? .5 : 2.6); });
    for (let i = 0; i < 7; i++) daun(b, [(i - 3) * .12, .12, .15], .2, 1.57 + (i - 3) * .22, '#5DB457'); S.r = .8;
  },
  /** Caping dan rumpun padi. */
  caping(b, o, S) {
    for (let i = 0; i < 7; i++) { const s = (i - 3) / 3, k = t => [s * .55 + s * .5 * t * t + .1 * Math.sin(i), 1.9 * t - .35 * t ** 4, -.35 + .12 * Math.cos(i * 2)]; pipa(b, k, .022, (u) => campur(warna('#6FAE4A'), warna('#D9B84A'), u), { nu: 10, nv: 5 }); for (let j = 0; j < 6; j++) { const p = k(.72 + j * .055); lonjong(b, [p[0] + (j % 2 ? .04 : -.04), p[1], p[2]], [.035, .065, .035], warna('#E8C24A'), { n: 4, kilap: .3 }); } }
    putar(b, [.05, 0, .3], [[.82, 0], [.8, .04], [.5, .22], [.2, .4], [0, .5]], (u, v) => warna('#D8B56A', 1 - .1 * (Math.floor(u * 22) % 2)), { nu: 20, nv: 28 }); S.r = .95;
  },
  /** Jemuran kain. o.batik = bermotif; o.w = warna kainnya. */
  kain(b, o, S) {
    for (const s of [-1, 1]) tiang(b, [s * 1.0, 0, -.1], [s * 1.0, 2.05, -.1], .045, '#A88A5A'); pipa(b, t => [-1 + 2 * t, 1.95 - .12 * Math.sin(Math.PI * t), -.1], .012, warna('#EDE4D0'), { nu: 12, nv: 5 });
    const w = o.w || ['#FFFFFF', '#8ED6DC', '#FFF3DC'], n = w.length, l = 1.7 / n;
    w.forEach((c, i) => { const x = -.85 + i * l, y = 1.93 - .12 * Math.sin(Math.PI * (i + .5) / n), dasar = warna(c, .97), motif = warna(o.batik ? ['#F2E3C0', '#E8C27A', '#F2E3C0'][i % 3] : c, .9);
      lembar(b, [x + .03, y, -.1], l - .06, 1.0 + .12 * (i % 2), o.batik ? (u, v) => ((Math.sin(u * 22) * Math.sin(v * 26)) > .25) ? motif : (Math.abs(Math.sin(u * 11 + v * 13)) < .12 ? warna('#F2E3C0', .8) : dasar) : dasar, { ombak: .035, kali: 5 }); });
    S.r = 1.0;
  },
  /** Bola bumi. */
  bumi(b, o, S) {
    putar(b, [0, 0, 0], [[0, 0], [.4, 0], [.3, .12], [.08, .2], [.08, .4], [0, .4]], warna('#B58A52')); const laut = warna('#3E8FC9'), darat = warna('#6DB85A'), es = warna('#F4F8FF');
    b.permukaan((u, v) => { const a = (u - .5) * Math.PI, g = v * TAU, c = Math.cos(a) * .82; return [Math.sin(g) * c, 1.18 + Math.sin(a) * .82, Math.cos(g) * c]; }, 22, 44, (u, v) => { const k = Math.sin(v * TAU * 2 + 1 + 3 * u) + Math.sin(u * 9 + v * TAU) * .9 + Math.sin(v * TAU * 5 + u * 4) * .4; return u > .93 || u < .05 ? es : k > .55 ? darat : laut; }, { kilap: .5, balik: true }); S.r = .8;
  },
  /** Pepohonan. o.n = banyaknya (1 atau 3). */
  pohon(b, o, S) {
    const P = (o.n || 1) > 1 ? [[-.7, -.2, .72], [0, -.35, 1.05], [.72, -.1, .62]] : [[0, -.2, 1.05]];
    for (const [x, z, s] of P) { pipa(b, t => [x + .06 * s * Math.sin(t * 3), 1.3 * s * t, z], t => (.15 - .06 * t) * s, warna('#8A5A35'), { nu: 6 }); for (const [dx, dy, r, c] of [[0, 1.75, .62, '#3F9A4A'], [-.42, 1.45, .46, '#2F8A44'], [.42, 1.5, .48, '#4EA84E'], [.05, 2.2, .42, '#62B85A']]) lonjong(b, [x + dx * s, dy * s, z], [r * s, r * s * .92, r * s * .9], (u) => warna(c, .85 + .3 * u), { n: 9, kilap: .1, benjol: (a, g) => 1 + .05 * Math.sin(g * 5 + a * 4) }); }
    tiang(b, [.45, 0, .35], [.45, .22, .35], .018, '#6FAE4A'); daun(b, [.36, .26, .35], .12, 2.5, '#7DCB5A'); daun(b, [.54, .28, .35], .12, .6, '#7DCB5A'); S.r = 1.0;
  },
  /** Gunungan wayang. */
  gunungan(b, o, S) {
    tiang(b, [0, 0, -.03], [0, 2.5, -.03], .035, '#6A4A22'); putar(b, [0, .32, 0], [[0, 0], [.42, .08], [.78, .5], [.7, .95], [.42, 1.5], [.16, 1.95], [0, 2.2]], (u, v) => { const k = Math.sin(u * 38) * Math.sin(v * TAU * 9 + u * 6); return k > .35 ? warna('#B4472E') : k < -.45 ? warna('#2F6F5A') : warna('#E8B93A', 1.05); }, { sz: .07, nu: 30, nv: 40, kilap: .5 });
    putar(b, [0, 0, 0], [[0, 0], [.5, 0], [.42, .16], [0, .16]], warna('#8A5A35'), { sz: .5 }); S.r = .6;
  },
  /** Kue ulang tahun. */
  kue(b, o, S) {
    putar(b, [0, 0, 0], [[0, 0], [.95, 0], [.95, .05], [0, .05]], warna('#FFF6E0')); const krim = warna('#FFF3DC'), dasar = warna(o.w || '#F2A0B4');
    putar(b, [0, .05, 0], [[0, 0], [.74, 0], [.76, .5], [.7, .56], [0, .56]], (u, v) => u > .62 - .09 * Math.sin(v * TAU * 9) ? krim : dasar, { nu: 20, nv: 40 }); putar(b, [0, .61, 0], [[0, 0], [.48, 0], [.5, .4], [.45, .45], [0, .45]], (u, v) => u > .6 - .1 * Math.sin(v * TAU * 7) ? krim : warna('#8ED6DC'), { nu: 20, nv: 36 });
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; b.bola([Math.sin(a) * .6, .64, Math.cos(a) * .6], .07, warna(['#D2362F', '#F2C445', '#62B85A'][i % 3]), { n: 5, kilap: .7 }); }
    atasan(b, 'lilin', [0, 1.05, 0], S); S.r = .95;
  },
  /** Tiga balon. */
  balon(b, o, S) {
    const w = o.w || ['#E8504A', '#F2C445', '#5AB8C8']; [[-.5, 1.75], [0, 2.25], [.52, 1.9]].forEach(([x, y], i) => { pipa(b, t => [x * t + .05 * Math.sin(t * 6 + i), y * t, 0], .01, warna('#EDE4D0'), { nu: 10, nv: 4 }); lonjong(b, [x, y + .4, 0], [.36, .43, .36], warna(w[i]), { kilap: .9, n: 10 }); lonjong(b, [x, y, 0], [.05, .05, .05], warna(w[i], .8), { n: 4 }); });
    b.kotak([0, .1, 0], [.3, .2, .3], .05, warna('#C89A5A')); S.r = .3;
  },
  /** Rumah menara Sumba, dilihat dari jauh. */
  uma(b, o, S) {
    for (const x of [-.7, .7]) for (const z of [-.45, .45]) tiang(b, [x, 0, z], [x, .5, z], .05, '#6A4A2A'); b.kotak([0, .46, 0], [1.9, .1, 1.35], .04, warna('#A8834E')); b.kotak([0, .74, 0], [1.5, .5, 1.05], .04, warna('#C8A56A'));
    const alang = (u, v) => warna('#B89A5E', .82 + .2 * u + .08 * Math.sin(v * TAU * 40 + u * 30));
    putar(b, [0, .95, 0], [[1.5, 0], [1.5, .03], [.95, .32], [.46, .58], [.4, .68], [.3, 1.75], [.26, 1.85], [0, 1.85]], alang, { segi: 5, sz: .78, nu: 28, nv: 44 });
    b.kotak([0, 2.83, 0], [.62, .07, .1], .03, warna('#6A4A2A')); for (const s of [-1, 1]) tiang(b, [s * .27, 2.83, 0], [s * .34, 3.02, 0], .02, '#6A4A2A'); S.r = 1.25;
  },
  /** Surat Kartini. */
  surat(b, o, S) {
    b.kotak([0, 1.0, 0], [1.5, 1.0, .09], .04, warna('#FFF6E0')); for (const s of [-1, 1]) tiang(b, [s * .72, 1.47, .05], [0, .95, .06], .014, '#D8C8A0', { nv: 5 }); lonjong(b, [0, .93, .07], [.13, .13, .04], warna('#C8372F'), { kilap: .7, n: 6 });
    for (const s of [-1, 1]) tiang(b, [s * .55, 0, -.02], [s * .55, .52, -.02], .03, '#A88A5A'); kepalaBunga(b, [.62, .18, .3], .12, '#FFFFFF'); kepalaBunga(b, [.38, .12, .4], .1, '#FFFFFF'); daun(b, [.5, .08, .32], .16, .3); S.r = .8;
  },
  /** Telur Paskah di rumput. */
  telur(b, o, S) {
    [[-.55, .36, '#F2A0B4', '#FFF3DC'], [0, .46, '#8ED6DC', '#F2C445'], [.56, .33, '#F2C445', '#B98AD8']].forEach(([x, r, c1, c2], i) => lonjong(b, [x, r * 1.22, i === 1 ? -.1 : .12], [r, r * 1.28, r], (u, v) => Math.abs(Math.sin(u * 11 + (i === 1 ? Math.sin(v * TAU * 6) * .5 : 0))) < .3 ? warna(c2) : warna(c1), { n: 12, kilap: .5, rz: (i - 1) * -.18 }));
    for (let i = 0; i < 9; i++) daun(b, [(i - 4) * .17, .1, .42], .16, 1.57 + Math.sin(i * 2.3) * .5, '#5DB457'); S.r = .9;
  },
  /** Teratai. */
  teratai(b, o, S) {
    lonjong(b, [0, .04, 0], [1.0, .04, .85], warna('#3F8A4A'), { n: 8 }); for (const [n, r, miring, t, c] of [[9, .36, .95, .46, '#F2A0B4'], [7, .2, .5, .5, '#F8C0CC'], [4, .08, .15, .5, '#FFE0E6']]) for (let i = 0; i < n; i++) { const a = i / n * TAU + r * 3; lonjong(b, [Math.cos(a) * r, .12 + t * .8 * Math.cos(miring), -Math.sin(a) * r], [.13, t, .2], (u) => campur(warna('#FFF3F0'), warna(c), jepit(u * 1.2)), { rz: -miring, ry: a, n: 6, kilap: .2 }); }
    b.bola([0, .35, 0], .13, warna('#F2C445'), { n: 6 }); S.sinar.push([[0, .7, .2], 1.3, '255,200,170', .3]); S.r = .9;
  },
  /** Buah musiman. o.jenis = durian, mangga, rambutan, manggis, duku, semangka. */
  buah(b, o, S) {
    const j = o.jenis, susun = (n, r) => { const a = []; const bawah = Math.ceil(n * .6); for (let i = 0; i < bawah; i++) a.push([(i - (bawah - 1) / 2) * r * 1.85, r, (i % 2 ? -.12 : .12)]); for (let i = 0; i < n - bawah; i++) a.push([(i - (n - bawah - 1) / 2) * r * 1.85, r * 2.55, 0]); return a; };
    if (j === 'durian') { for (const [x, z, r, m] of [[-.52, 0, .62, .15], [.6, .15, .5, -.2]]) { lonjong(b, [x, r * 1.02, z], [r * .86, r, r * .86], (u, v) => { const k = Math.abs(Math.sin(v * TAU * 7 + Math.floor(u * 9) * .5) * Math.sin(u * Math.PI * 9)); return campur(warna('#6E7A2E'), warna('#C8B45A'), k ** 2); }, { n: 28, rz: m, kilap: .15, benjol: (a, g) => 1 + .13 * Math.abs(Math.sin(g * 7 + Math.floor((a / Math.PI + .5) * 9) * .5) * Math.sin((a / Math.PI + .5) * Math.PI * 9)) ** 1.5 }); tiang(b, [x - m * r, r * 1.95, z], [x - m * r * 1.6, r * 2.3, z], .05, '#7A5A2A'); } }
    else if (j === 'mangga') susun(4, .34).forEach(([x, y, z], i) => { lonjong(b, [x, y * 1.15, z], [.33, .43, .3], (u, v) => campur(campur(warna('#E8833A'), warna('#F2C445'), jepit(u * 1.6)), warna('#7DBB55'), jepit((u - .55) * 2.2)), { rz: (i % 2 ? .5 : -.4), n: 10, kilap: .5 }); if (i > 2) daun(b, [x + .2, y * 1.15 + .42, z], .2, .5); });
    else if (j === 'rambutan') susun(7, .24).forEach(([x, y, z], i) => lonjong(b, [x, y, z], [.24, .25, .24], (u, v) => campur(warna('#C8262B'), warna(i % 3 ? '#E8833A' : '#D8D05A'), Math.abs(Math.sin(v * TAU * 9) * Math.sin(u * Math.PI * 8)) ** 3), { n: 18, kilap: .2, benjol: (a, g) => 1 + .16 * Math.abs(Math.sin(g * 9) * Math.sin((a / Math.PI + .5) * Math.PI * 8)) ** 3 }));
    else if (j === 'manggis') susun(5, .3).forEach(([x, y, z]) => { b.bola([x, y, z], .3, warna('#4A1F4A'), { kilap: .7, n: 10, gepeng: .92 }); for (let i = 0; i < 4; i++) lonjong(b, [x + Math.cos(i * 1.57) * .1, y + .27, z + Math.sin(i * 1.57) * .1], [.1, .035, .08], warna('#6FAE4A'), { ry: -i * 1.57, n: 4 }); tiang(b, [x, y + .27, z], [x, y + .4, z], .025, '#6FAE4A'); });
    else if (j === 'duku') susun(9, .19).forEach(([x, y, z], i) => b.bola([x, y, z], .19, warna(i % 2 ? '#E8D08A' : '#DFC27A'), { kilap: .3, n: 8 }));
    else { lonjong(b, [-.2, .58, -.1], [.85, .58, .6], (u, v) => Math.sin(v * TAU * 9 + Math.sin(u * 20) * .4) > .2 ? warna('#1F6A3C') : warna('#5DB457'), { n: 16, kilap: .5 }); putar(b, [.75, .0, .45], u => [.5 * Math.sin(u * Math.PI), .08 + .62 * u], (u) => warna('#E8504A'), { sz: .16, nu: 10 }); for (let i = 0; i < 5; i++) b.bola([.75 + (i - 2) * .13, .3 + (i % 2) * .12, .54], .022, warna('#2A1A1A'), { n: 4 }); }
    S.r = .95;
  },
  kosong(b, o, S) { S.r = .01; },
};
