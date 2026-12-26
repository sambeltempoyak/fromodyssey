// Versi Mata Jitu (0.3): permainannya berlangsung di kolam depan dunia.js; aturan dan fisikanya sama dengan 0.2.2.
// tangkap.js — "Tangkap, Kak!" · Ngunguk melompat, Cegu menangkap.
// Mengikuti kontrak lib/ngunguk-cegu/games/index.js: { id, judul, ikon, versi, mount(el, api) → { destroy() } }.
// api yang dipakai: rig(who) · stage(canvas, opsi) · aset(nama) · emit(peristiwa) · save(k, v) · load(k) · close()
//   stage() adalah satu-satunya tambahan pada kontrak: tuan rumah meminjamkan panggung berisi kedua boneka, permainan tidak menggambar boneka sendiri.
//
// Satuan: panggung selalu setinggi 720; x ke kanan, y ke atas dari permukaan air. Satu jari mengerjakan semuanya:
//   tarik (atau dorong ke atas) lalu lepas = Ngunguk terbang · geser = Cegu ikut jari.
// Ngunguk memeluk satu buah tiap lompatan; buah itu baru sampai di keranjang kalau Cegu menangkapnya.
// Tidak ada nyawa, waktu, skor, atau rekor. Meleset berarti tercebur, dan buahnya mengapung untuk kura-kura.

import { BUAH as LUKISAN_BUAH, sprite, taruh, sulur, tajuk, tanah, pakis, payung, helai, daunCatatan, keranjangBelakang, keranjangDepan, tunas, sayap, biji, notBalok } from './gambar.js';
import { clamp, lerp, RNG } from './kuas.js';
import { Bunyi, JUMLAH_NADA } from './bunyi.js';
import { KATA, JUDUL_USAI } from './kata.js';
import { Baru, cahaya, sinari, kilaui, barisBaru } from './baru.js';

const T = 720, TANAH = 96, LEBAR = 0.56, DT = 1 / 120;
const LUKISAN = { w: 1200, h: 1614, beo: [288, 132, 204, 134], tenggerX: 390, tenggerY: 246 };        // letak beo di lukisan (piksel gambar)
export const FISIKA = {
  g: 900, pelan: 0.52, batasPelan: 250, seret: 0.1, dinding: 0.7,          // gravitasi mengendur di puncak lompatan
  vMin: 560, vMax: 880, vDuduk: 460, vSamping: 300, dorongTepi: 270,
  pas: 0.97, pantulTengah: 0.92, pantulTepi: 0.76, lebarPas: 0.2,           // tenaga yang tersisa tiap pantulan
  kosong: 0.84,                                                              // pulang tanpa buah: pantulannya cepat reda, supaya segera bisa dilontarkan ke sulur lain
  separuh: 0.76, jangkau: 31, cepat: 440, bantu: 60,                         // lebar tangkapan (× U), jangkauan memetik, laju Cegu, laju Cegu kalau tidak disentuh
  goda: 520, jarakGoda: 105,                                                 // Ngunguk berbelok sendiri kalau melihat pisang
};
export const MUAT = 12, TUMBUH = 2.2, PULANG = 1.5;                           // isi keranjang · detik sampai sulur yang dipetik berbuah lagi · detik yang baru terbang pulang dari air
// Sejak 1.34 pohonnya berbuah yang sudah ada di Koleksi (js/koleksi.js): api.buah = [{ id, nama, latin, img }]. Bakso dan daun catatan tetap dilukis.
// Sejak 1.44 buah yang baru dilepas pelajarannya ikut tumbuh di sini, jarang dan bercahaya: api.koleksi, js/mata-jitu/baru.js. Ia jadi milik Berta begitu Cegu
// menangkap Ngunguk yang memeluknya. Kalau mereka tercebur, ia tidak hanyut: ia terbang pulang ke sulurnya.
const KOTAK = 50, SINAR = 46;                                                  // sisi terpanjang gambar buah, dan jari-jari cahaya yang baru, satuan panggung
const dariGambar = x => ({ nama: x.nama, img: x.img, lukis(g) { const k = KOTAK / Math.max(x.img.width, x.img.height), w = x.img.width * k, h = x.img.height * k; g.imageSmoothingQuality = 'high'; g.shadowColor = 'rgba(30,42,34,.35)'; g.shadowBlur = 3; g.drawImage(x.img, -w / 2, -h / 2, w, h); } });
// delapan sulur: [x dalam lebar panggung, dua kemungkinan tinggi dari lumut]. Tidak ada yang bertindihan, dan jalur lontaran di tengah bawah selalu kosong.
export const SULUR = [[.08, 262, 398], [.2, 318, 440], [.32, 284, 468], [.445, 400, 548], [.57, 452, 508], [.69, 350, 540], [.81, 276, 432], [.93, 344, 496]];

const halus = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const acak = a => a[Math.floor(Math.random() * a.length)];
class Pegas { constructor(k = 220, z = 0.38) { this.x = 0; this.v = 0; this.k = k; this.d = 2 * z * Math.sqrt(k); } maju(ke, dt) { this.v += (this.k * (ke - this.x) - this.d * this.v) * dt; this.x += this.v * dt; return this.x; } }

/* ---------- fisika murni (diuji terpisah, tanpa layar) ---------- */
/** Satu langkah terbang. Di puncak gravitasi mengendur sebentar, supaya ada waktu melihat dan bergeser. Mengembalikan -1/1 bila menyentuh tepi. */
export function langkahTerbang(n, dt, W, r = 26) {
  const F = FISIKA, k = F.pelan + (1 - F.pelan) * Math.min(1, Math.abs(n.vy) / F.batasPelan) ** 1.4;
  n.vy -= F.g * k * dt; n.vx *= 1 - F.seret * dt; n.x += n.vx * dt; n.y += n.vy * dt;
  if (n.x < r) { n.x = r; if (n.vx < 0) { n.vx *= -F.dinding; return -1; } }
  if (n.x > W - r) { n.x = W - r; if (n.vx > 0) { n.vx *= -F.dinding; return 1; } }
  return 0;
}
/** Pantulan di kepala Cegu. d = -1..1, letak jatuh dari tengah: di tengah hampir tanpa kehilangan, di tepi mengarah ke samping. */
export function pantulan(vx, vy, d) {
  const F = FISIKA, a = Math.abs(d), pas = a < F.lebarPas, e = pas ? F.pas : lerp(F.pantulTengah, F.pantulTepi, a);
  return { vy: Math.min(F.vMax, Math.abs(vy) * e), vx: clamp(vx * 0.42 + d * F.dorongTepi, -F.vSamping, F.vSamping), pas };
}
export const lontar = (aim, p) => ({ vx: clamp(aim, -1, 1) * FISIKA.vSamping, vy: lerp(FISIKA.vMin, FISIKA.vMax, clamp(p) ** 0.85) });
/** Di mana Ngunguk akan turun ke ketinggian y? */
export function ramalan(n, W, y, maks = 4) { const m = { x: n.x, y: n.y, vx: n.vx, vy: n.vy }; let t = 0; while (t < maks) { langkahTerbang(m, 1 / 60, W); t += 1 / 60; if (m.vy < 0 && m.y <= y) break; } return { x: m.x, t }; }

/* ---------- permainan ---------- */
class Permainan {
  constructor(el, api) {
    this.el = el; this.api = api; this.BUAH = { bakso: LUKISAN_BUAH.bakso }; for (const x of api.buah) this.BUAH[x.id] = dariGambar(x); this.jenis = api.buah.map(x => x.id); this.reduksi = !!api.reduced;
    this.simpanan = { ronde: 0, tahu: 0, suara: null, ...(api.load('tangkap') || {}) };
    this.bunyi = new Bunyi(); this.N = api.rig('ngunguk'); this.C = api.rig('cegu');
    for (const r of [this.N, this.C]) { r.autoFidget = false; r.setState('idle'); }
    this.fase = 'mulai'; this.t = 0; this.tFase = 0; this.akum = 0; this.tLalu = 0; this.hidup = true; this.jeda = false; this.lambat = 0; this.mutu = 1;
    this.n = { x: 200, y: 0, vx: 0, vy: 0, rz: 0, vrz: 0, ada: true, bawa: null }; this.lesat = 0; this.c = { x: 200, vx: 0 };
    this.qN = new Pegas(260, 0.32); this.qC = new Pegas(200, 0.34); this.miringC = new Pegas(120, 0.5); this.par = new Pegas(18, 1);
    this.jari = null; this.tarikan = null; this.tombol = { kiri: 0, kanan: 0, isi: 0 };
    this.serpih = []; this.gelombang = []; this.jatuhan = []; this.gelinding = []; this.kura = null; this.isi = []; this.lagu = []; this.buah = [];
    this.beo = { t: -1, angguk: 0 }; this.pulang = null;
    this.html(); this.ukur(true); this.pasangJari();
    this.baru = new Baru('buah', api.koleksi, x => { this.BUAH[x.id] = dariGambar(x); this.sp.buah[x.id] = sprite(84, 90, this.K, this.BUAH[x.id].lukis, 42, 46); });
    this.bingkai = this.bingkai.bind(this); this.raf = requestAnimationFrame(this.bingkai);
  }

  /* ---------- halaman ---------- */
  html() {
    const r = this.akar = document.createElement('div'); r.className = 'tk'; r.dataset.fase = 'mulai';
    r.innerHTML = `
            <div class="tk-panggung" tabindex="-1" role="application" aria-label="Tangkap, Kak! Tarik lalu lepas untuk melontarkan Ngunguk, geser untuk menggerakkan Cegu. Di papan tik: tahan spasi lalu lepas, dan tombol panah.">
        <canvas class="tk-tanah"></canvas><canvas class="tk-belakang"></canvas><canvas class="tk-depan"></canvas><canvas class="tk-tepi"></canvas>
        <p class="tk-ucap" data-who="ngunguk" hidden></p><p class="tk-ucap" data-who="cegu" hidden></p>
        <p class="tk-petunjuk" hidden></p><p class="tk-nama" hidden></p>
        <div class="tk-atas">
          <button type="button" class="tk-bulat" data-a="tutup" aria-label="Tutup permainan"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><span></span>
          <button type="button" class="tk-bulat" data-a="suara"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h3.5L12 18V6L7.5 10z"/><path class="tk-ada" d="M15.5 9.2a4 4 0 010 5.6M18 6.8a7.4 7.4 0 010 10.4"/><path class="tk-tiada" d="M15.5 9.5l5 5M20.5 9.5l-5 5"/></svg></button>
          <button type="button" class="tk-cukup" data-a="cukup">Cukup</button>
        </div>
        <section class="tk-kartu" hidden aria-label="Selesai bermain"><div class="tk-gulir"><h2></h2><div class="tk-panen" role="img"></div><button type="button" class="tk-lagu" data-a="dengar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V6l10-2v12"/><ellipse cx="6.6" cy="18" rx="2.6" ry="2.1"/><ellipse cx="16.6" cy="16" rx="2.6" ry="2.1"/></svg>Dengar lagunya</button><p class="tk-ket"></p>
          <div class="tk-baru2" hidden></div>
          <p class="tk-kata" data-who="ngunguk"></p><p class="tk-kata" data-who="cegu"></p>
          <p class="tk-biji"><canvas width="96" height="96" aria-hidden="true"></canvas><span></span></p></div>
          <div class="tk-tombol"><button type="button" class="tk-utama" data-a="lagi">Main lagi</button><button type="button" class="tk-kedua" data-a="selesai">Selesai</button></div></section>
        <button type="button" class="tk-lanjut" data-a="lanjut" hidden>Lanjut</button>
        <p class="tk-siar" aria-live="polite"></p>
      </div>`;
    this.el.appendChild(r); const $ = this.$ = s => r.querySelector(s); this.p = $('.tk-panggung');
    
    this.gambarnya = {}; for (const [k, f] of [['duduk', 'beo-duduk.webp'], ['badan', 'beo-badan.webp'], ['kura', 'kura.webp']]) { const im = new Image(); im.onload = () => { this.gambarnya[k] = im; }; im.src = this.api.aset(f); }
    this.g = {}; for (const k of ['tanah', 'belakang', 'depan', 'tepi']) this.g[k] = $('.tk-' + k).getContext('2d');
    try {                                                                                             // keduanya bertumpuk, bukan berdampingan, jadi empuknya diatur di sini dan sentuhan bawaan panggung dimatikan
      this.stage = this.api.stage(); this.stage.mode('beranda');
    } catch (e) { console.warn('tangkap: WebGL', e); this.stage = null; r.classList.add('tanpa-boneka'); }
    for (const q of [r, this.p]) q.addEventListener('scroll', () => { q.scrollTop = q.scrollLeft = 0; });                       // fokus papan tik tidak boleh menggeser panggung
    r.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) this.aksi(b.dataset.a); });
    this.tampilSuara(false);
  }
  aksi(a) {
    if (a === 'mulai-suara' || a === 'mulai-diam') { const s = a === 'mulai-suara' && this.bunyi.nyalakan(); this.simpan({ suara: s ? 1 : 0 }); this.tampilSuara(s); this.mulai(); }
    else if (a === 'suara') { const s = this.bunyi.hidup ? (this.bunyi.matikan(), false) : this.bunyi.nyalakan(); this.simpan({ suara: s ? 1 : 0 }); this.tampilSuara(s); if (s) this.bunyi.petik(4, 0.7); }
    else if (a === 'cukup') this.cukup();
    else if (a === 'lagi') this.lagi();
    else if (a === 'dengar') this.nyanyi();
    else if (a === 'lanjut') this.lanjut();
    else { this.siul?.henti(); this.api.close(); return; }
    this.p.focus({ preventScroll: true });
  }
  tampilSuara(s) { const b = this.$('[data-a=suara]'); b.setAttribute('aria-pressed', s ? 'true' : 'false'); b.setAttribute('aria-label', s ? 'Matikan suara' : 'Nyalakan suara'); this.$('[data-a=dengar]').hidden = !s || !this.lagu.length; }
  simpan(o) { Object.assign(this.simpanan, o); this.api.save('tangkap', this.simpanan); }

  ukur(awal) {
    const cw = this.akar.clientWidth || 390, h = this.akar.clientHeight || 700, w = Math.min(cw, h * LEBAR), lama = this.W;
    this.p.style.width = w + 'px'; this.S = h / T; const W = this.W = w / this.S;
    this.U = clamp(W * 0.19, 60, 74); this.duduk = this.U * 1.5; this.tN = this.U * 1.2; this.separuh = this.U * FISIKA.separuh; this.rN = this.U * 0.36;   // U = satu satuan boneka
    this.dpr = Math.min(window.devicePixelRatio || 1, 2) * this.mutu; const K = this.K = this.S * this.dpr;
    for (const k in this.g) { const c = this.g[k].canvas; c.width = Math.round(w * this.dpr); c.height = Math.round(h * this.dpr); }
    if (this.stage) { this.stage.mutu(this.mutu); this.stage.bingkai({ W, T, U: this.U, TANAH }); }
    const s = this.sL = Math.max(T / LUKISAN.h, W / LUKISAN.w) * 1.02; this.oxL = (W - LUKISAN.w * s) / 2; this.oyL = -4;      // lukisan setinggi panggung, di tengah
    
    this.tengger = { x: this.oxL + LUKISAN.tenggerX * s, y: this.oyL + LUKISAN.tenggerY * s };
    const sp = this.sp = { buah: {} }; for (const k in this.BUAH) sp.buah[k] = sprite(84, 90, K, this.BUAH[k].lukis, 42, 46);
    sp.buah.catatan = sprite(60, 70, K, daunCatatan, 30, 34); sp.payung = sprite(124, 92, K, payung, 62, 38); sp.kb = sprite(100, 100, K, keranjangBelakang, 50, 70); sp.kd = sprite(100, 100, K, keranjangDepan, 50, 70);
    sp.tunas = [0, 1, 2, 3, 4].map(i => sprite(60, 44, K, tunas(i), 30, 38)); sp.sayap = sprite(84, 54, K, sayap, 74, 38); sp.biji = sprite(14, 14, K, biji); sp.not = sprite(26, 30, K, notBalok);
    sp.helai = [0, 1, 2, 3, 4, 5].map(i => sprite(44, 30, K, helai(i, 24 + (i % 3) * 4), 6, 15)); sp.cahaya = cahaya(SINAR * K);
    let g = this.g.tepi; g.setTransform(K, 0, 0, K, 0, 0); g.clearRect(0, 0, W, T); if (w > cw - 2) tajuk(g, W);
    this.keranjang = { x: W - 48, y: -26, s: 0.92, q: this.keranjang?.q || new Pegas(240, 0.35) };
    if (awal) this.c.x = this.n.x = W / 2; else { const f = W / lama; this.c.x *= f; this.n.x *= f; for (const b of this.buah) this.letakkan(b); for (const b of [...this.gelinding, ...this.jatuhan, ...this.serpih, this.kura, this.payungLepas, this.pulang, this.naikDari, this.n.dari]) if (b) b.x *= f; if (this.elUcap) this.lebarUcap = this.elUcap.offsetWidth / this.S; }
  }
  Y(y) { return T - TANAH - y; }                                                                      // tinggi dari lumut → jarak dari atas
  siapkan(g) { g.setTransform(this.K, 0, 0, this.K, 0, 0); g.clearRect(0, 0, this.W, T); }

  /* ---------- pohon ---------- */
  jenisAcak() {
    if (this.baru.giliran(this.adaBaru())) return this.baru.id;
    if (!this.sudahBakso && this.jenis.length > 7 && Math.random() < 0.03) { this.sudahBakso = true; return 'bakso'; }
    const sepi = this.jenis.filter(k => !this.buah.some(b => b.ada && b.jenis === k)); return acak(sepi.length ? sepi : this.jenis);      // sedapat mungkin tiap sulur berbuah lain
  }
  susunBuah() {
    this.buah = []; this.sudahBakso = false; const atas = SULUR.map((_, i) => (i + (this.simpanan.ronde % 2)) % 2);
    SULUR.forEach((_, i) => this.buah.push(this.letakkan({ i, k: atas[i], jenis: null, ada: true, lahir: this.t + 0.3 + ((i * 5) % 8) * 0.1 })));
    for (const [, b] of this.buah.map(b => [Math.random(), b]).sort((p, q) => p[0] - q[0])) b.jenis = this.jenisAcak();
    // yang terakhir jadi miliknya pasti kelihatan; tempatnya digeser kalau sulur itu sedang dipakai yang baru
    const bisa = i => this.buah[i].jenis === this.baru.id ? this.buah[i + 1] : this.buah[i], akhir = this.jenis.includes(this.baru.emas) ? this.baru.emas : this.jenis[this.jenis.length - 1]; if (!this.buah.some(b => b.jenis === akhir)) bisa(5).jenis = akhir;
    if (!this.simpanan.catatan) bisa(2).jenis = 'catatan';
  }
  /** Yang baru sedang ada di pohon, di pelukan, atau terbang pulang? */
  adaBaru() { const id = this.baru.id; return !!id && (!!this.pulang || this.n.bawa?.jenis === id || this.buah.some(b => b.ada && b.jenis === id)); }
  tumbuhLagi(b) { this.buah.push(this.letakkan({ i: b.i, k: Math.random() < 0.75 ? 1 - b.k : b.k, jenis: this.jenisAcak(), ada: true, lahir: this.t + TUMBUH })); }
  letakkan(b) {
    const S = SULUR[b.i], r = RNG(b.i * 13 + b.k * 7 + 5)(); b.x = clamp(S[0] * this.W, 26, this.W - 26); b.y = S[1 + b.k]; b.acak = r; b.o ??= 0; b.vo ??= 0; b.p ??= new Pegas(150, 0.3);
    const px = (b.x - this.oxL) / this.sL; b.dahan = px > 205 && px < 500;                             // di bawah beo, sulurnya menggantung dari dahan di lukisan; selain itu dari tajuk
    b.x0 = b.x + (r - 0.5) * 14; b.y0 = b.dahan ? this.oyL + (px < 430 ? 258 + (px - 205) * 0.13 : 229) * this.sL : -6; return b;
  }
  nadaDari(y) { return clamp(Math.round((y - 255) / 300 * (JUMLAH_NADA - 2)) + 1, 0, JUMLAH_NADA - 1); }     // makin tinggi buahnya, makin tinggi nadanya

  /* ---------- babak: mulai → datang → siap ⇄ tarik → terbang → (siap | jatuh → naik → siap) → usai ---------- */
  pindah(f) { this.stage?.mode(f === 'mulai' ? 'beranda' : 'main'); this.fase = f; this.tFase = 0; this.akar.dataset.fase = f; }
  mulai() {
    this.susunBuah(); this.pindah('datang');
    this.lesat = 0.95; this.qC.v -= 4; this.stage?.cipratan(this.c.x, 0.7); this.bunyi.lompat(0.8); this.N.setState('happy'); this.C.fidget('nod');
    this.petunjuk('Geser jari. Cegu ikut.', 'Gerakkan tetikus. Cegu ikut.');
  }
  lagi() { if (this.adaBaru()) this.baru.pulang(); this.baru.ulang(); this.pulang = null; this.$('.tk-kartu').hidden = true; this.kartuTampil = false; this.siul?.henti(); this.isi = []; this.lagu = []; this.catatan = null; this.beo.t = -1; this.beo.sudah = 0; this.susunBuah(); this.naik(); }
  naik() { this.pindah('naik'); this.n.vx = this.n.vy = 0; this.naikDari = { x: this.n.x, y: Math.max(0, this.n.y) }; this.N.setState('idle'); }
  siap() {
    this.n.rz = this.n.vrz = 0; this.N.setState('idle'); this.pindah('siap'); this.$('[data-a=cukup]').disabled = false;
    if (this.mauUsai || this.isi.length + this.jatuhan.length >= MUAT) { this.mauUsai = true; return; }        // menunggu buah terakhir masuk keranjang, lalu usai()
    if (this.simpanan.tahu < 2) this.petunjuk('Tarik ke bawah, lalu lepas.', 'Tarik ke bawah lalu lepas, atau tahan spasi.');
  }
  mulaiTarik(id, x = 0, y = 0, sambung = false) { this.tarikan = { id, x0: x, y0: y, p: 0, aim: 0, sambung }; this.tombol.isi = 0; this.pindah('tarik'); }
  lepasTarik(batal) {
    const t = this.tarikan; this.tarikan = null; if (!t) return;
    if (batal || t.p <= 0.03) { this.pindah('siap'); if (!batal && !t.sambung) { this.N.poke(0.8); this.C.fidget('earflap'); this.bunyi.petik(2, 0.4); } return; }
    Object.assign(this.n, lontar(t.aim, t.p)); this.n.vrz = this.reduksi ? 0 : -t.aim * 1.6; this.qN.v = 5; this.qC.v = 6; this.ramal = null; this.pindah('terbang'); this.N.setState('happy'); this.bunyi.lompat(t.p); this.petunjuk(null);
    if (this.simpanan.tahu < 2) this.simpan({ tahu: this.simpanan.tahu + 1 }); this.ucap('ngunguk', 'lompat', 0.5); this.debu(this.c.x, this.duduk, 5);
  }
  cukup() { if (this.fase === 'usai' || this.fase === 'mulai') return; this.mauUsai = true; this.petunjuk(null); this.$('[data-a=cukup]').disabled = true; if (this.fase === 'tarik') { this.tarikan = null; this.pindah('siap'); } }
  usai() {
    this.mauUsai = false; this.petunjuk(null); this.pindah('usai'); this.kartuTampil = false; this.peluk = null; this.alasan = this.isi.length >= MUAT ? 'penuh' : this.isi.length ? 'cukup' : 'mampir';
    this.C.setState('happy'); this.N.setState('idle'); this.n.dari = { x: this.n.x, y: this.n.y };
    const ronde = this.simpanan.ronde + 1; this.simpan({ ronde });
    const sisa = this.buah.filter(b => b.ada && b.jenis !== 'catatan' && b.jenis !== this.baru.id && b.lahir < this.t), dekat = b => Math.abs(b.x - this.W * 0.55) + Math.abs(b.y - 450) * 0.5;                                      // beo mengambil satu, bijinya jatuh ke lumut
    Object.assign(this.beo, { t: 0, buah: sisa.length ? sisa.reduce((a, b) => dekat(b) < dekat(a) ? b : a) : null, xBiji: clamp(this.W * (0.1 + 0.15 * (ronde % 3)), 24, this.W * 0.4), biji: null, tunas: 0, nyanyi: false });
    this.api.emit({ jenis: 'selesai', buah: this.hitung(), lagu: this.lagu.map(x => x.n), catatan: this.catatan?.id ?? null, ronde });
  }
  /** Nama buah yang baru dipetik, sebentar di atas layar, supaya Berta berkenalan dengan buahnya. */
  sebut(nama, lama = 1900) { const e = this.$('.tk-nama'); e.textContent = nama; e.hidden = false; e.classList.remove('muncul'); void e.offsetWidth; e.classList.add('muncul'); clearTimeout(this.namaT); this.namaT = setTimeout(() => { e.hidden = true; }, lama); }
  hitung() { const h = {}; for (const j of this.isi) h[j] = (h[j] || 0) + 1; return h; }
  kartu() {
    if (this.kartuTampil) return; this.kartuTampil = true; this.$('.tk-nama').hidden = true; const k = this.$('.tk-kartu'), $ = s => k.querySelector(s), kosong = !this.isi.length, kt = kosong ? KATA.mampir : KATA.usai;
    $('h2').textContent = JUDUL_USAI[this.alasan]; const pan = $('.tk-panen'); pan.textContent = ''; pan.hidden = kosong; pan.setAttribute('aria-label', 'Isi keranjang: ' + Object.entries(this.hitung()).map(([j, n]) => `${n} ${this.BUAH[j].nama}`).join(', '));
    for (const j of this.isi) { const c = document.createElement('canvas'), s = this.sp.buah[j], q = (j === 'durian' ? 74 : 58) * this.K; c.width = c.height = Math.round(58 * this.K); c.getContext('2d').drawImage(s.c, s.ox * this.K - q / 2, s.oy * this.K - q / 2, q, q, 0, 0, c.width, c.height); pan.appendChild(c); }
    $('.tk-ket').hidden = !kosong; $('.tk-ket').textContent = 'Tidak ada yang dipetik, dan tidak apa-apa.'; barisBaru($('.tk-baru2'), this.baru);
    $('[data-who=ngunguk]').textContent = acak(kt.n); $('[data-who=cegu]').textContent = this.simpanan.ronde === 1 ? kt.c[0] : acak(kt.c);
    const g = $('.tk-biji canvas').getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 96, 96); g.setTransform(2.1, 0, 0, 2.1, 48, 82);
    if (this.catatan) { taruh(g, this.sp.buah.catatan, 0, -17, 0.12, 0.74); $('.tk-biji span').textContent = `Daun catatan: “${this.catatan.teks}”`; }
    else { taruh(g, this.sp.tunas[1], 0, 0, 0, 1.1); $('.tk-biji span').textContent = this.isi.length ? 'Isi: ' + [...new Set(this.isi)].map(j => this.BUAH[j].nama).join(', ') + '.' : 'Beo menjatuhkan sebutir biji. Bertambah satu tunas.'; }
    $('.tk-lagu').hidden = !this.bunyi.hidup || !this.lagu.length; k.hidden = false; $('.tk-gulir').scrollTop = 0; $('.tk-utama').focus({ preventScroll: true });
  }
  /** Beo menirukan lagu dari lompatan-lompatan tadi. */
  nyanyi(akhir = this.lagu.slice(-14)) {
    this.siul?.henti(); if (!akhir.length) return; let tl = akhir[0].t; const urut = akhir.map((x, i) => { const j = i ? clamp((x.t - tl) * 0.55, 0.17, 0.42) : 0; tl = x.t; return { j, n: x.n }; });
    this.siul = this.bunyi.siul(urut, i => { if (!this.hidup) return; this.beo.angguk = 1; this.not(this.tengger.x + 38, this.Y(this.tengger.y - 46), urut[i].n); });
  }

  /* ---------- jari, tetikus, papan tik ---------- */
  pasangJari() {
    const p = this.p, titik = e => { const r = p.getBoundingClientRect(); return { x: (e.clientX - r.left) / this.S, y: (e.clientY - r.top) / this.S }; }, diTombol = e => e.target.closest?.('button,a,.tk-kartu');
    this.dengarkan = []; const on = (o, ev, f, opt) => { o.addEventListener(ev, f, opt); this.dengarkan.push([o, ev, f, opt]); };
    on(p, 'pointerdown', e => {
      if (diTombol(e) || (e.pointerType === 'mouse' && e.button)) return; const q = titik(e); this.bunyi.bangunkan(); try { p.setPointerCapture(e.pointerId); } catch (_) {}
      this.jari = { id: e.pointerId, jenis: e.pointerType, tekan: true, baru: this.t, ...q };
      if (this.fase === 'mulai') { this.dariJari = { x: e.clientX, y: e.clientY }; this.stage?.sentuh(e.clientX, e.clientY); (Math.random() < 0.6 ? this.N : this.C).poke(0.7); return; }
      if (this.jeda) this.lanjut(); else if (this.fase === 'usai') { if (this.tFase > 1.2) this.kartu(); } else if (this.fase === 'siap' && !this.mauUsai) this.mulaiTarik(e.pointerId, q.x, q.y);
    });
    on(window, 'pointermove', e => { if (this.fase !== 'mulai') return; const x = e.clientX / innerWidth * 2 - 1, y = e.clientY / innerHeight * 2 - 1; this.lirik = { x: clamp(x, -1, 1) * 0.7, y: clamp(-y, -1, 1) * 0.5 }; if (e.pointerType === 'mouse') this.stage?.tengok(x * 0.45, y * 0.4); else if (this.dariJari) this.stage?.tengok(clamp((this.dariJari.x - e.clientX) / 150, -1, 1), clamp((e.clientY - this.dariJari.y) / 200, -1, 1)); });
    on(p, 'pointermove', e => {
      const q = titik(e), t = this.tarikan; if (t && t.id === e.pointerId) this.hitungTarik(q.x - t.x0, q.y - t.y0);
      if (this.jari?.id === e.pointerId) Object.assign(this.jari, q, { baru: this.t }); else if (e.pointerType === 'mouse') this.jari = { id: e.pointerId, jenis: 'mouse', tekan: false, baru: this.t, ...q };
    });
    const lepas = e => { this.dariJari = null; if (this.tarikan?.id === e.pointerId) this.lepasTarik(e.type === 'pointercancel'); if (this.jari?.id === e.pointerId) { if (e.pointerType === 'mouse') this.jari.tekan = false; else this.jari = null; } };
    on(p, 'pointerup', lepas); on(p, 'pointercancel', lepas); on(p, 'pointerleave', e => { if (e.pointerType === 'mouse' && this.jari && !this.jari.tekan) this.jari = null; });
    on(p, 'touchmove', e => { if (e.cancelable && !e.target.closest?.('.tk-kartu')) e.preventDefault(); }, { passive: false });                // penjaga kedua selain touch-action: halaman tidak ikut tergulir di ponsel
    on(p, 'contextmenu', e => e.preventDefault());
    on(window, 'keydown', e => {
      const k = e.key, tekan = k === ' ' || k === 'ArrowDown'; if (this.fase === 'mulai' || this.kartuTampil || e.ctrlKey || e.metaKey || e.altKey || (tekan && e.target.closest?.('button'))) return;
      if (k === 'ArrowLeft' || k === 'a') this.tombol.kiri = 1; else if (k === 'ArrowRight' || k === 'd') this.tombol.kanan = 1; else if (k === 'Escape') this.cukup();
      else if (tekan) { if (!e.repeat) { if (this.jeda) this.lanjut(); else if (this.fase === 'usai') this.kartu(); else if (this.fase === 'siap' && !this.mauUsai) this.mulaiTarik('tik'); } } else return; e.preventDefault();
    });
    on(window, 'keyup', e => { const k = e.key; if (k === 'ArrowLeft' || k === 'a') this.tombol.kiri = 0; else if (k === 'ArrowRight' || k === 'd') this.tombol.kanan = 0; else if ((k === ' ' || k === 'ArrowDown') && this.tarikan?.id === 'tik') this.lepasTarik(); });
    on(document, 'visibilitychange', () => { if (document.hidden) this.berhenti(); });
    let rz = 0; this.ro = new ResizeObserver(() => { clearTimeout(rz); rz = setTimeout(() => { if (!this.hidup) return; const h = this.akar.clientHeight, w = Math.min(this.akar.clientWidth, h * LEBAR); if (Math.abs(h - this.S * T) > 2 || Math.abs(w - this.W * this.S) > 2) this.ukur(); }, 160); }); this.ro.observe(this.akar);
  }
  /** Ditarik ke bawah seperti ketapel atau didorong ke atas seperti melempar: dua-duanya jadi. Geser mendatar saja tidak melontarkan. */
  hitungTarik(dx, dy) { const t = this.tarikan, p = clamp((Math.abs(dy) - 13) / 88); if (Math.floor(p * 6) !== Math.floor(t.p * 6)) this.bunyi.tarik(p); t.p = p; t.aim = clamp((dy < 0 ? dx : -dx) / Math.max(58, Math.abs(dy) * 1.02), -1, 1); }
  berhenti() { if (this.tarikan) this.lepasTarik(true); if (this.jeda || ['mulai', 'siap', 'usai'].includes(this.fase)) return; this.jeda = true; this.$('.tk-lanjut').hidden = false; }
  lanjut() { this.jeda = false; this.$('.tk-lanjut').hidden = true; this.akum = 0; this.tLalu = 0; }

  /* ---------- satu langkah (120 kali sedetik) ---------- */
  langkah(dt) {
    this.t += dt; this.tFase += dt; const n = this.n, c = this.c, W = this.W, hY = this.duduk; this.langkahCegu(dt); const f = this.fase;
    if (f === 'datang') {                                                                              // turun pelan dengan payung daun: tangkapan pertama yang mudah
      if (this.lesat > 0) { this.lesat -= dt; n.y += 860 * dt; n.vy = 400; n.vx = 0; if (this.lesat <= 0) { n.y = T - TANAH + 70; n.vy = 0; this.tFase = 0; } this.langkahEmpuk(dt); this.langkahPohon(dt); this.langkahBenda(dt); return; }
      const u = this.tFase * 1.15; n.y -= 118 * dt; n.x = W / 2 + Math.sin(u) * W * 0.25; n.vx = Math.cos(u) * W * 0.28; n.rz = -Math.sin(u + 1.2) * 0.13;
      if (n.y <= hY && Math.abs(n.x - c.x) < this.separuh + 16) this.sambut(); else if (n.y <= 0) { n.y = 0; this.lepasPayung(); this.mendarat(120, true); }
    } else if (f === 'terbang') this.langkahUdara(dt);
    else if (f === 'jatuh') {
      if (n.y > 0 || n.vy > 0) { n.vy -= FISIKA.g * 1.1 * dt; n.y += n.vy * dt; n.x = clamp(n.x + n.vx * dt, 30, W - 30); if (n.y <= 0) { n.y = n.vy = n.vx = 0; this.qN.v -= 2; } }
      n.rz += (this.guling - n.rz) * Math.min(1, dt * 9); if (this.tFase > 1.25) this.naik();
    } else if (f === 'naik') {
      const u = clamp((this.tFase - 0.12) / 0.62); n.x = lerp(this.naikDari.x, c.x, halus(0, 1, u)); n.y = lerp(this.naikDari.y, hY, u) + Math.sin(Math.PI * u) * 96; n.rz *= 1 - Math.min(1, dt * 10);
      if (u >= 1) { this.qC.v -= 2.2; this.qN.v -= 2.2; this.bunyi.empuk(0.5); this.siap(); }
    } else if (f === 'mulai') { n.x = c.x; n.y = hY; if (this.tFase > 4 && this.t > (this.gerakNanti || 0)) { this.gerakNanti = this.t + 5 + Math.random() * 5; if (Math.random() < 0.6) this.N.fidget(acak(['peek', 'raspberry', 'tailflick', 'wiggle'])); else this.C.fidget(acak(['slowblink', 'nod', 'earflap'])); } }
    else if (f === 'siap' || f === 'tarik') {
      n.x = c.x; n.y = hY; const t = this.tarikan; if (t?.id === 'tik') { this.tombol.isi += dt; t.p = clamp(this.tombol.isi / 0.85); t.aim = clamp(t.aim + (this.tombol.kanan - this.tombol.kiri) * dt * 2.2, -1, 1); }
      if (f === 'siap' && this.tFase > 5 && this.t > (this.gerakNanti || 0)) { this.gerakNanti = this.t + 6 + Math.random() * 5; if (Math.random() < 0.5) this.N.fidget(acak(['peek', 'raspberry', 'tailflick'])); else this.C.fidget(acak(['slowblink', 'nod', 'tilt'])); }   // menunggu tanpa menagih
      if (f === 'siap') { if (this.mauUsai) { if (!this.jatuhan.length && this.tFase > 0.35) this.usai(); } else if (this.jari?.tekan && this.tFase > 0.12) this.mulaiTarik(this.jari.id, this.jari.x, this.jari.y, true); }   // jari yang masih menempel langsung bisa menarik
    } else if (f === 'usai') {
      const u = clamp((this.tFase - 0.15) / 0.6); n.x = lerp(n.dari.x, W / 2 - this.U * 0.68, halus(0, 1, u)); n.y = lerp(n.dari.y, 0, u * u) + Math.sin(Math.PI * u) * 46; n.rz *= 1 - Math.min(1, dt * 8);
      if (u >= 1 && !this.peluk) { this.peluk = { t: 0 }; this.qN.v -= 2; this.N.setState('happy'); this.bunyi.empuk(0.4); }
      if (this.peluk) this.peluk.t += dt; this.langkahBeo(dt); if (this.beo.t > (this.reduksi ? 1.4 : 5.2)) this.kartu();
    }
    this.langkahEmpuk(dt); this.langkahPohon(dt); this.langkahBenda(dt); if (f !== 'usai') this.tiruan(); this.beo.angguk *= 1 - Math.min(1, dt * 5);
  }
  langkahCegu(dt) {                                                                                   // ikut jari; tanpa jari ia bergeser sendiri, pelan, ke arah Ngunguk akan turun
    const { n, c, W, fase: f } = this, arah = this.tombol.kanan - this.tombol.kiri, F = FISIKA; let ke = null, v = 0;
    if (f === 'terbang' || f === 'datang' || f === 'jatuh') {
      if (arah) { ke = c.x + arah * 60; v = F.cepat; } else if (this.jari && (this.jari.tekan || this.jari.baru > this.t - 5)) { ke = this.jari.x; v = F.cepat; }
      else if (f === 'terbang' && n.vy < 200) { if (!this.ramal || this.ramal.t < this.t - 0.12) this.ramal = { x: ramalan(n, W, this.duduk).x, t: this.t }; const d = this.ramal.x - c.x; if (Math.abs(d) > this.separuh * 0.55) { ke = this.ramal.x - Math.sign(d) * this.separuh * 0.5; v = F.bantu; } }
    } else if (f === 'naik') { ke = clamp(this.naikDari.x, W * 0.22, W * 0.78); v = 260; } else if (f === 'siap') { ke = W / 2; v = this.tFase > 0.5 ? 70 : 0; } else if (f === 'usai') { ke = W / 2 + this.U * 0.62; v = 200; }
    const mau = ke == null ? 0 : clamp((clamp(ke, 34, W - 34) - c.x) * 13, -v, v); c.vx += (mau - c.vx) * Math.min(1, dt * 18); c.x = clamp(c.x + c.vx * dt, 34, W - 34); this.miringC.maju(clamp(-c.vx * 0.00045, -0.24, 0.24), dt);
  }
  langkahUdara(dt) {
    const { n, c, W } = this, hY = this.duduk, F = FISIKA, sentuh = langkahTerbang(n, dt, W, this.rN); if (sentuh) { this.qN.v -= 2.4; n.vrz *= -0.6; this.debu(n.x + sentuh * 20, n.y + 40, 3); this.bunyi.petik(0, 0.25); }
    if (!n.bawa && !this.mauUsai) { let p = null; for (const b of this.buah) if (b.ada && b.jenis.startsWith('pisang') && b.lahir < this.t) { const dx = b.x + b.o - n.x, dy = b.y - n.y - this.tN * 0.52, d = Math.hypot(dx, dy); if (d < F.jarakGoda && d > 6 && (!p || d < p.d)) p = { dx, d }; } if (p) n.vx = clamp(n.vx + p.dx / p.d * F.goda * dt, -360, 360); this.tergoda = p; } else this.tergoda = null;
    n.rz += n.vrz * dt; const tegak = n.vy < 0 && n.y < hY + 190 ? 6 : 1.1; n.vrz += (-n.rz * tegak * 4 - n.vrz * tegak) * dt; this.petik(); if (n.vy >= 0) return;
    const d = (n.x - c.x) / this.separuh, a = Math.abs(d); if (n.y <= hY + 6 && n.y > hY - 34 && a < 1.1) this.tangkap(clamp(d, -1, 1)); else if (n.y <= hY - 34 && n.y > 8 && a < 0.95) this.tangkap(clamp(d, -1, 1), true); else if (n.y <= 0) { n.y = 0; this.mendarat(-n.vy); }
  }
  langkahEmpuk(dt) { const n = this.n, f = this.fase, p = this.tarikan?.p || 0; this.qC.maju(f === 'tarik' ? -0.2 * p : 0, dt); this.qN.maju(f === 'tarik' ? -0.24 * p : f === 'terbang' ? clamp(Math.abs(n.vy) / 6500, 0, 0.13) : 0, dt); this.par.maju(f === 'terbang' ? clamp((n.y - 100) / 480) : 0, dt); this.keranjang.q.maju(0, dt); }
  langkahPohon(dt) {                                                                                  // sulur berayun, tersenggol kalau Ngunguk lewat
    const n = this.n, udara = this.fase === 'terbang' || this.fase === 'datang';
    for (const b of this.buah) { if (udara && Math.abs(b.x + b.o - n.x) < 62 && Math.abs(b.y - n.y - this.tN * 0.5) < 60) b.vo += clamp(n.vx, -260, 260) * dt * 2.4; b.vo += (-16 * b.o - 1.5 * b.vo + Math.sin(this.t * 0.9 + b.i * 1.7) * 26) * dt; b.o += b.vo * dt; b.p.maju(0, dt); }
    if (this.baru.id) for (const b of this.buah) if (b.jenis === this.baru.id && b.ada && !b.sapa && this.t > b.lahir + 0.45) { b.sapa = true; if (this.pulang || this.fase === 'usai') continue; this.bunyi.kilau(); this.ucap(Math.random() < 0.6 ? 'ngunguk' : 'cegu', 'baruMuncul', 1); this.$('.tk-siar').textContent = 'Ada buah baru yang bersinar'; }
    if (this.buah.some(b => !b.ada && b.habis < this.t - 1.1)) this.buah = this.buah.filter(b => b.ada || b.habis >= this.t - 1.1);
  }
  langkahBenda(dt) {
    if (this.pulang && (this.pulang.t += dt) > PULANG) { const p = this.pulang; this.pulang = null; this.gelombang.push({ x: p.ke.x, y: p.ke.y, t: 0 }); }
    for (const s of this.serpih) { s.t += dt; s.vy -= s.g * dt; s.vx *= 1 - 1.6 * dt; s.vy *= 1 - (s.seret ?? 1.6) * dt; s.x += (s.vx + Math.sin(s.t * 5 + s.f) * s.ayun) * dt; s.y += s.vy * dt; s.rz += s.vrz * dt; } if (this.serpih.length) this.serpih = this.serpih.filter(s => s.t < s.umur);
    for (const j of this.jatuhan) { j.t += dt; if (j.t < j.dur) continue; j.masuk = true; this.keranjang.q.v -= 3; this.bunyi.tuk(); this.isi.push(j.jenis); if (this.isi.length === MUAT) { this.ucap(acak(['cegu', 'ngunguk']), 'penuh', 1); this.debu(this.keranjang.x, 20, 6); } } if (this.jatuhan.length) this.jatuhan = this.jatuhan.filter(j => !j.masuk);
    if (this.stage && this.fase !== 'mulai') { const c = this.c, k = this.kura; if (Math.abs(c.vx) > 70 && this.t > (this.riakC || 0)) { this.riakC = this.t + 0.3; this.stage.cipratan(c.x - Math.sign(c.vx) * 16, 0.2); } if (k && this.t > (this.riakK || 0)) { this.riakK = this.t + 0.65; this.stage.cipratan(k.x, 0.12); } }
    if (this.payungLepas) { const q = this.payungLepas; q.t += dt; q.x += (30 + Math.sin(q.t * 3) * 40) * dt; q.y += (46 - q.t * 20) * dt; if (q.t > 2.6) this.payungLepas = null; }
    for (const b of this.gelinding) { b.t += dt; b.vx *= 1 - 1.5 * dt; b.x = clamp(b.x + b.vx * dt, 16, this.W - 100); b.rz += b.vx * dt / 14; b.y = b.t < 0.5 ? Math.abs(Math.sin(b.t * 9)) * 26 * (1 - b.t * 2) : 0; } this.langkahKura(dt);
  }
  langkahKura(dt) {                                                                                   // kura-kura dari lukisan datang untuk buah yang jatuh, lalu pulang
    const b = this.gelinding[0]; let k = this.kura; if (!k && b && b.t > 0.9) { const kiri = b.x < this.W * 0.6; k = this.kura = { x: kiri ? -46 : this.W + 46, arah: kiri ? 1 : -1, fase: 'datang', t: 0 }; } if (!k) return; k.t += dt; const laju = 74 * dt;
    if (k.fase === 'datang') { if (!b) k.fase = 'pulang'; else { const ke = b.x - k.arah * 34; k.arah = b.x > k.x ? 1 : -1; if (Math.abs(ke - k.x) < 3) { k.fase = 'makan'; k.t = 0; } else k.x += Math.sign(ke - k.x) * laju; } }
    else if (k.fase === 'makan') { if (b) b.k = clamp(1 - k.t / 1.1); if (k.t > 1.2) { this.gelinding.shift(); k.fase = this.gelinding.length ? 'datang' : 'pulang'; k.t = 0; this.bunyi.petik(1, 0.35); k.arah = k.x < this.W / 2 ? -1 : 1; } }
    else { k.x += k.arah * laju; if (this.gelinding.length) k.fase = 'datang'; if (k.x < -60 || k.x > this.W + 60) this.kura = null; }
  }

  /* ---------- kejadian ---------- */
  petik() {
    const n = this.n, cy = n.y + this.tN * 0.52; if (this.mauUsai) return;
    for (const b of this.buah) {
      if (!b.ada || this.t < b.lahir + 0.35) continue; const dx = b.x + b.o - n.x, dy = b.y - cy, r = FISIKA.jangkau + (b.jenis === 'durian' ? 6 : 0); if (dx * dx + dy * dy > r * r) continue; const nada = this.nadaDari(b.y);
      if (n.bawa) { if (!(b.colek > this.t - 0.8)) { b.colek = this.t; b.vo += (Math.sign(n.vx) || 1) * 120; this.bunyi.petik(nada, 0.4); this.lagu.push({ t: this.t, n: nada }); this.gelombang.push({ x: b.x + b.o, y: b.y, t: 0.2 }); } continue; }     // tangannya penuh: buah lain hanya berayun dan berdenting
      b.ada = false; b.habis = this.t; b.p.v = 150; b.vo += clamp(n.vx, -200, 200) * 0.5; this.lagu.push({ t: this.t, n: nada }); this.bunyi.petik(nada); this.beo.angguk = 1; this.gelombang.push({ x: b.x + b.o, y: b.y, t: 0 }); this.dedaun(b.x + b.o, b.y + 18, 4); this.not(b.x + b.o + 16, b.y + 16, nada); this.tumbuhLagi(b);
      n.bawa = { jenis: b.jenis, x: b.x + b.o, y: b.y, t: 0, i: b.i }; if (b.jenis === 'durian') { n.vy = Math.min(n.vy, 60); this.qN.v -= 3; }                                                   // durian berat: lompatannya langsung habis
      const j = b.jenis.startsWith('pisang') ? 'pisang' : b.jenis, k = KATA[j]; if (b.jenis === this.baru.id) { this.sebut(this.BUAH[b.jenis].nama); this.ucap(Math.random() < 0.6 ? 'ngunguk' : 'cegu', 'baruPetik', 1); this.gelombang.push({ x: b.x + b.o, y: b.y, t: -0.12 }); continue; }
      if (k) this.ucap(k.c && (!k.n || Math.random() < 0.6) ? 'cegu' : 'ngunguk', j, j === 'pisang' ? 0.5 : 1); if (this.BUAH[b.jenis]) this.sebut(this.BUAH[b.jenis].nama);
    }
  }
  serahkan() {                                                                                        // dari pelukan Ngunguk ke keranjang
    const n = this.n, b = n.bawa; if (!b) return; n.bawa = null; if (b.jenis === 'catatan') { this.catatan = this.api.catatan?.() ?? null; if (this.catatan) this.simpan({ catatan: this.catatan.id }); this.serpih.push({ s: this.sp.buah.catatan, x: n.x, y: this.duduk + 60, vx: 0, vy: 40, g: -8, t: 0, umur: 1.5, rz: 0, vrz: 0.3, ayun: 20, f: 0, k: 1, seret: 0.4 }); return; }
    if (b.jenis === this.baru.id) this.masukKoleksi(b.jenis);
    this.jatuhan.push({ jenis: b.jenis, x: n.x, y: n.y + this.tN * 0.4, t: 0, dur: 0.5 + Math.abs(n.x - this.keranjang.x) / 900, putar: n.x < this.keranjang.x ? 5 : -2 });
  }
  /** Yang baru tertangkap: sejak ini ia berbuah sesering yang lain, dan ia yang bercahaya. */
  masukKoleksi(id) {
    const x = this.baru.dapat(); this.jenis.push(id); this.sebut(`${x.nama} masuk Koleksi`, 3400); this.bunyi.riang(); this.C.setState('happy'); this.qC.v += 4; this.pesta = { x: this.n.x, y: this.n.y + this.tN * 0.4, t: 0 };
    this.ucap(Math.random() < 0.5 ? 'ngunguk' : 'cegu', 'baruDapat', 1); this.$('.tk-siar').textContent = `${x.nama} masuk Koleksi`;
  }
  /** Tercebur bersama yang baru: ia naik dari air dan terbang pulang ke sulurnya, tidak dimakan kura-kura. */
  pulangkan(b) {
    const kosong = this.buah.filter(q => q.ada && q.lahir > this.t), ke = kosong.find(q => q.i === b.i) || kosong[0] || (() => { const q = this.buah.find(q => q.ada && q.i === b.i); q.ada = false; q.habis = this.t; const s = this.letakkan({ i: q.i, k: q.k, ada: true }); this.buah.push(s); return s; })();
    ke.jenis = b.jenis; ke.sapa = true; ke.lahir = this.t + PULANG - 0.42; this.pulang = { jenis: b.jenis, x: this.n.x, y: 0, t: 0, ke };
  }
  lepasPayung() { this.payungLepas = { x: this.n.x, y: this.n.y + this.tN, t: 0 }; }
  sambut() { this.lepasPayung(); this.qC.v -= 1.6; this.qN.v -= 1.4; this.bunyi.empuk(0.5); this.debu(this.c.x, this.duduk, 4); this.C.fidget('earflap'); this.petunjuk(null); this.ucap(acak(['ngunguk', 'cegu']), 'datang', 1); this.siap(); }
  tangkap(d, telat = false) {
    const n = this.n, r = pantulan(n.vx, n.vy, d), kuat = clamp(-n.vy / FISIKA.vMax), pas = r.pas && !telat; if (telat) r.vy *= 0.8; if (!n.bawa) r.vy *= FISIKA.kosong;
    this.qC.v -= 3 + 5 * kuat; this.qN.v -= 3 + 3 * kuat; this.bunyi.empuk(0.35 + 0.6 * kuat, pas); this.debu(n.x, this.duduk, pas ? 7 : 3); if (kuat > 0.2) this.stage?.cipratan(this.c.x, 0.25 + kuat * 0.35); if (pas) { this.gelombang.push({ x: this.c.x, y: this.duduk - 6, t: 0, pas: true }); this.C.fidget('earflap'); }
    const isi = !!n.bawa; this.serahkan(); if (this.mauUsai || this.isi.length + this.jatuhan.length >= MUAT || r.vy < FISIKA.vDuduk) { n.vx = n.vy = 0; if (!this.mauUsai) this.ucap(acak(['ngunguk', 'cegu']), 'duduk', 0.5); return this.siap(); }
    n.y = Math.max(n.y, this.duduk); n.vx = r.vx; n.vy = r.vy; n.vrz = this.reduksi ? 0 : -r.vx / 260; this.ramal = null; this.ucap(Math.random() < 0.6 ? 'cegu' : 'ngunguk', pas ? 'pas' : 'tangkap', isi ? 0.4 : 0.2);
  }
  mendarat(v, lembut) {
    const n = this.n, b = n.bawa; n.bawa = null; this.stage?.cipratan(n.x, lembut ? 0.6 : 1); this.bunyi.cebur(lembut ? 0.5 : 1); this.pindah('jatuh'); n.vy = lembut ? 60 : Math.min(260, v * 0.3); n.vx *= 0.4; this.guling = this.reduksi || lembut ? 0 : (n.vx >= 0 ? -1 : 1) * 1.2; this.qN.v -= 4; this.petunjuk(null);
    const baru = b && b.jenis === this.baru.id; if (baru) this.pulangkan(b); else if (b && b.jenis !== 'catatan') this.gelinding.push({ jenis: b.jenis, x: n.x, y: 0, vx: (n.x > this.W * 0.6 ? -1 : n.x < this.W * 0.3 ? 1 : Math.sign(n.vx) || -1) * 110, rz: 0, t: 0, k: 1 });
    this.N.setState('idle'); this.N.fidget('raspberry'); this.C.look(clamp((n.x - this.c.x) / 120, -1, 1), -0.4); this.ucap(Math.random() < 0.65 ? 'ngunguk' : 'cegu', baru ? 'baruLolos' : b && b.jenis !== 'catatan' && Math.random() < 0.75 ? 'jatuhBuah' : 'jatuh', 1);
  }
  tiruan() {                                                                                          // selagi bermain, beo sesekali menirukan tiga nada terakhir
    const l = this.lagu, a = l[l.length - 1]; if (l.length < 3 || l.length - (this.beo.sudah || 0) < 5 || this.t - a.t < 0.8) return; this.beo.sudah = l.length; if (this.bunyi.hidup) this.nyanyi(l.slice(-3)); else this.beo.angguk = 1;
  }
  langkahBeo(dt) {                                                                                    // terbang ke buah yang tersisa, menjatuhkan bijinya, kembali, lalu bernyanyi
    const b = this.beo; if (b.t < 0) return; b.t += dt; if (this.reduksi) { if (b.t > 0.4 && !b.tunas) { b.tunas = 1; if (b.buah) { b.buah.ada = false; b.buah.habis = this.t; } this.nyanyi(); } return; }
    if (b.t > 1.5 && b.buah?.ada) { b.buah.ada = false; b.buah.habis = this.t; b.buah.p.v = 150; this.dedaun(b.buah.x, b.buah.y + 14, 5); this.bunyi.petik(this.nadaDari(b.buah.y), 0.6); }
    if (b.t > 2.55 && !b.biji) b.biji = { x: b.xBiji, y: 250, vy: 0 };
    if (b.biji && !b.biji.sampai) { b.biji.vy -= 640 * dt; b.biji.y += b.biji.vy * dt; if (b.biji.y <= -8) { b.biji.sampai = true; b.tTunas = 0; this.bunyi.petik(0, 0.5); this.stage?.cipratan(b.xBiji, 0.3); } }
    if (b.biji?.sampai) { b.tTunas += dt; b.tunas = clamp(b.tTunas / 0.9); } if (b.t > 4.5 && !b.nyanyi) { b.nyanyi = true; this.nyanyi(); }
  }
  jalurBeo(t) {
    const g = { x: this.tengger.x, y: this.tengger.y - 22 }, q = this.beo.buah ? { x: this.beo.buah.x - 26, y: this.Y(this.beo.buah.y) + 4 } : { x: this.W * 0.6, y: 180 }, j = { x: this.beo.xBiji + 10, y: this.Y(262) };
    const bz = (a, c, b, u) => { const v = 1 - u; return { x: v * v * a.x + 2 * u * v * c.x + u * u * b.x, y: v * v * a.y + 2 * u * v * c.y + u * u * b.y }; };
    if (t < 1.5) return bz(g, { x: (g.x + q.x) / 2, y: Math.min(g.y, q.y) - 70 }, q, halus(0.35, 1.5, t)); if (t < 2.6) return bz(q, { x: (q.x + j.x) / 2 + 40, y: Math.max(q.y, j.y) + 40 }, j, halus(1.5, 2.6, t)); return bz(j, { x: Math.min(j.x, g.x) - 40, y: (j.y + g.y) / 2 }, g, halus(2.6, 4.1, t));
  }

  /* ---------- hiasan dan ucapan ---------- */
  debu(x, y, k) { if (this.reduksi) k = Math.min(k, 2); for (let i = 0; i < k; i++) { const a = Math.random() * Math.PI, v = 60 + Math.random() * 110; this.serpih.push({ s: acak(this.sp.helai), x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 160, t: 0, umur: 0.8 + Math.random() * 0.5, rz: Math.random() * 6, vrz: (Math.random() - 0.5) * 9, ayun: 30, f: Math.random() * 6, k: 0.42 }); } }
  dedaun(x, y, k) { if (this.reduksi) k = 1; for (let i = 0; i < k; i++) this.serpih.push({ s: acak(this.sp.helai), x: x + (Math.random() - 0.5) * 20, y, vx: (Math.random() - 0.5) * 130, vy: 30 + Math.random() * 60, g: 130, t: 0, umur: 1.4 + Math.random() * 0.8, rz: Math.random() * 6, vrz: (Math.random() - 0.5) * 6, ayun: 60, f: Math.random() * 6, k: 0.55 }); if (this.serpih.length > 70) this.serpih.splice(0, this.serpih.length - 70); }
  not(x, y, nada) { this.serpih.push({ s: this.sp.not, x, y, vx: 14, vy: 44 + nada * 3, g: 0, t: 0, umur: 1.15, rz: (Math.random() - 0.5) * 0.3, vrz: 0, ayun: 16, f: nada, k: 0.72, seret: 0.8 }); }
  petunjuk(jari, tetikus) { const p = this.$('.tk-petunjuk'); if (!jari) { p.hidden = true; return; } const s = tetikus && window.matchMedia?.('(hover:hover) and (pointer:fine)').matches ? tetikus : jari; p.textContent = s; p.hidden = false; this.$('.tk-siar').textContent = s; }
  ucap(who, kunci, peluang = 1) {
    if (Math.random() > peluang || (peluang < 1 && this.tUcap > this.t - 1.6)) return; const k = KATA[kunci], w = k[who === 'cegu' ? 'c' : 'n'] ? who : who === 'cegu' ? 'ngunguk' : 'cegu', a = k[w === 'cegu' ? 'c' : 'n']; let s = acak(a); if (s === this.sUcap && a.length > 1) s = a[(a.indexOf(s) + 1) % a.length];
    this.sUcap = s; this.tUcap = this.t; for (const q of this.p.querySelectorAll('.tk-ucap')) q.hidden = true; const el = this.elUcap = this.p.querySelector(`.tk-ucap[data-who=${w}]`); el.textContent = s; el.hidden = false; el.classList.remove('muncul'); void el.offsetWidth; el.classList.add('muncul'); this.umurUcap = this.t + 1.1 + s.length * 0.045; this.lebarUcap = el.offsetWidth / this.S; (w === 'cegu' ? this.C : this.N).say(s);
  }

  /* ---------- gambar ---------- */
  bingkai(now) {
    if (!this.hidup) return; this.raf = requestAnimationFrame(this.bingkai); const ms = this.tLalu ? now - this.tLalu : 16; this.tLalu = now; if (document.hidden) return; const dt = this.jeda ? 0 : Math.min(0.05, ms / 1000);
    this.akum += dt; while (this.akum >= DT) { this.langkah(DT); this.akum -= DT; }
    if (ms > 30 && ms < 200) this.lambat++; else this.lambat = Math.max(0, this.lambat - 0.5); if (this.lambat > 50 && this.mutu > 0.6 && !this.api.tetap) { this.lambat = 0; this.mutu *= 0.75; this.ukur(); }       // ponsel pelan: turunkan ketajaman, bukan kelancaran
    this.gambar(dt);
  }
  gambar(dt) {
    const { n, c, W, U, fase: f, t } = this, par = this.reduksi ? 0 : this.par.x * 10; 
    let g = this.g.belakang; this.siapkan(g);
    const rd = this.simpanan.ronde - (f === 'usai' ? 1 : 0); for (let i = 0; i < Math.min(5, rd); i++) { this.teratai(g, W * [.22, .74, .4, .1, .6][i], -4 - (i % 3) * 7, i); taruh(g, this.sp.tunas[i], W * [.22, .74, .4, .1, .6][i], this.Y(-9 - (i % 3) * 7), Math.sin(t * 0.9 + i) * 0.05, 0.8 + 0.1 * (i % 2)); }                    // tunas dari ronde-ronde sebelumnya
    if (f === 'usai' && this.beo.tunas) { const u = this.beo.tunas; this.teratai(g, this.beo.xBiji, -5, 2); taruh(g, this.sp.tunas[rd % 5], this.beo.xBiji, this.Y(-10), Math.sin(t * 1.2) * 0.06, 0.9, 0.9 * halus(0, 1, u) * (1 + 0.18 * Math.sin(u * Math.PI))); }
    const bayang = (x, r, a) => { g.fillStyle = `rgba(8,52,56,${a})`; g.beginPath(); g.ellipse(x, this.Y(-5), r, r * 0.24, 0, 0, 7); g.fill(); }; if (n.ada && f !== 'mulai' && f !== 'siap' && f !== 'tarik') { const j = clamp(n.y / 560); bayang(n.x, U * lerp(0.46, 0.2, j), lerp(0.3, 0.17, j)); }   // bayangan Ngunguk menunjukkan tempat jatuhnya
    for (const b of this.buah) this.gambarBuah(g, b, par);
    for (const w of this.gelombang) { w.t += dt; const u = w.t / 0.55; if (u >= 1) continue; g.strokeStyle = `rgba(251,249,242,${0.92 * (1 - u)})`; g.lineWidth = 3 * (1 - u) + 0.5; g.beginPath(); if (w.pas) g.ellipse(w.x, this.Y(w.y), 40 + u * 70, 10 + u * 16, 0, 0, 7); else g.arc(w.x, this.Y(w.y), 20 + u * 34, 0, 7); g.stroke(); } if (this.gelombang.length) this.gelombang = this.gelombang.filter(w => w.t < 0.55);
    const terbang = !this.reduksi && this.beo.t >= 0.35 && this.beo.t < 4.1; if (!terbang) this.gambarBeo(g, par);
    if (f === 'datang' && !(this.lesat > 0)) taruh(g, this.sp.payung, n.x - Math.sin(n.rz) * 30 + 2, this.Y(n.y + this.tN + 30), n.rz * 1.1, 0.96); if (this.payungLepas) { const q = this.payungLepas; taruh(g, this.sp.payung, q.x, this.Y(q.y + 30), Math.sin(q.t * 2.4) * 0.35, 0.96, 0.96, clamp(1.6 - q.t * 0.7)); }

    if (this.stage) this.gambarBoneka(dt);

    g = this.g.depan; this.siapkan(g); if (f === 'tarik' && this.tarikan?.p > 0) this.gambarBidik(g);
    if (n.bawa) { const b = n.bawa; b.t += dt; const u = halus(0, 0.16, b.t), h = this.tN * 0.4, x = n.x + Math.sin(n.rz) * h * -0.2, y = n.y + this.tN * 0.4; const sinar = b.jenis === this.baru.id; if (sinar) this.bersinar(g, lerp(b.x, x, u), this.Y(lerp(b.y, y, u)), 1, true, lerp(1, 0.42, u)); taruh(g, this.sp.buah[b.jenis], lerp(b.x, x, u), this.Y(lerp(b.y, y, u)), n.rz, lerp(1, b.jenis === 'durian' ? 0.86 : 0.8, u)); if (sinar) kilaui(g, this.sp.cahaya, x, this.Y(y), SINAR, t, { baru: true, diam: this.reduksi }); }
    if (f === 'jatuh' && n.y < 14 && this.tFase > 0.05) this.busa(g, n.x, U * 0.62, clamp(1.5 - this.tFase * 0.6));
    this.gambarKeranjang(g);
    for (const j of this.jatuhan) { const u = clamp(j.t / j.dur), k = this.keranjang; taruh(g, this.sp.buah[j.jenis], lerp(j.x, k.x, halus(0, 1, u)), this.Y(lerp(j.y, k.y + 34, u * u) + Math.sin(Math.PI * u) * 54), j.putar * u * 0.5, lerp(0.8, 0.58, u)); }
    for (const b of this.gelinding) { const s = 0.78 * (b.k ?? 1), a = b.t > 0.5; taruh(g, this.sp.buah[b.jenis], b.x, this.Y(b.y - (a ? 9 + Math.sin(this.t * 2.6 + b.x) * 2 : 4)), a ? Math.sin(this.t * 1.9 + b.x) * 0.22 + b.rz * 0.15 : b.rz, s); if (a) this.busa(g, b.x, 21 * s, 0.75 * (b.k ?? 1)); } this.gambarKura(g);
    if (this.pulang) { const p = this.pulang, u = clamp(p.t / PULANG), e = halus(0.08, 0.96, u), x = lerp(p.x, p.ke.x, e) + Math.sin(u * 7) * 16 * (1 - u), y = this.Y(lerp(p.y, p.ke.y, e) + Math.sin(Math.PI * u) * 30), k = Math.min(1, u * 6, (1 - u) * 9); this.bersinar(g, x, y, k); taruh(g, this.sp.buah[p.jenis], x, y, Math.sin(u * 9) * 0.3 * (1 - u), 0.8 * k + 0.2); }
    if (this.pesta) { const p = this.pesta, u = (p.t += dt) / 1.1; if (u >= 1) this.pesta = null; else { sinari(g, this.sp.cahaya, p.x, this.Y(p.y), SINAR * (1 + u * 1.1), t, { baru: true, kuat: (1 - u) ** 1.5, inti: 0.6, diam: this.reduksi }); kilaui(g, this.sp.cahaya, p.x, this.Y(p.y), SINAR * (1.1 + u * 1.5), t * 2, { baru: true, kuat: 1 - u, diam: this.reduksi }); } }
    for (const s of this.serpih) { const k = s.k * Math.min(1, s.t * 9); taruh(g, s.s, s.x, this.Y(s.y), s.rz, k, k, clamp((s.umur - s.t) / 0.4)); }
    if (terbang) this.gambarBeoTerbang(g); if (this.beo.biji && !this.beo.biji.sampai) taruh(g, this.sp.biji, this.beo.biji.x, this.Y(this.beo.biji.y));
    if (this.elUcap) { if (t > this.umurUcap || f === 'usai' && this.kartuTampil) { this.elUcap.hidden = true; this.elUcap = null; } else { const ng = this.elUcap.dataset.who === 'ngunguk', m = this.lebarUcap / 2 + 8, x = clamp(ng ? n.x : c.x, m, W - m), tumpuk = f === 'siap' || f === 'tarik', y = f === 'usai' ? this.duduk + 40 : ng ? n.y + this.tN + 14 : tumpuk ? this.duduk + this.tN + 14 : this.duduk + 34; this.elUcap.style.transform = `translate3d(${(x * this.S).toFixed(1)}px,${(Math.max(96, this.Y(y)) * this.S).toFixed(1)}px,0) translate(-50%,-100%)`; } }
  }
  gambarBuah(g, b, par) {
    const u = clamp((this.t - b.lahir) / 0.55); if (u <= 0) return; const turun = 1 - (1 - u) ** 3, m = clamp((this.t - b.lahir - 0.3) / 0.4), k = m < 1 ? 1 - (1 - m) ** 2 * (1 - 1.5 * m) : 1, hilang = b.ada ? 1 : clamp(1.1 - (this.t - b.habis));                // sulur turun dulu, lalu buahnya muncul
    const x = b.x + b.o, y = lerp(b.y0, this.Y(b.y), turun) - b.p.x * 0.35 - (1 - hilang) * 40, y0 = b.y0 + (b.dahan ? par : 0), arah = b.acak > 0.5; g.globalAlpha = hilang;
    sulur(g, b.x0, y0, x, y - 21, b.o * 0.35 + (b.acak - 0.5) * 14, 2.3); taruh(g, this.sp.helai[b.i % 6], lerp(b.x0, x, 0.62) + (b.acak - 0.5) * 6, lerp(y0, y - 21, 0.62), arah ? 0.5 : 2.5, 0.72, 0.72, hilang); taruh(g, this.sp.helai[(b.i + 2) % 6], x, y - 20, arah ? 2.75 : 0.35, 0.66, 0.66, hilang); g.globalAlpha = 1;
    if (!b.ada || m <= 0) return; const baru = b.jenis === this.baru.id, emas = !baru && b.jenis === this.baru.emas;
    if (baru) this.bersinar(g, x, y, Math.min(1, m)); else if (emas) this.bersinar(g, x, y, Math.min(1, m), false); else { g.fillStyle = 'rgba(250,248,238,.36)'; g.beginPath(); g.arc(x, y + 1, 28 * k, 0, 7); g.fill(); }
    taruh(g, this.sp.buah[b.jenis], x, y, clamp(b.vo * 0.0022, -0.4, 0.4), baru ? k * 1.12 : k); if (baru || emas) kilaui(g, this.sp.cahaya, x, y, SINAR, this.t, { baru, kuat: Math.min(1, m), diam: this.reduksi });
  }
  /** Cahaya di belakang buah: terang bersinar untuk yang baru, lingkaran lembut untuk yang terakhir tertangkap. */
  bersinar(g, x, y, kuat, baru = true, inti = 1) { sinari(g, this.sp.cahaya, x, y, baru ? SINAR : SINAR * 0.86, this.t, { baru, kuat, inti, diam: this.reduksi }); }
  teratai(g, x, y, i = 0, r = 23) { const Y = this.Y(y) + Math.sin(this.t * 1.3 + i * 2) * 1.2; g.fillStyle = 'rgba(8,52,56,.26)'; g.beginPath(); g.ellipse(x + 2, Y + 4, r, r * 0.3, 0, 0, 7); g.fill(); g.fillStyle = '#4f8f49'; g.beginPath(); g.moveTo(x, Y); g.ellipse(x, Y, r, r * 0.31, 0, 0.35, 6.05); g.closePath(); g.fill(); g.strokeStyle = 'rgba(212,232,150,.75)'; g.lineWidth = 1.1; g.stroke(); }
  busa(g, x, r, a) { const Y = this.Y(-3); g.fillStyle = `rgba(70,178,176,${0.72 * a})`; g.beginPath(); g.ellipse(x, Y + 5, r, r * 0.27, 0, 0, 7); g.fill(); g.strokeStyle = `rgba(246,253,250,${0.92 * a})`; g.lineWidth = 3.4; g.beginPath(); g.ellipse(x, Y + 2, r * 0.98, r * 0.24, 0, 0.1, 3.04); g.stroke(); g.lineWidth = 1.5; g.beginPath(); g.ellipse(x, Y + 6, r * 1.22, r * 0.33, 0, 0.3, 2.84); g.stroke(); }
  gambarKeranjang(g) {
    this.teratai(g, this.keranjang.x, this.keranjang.y + 2, 5, 43);
    const k = this.keranjang, q = k.q.x, sx = k.s * (1 - q * 0.5), sy = k.s * (1 + q); taruh(g, this.sp.kb, k.x, this.Y(k.y), 0, sx, sy);
    const L = [[-21, 1], [19, 1], [-1, -1], [-12, -6], [11, -6], [-24, -9], [23, -9], [0, -13], [-14, -17], [13, -17], [-4, -23], [8, -25]]; this.isi.forEach((j, i) => { const [x, y] = L[i % 12]; taruh(g, this.sp.buah[j], k.x + x * 0.92, this.Y(k.y) - 25 * sy + y * 0.8, (i % 3 - 1) * 0.35, j === 'durian' ? 0.46 : 0.54); }); taruh(g, this.sp.kd, k.x, this.Y(k.y), 0, sx, sy);
  }
  gambarKura(g) {
    const k = this.kura, im = this.gambarnya.kura; if (!k || !im) return; const jalan = k.fase !== 'makan', w = 84, h = w * im.naturalHeight / im.naturalWidth, a = this.t * 7;
    g.save(); g.translate(k.x, this.Y(-24) - Math.sin(a * 0.5) * 1.6); g.scale(k.arah, 1); g.rotate(jalan ? Math.sin(a * 0.5) * 0.05 : 0.07 + Math.sin(this.t * 13) * 0.05); g.drawImage(im, 0, 0, im.naturalWidth, im.naturalHeight * 0.74, -w / 2, -h * 0.92, w, h * 0.74); g.restore(); this.busa(g, k.x - k.arah * 2, 36, 0.8);
  }
  gambarBoneka(dt) {
    const { n, c, U, N, C, fase: f, t } = this, udara = f === 'terbang' || f === 'datang', tg = this.tarikan;
    if (udara) { C.look(clamp((n.x - c.x) / 150, -1, 1), clamp((n.y - this.duduk) / 160, -0.3, 1)); N.look(this.tergoda ? clamp(this.tergoda.dx / 60, -1, 1) : clamp(n.vx / 260, -1, 1), n.vy > 0 ? 0.7 : -0.6); }
    else if (f === 'mulai') { const q = this.lirik || { x: 0, y: 0 }; C.look(q.x + Math.sin(t * 0.5) * 0.25, q.y); N.look(q.x + Math.sin(t * 0.7 + 1) * 0.4, q.y + 0.1); } else if (f === 'tarik') { N.look(tg?.aim || 0, 0.9); C.look(tg?.aim || 0, 0.9); } else if (f === 'siap') { N.look(Math.sin(t * 0.7) * 0.5, 0.2); C.look(0, 0.1); }
    N.happyClock = 0; if (f !== 'usai') C.happyClock = 0; N.update(dt || 1e-4); C.update(dt || 1e-4); const pn = N.pose.ngunguk, pc = C.pose.cegu, atur = (r, p, o) => { if (r.pose[p]) Object.assign(r.pose[p], o); };
    const remas = (p, q) => { const s = 1 / Math.sqrt(1 + q); p.sy *= 1 + q; p.sx *= s; p.sz *= s; }, qc = clamp(this.qC.x, -0.36, 0.26); remas(pn, clamp(this.qN.x, -0.42, 0.34)); remas(pc, qc);
    const jalan = clamp(Math.abs(c.vx) / 380); pc.rx = (pc.rx || 0) + 0.1; pc.py = (pc.py || 0) + Math.abs(Math.sin(t * 17)) * jalan * 0.09; pc.rz = (pc.rz || 0) + this.miringC.x + Math.sin(t * 17) * 0.05 * jalan; for (const [p, s] of [['foot_L', 0], ['foot_R', Math.PI]]) if (C.pose[p]) C.pose[p].rx = (C.pose[p].rx || 0) + Math.sin(t * 17 + s) * 0.5 * jalan;
    if (udara) {
      const naik = clamp(n.vy / 500, -1, 1), dekat = 0.75 + 0.5 * clamp(1 - (n.y - this.duduk) / 260);
      for (const [p, s] of [['arm_L', -1], ['arm_R', 1]]) { atur(N, p, f === 'datang' ? { rz: s > 0 ? 2.5 : -0.7 } : n.bawa ? { rz: s * 0.55, rx: -0.9, ry: -s * 0.7 } : { rz: s * (1.5 + naik * 0.7 + Math.sin(t * 11 + s) * 0.12) }); atur(C, p, { rz: s * dekat }); }
      atur(N, 'leg_L', { rx: Math.sin(t * 9) * 0.35 - 0.2 }); atur(N, 'leg_R', { rx: Math.sin(t * 9 + 2) * 0.35 - 0.2 });
    }
    // wajah: melotot senang di udara, mengedip begitu dapat buah, memejam waktu mendarat di lumut; Cegu ternganga kalau Ngunguk turun jauh darinya
    const melotot = udara && !(n.bawa && n.bawa.t < 0.7), pejam = f === 'jatuh' && this.tFase < 0.95;
    if (melotot) { atur(N, 'eye_R_open', { hidden: false, sx: 1.12, sy: 1.16 }); atur(N, 'eye_R_wink', { hidden: true }); atur(N, 'eye_L', { sx: 1.12, sy: 1.16 }); } else { atur(N, 'eye_R_open', { hidden: true }); atur(N, 'eye_R_wink', { hidden: false }); if (pejam) atur(N, 'eye_L', { sx: 1.25, sy: 0.16 }); }
    const cemas = f === 'terbang' && n.vy < -60 && n.y < 420 && Math.abs(n.x - c.x) > this.separuh * 1.5 || pejam; this.cemas = lerp(this.cemas || 0, cemas ? 1 : 0, 1 - Math.exp(-(dt || 0) * 14)); if (this.cemas > 0.02) { const q = this.cemas; atur(C, 'mouth', { sx: 1 + 0.35 * q, sy: 1 + 1.1 * q }); for (const e of ['eye_L', 'eye_R']) atur(C, e, { py: 0.03 * q }); for (const e of ['eye_top_L', 'eye_top_R']) atur(C, e, { sx: 1 + 0.4 * q, sy: 1 + 0.4 * q }); }
    const pel = f === 'usai' && this.peluk ? halus(0.05, 0.8, this.peluk.t) : 0; if (pel) for (const [r, p, v] of [[N, 'arm_R', 1.25], [N, 'arm_L', -0.5], [C, 'arm_L', -0.75], [C, 'arm_R', 0.5]]) if (r.pose[p]) r.pose[p].rz = (r.pose[p].rz || 0) + v * pel;
    // Ngunguk berputar di tengah badannya, bukan di kakinya; saat duduk ia ikut turun bersama kepala Cegu yang tertekan
    const X = x => (x - this.W / 2) / U, goyang = pel * Math.sin(t * 3) * 0.05, duduk = f === 'siap' || f === 'tarik' || f === 'mulai', putar = udara || f === 'jatuh' || f === 'naik', h = this.tN / U * 0.5, px = tg ? tg.aim * tg.p : 0, rz = n.rz - px * 0.28 - pel * 0.12 + goyang; if (putar) pn.py = pn.px = 0;
    const x = X(n.x) - px * 0.16 + pel * 0.12 + (putar ? Math.sin(rz) * h : 0), y = n.y / U + (duduk ? this.duduk / U * qc * 0.92 : 0) + (putar ? h - Math.cos(rz) * h : 0);
    this.stage.draw({ cegu: C.pose, ngunguk: n.ada ? N.pose : { ngunguk: { sx: 1e-4, sy: 1e-4, sz: 1e-4 } } }, { rakit: { x: f === 'usai' ? lerp(X(c.x), 0, halus(0, .7, this.tFase)) : X(c.x), py: clamp(this.qC.x, -0.3, 0.2) * 0.16, rz: this.miringC.x * 0.35 }, cegu: { x: X(c.x) - pel * 0.08, z: 0, ry: clamp(c.vx / 900, -0.5, 0.5) - pel * 0.22, rz: pel * 0.07 + goyang }, ngunguk: { x, py: y, z: duduk ? 0.12 : 0.3, air: !duduk && f !== 'usai', ry: (udara ? clamp(n.vx / 500, -0.6, 0.6) : 0) + pel * 0.3, rz } });
  }
  gambarBidik(g) {                                                                                    // hanya awal lintasannya; sisanya kejutan
    const p = this.tarikan, m = { x: this.c.x, y: this.duduk, ...lontar(p.aim, p.p) }; g.save(); g.fillStyle = '#17524E'; g.strokeStyle = 'rgba(251,249,242,.95)'; g.lineWidth = 2;
    for (let i = 1; i <= 90; i++) { langkahTerbang(m, 1 / 120, this.W, this.rN); if (i % 8 || i < 14) continue; const a = 1 - i / 100; g.globalAlpha = 0.3 + 0.7 * a; g.beginPath(); g.arc(m.x, this.Y(m.y + this.tN * 0.5), 5.4 * a + 1.4, 0, 7); g.stroke(); g.fill(); } g.restore();
  }
  gambarBeo(g, par) {
    const im = this.gambarnya.duduk; const D = this.tengger; g.lineCap = 'round'; for (const [w, k] of [[8, '#3d2a18'], [4.5, '#7a5a35']]) { g.strokeStyle = k; g.lineWidth = w; g.beginPath(); g.moveTo(-12, D.y + 30 + par); g.quadraticCurveTo(D.x * 0.55, D.y + 2 + par, D.x + 62, D.y + 12 + par); g.stroke(); } taruh(g, this.sp.helai[1], D.x + 60, D.y + 12 + par, 0.3, 0.8); taruh(g, this.sp.helai[3], D.x + 40, D.y + 9 + par, -0.7, 0.7); taruh(g, this.sp.helai[4], 12, D.y + 20 + par, -0.9, 0.8); if (!im) return; const [bx, by, bw, bh] = LUKISAN.beo, s = this.sL, a = this.beo.angguk, { x, y } = this.tengger, k = 1 + a * 0.04;
    g.save(); g.translate(x, y + par - a * 5); g.rotate(Math.sin(this.t * 0.8) * 0.018 + a * 0.2 * Math.sin(this.t * 13)); g.scale(k, k); g.drawImage(im, this.oxL + bx * s - x, this.oyL + by * s - y, bw * s, bh * s); g.restore();
  }
  gambarBeoTerbang(g) {
    const im = this.gambarnya.badan; if (!im) return; const t = this.beo.t, a = this.jalurBeo(t), b = this.jalurBeo(t + 0.03), arah = b.x - a.x < -0.2 ? -1 : 1, s = this.sL, [, , bw, bh] = LUKISAN.beo, kep = Math.sin(t * 21), sy = this.sp.sayap, px = -bw * s * 0.5, py = -bh * s * 0.38, bx = px + 118 * s, by = py + 44 * s;
    const kepak = (x, y, rot, a) => { g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(rot); g.scale(1, 1 - 0.25 * Math.abs(kep)); g.drawImage(sy.c, -sy.ox * 0.86, -sy.oy * 0.86, sy.w * 0.86, sy.h * 0.86); g.restore(); };
    g.save(); g.translate(a.x, a.y - kep * 2.5); g.scale(arah, 1); g.rotate(clamp((b.y - a.y) * 0.12, -0.5, 0.5) + 0.12); kepak(bx + 8, by - 3, 0.75 + kep * 0.75, 0.85); g.drawImage(im, px, py, bw * s, bh * s); kepak(bx, by, 0.62 + kep * 0.95, 1); g.restore();
    if (t > 1.5 && t < 2.6 && this.beo.buah) taruh(g, this.sp.buah[this.beo.buah.jenis], a.x + arah * bw * s * 0.46, a.y + 8, 0.2, 0.5);
  }

  /** Keadaan untuk tuan rumah dan uji; hanya dibaca. */
  get keadaan() { return { fase: this.fase, t: this.t, W: this.W, S: this.S, n: { ...this.n }, c: { x: this.c.x }, duduk: this.duduk, isi: this.isi.length, jatuhan: this.jatuhan.length, buah: this.buah.filter(b => b.ada && b.lahir < this.t).map(b => ({ x: b.x, y: b.y, jenis: b.jenis })), gelinding: this.gelinding.length, baru: this.baru.id, emas: this.baru.emas, kura: this.kura?.fase ?? null, lagu: this.lagu.length, mutu: this.mutu, kartu: !!this.kartuTampil }; }
  destroy() {
    clearTimeout(this.namaT); this.baru.tutup = true;
    this.hidup = false; cancelAnimationFrame(this.raf); this.ro?.disconnect(); for (const [o, e, f, opt] of this.dengarkan) o.removeEventListener(e, f, opt); this.siul?.henti(); this.bunyi.tutup();
    this.stage?.dispose(); for (const r of [this.N, this.C]) { r.autoFidget = true; r.setState('idle'); } this.akar.remove();
  }
}

export const tangkap = { id: 'tangkap', judul: 'Tangkap, Kak!', ikon: '🍌', versi: '0.3.0', layar: 'penuh', mount: (el, api) => new Permainan(el, api) };
