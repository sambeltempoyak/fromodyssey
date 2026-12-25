// Air terjun Mata Jitu di belakang semua halaman (sejak 1.24).
//
// Satu lapisan tetap (#latar) di bawah seluruh aplikasi: gambar diam lebih dulu, lalu dunia 3D-nya (js/mata-jitu/dunia.js) kalau halaman depan
// pernah dibuka. Di halaman depan ia jernih dan bergerak penuh; di halaman lain disaring toska tua → oranye muda dan dibuat sangat hemat:
// separuh resolusi, 12 gambar per detik, berhenti saat digulir, saat membaca atau belajar, dan sesudah 25 detik tanpa sentuhan.
//
//   latar.nyalakan(maju) → Promise<Dunia|null>   memuat dunianya sekali; null = perangkat ini hanya mendapat gambarnya
//   latar.depan(isi)     halaman depan: isi(dt) → { poses, places } dipanggil tiap gambar; 'luar' = yang lain yang menggambar (permainan)
//   latar.dalam()        halaman lain · latar.istirahat() sesudah tertutup penuh · latar.salinan() → salinan diam untuk "foto" halaman lama (js/pindah.js)
//
// Sejak 1.41 tekstur besarnya juga dikembalikan ke kartu grafis selama halaman lain terbuka (lepas()), dan dipasang lagi sebelum kembali (pulih()):
// yang disimpan hanya berkas padatnya. Bentuk, program, dan boneka-bonekanya tetap ada, jadi pulangnya sepersekian detik, bukan memuat dari awal.
import { buildGraph } from '../lib/ngunguk-cegu/geo.js';
import { CHARACTERS, sizeScale } from '../lib/ngunguk-cegu/characters.js';
import { kurangiGerak } from './badan.js';

export const aset = n => new URL('../assets/mata-jitu/' + n, import.meta.url).href;
const hp = () => Math.min(innerWidth, innerHeight) <= 820;
const ponsel = matchMedia('(max-width: 820px), (max-height: 500px)');      // HP: lukisan cahaya di balik hutan; laptop: lukisan cahaya saja
const hemat = () => !!(navigator.connection && navigator.connection.saveData) || (navigator.deviceMemory || 8) <= 3;
const DIAM = 25e3, KOSONG = {};
/** Tekstur besar air terjunnya, sama dengan yang dimuat Dunia.muat(): nama di d.X → [berkas, dengan mipmap]. Derau (N) dan papan namanya kecil dan dihitung sendiri: dibiarkan. */
const KULIT = d => { const k = d.kecil ? '-1k.webp' : '-2k.webp', q = { tanah: ['tanah' + k, true], daun: ['daun' + k, true], atas: ['atas.webp', true], air: ['air.png', false], kaki: ['kaki.png', false] }; if (d.hutan) q.hutan = ['hutan.webp', true]; return q; };

class Latar {
  constructor() {
    const el = this.el = document.createElement('div'); el.id = 'latar'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<picture><source media="(min-width: 821px) and (min-height: 501px)" srcset="' + aset('sampul-lebar.webp') + '"><img alt="" src="' + aset('sampul.webp') + '"></picture><canvas></canvas><div class="lt-saring"></div><div class="lt-logo"></div>';
    document.body.prepend(el); document.documentElement.classList.add('ada-latar');
    this.kanvas = el.querySelector('canvas'); this.dunia = null; this.janji = null; this.isi = null; this.diDepan = false; this.sentuhan = this.gulir = 0; this.mutu = 1; this.lambat = 0; this.bekal = {};
    this.putar = this.putar.bind(this);
    const hidup = () => { this.sentuhan = performance.now(); this.bangun(); };
    for (const e of ['pointerdown', 'pointermove', 'keydown']) addEventListener(e, hidup, { passive: true });
    addEventListener('scroll', () => { this.gulir = performance.now(); hidup(); }, { passive: true });
    addEventListener('resize', () => { this.sekali = true; hidup(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) hidup(); });
    // jarinya baru menyentuh tombol Mata Jitu: teksturnya mulai dipasang selagi ia belum diangkat
    addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('a[href="#/depan"]')) this.pulih(); }, { passive: true });
    this.lembar();
  }

  nyalakan(maju = () => {}) {
    if (this.janji) return this.janji.then(d => d && this.pulih());
    return this.janji = (async () => {
      const { Dunia } = await import('./mata-jitu/dunia.js'); let d;
      try { d = new Dunia(this.kanvas, { aset: n => this.bekal[n] || aset(n), kecil: hemat(), reduksi: kurangiGerak() }); for (const w of ['ngunguk', 'cegu']) d.add(w, buildGraph(CHARACTERS[w], { quality: hp() ? .8 : 1 }), { scale: sizeScale(w) }); }
      catch (e) { console.warn('latar: tanpa WebGL', e); return null; }
      d.latarHutan(ponsel.matches); ponsel.addEventListener('change', () => d.latarHutan(ponsel.matches).then(() => { this.sekali = true; this.bangun(); }).catch(e => console.warn('hutan', e)));
      d.padaHilang = () => { this.padam(); };
      await d.muat(maju); await d.latarHutan(d.hutan).catch(() => {}); if (d.hilang) return null;      // kartu grafisnya hilang selagi dimuat: js/jaga.js yang memulihkan
      document.fonts && document.fonts.ready.then(() => d.papanNama()); this.dunia = d; this.pasangMutu(); this.sekali = true; this.bangun(); this.pertajam();
      return d;
    })().catch(e => { console.warn('latar', e); this.janji = null; return null; });
  }
  /** Kartu grafisnya mengambil kembali kanvas ini: gambar diamnya yang tampil, aplikasi tetap jalan. */
  padam() { this.dunia = null; this.el.classList.remove('hidup'); dispatchEvent(new Event('fromodyssey:latar-hilang')); }

  depan(isi) { clearTimeout(this.hematT); clearTimeout(this.lepasT); this.diDepan = true; this.isi = isi; this.el.classList.remove('lepas'); this.el.classList.add('jernih'); this.pasangMutu(); this.lalu = 0; this.bangun(); this.pertajam(); }
  dalam() {
    this.diDepan = false; if (this.isi === 'luar') this.isi = null; this.el.classList.remove('jernih'); const d = this.dunia; if (d) { d.mode('beranda'); d.dekatKe = 1; d.tengok(0, 0); }
    this.sentuhan = performance.now(); clearTimeout(this.hematT); this.hematT = setTimeout(() => { this.isi = null; this.pasangMutu(); this.bangun(); }, 1600); this.bangun();      // halus dulu selama halamannya masuk
  }
  /** Sudah tertutup halaman lain (js/langit.js): berhenti menggambar, dan bingkai gambarnya dikembalikan ke kartu grafis (tepinya dihaluskan, jadi di laptop besarnya sampai 90 MB).
   *  Teksturnya tetap ada, jadi gambar pertama sesudah pulang langsung utuh: ukurannya dipasang lagi oleh draw(). */
  istirahat() { if (this.diDepan) return; this.isi = 'luar'; if (!this.dunia) return; this.kanvas.width = this.kanvas.height = 1; clearTimeout(this.lepasT); this.lepasT = setTimeout(() => this.lepas().catch(e => console.warn('latar: tidak dilepas', e)), hp() ? 1500 : 6000); }
  /** Kembalikan tekstur besarnya ke kartu grafis (HP: ± 50 MB, laptop dengan tekstur 4K: ± 190 MB). Berkas padatnya disimpan dulu (2,4 MB), supaya pulih() tidak perlu internet;
   *  kalau tidak bisa diambil, tidak ada yang dilepas. */
  async lepas() {
    const d = this.dunia; if (!d || !d.siap || this.diDepan || this.pulihJ) return;
    for (const [f] of Object.values(KULIT(d))) if (!this.bekal[f]) { const r = await fetch(aset(f)); if (!r.ok) throw new Error(f + ' ' + r.status); this.bekal[f] = URL.createObjectURL(await r.blob()); }
    if (this.diDepan || d !== this.dunia || !d.siap || d.gl.isContextLost()) return; const gl = d.gl, r = d.rt; d.siap = false; clearTimeout(this.tajamT); this.tajamT = 0; this.tajam = null;
    for (const n of ['tanah', 'daun', 'atas', 'air', 'kaki', 'hutan']) if (d.X[n]) { gl.deleteTexture(d.X[n]); d.X[n] = null; }
    if (r) { gl.deleteTexture(r.t); gl.deleteRenderbuffer(r.d); gl.deleteFramebuffer(r.f); d.rt = null; } this.el.classList.remove('hidup'); this.el.classList.add('lepas'); gl.flush();
  }
  /** Pasang lagi yang dilepas. → Dunia, atau null kalau tidak bisa (gambar diamnya yang tampil). Dipanggil nyalakan(), dan lebih awal begitu tombolnya disentuh. */
  pulih() {
    const d = this.dunia; clearTimeout(this.lepasT); if (!d || d.siap) return Promise.resolve(d);
    return this.pulihJ ||= (async () => {
      try {
        const q = Object.entries(KULIT(d)), im = await Promise.all(q.map(([, [f]]) => d.gambar(f))); if (d !== this.dunia || d.gl.isContextLost()) return null;
        for (let i = 0; i < q.length; i++) { d.X[q[i][0]] = await d.kirim(im[i], { mip: q[i][1][1] }); im[i].close?.(); } if (d !== this.dunia || d.gl.isContextLost()) return null; d.siap = true; if (d.hutan && !d.X.hutan) await d.latarHutan(true); this.sekali = true; this.bangun(); if (this.diDepan) this.pertajam(); else this.istirahat(); return d;
      } catch (e) { console.warn('latar: tidak pulih', e); this.padam(); return null; } finally { this.pulihJ = null; }
    })();
  }
  pasangMutu() { const d = this.dunia; if (!d) return; d.hemat = !this.diDepan; d.maxDpr = this.diDepan ? (hp() ? 2 : 1.75) * this.mutu : hp() ? 1 : .8; d.pantulan = this.mutu > .5; this.sekali = true; }

  /** Laptop: dibuka dengan tekstur 2K, lalu ditukar diam-diam dengan 4K sesudah adegannya jalan. HP tetap 2K: di layarnya bedanya tidak tampak, memorinya empat kali lipat. */
  pertajam() {
    const d = this.dunia; if (!d || !d.siap || !this.diDepan || ponsel.matches || hemat() || this.tajam === d || this.tajamT) return;
    this.tajamT = setTimeout(async () => {
      this.tajamT = 0; if (d !== this.dunia || !d.siap || !this.diDepan || /2g|3g/.test(navigator.connection?.effectiveType || '')) return; this.tajam = d;
      try { for (const n of ['tanah', 'daun']) if (!await d.rincikan(n, n + '-4k.webp')) return; this.sekali = true; this.bangun(); } catch (e) { console.warn('tekstur 4K', e); }
    }, 1500);
  }

  bangun() { if (!this.raf && this.dunia && this.dunia.siap && !document.hidden) this.raf = requestAnimationFrame(this.putar); }
  putar(now) {
    this.raf = 0; const d = this.dunia; if (!d || !d.siap || document.hidden || this.isi === 'luar') return;
    const dt = Math.min(.05, this.lalu ? (now - this.lalu) / 1000 : .016), k = document.body.classList;
    if (this.diDepan) {
      if (this.lalu) this.ukur(now - this.lalu); this.lalu = now; const q = this.isi ? this.isi(dt) : null; d.draw(q ? q.poses : KOSONG, q ? q.places : KOSONG);
    } else {
      const ramai = !!this.isi || k.contains('sedang-pindah') || Math.abs(d.dekatKe - d.dekat) > .01, diam = k.contains('reading') || k.contains('in-lesson') || kurangiGerak() || hemat() || now - this.sentuhan > DIAM;
      if (diam && !ramai && !this.sekali) { this.lalu = 0; return; }                                       // dibangunkan lagi oleh sentuhan berikutnya
      if (now - (this.lalu || 0) < (ramai ? 0 : 82) || (now - this.gulir < 180 && !this.sekali)) { this.raf = requestAnimationFrame(this.putar); return; }
      this.lalu = now; this.sekali = false; const q = this.isi ? this.isi(dt) : null; d.draw(q ? q.poses : KOSONG, q ? q.places : KOSONG);
    }
    if (!this.el.classList.contains('hidup')) this.el.classList.add('hidup');
    this.raf = requestAnimationFrame(this.putar);
  }
  /** Ponsel yang tersendat mendapat gambar lebih kecil, bukan gerak yang patah-patah. */
  ukur(ms) { if (ms > 200) return; this.rata = (this.rata || 16) * .96 + ms * .04; if (++this.lambat < 70) return; if (this.rata > 25 && this.mutu > .45) { this.mutu *= .78; this.pasangMutu(); } this.lambat = 0; }

  salinan() {
    const s = document.createElement('div'), g = this.el.querySelector('.lt-saring').cloneNode(); s.className = 'lt-salin'; let isi;
    try { if (this.dunia && this.dunia.siap) { this.dunia.draw(KOSONG, KOSONG); const k = this.kanvas; isi = document.createElement('canvas'); isi.width = Math.round(innerWidth / 2); isi.height = Math.round(innerHeight / 2); isi.getContext('2d').drawImage(k, 0, 0, isi.width, isi.height); } } catch (e) { isi = null; }
    s.append(isi || this.el.querySelector('picture').cloneNode(true), g); return s;
  }

  /** Lembar kertas halaman mulai di bawah judulnya: di judul, air terjunnya terlihat jernih. */
  lembar() {
    const app = document.getElementById('app'); if (!app) return;
    const ukur = () => { const t = app.querySelector('.tempat'); app.style.setProperty('--atap', t ? Math.round(t.offsetTop - app.offsetTop + t.offsetHeight) + 'px' : '0px'); };
    new MutationObserver(ukur).observe(app, { childList: true }); new ResizeObserver(ukur).observe(app); ukur();
  }
}
export const latar = new Latar();
