// gambar.js — semua benda di permainan "Tangkap, Kak!", digambar dengan kuas cat air yang sama dengan lukisan.
// Tiap gambar dibuat sekali jadi sprite; kalau nanti Ejak melukis buahnya sendiri, sprite tinggal diganti gambar (lihat BUAH[…].lukis).
import { TAU, clamp, lerp, RNG, css, mix, INK, curve, blob, ell, rough, tube, xf, trace, wash, stain, ink, hatch, leafPts, leaf, petal, fern, inside, n1 } from './kuas.js';

/** Kanvas kecil dengan titik (0,0) di tengah. k = piksel per satuan panggung. */
export function sprite(w, h, k, lukis, ox = w / 2, oy = h / 2) {
  const c = document.createElement('canvas'); c.width = Math.max(2, Math.ceil(w * k)); c.height = Math.max(2, Math.ceil(h * k));
  const g = c.getContext('2d'); g.scale(k, k); g.translate(ox, oy); lukis(g);
  return { c, w, h, ox, oy };
}
export function taruh(g, s, x, y, rot = 0, sx = 1, sy = sx, a = 1) {
  g.save(); g.translate(x, y); if (rot) g.rotate(rot); if (sx !== 1 || sy !== 1) g.scale(sx, sy); if (a !== 1) g.globalAlpha *= a;
  g.drawImage(s.c, -s.ox, -s.oy, s.w, s.h); g.restore();
}

const kilap = (g, x, y, rx, ry, rot = -0.6, a = 0.75) => { g.save(); g.translate(x, y); g.rotate(rot); g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.fillStyle = `rgba(255,252,240,${a})`; g.fill(); g.restore(); };
const bulat = (g, x, y, r, col, dark, o = {}) => { const p = ell(x, y, r, r * (o.gepeng ?? 1), 0, 26); wash(g, p, col, { a: 0.97, blobs: 3, dark, da: 0.45, light: o.light ?? '#fff3dc', la: 0.42, edge: 0.4, rough: 0.7, shade: [0.35, 1, 0.5, dark], seed: o.seed ?? 3 }); ink(g, p, { closed: true, w: o.w ?? 1.35, wob: 0.35, seed: o.seed ?? 3 }); return p; };
const daunKecil = (g, x, y, a, len, col = '#6fae66') => leaf(g, x, y, a, len, len * 0.46, col, { veins: 3, w: 1, wash: { dark: '#2c7a5c', edge: 0.35 } });

// (0,0) = tengah buah, tangkai di atas kira-kira (0,-20)
export const BUAH = {
  pisang: { nama: 'pisang', suara: 0, r: 23, lukis(g) {
    const satu = (rot, col, seed) => {
      const sp = curve([[0, -19], [-3, -8], [-1, 5], [7, 16], [13, 19]].map(p => [p[0] * 1, p[1]]), false, 7);
      const p = xf(tube(sp, [4.5, 9, 11, 9.5, 3.5]), 0, -19, rot).map(q => [q[0], q[1] + 19 - 0]);
      wash(g, p, col, { a: 0.97, blobs: 2, dark: '#c98a22', da: 0.4, light: '#fff6cf', la: 0.5, edge: 0.4, rough: 0.5, seed, shade: [0.8, 0.6, 0.4, '#b8781c'] }); ink(g, p, { closed: true, w: 1.3, wob: 0.3, seed });
      const m = xf(sp.map(q => [q[0] + 1.6, q[1]]), 0, -19, rot).map(q => [q[0], q[1] + 19]); ink(g, m.slice(5, -5), { w: 0.7, a: 0.55, col: '#7a5318' });
      const u = m[m.length - 1]; g.fillStyle = css('#4a3a22', 0.9); g.beginPath(); g.arc(u[0] - 1, u[1], 2, 0, TAU); g.fill();
    };
    satu(0.62, '#efc84a', 4); satu(0.2, '#f4d35e', 8); satu(-0.28, '#f6da70', 12);
    const m = blob([[-4, -25], [4, -25], [5.5, -17], [0, -13.5], [-5.5, -17]]); wash(g, m, '#9a8a4a', { a: 0.97, blobs: 1, dark: '#5a4a22', edge: 0.4 }); ink(g, m, { closed: true, w: 1.2 });
  } },
  rambutan: { nama: 'rambutan', suara: 0, r: 22, lukis(g) {
    const r = RNG(12); g.lineCap = 'round';
    for (let i = 0; i < 64; i++) { const a = i / 64 * TAU + r.g() * 0.08, l = r.r(6, 10.5), b = r.g() * 0.7, x = Math.cos(a) * 14, y = 2 + Math.sin(a) * 14; g.strokeStyle = css(i % 4 ? '#b93a30' : '#8f9a45', 0.95); g.lineWidth = r.r(1, 1.7); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.6, y + Math.sin(a) * l * 0.6, x + Math.cos(a + b) * l, y + Math.sin(a + b) * l); g.stroke(); }
    bulat(g, 0, 2, 15.5, '#d9493a', '#8a2430', { seed: 6, light: '#f9b9a0' });
    for (let i = 0; i < 30; i++) { const a = r.r(0, TAU), q = Math.sqrt(r()) * 12.5, x = Math.cos(a) * q, y = 2 + Math.sin(a) * q, b = a + r.g() * 0.8, l = r.r(4, 7); g.strokeStyle = css(i % 5 ? '#7e1f2a' : '#a9b25a', 0.85); g.lineWidth = r.r(0.8, 1.3); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(b) * l * 0.6, y + Math.sin(b) * l * 0.6 - 1, x + Math.cos(b + 0.5) * l, y + Math.sin(b + 0.5) * l); g.stroke(); }
    ink(g, [[0, -14], [0, -21]], { w: 2, col: '#5a4a2a' });
  } },
  manggis: { nama: 'manggis', suara: 0, r: 22, lukis(g) {
    bulat(g, 0, 3, 17.5, '#74405e', '#2f1530', { seed: 9, light: '#d9a0b4', gepeng: 0.95 }); kilap(g, -7, -1, 4.2, 2.2, -0.7, 0.55);
    for (const [a, l] of [[-2.75, 13], [-0.4, 13], [-2.0, 11], [-1.15, 11]]) { const p = petal(0, -11, a, l, 10.5, { k: 0.8, p: 0.6 }); wash(g, p, '#9dbb6e', { a: 0.98, blobs: 1, dark: '#4d7a3a', da: 0.5, edge: 0.4, rough: 0.4 }); ink(g, p, { closed: true, w: 1.15, wob: 0.25 }); }
    ink(g, [[0, -12], [0.5, -21]], { w: 2.6, col: '#5a4a2a' });
  } },
  duku: { nama: 'duku', suara: 0, r: 23, lukis(g) {
    ink(g, curve([[0, -22], [1, -12], [-1, 0], [1, 10]]), { w: 2, col: '#6a5530' });
    [[-9, -6, 8.6], [9, -4, 8.8], [-7, 9, 9], [8, 11, 8.4], [0, 1, 9.2]].forEach(([x, y, r], i) => { bulat(g, x, y, r, '#e8d49a', '#a8803e', { seed: 20 + i, light: '#fffbe6', w: 1.2 }); const q = RNG(i + 3); g.fillStyle = css('#8a6a34', 0.6); for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + q.g() * r * 0.6, y + q.g() * r * 0.6, 0.6, 0, TAU); g.fill(); } });
  } },
  jambu: { nama: 'jambu air', suara: 0, r: 22, lukis(g) {
    const p = blob([[0, -17], [6, -11], [11, 0], [17, 10], [13, 17], [5, 15.5], [0, 18], [-5, 15.5], [-13, 17], [-17, 10], [-11, 0], [-6, -11]], 5);
    wash(g, p, '#e2646b', { a: 0.97, blobs: 3, dark: '#a5283f', da: 0.45, light: '#fbd5c8', la: 0.55, edge: 0.4, rough: 0.6, seed: 5, grad: ['#f6c9b4', 0, 0, 0, -18, 0.85] }); ink(g, p, { closed: true, w: 1.35, wob: 0.35 });
    ink(g, curve([[-7, 14.5], [-3, 12], [0, 13.5], [3, 12], [7, 14.5]]), { w: 1 }); for (const k of [-1, 0, 1]) ink(g, curve([[k * 3, -10], [k * 6.5, 0], [k * 8.5, 9]]), { w: 0.6, a: 0.45, col: '#8a2234' }); kilap(g, -6, 1, 2.2, 5, 0.35, 0.6);
    ink(g, [[0, -16], [0, -23]], { w: 2, col: '#5a4a2a' });
  } },
  mangga: { nama: 'mangga', suara: 0, r: 23, lukis(g) {
    const p = blob([[-2, -18], [9, -15], [17, -4], [15, 9], [6, 18], [-5, 19], [-14, 11], [-16, -2], [-11, -13]], 6);
    wash(g, p, '#eeb04a', { a: 0.97, blobs: 3, dark: '#c9702a', da: 0.35, light: '#fff0c0', la: 0.5, edge: 0.4, rough: 0.7, seed: 15, grad: ['#7fae52', 0, 2, 2, -19, 0.95], shade: [0.7, 0.5, 0.45, '#d2603a'] }); ink(g, p, { closed: true, w: 1.4, wob: 0.35 }); kilap(g, -7, -1, 2.4, 6, 0.35, 0.55);
    ink(g, [[-1, -17], [0, -24]], { w: 2.2, col: '#5a4a2a' }); daunKecil(g, 0, -20, -0.25, 17);
  } },
  durian: { nama: 'durian', suara: 0, r: 30, lukis(g) {
    const pts = [], N = 30; for (let i = 0; i < N * 2; i++) { const a = i / (N * 2) * TAU - TAU / 4, d = i % 2 ? 0 : 5.5; pts.push([Math.cos(a) * (22 + d), 3 + Math.sin(a) * (26 + d)]); }
    wash(g, pts, '#b9b154', { a: 0.98, blobs: 4, dark: '#5f6a2c', da: 0.5, light: '#f1edb0', la: 0.45, edge: 0.35, rough: 0.4, seed: 31, shade: [0.5, 0.9, 0.5, '#4f5a26'] }); ink(g, pts, { closed: true, w: 1.3, wob: 0.3 });
    const isi = ell(0, 3, 21, 25, 0, 30); for (let b = 0; b < 7; b++) for (let i = 0; i < 6; i++) { const x = -20 + i * 8 + (b % 2) * 4, y = -20 + b * 7.6; if (!inside(isi, x, y + 2)) continue; const q = [[x - 3.6, y + 3], [x, y - 3.6], [x + 3.6, y + 3]]; g.fillStyle = css('#e4dc92', 0.55); trace(g, q); g.fill(); ink(g, q, { w: 1, wob: 0.2, a: 0.85 }); }
    ink(g, [[0, -24], [-1, -34]], { w: 4.2, col: '#6a5a36', taper: false }); ink(g, [[0, -24], [-1, -34]], { w: 1 });
  } },
  bakso: { nama: 'semangkuk bakso', suara: 0, r: 25, lukis(g) {
    ink(g, curve([[-22, -6], [-10, -26], [0, -34], [10, -26], [22, -6]]), { w: 1.2, col: '#8a6b43' });                    // tali rotan penggantung
    for (const [x, y] of [[-9, -7], [1, -9], [10, -6]]) bulat(g, x, y, 6.2, '#b89a82', '#6a4a3a', { seed: 40 + x, light: '#eadccb', w: 1.1 });
    const m = blob([[-22, -5], [22, -5], [18, 8], [9, 16], [-9, 16], [-18, 8]], 6); wash(g, m, '#fbf6ea', { a: 0.99, blobs: 2, dark: '#c9bfae', da: 0.4, edge: 0.25, rough: 0.4 }); ink(g, m, { closed: true, w: 1.35, wob: 0.3 });
    const k = ell(0, -5, 22, 4.6, 0, 28); wash(g, k, '#e2c184', { a: 0.75, blobs: 1, dark: '#b8863a' }); ink(g, k, { closed: true, w: 1.1, wob: 0.25 });
    for (const [x, y] of [[-8, -6.5], [2, -7.5], [10, -6]]) { const e = ell(x, y, 5.6, 3.9, 0, 18); wash(g, e, '#b89a82', { a: 0.98, blobs: 1, dark: '#6a4a3a', da: 0.4, rough: 0.2 }); ink(g, e.slice(8, 19), { w: 1 }); }
    for (const [x, y, a] of [[-2, -4, 0.4], [6, -3, -0.5], [-13, -4, 0.9]]) leaf(g, x, y, a, 7, 3, '#6fae66', { veins: 0, w: 0.7 });
    ink(g, curve([[-19, 5], [-10, 8], [0, 9], [10, 8], [19, 5]]), { w: 1.6, col: '#c9563a' });                               // garis mangkuk + jago kecil
    const j = blob([[-5, 12], [-1, 9.5], [4, 9.8], [6, 7.6], [7, 10], [4, 13], [-2, 13.8]], 4); g.fillStyle = css('#c9563a', 0.95); trace(g, j); g.fill(); ink(g, curve([[-5, 12], [-8.5, 9], [-8, 7]]), { w: 1.8, col: '#1e3442' });
  } },
};

// ── daun catatan (temuan dari unit yang tuntas) ──
export const daunCatatan = g => { const p = leaf(g, 0, -20, Math.PI / 2, 42, 30, '#d9e2a6', { veins: 0, w: 1.3, wash: { dark: '#a9b35a', la: 0.6 } }); ink(g, [[0, -20], [0, -28]], { w: 1.8, col: '#5a4a2a' }); for (let i = 0; i < 4; i++) ink(g, curve([[-8 + i, -6 + i * 6], [-3, -7 + i * 6], [2, -5 + i * 6], [8 - i, -6 + i * 6]]), { w: 0.9, a: 0.7, col: '#3a5a4a' }); return p; };

// ── payung daun talas (Ngunguk datang dari jauh) ──
export const payung = g => {
  ink(g, curve([[0, 4], [3, 24], [0, 46]]), { w: 3.4, col: '#5f8f4c', taper: false }); ink(g, curve([[1.6, 4], [4.6, 24], [1.6, 46]]), { w: 0.9 });
  const p = blob([[0, -30], [22, -26], [42, -12], [54, 8], [36, 5], [20, 12], [0, 6], [-20, 12], [-36, 5], [-54, 8], [-42, -12], [-22, -26]], 6);
  wash(g, p, '#79b266', { a: 0.97, blobs: 5, dark: '#2c7a5c', da: 0.45, light: '#e2f0b8', la: 0.45, edge: 0.4, rough: 1, seed: 3, shade: [0, 1, 0.4, '#1f6a5a'] }); ink(g, p, { closed: true, w: 1.6 });
  for (const [x, y] of [[-54, 8], [-36, 5], [-20, 12], [0, 6], [20, 12], [36, 5], [54, 8]]) ink(g, curve([[0, -28], [x * 0.5, lerp(-28, y, 0.42)], [x * 0.96, y * 0.94]]), { w: 0.95, a: 0.75, col: '#1f5a48' });
};

// ── sulur: garis tinta-hijau yang bisa berayun; digambar tiap bingkai (murah) ──
export function sulur(g, x0, y0, x1, y1, lengkung, tebal = 2.6) {
  const mx = (x0 + x1) / 2 + lengkung, my = (y0 + y1) / 2;
  g.lineCap = 'round'; g.strokeStyle = 'rgba(247,245,232,.55)'; g.lineWidth = tebal + 2.6; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx, my, x1, y1); g.stroke();
  g.strokeStyle = '#4d7a4a'; g.lineWidth = tebal; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx, my, x1, y1); g.stroke();
  g.strokeStyle = 'rgba(30,52,66,.55)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x0 + tebal * 0.5, y0); g.quadraticCurveTo(mx + tebal * 0.5, my, x1 + tebal * 0.4, y1); g.stroke();
}
export const helai = (seed, len = 26, col) => g => { leaf(g, 0, 0, 0, len, len * 0.44, col ?? ['#6fae66', '#8cc27a', '#4f9a78'][seed % 3], { veins: 4, seed, bend: 0.12, w: 1.05, wash: { dark: '#1f6a5a', edge: 0.35 } }); };

// ── tajuk di tepi atas: dedaunan yang menutupi pangkal sulur ──
export function tajuk(g, W) {
  const r = RNG(41), cols = ['#4f9a78', '#6fae66', '#8cc27a', '#2f8478', '#a9cf86'];
  g.save(); const lg = g.createLinearGradient(0, 0, 0, 44); lg.addColorStop(0, 'rgba(23,82,78,.5)'); lg.addColorStop(1, 'rgba(23,82,78,0)'); g.fillStyle = lg; g.fillRect(0, 0, W, 44); g.restore();
  for (let baris = 0; baris < 2; baris++) for (let x = -20; x < W + 20; x += 19) {
    const tepi = Math.abs(x / W - 0.5) * 2, y = -13 + baris * 3 + tepi * tepi * 13 + r.g() * 4, n = 2 + (r() < 0.5 ? 1 : 0);
    for (let i = 0; i < n; i++) leaf(g, x + r.g() * 8, y, Math.PI / 2 + (i - (n - 1) / 2) * 0.75 + r.g() * 0.35, r.r(24, 36) + tepi * 9, r.r(12, 17), cols[(baris * 2 + Math.floor(r() * 3)) % 5], { veins: baris ? 4 : 0, ink: true, a: 0.96, bend: r.g() * 0.15, w: 1.05, seed: Math.round(x * 3 + i + baris * 77 + 200), wash: { dark: '#17524e', da: 0.45, edge: 0.35 } });
  }
}

// ── tanah berlumut di bawah; T = tinggi tanah, y=0 di garis tanah ──
export function tanah(g, W, T) {
  const r = RNG(8), atas = []; for (let x = -12; x <= W + 12; x += 12) atas.push([x, -5 + n1(x * 0.013, 4) * 5 + n1(x * 0.05, 9) * 2]);
  const p = atas.concat([[W + 14, T + 14], [-14, T + 14]]);
  g.save(); g.shadowColor = 'rgba(244,241,226,.9)'; g.shadowBlur = 16; g.fillStyle = '#7fae6c'; trace(g, p); g.fill(); g.restore();
  wash(g, p, '#86b574', { a: 1, raw: true, blobs: 9, dark: '#2c7a5c', da: 0.36, light: '#dcebae', la: 0.42, edge: 0.2, seed: 5, grad: ['#17524e', 0, 14, 0, T, 0.62] });
  for (let i = 0; i < W / 7; i++) { const x = r.r(-6, W + 6), y = r.r(4, T * 0.9), s = r.r(4, 9); stain(g, x, y, s * 2.1, s, r.pick(['#a9cf86', '#5c9c68', '#cfe0a0', '#3d8a6c']), 0.5); }
  for (let i = 0; i < W / 9; i++) { const x = r.r(0, W), y = r.r(8, T * 0.8), n = 3; for (let k = 0; k < n; k++) ink(g, curve([[x + k * 3, y], [x + k * 3 + r.g() * 2, y - 4], [x + k * 3 + r.g() * 5, y - r.r(6, 10)]]), { w: 0.85, a: 0.5, col: '#1f5a48' }); }
  // rumpun rumput pendek di garis tanah
  for (let x = -4; x < W + 6; x += r.r(5, 10)) { const y0 = -4 + n1(x * 0.013, 4) * 5 + n1(x * 0.05, 9) * 2, h = r.r(5, 12), a = -Math.PI / 2 + r.g() * 0.5; ink(g, curve([[x, y0 + 3], [x + Math.cos(a) * h * 0.5, y0 - h * 0.5], [x + Math.cos(a + r.g() * 0.4) * h, y0 - h]]), { w: 1.5, a: 0.9, col: r.pick(['#5c9c68', '#2f7a5c', '#8cc27a']) }); }
  ink(g, atas, { w: 1.1, a: 0.45 });
  // jamur dan batu kecil
  const jamur = (x, y, s) => { const b = tube(curve([[x, y], [x + 0.6 * s, y - 5 * s], [x, y - 10 * s]]), [4 * s, 3.2 * s, 3 * s]); wash(g, b, '#f4ecd8', { a: 1, blobs: 1, dark: '#b9a37c', rough: 0.3 }); ink(g, b, { closed: true, w: 1 }); const t = blob([[x - 8 * s, y - 9 * s], [x - 5 * s, y - 14.5 * s], [x, y - 16.5 * s], [x + 5.5 * s, y - 14 * s], [x + 8 * s, y - 9 * s], [x, y - 7.6 * s]], 5); wash(g, t, '#d98a5a', { a: 1, blobs: 2, dark: '#a5482a', da: 0.45, light: '#fbe2c2', rough: 0.4 }); ink(g, t, { closed: true, w: 1.15 }); };
  jamur(W * 0.13, 15, 1); jamur(W * 0.13 + 13, 20, 0.7); jamur(W * 0.71, 11, 0.62);
  for (const [x, y, s] of [[W * 0.31, 30, 1], [W * 0.58, 22, 0.8]]) { const b = blob([[x - 13 * s, y + 5 * s], [x - 9 * s, y - 4 * s], [x + 2 * s, y - 7 * s], [x + 12 * s, y - 2 * s], [x + 13 * s, y + 6 * s]], 5); wash(g, b, '#c3cbbb', { a: 1, blobs: 2, dark: '#5f7f7a', da: 0.45, rough: 0.6 }); ink(g, b, { closed: true, w: 1.1 }); hatch(g, b, { ang: -0.9, gap: 3.2, a: 0.35 }); }
}
// pakis gelap di sudut depan
export function pakis(g, W, H) {
  const isi = [[-6, H + 8, -1.12, 104, 0.4], [30, H + 12, -0.86, 92, 0.42], [-8, H - 26, -0.62, 80, 0.5], [W + 6, H + 8, -2.02, 98, -0.4], [W - 28, H + 12, -2.3, 84, -0.42]];
  isi.forEach(([x, y, a, len, curl], i) => fern(g, x, y, a, len, i % 2 ? '#1f6a62' : '#17524e', { curl, n: 18, w: len * 0.25, ink: false, a: 0.92, stem: '#0f3a38' }));
}

// ── keranjang anyaman: belakang (mulut) dan depan (badan), supaya buah bisa masuk di antaranya ──
const RK = 40;
export const keranjangBelakang = g => { const m = ell(0, -22, RK, 9.5, 0, 36); wash(g, m, '#8a6238', { a: 1, blobs: 2, dark: '#3f2a16', da: 0.6, edge: 0.4 }); ink(g, m, { closed: true, w: 1.4 }); ink(g, curve([[-RK + 3, -23], [-26, -52], [0, -62], [26, -52], [RK - 3, -23]]), { w: 4.4, col: '#a9773f', taper: false, wob: 0.8 }); ink(g, curve([[-RK + 1, -23], [-27.6, -53], [0, -64], [27.6, -53], [RK - 1, -23]]), { w: 1.1 }); };
export const keranjangDepan = g => {
  const p = []; for (let i = 0; i <= 18; i++) { const a = Math.PI - i / 18 * Math.PI; p.push([Math.cos(a) * RK, -22 + Math.sin(a) * 9.5]); }
  const q = p.concat(curve([[RK, -22], [35, 4], [26, 21], [0, 26], [-26, 21], [-35, 4], [-RK, -22]], false, 6));
  wash(g, q, '#cf9f5c', { a: 1, blobs: 4, dark: '#8a5a2a', da: 0.42, light: '#f6e0ac', la: 0.5, edge: 0.35, rough: 0.6, seed: 9, shade: [0.4, 1, 0.4, '#7a4a22'] });
  g.save(); trace(g, q); g.clip();
  for (let b = 0; b < 6; b++) for (let i = -7; i <= 7; i++) { const y = -14 + b * 7.4, x = i * 7.6 + (b % 2) * 3.8, lebar = 1 - b * 0.055, cx = x * lebar, lk = 9.5 * Math.sqrt(Math.max(0, 1 - (cx / RK) ** 2)); const s = ell(cx, y + lk - 3, 3.7, 2.7, 0, 14); g.fillStyle = css((i + b) % 2 ? '#e2bb7c' : '#b98546', 0.75); trace(g, s); g.fill(); ink(g, s, { closed: true, w: 0.7, a: 0.55, wob: 0.2, col: '#4a321a' }); }
  g.restore(); ink(g, q, { closed: true, w: 1.5 });
  const bibir = []; for (let i = 0; i <= 18; i++) { const a = Math.PI - i / 18 * Math.PI; bibir.push([Math.cos(a) * (RK + 1), -21.5 + Math.sin(a) * 10]); } ink(g, bibir, { w: 4.6, col: '#a9773f', taper: false, wob: 0.4 }); ink(g, bibir.map(p => [p[0], p[1] + 2.4]), { w: 1 }); ink(g, bibir.map(p => [p[0], p[1] - 2.4]), { w: 0.9, a: 0.7 });
};

// ── tunas: biji yang dijatuhkan beo; u = 0..1 tumbuh ──
export const tunas = seed => g => { const r = RNG(seed * 7 + 3), c = r.g() * 4; ink(g, curve([[0, 2], [c * 0.4, -9], [c, -20]]), { w: 2.4, col: '#5f8f4c', taper: false }); leaf(g, c, -19, -0.55, 17, 9, '#9ccf74', { veins: 2, w: 1, seed }); leaf(g, c, -19, Math.PI + 0.5, 15, 8.5, '#7fbb66', { veins: 2, w: 1, seed: seed + 4 }); leaf(g, c, -20, -1.5, 11, 6, '#c3e08e', { veins: 0, w: 0.9, seed: seed + 8 }); };

// ── sayap beo: melengkapi burung yang dipotong dari lukisan supaya bisa terbang ──
export const sayap = g => {
  const p = blob([[0, 0], [-14, -11], [-34, -24], [-58, -30], [-55, -23], [-62, -19], [-52, -14], [-55, -8], [-43, -6], [-44, 0], [-30, 2], [-16, 8]], 5);
  wash(g, p, '#5f7488', { a: 0.98, blobs: 4, dark: '#24384a', da: 0.5, light: '#9db4c4', la: 0.4, edge: 0.35, rough: 0.6, seed: 4 }); ink(g, p, { closed: true, w: 1.4 });
  const putih = blob([[-34, -17], [-46, -21], [-50, -15], [-40, -9]], 5); wash(g, putih, '#eef2ec', { a: 0.95, blobs: 0, edge: 0.1 });
  for (const [a, b] of [[[-10, -5], [-54, -27]], [[-10, -3], [-57, -19]], [[-10, 0], [-51, -10]], [[-10, 3], [-41, -2]]]) ink(g, curve([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 2], b]), { w: 1, a: 0.85 });
};
export const biji = g => bulat(g, 0, 0, 4, '#8a5a3a', '#3f2416', { w: 1 });
export const notBalok = g => { g.fillStyle = css('#17524e'); g.beginPath(); g.ellipse(-3, 6, 4.6, 3.4, -0.35, 0, TAU); g.fill(); ink(g, [[1, 5], [1.4, -9]], { w: 1.9, col: '#17524e', taper: false }); ink(g, curve([[1.4, -9], [6, -6], [7, 0]]), { w: 2, col: '#17524e' }); };
