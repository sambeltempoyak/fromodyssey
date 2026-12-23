// Meja kerja (#/kerja, sejak 1.23): muka sisi Kerja. Isinya yang dulu ada di bawah lukisan Rimba, dirapatkan supaya muat kira-kira dua layar HP:
// empat pintu berlukisan ke ruangnya, langkah lamaran berikutnya, peluang yang paling cocok, dan satu bacaan.
import { S, save, esc, $, $$, fmtDate, daysLeft } from './util.js';
import { topOpportunities, nextTrackerSteps, newCount } from './radar.js';
import { paperOfDay } from './read.js';
import { questAktif } from './peta.js';
import { VERDICT } from './analyze.js';
import { NAMA, SISI } from './ruang.js';

const sapaan = () => { const h = new Date().getHours(); return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 19 ? 'Selamat sore' : 'Selamat malam'; };
const kelasPri = p => p >= 68 ? 'p-top' : p >= 50 ? 'p-good' : p >= 34 ? 'p-maybe' : 'p-low';
const petak = page => new URL(`../assets/tempat/${page}.webp`, import.meta.url).href;

/** Satu baris kabar di tiap pintu. Hanya dari data yang sudah ada di browser; tidak menunggu apa pun. */
function kabar(page) {
  const s = S();
  if (page === 'radar') { const n = newCount(); return n ? `${n} baru minggu ini` : 'PhD, hibah, fellowship'; }
  if (page === 'peta') { const q = questAktif().length; return q ? `${q} quest berjalan` : 'jalanmu ke PhD'; }
  if (page === 'read') { const n = (s.papers || []).filter(p => p.status === 'to-read').length; return n ? `${n} menunggu dibaca` : 'jurnal dan PDF'; }
  return 'catatan, CV, artifak';
}

// bagian petak yang tampak di pintu: wajah satwanya
const LETAK = { radar: '74%', peta: '100%', read: '92%', files: '70%' };

let giliran = 0;      // jawaban yang datang sesudah halaman berganti diabaikan
export function renderKerja(el) {
  const s = S(), low = s.energy === 'low', steps = nextTrackerSteps(low ? 1 : 3), ini = ++giliran;
  const ruang = SISI.find(x => x.id === 'kerja').ruang;
  el.innerHTML = `
  <div class="eyebrow">${new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
  <h1>${sapaan()}${s.profile.name ? ',<br>' + esc(s.profile.name) : ''}.</h1>
  <nav class="pintu-pintu" aria-label="Ruang di Kerja">${ruang.map(r => `
    <a class="pintu" href="#/${r}" data-nama="${NAMA[r]}" style="--petak:url('${petak(r)}');--letak:${LETAK[r]}"><b>${NAMA[r]}</b><small>${esc(kabar(r))}</small></a>`).join('')}</nav>
  <div class="kj-isi">
  <section class="card leaf" aria-labelledby="kjLangkah">
    <div class="row between"><h2 id="kjLangkah" style="margin:0">Langkah berikutnya</h2>
      <div class="energy" role="group" aria-label="Energi hari ini">
        <button type="button" data-energy="low" class="${low ? 'on' : ''}" aria-pressed="${low}">🐢 Kura-kura<small>satu langkah</small></button>
        <button type="button" data-energy="normal" class="${low ? '' : 'on'}" aria-pressed="${!low}">🪶 Enggang<small>tiga langkah</small></button>
      </div></div>
    <div class="kj-langkah">${steps.length ? steps.map(st => `<a class="check" href="#/radar/pelacak/${encodeURIComponent(st.id)}"><span class="pill-n"${st.days == null ? '' : ` title="${st.days < 0 ? 'tenggat sudah lewat' : `${st.days} hari lagi`}"`}>${st.days == null ? '•' : st.days < 0 ? '!' : st.days}</span><span><b>${esc(st.step)}</b><small>${esc(st.title)}${st.deadline ? ' · tenggat ' + fmtDate(st.deadline) : ''}</small></span></a>`).join('')
      : (s.tracker || []).length ? '<div class="empty">Semua langkah lamaranmu sudah dicentang. Hebat, istirahat dulu.</div>'
      : '<div class="empty">Belum ada lamaran yang dipantau. Lacak satu peluang, nanti dipecah jadi langkah-langkah kecil.</div>'}</div>
  </section>
  <section class="card" aria-labelledby="kjCocok">
    <div class="row between"><h2 id="kjCocok" style="margin:0">Paling cocok sekarang</h2><a class="btn sm soft" href="#/radar/ringkas" aria-label="Ringkas 5 menit">Ringkas</a></div>
    <div id="kjPeluang"><p class="muted">Sedang memuat…</p></div>
  </section>
  <section class="card dew" aria-labelledby="kjBaca">
    <div class="eyebrow" id="kjBaca">Bacaan hari ini</div>
    <div id="kjBacaan"><p class="muted">Mencari satu bacaan akses terbuka sesuai minatmu…</p></div>
  </section>
  </div>`;

  $$('[data-energy]', el).forEach(b => b.onclick = () => { if (S().energy === b.dataset.energy) return; S().energy = b.dataset.energy; save(); renderKerja(el); $(`[data-energy=${b.dataset.energy}]`, el).focus({ preventScroll: true }); });

  const masih = () => ini === giliran && el.contains($('#kjPeluang', el));
  topOpportunities(low ? 1 : 3).catch(() => []).then(list => {
    if (!masih()) return;
    const p = $('.pintu[href="#/radar"] small', el); if (p) p.textContent = kabar('radar');
    $('#kjPeluang', el).innerHTML = list.length ? list.map(o => {
      const V = VERDICT[o.an?.verdict] || VERDICT.low, tutup = o.an?.deadline || o.deadline, n = daysLeft(tutup);
      return `<a class="kj-baris" href="#/radar/item/${encodeURIComponent(o.id)}"><span class="pri ${kelasPri(o.priority)}" title="Prioritas untukmu, dari 99">${o.priority}</span>
        <span><b>${esc(o.title)}</b><small>${V.icon} ${esc(V.label)} · ${esc(o.org || o.source || '')}${tutup ? ` · tutup ${fmtDate(tutup)}${n != null && n >= 0 && n <= 30 ? ` (${n} hari lagi)` : ''}` : ''}</small></span></a>`; }).join('')
      : '<div class="empty">Belum ada peluang terkumpul. Begitu robot harian berjalan, yang cocok muncul di sini.</div>';
  });
  paperOfDay().catch(() => null).then(p => {
    if (!masih()) return;
    $('#kjBacaan', el).innerHTML = p ? `<a class="kj-baca" href="#/read/paper/${encodeURIComponent(p.key)}"><b>${esc(p.title)}</b><small>${esc(p.journal || '')}${p.year ? ' · ' + esc(p.year) : ''}</small></a>`
      : '<p style="margin:0">Belum bisa menjangkau sumber bacaan sekarang. <a href="#/read">Cari sendiri di Baca</a>.</p>';
  });
}
