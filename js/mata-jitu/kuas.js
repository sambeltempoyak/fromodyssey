// kuas.js — kuas cat air + tinta, disalin dari js/rimba-geo.js (fromodyssey) yang menggambar ulang lukisan Multispesies,
// supaya buah, sulur, lumut, dan keranjang di permainan ini satu tangan dengan lukisannya. Di aplikasi cukup satu berkas untuk keduanya.
const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth01 = t => t * t * (3 - 2 * t);
const INK = '#1e3442', INK2 = '#2d4b5c', PAPER = '#f1f1ea';
let _seed = 1;
function RNG(seed) {
  let a = (seed * 2654435761) >>> 0 || 1;
  const f = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  f.r = (a, b) => a + (b - a) * f();
  f.g = () => (f() + f() + f() - 1.5) / 1.5;      // kira-kira gauss, -1..1
  f.pick = arr => arr[Math.floor(f() * arr.length)];
  return f;
}
function h2(x, y, s) { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
function vnoise(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = smooth01(x - xi), fy = smooth01(y - yi);
  const a = h2(xi, yi, s), b = h2(xi + 1, yi, s), c = h2(xi, yi + 1, s), d = h2(xi + 1, yi + 1, s);
  return lerp(lerp(a, b, fx), lerp(c, d, fx), fy);
}
function fbm(x, y, s = 0, oct = 4) { let v = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < oct; i++) { v += a * vnoise(x * f, y * f, s + i * 17); n += a; a *= 0.5; f *= 2; } return v / n; }
function hex(c) { if (Array.isArray(c)) return c; c = c.replace('#', ''); if (c.length === 3) c = c.replace(/./g, m => m + m); const n = parseInt(c, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function mix(c1, c2, t) { const a = hex(c1), b = hex(c2); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
function css(c, a = 1) { const v = hex(c); return `rgba(${v[0] | 0},${v[1] | 0},${v[2] | 0},${a})`; }
function P(s) { return s.trim().split(/\s*,\s*/).map(q => q.trim().split(/\s+/).map(Number)); }
function cr(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
          0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)];
}
function curve(pts, closed = false, seg = 7) {
  if (typeof pts === 'string') pts = P(pts);
  const n = pts.length, out = [];
  if (n < 3) return pts.slice();
  const get = i => closed ? pts[(i % n + n) % n] : pts[clamp(i, 0, n - 1)];
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) for (let j = 0; j < seg; j++) out.push(cr(get(i - 1), get(i), get(i + 1), get(i + 2), j / seg));
  if (!closed) out.push(pts[n - 1].slice());
  return out;
}
function ell(cx, cy, rx, ry, rot = 0, n = 30) { const o = [], c = Math.cos(rot), s = Math.sin(rot); for (let i = 0; i < n; i++) { const a = i / n * TAU, x = Math.cos(a) * rx, y = Math.sin(a) * ry; o.push([cx + x * c - y * s, cy + x * s + y * c]); } return o; }
function bbox(pts) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of pts) { if (p[0] < a) a = p[0]; if (p[1] < b) b = p[1]; if (p[0] > c) c = p[0]; if (p[1] > d) d = p[1]; } return [a, b, c, d]; }
function inside(pts, x, y) { let k = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) k = !k; } return k; }
function rough(pts, amp = 1.2, seed = 1, freq = 0.07) {
  const n = pts.length, o = [];
  for (let i = 0; i < n; i++) {
    const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n], p = pts[i];
    let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    const d = (fbm(p[0] * freq, p[1] * freq, seed, 3) - 0.5) * 2 * amp;
    o.push([p[0] + nx * d, p[1] + ny * d]);
  }
  return o;
}
function tube(spine, w, close = true) {
  const n = spine.length, L = [], R = [];
  const wf = typeof w === 'function' ? w : (Array.isArray(w) ? t => { const x = t * (w.length - 1), i = Math.min(w.length - 2, Math.floor(x)); return lerp(w[i], w[i + 1], x - i); } : () => w);
  for (let i = 0; i < n; i++) {
    const a = spine[Math.max(0, i - 1)], b = spine[Math.min(n - 1, i + 1)];
    let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    const h = wf(i / (n - 1)) / 2;
    L.push([spine[i][0] + nx * h, spine[i][1] + ny * h]); R.push([spine[i][0] - nx * h, spine[i][1] - ny * h]);
  }
  return close ? L.concat(R.reverse()) : { L, R };
}
function along(pts, t) { const x = clamp(t) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(x)), f = x - i; return [lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f), Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0])]; }
function xf(pts, ox, oy, rot = 0, sx = 1, sy = sx) { const c = Math.cos(rot), s = Math.sin(rot); return pts.map(p => { const x = p[0] * sx, y = p[1] * sy; return [ox + x * c - y * s, oy + x * s + y * c]; }); }
function trace(g, pts, closed = true) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); if (closed) g.closePath(); }
function wash(g, pts, col, o = {}) {
  const seed = o.seed ?? (_seed += 7);
  const p = o.raw ? pts : rough(pts, o.rough ?? 1.3, seed);
  const r = RNG(seed), [x0, y0, x1, y1] = bbox(p), bw = x1 - x0, bh = y1 - y0, sz = Math.max(bw, bh);
  g.save();
  trace(g, p); g.globalAlpha = o.a ?? 0.86; g.fillStyle = css(col); g.fill();
  g.clip();
  if (o.grad) {           // [warna, x0,y0,x1,y1, alpha]
    const [c2, gx0, gy0, gx1, gy1, ga] = o.grad, lg = g.createLinearGradient(gx0, gy0, gx1, gy1);
    lg.addColorStop(0, css(c2, 0)); lg.addColorStop(1, css(c2, ga ?? 0.8)); g.globalAlpha = 1; g.fillStyle = lg; g.fillRect(x0, y0, bw, bh);
  }
  const nb = o.blobs ?? 4, dk = o.dark ?? mix(col, '#1c5d78', 0.35), lt = o.light ?? PAPER;
  for (let i = 0; i < nb; i++) {
    const cx = r.r(x0, x1), cy = r.r(y0, y1), rad = sz * r.r(0.18, 0.5), light = i % 2 === 0;
    const rg = g.createRadialGradient(cx, cy, 0, cx, cy, rad);
    rg.addColorStop(0, css(light ? lt : dk, light ? (o.la ?? 0.34) : (o.da ?? 0.26))); rg.addColorStop(1, css(light ? lt : dk, 0));
    g.globalAlpha = 1; g.fillStyle = rg; g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  }
  if (o.shade) {          // [dx,dy,kuat,warna?] : bayangan di sisi (dx,dy)
    const [dx, dy, k, sc] = o.shade, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const lg = g.createLinearGradient(cx - dx * bw * 0.5, cy - dy * bh * 0.5, cx + dx * bw * 0.5, cy + dy * bh * 0.5);
    lg.addColorStop(0.35, css(sc ?? dk, 0)); lg.addColorStop(1, css(sc ?? dk, k)); g.globalAlpha = 1; g.fillStyle = lg; g.fillRect(x0, y0, bw, bh);
  }
  const e = o.edge ?? 0.3;
  if (e > 0) { trace(g, p); g.globalAlpha = e; g.strokeStyle = css(o.edgeCol ?? mix(col, '#1c5068', 0.45)); g.lineWidth = o.ew ?? 3.2; g.lineJoin = 'round'; g.stroke(); }
  g.restore();
  return p;
}
function stain(g, x, y, rx, ry, col, a = 0.5, rot = 0) {
  g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(1, ry / rx);
  const rg = g.createRadialGradient(0, 0, 0, 0, 0, rx); rg.addColorStop(0, css(col, a)); rg.addColorStop(0.55, css(col, a * 0.55)); rg.addColorStop(1, css(col, 0));
  g.fillStyle = rg; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore();
}
function ink(g, pts, o = {}) {
  if (typeof pts === 'string') pts = curve(pts, !!o.closed);
  const w = o.w ?? 1.25, seed = o.seed ?? (_seed += 3), wob = o.wob ?? 0.55, n = pts.length;
  if (n < 2) return;
  g.save(); g.strokeStyle = css(o.col ?? INK, o.a ?? 0.92); g.lineCap = 'round'; g.lineJoin = 'round';
  const q = pts.map((p, i) => [p[0] + n1(i * 0.31 + seed, seed) * wob, p[1] + n1(i * 0.29 + seed * 1.7, seed + 5) * wob]);
  if (o.closed) q.push(q[0]);
  const m = q.length, step = 3;
  for (let i = 0; i < m - 1; i += step) {
    const t = i / (m - 1), tp = o.taper === false || o.closed ? 1 : Math.min(1, 0.35 + Math.min(t, 1 - t) * 6);
    g.lineWidth = Math.max(0.35, w * tp * (0.72 + 0.5 * vnoise(i * 0.09, seed * 0.37, seed)));
    g.beginPath(); g.moveTo(q[i][0], q[i][1]); for (let j = i + 1; j <= Math.min(m - 1, i + step); j++) g.lineTo(q[j][0], q[j][1]); g.stroke();
  }
  g.restore();
}
function hatch(g, pts, o = {}) {
  const ang = o.ang ?? -0.9, gap = o.gap ?? 4, r = RNG(o.seed ?? (_seed += 5)), [x0, y0, x1, y1] = bbox(pts);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2 + 2, c = Math.cos(ang), s = Math.sin(ang);
  g.save(); trace(g, pts); g.clip(); g.strokeStyle = css(o.col ?? INK2, o.a ?? 0.7); g.lineCap = 'round';
  for (let d = -R; d <= R; d += gap * r.r(0.75, 1.25)) {
    const ox = cx - s * d, oy = cy + c * d, a = r.r(-R, -R * 0.6), b = r.r(R * 0.6, R), j = r.r(-0.04, 0.04);
    g.lineWidth = (o.w ?? 1) * r.r(0.6, 1.3);
    g.beginPath(); g.moveTo(ox + c * a, oy + s * a); g.lineTo(ox + Math.cos(ang + j) * b, oy + Math.sin(ang + j) * b); g.stroke();
  }
  g.restore();
}
function furEdge(g, pts, o = {}) {
  const r = RNG(o.seed ?? (_seed += 9)), n = pts.length, len = o.len ?? 8, every = o.every ?? 1;
  g.save(); g.strokeStyle = css(o.col ?? INK, o.a ?? 0.85); g.lineCap = 'round';
  for (let i = 0; i < n; i += every) {
    const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n], p = pts[i]; let nx = (b[1] - a[1]), ny = -(b[0] - a[0]); const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    const sgn = o.inward ? -1 : 1, ang = Math.atan2(ny * sgn, nx * sgn) + (o.bias ?? 0) + r.g() * 0.5, L = len * r.r(0.4, 1.3), sx = p[0] - nx * sgn * L * 0.35, sy = p[1] - ny * sgn * L * 0.35;
    g.lineWidth = (o.w ?? 0.9) * r.r(0.6, 1.3);
    g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + Math.cos(ang) * L, sy + Math.sin(ang) * L); g.stroke();
  }
  g.restore();
}
function leafPts(x, y, ang, len, wid, bend = 0, n = 10) {
  const L = [], R = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, w = wid * 0.5 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.9), cx = t * len, cy = bend * len * t * t;
    L.push([cx, cy - w]); R.push([cx, cy + w]);
  }
  return xf(L.concat(R.reverse()), x, y, ang);
}
function leaf(g, x, y, ang, len, wid, col, o = {}) {
  const bend = o.bend ?? 0, p = leafPts(x, y, ang, len, wid, bend);
  wash(g, p, col, { rough: 0.6, blobs: 2, edge: 0.25, a: o.a ?? 0.85, seed: o.seed, ...o.wash });
  if (o.ink !== false) {
    ink(g, p, { closed: true, w: o.w ?? 1.05, seed: o.seed });
    const mid = []; for (let i = 0; i <= 8; i++) { const t = i / 8; mid.push([t * len, bend * len * t * t]); }
    ink(g, xf(mid, x, y, ang), { w: 0.9 });
    const nv = o.veins ?? Math.max(0, Math.round(len / 9));
    for (let i = 1; i <= nv; i++) {
      const t = i / (nv + 1) * 0.86 + 0.06, w = wid * 0.5 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.9) * 0.82, cx = t * len, cy = bend * len * t * t;
      for (const s of [-1, 1]) ink(g, xf([[cx, cy], [cx + len * 0.05, cy + s * w * 0.6], [cx + len * 0.1, cy + s * w]], x, y, ang), { w: 0.65, a: 0.8 });
    }
  }
  return p;
}
function scallop(cx, cy, rx, ry, o = {}) {
  const r = RNG(o.seed ?? 3), n = o.n ?? 11, pts = [];
  for (let i = 0; i < n * 9; i++) {
    const a = i / (n * 9) * TAU, k = Math.abs(Math.sin(a * n / 2 + (o.ph ?? 0))), m = 1 + (o.depth ?? 0.13) * (k - 0.5) + (fbm(Math.cos(a) * 1.5 + 5, Math.sin(a) * 1.5 + 5, o.seed ?? 3) - 0.5) * (o.wild ?? 0.35);
    pts.push([cx + Math.cos(a) * rx * m, cy + Math.sin(a) * ry * m]);
  }
  return o.rot ? rotAbout(pts, cx, cy, o.rot) : pts;
}
function petal(x, y, ang, len, wid, o = {}) { const n = 14, L = [], R = []; for (let i = 0; i <= n; i++) { const t = i / n, w = wid * 0.5 * Math.pow(Math.sin(Math.PI * Math.pow(t, o.k ?? 0.6)), o.p ?? 0.7); L.push([t * len, -w]); R.push([t * len, w]); } return xf(L.concat(R.reverse()), x, y, ang); }
function fern(g, x, y, ang, len, col, o = {}) {
  const sp = [], n = o.n ?? 16, curl = o.curl ?? 0.5; for (let i = 0; i <= n; i++) { const t = i / n, a = ang + curl * t * t; sp.push([x + Math.cos(ang + curl * t * 0.5) * len * t, y + Math.sin(ang + curl * t * 0.5) * len * t]); }
  for (let i = 1; i < n; i++) { const t = i / n, a = Math.atan2(sp[i + 1][1] - sp[i - 1][1], sp[i + 1][0] - sp[i - 1][0]), L = (o.w ?? len * 0.22) * Math.sin(Math.PI * (0.12 + 0.88 * t) ** 0.7) * (1 - t * 0.4);
    for (const s of [-1, 1]) { const p = leafPts(sp[i][0], sp[i][1], a + s * 1.15, L, L * 0.34, 0, 5); g.save(); trace(g, p); g.fillStyle = css(col, o.a ?? 0.85); g.fill(); g.restore(); if (o.ink !== false) ink(g, p, { closed: true, w: 0.6, a: 0.7 }); } }
  ink(g, sp, { w: 1, col: o.stem ?? INK2 });
}
const n1 = (x, s = 0) => vnoise(x, 0.5, s) * 2 - 1;            // derau 1D, -1..1
const blob = (pts, seg = 7) => curve(pts, true, seg);
const TEAL2 = '#1d6f7a';
export { TAU, clamp, lerp, smooth01, RNG, vnoise, fbm, n1, hex, mix, css, INK, INK2, PAPER, P, curve, blob, ell, bbox, inside, rough, tube, along, xf, trace, wash, stain, ink, hatch, furEdge, leafPts, leaf, scallop, petal, fern };
