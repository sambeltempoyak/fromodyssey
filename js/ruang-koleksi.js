// Ruang Koleksi (#/koleksi): dua tampilan untuk isi yang sama, dan satu penampil kartu.
//   Ruang   rumah kaca untuk bibit di atas, akuarium panjang di bawah, dan papan di antaranya tempat Ngunguk & Cegu berdiri: berkas ini
//   Rak     pot buah dan lukisan ikan berbingkai di rak yang digulir ke bawah: js/rak-koleksi.js (sejak 1.43)
//   Kartu   buah dan pohonnya, ikan dan rumahnya: js/kartu-koleksi.js
// Isinya yang sudah terbuka (js/koleksi.js); yang belum menyebut sendiri apa yang membukanya: petik buahnya, tangkap ikannya, atau berapa pelajaran lagi. Pintunya kapsul Koleksi di air terjun (js/depan.js); mereka melompat ke sini lewat js/pintu.js.
// Tampilan yang terakhir dipilih diingat di fromodyssey.koleksi. Tanpa WebGL hanya ada Rak.
//
// Kedua ruang satu adegan di satu kanvas WebGL (js/kaca/), dan masing-masing digeser sendiri ke kiri dan ke kanan. Yang digeser
// sebenarnya wadah kosong di atas kanvasnya (.kl-gulir), jadi usapan jari, roda tetikus, papan ketik, dan pembaca layar jalan seperti biasa;
// kanvasnya hanya membaca letaknya. Bendanya dilukis scripts/lukis/koleksi.mjs; ikan dan buahnya dilukis ulang dari foto berlisensi bebas
// (scripts/koleksi/lukis.py). Foto aslinya ada di kartunya.
//
// Hematnya:
//   - gambar, daun, dan nama baru dimuat kalau tempatnya kurang dari 0,6 layar lagi, dan dibuang 4 detik sesudah jauh (Gudang di bawah)
//   - semuanya dikecilkan dulu ke ukuran tampilnya; paling banyak enam diunduh bersamaan, dan memasukkannya ke kartu grafis
//     paling lama seperempat bingkai
//   - 30 gambar per detik, penuh hanya selama digeser, 12 sesudah semenit tanpa sentuhan, berhenti sesudah lima menit, saat kartunya terbuka,
//     dan saat tabnya tidak dilihat; ponsel yang tersendat mendapat gambar yang lebih kecil, bukan gerak yang patah-patah
//   - kurangi gerak atau hemat data: gambar diam yang hanya dilukis ulang kalau digeser
//   - pindah ke Rak: kanvasnya dibuang seluruhnya bersama isinya
import { S, esc, $, $$, toast } from './util.js';
import { DAFTAR, terbuka, sisa, terbaru, ajakBuka, jalanBuka, langkahBerikut } from './koleksi.js';
import { cahaya } from './mata-jitu/baru.js';
import { kurangiGerak } from './badan.js';
import { pasangKartu } from './kartu-koleksi.js';
import { pasangRak } from './rak-koleksi.js';
import { hinggap, KAKI, TINGGI } from './hinggap.js';
import { pelukis } from './kaca/lukis.js';
import { RUMAH, AIR, TANAMAN } from './kaca/peta.js';
import { FOTO } from './kaca/foto.js';
import { lukisRumah, lukisDek, letakPot, panjangMeja, banyakTunas, bentukDari, potDi, JARAK, TEPI, BIBIR, PUNCAK } from './kaca/rumah.js';
import { susunAir, lukisAir, ikanDi, kejutkan, wilayahDi, acuan, geserUntuk } from './kaca/air.js';

const aset = n => new URL('../assets/dunia/' + n, import.meta.url).href, lukisan = (jenis, id) => new URL(`../assets/koleksi/lukis/${jenis}/${id}.webp`, import.meta.url).href;
const jepit = (x, a, b) => Math.max(a, Math.min(b, x));

/** Tata letak kedua ruang untuk layar w x h px; judul = sampai mana judulnya, dari atas. s = px per satuan di rumah kaca, sAir = di akuarium; sisanya letak garis-garisnya.
 *  Dari atas: judul, tanaman (PUNCAK satuan), bibir meja dengan nama-namanya, papan gelap setinggi mereka berdua, papan tempat mereka berdiri, akuarium. */
export function tata(w, h, judul) {
  const hp = w <= 820, H = Math.max(hp ? 600 : 580, h), boneka = Math.round(hp ? jepit(H * .108, 76, 96) : jepit(H * .140, 92, 134)); judul = Math.max(judul || 0, hp ? (H <= 700 ? 100 : 118) : 104);      // laptop: tanamannya mulai di bawah dua tombol pulau di kiri atas
  const yDek = Math.round(H * (hp ? .545 : .580)), dek = hp ? 52 : 46, bawah = yDek - Math.round(boneka * TINGGI), s = Math.round(jepit((bawah - judul) / (PUNCAK + BIBIR[1]), 70, hp ? 160 : 176)), yAir = yDek + dek, hAir = H - yAir;
  return { w, h: H, hp, boneka, judul, yDek, dek, yMeja: Math.round(bawah - BIBIR[1] * s), s, yAir, hAir, sAir: hAir / 3, ikan: hp ? jepit(hAir * .36, 86, 130) : jepit(hAir * .50, 108, 190) };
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
    for (const [k, g] of this.isi) if (this.kini - g.butuh > 4000 && g.tahap !== 1) { this.L.hapus(g.tx); this.isi.delete(k); }      // yang sudah dihapus tidak punya .t lagi: benda() melewatinya
    return this.siap.length > 0;
  }
}
const KOSONG = { jauh: 9 };
/** Berkas gambarnya (padat, belasan sampai puluhan KB) disimpan sebentar: yang digeser bolak-balik tidak diunduh dua kali. Yang besar hanya bitmapnya, dan itu dilepas. */
const berkas = new Map();
const unduh = async url => { let b = berkas.get(url); if (b) berkas.delete(url); else { const r = await fetch(url); if (!r.ok) throw new Error(r.status + ' ' + url); b = await r.blob(); } if (b.size < 2e5) { berkas.set(url, b); if (berkas.size > 48) berkas.delete(berkas.keys().next().value); } return b; };
const bitmap = (url, b = unduh(url)) => window.createImageBitmap ? b.then(b => createImageBitmap(b)) : new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });

/** Gambar besar yang harus ada sebelum halamannya tampak: diunduh sejak kapsul Koleksi diketuk (js/depan.js), selagi mereka masih bersiap melompat. Hanya untuk tampilan yang akan dibuka. */
const AWAL = ['kaca/rumah.webp', 'kaca/air.webp'], bekal = new Map();
export const siapkanKoleksi = () => { if (terakhir() === 'rak') { new Image().src = aset(`koleksi/rak-${document.documentElement.dataset.theme === 'dark' ? 'malam' : 'siang'}.webp`); return; } for (const n of AWAL)if (!bekal.has(n)) { const b = unduh(aset(n)); b.catch(() => bekal.delete(n)); bekal.set(n, b); } };

/** Cahaya bulat yang lembut dan satu gelembung: dipakai untuk bayangan, debu, kunang-kunang, dan riak. */
function percik(L) {
  const k = document.createElement('canvas'); k.width = 128; k.height = 64; const c = k.getContext('2d');
  let g = c.createRadialGradient(32, 32, 0, 32, 32, 31); g.addColorStop(0, '#fff'); g.addColorStop(.32, 'rgba(255,255,255,.62)'); g.addColorStop(.68, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  g = c.createRadialGradient(96, 32, 10, 96, 32, 27); g.addColorStop(0, 'rgba(255,255,255,.05)'); g.addColorStop(.72, 'rgba(255,255,255,.20)'); g.addColorStop(.92, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(96, 32, 27, 0, 7); c.fill();
  g = c.createRadialGradient(86, 21, 0, 86, 21, 9); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(74, 9, 24, 24);
  return Object.assign(L.tekstur(k), { sorot: [0, 0, 64, 64, 32, 32, 1], gelembung: [66, 2, 60, 60, 30, 30, 1] });
}

/** Nama buah di bibir meja (tulisan krem saja), nama ikan yang ditunjuk (pil gelap), dan yang bisa ditekan (tekan: toska dengan bibirnya, sama dengan .btn). Digambar di kanvas
 *  kecil, serapat kanvas ruangannya. → { ...tekstur, lebar, tinggi } dalam px css */
function tulisan(L, meja, teks, { px, maks, pil, tekan }) {
  const r = L.rapat, c = meja.getContext('2d'), huruf = () => { c.font = `${pil ? 700 : 600} ${px * r}px "Plus Jakarta Sans",system-ui,-apple-system,"Segoe UI",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; }; huruf();
  const lebar = t => c.measureText(t).width / r, kata = teks.split(' '); let baris = [teks];
  if (lebar(teks) > maks && kata.length > 1) { let j = Infinity; for (let i = 1; i < kata.length; i++) { const b = [kata.slice(0, i).join(' '), kata.slice(i).join(' ')], m = Math.max(...b.map(lebar)); if (m < j) { j = m; baris = b; } } }
  const px2 = pil ? 13 : 3, py = pil ? 7 : 2, lj = px * 1.14, w = Math.ceil(Math.max(...baris.map(lebar)) + px2 * 2), h = Math.ceil(baris.length * lj + py * 2), q = h / 2;
  meja.width = Math.ceil((w + 4) * r); meja.height = Math.ceil((h + 5) * r); c.setTransform(r, 0, 0, r, 0, 0);
  const bentuk = (turun, isi, j = Math.min(q, 17)) => { c.beginPath(); c.moveTo(2 + j, 2 + turun); for (const [a, b, d, e] of [[2 + w, 2, 2 + w, 2 + h], [2 + w, 2 + h, 2, 2 + h], [2, 2 + h, 2, 2], [2, 2, 2 + w, 2]]) c.arcTo(a, b + turun, d, e + turun, j); c.closePath(); c.fillStyle = isi; c.fill(); };
  if (tekan) { const m = (w + h) / 4, g = c.createLinearGradient(2 + w / 2 - m, 2 + q - m, 2 + w / 2 + m, 2 + q + m); g.addColorStop(0, '#0F5A4B'); g.addColorStop(.5, '#146B66'); g.addColorStop(1, '#1C7E7B'); bentuk(3, '#0A3432'); bentuk(0, g); c.strokeStyle = 'rgba(255,249,232,.34)'; c.lineWidth = 1.5; c.stroke(); } else if (pil) bentuk(0, '#0D403E');
  c.setTransform(1, 0, 0, 1, 0, 0); huruf(); const tulis = (warna, dy) => { c.fillStyle = warna; baris.forEach((b, i) => c.fillText(b, (2 + w / 2) * r, (2 + py + dy + (i + .80) * lj) * r)); };
  if (!pil) { c.shadowColor = 'rgba(34,14,2,.85)'; c.shadowBlur = 2.4 * r; tulis('rgba(34,14,2,.9)', 1); c.shadowBlur = 0; c.shadowColor = 'transparent'; } tulis(tekan ? '#FFFDF4' : pil ? '#FFF9E8' : '#FBF0D9', 0);
  return Object.assign(L.tekstur(meja), { lebar: meja.width / r, tinggi: meja.height / r });
}

/** Letak geseran terakhir: halaman yang digambar ulang (progres dari perangkat lain) tidak meloncat kembali ke ujung. */
const ingat = { rumah: null, air: null, n: -1 }, PILIHAN = 'fromodyssey.koleksi';
const terakhir = () => { try { return localStorage.getItem(PILIHAN) === 'rak' ? 'rak' : 'ruang'; } catch (_) { return 'ruang'; } };
const TAMPIL = [['ruang', 'Ruang', 'M4 20.5V11a8 8 0 0 1 16 0v9.5zM12 3v17.5M4 12.5h16'], ['rak', 'Rak', 'M4 3v18M20 3v18M4 11h16M4 19.5h16M7.8 11V6.6h4.4V11M13.4 19.5v-4.2h3.4v4.2']];

export function renderKoleksi(el, sub = [], { langit } = {}) {
  const st = S(), ikan = terbuka('ikan', st), buah = terbuka('buah', st), kurang = { ikan: sisa('ikan', st), buah: sisa('buah', st) }, emas = { ikan: (terbaru('ikan', st) || {}).id, buah: (terbaru('buah', st) || {}).id };
  el.innerHTML = `<div class="dunia koleksi">
  <header class="dn-kepala"><h1>Koleksi</h1><div class="kl-pilih kl-tampil" role="radiogroup" aria-label="Tampilan koleksi">${TAMPIL.map(([k, nama, d]) => `<button type="button" role="radio" data-tampil="${k}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>${nama}</button>`).join('')}</div><p>${esc(langkahBerikut(st))}</p></header>
  <div class="kl-panggung"></div></div>
  <dialog class="kl-kartu" aria-labelledby="klNama" data-claude-off></dialog>`;
  const akar = $('.koleksi', el), panggung = $('.kl-panggung', el), pemilih = $('.kl-tampil', el), diam = kurangiGerak() || !!(navigator.connection && navigator.connection.saveData);
  let kini = null, mode = '', mati = false, langitT = 0, bukaT = 0;
  const kartu = pasangKartu($('.kl-kartu', el), { ikan, buah }, { tutup: (jenis, i) => { if (kini) kini.tunjukkan(jenis, i); } });
  // langit halaman dalam (js/langit.js) dan air terjun di bawahnya tertutup penuh oleh halaman ini, jadi keduanya disembunyikan; kembali saat halaman ini ditinggalkan
  const penuhi = () => { clearTimeout(langitT); if (langit) langitT = setTimeout(() => { if (mati) return; if (document.documentElement.classList.contains('lompat-pulau')) return penuhi(); langit.tutup(); document.documentElement.classList.add('koleksi-penuh'); }, 700); };
  const isi = { akar, panggung, ikan, buah, sisa: kurang, emas, kartu, diam, penuhi, tanpaKaca: () => { pemilih.hidden = true; ganti('rak', { simpan: false }); } };
  /** Ganti tampilan. Kanvas WebGL yang dibuang keluar dari halaman di langkah yang sama: js/jaga.js mengira kanvas yang mati di halaman = aplikasinya macet. */
  function ganti(ke, { fokus = null, awal = false, simpan = !awal } = {}) {
    if (ke === mode || mati) return; if (kini) { kini.destroy(); panggung.textContent = ''; }
    mode = ke; akar.classList.toggle('kl-r', ke === 'rak'); $$('button', pemilih).forEach(b => { const on = b.dataset.tampil === ke; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
    if (simpan) try { localStorage.setItem(PILIHAN, ke); } catch (_) {} if (!awal) scrollTo(0, 0);
    kini = (ke === 'rak' ? pasangRak : pasangRuang)({ ...isi, fokus, awal });
  }
  pemilih.addEventListener('click', e => { const b = e.target.closest('[data-tampil]'); if (b) ganti(b.dataset.tampil); });
  pemilih.addEventListener('keydown', e => { const ke = { ArrowLeft: 'ruang', ArrowUp: 'ruang', ArrowRight: 'rak', ArrowDown: 'rak' }[e.key]; if (!ke) return; e.preventDefault(); ganti(ke); $(`[data-tampil=${ke}]`, pemilih).focus({ preventScroll: true }); });

  // #/koleksi/<ikan|buah>/<id>: kartunya langsung terbuka (tautan yang ikut dibawa ke Claude)
  let fokus = null;
  if (sub[0] && sub[1]) {
    try { history.replaceState(null, '', '#/koleksi'); } catch (_) {}
    const jenis = sub[0] === 'buah' ? 'buah' : 'ikan', i = isi[jenis].findIndex(x => x.id === sub[1]); if (i >= 0) { fokus = { jenis, i }; bukaT = setTimeout(() => kartu.buka(jenis, i), 500); } else { const q = kurang[jenis].find(q => q.x.id === sub[1]); if (q) toast(`Yang ini belum terbuka. ${ajakBuka(jenis, q.perlu)}${q.perlu === 'tangkap' ? ' di Main dulu' : ''}, ya.`); }
  }
  ganti(terakhir(), { fokus, awal: true });
  return { destroy() { mati = true; clearTimeout(langitT); clearTimeout(bukaT); kartu.hancur(); kini.destroy(); document.documentElement.classList.remove('koleksi-penuh'); if (langit) langit.masuk(); hinggap(null); } };
}

/** Tampilan Ruang: rumah kaca dan akuarium. → { tunjukkan(jenis, i), destroy() } */
function pasangRuang({ akar: ruang, panggung, ikan, buah, sisa, emas, kartu, diam, penuhi, tanpaKaca, fokus, awal }) {
  const nI = DAFTAR.ikan.length, nB = DAFTAR.buah.length, tombol = (jenis, x, i) => `<li><button type="button" tabindex="${i ? -1 : 0}" data-jenis="${jenis}" data-i="${i}" aria-label="${esc(x.nama)}"></button></li>`;
  // yang belum terbuka: semua yang menunggu ditangkap, dan yang berikutnya sesudah itu. Tunasnya sebanyak yang dipajang mejanya (susun() di bawah)
  const siap = j => sisa[j].filter(q => q.perlu === 'tangkap').length, tamu = sisa.ikan.slice(0, siap('ikan') + 1).map(q => ({ id: q.x.id, perlu: q.perlu })), kunci = (jenis, perlu, i) => `<li class="kl-kunci"><a href="${jalanBuka(jenis, perlu)}" tabindex="-1" draggable="false" data-i="${i}" aria-label="Belum terbuka, ${jenis}: ${ajakBuka(jenis, perlu)}"></a></li>`;
  panggung.innerHTML = `<canvas class="kl-kanvas" aria-hidden="true"></canvas>
  <section class="kl-rumah" aria-labelledby="klBuah">
    <div class="kl-gulir" data-ruang="rumah"><ul class="kl-isi">${buah.map((x, i) => tombol('buah', x, i)).join('')}</ul></div>
    <h2 id="klBuah" class="kl-papan">Ruang bibit <small aria-label="${buah.length} dari ${nB} buah">${buah.length} / ${nB}</small></h2>
    <div class="kl-langkah kl-meja"><button type="button" data-langkah="-1" aria-label="Ke meja sebelumnya"></button><b aria-live="polite"></b><button type="button" data-langkah="1" aria-label="Ke meja berikutnya"></button></div>
  </section>
  <section class="kl-air" aria-labelledby="klIkan">
    <div class="kl-lantai"><h2 id="klIkan">Akuarium <small aria-label="${ikan.length} dari ${nI} ikan">${ikan.length} / ${nI}</small></h2></div>
    <div class="kl-gulir" data-ruang="air"><ul class="kl-isi">${ikan.map((x, i) => tombol('ikan', x, i)).join('')}${tamu.map((q, k) => kunci('ikan', q.perlu, ikan.length + k)).join('')}</ul></div>
    <div class="kl-langkah kl-wilayah"><button type="button" data-langkah="-1" aria-label="Ke wilayah sebelumnya"></button><b aria-live="polite"></b><button type="button" data-langkah="1" aria-label="Ke wilayah berikutnya"></button></div>
  </section>`;

  const kanvas = $('.kl-kanvas', panggung), gulir = { rumah: $('.kl-gulir[data-ruang=rumah]', panggung), air: $('.kl-gulir[data-ruang=air]', panggung) }, wadah = { rumah: $('.kl-isi', gulir.rumah), air: $('.kl-isi', gulir.air) };
  const pil = $('.kl-wilayah', panggung), pilMeja = $('.kl-meja', panggung), gelap = () => document.documentElement.dataset.theme === 'dark';
  let mati = false, raf = 0, T = tata(innerWidth, innerHeight), KA = null, KR = null, wil = -1, meja = -1, L = null;
  try { L = pelukis(kanvas); } catch (e) { console.warn('koleksi', e); }
  if (!L) { kanvas.remove(); queueMicrotask(tanpaKaca); return { tunjukkan() {}, destroy() {} }; }

  /* ---------- letak ---------- */
  const isiRuang = w => $$('li>:is(button,a)', w);      // yang terbuka dan yang belum, urut
  const susun = () => {
    const R = ruang.getBoundingClientRect(), J = $('.dn-kepala', ruang).getBoundingClientRect(); T = tata(ruang.clientWidth || innerWidth, ruang.clientHeight || innerHeight, J.height ? J.bottom - R.top + 4 : undefined); const lama = { a: KA && KA.panjang > T.w ? gulir.air.scrollLeft / (KA.panjang - T.w) : null, r: KR ? gulir.rumah.scrollLeft / KR.s : null };
    for (const [k, v] of Object.entries({ meja: T.yMeja, dek: T.yDek, tebal: T.dek, air: T.yAir, satuan: T.s })) ruang.style.setProperty('--' + k, v + 'px');
    const tunas = banyakTunas(buah.length, nB, T.w / T.s, siap('buah')); KA = { ...susunAir([...ikan, ...tamu], T), emas: emas.ikan, tunjuk: KA ? KA.tunjuk : null, riak: [] };
    if (!KR || KR.tunas !== tunas) { $$('.kl-kunci', wadah.rumah).forEach(li => li.remove()); wadah.rumah.insertAdjacentHTML('beforeend', sisa.buah.slice(0, tunas).map((q, k) => kunci('buah', q.perlu, buah.length + k)).join('')); } KR = { buah, sisa: sisa.buah, tunas, emas: emas.buah, tunjuk: KR ? KR.tunjuk : -1, angin: 0, s: T.s };
    wadah.rumah.style.width = Math.max(T.w, Math.round(panjangMeja(buah.length + tunas) * T.s)) + 'px'; wadah.air.style.width = Math.max(T.w, KA.panjang) + 'px';
    isiRuang(wadah.rumah).forEach((b, i) => { b.style.left = Math.round((letakPot(i) - JARAK / 2) * T.s) + 'px'; });
    isiRuang(wadah.air).forEach((b, i) => { const f = KA.ikan[i]; b.style.left = Math.round(f.x - f.l / 2) + 'px'; b.style.top = Math.round(f.y - T.yAir - f.h / 2) + 'px'; b.style.width = Math.round(f.l) + 'px'; b.style.height = Math.round(f.h) + 'px'; });
    if (lama.a !== null) gulir.air.scrollLeft = lama.a * (KA.panjang - T.w); if (lama.r !== null) gulir.rumah.scrollLeft = lama.r * T.s;
    pil.hidden = KA.wilayah.length < 2; pilMeja.hidden = banyakMeja() < 2; wil = meja = -1; tepi();
  };
  const geserKe = (nama, x, halus = !diam) => { tuju[nama] = null; gulir[nama].scrollTo({ left: Math.max(0, x), behavior: halus ? 'smooth' : 'instant' }); bangun(); };
  const lihat = (jenis, i, halus) => { if (jenis === 'buah') geserKe('rumah', letakPot(i) * T.s - T.w * .5, halus); else { const f = KA.ikan[i]; if (f) geserKe('air', f.x - T.w * .5, halus); } };
  /** Rumah kacanya dibagi per layar: "Meja 2 dari 5". */
  const jalanAir = () => Math.max(0, gulir.air.scrollWidth - T.w), jalanRumah = () => Math.max(0, gulir.rumah.scrollWidth - T.w), banyakMeja = () => 1 + Math.ceil(jalanRumah() / (T.w * .9) - .05);
  /** Nama wilayahnya, meja ke berapa, dan panah yang sudah mentok. */
  const tepi = () => {
    if (!KA || !KA.wilayah.length) return; const w = wilayahDi(KA, acuan(gulir.air.scrollLeft, jalanAir(), T.w)), n = banyakMeja(), r = n < 2 ? 0 : Math.round(gulir.rumah.scrollLeft / jalanRumah() * (n - 1));
    const tulis = (p, teks, awal, akhir) => { const [a, b] = $$('button', p); $('b', p).textContent = teks; a.disabled = awal; b.disabled = akhir; };
    if (w !== wil) { wil = w; tulis(pil, KA.wilayah[w].nama, w === 0 || jalanAir() < 2, w === KA.wilayah.length - 1 || jalanAir() < 2); } if (r !== meja) { meja = r; tulis(pilMeja, `Meja ${r + 1} dari ${n}`, r === 0, r === n - 1); }
  };

  /* ---------- gambar yang dekat saja ---------- */
  const alas = document.createElement('canvas'), pena = alas.getContext('2d', { willReadFrequently: true }), LEBIH = .6, A = { rumah: null, percik: null, cahaya: null, bentuk: {}, buah: {}, label: {} }, B = { air: null, percik: null, cahaya: null, foto: {}, label: {} }; let G = null;
  /** Dikecilkan ke k kali ukuran berkasnya sebelum masuk ke kartu grafis: ingatannya hanya sebanyak yang tampak. w, h = ukuran berkasnya; teksturnya tetap mengingat itu, jadi petanya tidak berubah.
   *  Dilukis di kanvas biasa (willReadFrequently: tidak lewat kartu grafis) dan dikirim per 160 baris. */
  const susut = (b, w, h, k) => {
    const W = Math.max(2, Math.round(w * k)), H = Math.max(2, Math.round(h * k)), POT = 160, T = H > POT * 1.5 ? L.lembaran(W, H, w, h) : null, potong = (y, t) => { alas.width = W; alas.height = t; pena.imageSmoothingQuality = 'high'; pena.drawImage(b, 0, -y, W, H); };
    let t = T; if (T) for (let y = 0; y < H; y += POT) { potong(y, Math.min(POT, H - y)); L.tempel(T, alas, y); } else { potong(0, H); t = L.tekstur(alas, w, h); } if (b.close) b.close(); return t;
  };
  /** Berapa kali ukuran berkasnya yang perlu, dibulatkan ke atas per seperdelapan: layar yang diputar atau dibesarkan meminta yang lebih tajam, geseran biasa tidak. */
  const perlu8 = k => Math.min(1, Math.ceil(k * 8) / 8), minta = (nama, url, w, h, k, jauh) => { k = perlu8(k); return G.minta(nama + '@' + k, async () => { const n = nama + '.webp', siap = bekal.get(n); bekal.delete(n); const b = await bitmap(url, siap); return () => susut(b, w, h, k); }, jauh); };
  const lembar = (nama, P, s, jauh = 0) => minta('kaca/' + nama, aset(`kaca/${nama}.webp`), P.w, P.h, s * tajam / (P.isi ? Object.values(P.isi)[0][6] : P.b[6]), jauh), foto = (jenis, id, l, jauh) => { const [w, h] = FOTO[jenis][id]; return minta(jenis + '/' + id, lukisan(jenis, id), w, h, l * tajam / Math.max(w, h), jauh); };
  const dekat = () => {
    const camR = gulir.rumah.scrollLeft / T.s, camA = gulir.air.scrollLeft, w = T.w / T.s;
    A.rumah = lembar('rumah', RUMAH, T.s) || (A.rumah && A.rumah.t ? A.rumah : null); B.air = lembar('air', AIR, T.sAir) || (B.air && B.air.t ? B.air : null); A.bentuk = {}; A.buah = {}; B.foto = {}; const namaLama = [A.label, B.label], nama = (mana, id, kunci, muat, jauh) => { const l = namaLama[mana][id]; (mana ? B : A).label[id] = G.minta(kunci + '@' + rapat.toFixed(2), muat, jauh) || (l && l.t ? l : null); }; A.label = {}; B.label = {};      // kanvasnya berganti kerapatan: nama yang lama dipakai sampai yang baru siap
    const i0 = Math.max(0, Math.floor((camR - w * LEBIH - TEPI) / JARAK)), i1 = Math.min(buah.length + KR.tunas - 1, Math.ceil((camR + w * (1 + LEBIH) - TEPI) / JARAK)), ajak = (mana, jenis, id, perlu, isi, jauh) => nama(mana, id, `ajak/${jenis}/${perlu}/${T.s}`, async () => () => tulisan(L, alas, ajakBuka(jenis, perlu), { ...isi, tekan: perlu === 'tangkap', pil: isi.pil || perlu === 'tangkap' }), jauh);
    for (let i = i0; i <= i1; i++) {
      const jauh = Math.max(0, Math.abs(letakPot(i) - camR - w / 2) / w - .5); if (i >= buah.length) { const { x, perlu } = sisa.buah[i - buah.length]; ajak(0, 'buah', x.id, perlu, { px: perlu === 'tangkap' ? jepit(T.s * .108, 12.5, 14.5) : jepit(T.s * .102, 12, 13.5), maks: T.s * 1.02 }, jauh + .02); continue; }
      const x = buah[i], b = bentukDari(x.id); A.bentuk[b] = lembar('tn-' + b, TANAMAN[b], T.s, jauh); A.buah[x.id] = foto('buah', x.id, T.s * .84, jauh + .01);
      nama(0, x.id, `nama/${x.id}/${T.s}`, async () => () => tulisan(L, alas, x.nama, { px: jepit(T.s * .108, 12, 14), maks: T.s * 1.02 }), jauh + .02);
    }
    for (const f of KA.ikan) { if (f.x + f.R + f.l < camA - T.w * LEBIH || f.x - f.R - f.l > camA + T.w * (1 + LEBIH)) continue; B.foto[f.id] = foto('ikan', f.id, f.l * (1 - .24 * f.d), Math.max(0, Math.abs(f.x - camA - T.w / 2) / T.w - .5) + .015); if (f.perlu) ajak(1, 'ikan', f.id, f.perlu, { px: T.hp ? 13.5 : 14.5, maks: f.perlu === 'tangkap' ? 999 : 130, pil: true }, .02); }
    if (KA.tunjuk) { const x = ikan.find(f => f.id === KA.tunjuk); if (x) nama(1, x.id, 'sebut/' + x.id, async () => () => tulisan(L, alas, x.nama, { px: 14, maks: 999, pil: true })); }
  };

  /* ---------- jam dan lukisan ---------- */
  const tuju = { rumah: null, air: null }, laju = { rumah: 0, air: 0 }; let jam = 40 + Math.random() * 300, lalu = 0, sentuhan = 0, ramai = 0, lajuGeser = 0, camLalu = 0, rapat = 1, tajam = 1, mutu = 1, lambat = 0, hitung = 0, rafLalu = 0, perlu = false;
  const ukurKanvas = () => { const batasPx = T.hp ? 1.3e6 : 2.0e6, maks = Math.min(window.devicePixelRatio || 1, Math.sqrt(batasPx / (T.w * T.h))); rapat = Math.max(Math.min(maks, T.hp ? 1 : .75), maks * mutu); tajam = maks * 1.04; L.ukur(T.w, T.h, rapat); };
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
    if (!ruang.classList.contains('hidup') && A.rumah && B.air) { ruang.classList.add('hidup'); penuhi(); }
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
  const bangun = (lama = 260) => { const now = performance.now(); sentuhan = now; perlu = true; ramai = Math.max(ramai, now + lama); if (!raf && !mati && !document.hidden) { if (now - rafLalu > 200) { rafLalu = now; lalu = lalu && now - lalu < 100 ? lalu : now - 16; } raf = requestAnimationFrame(putar); } };

  /* ---------- sentuhan ---------- */
  /** Satu perhentian Tab per ruang; panah kiri dan kanan berpindah di dalamnya. */
  const pilih = b => { $$('[tabindex="0"]', b.closest('.kl-isi')).forEach(q => { q.tabIndex = -1; }); b.tabIndex = 0; };
  const tunjuk = (jenis, nilai) => { if (jenis === 'buah') { if (KR.tunjuk !== nilai) { KR.tunjuk = nilai; bangun(); } } else if (KA.tunjuk !== nilai) { KA.tunjuk = nilai; gulir.air.style.cursor = nilai ? 'pointer' : ''; bangun(); } };
  const sentuh = new AbortController(), di = { signal: sentuh.signal };
  ruang.addEventListener('focusin', e => { const b = e.target.closest('.kl-isi [data-i]'); if (!b || !b.matches(':focus-visible')) return; const i = +b.dataset.i, jenis = wadah.rumah.contains(b) ? 'buah' : 'ikan'; tunjuk(jenis, jenis === 'buah' ? i : KA.ikan[i].id); lihat(jenis, i); }, di);
  ruang.addEventListener('focusout', () => { tunjuk('buah', -1); tunjuk('ikan', null); }, di);
  ruang.addEventListener('keydown', e => {
    const b = e.target.closest('.kl-isi [data-i]'); if (!b) return; const isi = isiRuang(b.closest('.kl-isi')), i = +b.dataset.i, ke = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: isi.length - 1 }[e.key]; if (ke === undefined) return;
    e.preventDefault(); const t = isi[jepit(ke, 0, isi.length - 1)]; pilih(t); t.focus({ preventScroll: true });
  }, di);
  let seret = null, baruDiseret = 0;
  for (const [nama, g] of Object.entries(gulir)) {
    g.addEventListener('scroll', () => bangun(), { passive: true });
    g.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; if (seret) return; const r = ruang.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (nama === 'rumah') tunjuk('buah', potDi(T, g.scrollLeft / T.s, buah.length + KR.tunas, x, y)); else tunjuk('ikan', ikanDi(T, g.scrollLeft, KA, x, y)); if (now() - sentuhan > 500) bangun(0); }, { passive: true });
    g.addEventListener('pointerleave', () => { if (!seret) { tunjuk('buah', -1); tunjuk('ikan', null); } });
    g.addEventListener('pointerdown', e => {
      laju[nama] = 0; tuju[nama] = null; bangun(); if (e.pointerType !== 'mouse' || e.button) return; seret = { nama, x: e.clientX, awal: g.scrollLeft, t: now(), lx: e.clientX, v: 0, jauh: 0 };
    });
    g.addEventListener('wheel', e => { if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; const maks = g.scrollWidth - g.clientWidth; if (maks < 2 || document.documentElement.scrollHeight > innerHeight + 2) return; e.preventDefault(); laju[nama] = 0; tuju[nama] = jepit((tuju[nama] === null ? g.scrollLeft : tuju[nama]) + e.deltaY * (e.deltaMode ? 32 : 1.15), 0, maks); bangun(); }, { passive: false });
    g.addEventListener('click', e => {
      if (now() - baruDiseret < 60) { e.preventDefault(); return; } const b = e.target.closest('[data-jenis][data-i]'); if (b) { pilih(b); kartu.buka(b.dataset.jenis, +b.dataset.i); return; }
      if (nama !== 'air' || e.target.closest('a')) return; const r = ruang.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, id = ikanDi(T, g.scrollLeft, KA, x, y);
      if (id) { const q = tamu.find(q => q.id === id); if (q) location.hash = jalanBuka('ikan', q.perlu); else kartu.buka('ikan', ikan.findIndex(f => f.id === id)); return; } if (!diam) { KA.riak.push({ x: x + g.scrollLeft, y, t: jam }); kejutkan(T, KA, x, y); bangun(900); }
    });
  }
  const now = () => performance.now();
  const seretG = e => { if (!seret) return; const g = gulir[seret.nama], d = e.clientX - seret.x, t = now(), dt = Math.max(1, t - seret.t); seret.jauh = Math.max(seret.jauh, Math.abs(d)); if (seret.jauh > 4) { ruang.classList.add('diseret'); g.scrollLeft = seret.awal - d; seret.v += ((e.clientX - seret.lx) / dt - seret.v) * Math.min(1, dt / 40); } seret.lx = e.clientX; seret.t = t; bangun(); };
  const seretU = () => { if (!seret) return; if (seret.jauh > 4) { baruDiseret = now(); if (!diam && now() - seret.t < 60) laju[seret.nama] = jepit(seret.v, -3, 3); } seret = null; ruang.classList.remove('diseret'); bangun(); };
  addEventListener('pointermove', seretG, { passive: true }); addEventListener('pointerup', seretU); addEventListener('pointercancel', seretU);
  $$('button', pilMeja).forEach(b => b.onclick = () => geserKe('rumah', jepit(meja + +b.dataset.langkah, 0, banyakMeja() - 1) / Math.max(1, banyakMeja() - 1) * jalanRumah()));
  $$('button', pil).forEach(b => b.onclick = () => { const w = KA.wilayah[jepit(wil + +b.dataset.langkah, 0, KA.wilayah.length - 1)]; geserKe('air', geserUntuk((w.x0 + w.x1) / 2, jalanAir(), T.w)); });

  /* ---------- Ngunguk & Cegu di papannya ---------- */
  const berdiri = cara => {
    if (mati || !ruang.isConnected || document.documentElement.classList.contains('lompat-pulau')) return;
    const r = ruang.getBoundingClientRect(), y = r.top + scrollY + T.yDek + 9 + KAKI * T.boneka, B1 = BERDIRI[T.hp ? 'hp' : 'lebar'], titik = w => ({ x: r.left + scrollX + B1[w] * T.w, y });
    hinggap({ ngunguk: titik('ngunguk'), cegu: titik('cegu'), lebar: T.boneka, kunci: 'koleksi' }, { cara });
  };

  /* ---------- mulai ---------- */
  susun();
  G = new Gudang(L, () => bangun(diam ? 0 : 700));      // cukup lama untuk tumbuhnya, juga kalau kartunya sedang terbuka dan adegannya berhenti
  ukurKanvas(); A.percik = B.percik = percik(L); if (emas.buah || emas.ikan || siap('buah') || siap('ikan')) { const C = cahaya(84); A.cahaya = B.cahaya = { aura: L.tekstur(C.aura), sinar: L.tekstur(C.sinar) }; } kanvas.segar = kosong => { if (mati || L.mati) return; const r = KR, a = KA; if (kosong) { KR = { ...r, buah: [], tunas: 0 }; KA = { ...a, urut: [], hiasan: [] }; } lukis(performance.now()); KR = r; KA = a; };      // untuk scripts/dunia/kabut.cjs: ruangannya saja, tanpa isinya
  kanvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!mati) tanpaKaca(); });      // js/jaga.js memuat ulang aplikasinya; sampai saat itu, atau kalau itu sudah terlalu sering, raknya yang tampil
  // yang pertama tampak: yang menunggu ditangkap, kalau ada; kalau tidak, yang terakhir terbuka, dengan yang berikutnya di sampingnya
  const potret = [ikan.length, buah.length, siap('ikan'), siap('buah')].join('/');
  if (ingat.n === potret && ingat.rumah !== null) { gulir.rumah.scrollLeft = ingat.rumah * T.s; gulir.air.scrollLeft = ingat.air * Math.max(0, KA.panjang - T.w); }
  else { gulir.rumah.scrollLeft = letakPot(buah.length - (siap('buah') ? 0 : 1)) * T.s - T.w * (siap('buah') ? .60 : T.hp && sisa.buah.length ? .40 : .58); const f = KA.ikan[ikan.length - (siap('ikan') ? 0 : 1)]; if (f) gulir.air.scrollLeft = f.x - T.w * .5; }
  camLalu = gulir.rumah.scrollLeft; if (fokus) lihat(fokus.jenis, fokus.i, false); tepi(); bangun(1200); berdiri(awal ? 'diam' : 'terbang');

  const ukur = () => { if (mati) return; susun(); ukurKanvas(); bangun(400); berdiri('geser'); };
  const mendarat = () => { berdiri('geser'); bangun(400); }, tampak = () => { if (!document.hidden) { lalu = 0; bangun(); } };
  addEventListener('fromodyssey:mendarat', mendarat); document.addEventListener('visibilitychange', tampak); const amati = new ResizeObserver(() => { const w = ruang.clientWidth, h = ruang.clientHeight; if (w && (w !== T.w || Math.max(T.hp ? 600 : 580, h) !== T.h)) ukur(); }); amati.observe(ruang);
  const tema = new MutationObserver(() => bangun()); tema.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  return {
    /** Sesudah kartunya ditutup: yang tadi dibaca ada di tengah, dan papan ketik melanjutkan dari situ. */
    tunjukkan(jenis, i) { lihat(jenis, i); const b = $(`[data-jenis="${jenis}"][data-i="${i}"]`, panggung); if (b) { pilih(b); b.focus({ preventScroll: true }); } bangun(600); },
    destroy() {
      ingat.rumah = gulir.rumah.scrollLeft / T.s; ingat.air = KA.panjang > T.w ? gulir.air.scrollLeft / (KA.panjang - T.w) : 0; ingat.n = potret;
      mati = true; cancelAnimationFrame(raf); removeEventListener('pointermove', seretG); removeEventListener('pointerup', seretU); removeEventListener('pointercancel', seretU); removeEventListener('fromodyssey:mendarat', mendarat); document.removeEventListener('visibilitychange', tampak); amati.disconnect(); tema.disconnect(); sentuh.abort();
      G.tutup = true; ruang.classList.remove('hidup', 'diseret'); kanvas.remove(); L.hancur(); alas.width = alas.height = 1; berkas.clear();
    },
  };
}
