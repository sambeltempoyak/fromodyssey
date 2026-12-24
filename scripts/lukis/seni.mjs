// Seni lukis Koleksi: semua bentuk digambar sebagai SVG. 1 satuan = U px.
export const U = 300;
let no = 0; const id = p => p + (no++).toString(36);
export const acak = (i, s = 0) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
const r2 = x => Math.round(x * 100) / 100;
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export const campur = (a, b, t) => { const p = hex(a), q = hex(b); return '#' + p.map((x, i) => Math.round(x + (q[i] - x) * t).toString(16).padStart(2, '0')).join(''); };
export const grad = (isi, x1 = 0, y1 = 0, x2 = 0, y2 = 1, ruang = '') => { const n = id('g'); return [n, `<linearGradient id="${n}" x1="${r2(x1)}" y1="${r2(y1)}" x2="${r2(x2)}" y2="${r2(y2)}"${ruang ? ' gradientUnits="userSpaceOnUse"' : ''}>${isi.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`]; };
export const bulat = (isi, cx, cy, r, fx = cx, fy = cy, t = '') => { const n = id('r'); return [n, `<radialGradient id="${n}" gradientUnits="userSpaceOnUse" cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(r)}" fx="${r2(fx)}" fy="${r2(fy)}" ${t ? `gradientTransform="${t}"` : ''}>${isi.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`]; };
export const kabur = (px, luas = .5) => { const n = id('f'); return [n, `<filter id="${n}" x="${-luas}" y="${-luas}" width="${1 + 2 * luas}" height="${1 + 2 * luas}"><feGaussianBlur stdDeviation="${px}"/></filter>`]; };
export const jatuh = (px, dx, dy, c = '#0c211b', a = .5) => { const n = id('d'); return [n, `<filter id="${n}" x="-.4" y="-.4" width="1.8" height="1.8"><feDropShadow dx="${dx}" dy="${dy}" stdDeviation="${px}" flood-color="${c}" flood-opacity="${a}"/></filter>`]; };

/** Garis halus lewat titik-titik (Catmull-Rom → Bezier). */
export const lengkung = (P, tutup = false) => {
  const n = P.length, q = i => tutup ? P[(i + n) % n] : P[Math.max(0, Math.min(n - 1, i))]; let d = `M${r2(P[0][0])},${r2(P[0][1])}`;
  for (let i = 0; i < (tutup ? n : n - 1); i++) { const a = q(i - 1), b = q(i), c = q(i + 1), e = q(i + 2); d += `C${r2(b[0] + (c[0] - a[0]) / 6)},${r2(b[1] + (c[1] - a[1]) / 6)} ${r2(c[0] - (e[0] - b[0]) / 6)},${r2(c[1] - (e[1] - b[1]) / 6)} ${r2(c[0])},${r2(c[1])}`; }
  return d + (tutup ? 'Z' : '');
};

/** Hijau daun: [gelap, tengah, terang, tulang]. */
export const HIJAU = { jauh: ['#234a3c', '#2f5d49', '#3d7058', '#5d8f74'], tengah: ['#2c5a43', '#3f7553', '#57906a', '#86b48c'], dekat: ['#35684a', '#4f8a5b', '#74aa72', '#aed0a0'] };

/**
 * Satu helai daun dari (x, y) ke arah sudut a (derajat, 0 = ke atas, + = ke kanan). p panjang, l lebar separuh, k lengkungnya (derajat), rupa: bentuk lebarnya.
 * Sisi yang menghadap cahaya (kiri atas) lebih terang.
 */
export function daun(x, y, a, p, l, o = {}) {
  const { k = 0, w = HIJAU.tengah, rupa = 'bulat', tulang = 5, bayang = true, tepi = .55 } = o, N = 22, A = a * Math.PI / 180, K = k * Math.PI / 180, T = []; let X = x, Y = y;
  for (let i = 0; i <= N; i++) { const t = i / N, s = A + K * t * t, dx = Math.sin(s), dy = -Math.cos(s); T.push([X, Y, dx, dy, t]); X += dx * p / N; Y += dy * p / N; }
  const L = { bulat: t => Math.pow(Math.sin(Math.PI * Math.pow(t, .80)), .82), lonjong: t => Math.pow(Math.sin(Math.PI * Math.pow(t, .72)), 1.02), pita: t => Math.min(1, t * 7 + .35) * Math.pow(1 - t, .62) * 1.05, hati: t => t < .02 ? .55 : Math.pow(1 - t, .74) * (1.02 + .34 * Math.sin(Math.PI * Math.min(1, t * 2.2))), ombak: t => Math.pow(Math.sin(Math.PI * Math.pow(t, .70)), .74) * (1 + .13 * Math.sin(t * 34)) }[rupa];
  const ki = T.map(([X, Y, dx, dy, t]) => [X + dy * l * L(t), Y - dx * l * L(t)]), ka = T.map(([X, Y, dx, dy, t]) => [X - dy * l * L(t), Y + dx * l * L(t)]), ujung = T[N];
  // sisi mana yang terkena cahaya dari kiri atas?
  const tg = T[N >> 1], kiri = (-tg[3] * -.5) , cahaya = (tg[3] * -.55 + -tg[2] * -.83);      // titik normal kiri (dy, -dx) dengan arah cahaya (-.55, -.83)
  const terangKi = cahaya > 0, [g, m, tr, tl] = w;
  const [n1, d1] = grad([[0, g], [.45, terangKi ? m : campur(g, m, .55)], [1, terangKi ? tr : m]], T[0][0], T[0][1], ujung[0], ujung[1], 'u'), [n2, d2] = grad([[0, g], [.45, terangKi ? campur(g, m, .55) : m], [1, terangKi ? m : tr]], T[0][0], T[0][1], ujung[0], ujung[1], 'u');
  const garis = T.map(q => [q[0], q[1]]), sisi = P => lengkung(P) + 'L' + [...garis].reverse().map(q => r2(q[0]) + ',' + r2(q[1])).join('L') + 'Z', luar = lengkung([...ki, ...ka.reverse()], true); ka.reverse();
  let vena = ''; for (let i = 1; i <= tulang; i++) { const t = .14 + .70 * i / (tulang + 1), j = Math.round(t * N), q = T[j], u = T[Math.min(N, j + 4)], v = L(t) * l * .80; for (const s of [1, -1]) vena += `M${r2(q[0])},${r2(q[1])}Q${r2((q[0] + u[0]) / 2 + s * q[3] * v * .55)},${r2((q[1] + u[1]) / 2 - s * q[2] * v * .55)} ${r2(u[0] + s * u[3] * v)},${r2(u[1] - s * u[2] * v)}`; }
  const lebarTulang = Math.max(1.6, l * .075), rusuk = lengkung([...T.map(([X, Y, dx, dy, t]) => [X + dy * lebarTulang * (1 - t) * .5, Y - dx * lebarTulang * (1 - t) * .5]), ...[...T].reverse().map(([X, Y, dx, dy, t]) => [X - dy * lebarTulang * (1 - t) * .5, Y + dx * lebarTulang * (1 - t) * .5])], true);
  const kl = id('c');
  return `<g${bayang ? ` filter="url(#${o.saring || 'bdaun'})"` : ''}><defs>${d1}${d2}<clipPath id="${kl}"><path d="${luar}"/></clipPath></defs><path d="${sisi(ki)}" fill="url(#${n1})"/><path d="${sisi(ka)}" fill="url(#${n2})"/>${vena ? `<path clip-path="url(#${kl})" d="${vena}" fill="none" stroke="${tl}" stroke-opacity=".20" stroke-width="${r2(Math.max(1, l * .028))}" stroke-linecap="round"/>` : ''}<path d="${rusuk}" fill="${tl}" fill-opacity=".62"/><path d="${luar}" fill="none" stroke="${campur(g, '#0c211b', .45)}" stroke-opacity="${tepi}" stroke-width="1.5" stroke-linejoin="round"/></g>`;
}

/** Pot: tiga bentuk, satu keluarga warna. Asal (0, 0) = tengah alasnya. */
export function pot(jenis = 'a') {
  const R = { a: { b: ['#8f5136', '#d08c66', '#b9714e', '#7d452e', '#96583d'], bibir: 92, mulut: 80, tinggi: 118, atas: 78, bawah: 53, gembung: 4 }, b: { b: ['#7c5f45', '#c6a17a', '#a98460', '#6f543d', '#87694d'], bibir: 80, mulut: 69, tinggi: 118, atas: 71, bawah: 50, gembung: 24 }, c: { b: ['#6b4438', '#ab7460', '#8d5948', '#573428', '#724a3b'], bibir: 88, mulut: 77, tinggi: 118, atas: 80, bawah: 62, gembung: 7 } }[jenis];
  const [w0, w1, w2, w3, w4] = R.b, H = R.tinggi, hb = 30, y0 = -H - 8, [g1, d1] = grad([[0, w0], [.20, w1], [.46, w2], [.86, w3], [1, w4]], 0, 0, 1, .10), [g2, d2] = grad([[0, campur(w0, w1, .3)], [.22, campur(w1, '#ffe2c2', .22)], [.52, campur(w2, w1, .4)], [.88, campur(w3, w2, .25)], [1, w4]], 0, 0, 1, .04), [g3, d3] = grad([[0, '#2a1912', .62], [1, '#2a1912', 0]]), [g4, d4] = grad([[0, '#5b4132'], [1, '#3a271d']]), [f1, e1] = kabur(7), [f2, e2] = kabur(2.4, .3), klip = id('k'), [g5, d5] = grad([[0, '#20120c', 0], [1, '#20120c', .42]]);
  const badan = `M${-R.atas},${y0 + hb - 6}C${-R.atas - R.gembung},${y0 + hb + H * .34} ${-R.bawah - R.gembung * .9},${-H * .26} ${-R.bawah},${-9}Q${-R.bawah + 2},${-3} ${-R.bawah + 9},${-1}Q0,9 ${R.bawah - 9},-1Q${R.bawah - 2},-3 ${R.bawah},-9C${R.bawah + R.gembung * .9},${-H * .26} ${R.atas + R.gembung},${y0 + hb + H * .34} ${R.atas},${y0 + hb - 6}Z`;
  const bibir = `M${-R.bibir},${y0}Q${-R.bibir + 1},${y0 + hb * .75} ${-R.bibir + 7},${y0 + hb}Q0,${y0 + hb + 17} ${R.bibir - 7},${y0 + hb}Q${R.bibir - 1},${y0 + hb * .75} ${R.bibir},${y0}Z`;
  return `<g><defs>${d1}${d2}${d3}${d4}${d5}${e1}${e2}<clipPath id="${klip}"><path d="${badan}"/></clipPath></defs>
  <path d="${badan}" fill="url(#${g1})"/><g clip-path="url(#${klip})"><rect x="-110" y="${y0 + hb - 2}" width="220" height="34" fill="url(#${g3})" filter="url(#${f2})"/><rect x="-110" y="${-H * .42}" width="220" height="${H * .46}" fill="url(#${g5})"/><ellipse cx="${-R.atas * .50}" cy="${y0 + H * .62}" rx="11" ry="34" fill="#fff0dc" fill-opacity=".20" filter="url(#${f1})" transform="rotate(8)"/>
  <path d="M-110,${y0 + 62}Q0,${y0 + 82} 110,${y0 + 62}" fill="none" stroke="${w3}" stroke-opacity=".40" stroke-width="2.4"/><path d="M-110,${y0 + 64.4}Q0,${y0 + 84.4} 110,${y0 + 64.4}" fill="none" stroke="${w1}" stroke-opacity=".35" stroke-width="1.6"/></g>
  <path d="${badan}" fill="none" stroke="#3a2018" stroke-opacity=".42" stroke-width="1.8"/>
  <path d="${bibir}" fill="url(#${g2})"/><path d="${bibir}" fill="none" stroke="#3a2018" stroke-opacity=".40" stroke-width="1.6"/>
  <ellipse cx="0" cy="${y0}" rx="${R.bibir}" ry="14.5" fill="${campur(w1, '#ffe2c2', .30)}"/><ellipse cx="0" cy="${y0}" rx="${R.bibir}" ry="14.5" fill="none" stroke="#3a2018" stroke-opacity=".28" stroke-width="1.2"/><ellipse cx="0" cy="${y0 + 1.6}" rx="${R.mulut}" ry="10.8" fill="url(#${g4})"/>
  <path d="M${-R.bibir + 9},${y0 + hb * .52}Q${-R.bibir * .5},${y0 + hb * .52 + 9} ${-6},${y0 + hb * .52 + 10}" fill="none" stroke="#fff0dc" stroke-opacity=".30" stroke-width="4" stroke-linecap="round" filter="url(#${f2})"/></g>`;
}
export const TANAH = 124;      // tinggi mulut pot di atas alasnya

const batang = (x0, y0, x1, y1, l, w = ['#5d4a34', '#3f3325']) => { const [n, d] = grad([[0, w[0]], [1, w[1]]], -1, 0, 1, 0); return `<g><defs>${d}</defs><path d="M${x0 - l},${y0}Q${(x0 + x1) / 2 - l * .8},${(y0 + y1) / 2} ${x1 - l * .55},${y1}L${x1 + l * .55},${y1}Q${(x0 + x1) / 2 + l * .8},${(y0 + y1) / 2} ${x0 + l},${y0}Z" fill="url(#${n})"/></g>`; };
export const SARING = `<filter id="bdaun" x="-.5" y="-.5" width="2" height="2"><feDropShadow dx="1.5" dy="5" stdDeviation="6" flood-color="#0b1f19" flood-opacity=".42"/></filter><filter id="blembut" x="-.6" y="-.6" width="2.2" height="2.2"><feDropShadow dx="0" dy="4" stdDeviation="8" flood-color="#0b1f19" flood-opacity=".35"/></filter>`;


const rona = (W, c, t) => Object.fromEntries(Object.entries(W).map(([k, v]) => [k, v.map(x => campur(x, c, t))]));
/** Daun talas: jantung menggantung dari ujung tangkainya. (x, y) tempat tangkai menempel, a arah ujungnya, b besar. */
export function talas(x, y, a, b, w) {
  const [g, m, t, u] = w, P = [[0, 8], [-16, -14], [-42, -34], [-72, -26], [-84, 6], [-74, 48], [-46, 96], [-18, 134], [0, 158], [18, 134], [46, 96], [74, 48], [84, 6], [72, -26], [42, -34], [16, -14]].map(([x, y]) => [x * b, y * b]), d = lengkung(P, true), c = id('c');
  const [n1, d1] = grad([[0, t], [.55, m], [1, campur(m, g, .5)]], -80 * b, -40 * b, 20 * b, 150 * b, 'u'), [n2, d2] = grad([[0, m], [1, g]], 0, -40 * b, 80 * b, 150 * b, 'u');
  const urat = [[-60, -14], [-74, 24], [-62, 66], [-38, 104], [60, -14], [74, 24], [62, 66], [38, 104]].map(([X, Y], i) => { const y0 = [6, 12, 34, 62][i % 4]; return `M0,${y0 * b}Q${X * .45 * b},${(y0 + (Y - y0) * .35) * b} ${X * b},${Y * b}`; }).join('');
  return `<g transform="translate(${x},${y}) rotate(${a})" filter="url(#bdaun)"><defs>${d1}${d2}<clipPath id="${c}"><path d="${d}"/></clipPath></defs><g clip-path="url(#${c})"><rect x="${-100 * b}" y="${-60 * b}" width="${100 * b}" height="${240 * b}" fill="url(#${n1})"/><rect x="0" y="${-60 * b}" width="${100 * b}" height="${240 * b}" fill="url(#${n2})"/><path d="${urat}" fill="none" stroke="${u}" stroke-opacity=".24" stroke-width="${2.6 * b}" stroke-linecap="round"/><path d="M0,0L0,${150 * b}" stroke="${u}" stroke-opacity=".5" stroke-width="${3.6 * b}" stroke-linecap="round"/></g><path d="${d}" fill="none" stroke="#0c211b" stroke-opacity=".28" stroke-width="1.6"/></g>`;
}
const tangkai = (P, l, c1, c2) => { const [n, d] = grad([[0, c1], [1, c2]], P[0][0] - l, 0, P[0][0] + l, 0, 'u'); return `<defs>${d}</defs><path d="${lengkung(P)}" fill="none" stroke="url(#${n})" stroke-width="${l * 2}" stroke-linecap="round"/>`; };
/** Pelepah bersirip: tulang melengkung dengan pasangan anak daun. */
function pelepah(x, y, a, p, n, pa, la, o = {}) {
  const { k = 0, w = HIJAU.tengah, buka = 62, rupa = 'lonjong', ujung = true, dari = .24 } = o, A = a * Math.PI / 180, K = k * Math.PI / 180, N = 40, T = []; let X = x, Y = y;
  for (let i = 0; i <= N; i++) { const s = A + K * (i / N) ** 2; T.push([X, Y, s]); X += Math.sin(s) * p / N; Y -= Math.cos(s) * p / N; }
  let s = `<path d="${lengkung(T.filter((_, i) => i % 5 === 0).map(q => [q[0], q[1]]))}" fill="none" stroke="${campur(w[0], w[3], .35)}" stroke-width="3.4" stroke-linecap="round"/>`; const L = { w, bayang: false, tulang: 0, rupa, tepi: .32 };
  for (let i = 0; i < n; i++) { const t = dari + (1 - dari) * (i / (n - (ujung ? 0 : 1))), q = T[Math.min(N, Math.round(t * N))], u = Math.sin(Math.PI * (.26 + .62 * t)), b = buka - 20 * t; for (const z of [1, -1]) s += daun(q[0], q[1], q[2] * 180 / Math.PI + z * b, pa * u, la * (.75 + .25 * u), { ...L, k: -z * 12 }); }
  if (ujung) { const q = T[N]; s += daun(q[0], q[1], q[2] * 180 / Math.PI, pa * .72, la * .8, L); }
  return `<g filter="url(#bdaun)">${s}</g>`;
}

/** Sepuluh bentuk tanaman. Tiap bentuk = [belakang, depan]; asal (0, 0) = permukaan tanah pot; buahnya di sekitar (0, -TB). */
export const TB = 168;      // tengah buah di atas tanah pot
export const TANAMAN = {
  rimbun() {
    let b = batang(0, 6, 0, -70, 9), d = ''; const { jauh: J, tengah: T, dekat: D } = HIJAU, y = -118;
    for (const [a, p, l] of [[-28, 172, 43], [25, 178, 42], [-3, 186, 45]]) b += daun(0, y, a, p, l, { w: J, k: a * .25 });
    for (const [a, p, l, k] of [[-60, 176, 44, -20], [64, 168, 45, 24], [-97, 158, 42, -28], [95, 164, 43, 24]]) b += daun(0, y + 6, a, p, l, { w: T, k });
    for (const [a, p, l, k] of [[-130, 116, 35, -14], [126, 122, 36, 14]]) b += daun(0, y + 18, a, p, l, { w: D, k });
    for (const [a, p, l, k] of [[-70, 104, 30, -38], [64, 108, 31, 42], [5, 70, 27, 4]]) d += daun(a < 0 ? -10 : a > 10 ? 10 : 0, -8, a, p, l, { w: D, k });
    return [b, d];
  },
  mangga() {
    const { jauh: J, tengah: T, dekat: D } = rona(HIJAU, '#1f5a4e', .16); let b = batang(0, 6, 0, -96, 10), d = ''; const y = -128;
    for (const [a, p, l, k] of [[-16, 176, 23, -14], [14, 184, 23, 16], [-44, 184, 24, -30], [42, 180, 24, 34]]) b += daun(0, y, a, p, l, { w: J, k, rupa: 'lonjong', tulang: 7 });
    for (const [a, p, l, k] of [[-70, 186, 24, -46], [71, 184, 24, 44], [-100, 170, 23, -52], [98, 172, 23, 50]]) b += daun(0, y + 6, a, p, l, { w: T, k, rupa: 'lonjong', tulang: 7 });
    for (const [a, p, l, k] of [[-134, 132, 21, -26], [131, 136, 21, 26]]) b += daun(0, y + 14, a, p, l, { w: D, k, rupa: 'lonjong', tulang: 6 });
    for (const [a, p, l, k] of [[-62, 122, 18, -58], [58, 126, 18, 60], [-14, 84, 16, -10], [17, 78, 16, 14]]) d += daun(a < 0 ? -7 : 7, -6, a, p, l, { w: D, k, rupa: 'lonjong', tulang: 5 });
    return [b, d];
  },
  sirip() {
    const { jauh: J, tengah: T, dekat: D } = rona(HIJAU, '#6d8a3e', .12); let b = batang(0, 6, 0, -100, 8), d = ''; const y = -104;
    for (const [a, p, k] of [[-20, 176, -14], [22, 172, 16]]) b += pelepah(0, y, a, p, 4, 62, 17, { w: J, k });
    for (const [a, p, k] of [[-62, 178, -34], [64, 176, 32]]) b += pelepah(0, y + 4, a, p, 4, 62, 17, { w: T, k });
    for (const [a, p, k] of [[-108, 150, -20], [106, 152, 22]]) b += pelepah(0, y + 12, a, p, 3, 54, 16, { w: D, k });
    for (const [a, p, l, k] of [[-66, 92, 21, -34], [62, 96, 21, 36], [2, 66, 20, 0]]) d += daun(a < 0 ? -8 : a > 10 ? 8 : 0, -7, a, p, l, { w: D, k, rupa: 'lonjong' });
    return [b, d];
  },
  palem() {
    const { jauh: J, tengah: T, dekat: D } = rona(HIJAU, '#4c8a58', .14); let b = '', d = ''; const o = { rupa: 'pita', buka: 50, dari: .16 };
    b += batang(0, 4, 0, -96, 11, ['#8a7a52', '#4d4530']);
    for (const [a, p, k] of [[-13, 206, -34], [15, 200, 36]]) b += pelepah(0, -84, a, p, 10, 66, 6.6, { ...o, w: J, k });
    for (const [a, p, k] of [[-44, 192, -62], [46, 188, 62]]) b += pelepah(0, -80, a, p, 10, 62, 6.6, { ...o, w: T, k });
    for (const [a, p, k] of [[-80, 160, -56], [82, 158, 56]]) b += pelepah(0, -74, a, p, 8, 52, 6.2, { ...o, w: D, k });
    for (const [a, p, l, k] of [[-58, 100, 8, -40], [56, 104, 8, 42], [-30, 84, 8, -20], [30, 80, 8, 22]]) d += daun(0, -4, a, p, l, { w: D, k, rupa: 'pita', tulang: 0 });
    return [b, d];
  },
  pandan() {
    const { jauh: J, tengah: T, dekat: D } = rona(HIJAU, '#5f8f7a', .18), o = { rupa: 'pita', tulang: 0 }; let b = '', d = '';
    for (const [a, p, l, k] of [[-10, 286, 15, -16], [13, 278, 15, 22], [-30, 280, 15, -34], [32, 276, 15, 32]]) b += daun(a * .3, -2, a, p, l, { ...o, w: J, k });
    for (const [a, p, l, k] of [[-44, 232, 15, -62], [46, 228, 15, 60], [-61, 186, 14, -64], [62, 188, 14, 62]]) b += daun(a * .3, 0, a, p, l, { ...o, w: T, k });
    for (const [a, p, l, k] of [[-52, 146, 12, -66], [50, 150, 12, 68], [-20, 92, 11, -22], [22, 88, 11, 26]]) d += daun(a * .2, 0, a, p, l, { ...o, w: D, k });
    return [b, d];
  },
  jahe() {
    const { jauh: J, tengah: T, dekat: D } = rona(HIJAU, '#6b9a48', .14), o = { rupa: 'lonjong', tulang: 0 }; let b = '', d = '';
    const rumpun = (x, a, p, w, n, l) => { const A = a * Math.PI / 180, ux = Math.sin(A), uy = -Math.cos(A); let s = tangkai([[x, 4], [x + ux * p * .5, uy * p * .5], [x + ux * p, uy * p]], 4.6, campur(w[2], '#c8b070', .3), w[0]); for (let i = 0; i < n; i++) { const t = .34 + .62 * i / (n - 1), z = i % 2 ? 1 : -1; s += daun(x + ux * p * t, uy * p * t, a + z * (58 - 22 * t), l * (.80 + .3 * t), 18, { ...o, w, k: z * 26 }); } return s + daun(x + ux * p, uy * p, a, l * .86, 15, { ...o, w }); };
    b += rumpun(4, 3, 214, J, 5, 116) + rumpun(-22, -25, 214, T, 5, 112) + rumpun(24, 27, 210, T, 5, 112);
    for (const [a, p, l, k] of [[-64, 112, 17, -34], [62, 116, 17, 36], [-22, 74, 15, -10], [24, 70, 15, 12]]) d += daun(a * .16, -2, a, p, l, { ...o, w: D, k });
    return [b, d];
  },
  talas() {
    const { jauh: J, tengah: T, dekat: D } = rona(HIJAU, '#2e7a6a', .16); let b = '', d = '';
    b += tangkai([[2, 4], [6, -110], [4, -262]], 5, '#7fae7c', '#3c6a50') + talas(4, -262, 6, .86, J);
    b += tangkai([[-6, 4], [-40, -90], [-104, -206]], 5, '#8bb986', '#3f7055') + talas(-104, -206, 26, .92, T) + tangkai([[6, 4], [44, -88], [108, -198]], 5, '#8bb986', '#3f7055') + talas(108, -198, -28, .92, T);
    d += tangkai([[-4, 2], [-26, -22], [-58, -42]], 3.4, '#8bb986', '#4f8a5b') + talas(-58, -42, 52, .42, D) + tangkai([[4, 2], [28, -20], [60, -38]], 3.4, '#8bb986', '#4f8a5b') + talas(60, -38, -54, .42, D);
    return [b, d];
  },
  bangkai() {
    const { jauh: J, tengah: T, dekat: D } = rona(HIJAU, '#56704a', .22); let b = '', d = '';
    b += tangkai([[-10, 4], [-34, -120], [-52, -236]], 7, '#86a878', '#3a5f48'); for (const [a, p, l, k] of [[-78, 118, 28, -20], [-34, 122, 28, -8], [14, 118, 27, 12], [58, 108, 26, 26], [-118, 96, 24, -18]]) b += daun(-52, -236, a, p, l, { w: J, k, rupa: 'lonjong', tulang: 4 });
    b += batang(0, 4, 0, -84, 18, ['#9aa66c', '#4c5a3a']);
    for (const [a, p, l, k] of [[-34, 150, 27, -18], [36, 146, 27, 20]]) b += daun(0, 4, a, p, l, { w: T, k, rupa: 'lonjong', tulang: 3 });
    for (const [a, p, l, k] of [[-44, 104, 25, -30], [42, 108, 25, 32], [-4, 82, 25, 0]]) d += daun(a * .3, 4, a, p, l, { w: D, k, rupa: 'lonjong', tulang: 3 });
    return [b, d];
  },
  perdu() {
    const { jauh: J, tengah: T, dekat: D } = rona(HIJAU, '#74803e', .14); let b = batang(0, 6, 0, -60, 8), d = '';
    const ranting = (a, p, k, w, n, l) => { const A = a * Math.PI / 180, K = k * Math.PI / 180, Q = []; let X = 0, Y = -56; for (let i = 0; i <= 20; i++) { const s = A + K * (i / 20) ** 2; Q.push([X, Y, s]); X += Math.sin(s) * p / 20; Y -= Math.cos(s) * p / 20; } let s = `<path d="${lengkung(Q.filter((_, i) => i % 4 === 0))}" fill="none" stroke="#5a4a34" stroke-width="4.4" stroke-linecap="round"/>`; for (let i = 0; i < n; i++) { const q = Q[Math.round(20 * (.34 + .62 * i / n))]; for (const z of [1, -1]) s += daun(q[0], q[1], q[2] * 57.3 + z * 56, l, l * .30, { w, k: z * 8, tulang: 3 }); } const q = Q[20]; return s + daun(q[0], q[1], q[2] * 57.3, l * 1.05, l * .31, { w, tulang: 3 }); };
    b += ranting(-10, 170, -10, J, 3, 70) + ranting(18, 166, 12, J, 3, 70) + ranting(-50, 164, -26, T, 3, 70) + ranting(52, 160, 28, T, 3, 70) + ranting(-92, 124, -16, D, 2, 64) + ranting(90, 126, 18, D, 2, 64);
    for (const [a, p, l, k] of [[-72, 82, 23, -26], [66, 86, 23, 28], [-24, 66, 20, -6], [22, 62, 20, 8]]) d += daun(a * .1, -6, a, p, l, { w: D, k, tulang: 3 });
    return [b, d];
  },
  besar() {
    const { jauh: J, tengah: T, dekat: D } = rona(HIJAU, '#3f7a44', .14); let b = batang(0, 6, 0, -80, 10), d = ''; const y = -112;
    for (const [a, p, l] of [[-24, 192, 54], [27, 188, 54]]) b += daun(0, y, a, p, l, { w: J, k: a * .2, tulang: 7 });
    for (const [a, p, l, k] of [[-72, 186, 54, -28], [74, 184, 54, 26]]) b += daun(0, y + 6, a, p, l, { w: T, k, tulang: 7 });
    for (const [a, p, l, k] of [[-122, 136, 44, -14], [120, 140, 44, 16]]) b += daun(0, y + 16, a, p, l, { w: D, k, tulang: 6 });
    for (const [a, p, l, k] of [[-66, 112, 34, -36], [62, 116, 34, 38]]) d += daun(a < 0 ? -8 : 8, -6, a, p, l, { w: D, k, tulang: 5 });
    return [b, d];
  },
};
export const BUAH_TB = { bangkai: 196, pandan: 176, palem: 176, jahe: 172 };

/* ---------- rumah kacanya ---------- */
export const WARNA = {
  siang: { atas: '#8fb3a2', tengah: '#6f9a88', bawah: '#43695b', cahaya: '#e9edc8', kusen: '#c3d6c0', pohon: ['#5d8a78', '#4a7565', '#395f52'], panil: ['#2b4a41', '#1c332d'], benda: '#36574c' },
  malam: { atas: '#1d3f4a', tengah: '#17353d', bawah: '#10262b', cahaya: '#9fc4cf', kusen: '#5d8488', pohon: ['#1b3e45', '#15333a', '#0f282d'], panil: ['#16302f', '#0d1f20'], benda: '#1d3b3a' },
};
export const KAYU = { muka: ['#a67c56', '#8b6545'], bibir: ['#7b573b', '#5c3e2a'], papan: ['#8d6441', '#74502f'], dinding: ['#7f5a3a', '#6c4a2d'], dinding2: ['#886140', '#724f31'], garis: '#40270f', kilau: '#e0b98a' };

/** Papan kayu mendatar, lebar w px, dari y0 sampai y1. Serat = beberapa garis panjang yang lembut, menyambung di kedua ujungnya. */
export function papan(w, y0, y1, w1, w2, o = {}) {
  const { benih = 1, garis = KAYU.garis, serat = 4, sambung = [], tebal = 2.2, kuat = .20 } = o, h = y1 - y0, [n, d] = grad([[0, w1], [1, w2]]), c = id('c'); let s = '';
  for (let i = 0; i < serat; i++) { const y = y0 + h * (i + .5 + .5 * (acak(i, benih) - .5)) / serat, a = h * .10 * (acak(i, benih + 1) - .3), b = h * .10 * (acak(i, benih + 2) - .5), f = 1 + (i % 2); let q = []; for (let x = 0; x <= w; x += w / 24) q.push([x, y + a * Math.sin(2 * Math.PI * f * x / w + i * 2.1) + b * Math.sin(2 * Math.PI * (f + 1) * x / w + i)]); s += `<path d="${lengkung(q)}" fill="none" stroke="${garis}" stroke-opacity="${r2(kuat * (.6 + .5 * acak(i, benih + 3)))}" stroke-width="${r2(tebal * (.7 + .8 * acak(i, benih + 4)))}"/>`; }
  for (const x of sambung) s += `<rect x="${x - 1.3}" y="${y0}" width="2.6" height="${h}" fill="${garis}" fill-opacity=".62"/><rect x="${x + 1.3}" y="${y0}" width="1.8" height="${h}" fill="#ffe2ba" fill-opacity=".16"/>`;
  return `<g><defs>${d}<clipPath id="${c}"><rect x="0" y="${y0}" width="${w}" height="${h}"/></clipPath></defs><rect x="0" y="${y0}" width="${w}" height="${h}" fill="url(#${n})"/><g clip-path="url(#${c})">${s}</g></g>`;
}

/* ---------- akuarium ---------- */
/** Batu bulat halus: terang dari kiri atas, tanpa butiran. Asal = tengah alasnya. */
export function batu(w, h, benih, W = ['#7d9c98', '#4c6f72', '#294a52'], o = {}) {
  const n = 11, P = []; for (let i = 0; i < n; i++) { const a = Math.PI * 2 * i / n, r = .90 + .16 * acak(i, benih) - .06 * Math.abs(Math.sin(a)); let y = -h * .5 + Math.sin(a) * h * .5 * r; if (Math.sin(a) > .35) y = Math.min(y, -h * .02 * (1 - Math.sin(a))); P.push([Math.cos(a) * w * .5 * r, y]); }
  const d = lengkung(P, true), c = id('c'), [g1, d1] = bulat([[0, W[0]], [.45, W[1]], [1, W[2]]], -w * .18, -h * .78, Math.max(w, h) * .86), [f, e] = kabur(Math.min(w, h) * .09), [g2, d2] = grad([[0, '#061a20', 0], [1, '#061a20', .42]]);
  return `<g><defs>${d1}${d2}${e}<clipPath id="${c}"><path d="${d}"/></clipPath></defs><path d="${d}" fill="url(#${g1})"/><g clip-path="url(#${c})"><rect x="${-w}" y="${-h * .46}" width="${2 * w}" height="${h * .5}" fill="url(#${g2})"/><ellipse cx="${-w * .16}" cy="${-h * .84}" rx="${w * .27}" ry="${h * .10}" fill="#e9fff4" fill-opacity="${o.kilau ?? .22}" filter="url(#${f})" transform="rotate(-6)"/>${o.lumut ? `<path d="M${-w * .6},${-h * 1.1}L${w * .6},${-h * 1.1}L${w * .5},${-h * .70}Q${w * .2},${-h * .56} 0,${-h * .70}Q${-w * .25},${-h * .82} ${-w * .5},${-h * .62}Z" fill="#5f9a6c" fill-opacity=".5" filter="url(#${f})"/>` : ''}</g><path d="${d}" fill="none" stroke="#071c22" stroke-opacity=".28" stroke-width="1.4"/></g>`;
}
export const HIJAU_AIR = [['#1b4f4c', '#24685e', '#3a8a72', '#7cc0a0'], ['#22594a', '#33765a', '#549a6c', '#9ccf9a'], ['#3c5a3a', '#567a45', '#7fa35c', '#b9d096']];
/** Rumput pita: serumpun helai panjang yang bisa bergoyang. */
export const pita = (n, p, l, benih, w = HIJAU_AIR[0]) => { let s = ''; const U = [...Array(n)].map((_, i) => i).sort((a, b) => acak(a, benih) - acak(b, benih)); for (const i of U) { const u = (i + .5) / n - .5; s += daun(u * l * n * .9, 4, u * 26 + 5 * (acak(i, benih + 1) - .5), p * (.62 + .42 * acak(i, benih + 2)), l, { w, rupa: 'pita', tulang: 0, k: u * 70 + 26 * (acak(i, benih + 3) - .5), saring: 'bair', tepi: .22 }); } return s; };
/** Roset daun lebar (melati air). */
export const roset = (n, p, l, benih, w = HIJAU_AIR[1]) => { let s = ''; for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) { const u = (i + .5) / n - .5; if ((Math.abs(u) > .25) === !j) s += daun(u * 12, 4, u * (j ? 96 : 150), p * (.75 + .3 * acak(i, benih)) * (j ? 1 : .86), l, { w, rupa: 'lonjong', tulang: j ? 4 : 0, k: u * 46, saring: 'bair', tepi: .25 }); } return s; };
export const SARING_AIR = `<filter id="bair" x="-.5" y="-.3" width="2" height="1.6"><feDropShadow dx="1.5" dy="3" stdDeviation="4" flood-color="#04181e" flood-opacity=".38"/></filter>`;

/** Dahan: batang bulat yang melengkung lewat P = [[x, y, jari-jari], …], terang di sisi yang menghadap kiri atas. W = [terang, tengah, gelap]. */
export const KAYU_AIR = ['#8f7a60', '#665440', '#3a2f27'];
export function dahan(P, W = KAYU_AIR, o = {}) {
  const N = P.length, h = P.map((q, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(N - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; return n[0] * -.55 + n[1] * -.83 < 0 ? n.map(v => -v) : n; });      // h: arah sisi yang terang
  const sisi = k => P.map((q, i) => [q[0] + h[i][0] * q[2] * k, q[1] + h[i][1] * q[2] * k]), pita = (a, b) => lengkung(sisi(a)) + 'L' + sisi(b).reverse().map(q => q.map(r2).join(',')).join('L') + 'Z', r = Math.max(...P.map(q => q[2])), luar = lengkung([...sisi(1), ...sisi(-1).reverse()], true), c = id('c');
  if (o.datar) return `<path d="${luar}" fill="${o.datar}"/>`;
  const [f, e] = kabur(r * .20, .6), serat = [-.55, -.1, .4].map((k, i) => `<path d="${lengkung(sisi(k + .12 * acak(i, r)))}" fill="none" stroke="${W[2]}" stroke-opacity=".34" stroke-width="${r2(r * .055)}"/>`).join('');
  return `<g><defs>${e}<clipPath id="${c}"><path d="${luar}"/></clipPath></defs><path d="${luar}" fill="${W[1]}"/><g clip-path="url(#${c})"><path d="${pita(-.25, -1.3)}" fill="${W[2]}" fill-opacity=".85" filter="url(#${f})"/><path d="${pita(1.1, .35)}" fill="${W[0]}" fill-opacity=".85" filter="url(#${f})"/>${serat}</g><path d="${luar}" fill="none" stroke="#071c22" stroke-opacity=".28" stroke-width="1.3"/></g>`;
}
/** Kayu tenggelam: a = rebah bercabang, b = tunggul berakar. datar = siluet satu warna. */
export const kayu = (jenis, o = {}) => (jenis === 'a' ? [
  [[-86, -8, 17], [-128, -34, 11], [-172, -44, 7], [-206, -36, 3]], [[-24, -26, 15], [-46, -74, 10], [-42, -122, 6.5], [-60, -162, 2.5]], [[30, -36, 12], [96, -44, 8.5], [150, -60, 5.5], [186, -56, 2.5]], [[-156, 12, 23], [-92, -10, 25], [-10, -26, 21], [66, -54, 15], [122, -104, 8.5], [146, -146, 3]],
] : [
  [[10, -84, 12], [46, -116, 8], [60, -154, 3]], [[-8, -26, 22], [-58, -10, 14], [-112, 8, 6]], [[16, -26, 22], [70, -8, 13], [124, 10, 5]], [[2, 2, 36], [4, -30, 31], [4, -70, 27], [-6, -128, 25]],
]).map(P => dahan(P, KAYU_AIR, o)).join('') + (jenis === 'b' && !o.datar ? '<ellipse cx="-7" cy="-128" rx="25" ry="8.5" fill="#a48d70"/><ellipse cx="-7" cy="-128" rx="17" ry="5.4" fill="none" stroke="#665440" stroke-opacity=".7" stroke-width="1.6"/><ellipse cx="-7" cy="-128" rx="9" ry="2.8" fill="none" stroke="#665440" stroke-opacity=".7" stroke-width="1.4"/>' : '');

export const MERAH_AIR = ['#4b2f2b', '#6f443a', '#94634f', '#d0a98c'];
/** Otelia: daun panjang bertepi ombak, tembus cahaya, dan sekuntum bunga putih. */
export const otelia = (benih = 3) => { let s = ''; const w = ['#2b5e4c', '#437f5f', '#6fa877', '#b4dba6'], n = 8; for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) { const u = (i + .5) / n - .5; if ((Math.abs(u) > .25) === !j) s += daun(u * 16, 4, u * (j ? 84 : 128), 138 * (.82 + .34 * acak(i, benih)), 13.5, { w, rupa: 'ombak', tulang: 0, k: u * 60, saring: 'bair', tepi: .22 }); }
  return `<path d="M3,0C10,-60 26,-110 22,-176" fill="none" stroke="#6fa877" stroke-width="2.2" stroke-linecap="round"/>${[-66, 0, 66].map(a => `<ellipse cx="22" cy="-183" rx="5.4" ry="8.6" fill="#f7f6e6" transform="rotate(${a} 22 -176)"/>`).join('')}<circle cx="22" cy="-177" r="3" fill="#ecc766"/>` + s; };
/** Tumbuhan bertangkai: beberapa batang yang condong dengan daun berpasangan, makin ke pucuk makin kecil. */
export const batangAir = (benih = 5, w = HIJAU_AIR[2]) => { let s = ''; for (const i of [0, 4, 1, 3, 2]) { const x = (i - 2) * 15 + 6 * (acak(i, benih + 4) - .5), p = 118 + 78 * acak(i, benih), k = (i - 2) * 17 + 12 * (acak(i, benih + 1) - .5), sela = 23 + 5 * acak(i, benih + 2), n = Math.floor(p / sela), awal = .20 + .10 * acak(i, benih + 3); let q = `<path d="M0,4Q${r2(k * .1)},${r2(-p * .55)} ${r2(k)},${r2(-p)}" fill="none" stroke="${campur(w[1], '#b7a06a', .3)}" stroke-width="3" stroke-linecap="round"/>`;
  for (let j = 0; j < n; j++) { const v = awal + (1 - awal) * (j + .5) / n, X = k * (.2 * v * (1 - v) + v * v), Y = -p * v, l = (38 - 20 * v) * (.88 + .24 * acak(i * 9 + j, benih)), c = k * v * .35; for (const z of j % 2 ? [1, -1] : [-1, 1]) q += daun(X, Y, c + z * (72 - 34 * v), l, l * .25, { w, rupa: 'lonjong', tulang: 0, k: z * 20, bayang: false, tepi: .22 }); }
  s += `<g transform="translate(${r2(x)},0)" filter="url(#bair)">${q}${daun(k, -p, k * .5, 19, 5, { w, rupa: 'lonjong', tulang: 0, bayang: false, tepi: .2 })}</g>`; } return s; };
/** Pakis air: daun sempit yang melengkung keluar dari satu rimpang. */
export const pakisAir = (benih = 7) => { let s = ''; const n = 11, w = ['#1f4d43', '#2f6a54', '#4e8f68', '#96c79a']; for (const i of [0, 10, 1, 9, 2, 8, 3, 7, 4, 6, 5]) { const u = i / (n - 1) - .5; s += daun(u * 34, 2, u * 118, 116 * (.78 + .34 * acak(i, benih)), 10.5, { w, rupa: 'lonjong', tulang: 5, k: u * 74, saring: 'bair', tepi: .25 }); } return s; };
/** Serasah: daun cokelat yang rebah di pasir rawa. */
export const serasah = (benih = 2) => { let s = ''; const W = [['#3a2919', '#573c22', '#7a5630', '#b08a58'], ['#41301d', '#66492a', '#8d693c', '#c39c66'], ['#33241a', '#4c3423', '#6c4a30', '#a07c56']]; for (let i = 0; i < 15; i++) { const x = -150 + 300 * (i + .5 * acak(i, benih)) / 14.5, y = -26 + 62 * acak(i, benih + 1); s += daun(x, y, 360 * acak(i, benih + 2), 40 + 26 * acak(i, benih + 3), 10 + 4 * acak(i, benih + 4), { w: W[i % 3], rupa: 'lonjong', tulang: 4, k: 40 * (acak(i, benih + 5) - .5), saring: 'bair', tepi: .35 }); } return `<g transform="scale(1,.42)">${s}</g>`; };
/** Kerikil: beberapa batu kecil yang berserak. */
export const kerikil = (benih, W, n = 6) => [...Array(n)].map((_, i) => { const l = 13 + 17 * acak(i, benih); return `<g transform="translate(${r2((i + .5 + .6 * (acak(i, benih + 1) - .5)) * 24 - n * 12)},${r2(9 * acak(i, benih + 2))})">${batu(l, l * .46, benih + i * 3, W, { kilau: .10 })}</g>`; }).join('');
/** Siput Tylomelania: cangkang menara yang rebah, ulirnya makin ke ujung makin rapat. */
export const siput = () => {
  const [g, d] = grad([[0, '#a88a66'], [.42, '#6f5239'], [1, '#2f2018']], .2, 0, .45, 1), c = id('c'), badan = 'M9,-19C16,-15 16,-3 9,-1C-4,0 -22,-3.4 -41,-9.4C-24,-15.4 -4,-20.6 9,-19Z'; let s = '';
  for (let i = 1; i < 8; i++) { const t = 1 - Math.pow(.76, i), x = 11 - 50 * t; s += `<path d="M${r2(x + 3)},-22C${r2(x - 4 * (1 - t))},-14 ${r2(x - 4 * (1 - t))},-8 ${r2(x - 1)},2" fill="none" stroke="#21150e" stroke-opacity=".62" stroke-width="${r2(1.5 - .8 * t)}"/><path d="M${r2(x + 4.4)},-22C${r2(x - 2.6 * (1 - t))},-14 ${r2(x - 2.6 * (1 - t))},-8 ${r2(x + .4)},2" fill="none" stroke="#d8bb91" stroke-opacity=".34" stroke-width="${r2(1.1 - .6 * t)}"/>`; }
  return `<path d="M-14,0C-2,2.6 19,2 26,-2.4C25,-7.4 16,-8.6 6,-7Z" fill="#cdb483"/><path d="M21,-6L30,-10.4M19,-6.6L25.6,-12.6" stroke="#cdb483" stroke-width="1.1" stroke-linecap="round"/><defs>${d}<clipPath id="${c}"><path d="${badan}"/></clipPath></defs><path d="${badan}" fill="url(#${g})"/><g clip-path="url(#${c})">${s}</g><path d="${badan}" fill="none" stroke="#170e09" stroke-opacity=".45" stroke-width=".8"/>`;
};
/** Udang Caridina Matano: merah dengan bintik putih. */
export const udang = () => { const [g, d] = grad([[0, '#d4604e'], [.55, '#a8322f'], [1, '#6d1d22']]); return `<defs>${d}</defs><path d="M20,-9C32,-15 42,-14 50,-9M20,-9C31,-18 40,-20 48,-19" fill="none" stroke="#d98a78" stroke-width=".8"/><path d="M-4,-3L-7,1M2,-3L0,1.4M8,-3L8,1.4M14,-4L16,1" stroke="#a8322f" stroke-width="1" stroke-linecap="round"/><path d="M23,-9C18,-15 6,-16.6 -5,-14C-15,-11.4 -21,-6 -26,-1L-34,-3.4L-31,1.6L-35,4.6L-25,4C-17,-1 -9,-3 0,-2.4C9,-2 18,-4 23,-9Z" fill="url(#${g})" stroke="#4b1216" stroke-opacity=".4" stroke-width=".7"/>${[[12, -10], [4, -11.4], [-5, -10], [-13, -6.4], [8, -6.6], [-20, -2]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.25" fill="#fff3e6"/>`).join('')}<circle cx="18.6" cy="-9.6" r="1.1" fill="#1a0a0a"/>`; };

/** Tunas: buah yang belum terbuka. Dua helai lembaga dan dua daun pertama. */
export const tunas = () => { const { tengah: T, dekat: D } = HIJAU; return batang(0, 6, 2, -52, 4.6, ['#7fa56a', '#4d7350']) + daun(2, -50, -34, 84, 21, { w: T, k: -18, tulang: 4 }) + daun(2, -50, 38, 78, 20, { w: T, k: 20, tulang: 4 }) + daun(1, -26, -78, 42, 13, { w: D, k: -14, tulang: 0 }) + daun(1, -26, 80, 40, 13, { w: D, k: 14, tulang: 0 }); };
