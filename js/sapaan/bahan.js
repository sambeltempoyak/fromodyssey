// Bahan benda-benda di adegan sapaan: permukaan dari persamaan, dengan bentuk yang sama dengan pustaka boneka (lib/ngunguk-cegu/geo.js), jadi digambar
// oleh penggambar yang sama. Tidak ada berkas yang diunduh. Warna boleh lebih dari 1: lampu tampak menyala.
import { hex } from '../../lib/ngunguk-cegu/geo.js';

const kurang = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], silang = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const satu = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); }, jepit = (x, a, b) => Math.max(a, Math.min(b, x));
export const warna = (h, terang = 1) => hex(h).map(x => x * terang);
export const campur = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);

export class Bahan {
  constructor() { this.pos = []; this.nrm = []; this.col = []; this.idx = []; }
  titik(p, n, c, kilap = 0) { this.pos.push(...p); this.nrm.push(...n); this.col.push(c[0], c[1], c[2], kilap); return this.pos.length / 3 - 1; }
  /** Permukaan f(u, v) → [x, y, z], u dan v 0..1. warnai(u, v, p) → [r, g, b]. balik = arah luarnya dibalik. */
  permukaan(f, nu, nv, warnai, { kilap = 0, balik = false } = {}) {
    const awal = this.pos.length / 3, e = 1e-3;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const u = i / nu, v = j / nv, p = f(u, v), du = kurang(f(Math.min(1, u + e), v), f(Math.max(0, u - e), v)), dv = kurang(f(u, v + e), f(u, v - e)); let n = silang(du, dv);
      if (Math.hypot(...n) < 1e-10) { const u2 = jepit(u, .01, .99); n = silang(kurang(f(u2 + e, v), f(u2 - e, v)), kurang(f(u2, v + e), f(u2, v - e))); }
      n = satu(n); this.titik(p, balik ? n.map(x => -x) : n, typeof warnai === 'function' ? warnai(u, v, p) : warnai, kilap);
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = awal + i * (nv + 1) + j, c = a + nv + 1; this.idx.push(a, c, a + 1, a + 1, c, c + 1); }
    return this;
  }
  bola([x, y, z], r, w, { kilap = .5, n = 8, gepeng = 1 } = {}) {
    return this.permukaan((u, v) => { const a = (u - .5) * Math.PI, b = v * Math.PI * 2, c = Math.cos(a) * r; return [x + Math.sin(b) * c, y + Math.sin(a) * r * gepeng, z + Math.cos(b) * c]; }, n, n * 2, w, { kilap, balik: true });
  }
  /** Kotak empuk bersudut bulat, tengahnya di (x, y, z). atas(p) = warna sisi atasnya kalau berbeda. */
  kotak([x, y, z], [w, h, d], r, c, { kilap = 0, atas = null } = {}) {
    const H = [w / 2, h / 2, d / 2], jajar = s => { const k = s - r, a = []; for (let i = 0; i <= 4; i++) a.push(-s + r * i / 4); for (let i = 1; i < 6; i++) a.push(-k + 2 * k * i / 6); for (let i = 0; i <= 4; i++) a.push(k + r * i / 4); return a; };
    for (let ax = 0; ax < 3; ax++) for (const sisi of [-1, 1]) {
      const b = (ax + 1) % 3, g = (ax + 2) % 3, B = jajar(H[b]), G = jajar(H[g]), awal = this.pos.length / 3;
      for (const s of B) for (const t of G) {
        const q = []; q[ax] = sisi * H[ax]; q[b] = s; q[g] = t; const dalam = q.map((v, i) => jepit(v, -(H[i] - r), H[i] - r)), n = satu(kurang(q, dalam)), p = dalam.map((v, i) => v + n[i] * r);
        this.titik([p[0] + x, p[1] + y, p[2] + z], n, atas && ax === 1 && sisi === 1 ? atas(p) : c, kilap);
      }
      const N = G.length; for (let i = 0; i + 1 < B.length; i++) for (let j = 0; j + 1 < N; j++) { const a = awal + i * N + j; this.idx.push(a, a + N, a + 1, a + 1, a + N, a + N + 1); }
    }
    return this;
  }
  /** Bintang empuk menghadap ke depan. */
  bintang([x, y, z], R, w, { kilap = .6 } = {}) {
    const jari = a => { const k = ((a / (Math.PI * 2 / 5)) % 1 + 1) % 1, t = Math.abs(k - .5) * 2; return R * (.46 + .54 * t ** 1.25); };      // ujungnya di k = 0
    return this.permukaan((u, v) => { const a = (u - .5) * Math.PI, b = v * Math.PI * 2, r = jari(b) * Math.cos(a); return [x + Math.sin(b) * r, y + Math.cos(b) * r, z + Math.sin(a) * R * .3]; }, 10, 60, w, { kilap });
  }
  jadi() { const n = this.pos.length / 3; return { pos: new Float32Array(this.pos), nrm: new Float32Array(this.nrm), col: new Float32Array(this.col), idx: (n > 65535 ? Uint32Array : Uint16Array).from(this.idx) }; }
}

/** Model dari simpul-simpul: [{ nama, induk, poros, bahan }] → bentuk yang sama dengan buildGraph(). */
export const model = (nama, simpul, tinggi = 1) => ({ name: nama, height: tinggi, center: [0, tinggi / 2, 0], nodes: simpul.map(s => ({ name: s.nama, parent: s.induk || null, pivot: s.poros || [0, 0, 0], hidden: false, mesh: (s.bahan || new Bahan()).jadi() })) });
