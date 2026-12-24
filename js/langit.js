// Latar halaman dalam (sejak 1.29): lukisan cahaya yang sama dengan langit di halaman depan (js/mata-jitu/seni.js), dilukis di kanvas kecil
// lalu direntangkan. Air terjunnya sendiri tinggal di halaman depan; di halaman lain ia diistirahatkan supaya laptop tetap dingin.
//
//   langit.masuk()    halaman dalam: lukisannya tampil dan mengalir     langit.keluar()   halaman depan: disembunyikan
//   langit.salinan()  salinan diam untuk "foto" halaman lama (js/pindah.js)
//
// Sejak 1.32 lukisannya menjawab sentuhan seperti langit di halaman depan: tiap ketukan atau klik melepas satu cincin riak di bawah jari.
// Hemat: 20 gambar per detik (selama ada riak: tiap bingkai, supaya cincinnya mulus), berhenti saat membaca, saat tab tersembunyi, dan sesudah
// 45 detik tanpa sentuhan. Kurangi gerak = satu gambar diam, tanpa riak.
import { Seni } from './mata-jitu/seni.js';
import { latar } from './latar.js';
import { kurangiGerak } from './badan.js';

const JEDA = 1000 / 20, DIAM = 45e3;

class Langit {
  constructor() {
    this.gulir = 0;
    const el = this.el = document.createElement('div'); el.id = 'langit'; el.className = 'langit'; el.hidden = true; el.setAttribute('aria-hidden', 'true');
    this.kanvas = document.createElement('canvas'); el.append(this.kanvas); latar.el.after(el);
    this.seni = new Seni(this.kanvas); this.sentuhan = 0; this.lalu = 0; this.jam = Math.random() * 60;
    this.x = 0; this.y = 0; this.tx = 0; this.ty = 0; this.putar = this.putar.bind(this);
    // selama halaman masuk lewat pintu (js/pintu.js) lukisannya ikut di dalam halaman yang berayun, sesudah itu kembali ke belakang semuanya
    const app = document.getElementById('app');
    if (app) new MutationObserver(() => this.tempatkan(app)).observe(app, { attributes: true, attributeFilter: ['class'] });
    if (!this.seni.ada) return;
    this.kanvas.addEventListener('webglcontextlost', () => { this.seni.ada = false; this.kanvas.hidden = true; });      // gradasi di css/bingkai.css yang tampil
    const hidup = () => { this.sentuhan = performance.now(); this.bangun(); };
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { this.tx = e.clientX / innerWidth * 2 - 1; this.ty = 1 - e.clientY / innerHeight * 2; } hidup(); }, { passive: true });
    for (const n of ['pointerdown', 'keydown', 'scroll']) addEventListener(n, hidup, { passive: true });
    addEventListener('pointerdown', e => this.riak(e.clientX, e.clientY), { passive: true });
    addEventListener('resize', () => { this.ukur(); hidup(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) hidup(); });
  }
  /** Halaman yang masuk lewat pintu dipotong setinggi layar (css/latar.css), jadi guliran awalnya (this.gulir, dari js/app.js) dipindahkan ke dalamnya lalu dikembalikan. */
  tempatkan(app) {
    const pintu = app.classList.contains('pt-lembar'), y = this.gulir; if (pintu === (this.el.parentNode === app)) return;
    if (pintu) { app.prepend(this.el); if (y) { app.scrollTop = y; app.style.setProperty('--gulir', y + 'px'); } }
    else { latar.el.after(this.el); if (y) { app.scrollTop = 0; app.style.removeProperty('--gulir'); scrollTo(0, y); this.gulir = 0; } }
  }
  ukur() { this.seni.ukuran(Math.max(200, innerWidth / 4), Math.max(160, innerHeight / 4)); this.sekali = true; }

  masuk() {
    if (this.el.hidden) { this.el.hidden = false; if (this.seni.ada) { this.ukur(); this.lukis(); } this.sentuhan = performance.now(); }
    this.bangun();
    // js/latar.js masih menggambar air terjunnya 1,6 detik supaya pintunya mulus; sesudah itu tertutup lukisan ini, jadi biarkan ia istirahat
    clearTimeout(this.istirahat); this.istirahat = setTimeout(() => { if (!latar.diDepan) latar.isi = 'luar'; }, 1800);
  }
  keluar() { clearTimeout(this.istirahat); this.el.hidden = true; }

  /** Satu cincin riak di lukisannya, di titik layar (cx, cy). Saat membaca atau kalau gerak dikurangi lukisannya diam, jadi tidak beriak. */
  riak(cx, cy, kuat = 1) {
    if (this.el.hidden || !this.seni.ada || kurangiGerak() || document.body.classList.contains('reading')) return;
    const r = this.kanvas.getBoundingClientRect(); if (r.width && r.height) this.seni.sentuh((cx - r.left) / r.width * 2 - 1, 1 - (cy - r.top) / r.height * 2, kuat);
  }
  lukis() { if (this.seni.ada) this.seni.gambar(this.jam, this.x, this.y); }
  bangun() { if (!this.raf && this.seni.ada && !this.el.hidden && !document.hidden) this.raf = requestAnimationFrame(this.putar); }
  putar(now) {
    this.raf = 0; if (this.el.hidden || document.hidden || !this.seni.ada) return;
    const tenang = kurangiGerak(), diam = tenang || document.body.classList.contains('reading') || now - this.sentuhan > DIAM;
    if (diam && !this.sekali) { this.lalu = 0; return; }                                      // sentuhan berikutnya membangunkannya
    if (this.sekali || now - this.lalu >= (this.seni.riak ? 0 : JEDA)) {
      const dt = this.lalu ? Math.min(0.1, (now - this.lalu) / 1000) : 0, k = Math.min(1, dt * 2.2); this.lalu = now; this.sekali = false;
      if (!tenang) { this.jam += dt; this.x += (this.tx - this.x) * k; this.y += (this.ty - this.y) * k; }
      this.lukis();
    }
    this.raf = requestAnimationFrame(this.putar);
  }

  salinan() {
    const s = document.createElement('div'); s.className = 'langit lt-salin';
    if (this.el.hidden || !this.seni.ada) return s;                                           // gradasinya yang tampil
    const k = this.kanvas, c = document.createElement('canvas'); c.width = k.width; c.height = k.height;
    try { this.lukis(); c.getContext('2d').drawImage(k, 0, 0); s.append(c); } catch (_) { return s; }
    return s;
  }
}
export const langit = new Langit();
