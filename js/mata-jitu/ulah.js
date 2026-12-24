// ulah.js — tingkah Ngunguk dan Cegu di sekitar air terjun selama tidak ada yang mengajak mereka.
// Ngunguk: melompat dari batu ke batu, terjun, meluncur dari puncak air terjun, menumpang di kepala Cegu. Cegu: berendam, berenang pelan, naik rakit.
// Sejak 1.32 mereka juga mainan: diketuk = melonjak dan bertingkah, diseret = terbawa jari (berayun di bawahnya), dilepas cepat = terlempar dan memantul
// di dalam kotak layar (ulah.kotak), lalu pulang sendiri ke tempat singgah terdekat. Mereka tidak pernah keluar dari kotak itu.
// Tidak menggambar apa pun; maju(dt) mengembalikan { poses, places } untuk Dunia.draw().
import { JANGKAR, SKALA, LV } from './dunia.js';

const SAT = 63 * SKALA, KECIL = .95, TAU = Math.PI * 2, bebas = a => !a.pg && !a.tb, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t, halus = u => u * u * (3 - 2 * u), acak = a => a[Math.floor(Math.random() * a.length)], antara = (a, b) => a + Math.random() * (b - a);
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
    this.d = dunia; this.R = rigs; this.reduksi = reduksi; this.t = 0; this.lirik = { x: 0, y: 0, t: -9 }; this.kumpulKe = null; this.duet = 9 + Math.random() * 6; this.sembunyi = new Set(); this.nanti = []; this.lebar = 9; this.kotak = null; this.padaKabar = null;
    for (const w in rigs) { rigs[w].autoFidget = false; rigs[w].setState('idle'); }
    const buat = (w, di) => { const p = this.letak(w, di); return { w, di, pos: p, ry: 0, rz: 0, rx: 0, s: KECIL, sKe: KECIL, gerak: null, antre: [], tunggu: w === 'cegu' ? 3.5 : 1.4, q: 0, vq: 0, masuk: 0, naik: false, pg: null, tb: null }; };
    this.a = { ngunguk: buat('ngunguk', 'tepi1'), cegu: buat('cegu', 'rakit') }; if (reduksi) this.tumpuk();
  }
  letak(w, di) { const q = T[di]; return [q.p[0], q.p[1] - (q.air ? RENDAM[w] * SAT * KECIL : 0), q.p[2]]; }
  tumpuk() { const n = this.a.ngunguk, c = this.a.cegu; n.pg = n.tb = c.pg = c.tb = null; n.rz = c.rz = 0; c.di = 'rakit'; c.pos = this.letak('cegu', 'rakit'); c.gerak = n.gerak = null; c.antre = []; n.antre = []; n.naik = true; n.di = null; }

  /* ---------- masuk: dijatuhkan dari atas, tercebur berdua. dari = -1 / 1: mereka melompat ke sini dari pulau di kiri / kanan (js/pintu.js) ---------- */
  datang(dari = 0) {
    if (this.reduksi) { this.tumpuk(); return; } const n = this.a.ngunguk, c = this.a.cegu; this.kumpulKe = null; this.nanti = []; this.sembunyi.clear(); this.d.dekatKe = 0; for (const a of [n, c]) { a.antre = []; a.gerak = null; a.naik = false; a.sKe = KECIL; a.rz = 0; a.pg = a.tb = null; }
    c.di = 'rakit'; n.di = 'kolam2'; n.pos = [-.30 + dari * .30, .75, .30]; c.pos = [JANGKAR[0] + dari * .26, .62, .62]; this.lompat(c, 'rakit', { ms: 780, tinggi: .02 }); this.lompat(n, 'kolam2', { ms: 980, tinggi: .10, putar: 1 }); n.tunggu = 1.2; c.tunggu = 4;
  }
  /** Keduanya berkumpul di rakit, Ngunguk di kepala Cegu. Mengembalikan Promise. dekat (0..1) = seberapa dekat kameranya; dikosongkan = sedekat mungkin, atau tetap kalau mereka sudah berkumpul. */
  kumpul(dekat) {
    const n = this.a.ngunguk, c = this.a.cegu; if (dekat != null) this.d.dekatKe = dekat; else if (!this.kumpulKe) this.d.dekatKe = 1; if (this.kumpulKe) return this.kumpulKe.janji; let beres; const janji = new Promise(r => { beres = r; }); this.kumpulKe = { janji, beres, t: 0 };
    for (const a of [n, c]) { if (a.pg || a.tb) { a.pg = a.tb = null; a.rz = 0; } a.antre = []; a.sKe = 1; a.tunggu = 1e9; this.R[a.w].setState('idle'); }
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
  kepala() { const c = this.a.cegu, s = SAT * c.s; return [c.pos[0] + Math.sin(-c.rz) * 1.5 * s, c.pos[1] + (1.5 * Math.cos(c.rz) + c.q * 1.3 + (this.R.cegu.hopY || 0)) * s, c.pos[2] + .10 * s]; }

  /** Letak telapak kakinya selagi diam: di tempat singgahnya (ikut naik turun bersama air), atau di kepala Cegu. */
  diam(a) { if (a.naik) return this.kepala(); const q = T[a.di], p = this.letak(a.w, a.di); return [p[0], (q.air ? q.p[1] - RENDAM[a.w] * SAT * a.s : p[1]) + (q.air ? Math.sin(this.t * 1.7 + p[0] * 9) * .005 : a.di === 'rakit' ? Math.sin(this.t * 1.5) * .0026 : 0), p[2]]; }

  /* ---------- diketuk, dipegang, dilempar ---------- */
  kabar(w, apa, kuat = 1) { try { if (this.padaKabar) this.padaKabar(w, apa, kuat); } catch (e) { console.warn('ulah', e); } }
  kotak_() { const k = this.d.canvas; return this.kotak || { l: 0, t: 0, r: k.clientWidth, b: k.clientHeight }; }
  /** Bidang tempat boneka yang dipegang berada: sedikit di depan rakit, jadi tidak pernah masuk ke batu atau pohon. */
  get muka() { return this.d.kedalaman(T.rakit.p) - .26; }
  badanPx(a) { const q = this.d.proyeksi(a.pos); return (q ? q.px : 300) * SAT * a.s * (a.w === 'cegu' ? 1.86 : 1.32); }
  /** Satu ketukan: ia melonjak di tempat, lalu bertingkah. */
  ketuk(w) {
    const a = this.a[w], r = this.R[w]; if (!bebas(a) || this.sembunyi.has(w)) return false; this.kabar(w, 'ketuk');
    if (this.reduksi) { r.fidget(w === 'cegu' ? 'nod' : 'peek'); return true; }
    r.poke(.55); if (a.gerak) return true;
    if (!a.naik && T[a.di]?.air) this.d.percik(a.pos[0], T[a.di].p[1], a.pos[2], .5);
    a.vq = 5; a.gerak = { jenis: 'loncat', dari: a.pos.slice(), t: 0, ms: w === 'cegu' ? 540 : 470, tinggi: (w === 'cegu' ? .050 : .082) * a.s / KECIL, goyang: (Math.random() < .5 ? -1 : 1) * (w === 'cegu' ? .09 : .2) };
    this.nanti.push([this.t + (w === 'cegu' ? .6 : .52), () => { if (bebas(a) && !a.gerak) r.fidget(acak(GAYA[w])); }]); if (a.tunggu < 1.8) a.tunggu = 1.8; return true;
  }
  /** Jari mulai menyeretnya dari (x, y), px kanvas. false = sedang tidak bisa dipegang. */
  angkat(w, x, y) {
    const a = this.a[w], d = this.d, q = d.proyeksi(a.pos); if (!q || this.sembunyi.has(w)) return false;
    if (!a.gerak && !a.naik && T[a.di]?.air) d.percik(a.pos[0], T[a.di].p[1], a.pos[2], .6);
    a.gerak = null; a.antre = []; a.tb = null; a.naik = false; a.di = null; a.vq = 5.5; a.ryKe = 0;
    a.pg = { gx: x - q.x, gy: q.y - y, x, y, hx: x, hy: y, sx: q.x, sy: q.y, vx: 0, w: 0, dalam: d.kedalaman(a.pos) }; this.R[w].setState('happy'); this.kabar(w, 'angkat'); return true;
  }
  bawa(w, x, y) { const p = this.a[w].pg; if (p) { p.x = x; p.y = y; } }
  /** Dilepas dengan kecepatan jarinya (px per detik). Pelan = ditaruh di tempat singgah terdekat; cepat = dilempar. */
  lepas(w, vx = 0, vy = 0) {
    const a = this.a[w], p = a.pg; if (!p) return; a.pg = null; const K = this.kotak_(), H = K.b - K.t, laju = Math.hypot(vx, vy);
    if (this.reduksi) { a.rz = 0; this.tumpuk(); return; }
    if (laju < H * .5) { this.kabar(w, 'taruh'); this.pulang(a, p.sx, p.sy); return; }
    const k = Math.min(1, H * 3.3 / laju), hC = this.badanPx(a) * .5; vx *= k; vy *= k;
    a.tb = { x: p.sx - Math.sin(a.rz) * hC, y: p.sy - Math.cos(a.rz) * hC, vx, vy, dalam: p.dalam, t: 0, n: 0, duduk: 0, putar: w === 'ngunguk' && Math.abs(vx) > H * .8 ? -vx / H * 5.2 : 0 };
    this.kabar(w, 'lempar', laju / H); const l = w === 'cegu' ? 'ngunguk' : 'cegu'; if (bebas(this.a[l]) && !this.a[l].gerak && Math.random() < .6) this.R[l].fidget(l === 'cegu' ? 'earflap' : 'cheer');
  }
  /** Di tangan: badannya tertinggal sedikit dari jari dan berayun di bawahnya seperti bandul yang teredam. */
  dipegang(a, dt) {
    const p = a.pg, K = this.kotak_(), H = K.b - K.t, k = 1 - Math.exp(-dt * 26), x0 = p.hx; p.hx += (p.x - p.hx) * k; p.hy += (p.y - p.hy) * k; p.vx += ((p.hx - x0) / Math.max(dt, .001) - p.vx) * (1 - Math.exp(-dt * 18));
    const ke = clamp(-p.vx / (H * 2.2), -.6, .6); p.w += (120 * (ke - a.rz) - 7 * p.w) * dt; a.rz += p.w * dt; p.dalam += (this.muka - p.dalam) * (1 - Math.exp(-dt * 6));
    const c = Math.cos(a.rz), s = Math.sin(a.rz), u = this.badanPx(a); p.sx = clamp(p.hx - (c * p.gx - s * p.gy), K.l + u * .36, Math.max(K.l + u * .36, K.r - u * .36)); p.sy = clamp(p.hy + (s * p.gx + c * p.gy), K.t + u, K.b);
    a.pos = this.d.diKedalaman(p.sx, p.sy, p.dalam); a.ryKe = 0;
  }
  /** Di udara: jatuh, memantul di tepi kotaknya (paling banyak dua kali di lantai), duduk sebentar, lalu pulang. x, y = tengah badannya. */
  melayang(a, dt) {
    const f = a.tb, K = this.kotak_(), H = K.b - K.t, u = this.badanPx(a), hC = u * .5, r = u * (a.w === 'cegu' ? .40 : .36), e = a.w === 'cegu' ? .46 : .6, bentur = l => { if (l > H * .1) { a.vq = 5 * clamp(l / (H * 1.6), .25, 1); this.kabar(a.w, 'pantul', l / H); } };
    f.t += dt; f.dalam += (this.muka - f.dalam) * (1 - Math.exp(-dt * 6));
    if (f.duduk) { if ((f.duduk -= dt) <= 0) { this.pulang(a, f.x, K.b); return; } }
    else {
      f.vy += 2.5 * H * dt; f.x += f.vx * dt; f.y += f.vy * dt;
      if (f.x < K.l + r) { f.x = K.l + r; if (f.vx < 0) { bentur(-f.vx); f.vx *= -.72; f.putar *= -.6; } } else if (f.x > K.r - r) { f.x = Math.max(K.l + r, K.r - r); if (f.vx > 0) { bentur(f.vx); f.vx *= -.72; f.putar *= -.6; } }
      if (f.y < K.t + hC) { f.y = K.t + hC; if (f.vy < 0) { bentur(-f.vy); f.vy *= -.5; } }
      if (f.y >= K.b - hC) {
        const l = f.vy; f.y = K.b - hC; f.putar = 0; f.n++; a.vq = -5 * clamp(l / (H * 1.6), .3, 1);
        if (l > H * .34 && f.n < 3 && f.t < 5) { f.vy = -l * e; f.vx *= .8; this.kabar(a.w, 'pantul', l / H); } else { f.vx = f.vy = 0; f.duduk = .3; this.kabar(a.w, 'duduk'); }
      }
    }
    if (f.putar) a.rz += f.putar * dt; else a.rz += (Math.round(a.rz / TAU) * TAU + (f.duduk ? 0 : clamp(-f.vx / H * .22, -.3, .3)) - a.rz) * (1 - Math.exp(-dt * 12));      // sesudah menyentuh lantai ia tegak lagi
    a.pos = this.d.diKedalaman(f.x + Math.sin(a.rz) * hC, f.y + Math.cos(a.rz) * hC, f.dalam); a.ryKe = clamp(f.vx / H * .6, -.8, .8);
  }
  /** Kembali ke dunianya dari mana pun di layar (sx, sy = telapak kakinya): melompat ke tempat singgah yang paling dekat. Ngunguk yang dilepas di atas Cegu naik ke kepalanya. */
  pulang(a, sx, sy) {
    const d = this.d, c = this.a.cegu, lain = a.w === 'cegu' ? this.a.ngunguk : c; a.pg = a.tb = null; a.rz = Math.atan2(Math.sin(a.rz), Math.cos(a.rz)); a.tunggu = antara(1.4, 2.6); this.R[a.w].setState('idle');
    if (this.kumpulKe) { if (a.w === 'cegu') this.lompat(a, 'rakit', { ms: 620, tinggi: .16 }); else this.menumpang(a, 640); return; }
    if (a.w === 'ngunguk' && bebas(c) && !c.gerak) { const k = d.proyeksi(this.kepala()), t = this.diLayar('cegu'); if (k && t && Math.hypot(k.x - sx, k.y - sy) < t.tinggi * .5) { this.menumpang(a); a.tunggu = antara(3.5, 6); return; } }
    let ke = null, dekat = 1e9; for (const k in T) { const q = T[k]; if ((q.siapa && q.siapa !== a.w) || lain.di === k || Math.abs(q.p[0]) >= this.lebar) continue; const s = d.proyeksi(q.p); if (!s) continue; const j = Math.hypot(s.x - sx, s.y - sy); if (j < dekat) { dekat = j; ke = k; } }
    const K = this.kotak_(); this.lompat(a, ke || (a.w === 'cegu' ? 'rakit' : 'tepi1'), { ms: clamp(380 + dekat / (K.b - K.t) * 760, 440, 880) });      // dari depan layar ke tempatnya: tidak pernah lebih dari sekejap
  }

  /* ---------- pilih ulah berikutnya ---------- */
  pilih(a) {
    const lain = a.w === 'cegu' ? this.a.ngunguk : this.a.cegu, boleh = k => !T[k].siapa || T[k].siapa === a.w, kosong = k => lain.di !== k, tampak = k => Math.abs(T[k].p[0]) < this.lebar;
    if (a.w === 'ngunguk') {
      if (!bebas(this.a.cegu)) { if (!a.naik && Math.random() < .5) this.R.ngunguk.fidget('cheer'); a.tunggu = 1; return; }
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
    if (a.pg) return this.dipegang(a, dt); if (a.tb) return this.melayang(a, dt);
    if (!g) {
      a.ryKe = 0; a.rz *= 1 - Math.min(1, dt * 9); a.pos = this.diam(a); if (!a.naik) { const q = T[a.di]; if (q.air && this.t > a.masuk) { a.masuk = this.t + antara(1.1, 1.9); this.d.percik(a.pos[0], q.p[1], a.pos[2], .16); } }
      if (!this.kumpulKe && !this.reduksi && (a.tunggu -= dt) <= 0 && this.t > (a.w === 'cegu' && this.a.ngunguk.gerak?.jenis === 'tumpang' ? 1e9 : 0)) this.pilih(a);
      else if (this.reduksi && (a.tunggu -= dt) <= 0) { a.tunggu = antara(6, 11); r.fidget(a.w === 'cegu' ? acak(['slowblink', 'nod']) : 'peek'); }
      return;
    }
    g.t += dt * 1000; const u = clamp(g.t / g.ms);
    if (g.jenis === 'loncat') {                                                                          // diketuk: melonjak di tempat (juga di kepala Cegu)
      const p = this.diam(a); a.pos = [p[0], p[1] + 4 * g.tinggi * u * (1 - u), p[2]]; a.rz = g.goyang * Math.sin(u * TAU) * (1 - u);
      if (u >= 1) { a.gerak = null; a.rz = 0; if (a.naik) { a.vq = -3.4; this.a.cegu.vq = -3.6; } else this.mendarat(a); }
    } else if (g.jenis === 'lompat' || g.jenis === 'tumpang') {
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
      const g = a.gerak, P = r.pose, k = a.w === 'cegu' ? .45 : 1, t = this.t;
      if (!bebas(a)) {                                                                                   // di tangan: tangan ke atas, kaki menjuntai; di udara: semuanya berkibar
        const z = a.tb && !a.tb.duduk ? 1 : 0, y = Math.sin(t * (z ? 17 : 7.5)), m = a.w === 'cegu' ? .7 : 1; P.arm_L.rz = -(2.2 + .35 * y * z) * m; P.arm_R.rz = (2.2 - .35 * y * z) * m;
        if (P.leg_L) { P.leg_L.rx = -.5 + y * .45; P.leg_R.rx = -.5 - y * .45; } if (P.foot_L) { P.foot_L.rx = y * .5; P.foot_R.rx = -y * .5; } if (P.ear_L && a.w === 'cegu') { P.ear_L.rz = (P.ear_L.rz || 0) + .3 + .22 * y * z; P.ear_R.rz = (P.ear_R.rz || 0) - .3 - .22 * y * z; } continue;
      }
      if (!g) continue;
      if (g.jenis === 'renang') { P.arm_L.rz = -.9 * k - Math.sin(t * 7) * .5 * k; P.arm_R.rz = .9 * k + Math.sin(t * 7 + 1.5) * .5 * k; }
      else { const v = Math.sin(Math.PI * clamp(g.t / g.ms)); P.arm_L.rz = -(.4 + 1.9 * v) * k; P.arm_R.rz = (.4 + 1.9 * v) * k; if (P.leg_L) { P.leg_L.rx = -.5 * v + Math.sin(t * 13) * .3; P.leg_R.rx = -.5 * v - Math.sin(t * 13) * .3; } if (P.ear_L && a.w === 'cegu') { P.ear_L.rz = (P.ear_L.rz || 0) + .35 * v; P.ear_R.rz = (P.ear_R.rz || 0) - .35 * v; } if (g.putar) pn.py = 0; }
    }
    const noda = []; for (const a of [n, c]) { if (a.naik || !bebas(a) || this.sembunyi.has(a.w)) continue; const g = a.gerak, di = T[a.di], y = g ? lerp(g.dari[1] + (g.ke ? 0 : 0), di ? di.p[1] : a.pos[1], clamp(g.t / g.ms)) : di.p[1], tinggi = Math.max(0, a.pos[1] - y); if (g?.jenis === 'tumpang' || g?.jenis === 'luncur') continue; if (!di.air || g) noda.push([a.pos[0], (g ? di.p[1] : y), a.pos[2] + .008, SAT * a.s * (a.w === 'cegu' ? .74 : .52) * (1 - clamp(tinggi * 1.2, 0, .5)), .5 * (1 - clamp(tinggi * 2.4, 0, .75)) * (g && g.jenis !== 'loncat' ? clamp(g.t / g.ms * 1.6 - .5) : 1)]); }
    const tempat = a => ({ dunia: a.pos, ry: a.ry, rz: a.rz, rx: a.rx, s: a.s, atas: !bebas(a) || (a.naik && !bebas(c)), muka: T[a.naik ? c.di : a.di]?.air ? T[a.naik ? c.di : a.di].p[1] : LV[5] }), rk = T.rakit.p;
    const places = { noda, ngunguk: tempat(n), cegu: tempat(c), rakit: { dunia: [rk[0], rk[1] + Math.sin(this.t * 1.5) * .0026 + (c.di === 'rakit' && !c.gerak ? c.q * .02 : 0), rk[2]], s: .86 + .14 * clamp((c.s - KECIL) / (1 - KECIL)), rx: .03 * Math.sin(this.t * 1.1), rz: .025 * Math.sin(this.t * .9), muka: LV[5] } }; for (const w of this.sembunyi) delete places[w]; return { poses: { ngunguk: N.pose, cegu: C.pose }, places };
  }
  /** Titik singgah di layar, untuk melompat-lompat di atas kolam (js/pintu.js). */
  titik(nama) { return this.d.proyeksi(T[nama].p); }
  cebur(nama, kuat = 1) { const p = T[nama].p; this.d.percik(p[0], p[1], p[2], kuat); }
  /** Letak telapak kaki dan tinggi badan di layar (px kanvas), untuk tombol sentuh dan peralihan halaman. */
  diLayar(w) { const a = this.a[w], q = this.d.proyeksi(a.pos); if (!q) return null; const tinggi = q.px * SAT * a.s * (w === 'cegu' ? 1.86 : 1.32); return { x: q.x, y: q.y, tinggi }; }
}
