// Kemah (#/kerja): muka dunia Kerja. Sampai 1.28 namanya "Meja kerja". Satu gambar perkemahan (assets/dunia/kemah.webp, dirender dengan ray tracing)
// dengan empat pos yang bisa dimasuki: papan = Peluang, meja peta = Peta, ayunan = Baca, peti = Berkas. Di sekelilingnya: langkah lamaran
// berikutnya, peluang yang paling cocok, dan satu bacaan.
import { S, save, esc, $, $$, fmtDate, daysLeft } from './util.js';
import { topOpportunities, nextTrackerSteps, newCount } from './radar.js';
import { paperOfDay } from './read.js';
import { questAktif } from './peta.js';
import { VERDICT } from './analyze.js';
import { NAMA, SISI } from './ruang.js';
import { POS } from './dunia-data.js';
import { hidupkan } from './hidup.js';
import { hinggap, LEBAR } from './hinggap.js';

const aset = n => new URL('../assets/dunia/' + n, import.meta.url).href;
const sapaan = () => { const h = new Date().getHours(); return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 19 ? 'Selamat sore' : 'Selamat malam'; };
const kelasPri = p => p >= 68 ? 'p-top' : p >= 50 ? 'p-good' : p >= 34 ? 'p-maybe' : 'p-low';
const LETAK = { radar: 'peluang', peta: 'peta', read: 'baca', files: 'berkas' };      // pos mana di gambarnya
/** Tempat Ngunguk & Cegu berdiri (sejak 1.33): di rumput depan, di bawah semua pos, supaya tidak ada pos yang tertutup (tests/hinggap.test.mjs). Bagian 0..1 dari gambar kemahnya. */
const BERDIRI = { ngunguk: [.46, .795], cegu: [.275, .755] };

/** Kabar di papan tiap pos: [lengkap, singkat untuk HP]. Hanya dari data yang sudah ada di browser; tidak menunggu apa pun. */
function kabar(page) {
  const s = S();
  if (page === 'radar') { const n = newCount(); return n ? [`${n} baru minggu ini`, `${n} baru`] : ['PhD, hibah, fellowship', 'PhD, hibah']; }
  if (page === 'peta') { const q = questAktif().length; return q ? [`${q} quest berjalan`, `${q} quest`] : ['jalanmu ke PhD', 'ke PhD']; }
  if (page === 'read') { const n = (s.papers || []).filter(p => p.status === 'to-read').length; return n ? [`${n} menunggu dibaca`, `${n} antre`] : ['jurnal dan PDF', 'jurnal, PDF']; }
  return ['catatan, CV, artifak', 'CV, artifak'];
}
const tulisKabar = page => { const [a, b] = kabar(page); return `<span class="lebar">${esc(a)}</span><span class="sempit" aria-hidden="true">${esc(b)}</span>`; };
const persen = v => (v * 100).toFixed(2) + '%';

let giliran = 0;      // jawaban yang datang sesudah halaman berganti diabaikan
export function renderKerja(el) {
  const s = S(), low = s.energy === 'low', steps = nextTrackerSteps(low ? 1 : 3), ini = ++giliran;
  const ruang = SISI.find(x => x.id === 'kerja').ruang;
  const pos = r => { const n = LETAK[r], [x, y, w, h] = POS[n].kotak; return `<a class="pintu" href="#/${r}" data-nama="${NAMA[r]}" data-pos="${n}" style="left:${persen(x)};top:${persen(y)};width:${persen(w)};height:${persen(h)}" draggable="false">
    <img src="${aset(`kemah/${n}.webp`)}" alt="" draggable="false"><span class="km-papan"><b>${NAMA[r]}</b><small>${tulisKabar(r)}</small></span></a>`; };
  el.innerHTML = `<div class="dunia kemah">
  <header class="dn-kepala"><h1>${sapaan()}${s.profile.name ? ', ' + esc(s.profile.name) : ''}.</h1><p>${new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' })}</p></header>
  <div class="km-petak">
    <div class="pl-gambar" data-gambar="kemah"><img src="${aset('kemah.webp')}" srcset="${aset('kemah-k.webp')} 1200w, ${aset('kemah.webp')} 1800w" sizes="(max-width: 820px) min(124vw, 640px), 56vw" width="1800" height="1548" alt="" draggable="false"></div>
    <nav class="km-pos" aria-label="Ruang di Kerja">${ruang.map(pos).join('')}</nav>
  </div>
  <section class="dn-kartu km-langkah" aria-labelledby="kjLangkah">
    <h2 id="kjLangkah">Langkah berikutnya</h2>
    <div class="seg energi" role="group" aria-label="Energi hari ini">
      <button type="button" data-energy="low" class="${low ? 'on' : ''}" aria-pressed="${low}" title="Satu langkah saja">🐢 Pelan</button>
      <button type="button" data-energy="normal" class="${low ? '' : 'on'}" aria-pressed="${!low}" title="Tiga langkah">🪶 Tiga langkah</button>
    </div>
    <div class="km-daftar">${steps.length ? steps.map(st => `<a class="check" href="#/radar/pelacak/${encodeURIComponent(st.id)}"><span class="pill-n"${st.days == null ? '' : ` title="${st.days < 0 ? 'tenggat sudah lewat' : `${st.days} hari lagi`}"`}>${st.days == null ? '•' : st.days < 0 ? '!' : st.days}</span><span><b>${esc(st.step)}</b><small>${esc(st.title)}${st.deadline ? ' · tenggat ' + fmtDate(st.deadline) : ''}</small></span></a>`).join('')
      : (s.tracker || []).length ? '<p class="muted">Semua langkah lamaranmu sudah dicentang. Hebat, istirahat dulu.</p>'
      : '<p class="muted">Belum ada lamaran yang dipantau. Lacak satu peluang, nanti dipecah jadi langkah-langkah kecil.</p>'}</div>
  </section>
  <div class="km-kanan">
    <section class="dn-kartu" aria-labelledby="kjCocok">
      <div class="row between"><h2 id="kjCocok">Paling cocok</h2><a class="btn sm soft" href="#/radar/ringkas" aria-label="Ringkas 5 menit">Ringkas</a></div>
      <div id="kjPeluang" class="km-daftar"><p class="muted">Sedang memuat…</p></div>
    </section>
    <section class="dn-kartu km-baca" aria-labelledby="kjBaca">
      <h2 id="kjBaca">Bacaan hari ini</h2>
      <div id="kjBacaan"><p class="muted">Mencari satu bacaan akses terbuka sesuai minatmu…</p></div>
    </section>
  </div>
  </div>`;

  $$('[data-energy]', el).forEach(b => b.onclick = () => { if (S().energy === b.dataset.energy) return; S().energy = b.dataset.energy; save(); padam(); padam = renderKerja(el).destroy; $(`[data-energy=${b.dataset.energy}]`, el).focus({ preventScroll: true }); });

  const masih = () => ini === giliran && el.contains($('#kjPeluang', el));
  topOpportunities(low ? 1 : 3).catch(() => []).then(list => {
    if (!masih()) return;
    const p = $('.pintu[href="#/radar"] small', el); if (p) p.innerHTML = tulisKabar('radar');
    $('#kjPeluang', el).innerHTML = list.length ? list.map(o => {
      const V = VERDICT[o.an?.verdict] || VERDICT.low, tutup = o.an?.deadline || o.deadline, n = daysLeft(tutup);
      return `<a class="kj-baris" href="#/radar/item/${encodeURIComponent(o.id)}"><span class="pri ${kelasPri(o.priority)}" title="Prioritas untukmu, dari 99">${o.priority}</span>
        <span><b>${esc(o.title)}</b><small>${V.icon} ${esc(V.label)} · ${esc(o.org || o.source || '')}${tutup ? ` · tutup ${fmtDate(tutup)}${n != null && n >= 0 && n <= 30 ? ` (${n} hari lagi)` : ''}` : ''}</small></span></a>`; }).join('')
      : '<p class="muted">Belum ada peluang terkumpul. Begitu robot harian berjalan, yang cocok muncul di sini.</p>';
  });
  paperOfDay().catch(() => null).then(p => {
    if (!masih()) return;
    $('#kjBacaan', el).innerHTML = p ? `<a class="kj-baca" href="#/read/paper/${encodeURIComponent(p.key)}"><b>${esc(p.title)}</b><small>${esc(p.journal || '')}${p.year ? ' · ' + esc(p.year) : ''}</small></a>`
      : '<p class="muted">Belum bisa menjangkau sumber bacaan sekarang. <a href="#/read">Cari sendiri di Baca</a>.</p>';
  });
  let padam = hidupkan($$('.pl-gambar', el));
  // mereka mendarat dan tinggal di pulaunya; tiap pos dibuka dengan mengetuknya atau dengan menaruh salah satu dari mereka di situ (js/pindah.js)
  const petak = $('.km-petak .pl-gambar', el), berdiri = cara => {
    if (ini !== giliran || !petak.isConnected || document.documentElement.classList.contains('lompat-pulau')) return;      // selama melompat antarpulau halamannya sedang bergeser: diukur lagi saat mendarat
    const r = petak.getBoundingClientRect(), titik = s => ({ x: r.left + scrollX + BERDIRI[s][0] * r.width, y: r.top + scrollY + BERDIRI[s][1] * r.height });
    hinggap({ ngunguk: titik('ngunguk'), cegu: titik('cegu'), lebar: r.width * LEBAR.kemah, kunci: 'kemah' }, { cara });
  };
  berdiri('diam'); const ukur = () => berdiri('geser'); addEventListener('resize', ukur); addEventListener('fromodyssey:mendarat', ukur); const amati = new ResizeObserver(ukur); amati.observe(petak);
  return { destroy: () => { padam(); removeEventListener('resize', ukur); removeEventListener('fromodyssey:mendarat', ukur); amati.disconnect(); if (ini === giliran) hinggap(null); } };
}
