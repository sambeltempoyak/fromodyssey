// Halaman depan (#/depan, sejak 1.24): Mata Jitu, dengan Ngunguk & Cegu bermain di sekitar air terjunnya.
// Ketuk salah satu dari mereka: keduanya berkumpul di rakit dan bertanya mau Main atau Kerja (atau menangkap buah dulu). Yang membukakan pintunya js/pintu.js.
// Dunianya milik js/latar.js, karena tetap mengalir di belakang halaman lain.
import { latar, aset } from './latar.js';
import { S, save } from './util.js';
import { kurangiGerak } from './badan.js';
import { siapkan } from './pindah.js';
import { bukakan } from './pintu.js';
import { TEMUAN } from './duet.js';
import { units } from './tema.js';
import { Rig } from '../lib/ngunguk-cegu/rig.js';

const GIR = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.9 1.9M16.6 16.6l1.9 1.9M18.5 5.5l-1.9 1.9M7.4 16.6l-1.9 1.9"/><circle cx="12" cy="12" r="6.6"/></svg>';
const catatanBuah = () => { const beres = S().lessons || {}, u = units().filter(x => TEMUAN[x.id] && x.lessons.every(l => beres[l.id] && beres[l.id].done)), x = u[Math.floor(Math.random() * u.length)]; return x ? { id: x.id, teks: TEMUAN[x.id].catatan } : null; };

export function mountDepan(app) {
  const el = document.createElement('div'); el.className = 'depan'; let hidup = true, ulah = null, main = null, lirikT = 0, jari = null;
  el.innerHTML = `<h1 class="dp-nama">fromodyssey</h1>
    <a class="dp-setelan" href="#/settings" aria-label="Setelan" title="Setelan">${GIR}</a>
    <button type="button" class="dp-sentuh" data-w="cegu" aria-label="Kakak Cegu. Ketuk untuk memilih Main atau Kerja"></button>
    <button type="button" class="dp-sentuh" data-w="ngunguk" aria-label="Dedek Ngunguk. Ketuk untuk memilih Main atau Kerja"></button>
    <p class="dp-kabar" role="status"></p>
    <p class="dp-ajak">Ketuk Ngunguk atau Cegu</p>
    <div class="dp-pilih" role="group" aria-label="Mau ke mana?" hidden>
      <button type="button" class="dp-ke" data-ke="main"><small>Ngunguk</small><b>Main, yuk!</b><span>Belajar dan Rimba</span></button>
      <button type="button" class="dp-ke" data-ke="kerja"><small>Cegu</small><b>Kerja dulu, ya.</b><span>Peluang, peta, baca, berkas</span></button>
      <p class="dp-buah"><span>atau tangkap buah dulu:</span><button type="button" data-buah="1">dengan suara</button><button type="button" data-buah="0">tanpa suara</button></p>
    </div>`;
  app.append(el); document.body.classList.add('di-depan');
  const $ = s => el.querySelector(s), pilihan = $('.dp-pilih'), kabar = $('.dp-kabar'), tombol = Object.fromEntries([...el.querySelectorAll('.dp-sentuh')].map(b => [b.dataset.w, b]));

  /* ---------- dunia dan tingkah mereka ---------- */
  const isi = dt => { if (!ulah) return null; const q = ulah.maju(dt); letakkan(); return q; };
  // tombol sentuh mengikuti badan mereka; di layar sempit sasarannya tetap paling kecil 64 px
  function letakkan() { for (const w in tombol) { const p = ulah.diLayar(w); if (!p) continue; const t = Math.max(64, p.tinggi * 1.15), l = Math.max(64, p.tinggi * (w === 'cegu' ? .95 : 1.05)); tombol[w].style.cssText = `width:${l.toFixed(0)}px;height:${t.toFixed(0)}px;transform:translate(${(p.x - l / 2).toFixed(1)}px,${(p.y - t * .94).toFixed(1)}px)`; } }
  latar.depan(isi); siapkan();
  latar.nyalakan(p => { if (hidup) kabar.textContent = p < 1 ? `Menuju Mata Jitu ${Math.round(p * 100)}%` : ''; }).then(async d => {
    kabar.textContent = ''; if (!hidup) return; if (!d) { el.classList.add('tanpa-boneka'); return; }
    const { Ulah } = await import('./mata-jitu/ulah.js'); if (!hidup) return; const reduksi = kurangiGerak();
    ulah = new Ulah(d, { ngunguk: new Rig('ngunguk', { reducedMotion: reduksi }), cegu: new Rig('cegu', { reducedMotion: reduksi }) }, { reduksi }); api.ulah = ulah; lebar(); d.mode('beranda'); ulah.datang(); latar.depan(isi); el.classList.add('siap'); if (!pilihan.hidden) ulah.kumpul();
  });
  const lebar = () => { if (ulah) ulah.lebar = Math.max(.26, Math.min(.62, innerWidth / innerHeight * 1.05 - .1)); }, hilang = () => { ulah = null; api.ulah = null; el.classList.add('tanpa-boneka'); if (main) tutupMain(); };
  addEventListener('resize', lebar); addEventListener('fromodyssey:latar-hilang', hilang);

  /* ---------- pilihan ---------- */
  const buka = fokus => { if (!pilihan.hidden || main) return; pilihan.hidden = false; el.classList.add('memilih'); if (ulah) ulah.kumpul(); if (fokus) pilihan.querySelector('.dp-ke').focus({ preventScroll: true }); };
  const tutup = () => { if (pilihan.hidden) return; pilihan.hidden = true; el.classList.remove('memilih'); if (ulah) ulah.bubar(); };
  for (const w in tombol) tombol[w].addEventListener('click', e => { if (ulah) ulah.R[w].poke(.9); buka(e.detail === 0); });
  pilihan.addEventListener('click', e => {
    const k = e.target.closest('[data-ke]'), b = e.target.closest('[data-buah]');
    if (k) { if (el.classList.contains('berangkat')) return; el.classList.add('berangkat'); bukakan(k.dataset.ke, { ulah, latar }); } else if (b) tangkapBuah(b.dataset.buah === '1');
  });
  el.addEventListener('pointerdown', e => { jari = { x: e.clientX, y: e.clientY }; if (main || e.target.closest('button,a,.dp-pilih')) return; const d = latar.dunia; if (d) d.sentuh(e.clientX, e.clientY); if (el.classList.contains('tanpa-boneka')) buka(); else tutup(); });
  const gerak = e => {
    if (main || !ulah) return; const x = e.clientX / innerWidth * 2 - 1, y = e.clientY / innerHeight * 2 - 1; ulah.lirik = { x: x * .8, y: -y * .6, t: ulah.t };
    if (e.pointerType === 'mouse') latar.dunia?.tengok(x * .45, y * .4); else if (jari) { latar.dunia?.tengok(Math.max(-1, Math.min(1, (jari.x - e.clientX) / 150)), Math.max(-1, Math.min(1, (e.clientY - jari.y) / 200))); clearTimeout(lirikT); }
  }, lepas = () => { if (jari) { jari = null; clearTimeout(lirikT); lirikT = setTimeout(() => latar.dunia?.tengok(0, 0), 900); } }, papan = e => { if (e.key === 'Escape') tutup(); };
  addEventListener('pointermove', gerak, { passive: true }); addEventListener('pointerup', lepas); addEventListener('pointercancel', lepas); addEventListener('keydown', papan);

  /* ---------- Tangkap, Kak! ---------- */
  async function tangkapBuah(suara) {
    const d = latar.dunia; if (!d || !ulah || main || api.memuat) return; api.memuat = true; const kumpul = ulah.kumpul(); let m;
    try { [m] = await Promise.all([import('./mata-jitu/tangkap.js'), kumpul]); } catch (e) { console.warn('tangkap', e); api.memuat = false; return; }
    api.memuat = false; if (!hidup) return; pilihan.hidden = true; el.classList.remove('memilih'); el.classList.add('bermain'); d.tengok(0, 0); d.dekatKe = 0; latar.isi = 'luar'; const R = ulah.R;
    main = m.tangkap.mount(el, {
      reduced: kurangiGerak(), rig: w => R[w], aset, catatan: catatanBuah, emit() {}, close: tutupMain,
      save(k, v) { S()[k] = { ...v }; save(); }, load: k => S()[k] || null,
      stage: () => ({ mode: (x, c) => d.mode(x, c), bingkai: o => d.bingkai(o), draw: (a, b) => d.draw(a, b), cipratan: (x, k) => d.cipratan(x, k), sentuh: (x, y) => d.sentuh(x, y), tengok: (x, y) => d.tengok(x, y), mutu(q) { d.maxDpr = 2 * Math.min(q, latar.mutu); d.pantulan = q > .5; }, dispose() {} }),
    });
    main.aksi(suara ? 'mulai-suara' : 'mulai-diam');
  }
  function tutupMain() { if (!main) return; main.destroy(); main = null; el.classList.remove('bermain'); if (!hidup) return; if (ulah) { latar.dunia.mode('beranda'); ulah.datang(); } latar.depan(isi); }

  const api = {
    ulah: null, memuat: false, buka, tutup, get main() { return main; },
    destroy() {
      hidup = false; if (main) { main.destroy(); main = null; } removeEventListener('resize', lebar); removeEventListener('fromodyssey:latar-hilang', hilang); removeEventListener('pointermove', gerak); removeEventListener('pointerup', lepas); removeEventListener('pointercancel', lepas); removeEventListener('keydown', papan); clearTimeout(lirikT);
      document.body.classList.remove('di-depan'); latar.dalam(); el.remove();
    },
  };
  el.__depan = api; return api;
}
