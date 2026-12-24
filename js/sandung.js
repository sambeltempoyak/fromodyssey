// Sesekali tersandung pulau (sejak 1.31): kejutan kecil di peta Belajar, dipasang js/pulau.js.
//   tersandung  Ngunguk meloncat ke tepi pulau, oleng, terpeleset, bergelantungan di rumputnya, lalu jatuh terduduk
//   menabrak    Cegu terbang santai sambil senyum dan menabrak pulaunya dengan perut (HP: dengan kepala, dari bawah; di samping pulau tidak ada ruang)
//   ditangkap   Ngunguk bergelantungan, Cegu datang, dan mengantarnya pulang di atas kepala
// Besar mereka sama dengan saat berdiri di pulaunya (Ngunguk .68 dari Cegu), dan pulaunya ikut merasakan: turun sedikit oleh Ngunguk, bergoyang betul oleh Cegu.
// Sejak 1.33 mereka tinggal di ATAS pulau (js/hinggap.js), jadi tiap adegan berangkat dari sana dan pulang ke sana. Yang jatuh mendarat di tepi bawah
// layar, lantai yang sama dengan saat mereka dilempar (js/badan.js: tepiLayar); dari situ Ngunguk melompat naik lagi dan Cegu terbang naik.
//
// Kejutan, bukan gangguan:
//   - bonekanya tidak menangkap ketukan, dan bergelantungan di depan tebing tanah sehingga batu pijakannya tetap terbaca (tests/sandung.test.mjs);
//   - mulai hanya kalau Berta sedang diam: tidak ada balon, jendela, tetikus di atas batu atau kartu, atau halaman yang sedang berpindah;
//   - sentuhan, gulungan, atau tombol pertama menyudahinya: mereka langsung melompat pulang (kalau petanya sedang digulir, ikut tergulung bersamanya);
//   - tidak ada kalau gerak dikurangi, bonekanya disembunyikan, atau perpindahan halaman dipilih "Langsung". Tidak ada yang disimpan.
//
//   const j = jaga(elemen .dunia);  j.henti();          coba(nama?) → Promise<boolean>   langsung main, untuk uji
import { kurangiGerak } from './badan.js';
import { pojok, sapa, pinjam, kembalikan, tr, kulit } from './pindah.js';
import { serukan } from './util.js';

const LANTAI = 6;      // px dari tepi bawah layar: tempat telapak kaki yang jatuh

/** Tempat di pulau, bagian 0..1 dari gambarnya. Tebing semua pulau sama bentuknya (scripts/dunia/pulau.py: `alas`), jadi angkanya cukup sekali. */
export const TEBING = { kiri: [.10, .687], kanan: [.924, .772], bawah: [.80, .874] };
/** Yang ditutupi Ngunguk selama bergelantungan, dalam lebar kanvasnya dari pegangannya: [kiri, atas, kanan, bawah]. */
export const GANTUNG = [-.40, -.34, .40, .60];

const PI2 = Math.PI * 2, G = 2700, KAKI = .0928, TENGAH = .487, BADAN = .909;      // G px/detik² seperti js/badan.js; sisanya bagian dari lebar kanvas: jarak telapak ke tepi bawahnya, tinggi titik tengah badan, tinggi badan
const jepit = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), halus = u => u * u * (3 - 2 * u), antara = (u, a, b) => jepit((u - a) / (b - a)), campur = (a, b, u) => a + (b - a) * u;
const acak = (a, b) => a + Math.random() * (b - a), pilih = a => a[Math.floor(Math.random() * a.length)], tunggu = ms => new Promise(r => setTimeout(r, ms));
const reda = (t, cepat, laju) => Math.exp(-t * cepat) * Math.cos(t * laju);      // goyangan yang mereda, t dalam detik

const KATA = {
  gantung: ['Eh, eh, eh!', 'Licin!', 'Jangan goyang, Pulau!', 'Rumputnya kuat, kan?'], panggil: ['Kak Ceguuu!', 'Kak, jemput!'], jatuh: ['Aduh!', 'Gubrak!', 'Bruk!'],
  bangun: ['Nggak sakit, kok!', 'Hehe. Lagi?', 'Siapa taruh pulau di sini?'], tabrak: ['Buk.', 'Duk.'], maaf: ['Maaf, Pulau.', 'Oh. Ada pulau.', 'Permisi, ya.'],
  hati: ['Hati-hati, Dek.', 'Pelan-pelan, Dek.', 'Oyi, Dek. Berdiri lagi.'], tertawa: ['Wkwk, Kak!', 'Matanya dibuka, Kak!', 'Pulaunya kaget!'], jemput: ['Sebentar, Dek.', 'Cegu ke situ.'], dapat: ['Dapat.', 'Hap.'], makasih: ['Makasih, Kak!', 'Taksi Cegu!'],
};

/* ---------- anggota badan ---------- */
const tangan = (p, k, g = 0) => { p.arm_L.rz = -k - g; p.arm_R.rz = k + g; };
const sayap = (p, t, k) => { const f = Math.sin(t * 34) * .7 * k; p.ear_L.rz = (p.ear_L.rz || 0) + .45 * k + f; p.ear_R.rz = (p.ear_R.rz || 0) - .45 * k - f; };
const POSE = {
  girang: (p, t) => { tangan(p, .9, Math.sin(t * 13) * .25); },
  oleng: (p, t) => { p.arm_L.rz = -1.5 - Math.sin(t * 25) * 1.1; p.arm_R.rz = 1.5 - Math.sin(t * 25) * 1.1; p.leg_L.rx = Math.sin(t * 19) * .4; p.leg_R.rx = -Math.sin(t * 19) * .4; },
  gantung: (p, t) => { tangan(p, 2.5); p.leg_L.rx = -.5 + Math.sin(t * 16) * .7; p.leg_R.rx = -.5 - Math.sin(t * 16) * .7; },
  jatuh: (p, t) => { tangan(p, 2.1, Math.sin(t * 30) * .4); p.leg_L.rx = p.leg_R.rx = -.9; },
  duduk: p => { tangan(p, .35); p.leg_L.rx = p.leg_R.rx = -.75; },
  tumpang: (p, t) => { tangan(p, 1.8, Math.sin(t * 15) * .35); p.leg_L.rx = p.leg_R.rx = -.9; },
  terbang: (p, t) => { sayap(p, t, 1); p.foot_L.rx = Math.sin(t * 7) * .35; p.foot_R.rx = -Math.sin(t * 7) * .35; },
  kaget: (p, t) => { p.ear_L.rz = (p.ear_L.rz || 0) - .35; p.ear_R.rz = (p.ear_R.rz || 0) + .35; tangan(p, .9, Math.sin(t * 28) * .15); p.foot_L.rx = p.foot_R.rx = -.5; },
};

let kini = null;      // adegan yang sedang main
const BUBAR = Symbol('bubar');

class Adegan {
  constructor(pulau) {
    const g = pulau.querySelector('.pl-gambar'); Object.assign(this, { gambar: g, batu: pulau.querySelector('.nodes'), papan: pulau.querySelector('.pl-papan'), kotak: g.getBoundingClientRect(), lantai: innerHeight - LANTAI, asal: {}, letak: {}, jalan: {}, hadap: {}, pose: {}, bayang: {}, anim: [], benda: [], goyang: null, mati: false });
  }
  /** Pindahkan boneka dari tempatnya berdiri ke panggung, tepat di tempat dan ukuran yang sama. asal = rumahnya di atas pulau. */
  mulai(siapa) {
    const A = siapa.map(pojok); if (A.some(a => !a)) return false; const p = this.p = pinjam(this); if (!p) return false; const ikut = {}; kini = this;
    siapa.forEach((w, i) => {
      const a = A[i], o = this.asal[w] = { x: a.x, y: a.y - KAKI * a.w, c: a.w }; this.letak[w] = { x: o.x, y: o.y, r: 0, sx: 1, sy: 1 }; this.hadap[w] = 0;
      ikut[w] = { w: a.w, rasa: 'idle', pose: (q, t) => this.bingkai(w, q, t) };
      const s = this.bayang[w] = this.tambah('sd-bayang'); s.style.cssText = `left:${-o.c * .3}px;top:${-o.c * .055}px;width:${o.c * .6}px;height:${o.c * .13}px`;
    });
    p.nyalakan(ikut); for (const w of siapa) { const a = p.aktor[w]; a.b.style.transform = tr(this.letak[w]); this.bayang[w].style.transform = this.bayangan(w, this.letak[w]).transform; a.seru = document.createElement('span'); a.seru.className = 'as-seru'; a.b.append(a.seru); document.body.classList.add('pindah-' + w); }
    p.el.classList.add('sandung'); document.body.classList.add('sedang-pindah'); return true;
  }
  bingkai(w, q, t) { const v = this.p.aktor[w].view.view; v.yaw += (this.hadap[w] - v.yaw) * .14; const f = POSE[this.pose[w]]; if (f) f(q, t); }
  rig(w) { return this.p.aktor[w].rig; }
  tambah(kelas) { const e = document.createElement('i'); e.className = kelas; this.p.el.prepend(e); this.benda.push(e); return e; }
  /** sisi = di samping kakinya, di depan tebing: di atas kepalanya ada batu pijakan. */
  seru(w, daftar, sisi = false) { const s = this.p.aktor[w].seru; s.classList.toggle('sisi', sisi); serukan(s, pilih(daftar)); }
  /** Yang tidak ikut main menengok dari tempatnya berdiri, lalu berkomentar. */
  tanggap(w, daftar, ms) { setTimeout(() => { if (!this.mati) sapa(w, (b, k) => { k.rig.look(w === 'cegu' ? -1 : 1, .25); if (w === 'ngunguk') k.rig.poke(.8); k.kata(pilih(daftar)); }); }, ms); }

  /* ---- gerak ---- */
  /** Bayangannya jatuh di rumput pulau selama ia di atasnya (setinggi rumahnya), dan di lantai begitu ia sudah di luar atau di bawah pulau. Di antaranya tidak ada bayangan. */
  bayangan(w, k) {
    const o = this.asal[w], K = this.kotak, luar = Math.max(K.left + K.width * TEBING.kiri[0] - k.x, k.x - K.left - K.width * TEBING.kanan[0], (k.y - o.y) * 1.2) / (o.c * .3);
    const pulau = (.85 - Math.max(0, o.y - k.y) / 330) * jepit(1 - luar), lantai = .85 - (this.lantai - k.y) / 230, di = pulau >= lantai ? o.y : this.lantai, h = Math.max(0, di - k.y);
    return { transform: `translate(${k.x.toFixed(1)}px,${di.toFixed(1)}px) scale(${Math.max(.35, 1 - h / 700).toFixed(3)})`, opacity: Math.max(0, pulau, lantai).toFixed(2) };
  }
  /** f(u 0..1) → { x, y = telapak kaki, r = miring (radian), sx, sy }. Dijalankan peramban sebagai keyframe, jadi tetap mulus. */
  async gerak(w, ms, f) {
    const a = this.p.aktor[w], N = Math.max(5, Math.round(ms / 20)), F = Array.from({ length: N + 1 }, (_, i) => f(i / N)), o = { duration: ms, fill: 'both', easing: 'linear' };
    const x = a.b.animate(F.map(k => ({ transform: tr(k) })), o); this.anim.push(x, a.k.animate(F.map(k => ({ transform: kulit(k) })), o), this.bayang[w].animate(F.map(k => this.bayangan(w, k)), o));
    this.jalan[w] = { f, ms, t0: performance.now() }; this.letak[w] = F[N]; await Promise.race([x.finished.catch(() => {}), tunggu(ms + 500)]); if (this.mati) throw BUBAR;
  }
  async jeda(ms) { await tunggu(ms); if (this.mati) throw BUBAR; }
  /** Berputar di titik tengah badannya, bukan di telapak kaki: C = titik tengah. */
  poros(w, cx, cy, r, k = {}) { const h = this.asal[w].c * TENGAH; return { ...k, x: cx - h * Math.sin(r), y: cy + h * Math.cos(r), r }; }
  remas(w, ms, k = .18) { const a = { ...this.letak[w], r: 0 }; return this.gerak(w, ms, u => { const s = k * Math.sin(Math.PI * u); return { ...a, sx: 1 + s * .7, sy: 1 - s }; }); }
  lompat(w, ke, ms, tinggi, remas = .16) {
    const a = this.letak[w], c = this.asal[w].c, d = (ke.x - a.x) / c;
    return this.gerak(w, ms, u => { const j = jepit(u / .86), e = Math.sin(Math.PI * antara(u, .86, 1)), v = Math.sin(Math.PI * j); return { x: campur(a.x, ke.x, j), y: campur(a.y, ke.y, j) - 4 * tinggi * j * (1 - j), r: jepit(d * .1, -.22, .22) * v, sx: 1 - .06 * v + remas * .7 * e, sy: 1 + .08 * v - remas * e }; });
  }
  jatuh(w, x, putar = 0) {
    const a = this.letak[w], y1 = this.lantai, h = this.asal[w].c * TENGAH, x0 = a.x + h * Math.sin(a.r), y0 = a.y - h * Math.cos(a.r), d = Math.max(16, y1 - h - y0), ms = jepit(Math.sqrt(2 * d / G) * 1000, 190, 660);
    return this.gerak(w, ms, u => this.poros(w, campur(x0, x, u), campur(y0, y1 - h, u * u), campur(a.r, putar * PI2, u), { sx: 1 - .05 * u, sy: 1 + .08 * u }));
  }
  /** Sampai di lantai: gepeng, memantul dua kali, lalu diam. */
  mendarat(w, ms, pantul, gepeng) {
    const a = this.letak[w], c = this.asal[w].c, y = this.lantai; this.debu(a.x, y + c * .02, c);
    return this.gerak(w, ms, u => { const p = antara(u, .13, .60), q = antara(u, .60, .82), e = reda(u * 1.5, 4.2, 15); return { x: a.x, y: y - pantul * c * 4 * p * (1 - p) - pantul * c * .8 * q * (1 - q), r: .07 * Math.sin(u * 15) * (1 - u), sx: 1 + gepeng * .8 * e, sy: 1 - gepeng * e }; });
  }
  /** Kembali ke rumahnya di atas pulau: Ngunguk dengan satu lompatan tinggi dari lantai, Cegu terbang naik. Lalu menghadap ke depan lagi, supaya bergantinya dengan boneka yang asli tidak kelihatan. */
  async pulang(w, ms, { terbang = false } = {}) {
    const a = this.letak[w], o = this.asal[w], c = o.c, naik = Math.max(0, a.y - o.y), kiri = o.x < a.x; this.hadap[w] = Math.abs(o.x - a.x) < c * .4 ? 0 : kiri ? .5 : -.5;
    if (terbang) { this.pose[w] = 'terbang'; await this.remas(w, 200, .12); await this.gerak(w, ms + naik * 1.3, u => { const e = halus(u); return { x: campur(a.x, o.x, e), y: campur(a.y, o.y, halus(jepit(u * 1.25))) - c * .30 * Math.sin(Math.PI * e), r: (kiri ? -1 : 1) * .12 * Math.sin(Math.PI * u), sx: 1, sy: 1 }; }); }
    else { this.pose[w] = 'girang'; await this.remas(w, 180, .2); await this.lompat(w, { x: o.x, y: o.y }, ms + naik * .5, c * .7 + naik * .3, .14); }
    this.hadap[w] = 0; this.pose[w] = ''; await this.remas(w, 300, .08);
  }

  /* ---- pulau ---- */
  /** Letak satu titik di gambar pulau, dalam px layar, kalau pulaunya sedang miring d derajat. */
  titik([fx, fy], d = 0) { const k = this.kotak, a = d * Math.PI / 180, x = (fx - .5) * k.width, y = (fy - .5) * k.height; return { x: k.left + k.width / 2 + x * Math.cos(a) - y * Math.sin(a), y: k.top + k.height / 2 + x * Math.sin(a) + y * Math.cos(a) }; }
  /** f(u) → { r = derajat, x, y }. Gambar dan batu bergerak sebagai satu badan; papan namanya berayun sedikit lebih jauh, seperti digantung. */
  miring(ms, f) {
    const N = Math.max(8, Math.round(ms / 24)), F = Array.from({ length: N + 1 }, (_, i) => ({ r: 0, x: 0, y: 0, ...f(i / N) })), o = { duration: ms, fill: 'both', easing: 'linear' }, h = this.kotak.height * .36;
    const K = F.map(k => ({ rotate: k.r.toFixed(3) + 'deg', translate: `${k.x.toFixed(2)}px ${k.y.toFixed(2)}px` })); for (const e of [this.gambar, this.batu]) this.anim.push(e.animate(K, o));
    this.anim.push(this.papan.animate(F.map((k, i) => { const l = F[Math.max(0, i - 4)].r; return { rotate: (k.r + (k.r - l) * 1.6).toFixed(3) + 'deg', translate: `calc(-50% + ${(k.x - Math.sin(k.r * Math.PI / 180) * h).toFixed(2)}px) calc(-50% + ${k.y.toFixed(2)}px)` }; }), o));
    this.goyang = { f, ms, t0: performance.now() };
  }

  /* ---- benda kecil ---- */
  debu(x, y, c) {
    for (let i = 0; i < 7; i++) { const s = i % 2 ? 1 : -1, d = c * (.10 + .05 * i), e = this.tambah('sd-debu'), b = c * acak(.10, .19); e.style.cssText = `left:${x - b / 2}px;top:${y - b}px;width:${b}px;height:${b}px`;
      this.anim.push(e.animate([{ transform: `translate(${s * c * .16}px,0) scale(.4)`, opacity: .85 }, { transform: `translate(${s * (c * .2 + d)}px,${-c * acak(.03, .16)}px) scale(1.15)`, opacity: 0 }], { duration: acak(380, 620), fill: 'both', easing: 'cubic-bezier(.1,.7,.4,1)' })); }
  }
  daun(n, { x = [.18, .86], y = [.20, .44] } = {}) {
    for (let i = 0; i < n; i++) { const a = this.titik([acak(...x), acak(...y)]), e = this.tambah('sd-daun'), s = pilih([-1, 1]), j = acak(130, 260), l = acak(12, 30), p = acak(0, 360); e.style.cssText = `left:${a.x}px;top:${a.y}px;background:${pilih(['#8CCB3A', '#6FAE2C', '#A9D94E', '#558F24'])};scale:${acak(.8, 1.35).toFixed(2)}`;
      this.anim.push(e.animate([0, .2, .4, .6, .8, 1].map((u, k) => ({ transform: `translate(${(s * l * Math.sin(k * 1.9)).toFixed(1)}px,${(j * u ** 1.25).toFixed(1)}px) rotate(${(p + s * 70 * Math.sin(k * 1.9 + .6)).toFixed(0)}deg)`, opacity: u < .8 ? 1 : 1 - (u - .8) * 5 })), { duration: acak(1250, 2100), delay: acak(0, 160), fill: 'both', easing: 'linear' })); }
  }
  bintang(w, ms) {
    const a = this.letak[w], c = this.asal[w].c, x = a.x, y = a.y - c * BADAN - c * .02, rx = c * .36, ry = c * .10;
    for (let i = 0; i < 3; i++) { const e = this.tambah('sd-bintang'), b = c * .17; e.style.cssText = `left:${x - b / 2}px;top:${y - b / 2}px;width:${b}px;height:${b}px`; this.p.el.append(e);
      this.anim.push(e.animate(Array.from({ length: 25 }, (_, k) => { const u = k / 24, t = u * PI2 * 1.6 + i * PI2 / 3, d = Math.sin(t); return { transform: `translate(${(Math.cos(t) * rx).toFixed(1)}px,${(d * ry).toFixed(1)}px) scale(${(.85 + .3 * d).toFixed(2)})`, opacity: Math.min(1, u * 8, (1 - u) * 6) }; }), { duration: ms, fill: 'both', easing: 'linear' })); }
  }

  /* ---- berhenti ---- */
  /** Berta menyentuh layar: dari mana pun mereka berada, langsung melompat pulang, dan pulaunya kembali diam. */
  bubar() {
    if (this.mati) return; this.mati = true; const now = performance.now(), W = Object.keys(this.asal), di = {}; for (const w of W) { const j = this.jalan[w], u = j && (now - j.t0) / j.ms; di[w] = j && u < 1 ? j.f(jepit(u)) : this.letak[w]; }
    const g = this.goyang, m = g && now - g.t0 < g.ms ? { r: 0, x: 0, y: 0, ...g.f((now - g.t0) / g.ms) } : null; this.anim.forEach(a => a.cancel()); this.anim = []; for (const e of this.benda.splice(0)) if (Object.values(this.bayang).includes(e)) this.benda.push(e); else e.remove();
    if (m) this.miring(200, u => ({ r: m.r * (1 - halus(u)), x: m.x * (1 - halus(u)), y: m.y * (1 - halus(u)) }));
    // HP: petanya mungkin sedang digulir. Panggungnya ikut tergulung, jadi mereka tetap mendarat di pulaunya, bukan di tempat pulau itu tadi berada.
    const x0 = scrollX, y0 = scrollY; this.ikut = () => { this.geser = [x0 - scrollX, y0 - scrollY]; this.p.el.style.translate = `${this.geser[0]}px ${this.geser[1]}px`; }; addEventListener('scroll', this.ikut, { passive: true });
    const ms = 330, A = W.map(w => { const a = di[w], o = this.asal[w], r = Math.atan2(Math.sin(a.r || 0), Math.cos(a.r || 0)); this.pose[w] = ''; this.hadap[w] = 0; this.p.aktor[w].seru.classList.remove('on');
      this.gerak(w, ms, u => ({ x: campur(a.x, o.x, halus(u)), y: campur(a.y, o.y, u * u) - o.c * .35 * 4 * u * (1 - u), r: r * (1 - u), sx: 1, sy: 1 })).catch(() => {}); return this.anim[this.anim.length - 3]; });
    Promise.race([Promise.all(A.map(a => a.finished.catch(() => {}))), tunggu(ms + 300)]).then(() => { this.serah = true; this.selesai(); });
  }
  selesai() {
    if (this.tamat) return; this.tamat = this.mati = true; this.anim.forEach(a => a.cancel()); this.benda.forEach(e => e.remove()); if (this.ikut) removeEventListener('scroll', this.ikut);
    if (this.p) { for (const w in this.asal) { const a = this.p.aktor[w]; a.b.style.transform = ''; if (a.seru) { a.seru.remove(); a.seru = null; } } this.p.el.classList.remove('sandung'); this.p.el.style.translate = ''; this.p.padam(); }
    document.body.classList.remove('sedang-pindah', 'pindah-ngunguk', 'pindah-cegu'); kembalikan(this); if (kini === this) kini = null;
    // Biasanya boneka yang asli sudah menunggu tepat di tempat pemerannya berhenti. Kalau Berta menyudahinya dengan berpindah pulau, rumah mereka sudah di pulau yang baru: yang asli meneruskan dari sini dan melompat ke sana.
    const [gx, gy] = this.geser || [0, 0], pindah = this.serah && this.gambar.isConnected && !document.documentElement.classList.contains('lompat-pulau');
    for (const w in this.asal) sapa(w, b => { const k = this.letak[w], x = k.x + gx, y = k.y + gy, q = pindah && pojok(w); if (q && Math.hypot(q.x - x, q.y - q.w * KAKI - y) > 8) { b.taruh(x, y); b.el.classList.add('melayang'); b.pulang({ cara: 'lompat' }); } else b.remas(.45); });
  }
}

/* ================= adegannya ================= */
/** Ngunguk sampai bergelantungan di tepi kiri pulau. */
async function keTepi(a) {
  const w = 'ngunguk', o = a.asal[w], c = o.c, T = a.titik(TEBING.kiri), jauh = T.x - o.x, R = a.rig(w); a.hadap[w] = jauh < -c * .4 ? .5 : -.15; a.pose[w] = 'girang'; R.setState('happy');
  await a.remas(w, 200, .2); await a.lompat(w, { x: o.x, y: o.y }, 240, c * .36);      // satu loncatan girang di tempat, lalu loncatan besar ke tepi kiri pulaunya
  const naik = T.y - c * .20, ke = { x: T.x + c * .02, y: naik }; await a.lompat(w, ke, 380 + Math.max(0, o.y - naik) * .32 + Math.max(0, Math.abs(jauh) - c * 1.5) * .5, c * 1.0 + Math.max(0, o.y - naik) * .10, .10);      // hanya sampai di bibir rumput
  a.pose[w] = 'oleng'; R.setState('listen'); const d0 = -.75, turun = u => d0 * halus(jepit(u * 2.2)); a.miring(520, u => ({ r: turun(u) }));
  await a.gerak(w, 520, u => { const t = a.titik(TEBING.kiri, turun(u)); return { x: t.x + c * .02, y: t.y - c * .20, r: .24 * Math.sin(u * PI2 * 1.6) * (.5 + u) - .52 * u ** 4, sx: 1, sy: 1 }; });
}
/** Tersangkut: tangannya di rumput, badannya berayun di depan tebing. */
async function gantung(a, ms) {
  const w = 'ngunguk', c = a.asal[w].c, L = c * .58, d0 = -.75, d1 = -1.25; a.pose[w] = 'gantung'; a.hadap[w] = -.1;
  const m = u => { const t = u * ms / 1000; return d1 + (d0 - d1) * reda(t, 4.5, 15) - .5 * Math.exp(-t * 5) * Math.sin(t * 15); }, F = u => { const t = u * ms / 1000, T = a.titik(TEBING.kiri, m(u)), r = .36 * reda(t, .5, 6.6); return { x: T.x - L * Math.sin(r), y: T.y + L * Math.cos(r), r, sy: 1 + .15 * reda(t, 6, 24), sx: 1 - .07 * reda(t, 6, 24) }; };
  const x = a.letak[w], y = F(0); await a.gerak(w, 130, u => ({ x: campur(x.x, y.x, u), y: campur(x.y, y.y, u * u), r: campur(x.r, y.r, u), sx: 1, sy: 1 + .15 * u })); a.daun(3, { x: [.08, .13], y: [.67, .70] }); a.miring(ms, u => ({ r: m(u) })); a.akhir = m(1); await a.gerak(w, ms, F);
}
/** Pulau melenting naik begitu bebannya lepas. */
const lepas = (a, ms = 1000) => { const d = a.akhir; a.miring(ms, u => ({ r: d * reda(u * ms / 1000, 4.2, 13) * (1 - u ** 3) })); };

const ADEGAN = {
  async tersandung(a) {
    const w = 'ngunguk', c = a.asal[w].c, R = a.rig(w); await keTepi(a); const g = gantung(a, 1250); await Promise.all([g, a.jeda(260).then(() => a.seru(w, KATA.gantung, true))]);
    lepas(a); a.pose[w] = 'jatuh'; a.daun(4, { x: [.08, .14], y: [.67, .71] }); const tinggi = a.lantai - a.letak[w].y; await a.jatuh(w, a.letak[w].x - Math.min(c * .3, Math.max(0, a.letak[w].x - c * .55)), tinggi > c * 1.7 ? -1 : 0);
    a.letak[w].r = 0; a.pose[w] = 'duduk'; a.hadap[w] = 0; a.seru(w, KATA.jatuh); a.tanggap('cegu', KATA.hati, 620); await a.mendarat(w, 620, .42, .34);
    a.bintang(w, 1150); R.fidget('shake'); await a.jeda(1150); R.setState('happy'); a.seru(w, KATA.bangun); R.fidget('raspberry'); await a.remas(w, 260, .16); await a.jeda(520); await a.pulang(w, 560);
  },
  async menabrak(a) {
    const w = 'cegu', o = a.asal[w], c = o.c, R = a.rig(w), K = a.titik(TEBING.kanan), B = a.titik(TEBING.bawah), samping = innerWidth - K.x > c * 1.05; a.pose[w] = 'terbang'; R.setState('happy'); a.hadap[w] = -.5; await a.remas(w, 260, .15);
    const T = samping ? { x: K.x + c * .27, y: K.y + c * TENGAH } : { x: B.x, y: B.y + c * (BADAN - .04) };
    // jalan-jalan sebentar: dari atas pulau ia terbang keluar (ke kanan pulau; di HP turun ke bawahnya), berbalik, lalu meluncur santai makin cepat ke pulaunya sendiri
    const S = samping ? { x: Math.min(innerWidth - c * .5, K.x + c * 1.75), y: T.y - c * .5 } : { x: Math.min(innerWidth - c * .5, B.x + c * .3), y: Math.min(a.lantai - c * .04, T.y + c * 1.2) };
    await a.gerak(w, 700 + Math.hypot(S.x - o.x, S.y - o.y) * .9, u => ({ x: campur(o.x, S.x, halus(jepit(u * 1.5))), y: campur(o.y, S.y, halus(antara(u, .2, 1))) - c * .45 * Math.sin(Math.PI * jepit(u * 1.6)), r: .09 * Math.sin(Math.PI * u), sx: 1, sy: 1 }));
    a.hadap[w] = samping ? .5 : .12; const s0 = { ...a.letak[w] }, jauh = Math.hypot(T.x - s0.x, T.y - s0.y), ms = 620 + jauh * 1.7, bob = (u, k) => Math.sin(u * PI2 * 2.2) * c * .06 * k;
    await a.gerak(w, ms, u => samping ? { x: campur(s0.x, T.x, .25 * u + .75 * u ** 2.4), y: campur(s0.y, T.y, halus(jepit(u * 1.45))) + bob(u, 1 - u), r: -.10 * Math.sin(Math.PI * jepit(u * 1.1)) - .05 * u, sx: 1, sy: 1 } : { x: campur(s0.x, T.x, halus(jepit(u * 1.3))), y: campur(s0.y, T.y, .55 * u + .45 * u ** 3) + bob(u, 1 - u), r: .05 * Math.sin(u * 9), sx: 1, sy: 1 });
    // kena
    a.pose[w] = 'kaget'; R.setState('listen'); a.seru(w, KATA.tabrak); a.daun(9); sapa('ngunguk', b => b.remas(.6)); const gema = u => Math.exp(-u * 4.4) * Math.sin(u * 18) * (1 - u ** 4), k = c / 124;      // adiknya di atas pulau ikut terguncang
    a.miring(1300, samping ? u => ({ x: -17 * k * gema(u), r: -1.7 * gema(u) }) : u => ({ y: -15 * k * gema(u), r: -1.9 * gema(u) }));
    const s = a.letak[w]; await a.gerak(w, 110, u => { const e = Math.sin(Math.PI * .5 * u); return samping ? { ...s, x: s.x - c * .07 * e, sx: 1 - .26 * e, sy: 1 + .14 * e } : { ...s, y: s.y - c * .03 * e, sx: 1 + .16 * e, sy: 1 - .24 * e }; });
    const b = a.letak[w], x1 = samping ? T.x + c * .85 : Math.min(T.x + c * .04, innerWidth - c * .5); await a.gerak(w, samping ? 250 : 120, u => ({ x: campur(b.x, campur(b.x, x1, samping ? .75 : .4), u), y: b.y - (samping ? c * .16 * 4 * u * (1 - u * .8) * .6 : 0), r: (samping ? .34 : -.06) * halus(u), sx: campur(b.sx, 1, jepit(u * 2)), sy: campur(b.sy, 1, jepit(u * 2)) }));
    await a.jatuh(w, x1); a.letak[w].r = 0; a.hadap[w] = 0; a.pose[w] = ''; a.tanggap('ngunguk', KATA.tertawa, 420); await a.mendarat(w, 640, .16, .28);
    a.bintang(w, 900); await a.jeda(820); R.setState('idle'); a.seru(w, KATA.maaf); R.fidget('nod'); await a.jeda(1050); await a.pulang(w, 620, { terbang: true });
  },
  async ditangkap(a) {
    const n = 'ngunguk', g = 'cegu', o = a.asal[g], c = a.asal[n].c, C = o.c, N = a.rig(n), K = a.rig(g); await keTepi(a); const lama = gantung(a, 2500), T = a.titik(TEBING.kiri, -1.25), kaki = T.y + c * .58, bawah = { x: Math.max(T.x, C * .46), y: Math.min(a.lantai, kaki + C * .80 + c * .12) };
    const datang = (async () => {
      await a.jeda(450); a.seru(n, KATA.panggil, true); K.look(-1, .3); await a.jeda(420); a.seru(g, KATA.jemput); a.pose[g] = 'terbang'; a.hadap[g] = .5; await a.remas(g, 200, .14); const s = a.letak[g];
      await a.gerak(g, 1330, u => ({ x: campur(s.x, bawah.x, halus(antara(u, .34, 1))), y: campur(s.y, bawah.y, halus(jepit(u * 1.5))) - C * .3 * Math.sin(Math.PI * jepit(u * 2.4)), r: -.16 * Math.sin(Math.PI * antara(u, .3, 1)), sx: 1, sy: 1 }));      // naik sedikit, turun dulu di depan tebing, baru menyamping masuk tepat di bawah kakinya: tidak pernah menyenggol adiknya
    })(); await Promise.all([lama, datang]);
    // jatuh persis di kepalanya
    lepas(a); const s = a.letak[n], naik = (k, u = 0) => ({ x: k.x + C * .02, y: k.y - C * .78 - Math.abs(Math.sin(u)) * c * .05 }), di = naik(a.letak[g]); a.pose[n] = 'tumpang'; N.setState('happy'); await a.gerak(n, 150, u => ({ x: campur(s.x, di.x, u), y: campur(s.y, di.y, u * u), r: s.r * (1 - u), sx: 1, sy: 1 }));
    a.seru(g, KATA.dapat, true); const b = { ...a.letak[g] }, sampai = { x: o.x, y: o.y }, terbang = u => { const e = halus(jepit((u - .16) / .84)), h = u < .3 ? reda(u * 1.5, 7, 22) : 0; return { x: campur(b.x, sampai.x, e), y: campur(b.y, sampai.y, halus(jepit(e * 1.3))) - C * .22 * Math.sin(Math.PI * e) + C * .09 * Math.sin(Math.PI * jepit(u / .22)), r: .06 * Math.sin(Math.PI * e), sx: 1 + .10 * h, sy: 1 - .12 * h }; }, ms = 760 + Math.abs(b.x - sampai.x) * 1.1 + Math.abs(b.y - sampai.y) * .8;      // pulang ke rumah Cegu di atas pulau, adiknya di kepala
    a.hadap[g] = -.3; await Promise.all([a.gerak(g, ms, terbang), a.gerak(n, ms, u => { const k = terbang(u); return { ...naik(k, u * 22), r: k.r - .06 * Math.sin(u * 20), sx: 1.02, sy: .98 }; })]);
    const kiri = a.asal[n].x < o.x; a.hadap[n] = kiri ? .3 : -.3; a.pose[g] = ''; await Promise.all([a.lompat(n, { x: a.asal[n].x, y: a.asal[n].y }, 430, c * .5), a.remas(g, 300, .10)]);
    a.seru(n, KATA.makasih); a.hadap[n] = kiri ? -.35 : .35; a.hadap[g] = kiri ? .3 : -.3; a.pose[n] = ''; N.fidget('cheer'); K.fidget('nod'); await a.jeda(900);
    a.hadap[n] = 0; a.hadap[g] = 0; await a.remas(g, 300, .08);      // keduanya sudah di rumah: tinggal menghadap ke depan lagi
  },
};
const PEMAIN = { tersandung: ['ngunguk'], menabrak: ['cegu'], ditangkap: ['ngunguk', 'cegu'] };

/* ================= kapan ================= */
/** Pulau tempat mereka sedang berdiri, kalau pemainnya ada di rumah dan di bawah tepinya cukup lega untuk satu adegan. */
const dirumah = w => { let ya = false; sapa(w, b => { ya = b.dirumah; }); return ya; };
function pulauKini(nama) {
  const S = PEMAIN[nama], A = S.map(pojok); if (A.some(a => !a) || !S.every(dirumah)) return null; const a = A[0], kaki = a.y - a.w * KAKI, lantai = innerHeight - LANTAI;
  for (const p of document.querySelectorAll('.dunia .pulau:not(.ujung)')) {
    const g = p.querySelector('.pl-gambar'); if (matchMedia('(min-width:821px)').matches && !p.classList.contains('di-tengah')) continue; const k = g.getBoundingClientRect(); if (!k.width || k.bottom < 0 || k.top > innerHeight) continue;
    if (a.x < k.left || a.x > k.right || kaki < k.top || kaki > k.top + k.height * .8) continue;      // bukan pulau yang sedang mereka pijak
    const y = f => k.top + f * k.height;
    if (nama === 'menabrak' ? y(TEBING.bawah[1]) > 150 && y(TEBING.bawah[1]) + a.w * 1.35 < lantai || (innerWidth - k.left - k.width * TEBING.kanan[0] > a.w * 1.05 && y(.6) > 60) : y(TEBING.kiri[1]) > 130 && y(TEBING.kiri[1]) + a.w * 1.5 < lantai) return p;
  }
  return null;
}
const tenang = dunia => !document.hidden && !kurangiGerak() && !document.body.matches('.sedang-pindah,.bawa-boneka,.reading') && !document.querySelector('.modal-bg,.naik,.as-bubble:not([hidden]),.as-stage.dipegang,.melayang')
  && !(matchMedia('(hover:hover)').matches && dunia.querySelector('.node-in:hover,.dn-kartu:hover,button:hover,a:hover'));

/** Mainkan satu adegan sekarang juga, kalau tempatnya ada. */
export async function coba(nama) {
  if (kini || !ADEGAN[nama]) return false; const p = pulauKini(nama); if (!p) return false; const a = new Adegan(p); if (!a.mulai(PEMAIN[nama])) return false;
  try { await ADEGAN[nama](a); } catch (e) { if (e !== BUBAR) { console.warn('sandung', e); a.selesai(); } return true; } a.selesai(); return true;
}

let berikut = 0, lalu = '';      // bertahan selama aplikasi terbuka, jadi keluar masuk pelajaran tidak mengulang dari awal
/** Urutan bebas, tapi tidak pernah dua kali sama berturut-turut; yang berdua lebih jarang. */
export const giliran = (lalu, acak = Math.random()) => { const a = ['tersandung', 'menabrak', 'tersandung', 'menabrak', 'ditangkap'].filter(x => x !== lalu); return a[Math.floor(acak * a.length)]; };
/** Jeda ke adegan berikutnya, ms: yang pertama tidak lama sesudah peta dibuka, selanjutnya satu setengah sampai empat menit. */
export const jarak = (pertama, acak = Math.random()) => pertama ? 6500 + 4500 * acak : 90e3 + 150e3 * acak;

export function jaga(dunia) {
  const t0 = performance.now(); berikut = Math.max(berikut || t0 + jarak(true), t0 + 5000); let sentuh = t0, main = false; const acara = ['pointerdown', 'wheel', 'touchmove', 'keydown', 'scroll'];
  const kena = () => { sentuh = performance.now(); if (kini) kini.bubar(); }; for (const n of acara) addEventListener(n, kena, { passive: true, capture: true }); addEventListener('resize', kena);
  const hilang = () => { if (document.hidden && kini) kini.selesai(); }; document.addEventListener('visibilitychange', hilang);
  const detak = setInterval(async () => {
    const now = performance.now(); if (main || kini || now < berikut || now - sentuh < 3500 || !tenang(dunia)) return; const n = giliran(lalu);
    main = true; const ya = await coba(n) || (n !== 'tersandung' && await coba('tersandung')); main = false; if (ya) { lalu = n; berikut = performance.now() + jarak(false); }
  }, 700);
  return { henti() { clearInterval(detak); for (const n of acara) removeEventListener(n, kena, { capture: true }); removeEventListener('resize', kena); document.removeEventListener('visibilitychange', hilang); if (kini) kini.selesai(); } };
}
