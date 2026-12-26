// Halaman depan (#/depan, sejak 1.24): Mata Jitu, dengan Ngunguk & Cegu bermain di sekitar air terjunnya. Sejak 1.32 inilah pusat aplikasinya:
//   ketuk sekali     yang diketuk melonjak dan bertingkah
//   seret            ia terbawa jari; dilepas cepat = dilempar, memantul di dalam kotak layar, lalu pulang sendiri (js/mata-jitu/ulah.js)
//   ketuk dua kali   keduanya berkumpul di rakit dan bertanya; lima kapsul mengitari mereka: Main, Belajar, Kerja, Ngobrol, Koleksi
// Main = bertanya lagi: petik buah (js/mata-jitu/tangkap.js) atau tangkap ikan (js/mata-jitu/tangkap-ikan.js), keduanya di sini juga · Belajar dan Kerja = mereka melompat ke pulau itu (js/pintu.js) · Koleksi = ruang bibit dan akuarium, juga dilompati (js/ruang-koleksi.js) · Ngobrol = kotak obrolan yang melayang di atas air terjun (js/obrol.js).
// Alamat #/depan/buah dan #/depan/ikan langsung membuka permainannya (dari Koleksi dan dari kartu "Pelajaran selesai"); #/depan/coba-buah dan #/depan/coba-ikan sama, tetapi hanya mencoba: tidak ada yang disimpan.
// Papan ketik: Tab ke salah satu dari mereka lalu Enter membuka kapsulnya; Esc menutup. Tanpa WebGL: kapsulnya langsung tampil di atas gambar diam.
// Dunianya milik js/latar.js, karena tetap mengalir di belakang halaman lain.
import { latar, aset } from './latar.js';
import { S, save, serukan, toast } from './util.js';
import { kurangiGerak } from './badan.js';
import { siapkan } from './pindah.js';
import { bukakan, dariMana } from './pintu.js';
import { TEMUAN } from './duet.js';
import { units } from './tema.js';
import { DAFTAR, terbuka, menunggu, terbaru, dapat, peluangBaru, muatGambar } from './koleksi.js';
import { siapkanKoleksi } from './ruang-koleksi.js';
import { sapa } from './sapaan.js';
import { Rig } from '../lib/ngunguk-cegu/rig.js';
import { alam } from './mata-jitu/alam.js';

const GIR = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.9 1.9M16.6 16.6l1.9 1.9M18.5 5.5l-1.9 1.9M7.4 16.6l-1.9 1.9"/><circle cx="12" cy="12" r="6.6"/></svg>';
const SUARA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.6h3.2L12 5.6v12.8l-4.8-4H4z"/><path class="dp-ada" d="M15.4 9.2a4 4 0 0 1 0 5.6M17.9 6.7a7.5 7.5 0 0 1 0 10.6"/><path class="dp-tiada" d="M15.6 9.6l4.8 4.8M20.4 9.6l-4.8 4.8"/></svg>';
const catatanBuah = () => { const beres = S().lessons || {}, u = units().filter(x => TEMUAN[x.id] && x.lessons.every(l => beres[l.id] && beres[l.id].done)), x = u[Math.floor(Math.random() * u.length)]; return x ? { id: x.id, teks: TEMUAN[x.id].catatan } : null; };
const ikon = n => new URL(`../assets/dunia/ikon/${n}.webp`, import.meta.url).href;
const jepit = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), acak = a => a[Math.floor(Math.random() * a.length)];

/** Lima pilihan di halaman depan, urut searah jarum jam dari kiri atas. Menambah permainan atau ruang: tambah satu baris di sini dan satu `case` di pilih(). */
export const KAPSUL = [
  { ke: 'main', nama: 'Main', ikon: 'main', ket: 'Main: petik buah atau tangkap ikan bersama Ngunguk dan Cegu' },
  { ke: 'belajar', nama: 'Belajar', ikon: 'belajar', ket: 'Belajar: kepulauan antropologi' },
  { ke: 'kerja', nama: 'Kerja', ikon: 'kemah', ket: 'Kerja: peluang, peta, baca, dan berkas' },
  { ke: 'ngobrol', nama: 'Ngobrol', ikon: 'ngobrol', ket: 'Ngobrol dengan Ngunguk dan Cegu' },
  { ke: 'koleksi', nama: 'Koleksi', ikon: 'koleksi', ket: 'Koleksi: ruang bibit dan akuarium' },
];
/** Sesudah Main ditekan (1.34): mau main apa? */
export const MAINAN = [
  { ke: 'buah', nama: 'Petik buah', ikon: 'buah', ket: 'Petik buah: Ngunguk melompat, Cegu menangkap' },
  { ke: 'ikan', nama: 'Tangkap ikan', ikon: 'ikan', ket: 'Tangkap ikan: cari yang sama dengan gambarnya' },
  { ke: 'balik', nama: 'Kembali', ikon: 'air', ket: 'Kembali ke pilihan sebelumnya' },
];
const TANYA_MAIN = ['Petik buah atau tangkap ikan?', 'Ke pohon atau ke sungai, Kak?'];
/** Ada yang menunggu ditangkap? Kapsulnya bercahaya di belakang gambarnya: Main, lalu permainannya. */
const adaBaru = ke => (ke === 'main' ? ['buah', 'ikan'] : ke === 'buah' || ke === 'ikan' ? [ke] : []).some(j => menunggu(j, S()).length);
const kapsulHTML = d => d.map(k => [k, adaBaru(k.ke)]).map(([k, baru]) => `<button type="button" class="dp-kapsul${baru ? ' ada-baru' : ''}" data-ke="${k.ke}" title="${k.ket}" aria-label="${k.ket}${baru ? '. Ada yang baru menunggu ditangkap' : ''}"><img src="${ikon(k.ikon)}" alt="" width="96" height="96" draggable="false"><b>${k.nama}</b></button>`).join('');
const TANYA = ['Mau ngapain kita, Kak?', 'Hari ini ke mana, Kak?', 'Kita mau apa dulu?', 'Pilih satu, Kak!'];
// seruan pendek di atas kepala mereka (bukan gelembung; hilang sendiri). Suaranya sama dengan saat mereka diseret di halaman lain (js/asisten.js).
const SERU = {
  ngunguk: { ketuk: ['Hihi!', 'Apa, Kak?', 'Geli!', 'Lagi, lagi!', 'Wek!'], angkat: ['Eh eh!', 'Hihi!', 'Diangkat!'], lempar: ['Wiiii!', 'Yuhuuu!', 'Aku terbang!'], pantul: ['Boing!', 'Duk!', 'Wkwk!'], duduk: ['Lagi, Kak!', 'Pusing, hehe.', 'Mendarat!'], taruh: ['Di sini?', 'Oke!', 'Hup!'] },
  cegu: { ketuk: ['Hm?', 'Oyi.', 'Ya?', 'Empuk, kan.', 'Cegu di sini.'], angkat: ['Oh. Naik.', 'Pelan, ya.', 'Hm?'], lempar: ['Waaa.', 'Oyi...', 'Terbang.'], pantul: ['Buk.', 'Empuk.', 'Puk.'], duduk: ['Sampai juga.', 'Cegu utuh.', 'Oyi, seru juga.'], taruh: ['Di sini saja.', 'Baik.', 'Puk.'] },
};
const PELUANG = { ketuk: .75, angkat: 1, lempar: 1, pantul: .5, duduk: .7, taruh: .5 };
const DUA_KALI = 380, GESER = 9, PUTARAN = 46;      // ms di antara dua ketukan; px sebelum ketukan menjadi seretan; detik untuk satu putaran kapsul

export function mountDepan(app, awal = '') {
  const el = document.createElement('div'); el.className = 'depan'; let hidup = true, ulah = null, main = null, obrolan = null, lirikT = 0, jari = null;
  const halus = matchMedia('(hover: hover) and (pointer: fine)').matches, AJAK = [`${halus ? 'Klik' : 'Ketuk'} dua kali Ngunguk atau Cegu`, 'Mereka bisa diseret dan dilempar'];
  el.innerHTML = `<h1 class="dp-nama">fromodyssey</h1>
    <a class="dp-setelan" href="#/settings" aria-label="Setelan" title="Setelan">${GIR}</a>
    <button type="button" class="dp-suara" aria-pressed="false" aria-label="Suara air terjun dan rimba" title="Suara air terjun dan rimba">${SUARA}</button>
    ${['cegu', 'ngunguk'].map(w => `<button type="button" class="dp-sentuh" data-w="${w}" aria-label="${w === 'cegu' ? 'Kakak Cegu' : 'Dedek Ngunguk'}. Ketuk dua kali, atau tekan Enter, untuk memilih mau ke mana. Bisa juga diseret."></button><span class="dp-seru" data-w="${w}" aria-hidden="true"><span class="as-seru"></span></span>`).join('')}
    <p class="dp-kabar" role="status"></p>
    <p class="dp-ajak">${AJAK[0]}</p>
    <div class="dp-menu" role="group" aria-label="Mau ke mana?" hidden>${kapsulHTML(KAPSUL)}</div>`;
  app.append(el); document.body.classList.add('di-depan');
  const $ = s => el.querySelector(s), menu = $('.dp-menu'), kabar = $('.dp-kabar'), ajak = $('.dp-ajak'), ambil = s => Object.fromEntries([...el.querySelectorAll(s)].map(b => [b.dataset.w, b]));
  const tombol = ambil('.dp-sentuh'), seruan = ambil('.dp-seru'), tenang = kurangiGerak(); let kapsul = [...menu.children];

  /* ---------- dunia dan tingkah mereka ---------- */
  const isi = dt => { if (!ulah) return null; if (alam.jalan) alam.atur(latar.dunia ? latar.dunia.dekat : 0); const q = ulah.maju(dt); letakkan(); kitari(dt); if (obrolan) obrolan.bingkai(dt); if (main && main.bingkai && main.ikut) main.bingkai(dt); return q; };
  // tombol sentuh dan seruan mengikuti badan mereka; di layar sempit sasarannya tetap paling kecil 64 px
  function letakkan() {
    for (const w in tombol) {
      const p = ulah.diLayar(w); if (!p) continue; const t = Math.max(64, p.tinggi * 1.15), l = Math.max(64, p.tinggi * (w === 'cegu' ? .95 : 1.05));
      tombol[w].style.cssText = `width:${l.toFixed(0)}px;height:${t.toFixed(0)}px;transform:translate(${(p.x - l / 2).toFixed(1)}px,${(p.y - t * .94).toFixed(1)}px)`; seruan[w].style.transform = `translate(${p.x.toFixed(1)}px,${(p.y - p.tinggi * 1.02).toFixed(1)}px)`;
    }
  }
  latar.depan(isi); siapkan();
  // hari istimewa: Ngunguk & Cegu menyapa dulu selagi air terjunnya dimuat (js/sapaan.js). Kalau dunianya sudah siap (kembali dari halaman lain), tidak ada yang ditunggu.
  const langsung = /^(coba-)?(buah|ikan)$/.exec(awal), sapaan = latar.dunia || awal ? null : sapa(el, { tenang });
  latar.nyalakan(p => { if (!hidup) return; if (sapaan) sapaan.kemajuan(p); kabar.textContent = p < 1 ? `Menuju Mata Jitu ${Math.round(p * 100)}%` : ''; }).then(async d => {
    kabar.textContent = ''; if (!hidup) return; if (!d) { if (sapaan) await sapaan.siap(); if (hidup) tanpaBoneka(); return; }
    const { Ulah } = await import('./mata-jitu/ulah.js'); if (!hidup) return;
    ulah = new Ulah(d, { ngunguk: new Rig('ngunguk', { reducedMotion: tenang }), cegu: new Rig('cegu', { reducedMotion: tenang }) }, { reduksi: tenang }); api.ulah = ulah; ulah.padaKabar = (w, apa, kuat) => { if (apa === 'pantul' || apa === 'duduk') riakBadan(w, kuat); seru(w, apa, kuat); }; lebar(); d.mode('beranda'); d.turunKe = 0; latar.depan(isi);
    d.padaPercik = (kuat, x, y, z) => { if (main || !alam.jalan) return; const p = d.proyeksi([x, y, z]); alam.cebur(kuat, p ? geserBunyi(p.x) : 0); };      // di dalam permainan, permainannya sendiri yang berbunyi
    // datang melompat dari Belajar atau Kerja (js/pintu.js): mereka keluar dulu lewat atas layar, baru tercebur di sini dari sisi itu
    const dari = dariMana();
    if (sapaan) {      // air terjunnya menunggu di belakang: beberapa gambar pertama saja, lalu diam supaya sapaannya tetap mulus
      ulah.sembunyi.add('ngunguk'); ulah.sembunyi.add('cegu'); const diam = setTimeout(() => { if (hidup && !main) latar.isi = 'luar'; }, 500);
      await sapaan.siap(); clearTimeout(diam); if (!hidup) return; if (!ulah) return; latar.depan(isi);
    }
    const tiba = () => { if (!hidup) return; ulah.datang(dari); el.classList.add('siap'); if (langsung) (langsung[2] === 'buah' ? tangkapBuah : tangkapIkan)(!!langsung[1]); else if (!menu.hidden || obrolan) ulah.kumpul(obrolan ? dekatObrol() : dekatMenu()); };
    if (dari && !sapaan) { d.dekatKe = d.dekat = 0; ulah.sembunyi.add('ngunguk'); ulah.sembunyi.add('cegu'); setTimeout(tiba, 430); } else tiba();      // kameranya sudah di tempat sebelum air terjunnya tampak
  });
  const lebar = () => { if (ulah) { ulah.lebar = Math.max(.26, Math.min(.62, innerWidth / innerHeight * 1.05 - .1)); } ukurKapsul(); if (ulah) ulah.kotak = { l: 4, t: 4, r: innerWidth - 4, b: Math.min(innerHeight - 8, lantai + 15) }; };      // lantai kotaknya = bibir atas ajakan di bawah: mereka mendarat di situ, tidak pernah jatuh keluar layar
  // tanpa dunia 3D tidak ada permainan: kapsul Main dilepas, sisanya langsung tampil
  const tanpaBoneka = () => { el.classList.add('tanpa-boneka'); const m = menu.querySelector('[data-ke=main]'); if (m) { m.remove(); kapsul = [...menu.children]; } buka(); if (langsung) toast('Permainannya belum bisa dibuka di perangkat ini'); }, hilang = () => { ulah = null; api.ulah = null; if (main) tutupMain(); tanpaBoneka(); };
  addEventListener('resize', lebar); addEventListener('fromodyssey:latar-hilang', hilang);

  /* ---------- seruan dan ajakan ---------- */
  const seruLalu = {};
  function seru(w, apa, kuat = 1) {
    const t = performance.now(), d = SERU[w][apa]; if (!d || main || (apa === 'lempar' && kuat < 1.1) || Math.random() > PELUANG[apa] || t - (seruLalu[w] || 0) < (apa === 'angkat' ? 0 : 650)) return;
    seruLalu[w] = t; serukan(seruan[w].firstChild, acak(d));
  }
  // membentur tepi kotak atau mendarat: lukisan cahaya di belakangnya ikut beriak
  const riakBadan = (w, kuat) => { const p = ulah && ulah.diLayar(w), d = latar.dunia; if (p && d) d.sentuhLangit(p.x, p.y - p.tinggi * .5, jepit(.35 + kuat * .5, .4, 1)); };
  let ajakKe = 0; const gantiAjak = setInterval(() => { if (menu.hidden && !main && !obrolan && ulah) { ajakKe = (ajakKe + 1) % AJAK.length; ajak.textContent = AJAK[ajakKe]; } }, 7000);

  /* ---------- menyentuh mereka: ketuk = melonjak, ketuk dua kali = bertanya, seret = dibawa, dilepas cepat = dilempar ---------- */
  let pegang = null, ketukLalu = 0, turunLalu = -1e9, telanKlik = 0;
  for (const w in tombol) {
    const b = tombol[w];
    b.addEventListener('pointerdown', e => { turunLalu = performance.now(); if (e.button || pegang || !ulah || main) return; pegang = { w, id: e.pointerId, x: e.clientX, y: e.clientY, seret: false, jejak: [] }; try { b.setPointerCapture(e.pointerId); } catch (_) {} });
    b.addEventListener('pointermove', e => {
      const p = pegang; if (!p || p.id !== e.pointerId || p.w !== w || !ulah) return;
      if (!p.seret) { if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < GESER || !ulah.angkat(w, p.x, p.y)) return; p.seret = true; tutup(); el.classList.add('membawa'); }
      ulah.bawa(w, e.clientX, e.clientY); p.jejak.push([performance.now(), e.clientX, e.clientY]); if (p.jejak.length > 12) p.jejak.shift();
    });
    const naik = (e, batal) => {
      const p = pegang; if (!p || p.id !== e.pointerId || p.w !== w) return; pegang = null; const t = performance.now();
      if (p.seret) {      // kecepatan jari selama 90 ms terakhir menentukan lemparannya
        el.classList.remove('membawa'); telanKlik = t + 450; const a = p.jejak.filter(k => t - k[0] < 90), q0 = a[0], q1 = a[a.length - 1], dt = q0 && q1 ? (q1[0] - q0[0]) / 1000 : 0, lempar = !batal && dt > .008;
        if (ulah) ulah.lepas(w, lempar ? (q1[1] - q0[1]) / dt : 0, lempar ? (q1[2] - q0[2]) / dt : 0); return;
      }
      if (batal || !ulah) return;
      if (t - ketukLalu < DUA_KALI) { ketukLalu = 0; buka(); } else { ketukLalu = t; ulah.ketuk(w); }
    };
    b.addEventListener('pointerup', e => naik(e)); b.addEventListener('pointercancel', e => naik(e, true)); b.addEventListener('lostpointercapture', e => naik(e, true));
    // papan ketik dan pembaca layar tidak bisa mengetuk dua kali: satu kali menekan langsung membuka pilihannya
    b.addEventListener('click', e => { const t = performance.now(); if (t > telanKlik && (e.detail === 0 || t - turunLalu > 1200)) buka(true); });
    b.addEventListener('contextmenu', e => e.preventDefault());
  }

  /* ---------- kapsul yang mengitari mereka ---------- */
  let sudut = 0, laju = 1, muncul = 0, jam = 0, sendiri = 0, lalu = 0, ukuran = [], lantai = 0, bukaPada = 0;
  const dekatMenu = () => innerWidth < 700 ? .5 : .62, dekatObrol = () => innerWidth < 700 ? .3 : .5;
  /** Ganti isi kapsulnya: pilihan utama, atau sesudah Main: buah atau ikan. */
  function isiMenu(daftar, tanya, fokus) {
    menu.innerHTML = kapsulHTML(daftar); kapsul = [...menu.children]; ukuran = []; sudut = daftar.length === 3 ? Math.PI / 6 : 0; muncul = 0; bukaPada = performance.now(); ukurKapsul(); kitari(0);
    if (tanya) { ajak.textContent = tanya; if (ulah) ulah.R.ngunguk.say(tanya); } if (fokus) kapsul[0].focus({ preventScroll: true });
  }
  function ukurKapsul() { ukuran = kapsul.map(k => ({ w: k.offsetWidth || 124, h: k.offsetHeight || 50 })); const r = ajak.getBoundingClientRect(); lantai = r.height ? r.top - 12 : innerHeight - 84; }      // kapsulnya tidak pernah menutupi pertanyaan di bawah
  /** Letakkan kapsul-kapsulnya di lintasan lonjong di sekeliling mereka (atau di tengah layar kalau bonekanya tidak ada). */
  function kitari(dt) {
    if (menu.hidden) return; if (!ukuran.length || !ukuran[0].w) ukurKapsul();
    const W = innerWidth, H = innerHeight, c = ulah && ulah.diLayar('cegu'), n = ulah && ulah.diLayar('ngunguk'), kw = Math.max(...ukuran.map(u => u.w)), kh = ukuran[0].h;
    let cx = W / 2, cy = H * .47, lb = Math.min(190, W * .4), tg = Math.min(250, H * .3);
    if (c && n) { const atas = Math.min(c.y - c.tinggi, n.y - n.tinggi), bawah = Math.max(c.y, n.y); cx = c.x; cy = (atas + bawah) / 2; tg = bawah - atas; lb = c.tinggi * .86; }
    const atasLayar = 64, bawahLayar = lantai || H - 84, rx = Math.max(kw * .5, Math.min(lb / 2 + kw / 2 + 14, W / 2 - kw / 2 - 8)), ry = Math.max(kh, Math.min(tg / 2 + kh / 2 + 22, (bawahLayar - atasLayar - kh) / 2));
    cx = jepit(cx, rx + kw / 2 + 8, Math.max(rx + kw / 2 + 8, W - rx - kw / 2 - 8)); cy = jepit(cy, atasLayar + ry + kh / 2, Math.max(atasLayar + ry + kh / 2, bawahLayar - ry - kh / 2));
    const diam = tenang || menu.matches(':hover') || menu.contains(document.activeElement) && document.activeElement.matches(':focus-visible'); laju += ((diam ? 0 : 1) - laju) * (1 - Math.exp(-dt * 7));
    jam += dt; sudut += dt * laju * Math.PI * 2 / PUTARAN; muncul = Math.min(2, muncul + dt);
    kapsul.forEach((k, i) => {
      const f = sudut + (i - (kapsul.length - 1) / 2) * Math.PI * 2 / kapsul.length, cs = Math.cos(f), sn = Math.sin(f), m = tenang ? 1 : jepit((muncul - i * .07) / .36), e = 1 + 2.2 * (m - 1) ** 3 + 1.2 * (m - 1) ** 2;      // membal sedikit saat muncul
      const x = cx + rx * Math.sign(cs) * Math.abs(cs) ** .62 * e, y = cy + ry * Math.sign(sn) * Math.abs(sn) ** .62 * e + (tenang ? 0 : Math.sin(jam * 1.4 + i * 1.7) * 3), u = ukuran[i];
      k.style.transform = `translate(${(x - u.w / 2).toFixed(1)}px,${(y - u.h / 2).toFixed(1)}px) scale(${(.6 + .4 * e).toFixed(3)})`; k.style.opacity = jepit(m * 2.6).toFixed(2); k.style.pointerEvents = m > .6 ? '' : 'none';      // selagi masih muncul dari tengah, kapsulnya belum bisa ditekan (ketukan kedua jatuh persis di situ)
    });
  }
  // tanpa dunia 3D tidak ada yang memanggil isi(): kapsulnya diputar sendiri
  function putarSendiri(now) { sendiri = 0; if (!hidup || ulah || menu.hidden) return; kitari(Math.min(.05, (now - lalu) / 1000)); lalu = now; sendiri = requestAnimationFrame(putarSendiri); }
  const buka = fokus => {
    if (!menu.hidden || main || obrolan || el.classList.contains('berangkat')) return; if (!menu.querySelector('[data-ke=belajar]') || ulah && adaBaru('main') !== !!menu.querySelector('.ada-baru')) isiMenu(KAPSUL); menu.hidden = false; el.classList.add('memilih'); sudut = 0; muncul = 0; laju = 1; bukaPada = performance.now(); ukurKapsul(); kitari(0);
    if (ulah) { ulah.kumpul(dekatMenu()); const t = acak(TANYA); ajak.textContent = t; ulah.R.ngunguk.say(t); } else { ajak.textContent = 'Mau ke mana?'; if (!sendiri) { lalu = performance.now(); sendiri = requestAnimationFrame(putarSendiri); } }
    if (fokus) kapsul[0].focus({ preventScroll: true });
  };
  const tutup = () => { if (menu.hidden || el.classList.contains('tanpa-boneka')) return; const f = menu.contains(document.activeElement); menu.hidden = true; el.classList.remove('memilih'); ajak.textContent = AJAK[ajakKe]; if (ulah && !obrolan) ulah.bubar(); if (f) tombol.cegu.focus({ preventScroll: true }); };
  menu.addEventListener('click', e => { const k = e.target.closest('[data-ke]'); if (k && (e.detail === 0 || performance.now() - bukaPada > 320)) pilih(k.dataset.ke, e.detail === 0); });
  function pilih(ke, fokus) {
    if (el.classList.contains('berangkat') || api.memuat) return;
    if (ke === 'main') return isiMenu(MAINAN, acak(TANYA_MAIN), fokus);
    if (ke === 'balik') return isiMenu(KAPSUL, acak(TANYA), fokus);
    if (ke === 'buah') return tangkapBuah();
    if (ke === 'ikan') return tangkapIkan();
    if (ke === 'ngobrol') return ngobrol();
    if (ke === 'koleksi') siapkanKoleksi(); el.classList.add('berangkat'); bukakan(ke, { ulah });
  }

  /* ---------- suara air terjun dan rimba (js/mata-jitu/alam.js, 1.38): diam sampai Berta menyalakannya; pilihannya diingat ---------- */
  const tSuara = $('.dp-suara'), mauSuara = () => (S().alam || {}).suara === 1, geserBunyi = x => jepit(x / innerWidth * 2 - 1, -1, 1) * .8;
  const pasangSuara = ya => { const jadi = ya ? alam.nyalakan() : (alam.matikan(), false); tSuara.setAttribute('aria-pressed', jadi ? 'true' : 'false'); return jadi; };
  // peramban hanya mengizinkan suara sesudah sentuhan: kalau kunjungan lalu suaranya menyala, sentuhan pertama di sini menyalakannya lagi
  const sentuhPertama = e => { if (e.target.closest && e.target.closest('.dp-suara')) return; lepasPertama(); if (hidup && mauSuara() && !document.hidden) pasangSuara(true); }, lepasPertama = () => { removeEventListener('pointerdown', sentuhPertama, true); removeEventListener('keydown', sentuhPertama, true); };
  if (mauSuara()) { tSuara.setAttribute('aria-pressed', 'true'); if (!pasangSuara(true) || alam.ctx.state !== 'running') { addEventListener('pointerdown', sentuhPertama, true); addEventListener('keydown', sentuhPertama, true); } }
  tSuara.addEventListener('click', () => { lepasPertama(); const jadi = pasangSuara(!alam.jalan); S().alam = { ...(S().alam || {}), suara: jadi ? 1 : 0 }; save(); });
  const tampak = () => { if (!mauSuara()) return; if (document.hidden) alam.matikan(); else if (hidup && alam.ctx) pasangSuara(true); };
  document.addEventListener('visibilitychange', tampak);

  /* ---------- menyentuh latarnya: riak di kolam dan di lukisan cahaya ---------- */
  let riakLalu = 0, riakDi = [0, 0];
  el.addEventListener('pointerdown', e => {
    jari = { x: e.clientX, y: e.clientY }; if (main || e.target.closest('button,a,.dp-menu,.dp-obrol')) return;
    const d = latar.dunia; if (d) { if (d.sentuh(e.clientX, e.clientY)) alam.tetes(geserBunyi(e.clientX)); d.sentuhLangit(e.clientX, e.clientY, 1); riakLalu = performance.now(); riakDi = [e.clientX, e.clientY]; } tutup();
  });
  const gerak = e => {
    if (main) return; const d = latar.dunia, t = performance.now(), jauh = Math.hypot(e.clientX - riakDi[0], e.clientY - riakDi[1]);
    if (d && !pegang && !obrolan && (jari ? t - riakLalu > 130 && jauh > 26 : e.pointerType === 'mouse' && t - riakLalu > 420 && jauh > 90)) { riakLalu = t; riakDi = [e.clientX, e.clientY]; d.sentuhLangit(e.clientX, e.clientY, jari ? .6 : .22); if (jari && d.sentuh(e.clientX, e.clientY)) alam.tetes(geserBunyi(e.clientX), .6); }      // jari yang menyapu meninggalkan jejak riak
    if (!ulah) return; const x = e.clientX / innerWidth * 2 - 1, y = e.clientY / innerHeight * 2 - 1; ulah.lirik = { x: x * .8, y: -y * .6, t: ulah.t };
    if ((pegang && pegang.seret) || obrolan) return;       // selama salah satu dipegang, atau selagi mengobrol, kameranya diam
    if (e.pointerType === 'mouse') latar.dunia?.tengok(x * .45, y * .4); else if (jari) { latar.dunia?.tengok(Math.max(-1, Math.min(1, (jari.x - e.clientX) / 150)), Math.max(-1, Math.min(1, (e.clientY - jari.y) / 200))); clearTimeout(lirikT); }
  }, lepas = () => { if (jari) { jari = null; clearTimeout(lirikT); lirikT = setTimeout(() => latar.dunia?.tengok(0, 0), 900); } }, papan = e => { if (e.key !== 'Escape') return; if (obrolan) tutupObrol(); else tutup(); };
  addEventListener('pointermove', gerak, { passive: true }); addEventListener('pointerup', lepas); addEventListener('pointercancel', lepas); addEventListener('keydown', papan);

  /* ---------- yang baru dari Koleksi, untuk kedua permainan (js/koleksi.js, js/mata-jitu/baru.js) ---------- */
  /** coba (#/depan/coba-buah, #/depan/coba-ikan): melihat-lihat saja. Yang belum terbuka pun datang, sering, dan tidak ada yang disimpan: siapa pun boleh mencoba tanpa mengambil kejutan Berta. */
  const yangBaru = async (jenis, coba) => {
    const dicoba = new Set(), antre = () => { if (!coba) return menunggu(jenis, S()); const milik = new Set(terbuka(jenis, S())); return DAFTAR[jenis].filter(x => !milik.has(x) && !dicoba.has(x.id)); };
    const berikut = async () => (await muatGambar(jenis, antre().slice(0, 1)))[0] || null, akhir = terbaru(jenis, S());
    return { emas: akhir && akhir.id, awal: await berikut(), berikut, peluang: coba ? () => .3 : peluangBaru, alamat: id => coba ? '#/koleksi' : `#/koleksi/${jenis}/${id}`, dapat(id) { if (coba) dicoba.add(id); else if (dapat(jenis, id, S())) save(); } };
  };
  /** Tidak ada satu pun gambarnya: jaringannya putus, dan permainannya belum pernah dibuka di perangkat ini. */
  const takJadi = () => { api.memuat = false; if (!hidup) return; toast('Permainannya butuh internet waktu dibuka pertama kali'); if (menu.hidden) ulah?.bubar(); };
  /* ---------- Main: Tangkap, Kak! (petik buah) ---------- */
  async function tangkapBuah(coba) {
    const d = latar.dunia; if (!d || !ulah || main || api.memuat) return; api.memuat = true; const kumpul = ulah.kumpul(); let m, isiPohon, koleksi;
    try { [m, isiPohon, koleksi] = await Promise.all([import('./mata-jitu/tangkap.js'), muatGambar('buah', terbuka('buah', S())), yangBaru('buah', coba === true), kumpul]); } catch (e) { console.warn('tangkap', e); return takJadi(); }
    if (!isiPohon.length) return takJadi(); api.memuat = false; if (!hidup) return; menu.hidden = true; el.classList.remove('memilih'); el.classList.add('bermain'); d.tengok(0, 0); d.dekatKe = 0; latar.isi = 'luar'; const R = ulah.R;
    main = m.tangkap.mount(el, {
      reduced: tenang, rig: w => R[w], aset, buah: isiPohon, koleksi, catatan: catatanBuah, emit() {}, close: tutupMain,
      save(k, v) { if (coba === true) return; S()[k] = { ...v }; save(); }, load: k => S()[k] || null,
      stage: () => ({ mode: (x, c) => d.mode(x, c), bingkai: o => d.bingkai(o), draw: (a, b) => d.draw(a, b), cipratan: (x, k) => d.cipratan(x, k), sentuh: (x, y) => d.sentuh(x, y), tengok: (x, y) => d.tengok(x, y), mutu(q) { d.maxDpr = 2 * Math.min(q, latar.mutu); d.pantulan = q > .5; }, dispose() {} }),
    });
    // suaranya mengikuti pilihannya yang terakhir (tombol suara ada di dalam permainan); pertama kali selalu tanpa suara
    main.aksi((S().tangkap || {}).suara === 1 ? 'mulai-suara' : 'mulai-diam');
  }
  /* ---------- Main: Tangkap Ikan ---------- */
  async function tangkapIkan(coba) {
    const d = latar.dunia; if (!d || !ulah || main || api.memuat) return; api.memuat = true; const kumpul = ulah.kumpul(innerWidth < 700 ? .12 : .5); let m, ikan, koleksi;
    try { [m, ikan, koleksi] = await Promise.all([import('./mata-jitu/tangkap-ikan.js'), muatGambar('ikan', terbuka('ikan', S())), yangBaru('ikan', coba === true), kumpul]); } catch (e) { console.warn('ikan', e); return takJadi(); }
    if (!ikan.length) return takJadi(); api.memuat = false; if (!hidup) return; menu.hidden = true; el.classList.remove('memilih'); el.classList.add('bermain'); d.tengok(0, 0);
    main = m.tangkapIkan.mount(el, { ikan, koleksi, ulah, dunia: d, reduced: tenang, suara: (S().tangkap || {}).suara === 1, close: tutupMain, load: () => S().tangkapIkan || null,
      save(o) { if (coba === true) return; const { suara, ...lain } = o; if (suara != null) S().tangkap = { ...(S().tangkap || {}), suara }; if (Object.keys(lain).length) S().tangkapIkan = { ...(S().tangkapIkan || {}), ...lain }; save(); } });
    main.ikut = true;      // digambar bersama dunianya, dari isi()
  }
  function tutupMain() { if (!main) return; const ikan = main.ikut; main.destroy(); main = null; el.classList.remove('bermain'); ajak.textContent = AJAK[ajakKe]; if (!hidup) return; if (ulah && ikan) ulah.bubar(); else if (ulah) { latar.dunia.mode('beranda'); ulah.datang(); } latar.depan(isi); }

  /* ---------- Ngobrol: kotak obrolan yang melayang ---------- */
  async function ngobrol() {
    if (obrolan || api.memuat) return; api.memuat = true; let m; try { m = await import('./obrol.js'); } catch (e) { console.warn('obrol', e); api.memuat = false; location.hash = '#/ngobrol'; return; }
    api.memuat = false; if (!hidup || obrolan) return; menu.hidden = true; el.classList.remove('memilih'); el.classList.add('mengobrol'); latar.dunia?.tengok(0, 0); if (ulah) ulah.kumpul(dekatObrol());
    obrolan = m.bukaObrolan(el, { ulah: () => ulah, dunia: () => latar.dunia, tutup: tutupObrol, main: tangkapBuah });
  }
  function tutupObrol() {
    if (!obrolan) return; obrolan.destroy(); obrolan = null; el.classList.remove('mengobrol'); ajak.textContent = AJAK[ajakKe]; const d = latar.dunia; if (d) d.turunKe = 0;
    lebar(); if (el.classList.contains('tanpa-boneka')) buka(); else { if (ulah) ulah.bubar(); tombol.cegu.focus({ preventScroll: true }); }
  }

  const api = {
    ulah: null, memuat: false, buka, tutup, pilih, get main() { return main; }, get obrolan() { return obrolan; },
    destroy() {
      hidup = false; if (sapaan) sapaan.destroy(); if (main) { main.destroy(); main = null; } if (obrolan) { obrolan.destroy(); obrolan = null; } clearInterval(gantiAjak); cancelAnimationFrame(sendiri);
      removeEventListener('resize', lebar); removeEventListener('fromodyssey:latar-hilang', hilang); removeEventListener('pointermove', gerak); removeEventListener('pointerup', lepas); removeEventListener('pointercancel', lepas); removeEventListener('keydown', papan); clearTimeout(lirikT);
      lepasPertama(); document.removeEventListener('visibilitychange', tampak); alam.matikan();
      const d = latar.dunia; if (d) { d.turunKe = 0; d.padaPercik = null; } document.body.classList.remove('di-depan'); latar.dalam(); el.remove();
    },
  };
  el.__depan = api; if (awal === 'ngobrol') ngobrol();      // pulang dari halaman Ngobrol yang lengkap: obrolannya terbuka lagi
  return api;
}
