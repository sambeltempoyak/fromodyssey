// tangkap-ikan.js: "Tangkap Ikan!" (sejak 1.34). Ikan-ikan endemik melompat dari kolam-kolam Mata Jitu; Berta mengetuk yang sama dengan gambar contohnya.
//
// Dunianya tetap digambar js/latar.js dan js/mata-jitu/ulah.js (Ngunguk & Cegu menonton dari rakit). Berkas ini hanya menambah satu kanvas di atasnya:
// tiap ikan lahir di satu titik kolam (titik dunia, diproyeksikan ke layar), melengkung di udara, lalu tercebur lagi. Bagian yang masih di bawah
// permukaan air tidak digambar.
//
//   const m = tangkapIkan.mount(el, { ikan: [{ id, nama, latin, asal, img }], ulah, dunia, reduced, suara, save(o), load(), close });
//   m.bingkai(dt)   dipanggil js/depan.js tiap gambar, sesudah ulah.maju()        m.destroy()
//
// Tidak ada nyawa, waktu, skor, atau rekor. Salah ketuk = ikannya licin dan menyebut namanya. Satu ember berisi MUAT ikan, lalu selesai.
//
// Yang bercahaya selalu boleh ditangkap (sejak 1.44), walaupun bukan yang di gambar contohnya: ikan yang baru dilepas pelajarannya, yang jarang datang dan bersinar
// terang (api.koleksi, js/mata-jitu/baru.js), dan ikan yang terakhir masuk Koleksi. Yang baru memberi tanda dulu: airnya menyala sebentar sebelum ia melompat, lebih tinggi
// dan lebih pelan daripada yang lain. Lolos pun tidak apa-apa: ia datang lagi.
import { Bunyi } from './bunyi.js';
import { Baru, cahaya, sinari, kilaui, barisBaru } from './baru.js';

export const MUAT = 10;
const TANDA = .8;      // detik airnya menyala sebelum yang baru melompat
const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t, acak = a => a[Math.floor(Math.random() * a.length)];
/** Titik-titik kolam tempat ikan melompat (nama tempat di js/mata-jitu/ulah.js) dan seberapa besar ikannya di sana: yang jauh lebih kecil. */
const KOLAM = [['depanKiri', 1], ['depanKanan', 1], ['kolam2kiri', .93], ['kolam2', .93], ['kolam2kanan', .93], ['kolam1', .85], ['kolam1kanan', .85]];
const KATA = {
  mulai: { ngunguk: ['Cari yang kembar sama gambarnya, Kak!'], cegu: ['Pelan-pelan. Lihat ekornya.'] },
  benar: { ngunguk: ['Dapat!', 'Itu dia!', 'Hap!', 'Kena, Kak!', 'Yuhuu!'], cegu: ['Pas.', 'Oyi.', 'Mata Berta jeli.', 'Dapat.'] },
  licin: { ngunguk: ['Itu {x}, Kak. Licin!', 'Eh, {x} numpang lewat.', '{x} bilang: bukan aku!'], cegu: ['Itu {x}. Salam kenal.', '{x}. Mirip, ya.'] },
  baru: { ngunguk: ['Kenalan baru, Kak!'], cegu: ['Baru ketemu hari ini.'] },
  muncul: { ngunguk: ['Kak, airnya bersinar! Siap-siap!', 'Itu dia yang bersinar! Tangkap, Kak!'], cegu: ['Yang bersinar boleh ditangkap.', 'Itu ikan baru. Dari pelajaranmu.'] },
  masuk: { ngunguk: ['Kenalan baru buat Koleksi, Kak!', 'Bersinar beneran, Kak! Dapat!'], cegu: ['Selamat datang di Koleksi.', 'Hap. Yang ini kita simpan.'] },
  lolos: { ngunguk: ['Yah, nyelam lagi. Nanti dia balik, Kak.'], cegu: ['Tenang. Ia pasti lewat lagi.'] },
  emas: { ngunguk: ['Yang bersinar! Boleh, Kak!'], cegu: ['Yang bercahaya selalu boleh.'] },
  usai: { ngunguk: ['Bajuku basah semua. Aku suka.', 'Embernya goyang-goyang, Kak!', 'Tadi ada yang ngedip ke aku.'], cegu: ['Habis ini kita lepas lagi, ya.', 'Semuanya cuma mampir di ember.', 'Sungainya masih punya mereka.'] },
  usaiBaru: { ngunguk: ['Akuariumnya tambah ramai, Kak!', 'Yang bersinar ikut kita pulang!'], cegu: ['Yang lain kita lepas lagi, ya.', 'Sudah kusiapkan tempatnya di akuarium.'] },
  mampir: { ngunguk: ['Ikannya dadah-dadah, Kak.'], cegu: ['Melihat saja juga boleh.'] },
};

/* ---------- aturan murni (diuji tanpa layar: tests/koleksi.test.mjs) ---------- */
/** Letak ikan pada bagian u (0..1) lompatannya. Sudutnya mengikuti arah gerak; gambarnya selalu menghadap kanan, jadi yang ke kiri dicerminkan. */
export function lengkung(i, u) {
  const x = i.x0 + i.dx * u, y = i.y0 - 4 * i.tinggi * u * (1 - u), vy = -4 * i.tinggi * (1 - 2 * u);
  return { x, y, sudut: Math.atan2(vy, Math.max(Math.abs(i.dx), i.tinggi * .9)) * .92, cermin: i.dx < 0 ? -1 : 1 };
}
/** Seberapa ramai dan cepat: makin penuh embernya makin ramai, tetapi ikannya tidak pernah lebih singkat dari 1,5 detik di udara. */
export const irama = n => { const k = clamp(n / MUAT); return { jeda: lerp(.6, .36, k), lama: lerp(2.2, 1.6, k), ramai: Math.round(lerp(4, 8, k)) }; };
/** Ikan berikutnya: yang dicari tidak pernah absen lebih dari `sabar` detik; selain itu teman-temannya. */
export function berikutnya(semua, target, sejak, diUdara, rnd = Math.random, sabar = 1.3) {
  if (!diUdara.includes(target) && (sejak > sabar || rnd() < .3)) return target;
  const lain = semua.filter(i => i !== target && !diUdara.includes(i)); return lain.length ? lain[Math.floor(rnd() * lain.length)] : diUdara.includes(target) && semua.length > 1 ? null : target;
}
/** Urutan yang dicari dalam satu ember: yang paling baru terbuka dan belum pernah tertangkap didahulukan, tidak ada yang berturut-turut sama. */
export function urutanCari(semua, temu = {}, rnd = Math.random) {
  const kocok = a => a.map(x => [rnd(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]), baru = kocok(semua.filter(i => !temu[i])), lama = kocok(semua.filter(i => temu[i])), o = [...baru, ...lama].slice(0, MUAT);
  while (o.length < MUAT) { const p = kocok(semua); if (p.length > 1 && p[0] === o[o.length - 1]) p.push(p.shift()); o.push(...p); } return o.slice(0, MUAT);
}

/** Ikan sebagai stiker: garis tepi krem tipis supaya yang gelap pun terbaca di atas air. Digambar sekali per ikan. */
const TEPI = 5;
function stiker(img) {
  const w = 230, h = Math.round(w * img.height / img.width), k = (x = document.createElement('canvas')) => { x.width = w + TEPI * 2; x.height = h + TEPI * 2; return x; }, siluet = k(), c = siluet.getContext('2d'), o = k(), g = o.getContext('2d');
  c.drawImage(img, TEPI, TEPI, w, h); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#FFF6DC'; c.fillRect(0, 0, siluet.width, siluet.height);
  for (let i = 0; i < 16; i++) g.drawImage(siluet, Math.cos(i / 16 * TAU) * (TEPI - 1.5), Math.sin(i / 16 * TAU) * (TEPI - 1.5)); g.drawImage(img, TEPI, TEPI, w, h); return o;
}

const X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>', SUARA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h3.5L12 18V6L7.5 10z"/><path class="tk-ada" d="M15.5 9.2a4 4 0 010 5.6M18 6.8a7.4 7.4 0 010 10.4"/><path class="tk-tiada" d="M15.5 9.5l5 5M20.5 9.5l-5 5"/></svg>';

class Permainan {
  constructor(el, api) {
    this.el = el; this.api = api; this.reduksi = !!api.reduced; this.semua = Object.fromEntries(api.ikan.map(i => [i.id, { ...i, stiker: stiker(i.img) }])); this.id = api.ikan.map(i => i.id);
    this.simpanan = { ronde: 0, temu: {}, ...(api.load() || {}) }; this.simpanan.temu = { ...this.simpanan.temu }; this.bunyi = new Bunyi(); this.udara = []; this.tetes = []; this.terbang = []; this.t = 0; this.pilih = null; this.hidup = true;
    this.html(); this.ukur(); this.dengar(); if (api.suara) this.nyala(true);
    this.baru = new Baru('ikan', api.koleksi, x => { this.semua[x.id] = { ...x, stiker: stiker(x.img) }; }); this.mulai();
  }
  html() {
    const r = this.akar = document.createElement('div'); r.className = 'tk ti'; r.dataset.fase = 'main';
    r.innerHTML = `<div class="tk-panggung" tabindex="-1" role="application" aria-label="Tangkap Ikan. Ketuk ikan yang sama dengan gambar contoh. Di papan tik: panah kiri dan kanan memilih ikan yang sedang melompat, spasi menangkapnya.">
      <canvas class="ti-kanvas"></canvas>
      <p class="tk-ucap" data-who="ngunguk" hidden></p><p class="tk-ucap" data-who="cegu" hidden></p>
      <div class="tk-atas"><button type="button" class="tk-bulat" data-a="tutup" aria-label="Tutup permainan">${X}</button><span></span><button type="button" class="tk-bulat" data-a="suara">${SUARA}</button><button type="button" class="tk-cukup" data-a="cukup">Cukup</button></div>
      <div class="ti-cari"><small>Tangkap yang ini</small><span class="ti-contoh"><img alt="" draggable="false"></span><b></b></div>
      <div class="ti-ember" aria-hidden="true">${'<i></i>'.repeat(MUAT)}</div>
      <p class="tk-nama" hidden></p>
      <section class="tk-kartu" hidden aria-label="Selesai bermain"><div class="tk-gulir"><h2></h2><div class="tk-baru2" hidden></div><div class="ti-hasil"></div><p class="tk-ket"></p><p class="tk-kata" data-who="ngunguk"></p><p class="tk-kata" data-who="cegu"></p></div>
        <div class="tk-tombol"><button type="button" class="tk-utama" data-a="lagi">Main lagi</button><button type="button" class="tk-kedua" data-a="tutup">Selesai</button></div></section>
      <p class="tk-siar" aria-live="polite"></p></div>`;
    this.el.append(r); this.$ = s => r.querySelector(s); this.p = this.$('.tk-panggung'); this.k = this.$('canvas'); this.g = this.k.getContext('2d'); this.nyala(false);
    r.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a; if (a === 'tutup') this.api.close(); else if (a === 'suara') { this.nyala(!this.bunyi.hidup); this.api.save({ suara: this.bunyi.hidup ? 1 : 0 }); if (this.bunyi.hidup) this.bunyi.petik(4, .7); } else if (a === 'cukup') this.usai(); else if (a === 'lagi') this.mulai(); });
  }
  nyala(ya) { if (ya) this.bunyi.nyalakan(); else this.bunyi.matikan(); const s = this.bunyi.hidup, b = this.$('[data-a=suara]'); b.setAttribute('aria-pressed', s ? 'true' : 'false'); b.setAttribute('aria-label', s ? 'Matikan suara' : 'Nyalakan suara'); }
  ukur() { this.W = this.akar.clientWidth || innerWidth; this.H = this.akar.clientHeight || innerHeight; this.dpr = Math.min(devicePixelRatio || 1, 2); this.k.width = Math.round(this.W * this.dpr); this.k.height = Math.round(this.H * this.dpr); this.lebar = clamp(Math.min(this.W * .29, this.H * .17), 88, 142); this.C = cahaya(this.lebar * .62 * this.dpr); }

  /* ---------- babak ---------- */
  mulai() {
    this.baru.ulang(); this.pesta = null; this.$('.tk-kartu').hidden = true; this.akar.dataset.fase = 'main'; this.fase = 'main'; this.isi = []; this.udara = []; this.terbang = []; this.nanti = .7; this.sejak = 9; this.urut = urutanCari(this.id, this.simpanan.temu); this.ke = 0;
    this.akar.querySelectorAll('.ti-ember i').forEach(i => { i.textContent = ''; i.className = ''; }); this.contoh(); this.ucap(Math.random() < .6 ? 'ngunguk' : 'cegu', 'mulai'); this.p.focus({ preventScroll: true });
  }
  contoh() {
    this.target = this.urut[this.ke]; const i = this.semua[this.target], k = this.$('.ti-cari'); k.querySelector('img').src = i.img.src; k.querySelector('b').textContent = i.nama; this.siar(`Cari ${i.nama}`); this.sejak = Math.max(this.sejak, .6);
    if (!this.reduksi && k.animate) k.animate([{ transform: 'translateX(-50%) scale(.86)' }, { transform: 'translateX(-50%) scale(1.05)', offset: .6 }, { transform: 'translateX(-50%)' }], { duration: 340, easing: 'ease-out' });
  }
  usai() {
    if (this.fase === 'usai') return; this.fase = 'usai'; this.akar.dataset.fase = 'usai'; this.simpanan.ronde++; this.api.save({ ronde: this.simpanan.ronde, temu: this.simpanan.temu });
    barisBaru(this.$('.tk-baru2'), this.baru); const simpan = new Set(this.baru.dapatan.map(x => x.id)), kosong = !this.isi.length, hitung = new Map(); for (const i of this.isi) if (!simpan.has(i)) hitung.set(i, (hitung.get(i) || 0) + 1);      // yang baru sudah punya barisnya sendiri
    const w = kosong ? 'mampir' : simpan.size ? 'usaiBaru' : 'usai', h = this.$('.ti-hasil'); h.textContent = '';
    for (const [id, n] of hitung) { const i = this.semua[id], d = document.createElement('div'), m = new Image(), b = document.createElement('b'), s = document.createElement('small'); m.src = i.img.src; m.alt = ''; b.textContent = i.nama + (n > 1 ? ` ×${n}` : ''); s.textContent = i.asal; d.append(m, b, s); h.append(d); }
    this.$('.tk-kartu h2').textContent = kosong ? 'Mampir sebentar' : this.isi.length >= MUAT ? 'Embernya penuh' : 'Cukup untuk hari ini'; this.$('.tk-ket').textContent = kosong ? 'Tidak ada yang ditangkap, dan tidak apa-apa.' : !simpan.size ? 'Sesudah dilihat, semuanya dilepas lagi ke sungai.' : 'Yang bersinar tinggal di akuariummu.' + (hitung.size ? ' Yang lain dilepas lagi ke sungai.' : '');
    this.$('.tk-kata[data-who=ngunguk]').textContent = acak(KATA[w].ngunguk); this.$('.tk-kata[data-who=cegu]').textContent = acak(KATA[w].cegu);
    clearTimeout(this.kartuT); this.kartuT = setTimeout(() => { if (!this.hidup) return; this.$('.tk-kartu').hidden = false; this.$('.tk-gulir').scrollTop = 0; this.$('.tk-utama').focus({ preventScroll: true }); }, kosong || this.reduksi ? 150 : 900);
  }

  /* ---------- ikan ---------- */
  lahirkan(id) {
    const baru = id === this.baru.id; const u = this.api.ulah, L = [], tepi = this.lebar * .55; for (const [n, s] of KOLAM) { const q = u.titik(n); if (q && q.x > tepi && q.x < this.W - tepi && q.y > this.H * .3 && q.y < this.H - 40) L.push({ n, s, ...q }); }
    if (!L.length) L.push({ n: 'rakit', s: 1, x: this.W / 2, y: this.H * .66 }); const sepi = L.filter(q => !this.udara.some(i => i.n === q.n && i.u < .7)), q = acak(sepi.length ? sepi : L), I = irama(this.isi.length), { img, stiker: st } = this.semua[id];
    // badannya selalu cukup besar untuk jari: yang panjang selebar `lebar`, yang tinggi dibatasi tingginya
    const r = img.height / img.width, w = Math.min(this.lebar, this.lebar * .72 / r) * q.s, tengah = q.x < this.W / 2 ? 1 : -1, dx = (Math.random() < .68 ? tengah : -tengah) * this.lebar * (this.reduksi ? .1 : .3 + Math.random() * .75);
    const atap = this.H * .2 + 40, tinggi = clamp(this.H * (this.reduksi ? .11 : baru ? .30 : .17 + Math.random() * .13), 70, Math.max(80, q.y - atap - (baru ? 24 : 0))), x0 = clamp(q.x - dx * .25, tepi, this.W - tepi);
    this.udara.push({ id, n: q.n, img, st, w, h: w * r, x0, y0: q.y + w * r * .5, air: q.y + 4, dx: clamp(x0 + dx, tepi, this.W - tepi) - x0 || 1, tinggi: tinggi + w * r * .5, lama: Math.max(I.lama, baru ? 2.5 : 0) * (this.reduksi ? 1.6 : 1) * (.92 + Math.random() * .2), t: baru ? -TANDA : 0, u: 0, goyang: Math.random() * TAU }); if (id === this.target) this.sejak = 0;
    if (!baru) return this.percik(q.x, q.y, q.n, .8); this.bunyi.kilau(); this.siar('Ada ikan baru yang bersinar'); if (!this.sapa || this.t - this.sapa > 14) { this.sapa = this.t; this.ucap(Math.random() < .6 ? 'ngunguk' : 'cegu', 'muncul'); }
  }
  percik(x, y, n, kuat) { try { if (n) this.api.ulah.cebur(n, kuat * .7); } catch (_) {} this.bunyi.cebur(.16 * kuat); if (this.reduksi) return; for (let i = 0; i < 7 * kuat; i++) this.tetes.push({ x: x + (Math.random() - .5) * 34, y, vx: (Math.random() - .5) * 130, vy: -90 - Math.random() * 190 * kuat, r: 1.4 + Math.random() * 2.6, t: 0 }); }
  /** Ikan di bawah jari: yang baru, lalu yang dicari, didahulukan kalau dua-duanya terjangkau. */
  di(x, y) { let p = null, d0 = 1e9; for (const i of this.udara) { if (i.lepas || i.t < 0) continue; const q = lengkung(i, i.u); if (q.y - i.h * .5 > i.air) continue; const d = Math.hypot((x - q.x) / Math.max(38, i.w * .6), (y - q.y) / Math.max(38, i.h * .8)) - (i.id === this.baru.id ? .2 : i.id === this.target ? .12 : 0); if (d < 1.12 && d < d0) { d0 = d; p = i; } } return p; }
  tangkap(i) {
    if (this.fase !== 'main' || !i || i.lepas) return; const q = lengkung(i, i.u), ikan = this.semua[i.id], bersinar = i.id === this.baru.id, dicari = i.id === this.target;
    if (!dicari && !bersinar && i.id !== this.baru.emas) { i.lepas = 1; this.bunyi.tuk(); if (!this.reduksi) for (let n = 0; n < 5; n++) this.tetes.push({ x: q.x, y: q.y, vx: (Math.random() - .5) * 160, vy: -60 - Math.random() * 90, r: 1.5 + Math.random() * 2, t: 0 }); this.ucap(Math.random() < .55 ? 'ngunguk' : 'cegu', 'licin', ikan.nama); this.siar(`Itu ${ikan.nama}`); return; }
    this.udara.splice(this.udara.indexOf(i), 1); if (this.pilih === i) this.pilih = null; const ke = this.isi.length, baru = !this.simpanan.temu[i.id]; this.isi.push(i.id); this.simpanan.temu[i.id] = (this.simpanan.temu[i.id] || 0) + 1; this.api.save({ temu: this.simpanan.temu });
    const slot = this.akar.querySelectorAll('.ti-ember i')[ke], b = slot.getBoundingClientRect(), a = this.akar.getBoundingClientRect(); this.terbang.push({ ...i, x: q.x, y: q.y, s0: q.sudut, c: q.cermin, kx: b.left - a.left + b.width / 2, ky: b.top - a.top + b.height / 2, kw: b.width * .9, t: 0, slot });
    if (bersinar) { this.baru.dapat(); this.id.push(i.id); this.bunyi.riang(); this.sebut(`${ikan.nama} masuk Koleksi`); this.pesta = { x: q.x, y: q.y, t: 0 }; }
    else this.bunyi.petik(2 + ke % 8, .9); this.ucap(Math.random() < .5 ? 'ngunguk' : 'cegu', bersinar ? 'masuk' : !dicari ? 'emas' : baru ? 'baru' : 'benar'); this.siar(`${ikan.nama} ${bersinar ? 'masuk Koleksi' : 'tertangkap'}. ${this.isi.length} dari ${MUAT}`); const R = this.api.ulah.R; R.ngunguk.fidget('cheer'); if (Math.random() < .5) R.cegu.fidget('nod');
    if (this.isi.length >= MUAT) this.usai(); else if (dicari) { this.ke++; this.contoh(); }      // yang bercahaya hanya tambahan: contohnya tetap
  }
  sebut(teks) { const e = this.$('.tk-nama'); e.textContent = teks; e.hidden = false; e.classList.remove('muncul'); void e.offsetWidth; e.classList.add('muncul'); clearTimeout(this.namaT); this.namaT = setTimeout(() => { e.hidden = true; }, 3400); }

  /* ---------- jari dan papan tik ---------- */
  dengar() {
    const on = (o, e, f, p) => { o.addEventListener(e, f, p); (this.lepaskan ||= []).push(() => o.removeEventListener(e, f, p)); };
    on(this.p, 'pointerdown', e => { if (e.button || e.target.closest('button,.tk-kartu')) return; e.preventDefault(); this.bunyi.bangunkan(); const r = this.akar.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, i = this.di(x, y); if (i) this.tangkap(i); else if (this.fase === 'main') this.api.dunia.sentuh(e.clientX, e.clientY); });
    on(this.p, 'touchmove', e => { if (e.cancelable && !e.target.closest('.tk-kartu')) e.preventDefault(); }, { passive: false }); on(this.p, 'contextmenu', e => e.preventDefault());
    on(window, 'keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'Escape') { e.preventDefault(); if (this.fase === 'main') this.usai(); else this.api.close(); return; } if (this.fase !== 'main') return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const L = this.udara.filter(i => !i.lepas && i.t >= 0).sort((a, b) => lengkung(a, a.u).x - lengkung(b, b.u).x); if (L.length) { const k = L.indexOf(this.pilih); this.pilih = L[(k < 0 ? 0 : k + (e.key === 'ArrowRight' ? 1 : L.length - 1)) % L.length]; this.siar(this.semua[this.pilih.id].nama); } e.preventDefault(); }
      else if ((e.key === ' ' || e.key === 'Enter') && !e.target.closest?.('button')) { e.preventDefault(); if (this.pilih) this.tangkap(this.pilih); }
    });
    on(window, 'resize', () => this.ukur());
  }
  siar(t) { this.$('.tk-siar').textContent = t; }
  ucap(w, k, x = '') { const e = this.$(`.tk-ucap[data-who=${w}]`), l = this.$(`.tk-ucap[data-who=${w === 'cegu' ? 'ngunguk' : 'cegu'}]`); l.hidden = true; e.textContent = acak(KATA[k][w]).replace('{x}', x).replace(/^./, c => c.toUpperCase()); e.hidden = false; e.classList.remove('muncul'); void e.offsetWidth; e.classList.add('muncul'); this.bicara = { e, w, sampai: this.t + 1.9, lebar: e.offsetWidth }; }

  /* ---------- satu gambar ---------- */
  bingkai(dt) {
    this.t += dt; const { g, dpr, W, H } = this; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    if (this.fase === 'main') { const I = irama(this.isi.length); this.sejak += dt; this.nanti -= dt; if (this.nanti <= 0 && this.udara.length < I.ramai) { const ada = this.udara.map(i => i.id), id = this.baru.giliran(ada.includes(this.baru.id)) ? this.baru.id : berikutnya(this.id, this.target, this.sejak, ada); if (id) this.lahirkan(id); this.nanti = I.jeda * (.8 + Math.random() * .5); } }
    const gambar = (i, x, y, sudut, cermin, k = 1, a = 1) => { g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(cermin, 1); g.rotate(sudut); const L = i.w * k * i.st.width / (i.st.width - TEPI * 2), T = L * i.st.height / i.st.width; g.drawImage(i.st, -L / 2, -T / 2, L, T); g.restore(); };
    for (const i of this.udara.slice().sort((a, b) => (a.id === this.baru.id) - (b.id === this.baru.id))) {      // yang baru paling depan
      const baru = i.id === this.baru.id, emas = !baru && i.id === this.baru.emas; if (i.t < 0) { i.t += dt; this.menyala(i, 1 + i.t / TANDA); if (i.t >= 0) this.percik(i.x0, i.air - 4, i.n, 1.5); continue; }
      i.t += dt * (i.lepas ? 1.9 : 1); const u0 = i.u; i.u = i.t / i.lama; if (i.u >= 1) { if (baru && Math.random() < .5) this.ucap(Math.random() < .5 ? 'ngunguk' : 'cegu', 'lolos'); continue; } const q = lengkung(i, i.u); if (u0 < .9 && i.u >= .9) this.percik(q.x, i.air - 4, i.n, .9);
      const geliat = this.reduksi ? 0 : Math.sin(this.t * (i.lepas ? 34 : 13) + i.goyang) * (i.lepas ? .16 : .05); g.save(); g.beginPath(); g.rect(0, 0, W, i.air); g.clip();
      if (i === this.pilih) { g.strokeStyle = '#FFF6C9'; g.lineWidth = 4; g.beginPath(); g.ellipse(q.x, q.y, i.w * .62, i.h * .5 + 16, 0, 0, TAU); g.stroke(); }
      const o = { baru, kuat: clamp(Math.min(i.u, 1 - i.u) * 7), diam: this.reduksi }, r = i.w * (baru ? .64 : .56); if (baru || emas) sinari(g, this.C, q.x, q.y, r, this.t, o);
      gambar(i, q.x, q.y, (this.reduksi ? 0 : q.sudut) + geliat, q.cermin, baru ? 1.08 : 1); if (baru || emas) kilaui(g, this.C, q.x, q.y, r, this.t, o); g.restore();
    }
    if (this.pesta) { const p = this.pesta, u = (p.t += dt) / 1.1, r = this.lebar * .62; if (u >= 1) this.pesta = null; else { sinari(g, this.C, p.x, p.y, r * (1 + u * 1.1), this.t, { baru: true, kuat: (1 - u) ** 1.5, diam: this.reduksi }); kilaui(g, this.C, p.x, p.y, r * (1.1 + u * 1.5), this.t * 2, { baru: true, kuat: 1 - u, diam: this.reduksi }); } }
    this.udara = this.udara.filter(i => i.u < 1); if (this.pilih && !this.udara.includes(this.pilih)) this.pilih = null;
    g.fillStyle = 'rgba(236,250,248,.92)'; for (const d of this.tetes) { d.t += dt; d.vy += 760 * dt; d.x += d.vx * dt; d.y += d.vy * dt; g.beginPath(); g.arc(d.x, d.y, d.r * (1 - d.t / .75 * .5), 0, TAU); g.fill(); } this.tetes = this.tetes.filter(d => d.t < .75);
    for (const f of this.terbang) { f.t += dt / (this.reduksi ? .25 : .62); const u = clamp(f.t), e = u * u * (3 - 2 * u); gambar(f, lerp(f.x, f.kx, e), lerp(f.y, f.ky, e) - Math.sin(Math.PI * u) * 60, lerp(f.s0, 0, e), f.c, lerp(1, f.kw / f.w, e)); if (u >= 1) { const m = new Image(); m.src = f.img.src; m.alt = ''; f.slot.append(m); f.slot.className = 'isi'; this.bunyi.empuk(.5); } } this.terbang = this.terbang.filter(f => f.t < 1);
    const b = this.bicara; if (b) { const q = this.api.ulah.diLayar(b.w); if (this.t > b.sampai || !q) { b.e.hidden = true; this.bicara = null; } else b.e.style.transform = `translate(${clamp(q.x - b.lebar / 2, 10, Math.max(10, W - b.lebar - 10)).toFixed(1)}px,${Math.max(178, q.y - q.tinggi * 1.12 - 36).toFixed(1)}px)`; }
  }
  /** Airnya menyala sebelum yang baru melompat. u: 0..1 */
  menyala(i, u) { const g = this.g, k = Math.sqrt(u), o = { baru: true, kuat: k, diam: this.reduksi }; g.save(); g.translate(i.x0, i.air); g.scale(1, .50); sinari(g, this.C, 0, 0, i.w * (.42 + .62 * k), this.t, o); g.restore(); kilaui(g, this.C, i.x0, i.air - 8 - 20 * u, i.w * .62, this.t * 1.6, o); }
  destroy() { this.hidup = false; this.baru.tutup = true; clearTimeout(this.namaT); clearTimeout(this.kartuT); (this.lepaskan || []).forEach(f => f()); this.bunyi.tutup(); this.akar.remove(); }
}
export const tangkapIkan = { id: 'tangkap-ikan', judul: 'Tangkap Ikan', versi: '0.1', mount: (el, api) => new Permainan(el, api) };
