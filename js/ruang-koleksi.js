// Ruang Koleksi (#/koleksi): rumah kaca untuk bibit di atas, akuarium panjang di bawah, dan papan di antaranya tempat Ngunguk & Cegu berdiri.
// Isinya yang sudah terbuka (js/koleksi.js). Pintunya kapsul Koleksi di air terjun (js/depan.js); mereka melompat ke sini lewat js/pintu.js.
//
// Sejak 1.37 kedua ruang satu adegan di satu kanvas WebGL (js/kaca/), dan masing-masing digeser sendiri ke kiri dan ke kanan. Yang digeser
// sebenarnya wadah kosong di atas kanvasnya (.kl-gulir), jadi usapan jari, roda tetikus, papan ketik, dan pembaca layar jalan seperti biasa;
// kanvasnya hanya membaca letaknya. Gambarnya dirender scripts/dunia/kaca.py, fotonya berlisensi bebas (scripts/koleksi/).
//
// Hematnya:
//   - foto, daun, dan papan nama baru dimuat kalau tempatnya kurang dari 0,6 layar lagi, dan dibuang 4 detik sesudah jauh (Gudang di bawah)
//   - foto dikecilkan dulu ke ukuran tampilnya; paling banyak enam diunduh bersamaan, dan memasukkannya ke kartu grafis
//     paling lama seperempat bingkai
//   - 30 gambar per detik, penuh hanya selama digeser, 12 sesudah semenit tanpa sentuhan, berhenti sesudah lima menit, saat kartunya terbuka,
//     dan saat tabnya tidak dilihat; ponsel yang tersendat mendapat gambar yang lebih kecil, bukan gerak yang patah-patah
//   - kurangi gerak atau hemat data: gambar diam yang hanya dilukis ulang kalau digeser. Tanpa WebGL: daftar gambar biasa (tanpaKaca())
import { S, esc, $, $$, toast } from './util.js';
import { DAFTAR, terbuka, ukuran, gambarKoleksi, STATUS } from './koleksi.js';
import { kurangiGerak } from './badan.js';
import { hinggap, KAKI, TINGGI } from './hinggap.js';
import { pelukis } from './kaca/lukis.js';
import { FOTO } from './kaca/peta.js';
import { lukisRumah, lukisDek, letakPot, panjangMeja, banyakTunas, bentukDari, potDari, potDi, JARAK, TEPI } from './kaca/rumah.js';
import { susunAir, lukisAir, ikanDi, kejutkan, wilayahDi, acuan, geserUntuk } from './kaca/air.js';

const aset = n => new URL('../assets/dunia/' + n, import.meta.url).href;
const jepit = (x, a, b) => Math.max(a, Math.min(b, x));

/** Tata letak kedua ruang untuk layar w x h px. s = px per satuan di rumah kaca, sAir = di akuarium; sisanya letak garis-garisnya dari atas. */
export function tata(w, h) {
  const hp = w <= 820, H = Math.max(hp ? 600 : 580, h), boneka = Math.round(hp ? jepit(H * .108, 76, 96) : jepit(H * .140, 92, 134));
  const yDek = Math.round(H * (hp ? .525 : .535)), dek = hp ? 54 : 50, yMeja = Math.round(yDek - boneka * TINGGI + 4), yAir = yDek + dek, hAir = H - yAir;
  return { w, h: H, hp, boneka, yDek, dek, yMeja, yAtas: 0, s: Math.round(hp ? jepit(H * .122, 78, 150) : jepit(H * .152, 88, 156)), dinding: .82, gantung: .80, kanopi: hp ? .74 : .80, yAir, hAir, sAir: hAir / 3, ikan: hp ? jepit(hAir * .36, 86, 130) : jepit(hAir * .50, 108, 190) };
}
const BERDIRI = { hp: { ngunguk: .60, cegu: .83 }, lebar: { ngunguk: .475, cegu: .565 } };      // bagian lebar papannya

/** Gudang gambar: minta(kunci, muat, jauh) dipanggil tiap kali sebuah benda dekat dengan layar (jauh: 0 = tampak); yang lama tidak diminta dibuang lagi. */
class Gudang {
  constructor(L, kabar) { this.L = L; this.kabar = kabar; this.isi = new Map(); this.jalan = 0; this.siap = []; this.kini = 0; this.jatah = 4; this.tutup = false; }
  /** Awal bingkai: yang diminta sesudah ini dicatat dengan jam bingkai ini, bukan yang lalu. Kalau tidak, satu bingkai yang lama membuat permintaannya dianggap basi. */
  mulai(kini) { this.jatah = jepit((kini - this.kini) * .25, 4, 24); this.kini = kini; }
  minta(kunci, muat, jauh = 0) { let g = this.isi.get(kunci); if (!g) { g = { tx: null, muat, tahap: 0 }; this.isi.set(kunci, g); } g.jauh = g.butuh === this.kini ? Math.min(g.jauh, jauh) : jauh; g.butuh = this.kini; return g.tx; }      // satu gambar tanaman dipakai beberapa pot: yang terdekat menentukan urutannya
  /** Unduhan berikutnya, yang tampak dulu. Dipanggil tiap bingkai, dan langsung begitu satu selesai: layar yang lambat tidak ikut memperlambat unduhannya. */
  unduh() {
    while (this.jalan < 6) {
      let pilih = null; for (const [k, g] of this.isi) if (!g.tahap && this.kini - g.butuh < 300 && (!pilih || g.jauh < pilih[1].jauh)) pilih = [k, g]; if (!pilih) return;
      const [k, g] = pilih; g.tahap = 1; this.jalan++; g.muat().then(jadi => { if (this.isi.get(k) === g) this.siap.push([k, jadi]); }).catch(() => { g.tahap = 3; g.gagal = (g.gagal || 0) + 1; if (g.gagal < 4) setTimeout(() => { if (g.tahap === 3 && !this.tutup) { g.tahap = 0; this.kabar(); } }, 2500 * g.gagal); }).finally(() => { this.jalan--; if (this.tutup) return; this.unduh(); this.kabar(); });
    }
  }
  /** Sekali tiap bingkai: masukkan yang sudah siap ke kartu grafis, paling lama seperempat bingkai, dan buang yang sudah jauh. */
  putar(jam, semua) {
    this.unduh();
    this.siap.sort((a, b) => (this.isi.get(a[0]) || KOSONG).jauh - (this.isi.get(b[0]) || KOSONG).jauh);
    for (const t0 = performance.now(); this.siap.length && (semua || performance.now() - t0 < this.jatah);) { const [k, jadi] = this.siap.shift(), g = this.isi.get(k); if (g) { g.tx = jadi(); g.tx.sejak = jam; g.tahap = 2; } }
    for (const [k, g] of this.isi) if (this.kini - g.butuh > 4000 && g.tahap !== 1) { this.L.hapus(g.tx); this.isi.delete(k); }
    return this.siap.length > 0;
  }
}
const KOSONG = { jauh: 9 };
/** Berkas gambarnya (padat, belasan sampai puluhan KB) disimpan sebentar: yang digeser bolak-balik tidak diunduh dua kali. Yang besar hanya bitmapnya, dan itu dilepas. */
const berkas = new Map();
const unduh = async url => { let b = berkas.get(url); if (b) berkas.delete(url); else { const r = await fetch(url); if (!r.ok) throw new Error(r.status + ' ' + url); b = await r.blob(); } if (b.size < 2e5) { berkas.set(url, b); if (berkas.size > 48) berkas.delete(berkas.keys().next().value); } return b; };
const bitmap = (url, b = unduh(url)) => window.createImageBitmap ? b.then(b => createImageBitmap(b)) : new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });

/** Dua gambar besar yang harus ada sebelum ruangannya tampak: diunduh sejak kapsul Koleksi diketuk (js/depan.js), selagi mereka masih bersiap melompat. */
const AWAL = ['kaca/rumah.webp', 'kaca/air.webp'], bekal = new Map();
export const siapkanKoleksi = () => { for (const n of AWAL) if (!bekal.has(n)) { const b = unduh(aset(n)); b.catch(() => bekal.delete(n)); bekal.set(n, b); } };

/** Cahaya bulat yang lembut dan satu gelembung: dipakai untuk bayangan, debu, kunang-kunang, dan riak. */
function percik(L) {
  const k = document.createElement('canvas'); k.width = 128; k.height = 64; const c = k.getContext('2d');
  let g = c.createRadialGradient(32, 32, 0, 32, 32, 31); g.addColorStop(0, '#fff'); g.addColorStop(.32, 'rgba(255,255,255,.62)'); g.addColorStop(.68, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  g = c.createRadialGradient(96, 32, 10, 96, 32, 27); g.addColorStop(0, 'rgba(255,255,255,.05)'); g.addColorStop(.72, 'rgba(255,255,255,.20)'); g.addColorStop(.92, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(96, 32, 27, 0, 7); c.fill();
  g = c.createRadialGradient(86, 21, 0, 86, 21, 9); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(74, 9, 24, 24);
  return Object.assign(L.tekstur(k), { sorot: [0, 0, 64, 64, 32, 32, 1], gelembung: [66, 2, 60, 60, 30, 30, 1] });
}

/** Papan nama di pot, dan nama ikan yang ditunjuk: tulisan di kanvas kecil. → { ...tekstur, lebar, tinggi } dalam px css */
function papan(L, meja, teks, { px, maks, gelap }) {
  const r = jepit((window.devicePixelRatio || 1) * 1.25, 2, 3), c = meja.getContext('2d'), huruf = () => { c.font = `700 ${px * r}px "Plus Jakarta Sans",system-ui,-apple-system,"Segoe UI",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; }; huruf();
  const lebar = t => c.measureText(t).width / r, kata = teks.split(' '); let baris = [teks];
  if (lebar(teks) > maks && kata.length > 1) { let j = Infinity; for (let i = 1; i < kata.length; i++) { const b = [kata.slice(0, i).join(' '), kata.slice(i).join(' ')], m = Math.max(...b.map(lebar)); if (m < j) { j = m; baris = b; } } }
  const px2 = gelap ? 11 : 7, py = gelap ? 6 : 4, lj = px * 1.13, w = Math.ceil(Math.max(...baris.map(lebar)) + px2 * 2), h = Math.ceil(baris.length * lj + py * 2), jr = gelap ? h / 2 : 5;
  meja.width = Math.ceil((w + 4) * r); meja.height = Math.ceil((h + 5) * r); huruf(); c.setTransform(r, 0, 0, r, 0, 0);
  const kotak = (x, y, a, b, q) => { c.beginPath(); c.moveTo(x + q, y); c.arcTo(x + a, y, x + a, y + b, q); c.arcTo(x + a, y + b, x, y + b, q); c.arcTo(x, y + b, x, y, q); c.arcTo(x, y, x + a, y, q); c.closePath(); };
  c.fillStyle = 'rgba(38,18,2,.42)'; kotak(2, 4, w, h, jr); c.fill();
  if (gelap) c.fillStyle = '#0F4744'; else { const g = c.createLinearGradient(0, 2, 0, h); g.addColorStop(0, '#FFFBEA'); g.addColorStop(1, '#F1DFB4'); c.fillStyle = g; }
  kotak(2, 2, w, h, jr); c.fill(); c.lineWidth = gelap ? 1.6 : 1; c.strokeStyle = gelap ? 'rgba(255,249,232,.55)' : 'rgba(110,68,24,.55)'; kotak(2.5, 2.5, w - 1, h - 1, jr - .5); c.stroke();
  c.setTransform(1, 0, 0, 1, 0, 0); huruf(); c.fillStyle = gelap ? '#FFF9E8' : '#33200A'; baris.forEach((b, i) => c.fillText(b, (2 + w / 2) * r, (2 + py + (i + .80) * lj) * r));
  return Object.assign(L.tekstur(meja), { lebar: w + 4, tinggi: h + 5 });
}

/** Letak geseran terakhir: halaman yang digambar ulang (progres dari perangkat lain) tidak meloncat kembali ke ujung. */
const ingat = { rumah: null, air: null, n: -1 };
let cerita = null; const muatCerita = () => cerita ||= import('./koleksi-cerita.js').then(m => m.CERITA).catch(e => { cerita = null; throw e; });

export function renderKoleksi(el, sub = [], { langit } = {}) {
  const st = S(), ikan = terbuka('ikan', st), buah = terbuka('buah', st), nI = DAFTAR.ikan.length, nB = DAFTAR.buah.length, belajar = ukuran(st), penuh = ikan.length === nI && buah.length === nB;
  const ajakan = penuh ? 'Semuanya sudah terbuka. Lengkap!' : belajar < 3 ? 'Tiga yang pertama hadiah. Mulai pelajaran keempat, tiap pelajaran membuka satu ikan dan satu buah.' : 'Tiap pelajaran membuka satu ikan dan satu buah.';
  const tombol = (jenis, x, i) => `<li><button type="button" tabindex="${i ? -1 : 0}" data-jenis="${jenis}" data-i="${i}" aria-label="${esc(x.nama)}"></button></li>`;
  el.innerHTML = `<div class="dunia koleksi">
  <canvas class="kl-kanvas" aria-hidden="true"></canvas>
  <header class="dn-kepala"><h1>Koleksi</h1><p>${esc(ajakan)}</p></header>
  <section class="kl-rumah" aria-labelledby="klBuah">
    <div class="kl-gulir" data-ruang="rumah"><ul class="kl-isi">${buah.map((x, i) => tombol('buah', x, i)).join('')}</ul></div>
    <h2 id="klBuah" class="kl-papan">Ruang bibit <small>${buah.length} dari ${nB} buah</small></h2>
    <div class="kl-langkah kl-rak"><button type="button" data-langkah="-1" aria-label="Ke rak sebelumnya"></button><b aria-live="polite"></b><button type="button" data-langkah="1" aria-label="Ke rak berikutnya"></button></div>
  </section>
  <section class="kl-air" aria-labelledby="klIkan">
    <div class="kl-lantai"><h2 id="klIkan">Akuarium <small>${ikan.length} dari ${nI} ikan</small></h2></div>
    <div class="kl-gulir" data-ruang="air"><ul class="kl-isi">${ikan.map((x, i) => tombol('ikan', x, i)).join('')}</ul></div>
    <i class="kl-kaca" aria-hidden="true"></i>
    <div class="kl-langkah kl-wilayah"><button type="button" data-langkah="-1" aria-label="Ke wilayah sebelumnya"></button><b aria-live="polite"></b><button type="button" data-langkah="1" aria-label="Ke wilayah berikutnya"></button></div>
  </section></div>
  <dialog class="kl-kartu" aria-labelledby="klNama" data-claude-off></dialog>`;

  const ruang = $('.koleksi', el), kanvas = $('.kl-kanvas', el), gulir = { rumah: $('.kl-gulir[data-ruang=rumah]', el), air: $('.kl-gulir[data-ruang=air]', el) }, wadah = { rumah: $('.kl-isi', gulir.rumah), air: $('.kl-isi', gulir.air) };
  const pil = $('.kl-wilayah', el), pilRak = $('.kl-rak', el), kartu = $('.kl-kartu', el), diam = kurangiGerak() || !!(navigator.connection && navigator.connection.saveData), gelap = () => document.documentElement.dataset.theme === 'dark';
  let mati = false, raf = 0, T = tata(ruang.clientWidth || innerWidth, ruang.clientHeight || innerHeight), KA = null, KR = null, wil = -1, rak = -1, L = null;
  try { L = pelukis(kanvas); } catch (e) { console.warn('koleksi', e); }

  /* ---------- letak ---------- */
  const susun = () => {
    T = tata(ruang.clientWidth || innerWidth, ruang.clientHeight || innerHeight); const lama = { a: KA && KA.panjang > T.w ? gulir.air.scrollLeft / (KA.panjang - T.w) : null, r: KR ? gulir.rumah.scrollLeft / KR.s : null };
    for (const [k, v] of Object.entries({ meja: T.yMeja, dek: T.yDek, tebal: T.dek, air: T.yAir, satuan: T.s })) ruang.style.setProperty('--' + k, v + 'px');
    const tunas = L ? banyakTunas(buah.length, nB, T.w / T.s) : 0; KA = { ...susunAir(ikan, T), tunjuk: KA ? KA.tunjuk : null, riak: [] }; KR = { buah, tunas, tunjuk: KR ? KR.tunjuk : -1, angin: 0, s: T.s };
    wadah.rumah.style.width = Math.max(T.w, Math.round(panjangMeja(buah.length + tunas) * T.s)) + 'px'; wadah.air.style.width = Math.max(T.w, KA.panjang) + 'px';
    $$('button', wadah.rumah).forEach((b, i) => { b.style.left = Math.round((letakPot(i) - JARAK / 2) * T.s) + 'px'; });
    $$('button', wadah.air).forEach((b, i) => { const f = KA.ikan[i]; b.style.left = Math.round(f.x - f.l / 2) + 'px'; b.style.top = Math.round(f.y - T.yAir - f.h / 2) + 'px'; b.style.width = Math.round(f.l) + 'px'; b.style.height = Math.round(f.h) + 'px'; });
    if (lama.a !== null) gulir.air.scrollLeft = lama.a * (KA.panjang - T.w); if (lama.r !== null) gulir.rumah.scrollLeft = lama.r * T.s;
    pil.hidden = KA.wilayah.length < 2; pilRak.hidden = banyakRak() < 2; wil = rak = -1; tepi();
  };
  const geserKe = (nama, x, halus = !diam) => { tuju[nama] = null; gulir[nama].scrollTo({ left: Math.max(0, x), behavior: halus ? 'smooth' : 'instant' }); bangun(); };
  const lihat = (jenis, i, halus) => { if (jenis === 'buah') geserKe('rumah', letakPot(i) * T.s - T.w * .5, halus); else { const f = KA.ikan[i]; if (f) geserKe('air', f.x - T.w * .5, halus); } };
  /** Rumah kacanya dibagi per layar: "Rak 2 dari 5". */
  const jalanAir = () => Math.max(0, gulir.air.scrollWidth - T.w), jalanRumah = () => Math.max(0, gulir.rumah.scrollWidth - T.w), banyakRak = () => 1 + Math.ceil(jalanRumah() / (T.w * .9) - .05);
  /** Nama wilayahnya, rak ke berapa, dan panah yang sudah mentok. */
  const tepi = () => {
    if (!KA || !KA.wilayah.length) return; const w = wilayahDi(KA, acuan(gulir.air.scrollLeft, jalanAir(), T.w)), n = banyakRak(), r = n < 2 ? 0 : Math.round(gulir.rumah.scrollLeft / jalanRumah() * (n - 1));
    const tulis = (p, teks, awal, akhir) => { const [a, b] = $$('button', p); $('b', p).textContent = teks; a.disabled = awal; b.disabled = akhir; };
    if (w !== wil) { wil = w; tulis(pil, KA.wilayah[w].nama, w === 0 || jalanAir() < 2, w === KA.wilayah.length - 1 || jalanAir() < 2); } if (r !== rak) { rak = r; tulis(pilRak, `Rak ${r + 1} dari ${n}`, r === 0, r === n - 1); }
  };

  /* ---------- gambar yang dekat saja ---------- */
  const meja = document.createElement('canvas'), LEBIH = .6, A = { rumah: null, percik: null, bentuk: {}, buah: {}, label: {} }, B = { air: null, percik: null, foto: {}, label: {} }; let G = null;
  /** Foto diluruskan, dipotong pas, dan dikecilkan ke ukuran tampilnya sebelum masuk ke kartu grafis. */
  const foto = (jenis, id, px) => async () => {
    const b = await bitmap(gambarKoleksi(jenis, id)), F = FOTO[jenis][id], [x, y, w, h, m] = jenis === 'ikan' ? [F[3], F[4], F[5], F[6], F[2]] : [-F[0] / 2, -F[1] / 2, F[0], F[1], 0];
    return () => { const k = Math.min(1, px / Math.max(w, h)), c = meja.getContext('2d'); meja.width = Math.max(2, Math.round(w * k)); meja.height = Math.max(2, Math.round(h * k)); c.imageSmoothingQuality = 'high'; c.setTransform(k, 0, 0, k, -x * k, -y * k); c.rotate(-m * Math.PI / 180); c.drawImage(b, -F[0] / 2, -F[1] / 2, F[0], F[1]); if (b.close) b.close(); return L.tekstur(meja); };
  };
  const lembar = nama => async () => { const n = 'kaca/' + nama + '.webp', siap = bekal.get(n); bekal.delete(n); const b = await bitmap(aset(n), siap); return () => { const t = L.tekstur(b); if (b.close) b.close(); return t; }; };
  const dekat = () => {
    const camR = gulir.rumah.scrollLeft / T.s, camA = gulir.air.scrollLeft, w = T.w / T.s, tajam = rapat * 1.08;
    A.rumah = G.minta('rumah', lembar('rumah')); B.air = G.minta('air', lembar('air')); A.bentuk = {}; A.buah = {}; A.label = {}; B.foto = {}; B.label = {};
    const i0 = Math.max(0, Math.floor((camR - w * LEBIH - TEPI) / JARAK)), i1 = Math.min(buah.length - 1, Math.ceil((camR + w * (1 + LEBIH) - TEPI) / JARAK));
    for (let i = i0; i <= i1; i++) {
      const x = buah[i], b = bentukDari(x.id), q = Math.abs(letakPot(i) - camR - w / 2) / w, jauh = Math.max(0, q - .5); A.bentuk[b] = G.minta('tn-' + b, lembar('tn-' + b), jauh); A.buah[x.id] = G.minta('buah/' + x.id, foto('buah', x.id, Math.round(T.s * .92 * tajam)), jauh + .01);
      A.label[x.id] = G.minta('nama/' + x.id, async () => () => papan(L, meja, x.nama, { px: T.hp ? 12 : jepit(T.s * .108, 12, 15), maks: T.s * .74 }), jauh + .02);
    }
    for (const f of KA.ikan) { if (f.x + f.R + f.l < camA - T.w * LEBIH || f.x - f.R - f.l > camA + T.w * (1 + LEBIH)) continue; B.foto[f.id] = G.minta('ikan/' + f.id, foto('ikan', f.id, Math.round(f.l * tajam)), Math.max(0, Math.abs(f.x - camA - T.w / 2) / T.w - .5) + .015); }
    if (KA.tunjuk) { const x = ikan.find(f => f.id === KA.tunjuk); if (x) B.label[x.id] = G.minta('sebut/' + x.id, async () => () => papan(L, meja, x.nama, { px: 14, maks: 999, gelap: true })); }
  };

  /* ---------- jam dan lukisan ---------- */
  const tuju = { rumah: null, air: null }, laju = { rumah: 0, air: 0 }; let jam = 40 + Math.random() * 300, lalu = 0, sentuhan = 0, ramai = 0, lajuGeser = 0, camLalu = 0, rapat = 1, mutu = 1, lambat = 0, hitung = 0, rafLalu = 0, perlu = false;
  const ukurKanvas = () => { const batasPx = T.hp ? 1.3e6 : 2.0e6, maks = Math.min(window.devicePixelRatio || 1, Math.sqrt(batasPx / (T.w * T.h))); rapat = Math.max(.6, maks * mutu); L.ukur(T.w, T.h, rapat); };
  const lukis = (now, paksa) => {
    const dt = lalu ? jepit((now - lalu) / 1000, 0, .1) : 0; lalu = now; if (!diam) jam += dt;
    for (const n of ['rumah', 'air']) {      // roda tetikus dan sisa lajunya sesudah dilepas
      const g = gulir[n]; if (tuju[n] !== null) { const d = tuju[n] - g.scrollLeft; if (Math.abs(d) < 1) tuju[n] = null; else g.scrollLeft += d * (1 - Math.exp(-Math.max(dt, .008) * 13)) + Math.sign(d) * .5; ramai = now + 200; perlu = true; }
      else if (Math.abs(laju[n]) > .02) { g.scrollLeft -= laju[n] * dt * 1000; laju[n] *= Math.exp(-dt * 3.4); ramai = now + 200; perlu = true; } else laju[n] = 0;
    }
    const camA = gulir.air.scrollLeft, camR = gulir.rumah.scrollLeft, v = dt ? Math.abs(camR - camLalu) / dt : 0; camLalu = camR; lajuGeser += (Math.min(1, v / 1500) - lajuGeser) * (1 - Math.exp(-dt * (v / 1500 > lajuGeser ? 7 : 1.1))); KR.angin = lajuGeser;
    KR.gelap = KA.gelap = gelap(); KA.riak = KA.riak.filter(r => jam - r.t < .9);
    // mode tanpa gerak: jamnya berhenti, jadi gambar yang baru datang langsung utuh (kalau menunggu tumbuh, ia tidak pernah tampak)
    G.mulai(now); dekat(); const lagi = G.putar(diam || paksa ? jam - 9 : jam, paksa); if (paksa) dekat(); if (lagi) perlu = true;
    L.mulai(jam); lukisRumah(L, T, camR / T.s, jam, A, KR); lukisAir(L, T, camA, jam, diam ? 0 : dt, B, KA); lukisDek(L, T, A, KR.gelap); tepi();
    if (!ruang.classList.contains('hidup') && A.rumah && B.air) { ruang.classList.add('hidup'); if (langit) sembunyikanLangit(); }
  };
  const putar = now => {
    raf = 0; if (mati || document.hidden || L.mati) return;
    // ponsel yang tersendat: gambarnya dikecilkan. Dihitung dari jarak antarbingkai layar, bukan dari jam gambarnya
    const jeda = now - rafLalu; rafLalu = now; if (jeda < 200) { hitung++; if (jeda > 27) lambat++; if (hitung >= 80) { if (lambat > 36 && mutu > .5) { mutu *= .82; ukurKanvas(); } hitung = lambat = 0; } }
    const cepat = now < ramai, sepi = now - sentuhan, sela = cepat ? 0 : diam ? 1e9 : sepi > 60e3 ? 82 : 32;
    if (perlu || now - lalu >= sela - 3) { perlu = false; lukis(now); }
    // `perlu` = masih ada yang harus digambar, selambat apa pun perangkatnya. Tanpa itu, di mode "kurangi gerak" gambar yang datang terlambat tidak pernah tampil
    if (!perlu && !cepat && (kartu.open || diam || sepi > 300e3)) return;
    raf = requestAnimationFrame(putar);
  };
  const bangun = (lama = 260) => { const now = performance.now(); sentuhan = now; perlu = true; ramai = Math.max(ramai, now + lama); if (!raf && L && !mati && !document.hidden) { if (now - rafLalu > 200) { rafLalu = now; lalu = lalu && now - lalu < 100 ? lalu : now - 16; } raf = requestAnimationFrame(putar); } };

  // langit halaman dalam (js/langit.js) dan air terjun di bawahnya tertutup penuh oleh adegan ini, jadi keduanya disembunyikan; kembali saat halaman ini ditinggalkan
  let langitT = 0; const sembunyikanLangit = () => { clearTimeout(langitT); langitT = setTimeout(() => { if (!mati && !document.documentElement.classList.contains('lompat-pulau')) { langit.tutup(); document.documentElement.classList.add('koleksi-penuh'); } else if (!mati) sembunyikanLangit(); }, 700); };

  /* ---------- kartu ---------- */
  let kini = null;
  const buka = (jenis, i) => {
    const isi = jenis === 'ikan' ? ikan : buah, x = isi[i]; if (!x) return; kini = { jenis, i };
    kartu.innerHTML = `<div class="kl-foto" data-jenis="${jenis}"><img src="${gambarKoleksi(jenis, x.id)}" alt="${esc(x.nama)}"${jenis === 'ikan' && FOTO.ikan[x.id][2] ? ` style="rotate:${-FOTO.ikan[x.id][2]}deg"` : ''}>
      ${isi.length > 1 ? `<button type="button" class="kl-geser" data-ke="-1" aria-label="Sebelumnya: ${esc(isi[(i - 1 + isi.length) % isi.length].nama)}"></button><button type="button" class="kl-geser" data-ke="1" aria-label="Berikutnya: ${esc(isi[(i + 1) % isi.length].nama)}"></button>` : ''}</div>
    <h2 id="klNama" tabindex="-1" autofocus>${esc(x.nama)}</h2><p class="kl-latin"><i>${esc(x.latin)}</i></p>
    <p class="kl-cap"><b class="${x.endemik ? 'endemik' : ''}">${x.endemik ? 'Endemik Indonesia' : 'Asli Nusantara'}</b>${x.status ? `<span title="Daftar Merah IUCN">${esc(STATUS[x.status])}</span>` : ''}</p>
    <p class="kl-cat">${esc(x.cat)}</p><p class="kl-asal"><b>Rumahnya:</b> ${esc(x.asal)}</p>
    <div class="kl-cerita" aria-live="polite"></div>
    <p class="kl-kredit">Foto: <a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.foto)}</a>, ${esc(x.lisensi)}. Latarnya dihapus.</p>
    <div class="kl-aksi"><button type="button" class="btn kl-claude"><span aria-hidden="true">✦</span> Buka di Claude</button><button type="button" class="btn kl-tutup">Tutup</button></div>`;
    $('.kl-tutup', kartu).onclick = () => kartu.close(); $$('.kl-geser', kartu).forEach(b => b.onclick = () => { const ke = +b.dataset.ke; buka(jenis, (i + ke + isi.length) % isi.length); const t = $(`.kl-geser[data-ke="${ke}"]`, kartu); if (t) t.focus(); });
    const wadahCerita = $('.kl-cerita', kartu); let c = null;
    muatCerita().then(C => { c = C[x.id]; if (!c || !wadahCerita.isConnected) return; const [teks, ...s] = c; wadahCerita.innerHTML = `<p>${esc(teks)}</p><p class="kl-sumber"><b>Sumber:</b> ${[0, 2].filter(k => s[k]).map(k => `<a href="${esc(s[k + 1])}" target="_blank" rel="noopener">${esc(s[k])}</a>`).join(' · ')}</p>`; }).catch(() => { if (wadahCerita.isConnected) wadahCerita.innerHTML = '<p>Ceritanya belum bisa dimuat. Coba buka lagi sebentar lagi.</p>'; });
    // pustaka jembatannya dimuat sejak kartunya terbuka, supaya ketukan Berta langsung membuka Claude (peramban hanya mengizinkannya di dalam ketukan)
    const jembatan = import('./claude.js'); let siap = null; jembatan.then(m => { siap = m; }).catch(() => {});
    $('.kl-claude', kartu).onclick = () => { const jalan = m => { kartu.close(); m.askSpecies(jenis, x, c); }; if (siap) jalan(siap); else jembatan.then(jalan).catch(() => toast('Jembatan ke Claude belum bisa dimuat')); };
    kartu.scrollTop = 0; if (!kartu.open) kartu.showModal();
  };
  kartu.addEventListener('click', e => { if (e.target === kartu) kartu.close(); });
  kartu.addEventListener('close', () => { if (kini && !mati) { lihat(kini.jenis, kini.i); const b = $(`[data-jenis="${kini.jenis}"][data-i="${kini.i}"]`, ruang); if (b) { pilih(b); b.focus({ preventScroll: true }); } } kini = null; bangun(600); });

  /* ---------- sentuhan ---------- */
  /** Satu perhentian Tab per ruang; panah kiri dan kanan berpindah di dalamnya. */
  const pilih = b => { $$('button[tabindex="0"]', b.closest('.kl-isi')).forEach(q => { q.tabIndex = -1; }); b.tabIndex = 0; };
  const tunjuk = (jenis, nilai) => { if (jenis === 'buah') { if (KR.tunjuk !== nilai) { KR.tunjuk = nilai; bangun(); } } else if (KA.tunjuk !== nilai) { KA.tunjuk = nilai; gulir.air.style.cursor = nilai ? 'pointer' : ''; bangun(); } };
  ruang.addEventListener('focusin', e => { const b = e.target.closest('[data-jenis][data-i]'); if (!b || !b.matches(':focus-visible')) return; if (b.dataset.jenis === 'buah') tunjuk('buah', +b.dataset.i); else tunjuk('ikan', ikan[+b.dataset.i].id); lihat(b.dataset.jenis, +b.dataset.i); });
  ruang.addEventListener('focusout', () => { tunjuk('buah', -1); tunjuk('ikan', null); });
  ruang.addEventListener('keydown', e => {
    const b = e.target.closest('[data-jenis][data-i]'); if (!b) return; const isi = $$('button', b.closest('.kl-isi')), i = +b.dataset.i, ke = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: isi.length - 1 }[e.key]; if (ke === undefined) return;
    e.preventDefault(); const t = isi[jepit(ke, 0, isi.length - 1)]; pilih(t); t.focus({ preventScroll: true });
  });
  let seret = null, baruDiseret = 0;
  for (const [nama, g] of Object.entries(gulir)) {
    g.addEventListener('scroll', () => bangun(), { passive: true });
    g.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; if (seret) return; const r = ruang.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (nama === 'rumah') tunjuk('buah', potDi(T, g.scrollLeft / T.s, buah.length, x, y)); else tunjuk('ikan', ikanDi(T, g.scrollLeft, KA, x, y)); if (now() - sentuhan > 500) bangun(0); }, { passive: true });
    g.addEventListener('pointerleave', () => { if (!seret) { tunjuk('buah', -1); tunjuk('ikan', null); } });
    g.addEventListener('pointerdown', e => {
      laju[nama] = 0; tuju[nama] = null; bangun(); if (e.pointerType !== 'mouse' || e.button) return; seret = { nama, x: e.clientX, awal: g.scrollLeft, t: now(), lx: e.clientX, v: 0, jauh: 0 };
    });
    g.addEventListener('wheel', e => { if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; const maks = g.scrollWidth - g.clientWidth; if (maks < 2 || document.documentElement.scrollHeight > innerHeight + 2) return; e.preventDefault(); laju[nama] = 0; tuju[nama] = jepit((tuju[nama] === null ? g.scrollLeft : tuju[nama]) + e.deltaY * (e.deltaMode ? 32 : 1.15), 0, maks); bangun(); }, { passive: false });
    g.addEventListener('click', e => {
      if (now() - baruDiseret < 60) { e.preventDefault(); return; } const b = e.target.closest('[data-jenis][data-i]'); if (b) { pilih(b); buka(b.dataset.jenis, +b.dataset.i); return; }
      if (nama !== 'air' || !L) return; const r = ruang.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, id = ikanDi(T, g.scrollLeft, KA, x, y);
      if (id) { buka('ikan', ikan.findIndex(f => f.id === id)); return; } if (!diam) { KA.riak.push({ x: x + g.scrollLeft, y, t: jam }); kejutkan(T, KA, x, y); bangun(900); }
    });
  }
  const now = () => performance.now();
  const seretG = e => { if (!seret) return; const g = gulir[seret.nama], d = e.clientX - seret.x, t = now(), dt = Math.max(1, t - seret.t); seret.jauh = Math.max(seret.jauh, Math.abs(d)); if (seret.jauh > 4) { ruang.classList.add('diseret'); g.scrollLeft = seret.awal - d; seret.v += ((e.clientX - seret.lx) / dt - seret.v) * Math.min(1, dt / 40); } seret.lx = e.clientX; seret.t = t; bangun(); };
  const seretU = () => { if (!seret) return; if (seret.jauh > 4) { baruDiseret = now(); if (!diam && now() - seret.t < 60) laju[seret.nama] = jepit(seret.v, -3, 3); } seret = null; ruang.classList.remove('diseret'); bangun(); };
  addEventListener('pointermove', seretG, { passive: true }); addEventListener('pointerup', seretU); addEventListener('pointercancel', seretU);
  $$('button', pilRak).forEach(b => b.onclick = () => geserKe('rumah', jepit(rak + +b.dataset.langkah, 0, banyakRak() - 1) / Math.max(1, banyakRak() - 1) * jalanRumah()));
  $$('button', pil).forEach(b => b.onclick = () => { const w = KA.wilayah[jepit(wil + +b.dataset.langkah, 0, KA.wilayah.length - 1)]; geserKe('air', geserUntuk((w.x0 + w.x1) / 2, jalanAir(), T.w)); });

  /* ---------- Ngunguk & Cegu di papannya ---------- */
  const berdiri = cara => {
    if (mati || !ruang.isConnected || document.documentElement.classList.contains('lompat-pulau')) return;
    const r = ruang.getBoundingClientRect(), y = r.top + scrollY + T.yDek + 9 + KAKI * T.boneka, B1 = BERDIRI[T.hp ? 'hp' : 'lebar'], titik = w => ({ x: r.left + scrollX + B1[w] * T.w, y });
    hinggap({ ngunguk: titik('ngunguk'), cegu: titik('cegu'), lebar: T.boneka, kunci: 'koleksi' }, { cara });
  };

  /* ---------- mulai ---------- */
  susun();
  if (L) { G = new Gudang(L, () => bangun(diam ? 0 : 700));      // cukup lama untuk tumbuhnya, juga kalau kartunya sedang terbuka dan adegannya berhenti
    ukurKanvas(); A.percik = B.percik = percik(L); kanvas.segar = () => { if (!mati && !L.mati) lukis(performance.now()); }; kanvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!mati) tanpaKaca(); }); }
  else tanpaKaca();
  if (ingat.n === ikan.length && ingat.rumah !== null) { gulir.rumah.scrollLeft = ingat.rumah * T.s; gulir.air.scrollLeft = ingat.air * Math.max(0, KA.panjang - T.w); }
  else { gulir.rumah.scrollLeft = letakPot(buah.length - 1) * T.s - T.w * (T.hp ? .58 : .62); const f = KA.ikan[ikan.length - 1]; if (f) gulir.air.scrollLeft = f.x - T.w * .5; }
  camLalu = gulir.rumah.scrollLeft; tepi(); bangun(1200); berdiri('diam');

  /** Tanpa WebGL: ruangnya tetap ada dan tetap bisa digeser, sebagai gambar biasa yang dimuat malas. */
  function tanpaKaca() {
    ruang.classList.add('tanpa-gl'); L = null; cancelAnimationFrame(raf); raf = 0; susun();
    $$('button', wadah.rumah).forEach((b, i) => { b.innerHTML = `<img class="kl-pot" src="${aset(`koleksi/bibit_${potDari(i)}.webp`)}" alt="" draggable="false" loading="lazy"><img class="kl-buah" src="${gambarKoleksi('buah', buah[i].id)}" alt="" draggable="false" loading="lazy"><span>${esc(buah[i].nama)}</span>`; });
    $$('button', wadah.air).forEach((b, i) => { b.innerHTML = `<img src="${gambarKoleksi('ikan', ikan[i].id)}" alt="" draggable="false" loading="lazy">`; });
  }

  const ukur = () => { if (mati) return; susun(); if (L) { ukurKanvas(); bangun(400); } berdiri('geser'); };
  const mendarat = () => { berdiri('geser'); bangun(400); }, tampak = () => { if (!document.hidden) { lalu = 0; bangun(); } };
  addEventListener('fromodyssey:mendarat', mendarat); document.addEventListener('visibilitychange', tampak); const amati = new ResizeObserver(() => { const w = ruang.clientWidth, h = ruang.clientHeight; if (w && (w !== T.w || Math.max(T.hp ? 600 : 580, h) !== T.h)) ukur(); }); amati.observe(ruang);
  const tema = new MutationObserver(() => bangun()); tema.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  // #/koleksi/<ikan|buah>/<id>: kartunya langsung terbuka (tautan yang ikut dibawa ke Claude)
  if (sub[0] && sub[1]) {
    try { history.replaceState(null, '', '#/koleksi'); } catch (_) {}
    const jenis = sub[0] === 'buah' ? 'buah' : 'ikan', i = (jenis === 'buah' ? buah : ikan).findIndex(x => x.id === sub[1]); if (i >= 0) { lihat(jenis, i, false); setTimeout(() => { if (!mati) buka(jenis, i); }, 500); } else if (DAFTAR[jenis].some(x => x.id === sub[1])) toast('Yang ini belum terbuka. Lanjut belajar, ya.');
  }
  return { destroy() {
    ingat.rumah = gulir.rumah.scrollLeft / T.s; ingat.air = KA.panjang > T.w ? gulir.air.scrollLeft / (KA.panjang - T.w) : 0; ingat.n = ikan.length;
    mati = true; cancelAnimationFrame(raf); clearTimeout(langitT); kini = null; if (kartu.open) kartu.close(); removeEventListener('pointermove', seretG); removeEventListener('pointerup', seretU); removeEventListener('pointercancel', seretU); removeEventListener('fromodyssey:mendarat', mendarat); document.removeEventListener('visibilitychange', tampak); amati.disconnect(); tema.disconnect();
    if (G) G.tutup = true; if (L) L.hancur(); meja.width = meja.height = 1; berkas.clear(); document.documentElement.classList.remove('koleksi-penuh'); if (langit) langit.masuk(); hinggap(null);
  } };
}
