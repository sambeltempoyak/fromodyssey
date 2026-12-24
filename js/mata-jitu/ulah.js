// ulah.js — tingkah Ngunguk dan Cegu di sekitar air terjun selama tidak ada yang mengajak mereka.
// Ngunguk: melompat dari batu ke batu, terjun, meluncur dari puncak air terjun, menumpang di kepala Cegu. Cegu: berendam, berenang pelan, naik rakit.
// Tidak menggambar apa pun; maju(dt) mengembalikan { poses, places } untuk Dunia.draw().
import { JANGKAR, SKALA, LV } from './dunia.js';

const SAT = 63 * SKALA, KECIL = .95, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t, halus = u => u * u * (3 - 2 * u), acak = a => a[Math.floor(Math.random() * a.length)], antara = (a, b) => a + Math.random() * (b - a);
// tempat singgah: titik di dunia (tinggi tanahnya diukur dari modelnya); air = permukaan kolam, badannya terendam
const T = {
  rakit: { p: [JANGKAR[0], LV[5] + .010, JANGKAR[2]], siapa: 'cegu', tetangga: ['kolam2', 'tepi3', 'depanKiri', 'kolam2kanan'] },
  depanKiri: { p: [-.24, LV[5], .74], air: 1, tetangga: ['rakit', 'kolam2', 'tepi4'] },
  depanKanan: { p: [.33, LV[5], .70], air: 1, tetangga: ['rakit', 'tepi3', 'kolam2kanan'] },
  tepi3: { p: [.10, -.430, .575], tetangga: ['rakit', 'kolam2', 'kolam1', 'tepi1'] },
  tepi4: { p: [-.20, -.437, .60], tetangga: ['depanKiri', 'kolam2', 'tepi2', 'rakit'] },
  kolam2: { p: [-.16, LV[4], .43], air: 1, tetangga: ['tepi4', 'tepi1', 'tepi2', 'rakit', 'kolam2kiri'] },
  kolam2kiri: { p: [-.40, LV[4], .36], air: 1, tetangga: ['kolam2', 'tepi4', 'tepi2'] },
  kolam2kanan: { p: [.17, LV[4], .47], air: 1, tetangga: ['tepi3', 'tepi1', 'rakit', 'tepi5'] },
  tepi1: { p: [.02, -.330, .270], tetangga: ['kolam1', 'kolam2', 'kolam1kanan', 'tepi3'] },
  tepi2: { p: [-.12, -.328, .235], tetangga: ['kolam1', 'kolam2', 'tepi1'] },
  tepi5: { p: [.36, -.343, .355], tetangga: ['kolam1kanan', 'kolam2kanan', 'depanKanan'] },
  kolam1: { p: [.02, LV[3], .08], air: 1, tetangga: ['tepi1', 'tepi2', 'batu', 'batuKiri', 'kolam1kanan'] },
  kolam1kanan: { p: [.27, LV[3], .14], air: 1, tetangga: ['tepi5', 'tepi1', 'batu', 'kolam1'] },
  batu: { p: [.22, -.214, -.19], tetangga: ['kolam1', 'kolam1kanan', 'puncak', 'bawah'] },
  batuKiri: { p: [-.25, -.170, -.12], tetangga: ['kolam1', 'bawah', 'tepi2'] },
  bawah: { p: [-.03, LV[2], -.215], air: 1, tetangga: ['kolam1', 'batu', 'batuKiri'] },
  puncak: { p: [.04, LV[1], -.45], air: 1, siapa: 'ngunguk', tetangga: [] },
};
const RENDAM = { ngunguk: .34, cegu: .42 };                                                               // berapa satuan badan yang terendam
const GAYA = { ngunguk: ['peek', 'raspberry', 'tailflick', 'wiggle', 'spin', 'cheer'], cegu: ['slowblink', 'nod', 'earflap', 'tilt', 'wag', 'paw'] };

export class Ulah {
  constructor(dunia, rigs, { reduksi = false } = {}) {
    this.d = dunia; this.R = rigs; this.reduksi = reduksi; this.t = 0; this.lirik = { x: 0, y: 0, t: -9 }; this.kumpulKe = null; this.duet = 9 + Math.random() * 6; this.sembunyi = new Set(); this.nanti = []; this.lebar = 9;
    for (const w in rigs) { rigs[w].autoFidget = false; rigs[w].setState('idle'); }
    const buat = (w, di) => { const p = this.letak(w, di); return { w, di, pos: p, ry: 0, rz: 0, rx: 0, s: KECIL, sKe: KECIL, gerak: null, antre: [], tunggu: w === 'cegu' ? 3.5 : 1.4, q: 0, vq: 0, masuk: 0, naik: false }; };
    this.a = { ngunguk: buat('ngunguk', 'tepi1'), cegu: buat('cegu', 'rakit') }; if (reduksi) this.tumpuk();
  }
  letak(w, di) { const q = T[di]; return [q.p[0], q.p[1] - (q.air ? RENDAM[w] * SAT * KECIL : 0), q.p[2]]; }
  tumpuk() { const n = this.a.ngunguk, c = this.a.cegu; c.di = 'rakit'; c.pos = this.letak('cegu', 'rakit'); c.gerak = n.gerak = null; c.antre = []; n.antre = []; n.naik = true; n.di = null; }

  /* ---------- masuk: dijatuhkan dari atas, tercebur berdua ---------- */
  datang() {
    if (this.reduksi) { this.tumpuk(); return; } const n = this.a.ngunguk, c = this.a.cegu; this.kumpulKe = null; this.nanti = []; this.sembunyi.clear(); this.d.dekatKe = 0; for (const a of [n, c]) { a.antre = []; a.gerak = null; a.naik = false; a.sKe = KECIL; a.rz = 0; }
    c.di = 'rakit'; n.di = 'kolam2'; n.pos = [-.30, .75, .30]; c.pos = [JANGKAR[0], .62, .62]; this.lompat(c, 'rakit', { ms: 780, tinggi: .02 }); this.lompat(n, 'kolam2', { ms: 980, tinggi: .10, putar: 1 }); n.tunggu = 1.2; c.tunggu = 4;
  }
  /** Keduanya berkumpul di rakit, Ngunguk di kepala Cegu. Mengembalikan Promise. */
  kumpul() {
    this.d.dekatKe = 1; const n = this.a.ngunguk, c = this.a.cegu; if (this.kumpulKe) return this.kumpulKe.janji; let beres; const janji = new Promise(r => { beres = r; }); this.kumpulKe = { janji, beres, t: 0 };
    for (const a of [n, c]) { a.antre = []; a.sKe = 1; a.tunggu = 1e9; this.R[a.w].setState('idle'); }
    if (this.reduksi) { this.tumpuk(); return janji; }
    this.nanti = []; const keRakit = () => { if (c.di !== 'rakit' || c.gerak) this.lompat(c, 'rakit', { ms: 620, tinggi: .16 }); }, keKepala = () => { if (!n.naik) this.menumpang(n, 640); };
    keRakit(); if (n.naik) this.R.ngunguk.poke(.8); else this.nanti.push([this.t + (c.gerak ? .26 : .05), keKepala]); return janji;
  }
  bubar() { this.kumpulKe = null; this.nanti = []; this.sembunyi.clear(); this.d.dekatKe = 0; const n = this.a.ngunguk, c = this.a.cegu; n.sKe = c.sKe = KECIL; n.tunggu = .7; c.tunggu = 3; }
  get berkumpul() { const n = this.a.ngunguk, c = this.a.cegu; return n.naik && !n.gerak && !c.gerak && c.di === 'rakit'; }

  /* ---------- gerak ---------- */
  lompat(a, di, { ms, tinggi, putar = 0 } = {}) {
    const ke = this.letak(a.w, di), dari = a.pos.slice(), j = Math.hypot(ke[0] - dari[0], ke[1] - dari[1], ke[2] - dari[2]); if (!a.gerak && a.di && T[a.di]?.air) this.d.percik(dari[0], T[a.di].p[1], dari[2], .5);
    a.naik = false; a.di = di; a.vq = 5; a.gerak = { jenis: 'lompat', dari, ke, t: 0, ms: ms || 380 + j * 900, tinggi: tinggi ?? .10 + j * .30, putar: this.reduksi ? 0 : putar, arah: Math.sign(ke[0] - dari[0]) || 1 };
  }
  renang(a, di) { const ke = this.letak(a.w, di), dari = a.pos.slice(), j = Math.hypot(ke[0] - dari[0], ke[2] - dari[2]); a.di = di; a.gerak = { jenis: 'renang', dari, ke, t: 0, ms: 900 + j * 7200, riak: 0 }; }
  menumpang(n, ms = 560) { const dari = n.pos.slice(); if (n.di && T[n.di]?.air) this.d.percik(dari[0], T[n.di].p[1], dari[2], .5); n.di = null; n.vq = 5; n.gerak = { jenis: 'tumpang', dari, t: 0, ms, tinggi: .16 }; }
  luncur(n) { n.di = 'bawah'; n.gerak = { jenis: 'luncur', dari: n.pos.slice(), t: 0, ms: 1250 }; this.R.ngunguk.setState('happy'); }
  kepala() { const c = this.a.cegu, s = SAT * c.s; return [c.pos[0] + Math.sin(-c.rz) * 1.5 * s, c.pos[1] + (1.5 + c.q * 1.3 + (this.R.cegu.hopY || 0)) * s, c.pos[2] + .10 * s]; }

  /* ---------- pilih ulah berikutnya ---------- */
  pilih(a) {
    const lain = a.w === 'cegu' ? this.a.ngunguk : this.a.cegu, boleh = k => !T[k].siapa || T[k].siapa === a.w, kosong = k => lain.di !== k, tampak = k => Math.abs(T[k].p[0]) < this.lebar;
    if (a.w === 'ngunguk') {
      if (a.naik) { const k = acak((T[this.a.cegu.di]?.tetangga || ['kolam2']).filter(k => boleh(k) && tampak(k))) || 'kolam2'; this.lompat(a, k, { putar: Math.random() < .6 ? 1 : 0, tinggi: .22 }); a.tunggu = antara(.8, 2); return; }
      if (a.di === 'puncak') { this.luncur(a); a.tunggu = antara(1.2, 2.2); return; }
      if (this.duet < 0 && !this.a.cegu.gerak) { this.duet = antara(16, 28); this.menumpang(a); this.R.cegu.fidget('earflap'); a.tunggu = antara(3.5, 6); return; }
      if (a.di === 'batu' && Math.random() < .6) { this.lompat(a, 'puncak', { ms: 900, tinggi: .20 }); a.tunggu = antara(.5, 1); return; }
      if (Math.random() < .22) { this.R.ngunguk.fidget(acak(GAYA.ngunguk)); a.tunggu = antara(1.3, 2.4); return; }
      const k = acak((T[a.di]?.tetangga || ['tepi1']).filter(k => boleh(k) && kosong(k) && tampak(k))); if (!k) { a.tunggu = 1; return; }
      this.lompat(a, k, { putar: T[k].air && Math.random() < .45 ? 1 : 0 }); a.tunggu = Math.random() < .5 ? antara(.15, .4) : antara(1, 2.6);
    } else {
      if (this.a.ngunguk.naik) { this.R.cegu.fidget(acak(['slowblink', 'nod'])); a.tunggu = antara(2.5, 4); return; }
      if (Math.random() < .45) { this.R.cegu.fidget(acak(GAYA.cegu)); a.tunggu = antara(2.6, 4.5); return; }
      const k = acak((T[a.di]?.tetangga || ['rakit']).filter(k => boleh(k) && kosong(k) && tampak(k))); if (!k) { a.tunggu = 1.5; return; }
      if (T[a.di].air && T[k].air && Math.abs(T[a.di].p[1] - T[k].p[1]) < .01) this.renang(a, k); else this.lompat(a, k, { ms: 760, tinggi: .10 }); a.tunggu = antara(3.5, 7);
    }
  }
  mendarat(a) {
    const q = T[a.di], [x, , z] = a.pos; a.vq = -4.6; if (q?.air) { this.d.percik(x, q.p[1], z, a.w === 'cegu' ? 1 : .85); if (a.w === 'ngunguk' && Math.random() < .5) this.R.ngunguk.fidget('raspberry'); } else if (a.di === 'rakit') this.d.percik(x, q.p[1], z + .02, .7);
    const l = a.w === 'ngunguk' ? this.a.cegu : this.a.ngunguk; if (q?.air && a.w === 'ngunguk' && Math.hypot(l.pos[0] - x, l.pos[2] - z) < .34 && !l.gerak) { this.R.cegu.fidget(Math.random() < .5 ? 'earflap' : 'shake'); }                      // Cegu kecipratan
  }

  langkah(a, dt) {
    const g = a.gerak, r = this.R[a.w]; a.vq += (-170 * a.q - 11 * a.vq) * dt; a.q = clamp(a.q + a.vq * dt, -.32, .26); a.s += (a.sKe - a.s) * (1 - Math.exp(-dt * 5)); a.ry += ((a.ryKe || 0) - a.ry) * (1 - Math.exp(-dt * 7)); a.rx = 0;
    if (!g) {
      a.ryKe = 0; a.rz *= 1 - Math.min(1, dt * 9); if (a.naik) a.pos = this.kepala(); else { const q = T[a.di], p = this.letak(a.w, a.di); a.pos = [p[0], (q.air ? q.p[1] - RENDAM[a.w] * SAT * a.s : p[1]) + (q.air ? Math.sin(this.t * 1.7 + a.pos[0] * 9) * .005 : a.di === 'rakit' ? Math.sin(this.t * 1.5) * .0026 : 0), p[2]]; if (q.air && this.t > a.masuk) { a.masuk = this.t + antara(1.1, 1.9); this.d.percik(p[0], q.p[1], p[2], .16); } }
      if (!this.kumpulKe && !this.reduksi && (a.tunggu -= dt) <= 0 && this.t > (a.w === 'cegu' && this.a.ngunguk.gerak?.jenis === 'tumpang' ? 1e9 : 0)) this.pilih(a);
      else if (this.reduksi && (a.tunggu -= dt) <= 0) { a.tunggu = antara(6, 11); r.fidget(a.w === 'cegu' ? acak(['slowblink', 'nod']) : 'peek'); }
      return;
    }
    g.t += dt * 1000; const u = clamp(g.t / g.ms);
    if (g.jenis === 'lompat' || g.jenis === 'tumpang') {
      const ke = g.jenis === 'tumpang' ? this.kepala() : g.ke, e = u; a.pos = [0, 1, 2].map(i => lerp(g.dari[i], ke[i], i === 1 ? u : halus(e) * .35 + e * .65)); a.pos[1] += 4 * g.tinggi * u * (1 - u);
      const dx = ke[0] - g.dari[0]; a.ryKe = clamp(dx * 3.2, -1, 1) * (1 - u); a.rz = g.putar ? -g.arah * 2 * Math.PI * halus(clamp((u - .08) / .84)) * g.putar : -clamp(dx, -.3, .3) * .8 * Math.sin(Math.PI * u); if (g.putar) { const h = .55 * SAT * a.s; a.pos[0] += Math.sin(a.rz) * h; a.pos[1] += h - Math.cos(a.rz) * h; }
      if (u >= 1) { a.gerak = null; a.rz = 0; if (g.jenis === 'tumpang') { a.naik = true; a.vq = -3.4; this.a.cegu.vq = -3.8; if (this.a.cegu.di === 'rakit') this.d.percik(this.a.cegu.pos[0], LV[5], this.a.cegu.pos[2] + .02, .6); } else this.mendarat(a); }
    } else if (g.jenis === 'renang') {
      const e = halus(u); a.pos = [0, 1, 2].map(i => lerp(g.dari[i], g.ke[i], e)); a.pos[1] = T[a.di].p[1] - RENDAM[a.w] * SAT * a.s + Math.sin(this.t * 4) * .004; a.ryKe = clamp((g.ke[0] - g.dari[0]) * 6, -1.1, 1.1) * (u < .9 ? 1 : 0); a.rx = .10;
      if (this.t > g.riak) { g.riak = this.t + .42; this.d.percik(a.pos[0], T[a.di].p[1], a.pos[2], .30); } if (u >= 1) a.gerak = null;
    } else {                                                                                             // meluncur dari bibir air terjun: jalan ke bibir, lalu jatuh bersama airnya
      const s = SAT * a.s, B = [.02, LV[1] - .2 * s, -.375], K = [-.03, LV[2] - RENDAM.ngunguk * s, -.215]; if (u < .34) { const v = halus(u / .34); a.pos = [0, 1, 2].map(i => lerp(g.dari[i], B[i], v)); a.rz = 0; } else { const v = (u - .34) / .66; a.pos = [lerp(B[0], K[0], v), lerp(B[1], K[1], v * v) + Math.sin(Math.PI * v) * .05, lerp(B[2], K[2], Math.sqrt(v)) + .03 * Math.sin(Math.PI * v)]; a.rz = Math.sin(v * 9) * .35 * (1 - v); a.rx = -.35 * Math.sin(Math.PI * v); }
      if (u >= 1) { a.gerak = null; a.rz = 0; this.mendarat(a); this.d.semprot(K[0], LV[2], K[2], 1); this.nanti.push([this.t + .9, () => this.R.ngunguk.state === 'happy' && this.R.ngunguk.setState('idle')]); }
    }
  }

  maju(dt) {
    this.t += dt; this.duet -= dt; if (this.nanti.length) { const k = this.nanti.filter(x => x[0] <= this.t); if (k.length) { this.nanti = this.nanti.filter(x => x[0] > this.t); k.forEach(x => x[1]()); } } const { ngunguk: n, cegu: c } = this.a, N = this.R.ngunguk, C = this.R.cegu; this.langkah(c, dt); this.langkah(n, dt);
    if (this.kumpulKe) { this.kumpulKe.t += dt; if (this.kumpulKe.beres && (this.berkumpul || this.kumpulKe.t > 2.6)) { const b = this.kumpulKe.beres; this.kumpulKe.beres = null; if (!this.berkumpul) this.tumpuk(); b(); } }
    // mereka saling melihat; kalau ada jari atau tetikus, keduanya menoleh ke sana
    const baru = this.t - this.lirik.t < 4, lihat = (r, a, l) => baru ? r.look(this.lirik.x, this.lirik.y) : this.kumpulKe ? r.look(Math.sin(this.t * .6 + (a === n ? 1 : 0)) * .3, .1) : r.look(clamp((l.pos[0] - a.pos[0]) * 3.2, -1, 1), clamp((l.pos[1] - a.pos[1]) * 3, -.5, .9)); lihat(N, n, c); lihat(C, c, n);
    N.happyClock = 0; C.happyClock = 0; N.update(dt); C.update(dt); const pn = N.pose.ngunguk, pc = C.pose.cegu, remas = (p, q) => { const s = 1 / Math.sqrt(1 + q); p.sy *= 1 + q; p.sx *= s; p.sz *= s; }; remas(pn, clamp(n.q, -.32, .26)); remas(pc, clamp(c.q, -.28, .22));
    for (const [a, r] of [[n, N], [c, C]]) {
      const g = a.gerak, P = r.pose, k = a.w === 'cegu' ? .45 : 1, t = this.t; if (!g) continue;
      if (g.jenis === 'renang') { P.arm_L.rz = -.9 * k - Math.sin(t * 7) * .5 * k; P.arm_R.rz = .9 * k + Math.sin(t * 7 + 1.5) * .5 * k; }
      else { const v = Math.sin(Math.PI * clamp(g.t / g.ms)); P.arm_L.rz = -(.4 + 1.9 * v) * k; P.arm_R.rz = (.4 + 1.9 * v) * k; if (P.leg_L) { P.leg_L.rx = -.5 * v + Math.sin(t * 13) * .3; P.leg_R.rx = -.5 * v - Math.sin(t * 13) * .3; } if (P.ear_L && a.w === 'cegu') { P.ear_L.rz = (P.ear_L.rz || 0) + .35 * v; P.ear_R.rz = (P.ear_R.rz || 0) - .35 * v; } if (g.putar) pn.py = 0; }
    }
    const noda = []; for (const a of [n, c]) { if (a.naik || this.sembunyi.has(a.w)) continue; const g = a.gerak, di = T[a.di], y = g ? lerp(g.dari[1] + (g.ke ? 0 : 0), di ? di.p[1] : a.pos[1], clamp(g.t / g.ms)) : di.p[1], tinggi = Math.max(0, a.pos[1] - y); if (g?.jenis === 'tumpang' || g?.jenis === 'luncur') continue; if (!di.air || g) noda.push([a.pos[0], (g ? di.p[1] : y), a.pos[2] + .008, SAT * a.s * (a.w === 'cegu' ? .74 : .52) * (1 - clamp(tinggi * 1.2, 0, .5)), .5 * (1 - clamp(tinggi * 2.4, 0, .75)) * (g ? clamp(g.t / g.ms * 1.6 - .5) : 1)]); }
    const tempat = a => ({ dunia: a.pos, ry: a.ry, rz: a.rz, rx: a.rx, s: a.s, muka: T[a.naik ? c.di : a.di]?.air ? T[a.naik ? c.di : a.di].p[1] : LV[5] }), rk = T.rakit.p;
    const places = { noda, ngunguk: tempat(n), cegu: tempat(c), rakit: { dunia: [rk[0], rk[1] + Math.sin(this.t * 1.5) * .0026 + (c.di === 'rakit' && !c.gerak ? c.q * .02 : 0), rk[2]], s: .86 + .14 * clamp((c.s - KECIL) / (1 - KECIL)), rx: .03 * Math.sin(this.t * 1.1), rz: .025 * Math.sin(this.t * .9), muka: LV[5] } }; for (const w of this.sembunyi) delete places[w]; return { poses: { ngunguk: N.pose, cegu: C.pose }, places };
  }
  /** Titik singgah di layar, untuk melompat-lompat di atas kolam (js/pintu.js). */
  titik(nama) { return this.d.proyeksi(T[nama].p); }
  cebur(nama, kuat = 1) { const p = T[nama].p; this.d.percik(p[0], p[1], p[2], kuat); }
  /** Letak telapak kaki dan tinggi badan di layar (px kanvas), untuk tombol sentuh dan peralihan halaman. */
  diLayar(w) { const a = this.a[w], q = this.d.proyeksi(a.pos); if (!q) return null; const tinggi = q.px * SAT * a.s * (w === 'cegu' ? 1.86 : 1.32); return { x: q.x, y: q.y, tinggi }; }
}
