// Pindah halaman diantar Ngunguk & Cegu (sejak 1.20).
//
// Halaman baru selalu sudah jadi dan bisa dipakai di bawahnya; yang bergerak hanya "foto" halaman lama. Jadi Berta tidak pernah menunggu:
//   dorong  Kakak Cegu mendorong halaman lama ke samping dengan perutnya
//   ayun    Dedek Ngunguk berayun di sulur; halaman lama tersapu di belakangnya
//   berdua  Cegu mendorong, Ngunguk menumpang di kepalanya
//   prosot  Ngunguk menunggangi halaman lama sampai jatuh ke lantai      (masuk lebih dalam: pelajaran, rincian peluang, makalah, ruang di Kerja)
//   angkat  Cegu terbang dengan telinganya sambil mengangkat halaman lama (idem)
// Arahnya mengikuti urutan ruang (js/ruang.js): maju = halaman lama pergi ke kiri, mundur = ke kanan.
// Pindah cepat berturut-turut, atau bonekanya disembunyikan = geser singkat tanpa boneka. Kurangi gerak atau "Langsung" = tanpa animasi.
//
// app.js:  const t = foto(dari, ke);  …gambar halaman baru…  t && t.jalan();
// Boneka yang diseret lalu ditaruh di sebuah pintu juga mengantar ke sana: tombol pulau di kiri atas, pos di Kemah, atau batu pijakan di Belajar
// (batu tidak berpindah halaman, hanya membuka kartu pelajarannya; lihat bagian bawah).
// Melompat dari pulau ke pulau (Belajar, Mata Jitu, Kerja) bukan urusan berkas ini: itu js/pintu.js.
import { buildGraph } from '../lib/ngunguk-cegu/geo.js';
import { CHARACTERS, SIZE } from '../lib/ngunguk-cegu/characters.js';
import { PlushView } from '../lib/ngunguk-cegu/gl.js';
import { Rig } from '../lib/ngunguk-cegu/rig.js';
import { kurangiGerak, tepiLayar } from './badan.js';
import { tempat, mejaDari } from './ruang.js';
import { KAKI } from './hinggap.js';

/* ================= ke mana? (murni; diuji di tests/pindah.test.mjs) ================= */
/** null = tidak perlu diantar (halaman yang sama, atau hanya ganti bagian di dalamnya). arah = ke mana halaman lama pergi: -1 kiri, 1 kanan. */
export function rute(dari, ke) {
  const a = tempat(dari), b = tempat(ke);
  if (a.i < 0 || b.i < 0) return null;
  if (mejaDari(b.page) === a.page) return { gerak: 'masuk', arah: -1 };        // dari meja Kerja ke salah satu ruangnya
  if (a.i !== b.i) return { gerak: 'samping', arah: b.i > a.i ? -1 : 1 };
  if (a.dalam === b.dalam) return null;
  return b.dalam ? { gerak: 'masuk', arah: -1 } : { gerak: 'samping', arah: 1 };
}

/* ================= pilihan Berta ================= */
const KEY = 'fromodyssey.pindah';      // 'antar' (bawaan) | 'langsung'
export const caraPindah = () => { try { return localStorage.getItem(KEY) === 'langsung' ? 'langsung' : 'antar'; } catch (_) { return 'antar'; } };
export const pilihCara = v => { try { localStorage.setItem(KEY, v); } catch (_) {} };

/* ================= panggung ================= */
const hp = () => matchMedia('(max-width: 820px)').matches;
const jepit = (x, a, b) => Math.max(a, Math.min(b, x));
const halus = u => u * u * (3 - 2 * u);
const antara = (u, a, b) => jepit((u - a) / (b - a), 0, 1);
const LAIN = { ngunguk: 'cegu', cegu: 'ngunguk' };
/** Besar tubuh yang sebenarnya, Cegu = 1. Tiap boneka selalu memenuhi kanvasnya, jadi bedanya dibuat dari lebar kanvas (sejak 1.31; sama dengan --u di css/asisten.css). */
export const badan = w => SIZE[w];
let P = null, kini = null, terakhir = 0, giliran = Math.floor(Math.random() * 3);

class Panggung {
  constructor() {
    const el = this.el = document.createElement('div'); el.className = 'pindah'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<div class="pd-sulur"></div>' + ['cegu', 'ngunguk'].map(w => `<div class="pd-b" data-siapa="${w}"><div class="pd-k"><canvas></canvas></div></div>`).join('');
    document.body.append(el);
    this.sulur = el.querySelector('.pd-sulur'); this.aktor = {};
    for (const b of el.querySelectorAll('.pd-b')) {
      const w = b.dataset.siapa, view = new PlushView(b.querySelector('canvas'), { maxDpr: 2 });
      view.load(buildGraph(CHARACTERS[w], { quality: hp() ? 0.5 : 0.7 })); view.view.pitch = w === 'cegu' ? 0.14 : 0.06;
      b.querySelector('canvas').addEventListener('webglcontextlost', () => { if (P === this) this.buang(); });
      this.aktor[w] = { w, b, k: b.firstElementChild, view, rig: new Rig(w, { autoFidget: false }) };
    }
    this.putar = this.putar.bind(this);
  }
  /** Tampilkan boneka yang ikut; pose(rig, detik) menambah gerak anggota badan tiap frame. */
  nyalakan(ikut) {
    this.ikut = ikut; this.mulai = this.lalu = performance.now(); this.el.classList.add('on');
    for (const w in this.aktor) {
      const a = this.aktor[w], i = ikut[w]; a.b.classList.toggle('ada', !!i); if (!i) continue;
      a.b.style.width = i.w + 'px'; a.b.style.height = i.w * 1.16 + 'px'; a.view.view.yaw = i.hadap || 0; a.rig.setState(i.rasa || 'happy'); if (i.fidget) a.rig.fidget(i.fidget);
      a.rig.update(0.016); a.view.draw(a.rig.pose);
    }
    if (!this.raf) this.raf = requestAnimationFrame(this.putar);
  }
  putar(now) {
    this.raf = 0; if (!this.ikut) return;
    const dt = Math.min(0.05, (now - this.lalu) / 1000), t = (now - this.mulai) / 1000; this.lalu = now;
    for (const w in this.ikut) { const a = this.aktor[w], i = this.ikut[w]; a.rig.update(dt); if (i.pose) i.pose(a.rig.pose, t); a.view.draw(a.rig.pose); }
    this.raf = requestAnimationFrame(this.putar);
  }
  padam() { this.ikut = null; cancelAnimationFrame(this.raf); this.raf = 0; this.el.classList.remove('on'); }
  buang() { this.padam(); this.el.remove(); if (P === this) P = null; }
}

/** Dipanggil app.js saat senggang, sesudah asisten: bangun kedua boneka (sekali) supaya perjalanan pertama tidak tersendat. */
export function siapkan(asisten) {
  if (asisten) modulAsisten = asisten; pasangMenu();
  if (P || caraPindah() === 'langsung' || kurangiGerak()) return;
  try { P = new Panggung(); } catch (e) { console.warn('pindah: tanpa boneka', e); P = null; }
}

/* ================= boneka yang sedang tinggal di layar (js/asisten.js) ================= */
export const pojok = w => {
  const s = [...document.querySelectorAll('.asisten .as-stage, .rm-kawan .as-stage, .as-kawan .as-stage')].find(x => { const a = x.closest('[data-who]'); return a.dataset.who === w && !a.hidden && !a.matches('.away,.stage'); });
  const r = s && s.getBoundingClientRect(); return r && r.width && r.bottom > 0 && r.top < innerHeight ? { x: r.left + r.width / 2, y: r.bottom, w: r.width } : null;
};
let modulAsisten = null;
const penghuni = w => { try { return modulAsisten && modulAsisten.asistenBadan ? modulAsisten.asistenBadan(w) : null; } catch (_) { return null; } };
/** Panggung dengan kedua boneka, untuk js/pintu.js; dibangun kalau belum ada. null = tidak ada boneka. */
export const panggung = () => { if (!P) siapkan(); return P; };
const disembunyikan = () => { const p = document.querySelector('.as-peek'); return !!p && !p.hidden; };
/** Pinjam panggungnya untuk adegan kecil di halaman yang sama (js/sandung.js). null = sedang dipakai, bonekanya disembunyikan, atau Berta memilih "Langsung".
    Kalau ia pindah halaman di tengah adegan, foto() memanggil adegan.selesai(), jadi panggungnya selalu kembali tepat waktu. */
export function pinjam(adegan) { if (kini || caraPindah() === 'langsung' || disembunyikan() || !panggung() || P.ikut) return null; kini = adegan; return P; }
export const kembalikan = adegan => { if (kini === adegan) kini = null; };

/* ================= gerak: u 0..1 → letak halaman lama dan boneka =================
   A = { l, t, w, h } bidang halaman; lantai = y lantai; c = lebar boneka. x, y boneka = tengah telapak kaki. */
export const tr = (o) => `translate(${o.x.toFixed(1)}px,${o.y.toFixed(1)}px) translate(-50%,-92%) scale(${(o.s ?? 1).toFixed(3)})`;
export const kulit = (o) => `rotate(${(o.r || 0).toFixed(3)}rad) scale(${(o.sx ?? 1).toFixed(3)},${(o.sy ?? 1).toFixed(3)})`;
const maju = u => { const v = antara(u, 0.1, 1); return v < 0.5 ? 0.5 * (2 * v) ** 2.1 : 1 - 0.5 * (2 - 2 * v) ** 1.7; };

/** Awal perjalanan: dari tempat boneka tinggal (atau dijatuhkan) ia melompat ke tempat kerjanya; a 0..1. */
function dariRumah(o, d, c, a) {
  if (a >= 1) return; const g = halus(a);
  o.x = d.x + (o.x - d.x) * g; o.y = d.y + (o.y - d.y) * g - 4 * a * (1 - a) * c * 0.5; o.s = d.w / c + ((o.s ?? 1) - d.w / c) * g; o.r = (o.r || 0) * g;
}

const GERAK = {
  dorong({ A, lantai, c, arah, berdua, dari }) {
    const jauh = A.w + c * 0.9, kaki = 6;                                     // sesudah halaman habis, ia masih berjalan sampai keluar layar
    return { ms: hp() ? 820 : 980, f: u => {
      const e = maju(u), g = jauh * e, tepi = arah < 0 ? A.l + A.w - g : A.l + g, tekan = Math.sin(Math.PI * jepit(u / 0.9, 0, 1));
      const x = tepi - arah * c * (0.27 - 0.03 * tekan), l = Math.abs(Math.sin(e * kaki * Math.PI)), hop = l * c * 0.07;
      const cegu = { x, y: lantai - hop, r: arah * (0.13 * tekan) + Math.sin(e * kaki * Math.PI) * 0.045, sx: 1 - 0.06 * tekan + 0.03 * (1 - l), sy: 1 + 0.04 * tekan - 0.05 * (1 - l) };
      if (dari) dariRumah(cegu, dari, c, antara(u, 0, 0.2));
      const o = { lama: { x: arah * g, r: arah * tekan * 0.35 }, cegu };
      if (berdua) { const l2 = Math.abs(Math.sin((e * kaki - 0.22) * Math.PI)); o.ngunguk = { x: x - arah * c * 0.02, y: cegu.y - c * 0.78 - l2 * c * 0.1, s: badan('ngunguk'), r: arah * 0.1 - Math.sin(e * kaki * Math.PI) * 0.1, sx: 1.04 - 0.08 * l2, sy: 0.96 + 0.08 * l2 }; }
      return o;
    } };
  },
  ayun({ A, c, arah, dari }) {
    const naik = 0.9 * A.h, L = naik + A.h * 0.62, px = A.l + A.w / 2, py = A.t - naik, m = Math.max(Math.atan((A.w / 2 + 8) / naik), Math.asin(jepit((A.w / 2 + c * 0.7) / L, 0, 0.95)));
    const garis = (th, y) => px + Math.tan(th) * (y - py);                    // sulur menyapu halaman lama
    return { ms: hp() ? 900 : 1050, sulur: { px, py, L: L - c * 0.55 }, f: u => {
      const th = -arah * m * Math.cos(Math.PI * halus(u) * 0.5 + Math.PI * u * 0.5), v = Math.sin(Math.PI * u);
      const ngunguk = { x: px + Math.sin(th) * L, y: py + Math.cos(th) * L, r: -th - arah * 0.34 * v, sy: 1 + 0.07 * v, sx: 1 - 0.04 * v };
      if (dari) dariRumah(ngunguk, dari, c, antara(u, 0, 0.3));
      return { lama: { potong: { atas: garis(th, A.t) - A.l, bawah: garis(th, A.t + A.h) - A.l, sisi: arah }, x: arah * u * 26 }, sulur: th, ngunguk };
    } };
  },
  prosot({ A, lantai, c, dari, tx }) {
    const H = lantai - A.t;
    return { ms: hp() ? 900 : 1000, f: u => {
      const a = antara(u, 0, 0.3), b = antara(u, 0.24, 0.78), d = antara(u, 0.78, 1), g = b * b * (0.75 + 0.25 * b), y = A.t + H * g;
      const x0 = dari ? dari.x : tx, y0 = dari ? dari.y : A.t - c * 0.4, naik = dari ? a : 1;
      const mantul = d ? Math.abs(Math.sin(d * Math.PI * 2)) * (1 - d) : 0, gepeng = d ? Math.exp(-d * 5) * Math.cos(d * 14) : 0;
      return { lama: { y: H * g, r: Math.sin(b * 9) * 0.6 * (1 - b) },
        ngunguk: { x: x0 + (tx - x0) * halus(naik), y: b > 0 ? y + c * 0.07 * (1 - d) - mantul * c * 0.34 : y0 + (A.t - y0) * (1 - (1 - naik) ** 2), s: dari ? dari.w / c + (1 - dari.w / c) * halus(a) : 1,
          r: Math.sin(b * 16) * 0.12 * (1 - d), sx: 1 + gepeng * 0.24, sy: 1 - gepeng * 0.26 + (b && !d ? 0.06 : 0) } };
    } };
  },
  angkat({ A, lantai, c, dari, tx }) {
    const H = lantai - A.t, tinggi = c * 0.98;
    return { ms: hp() ? 1000 : 1100, f: u => {
      const b = antara(u, 0.06, 0.68), d = antara(u, 0.7, 0.9), e = antara(u, 0.9, 1), g = halus(b), y1 = lantai + tinggi * 0.72 * (1 - b) - H * g + (g * tinggi * 0.35);
      const jatuh = d * d, y = d ? y1 + (lantai - y1) * jatuh : y1, x0 = dari ? dari.x : tx, gepeng = e ? Math.sin(e * Math.PI) : 0;
      return { lama: { y: -H * antara(g, 0, 0.94) * 1.02, r: Math.sin(b * 12) * 0.5 * (1 - b) },
        cegu: { x: x0 + (tx - x0) * halus(antara(u, 0, 0.4)), y, s: dari ? dari.w / c + (1 - dari.w / c) * halus(antara(u, 0, 0.2)) : 1, r: Math.sin(u * 22) * 0.06 * (1 - e), sx: 1 + gepeng * 0.16 - (d && !e ? 0.05 : 0), sy: 1 - gepeng * 0.18 + (d && !e ? 0.08 : 0) } };
    } };
  },
  geser({ A, arah }) { return { ms: 220, f: u => ({ lama: { x: arah * (A.w + 20) * (1 - (1 - u) ** 2.4) } }) }; },
};

/* gerak anggota badan (menambah pose dari rig) */
const angkatTangan = (p, k, goyang = 0) => { p.arm_L.rz = -k - goyang; p.arm_R.rz = k + goyang; };
const POSE = {
  dorong: arah => (p, t) => { for (const s of ['L', 'R']) { p['arm_' + s].ry = (s === 'L' ? 1 : -1) * 0.7; p['arm_' + s].rz = (s === 'L' ? -1 : 1) * 0.5; } if (p.foot_L) { p.foot_L.rx = Math.sin(t * 24) * 0.5; p.foot_R.rx = -Math.sin(t * 24) * 0.5; } },
  ayun: () => (p, t) => { angkatTangan(p, 2.5); p.leg_L.rx = -0.5 + Math.sin(t * 9) * 0.35; p.leg_R.rx = -0.5 - Math.sin(t * 9) * 0.35; },
  prosot: () => (p, t) => { angkatTangan(p, 2.0, Math.sin(t * 26) * 0.35); p.leg_L.rx = -1.0; p.leg_R.rx = -1.0; },
  tumpang: () => (p, t) => { angkatTangan(p, 1.7, Math.sin(t * 18) * 0.4); p.leg_L.rx = -0.9; p.leg_R.rx = -0.9; },
  angkat: () => (p, t) => { angkatTangan(p, 1.25, Math.sin(t * 20) * 0.15); const f = Math.sin(t * 38) * 0.75; p.ear_L.rz = (p.ear_L.rz || 0) + 0.5 + f; p.ear_R.rz = (p.ear_R.rz || 0) - 0.5 - f; },
};

/* ================= satu perjalanan ================= */
// Guliran terakhir halaman yang sedang tampil. Saat hashchange datang, peramban kadang sudah menggulir ke tempat halaman berikutnya (tombol Kembali).
const skrol = { y: 0, hash: null, k: '' }, letak = new Map(), sesi = Date.now().toString(36);
let nomor = 0, sudahDigeser = false;      // sudahDigeser: peramban sendiri sudah menggeser halamannya (usap kembali di HP)
if (typeof window !== 'undefined') {
  window.addEventListener('scroll', () => { if (location.hash === skrol.hash) skrol.y = window.scrollY; }, { passive: true });
  window.addEventListener('popstate', e => { sudahDigeser = !!e.hasUAVisualTransition; });
}
/** app.js memanggil ini sesudah halaman tergambar. Tombol Kembali / Maju mengantar ke guliran yang tadi; setiap entri riwayat diberi nomor untuk itu. */
export function catat() {
  if (skrol.k) letak.set(skrol.k, skrol.y);
  const s = history.state, k = s && s.pd, lama = k && k !== skrol.k && letak.get(k);
  if (!k) { skrol.k = `${sesi}-${++nomor}`; try { history.replaceState({ ...s, pd: skrol.k }, ''); } catch (_) {} } else skrol.k = k;
  skrol.hash = location.hash; if (lama) pulihkan(lama, skrol.k); skrol.y = window.scrollY;
}
// isi halaman kadang datang belakangan (daftar peluang, bacaan): coba lagi sebentar, dan berhenti begitu Berta menggulir sendiri
function pulihkan(y, k) {
  let n = 0, stop = false; const henti = () => { stop = true; }, acara = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
  acara.forEach(a => window.addEventListener(a, henti, { passive: true, once: true }));
  const coba = () => { if (!stop && skrol.k === k) { window.scrollTo(0, y); if (Math.abs(window.scrollY - y) > 2 && n++ < 25) return setTimeout(coba, 60); } acara.forEach(a => window.removeEventListener(a, henti)); };
  coba();
}

let pesanan = null;       // boneka yang baru dijatuhkan di menu: { who, x, y, w }
/** Selesaikan perjalanan atau adegan kecil yang masih berlangsung (js/pintu.js memanggilnya sebelum melompat ke pulau lain). */
export function akhiri() { if (kini) kini.selesai(); pesanan = null; window.dispatchEvent(new Event('fromodyssey:pindah')); }
/** Panggil SEBELUM halaman lama dihapus. Mengembalikan { jalan() } atau null. */
export function foto(dari, ke) {
  if (kini) kini.selesai();
  window.dispatchEvent(new Event('fromodyssey:pindah'));      // kartu naik level ikut menutup
  const r = rute(dari, ke), minta = pesanan && performance.now() - pesanan.at < 1500 ? pesanan : null; pesanan = null;
  const usap = sudahDigeser; sudahDigeser = false;
  if (!r || usap || document.hidden || caraPindah() === 'langsung' || kurangiGerak() || document.body.classList.contains('reading') || !Element.prototype.animate) return null;
  const q = potret(); return q && new Perjalanan(r, q.A, q.lama, minta, { ngunguk: pojok('ngunguk'), cegu: pojok('cegu') });
}
let salinLangit = null;
/** js/app.js menitipkan salinan langitnya ke sini, supaya berkas ini tetap bisa dimuat tanpa layar (tests/pindah.test.mjs). */
export const titipLangit = f => { salinLangit = f; };
/** Foto mati halaman yang sedang tampil: { A: bidangnya, lama: elemennya }. Dengan langit di belakangnya, kecuali langit: false (js/pintu.js: langitnya diam, pulaunya yang bergeser). */
export function potret({ langit = true } = {}) {
  const app = document.getElementById('app'); if (!app || !app.firstElementChild) return null;
  const A = { l: 0, t: 0, w: document.documentElement.clientWidth, h: innerHeight };
  // foto = salinan mati dari #app, digeser setinggi gulirannya
  const lama = document.createElement('div'), isi = app.cloneNode(true), y = skrol.y, q = app.getBoundingClientRect();
  lama.className = 'pd-lama'; lama.setAttribute('aria-hidden', 'true'); isi.removeAttribute('id'); isi.inert = true;
  salin(app, isi);
  isi.querySelectorAll('#langit,.asisten,script,iframe,video,audio').forEach(n => n.remove());
  isi.querySelectorAll('[id]').forEach(n => { if (n.id !== 'scene') n.removeAttribute('id'); });
  isi.querySelectorAll('img').forEach(n => { n.decoding = 'sync'; n.loading = 'eager'; });
  Object.assign(isi.style, { position: 'absolute', left: q.left - A.l + 'px', top: -y + 'px', width: q.width + 'px', margin: 0 });
  Object.assign(lama.style, { left: A.l + 'px', top: 0, width: A.w + 'px', height: A.h + 'px' });
  if (langit && salinLangit) lama.append(salinLangit()); lama.append(isi); return { A, lama };
}

// cloneNode tidak membawa isi kanvas dan ketikan. Kanvas WebGL sudah kosong lagi sesudah tampil, jadi pemiliknya melukisnya sekali lagi (kanvas.segar, js/ruang-koleksi.js)
function salin(a, b) {
  const pilih = 'canvas,input,textarea,select', A = a.querySelectorAll(pilih), B = b.querySelectorAll(pilih);
  A.forEach((n, i) => { const m = B[i]; if (!m) return; try { if (n.tagName === 'CANVAS') { if (n.segar) n.segar(); if (n.width && n.height) m.getContext('2d').drawImage(n, 0, 0); } else if (n.type !== 'file') { m.value = n.value; m.checked = n.checked; } } catch (_) {} });
}

class Perjalanan {
  constructor(r, A, lama, minta, asal = {}) { Object.assign(this, { r, A, lama, minta, asal, anim: [] }); }
  jalan() {
    const { r, A, lama, minta, asal } = this, t0 = performance.now(), cepat = t0 - terakhir < 1600 && !minta; terakhir = t0; kini = this;
    document.body.append(lama); document.body.classList.add('ada-foto');
    lama.addEventListener('pointerdown', () => this.selesai());                       // mengetuk halaman lama = selesaikan sekarang
    const boneka = P && !cepat && !disembunyikan(), lantai = tepiLayar().bottom;
    let nama = 'geser', siapa = [];
    if (boneka) {
      const tinggal = ['ngunguk', 'cegu'].filter(pojok), utama = minta ? minta.who : null, n = giliran++;
      if (r.gerak === 'samping') nama = utama ? (utama === 'cegu' ? 'dorong' : 'ayun') : ['dorong', 'ayun', 'berdua'][n % 3];
      else nama = (utama || (n % 2 ? 'cegu' : 'ngunguk')) === 'cegu' ? 'angkat' : 'prosot';
      siapa = { dorong: ['cegu'], ayun: ['ngunguk'], berdua: ['cegu', 'ngunguk'], angkat: ['cegu'], prosot: ['ngunguk'] }[nama];
      this.tinggal = tinggal;
    }
    const c = (hp() ? jepit(A.w * 0.4, 130, 170) : 220) * (siapa.length === 1 ? badan(siapa[0]) : 1);      // lebar kanvas; semua gerak di GERAK dihitung dari sini
    this.siapa = siapa; this.c = c; this.lantai = lantai;
    const dari = siapa.length === 1 ? (minta && { x: minta.x, y: Math.min(minta.y, lantai), w: minta.w }) || asal[siapa[0]] || pojok(siapa[0]) : null;
    // turun di tengah, kecuali yang satunya sedang berdiri di situ
    const lain = siapa.length === 1 && pojok(LAIN[siapa[0]]), tx = A.l + A.w * (lain && Math.abs(lain.x - A.l - A.w / 2) < c * 0.8 ? 0.27 : 0.5);
    const G = GERAK[nama === 'berdua' ? 'dorong' : nama]({ A, lantai, c, arah: r.arah, berdua: nama === 'berdua', dari, tx });
    this.nama = nama;
    // boneka yang sama tidak boleh tampil dua kali: yang di pojok disembunyikan selama ia mengantar
    for (const w of siapa) { document.body.classList.add('pindah-' + w); sapa(w, b => b.rumah()); }
    // Yang tidak mengantar, di halaman berpulau (sejak 1.33): js/asisten.js sudah menaruhnya di pulau itu, padahal foto halaman lama masih menutupinya.
    // Kalau tadi ia kelihatan, ia terbang ke sana dari tempatnya tadi. Kalau tadi tidak kelihatan (di pelajaran), ia menunggu di atas layar dan turun begitu halaman lamanya pergi.
    this.susul = [];
    if (document.body.classList.contains('hinggap')) for (const w of ['ngunguk', 'cegu']) if (!siapa.includes(w)) sapa(w, b => {
      const a = asal[w], q = pojok(w); if (!a) { b.taruh(q ? q.x : b.x, -b.w * 1.3); b.ditahan = true; this.susul.push(w); return; }      // ditahan: guliran halaman tidak memanggilnya pulang (js/asisten.js: kePulau)
      b.taruh(a.x, a.y - a.w * KAKI); if (!b.dirumah) { b.el.classList.add('melayang'); b.pulang({ cara: 'terbang' }); }
    });
    if (siapa.length) {
      const hadap = -r.arah * 0.55, ikut = {};      // menghadap ke arah perginya
      for (const w of siapa) ikut[w] = { w: c, hadap: nama === 'dorong' || nama === 'berdua' ? hadap * (w === 'cegu' ? 1.5 : 1) : nama === 'ayun' ? hadap : 0,
        fidget: nama === 'angkat' ? 'earflap' : null, pose: POSE[nama === 'berdua' ? (w === 'cegu' ? 'dorong' : 'tumpang') : nama](r.arah) };
      P.nyalakan(ikut); document.body.classList.add('sedang-pindah');
    }
    // contoh gerakan jadi keyframe: peramban yang menjalankannya, jadi tetap mulus walau halaman baru sedang memuat
    const N = Math.max(8, Math.round(G.ms / 30)), F = Array.from({ length: N + 1 }, (_, i) => G.f(i / N)), o = { duration: G.ms, fill: 'both', easing: 'linear' };
    this.anim.push(lama.animate(F.map(k => ({ transform: `translate(${(k.lama.x || 0).toFixed(1)}px,${(k.lama.y || 0).toFixed(1)}px) rotate(${(k.lama.r || 0).toFixed(3)}deg)`,
      ...(k.lama.potong ? { clipPath: potong(k.lama.potong, A) } : {}) })), o));
    if (G.sulur) {
      const s = P.sulur; s.classList.add('ada'); Object.assign(s.style, { left: G.sulur.px + 'px', top: G.sulur.py + 'px', height: G.sulur.L + 'px' });
      this.anim.push(s.animate(F.map(k => ({ transform: `translateX(-50%) rotate(${(-k.sulur).toFixed(4)}rad)` })), o));
    }
    for (const w of siapa) {
      const a = P.aktor[w]; this.anim.push(a.b.animate(F.map(k => ({ transform: tr(k[w]) })), o), a.k.animate(F.map(k => ({ transform: kulit(k[w]) })), o));
    }
    this.akhir = F[N];
    this.anim[0].finished.then(() => this.pulang()).catch(() => {});
  }
  /** Halaman lama sudah pergi. Yang mengantar kembali ke tempatnya: melompat ke pojok, atau muncul lagi dari tepi layar. */
  async pulang() {
    if (kini !== this) return;
    this.lama.remove(); document.body.classList.remove('ada-foto'); if (P) P.sulur.classList.remove('ada'); this.turun();
    if (!this.siapa.length || !P) return this.selesai();
    const w = this.siapa[0], a = this.akhir[w], A = this.A, luar = a.x < A.l - this.c * 0.3 || a.x > A.l + A.w + this.c * 0.3 || this.siapa.length > 1;
    if (luar) { this.selesai(); if (this.tinggal.some(x => this.siapa.includes(x))) this.masukLagi(); return; }
    let ke = pojok(w); const ada = !!ke;
    if (!ke) ke = { x: a.x < A.l + A.w / 2 ? A.l - this.c : A.l + A.w + this.c, y: this.lantai, w: this.c };
    const N = 14, o = { duration: ada ? 380 : 460, fill: 'both', easing: 'linear' }, s1 = ke.w / this.c, akt = P.aktor[w];
    akt.rig.poke(0.6);
    const F = Array.from({ length: N + 1 }, (_, i) => { const u = i / N; return { x: a.x + (ke.x - a.x) * u, y: a.y + (ke.y - (ada ? 0.04 * ke.w : 0) - a.y) * u - 4 * u * (1 - u) * this.c * 0.55, s: 1 + (s1 - 1) * u }; });
    this.anim.push(akt.b.animate(F.map(k => ({ transform: tr(k) })), o), akt.k.animate([{ transform: 'scale(1.1,.9)' }, { transform: 'scale(.94,1.06)', offset: 0.3 }, { transform: 'scale(1)' }], o));
    await this.anim[this.anim.length - 2].finished.catch(() => {});
    if (kini !== this) return;
    this.selesai(); if (ada) sapa(w, b => b.remas(0.7));
  }
  masukLagi() {      // dari tepi layar yang paling dekat dengan rumahnya
    if (document.querySelector('.asisten.docked')) return;      // di Rimba ia muncul dari lukisan
    for (const w of this.siapa) if (this.tinggal.includes(w)) sapa(w, b => { const W = document.documentElement.clientWidth; b.taruh(b.x > W / 2 ? W + b.w : -b.w, b.y); b.pulang({ cara: 'lompat', ms: 420 }); });
  }
  /** Yang menunggu di atas layar turun ke pulaunya. */
  turun() { for (const w of (this.susul || []).splice(0)) sapa(w, b => { b.ditahan = false; if (b.dirumah) return; b.el.classList.add('melayang'); b.pulang({ cara: 'lompat', ms: 520 }); }); }
  selesai() {
    if (kini === this) kini = null;
    this.anim.forEach(a => a.cancel()); this.lama.remove();
    if (P) { P.sulur.classList.remove('ada'); P.padam(); }
    document.body.classList.remove('ada-foto', 'sedang-pindah', 'pindah-ngunguk', 'pindah-cegu'); this.turun();
  }
}
const potong = (p, A) => p.sisi < 0 ? `polygon(-60px 0px,${p.atas.toFixed(1)}px 0px,${p.bawah.toFixed(1)}px ${A.h}px,-60px ${A.h}px)` : `polygon(${p.atas.toFixed(1)}px 0px,${A.w + 60}px 0px,${A.w + 60}px ${A.h}px,${p.bawah.toFixed(1)}px ${A.h}px)`;
/** Badan empuk boneka di pojok, kalau sedang ada (js/asisten.js). */
export function sapa(w, f) { const a = penghuni(w); if (a && (!w || a.who === w) && !a.badan.dipegang) f(a.badan, a); }

/* ================= naik level: kartu kecil dengan keduanya bersorak di atasnya (js/naik.js) ================= */
/** Tampilkan kedua boneka bersorak berdampingan di atas sebuah kartu. Mengembalikan fungsi penutup, atau null kalau panggung tidak ada / sedang dipakai. */
export function sorak(kartu) {
  if (!P || kini || kurangiGerak()) return null;
  const r = { left: kartu.offsetLeft, top: kartu.offsetTop, width: kartu.offsetWidth };      // letak akhirnya, bukan di tengah animasi muncul
  const c = hp() ? 124 : 156, o = { duration: 760, easing: 'linear', iterations: Infinity }, anim = [], ikut = {};
  for (const [w, geser, tunda] of [['ngunguk', -0.42, 0], ['cegu', 0.46, 190]]) {
    const b = c * badan(w); ikut[w] = { w: b, hadap: geser < 0 ? 0.25 : -0.25, pose: (p, t) => angkatTangan(p, 1.9, Math.sin(t * 15 + tunda) * 0.35) };
    const x = r.left + r.width / 2 + geser * c, a = P.aktor[w], F = Array.from({ length: 21 }, (_, i) => { const u = i / 20, h = Math.max(0, Math.sin(u * Math.PI * 1.25)); return { t: tr({ x, y: r.top + b * 0.06 - h * c * 0.17 }), k: kulit({ sx: 1.05 - 0.09 * h, sy: 0.93 + 0.12 * h }) }; });
    anim.push(a.b.animate(F.map(f => ({ transform: f.t })), { ...o, delay: -tunda }), a.k.animate(F.map(f => ({ transform: f.k })), { ...o, delay: -tunda }));
    document.body.classList.add('pindah-' + w);
  }
  P.nyalakan(ikut); const p = P;
  return () => { anim.forEach(a => a.cancel()); if (!kini) { p.padam(); document.body.classList.remove('pindah-ngunguk', 'pindah-cegu'); } };
}

/* ================= taruh boneka di sebuah pintu ================= */
// Selama boneka dipegang (.as-stage.dipegang, js/badan.js), pintu di bawah jari membesar; dilepas di situ = pergi ke sana, diantar boneka itu.
// Pintu = tombol pulau di kiri atas, pos di Kemah, dan batu pijakan di Belajar (batu: kartunya terbuka, halamannya tetap).
// Mendengar di window, tahap capture: jari "ditangkap" oleh bonekanya, dan yang di sini harus lebih dulu dari badan.js saat dilepas.
let menuTerpasang = false, jejak = [], incar = null, label = null, dipegang = null, petunjuk = 2;
function pasangMenu() {
  if (menuTerpasang) return; menuTerpasang = true;
  window.addEventListener('pointermove', e => {
    const st = document.querySelector('.as-stage.dipegang'); if (!st) { if (dipegang) usai(); return; }
    if (!dipegang) { dipegang = st; document.body.classList.add('bawa-boneka'); if (petunjuk-- > 0) tulis(document.querySelector('#app .dunia .node-in') ? 'Taruh di batu pijakan untuk membukanya' : document.querySelector('#app a.pintu') ? 'Taruh di salah satu pos untuk masuk' : 'Taruh di tombol pulau untuk melompat ke sana'); }
    jejak.push([performance.now(), e.clientX, e.clientY]); if (jejak.length > 8) jejak.shift();
    bidik(tautan(e.clientX, e.clientY));
  }, { capture: true, passive: true });
  window.addEventListener('pointerup', e => {
    if (!dipegang) return; const st = dipegang, a = incar, lempar = laju() > 900; usai(); if (!a || lempar) return;      // melintas cepat di atas menu = melempar, bukan menaruh
    const who = st.closest('[data-who]')?.dataset.who, r = st.getBoundingClientRect(), ke = a.getAttribute('href');
    st.dispatchEvent(new PointerEvent('pointercancel', { pointerId: e.pointerId, bubbles: true }));       // dilepas, bukan dilempar
    if (a.matches('.node-in')) {        // batu pijakan: kartunya terbuka (js/pulau.js), dan ia melompat ke belakang batu itu
      const id = a.parentNode.dataset.id; window.dispatchEvent(new CustomEvent('fromodyssey:batu', { detail: { id, who } }));
      for (const w of Object.keys(LAIN)) sapa(w, (b, o) => { if (!b.dirumah) b.pulang({ cara: 'lompat' }); if (w === who) { o.rig.setState('happy'); o.rig.fidget(w === 'cegu' ? 'nod' : 'cheer'); } }); return;
    }
    if (sudahDi(a)) return;             // sudah di sini: ia hanya melompat turun
    if (who in LAIN) pesanan = { who, x: r.left + r.width / 2, y: r.bottom, w: r.width, at: performance.now() };
    location.hash = ke;
  }, true);
  window.addEventListener('pointercancel', () => { if (dipegang) usai(); }, true);
}
const laju = () => { const t = performance.now(), k = jejak.filter(j => t - j[0] < 90), p = k[0], q = k[k.length - 1]; return k.length > 1 && q[0] > p[0] ? Math.hypot(q[1] - p[1], q[2] - p[2]) / (q[0] - p[0]) * 1000 : 0; };
const usai = () => { dipegang = null; jejak = []; bidik(null); document.body.classList.remove('bawa-boneka'); if (label) { label.remove(); label = null; } };
const sudahDi = a => { if (a.matches('.node-in')) return false; const ke = tempat(a.getAttribute('href')), di = tempat(location.hash); return ke.page === di.page && !di.dalam; };
function tautan(x, y) {
  let dekat = null, jarak = 1e9;
  for (const a of document.querySelectorAll('#hud a, #app a.pintu, #app .dunia .pulau:not([style*="hidden"]) .node-in')) {
    const r = a.getBoundingClientRect(), [atas, bawah] = a.closest('#hud') ? [8, 8] : [0, 0];
    if (!r.width || y < r.top - atas || y > r.bottom + bawah || x < r.left - 4 || x > r.right + 4) continue;
    const d = Math.hypot(x - (r.left + r.right) / 2, y - (r.top + r.bottom) / 2); if (d < jarak) { jarak = d; dekat = a; }
  }
  return dekat;
}
function bidik(a) {
  if (a === incar) return; if (incar) incar.classList.remove('pd-incar'); incar = a; if (!a) { if (label && label.dataset.tab) { label.remove(); label = null; } return; }
  a.classList.add('pd-incar'); const batu = a.matches('.node-in'), judul = batu && a.querySelector('.node-txt'), nama = batu ? (judul.firstChild ? judul.firstChild.textContent.trim() : '') : a.dataset.nama || (a.querySelector('span:not(.hl-cincin,.hl-isi)') || a).textContent.trim() || a.title;
  tulis(batu ? `Lepas untuk membuka: ${nama}` : sudahDi(a) ? `${nama}: kita sudah di sini` : `Lepas untuk ke ${nama}`, a);
}
function tulis(t, a) {
  if (!label) { label = document.createElement('div'); label.className = 'pd-label'; label.setAttribute('role', 'status'); document.body.append(label); }
  label.textContent = t; if (a) label.dataset.tab = '1'; else delete label.dataset.tab;
}
