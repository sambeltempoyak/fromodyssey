// geo.js — "geometry nodes" for Ngunguk & Cegu.
// A character is a graph of named nodes (pivots for animation). Each node holds parts, and every part is a
// tiny recipe: a primitive + a handful of numbers (an ellipsoid, a fabric patch laid on another part, an
// embroidered stroke, a tube along a curve, a ring around a body). Nothing is downloaded: the mesh is
// evaluated from these equations in the browser in a few milliseconds, at the detail level you ask for.
//
//   import { buildGraph } from './geo.js';
//   const model = buildGraph(NGUNGUK, { quality: 0.7 });   // quality 0.35 … 1.5 (triangle density)
//   model.nodes  -> [{ name, parent, pivot:[x,y,z], hidden, mesh:{ pos, nrm, col, idx } }]
//   model.tris   -> triangle count
//
// Axes: +y up, +z toward the viewer, floor at y = 0. L/R in names = the viewer's left/right.
// Part types (all numbers in plush units, the plush is ~1.6–1.8 tall):
//   ellip  { c, r, rot|face, deform:[[name,...args]], color|bands, gloss, lat }
//   patch  { on, dir, up, at, outline, rings, segs, off, puff, wave, back, veins, color, gloss }
//   stroke { on, dir, up, at, pts:[[u,v]], r, off, taper, k }
//   tube   { pts:[[x,y,z]], r:[r0,r1]|fn, k, seg, cap:[a,b], flat, up, closed, color }
//   arc    { on, o, axis:'x'|'y'|'z', a0, a1, n, out, r, closed }   (a tube that hugs a surface)
//   stud   { on, dir, at, r, off, gloss }                          (small ellipsoid sitting on a surface)

/* ---------------- tiny vector / matrix helpers (also used by gl.js) ---------------- */
export const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  had: (a, b) => [a[0] * b[0], a[1] * b[1], a[2] * b[2]],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: a => Math.hypot(a[0], a[1], a[2]),
  nrm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
};
const D2R = Math.PI / 180;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// 3x3 rotation, row-major [[...],[...],[...]], applied as M·v. Euler in degrees, R = Rx·Ry·Rz.
export function euler(rx = 0, ry = 0, rz = 0) {
  const [a, b, c] = [rx * D2R, ry * D2R, rz * D2R];
  const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
  return [[cb * cc, -cb * sc, sb], [ca * sc + sa * sb * cc, ca * cc - sa * sb * sc, -sa * cb], [sa * sc - ca * sb * cc, sa * cc + ca * sb * sc, ca * cb]];
}
const mv = (M, v) => [M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2], M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2], M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2]];
const mtv = (M, v) => [M[0][0] * v[0] + M[1][0] * v[1] + M[2][0] * v[2], M[0][1] * v[0] + M[1][1] * v[1] + M[2][1] * v[2], M[0][2] * v[0] + M[1][2] * v[1] + M[2][2] * v[2]];
function faceTo(n) {               // rotation taking +z onto n
  n = V.nrm(n); const z = [0, 0, 1], ax = V.cross(z, n), s = V.len(ax), c = V.dot(z, n);
  if (s < 1e-6) return c > 0 ? euler() : euler(0, 180, 0);
  const k = V.mul(ax, 1 / s), [x, y, w] = k, t = 1 - c;
  return [[t * x * x + c, t * x * y - s * w, t * x * w + s * y], [t * x * y + s * w, t * y * y + c, t * y * w - s * x], [t * x * w - s * y, t * y * w + s * x, t * w * w + c]];
}
export function hex(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }

/* ---------------- deform nodes: maps on a part's local coordinates (q = point − centre, r = radii) ---------------- */
export const DEFORM = {
  // fuller at the bottom (k1 linear, k2 quadratic), like a sitting plush
  pear: (q, r, k1 = 0.1, k2 = 0.1) => { const y = q[1] / r[1], f = 1 + k1 * -y + k2 * Math.max(-y, 0) ** 2; return [q[0] * f, q[1], q[2] * (1 + 0.6 * k1 * -y + k2 * Math.max(-y, 0) ** 2)]; },
  // rounder, softer bum at the back-bottom
  bum: (q, r, k = 0.1) => { const y = q[1] / r[1], b = clamp(-q[2] / r[2], 0, 1) * clamp(-y, 0, 1); return [q[0] * (1 + 0.06 * b), q[1] - 0.025 * b, q[2] - k * b ** 1.2]; },
  // lower crown → less forehead, more oval head
  crown: (q, r, k = 0.84) => [q[0], q[1] > 0 ? q[1] * k : q[1], q[2]],
  cheeks: (q, r, k = 0.09) => { const y = q[1] / r[1]; return [q[0] * (1 + k * clamp(-y, 0, 1) * clamp(1.3 + y, 0, 1)), q[1], q[2]]; },
  // superellipsoid remap: e > 2 squares the shape off (pillow), e < 2 pinches it
  boxy: (q, r, e = 2.6, ey = e) => {
    const s = [q[0] / r[0], q[1] / r[1], q[2] / r[2]], l = V.len(s) || 1, u = V.mul(s, 1 / l);
    const n = ((Math.abs(u[0]) ** e + Math.abs(u[2]) ** e) ** (ey / e) + Math.abs(u[1]) ** ey) ** (1 / ey);
    return V.mul(q, 1 / n);
  },
  // corgi-pillow taper: slimmer shoulders, deeper bottom
  pillow: (q, r) => { const y = q[1] / r[1]; return [q[0] * (1 - 0.045 * clamp(y, 0, 1) + 0.03 * clamp(-y, 0, 1)), q[1], q[2] * (1 + 0.1 * clamp(-y, 0, 1) - 0.06 * clamp(y, 0, 1))]; },
  floor: (q, r, y0) => [q[0], Math.max(q[1], y0), q[2]],
  // pointed tip toward +y (ears)
  cone: (q, r, k = 0.7, p = 1.4) => { const y = (q[1] / r[1] + 1) / 2, f = 1 - k * y ** p; return [q[0] * f, q[1], q[2] * (0.6 + 0.4 * f)]; },
  // bend forward (+z) toward the top
  bend: (q, r, k = 0.1) => { const y = q[1] / r[1]; return [q[0], q[1], q[2] + k * Math.max(y, 0) ** 2]; },
};

/* ---------------- part registry: every ellipsoid can be hit by rays (for patches, strokes, studs) ---------------- */
class Ellip {
  constructor(p) {
    this.c = p.c; this.r = p.r; this.R = p.face ? faceTo(p.face) : euler(...(p.rot || [0, 0, 0]));
    this.def = (p.deform || []).map(([n, ...a]) => q => DEFORM[n](q, this.r, ...a));
  }
  map(q) { for (const f of this.def) q = f(q); return q; }                // local (pre-rotation) deform
  toWorld(q) { return V.add(this.c, mv(this.R, this.map(q))); }
  // ray (world) → first hit on the undeformed ellipsoid; returns local point + local normal
  hit(o, d, inside = false) {
    const lo = mtv(this.R, V.sub(o, this.c)), ld = mtv(this.R, d), r = this.r;
    const O = [lo[0] / r[0], lo[1] / r[1], lo[2] / r[2]], Dd = [ld[0] / r[0], ld[1] / r[1], ld[2] / r[2]];
    const a = V.dot(Dd, Dd), b = 2 * V.dot(O, Dd), cc = V.dot(O, O) - 1, disc = b * b - 4 * a * cc;
    let u;
    if (disc >= 0) { const t = inside ? (-b + Math.sqrt(disc)) / (2 * a) : (-b - Math.sqrt(disc)) / (2 * a); u = V.add(O, V.mul(Dd, t)); }
    else { const t = -b / (2 * a); u = V.nrm(V.add(O, V.mul(Dd, t))); }   // missed: closest point, pushed onto the shell
    const q = V.had(u, r), n = V.nrm([q[0] / r[0] ** 2, q[1] / r[1] ** 2, q[2] / r[2] ** 2]);
    return { q, n };
  }
  // world point at local q offset along local normal n by h, then deformed
  place(q, n, h) { return this.toWorld(V.add(q, V.mul(n, h))); }
}

/* ---------------- mesh builder ---------------- */
class Mesh {
  constructor() { this.pos = []; this.col = []; this.idx = []; this.nrm = null; this.fix = []; }
  v(p, c, g = 0) { this.pos.push(p[0], p[1], p[2]); this.col.push(c[0], c[1], c[2], g); return this.pos.length / 3 - 1; }
  t(a, b, c) { this.idx.push(a, b, c); }
  // face-averaged normals; `out` (a point inside) flips the winding if most faces point inward
  normals(out) {
    const P = this.pos, N = new Float32Array(P.length), I = this.idx;
    let inward = 0;
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
      const e1 = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], e2 = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]];
      const f = V.cross(e1, e2);
      if (out) { const m = [(P[a] + P[b] + P[c]) / 3 - out[0], (P[a + 1] + P[b + 1] + P[c + 1]) / 3 - out[1], (P[a + 2] + P[b + 2] + P[c + 2]) / 3 - out[2]]; if (V.dot(f, m) < 0) inward++; }
      for (const k of [a, b, c]) { N[k] += f[0]; N[k + 1] += f[1]; N[k + 2] += f[2]; }
    }
    if (out && inward > I.length / 6) { for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } for (let i = 0; i < N.length; i++) N[i] = -N[i]; }
    for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
    this.nrm = N; return this;
  }
}

/* ---------------- primitives ---------------- */
const ri = (n, q) => Math.max(3, Math.round(n * q));

function ellipsoid(m, p, E, q) {
  const L = ri(p.lat || 12, q), M = L * 2, gl = p.gloss || 0;
  // latitude rows (degrees from −90 bottom to +90 top); bands duplicate the boundary rows for crisp stripes
  const rows = [];
  if (p.bands) {
    const { edges, colors, rows: per } = p.bands;
    colors.forEach((c, i) => { const n = Math.max(1, Math.round((per?.[i] ?? 1) * q * 1.4)); for (let k = 0; k <= n; k++) rows.push({ lat: edges[i] + (edges[i + 1] - edges[i]) * k / n, col: hex(c), band: i }); });
  } else for (let k = 0; k <= L; k++) rows.push({ lat: -90 + 180 * k / L, col: hex(p.color), band: 0 });
  const P = (lat, lon) => { const a = clamp(lat, -89.6, 89.6) * D2R, b = lon * D2R; return E.toWorld(V.had([Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)], E.r)); };
  const base = m.pos.length / 3, nrm = [];
  for (const row of rows) for (let j = 0; j < M; j++) {
    const lon = 360 * j / M, p0 = P(row.lat, lon);
    const e = 0.35, n = V.nrm(V.cross(V.sub(P(row.lat, lon + e), P(row.lat, lon - e)), V.sub(P(row.lat + e, lon), P(row.lat - e, lon))));
    const out = V.sub(p0, E.c); nrm.push(V.dot(n, out) < 0 ? V.mul(n, -1) : n);
    m.v(p0, row.col, gl);
  }
  for (let i = 0; i + 1 < rows.length; i++) {
    if (rows[i].band !== rows[i + 1].band) continue;
    for (let j = 0; j < M; j++) {
      const a = base + i * M + j, b = base + i * M + (j + 1) % M, c = a + M, d = b + M;
      m.t(a, b, d); m.t(a, d, c);
    }
  }
  m.fix.push([base, nrm]);
}

function projector(dir = [0, 0, -1], up = [0, 1, 0]) {
  const d = V.nrm(dir), u = V.nrm(V.cross(d, up)), v = V.cross(u, d);
  return { d, u, v, ray: (at, a, b) => V.sub(V.add(at, V.add(V.mul(u, a), V.mul(v, b))), V.mul(d, 4)) };
}

// outlines return the 2D boundary point at angle th (radians)
export const OUTLINE = {
  ell: ([rx, ry, e = 2, rot = 0]) => th => {
    const c = Math.cos(th - rot * D2R), s = Math.sin(th - rot * D2R), R = 1 / (Math.abs(c / rx) ** e + Math.abs(s / ry) ** e) ** (1 / e);
    return [R * Math.cos(th), R * Math.sin(th)];
  },
  union: list => th => {          // star-shaped union of ellipses [cx, cy, rx, ry, e]
    const dx = Math.cos(th), dy = Math.sin(th); let best = 0;
    for (const [cx, cy, rx, ry, e = 2] of list) {
      if (e === 2) {
        const A = (dx / rx) ** 2 + (dy / ry) ** 2, B = 2 * (-cx * dx / rx ** 2 - cy * dy / ry ** 2), C = (cx / rx) ** 2 + (cy / ry) ** 2 - 1, disc = B * B - 4 * A * C;
        if (disc >= 0) best = Math.max(best, (-B + Math.sqrt(disc)) / (2 * A));
      } else {                       // superellipse: march
        for (let t = 0.6; t > 0; t -= 0.004) { const x = t * dx - cx, y = t * dy - cy; if ((Math.abs(x / rx) ** e + Math.abs(y / ry) ** e) <= 1) { best = Math.max(best, t); break; } }
      }
    }
    return [best * dx, best * dy];
  },
  // spinach leaf: pointed tip, round base, axis rotated by phi
  leaf: ([L, W, phi]) => th => { const a = L * Math.cos(th), b = W * Math.sin(th) * ((1 + Math.cos(th)) / 2) ** 0.4; return [a * Math.cos(phi) - b * Math.sin(phi), a * Math.sin(phi) + b * Math.cos(phi)]; },
};

function patchEval(p, E) {
  const pr = projector(p.dir, p.up), ol = OUTLINE[p.outline[0]](p.outline[1]), off = p.off ?? 0.006, puff = p.puff || 0, wv = p.wave;
  return (rho, th) => {
    const [a, b] = ol(th), h = E.hit(pr.ray(p.at, a * rho, b * rho), pr.d);
    let lift = off + puff * (1 - rho * rho);
    if (wv) lift += wv[0] * rho ** 1.6 * (0.5 + 0.5 * Math.sin(wv[1] * th + 0.6)) + wv[2] * rho ** 2 * Math.max(-Math.cos(th), 0) ** 2;
    return { q: h.q, n: h.n, lift };
  };
}

function patch(m, p, E, q) {
  const R = ri(p.rings || 3, q), S = ri(p.segs || 20, q), ev = patchEval(p, E), col = hex(p.color), gl = p.gloss || 0;
  const lay = (h, sign) => {
    const base = m.pos.length / 3, back = sign < 0;
    const c0 = ev(0, 0); m.v(E.place(c0.q, c0.n, back ? c0.lift - p.back[1] : c0.lift), back ? hex(p.back[0]) : col, gl);
    for (let i = 1; i <= R; i++) for (let j = 0; j < S; j++) {
      const rho = Math.sin(i / R * Math.PI / 2) ** 0.85, e = ev(rho, 2 * Math.PI * j / S);
      m.v(E.place(e.q, e.n, back ? e.lift - p.back[1] * (1 - 0.7 * rho) : e.lift), back ? hex(p.back[0]) : col, gl);
    }
    for (let j = 0; j < S; j++) { const a = base + 1 + j, b = base + 1 + (j + 1) % S; back ? m.t(base, a, b) : m.t(base, b, a); }
    for (let i = 1; i < R; i++) for (let j = 0; j < S; j++) {
      const a = base + 1 + (i - 1) * S + j, b = base + 1 + (i - 1) * S + (j + 1) % S, c = a + S, d = b + S;
      if (back) { m.t(a, c, d); m.t(a, d, b); } else { m.t(a, d, c); m.t(a, b, d); }
    }
  };
  lay(0, 1);
  if (p.back) lay(0, -1);
  return ev;
}

function catmull(pts, k) {
  if (pts.length < 2) return pts;
  const out = [], P = [pts[0], ...pts, pts[pts.length - 1]], segs = pts.length - 1;
  for (let i = 0; i <= k; i++) {
    const u = i / k * segs, s = Math.min(Math.floor(u), segs - 1), t = u - s, [p0, p1, p2, p3] = [P[s], P[s + 1], P[s + 2], P[s + 3]];
    out.push(p1.map((_, d) => 0.5 * (2 * p1[d] + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t * t + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t * t * t)));
  }
  return out;
}

// tube along a polyline. r: [r0, r1] or fn(t). cap: [startRound, endRound] (0 = open, 1 = hemisphere)
function tube(m, p, q) {
  let C = p.raw ? p.pts : catmull(p.pts, ri(p.k || 10, q));
  const S = ri(p.seg || 10, q), col = p.colorFn ? null : hex(p.color), gl = p.gloss || 0, closed = !!p.closed, flat = p.flat || 1;
  const rf = typeof p.r === 'function' ? p.r : t => p.r[0] + ((p.r[1] ?? p.r[0]) - p.r[0]) * t;
  const n = C.length, T = C.map((_, i) => V.nrm(V.sub(C[closed ? (i + 1) % n : Math.min(i + 1, n - 1)], C[closed ? (i - 1 + n) % n : Math.max(i - 1, 0)])));
  // rings: optional rounded caps made of extra rings past the ends
  const rings = [];
  const cap = p.cap || [0, 0];
  if (!closed && cap[0]) for (let i = 3; i >= 1; i--) { const a = i / 3 * Math.PI / 2; rings.push({ c: V.sub(C[0], V.mul(T[0], rf(0) * cap[0] * Math.sin(a))), t: T[0], r: rf(0) * Math.cos(a), u: 0 }); }
  C.forEach((c, i) => rings.push({ c, t: T[i], r: rf(closed ? i / n : i / (n - 1)), u: i / (n - 1) }));
  if (!closed && cap[1]) for (let i = 1; i <= 3; i++) { const a = i / 3 * Math.PI / 2, e = n - 1; rings.push({ c: V.add(C[e], V.mul(T[e], rf(1) * cap[1] * Math.sin(a))), t: T[e], r: rf(1) * Math.cos(a), u: 1 }); }
  let up = p.up || (Math.abs(T[0][1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]), nv = V.nrm(V.sub(up, V.mul(rings[0].t, V.dot(up, rings[0].t))));
  const base = m.pos.length / 3;
  rings.forEach((g, i) => {
    nv = V.nrm(V.sub(nv, V.mul(g.t, V.dot(nv, g.t))));                     // parallel transport
    const bv = V.cross(g.t, nv);
    const c = col || hex(p.colorFn(g.u));
    for (let j = 0; j < S; j++) {
      const a = 2 * Math.PI * j / S;
      m.v(V.add(g.c, V.add(V.mul(nv, Math.cos(a) * g.r), V.mul(bv, Math.sin(a) * g.r * flat))), c, gl);
    }
  });
  const NR = rings.length;
  for (let i = 0; i < (closed ? NR : NR - 1); i++) for (let j = 0; j < S; j++) {
    const a = base + i * S + j, b = base + i * S + (j + 1) % S, c = base + ((i + 1) % NR) * S + j, d = base + ((i + 1) % NR) * S + (j + 1) % S;
    m.t(a, c, d); m.t(a, d, b);
  }
}

/* ---------------- graph evaluation ---------------- */
export function buildGraph(G, { quality = 1 } = {}) {
  const parts = {};               // id -> Ellip (for rays)
  const evals = {};               // id -> patch evaluator (for veins)
  const nodes = G.nodes.map(n => ({ name: n.name, parent: n.parent || null, pivot: n.pivot ? [...n.pivot] : [0, 0, 0], hidden: !!n.hidden, mesh: new Mesh(), _parts: [] }));
  const byName = Object.fromEntries(nodes.map(n => [n.name, n]));
  const api = {
    // where a ray from the front (or along `dir`) lands on part `on`; returns world point and world normal
    hit(on, at, dir = [0, 0, -1], up = [0, 1, 0], off = 0) {
      const E = parts[on], pr = projector(dir, up), h = E.hit(pr.ray(at, 0, 0), pr.d);
      const p = E.place(h.q, h.n, off), p2 = E.place(h.q, h.n, off + 0.01); return { p, n: V.nrm(V.sub(p2, p)) };
    },
    // a ray from inside the part, outward along dir
    out(on, o, dir, off = 0) { const E = parts[on], h = E.hit(o, V.nrm(dir), true), p = E.place(h.q, h.n, off), p2 = E.place(h.q, h.n, off + 0.01); return { p, n: V.nrm(V.sub(p2, p)) }; },
    leafPoint(id, rho, th, lift = 0) { const ev = evals[id].ev, E = evals[id].E, e = ev(rho, th); return E.place(e.q, e.n, e.lift + lift); },
  };
  for (const spec of G.parts) {
    const p = typeof spec === 'function' ? spec(api) : spec;
    for (const one of [].concat(p)) {
      const node = byName[one.node]; if (!node) throw new Error('geo: unknown node ' + one.node);
      const m = node.mesh, q = quality * (one.q || 1);
      const start = m.pos.length / 3, startIdx = m.idx.length;
      if (one.type === 'ellip') { const E = new Ellip(one); if (one.id) parts[one.id] = E; ellipsoid(m, one, E, q); continue; }
      if (one.type === 'patch') { const E = parts[one.on]; const ev = patch(m, one, E, q); if (one.id) evals[one.id] = { ev, E }; }
      else if (one.type === 'stroke') {
        const E = parts[one.on], pr = projector(one.dir, one.up), at = one.at || [0, 0, 0];
        const P2 = catmull(one.pts.map(([a, b]) => [a, b, 0]), ri(one.k || 14, q));
        const pts = P2.map(([a, b]) => { const h = E.hit(pr.ray(at, a, b), pr.d); return E.place(h.q, h.n, one.off ?? 0.008); });
        tube(m, { pts, raw: true, r: one.taper ? (t => one.r * (0.45 + 0.55 * Math.sin(Math.PI * t))) : [one.r, one.r], seg: one.seg || 6, cap: [1, 1], color: one.color, gloss: one.gloss }, q);
      } else if (one.type === 'tube') tube(m, one, q);
      else if (one.type === 'arc') {
        const E = parts[one.on], n = ri(one.n || 24, q), pts = [];
        for (let i = 0; i < n; i++) {
          const a = (one.a0 + (one.a1 - one.a0) * i / (one.closed ? n : n - 1)) * D2R;
          const d = one.axis === 'y' ? [Math.sin(a), 0, Math.cos(a)] : [0, Math.sin(a), Math.cos(a)];
          const h = E.hit(one.o, d, true); pts.push(E.place(h.q, h.n, one.out ?? 0.01));
        }
        tube(m, { pts, raw: true, r: [one.r, one.r], seg: one.seg || 6, closed: one.closed, cap: one.closed ? [0, 0] : [0.8, 0.8], color: one.color, flat: one.flat, up: one.up }, q);
      } else if (one.type === 'stud') {
        const h = api.hit(one.on, one.at, one.dir, one.up, one.off ?? 0);
        const E = new Ellip({ c: V.add(h.p, V.mul(h.n, one.r[2] * 0.6)), r: one.r, face: h.n });
        if (one.id) parts[one.id] = E;
        ellipsoid(m, { ...one, lat: one.lat || 6 }, E, q); continue;
      } else throw new Error('geo: unknown part type ' + one.type);
      node._parts.push([start, startIdx, one.inside || null]);
    }
  }
  // post nodes (whole-character operations), then normals
  for (const [op, ...a] of G.post || []) POST[op](nodes, byName, ...a);
  let tris = 0;
  for (const n of nodes) {
    const m = n.mesh;
    // smooth normals for patches/tubes; ellipsoids keep their analytic ones
    m.normals(null);
    const N = m.nrm;
    for (const [base, list] of m.fix) list.forEach((nv, i) => { const k = (base + i) * 3; N[k] = nv[0]; N[k + 1] = nv[1]; N[k + 2] = nv[2]; });
    if (G.nodes.find(x => x.name === n.name)?.pivotZ === 'auto' && m.pos.length) { let z = 0; for (let i = 2; i < m.pos.length; i += 3) z += m.pos[i]; n.pivot[2] = z / (m.pos.length / 3); }
    n.mesh = { pos: new Float32Array(m.pos), nrm: N, col: new Float32Array(m.col), idx: (m.pos.length / 3 > 65535 ? Uint32Array : Uint16Array).from(m.idx) };
    tris += m.idx.length / 3; delete n._parts;
  }
  return { name: G.name, nodes, tris, height: G.height || 1.7, center: G.center || [0, 0.85, 0] };
}

/* ---------------- post nodes: whole-character edits applied to vertices and pivots ---------------- */
function descendants(nodes, root) { const set = new Set([root]); let grew = true; while (grew) { grew = false; for (const n of nodes) if (n.parent && set.has(n.parent) && !set.has(n.name)) { set.add(n.name); grew = true; } } return set; }
function eachPoint(n, f) { n.pivot = f(n.pivot); const P = n.mesh.pos; for (let i = 0; i < P.length; i += 3) { const r = f([P[i], P[i + 1], P[i + 2]]); P[i] = r[0]; P[i + 1] = r[1]; P[i + 2] = r[2]; } }
const POST = {
  // chibi: shrink the body about the floor, then grow the head about its (moved) neck
  chibi(nodes, by, head, bodyS, headS) {
    const hs = descendants(nodes, head), neck = by[head].pivot.slice(), neck2 = V.mul(neck, bodyS);
    for (const n of nodes) if (hs.has(n.name)) eachPoint(n, p => V.add(neck2, V.mul(V.sub(p, neck), headS))); else eachPoint(n, p => V.mul(p, bodyS));
  },
  // squash everything below y0 vertically by k (shorter lower body), then stand it back on the floor
  squashBelow(nodes, by, y0, k) {
    const f = p => p[1] < y0 ? [p[0], y0 - (y0 - p[1]) * k, p[2]] : p;
    for (const n of nodes) {
      const P = n.mesh.pos;
      for (const [base, list] of n.mesh.fix) list.forEach((nv, i) => { if (P[(base + i) * 3 + 1] < y0) list[i] = V.nrm([nv[0], nv[1] / k, nv[2]]); });
      eachPoint(n, f);
    }
    let lo = Infinity; for (const n of nodes) { const P = n.mesh.pos; for (let i = 1; i < P.length; i += 3) lo = Math.min(lo, P[i]); }
    for (const n of nodes) eachPoint(n, p => [p[0], p[1] - lo, p[2]]);
  },
};
