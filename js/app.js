import { S, save, esc, $, $$, toast, today, download, replaceState, resetState, fmtDate, DEFAULT_KEYWORDS } from './util.js';
import { renderRadar } from './radar.js';
import { renderLearn, renderLesson, nextLesson, reviewCount } from './learn.js';
import { renderRead } from './read.js';
import { renderKerja } from './kerja.js';
import { renderKoleksi } from './ruang-koleksi.js';
import { renderFiles } from './files.js';
import { renderKanvas } from './kanvas.js';
import { renderNgobrol } from './ngobrol.js';
import * as drive from './drive.js';
import { mountScene } from './scene.js';
import { renderAkunCard, connectLink } from './akun.js';
import { CFG } from './config.js';
import { renderPeta } from './peta.js';
import { tempat } from './ruang.js';
import { foto, catat, siapkan, caraPindah, pilihCara, titipLangit } from './pindah.js';
import { jagaTempat } from './tempat.js';
import { tandai, hud } from './bingkai.js';
import { langit } from './langit.js';
import { latar } from './latar.js';
import { jagaLevel } from './naik.js';
import { mountDepan } from './depan.js';
import * as pintu from './pintu.js';
import { jaga, terakhirPulih } from './jaga.js';

titipLangit(() => langit.salinan());

/* ---- tema: ikut HP / terang / malam ---- */
const THEME_KEY = 'fromodyssey.theme';
export const themePref = () => localStorage.getItem(THEME_KEY) || 'auto';
export function applyTheme() {
  const p = themePref();
  const dark = p === 'dark' || (p === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = dark ? '#0B2A2A' : '#17524E';
}
const THEME_MSG = { auto: 'Tema: ikut pengaturan HP', dark: 'Mode malam menyala', light: 'Mode terang menyala' };
applyTheme();
if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);

const app = document.getElementById('app');
let scene = null;            // current home scene instance
let asisten = null;          // corner assistant module (lazy, see the end of this file)

function killScene() {
  if (scene) { try { scene.destroy(); } catch (e) { console.warn(e); } scene = null; }
}

let hashLalu = null;         // halaman yang sedang tampil; dipakai untuk mengantar pindah halaman (js/pindah.js)
const hiasi = jagaTempat(app, () => tempat(location.hash));

// Rupa halaman (css/bingkai.css): 'ruang' = lempeng tanah dengan papan nama; sisanya punya panggungnya sendiri.
const RUPA = { depan: 'depan', learn: 'dunia', kerja: 'dunia', koleksi: 'dunia', home: 'rimba', lesson: 'pelajaran' };
// Rimba (#/home) disimpan dulu sejak 1.32: halamannya masih ada di bawah, hanya tidak dibuka. Alamatnya, juga alamat yang tidak dikenal,
// membuka air terjun. Cara mengembalikannya ada di js/ruang.js.
const DISIMPAN = ['home'];
const HALAMAN = ['depan', 'home', 'koleksi', 'kerja', 'radar', 'learn', 'peta', 'lesson', 'setup', 'read', 'files', 'kanvas', 'ngobrol', 'connect', 'perjalanan', 'settings'];

function route() {
  let hash = location.hash.replace(/^#\/?/, '') || 'depan';   // air terjun = pintu depan (1.24)
  let [page, ...rest] = hash.split('/'), bukaDiDepan = '';
  if (!HALAMAN.includes(page) || DISIMPAN.includes(page)) { page = 'depan'; rest = []; }
  // #/depan/ngobrol = air terjun dengan kotak obrolannya terbuka, #/depan/buah dan #/depan/ikan = langsung bermain (js/depan.js); alamatnya langsung dirapikan supaya memuat ulang tidak membukanya lagi
  if (page === 'depan' && hash !== 'depan') { bukaDiDepan = rest[0] || ''; hash = 'depan'; rest = []; try { history.replaceState(null, '', '#/depan'); } catch (_) {} }
  const t = tempat(hash);
  let pindah = null;
  // dari pulau ke pulau (Belajar, Mata Jitu, Kerja) mereka melompat (js/pintu.js); di antara halaman lain mereka mengantar halamannya (js/pindah.js)
  try { if (hashLalu !== null && hashLalu !== hash) { pindah = pintu.lompati(hashLalu, hash, { latar, langit }); if (pindah === undefined) pindah = foto(hashLalu, hash); } } catch (e) { console.warn('pindah', e); }
  hashLalu = hash;
  tandai(hash);
  killScene();
  app.innerHTML = ''; app.dataset.rupa = RUPA[page] && !(page === 'learn' && t.dalam) ? RUPA[page] : 'ruang';
  if (page !== 'depan') langit.masuk(); else if (!(pindah && pindah.langit)) langit.keluar();      // selama melompat ke air terjun langitnya ditahan (js/pintu.js)
  document.querySelectorAll('.modal-bg').forEach(m => m.remove());
  window.scrollTo(0, 0);
  const sub = rest.map(decodeURIComponent);
  try {
    switch (page) {
      case 'depan': scene = mountDepan(app, bukaDiDepan); break;
      case 'home': renderHome(app); break;
      case 'kerja': scene = renderKerja(app); break;
      case 'koleksi': scene = renderKoleksi(app, sub, { langit }); break;
      case 'radar': renderRadar(app, sub); break;
      case 'learn': scene = renderLearn(app, sub[0]); break;
      case 'peta': renderPeta(app); break;
      case 'lesson': renderLesson(app, sub[0]); break;
      case 'setup': location.hash = '#/learn'; return;
      case 'read': renderRead(app, sub); break;
      case 'files': renderFiles(app, sub); break;
      case 'kanvas': renderKanvas(app); break;
      case 'ngobrol': app.innerHTML = '<a class="back" href="#/depan/ngobrol">← Mata Jitu</a>'; scene = renderNgobrol(app); break;
      case 'connect': connectLink(rest.join('/')); break;
      case 'perjalanan': app.innerHTML = '<p class="muted">Membuka Buku Perjalanan…</p>'; import('./perjalanan-ui.js').then(m => { if (location.hash.startsWith('#/perjalanan')) { app.innerHTML = ''; m.renderPerjalanan(app); } }).catch(e => { app.innerHTML = `<div class="card"><h2>Buku Perjalanan belum bisa dibuka</h2><p class="muted">${esc(e.message)}</p></div>`; }); break;
      case 'settings': renderSettings(app); break;
      default: scene = mountDepan(app);
    }
  } catch (e) {
    console.error(e);
    app.innerHTML = `<div class="card"><h2>Waduh, ada yang tersandung</h2><p class="muted">${esc(e.message)}</p><a class="btn" href="#/depan">Kembali ke air terjun</a></div>`;
  }
  sideStats();
  document.body.classList.toggle('in-lesson', page === 'lesson');   // HP: bilah atas disembunyikan, tombol pelajaran menempel di bawah (css/learn.css)
  if (asisten) asisten.asistenRoute(page);
  hiasi();
  app.focus({ preventScroll: true });
  catat();
  try { if (pindah) pindah.jalan(); } catch (e) { console.warn('pindah', e); pindah.selesai(); }
}
window.addEventListener('hashchange', route);
window.addEventListener('fromodyssey:stats', sideStats);
// Progres dari perangkat lain baru masuk: gambar ulang halaman ini, kecuali Berta sedang di tengah pelajaran,
// sedang mengetik, atau ada jendela terbuka (nanti ikut tergambar saat ia pindah halaman).
window.addEventListener('fromodyssey:synced', () => {
  const page = (location.hash.replace(/^#\/?/, '') || 'depan').split('/')[0];
  if (['depan', 'lesson', 'home', 'ngobrol', 'connect', 'kanvas', 'files'].includes(page)) return;
  const a = document.activeElement;
  if (a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)) return;
  if (document.querySelector('.modal-bg')) return;
  const y = window.scrollY; route(); window.scrollTo(0, y);
});

function sideStats() { hud(); }

/* ---------------- Rimba (#/home): lukisan Ejak dalam bingkai kayu, rumah Ngunguk & Cegu; di sampingnya dua ajakan.
   Disimpan dulu sejak 1.32 (DISIMPAN di atas): tidak dibuka dari mana pun, tapi dibiarkan utuh untuk nanti. ---------------- */
function renderHome(el) {
  const nl = nextLesson(), rc = reviewCount(), pulau = n => new URL(`../assets/dunia/pulau/${n}-k.webp`, import.meta.url).href;
  el.innerHTML = `<div class="dunia rimba-dunia">
  <img class="rb-pulau kiri" src="${pulau('akar')}" alt="" draggable="false"><img class="rb-pulau kanan" src="${pulau('silsilah')}" alt="" draggable="false">
  <header class="dn-kepala"><h1>Rimba</h1><p>Rumah Dedek Ngunguk dan Kakak Cegu</p></header>
  <div id="scene"></div>
  <a class="dn-kartu rm-kartu kiri" href="#/ngobrol"><p class="kt-atas">Ditemani sebentar</p><h2>Ngobrol bareng mereka</h2><p class="kt-isi">Cerita, main tebak-tebakan, atau minta ditemani.</p><span class="btn big emas">Ngobrol</span></a>
  ${nl ? `<a class="dn-kartu rm-kartu kanan" href="#/lesson/${encodeURIComponent(nl.lesson.id)}"><p class="kt-atas">${esc(nl.unit.icon || '🪶')} ${nl.started ? 'Pelajaran yang setengah jalan' : 'Pelajaran berikutnya'}</p><h2>${esc(nl.lesson.title)}</h2><p class="kt-isi">Sekitar 5 menit.${rc ? ` Ada ${rc} soal untuk diulang.` : ''}</p><span class="btn big">${nl.started ? 'Lanjutkan' : 'Mulai'}</span></a>`
      : `<a class="dn-kartu rm-kartu kanan" href="#/learn"><p class="kt-atas">🌺 Kepulauan antropologi</p><h2>Semua pulau tuntas</h2><p class="kt-isi">Ulangi unit mana saja kapan pun.</p><span class="btn big">Buka peta</span></a>`}
  </div>`;
  const box = $('#scene', el);
  try { scene = mountScene(box); } catch (e) { console.error('scene', e); box.remove(); }
}

/* ---------------- Aku & pengaturan (#/settings) ---------------- */
function pushKw() {
  try { if (typeof drive.pushKeywords === 'function') Promise.resolve(drive.pushKeywords()).catch(e => console.warn('pushKeywords', e)); } catch (e) { console.warn(e); }
}

// Satu baris per hal; diketuk baru terbuka. Yang terbuka diingat selama aplikasi dibuka.
const laciBuka = new Set();
const laci = (id, judul, nilai, isi) => `<section class="card laci"><details data-laci="${id}"${laciBuka.has(id) ? ' open' : ''}><summary><h2>${judul}</h2><small>${nilai}</small></summary><div class="laci-isi">${isi}</div></details></section>`;
const TEMA_NAMA = { auto: 'tema ikut HP', light: 'tema terang', dark: 'tema malam' };

function renderSettings(el) {
  const s = S();
  s.customKeywords = s.customKeywords || []; s.projects = s.projects || [];
  if (!drive.connected()) laciBuka.add('akun');
  const pulih = terakhirPulih();
  el.innerHTML = `
  <div class="eyebrow">Aku</div><h1>Profil &amp; setelan</h1>
  <p class="lede">Kata-kata di sini menentukan peluang mana yang naik ke atas dan bacaan apa yang muncul. Semuanya tersimpan di browser ini, dan di Drive-mu kalau tersambung.</p>
  <div class="laci-laci"><div class="laci-kolom">
    ${laci('akun', 'Akun &amp; Drive', drive.connected() ? 'tersambung' : 'belum masuk', '<div id="akunCard"><p class="muted">Memuat akun…</p></div>')}
    <a class="card laci-link" href="#/perjalanan"><h2>Buku Perjalanan</h2><small>yang Claude-mu tahu tentangmu</small></a>
    <h2 class="laci-judul">Tentangku</h2>
    ${laci('profil', 'Profil', esc(s.profile.name || 'belum diisi'), `
      <label class="f" for="pName">Nama</label><input type="text" id="pName" value="${esc(s.profile.name)}">
      <label class="f" for="pBg">Latar belakang dalam satu kalimat (dipakai di templat surat dan prompt AI)</label>
      <input type="text" id="pBg" value="${esc(s.profile.background || '')}" placeholder="mis. antropolog; S2 Anthropology and Planetary Futures (ANU)">
      <label class="f" for="pAvoid">Kata yang membuat peluang TIDAK cocok (pisahkan dengan koma)</label>
      <input type="text" id="pAvoid" value="${esc((s.profile.avoid || []).join(', '))}">
      <label class="f" for="pRead">Minat bacaan (sintaks pencarian, mis. indigenous OR pluriverse)</label>
      <input type="text" id="pRead" value="${esc(s.profile.readingInterests || '')}">
      <label class="f" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="pHome" ${s.profile.homeScheme ? 'checked' : ''}> Tampilkan jalur beasiswa dalam negeri</label>
      <div class="spacer"></div><button class="btn" id="saveProfile" type="button">Simpan profil</button>`)}
    ${laci('kata', 'Kata kunci-ku', '', `
      <p class="muted" style="margin-top:0">Kata-kata ini mengarahkan urutan peluang, pilihan bacaan, dan pencarian mingguan si pengintai (scout). Hapus yang tidak relevan, tambahkan yang baru.</p>
      <form class="addrow" id="kwForm"><label class="sr-only" for="kwIn">Kata kunci baru</label><input type="text" id="kwIn" placeholder="mis. ekologi suara, film etnografi" autocomplete="off"><button class="btn" type="submit">Tambah</button></form>
      <div class="eyebrow" style="margin-top:14px">Tambahanku</div>
      <div class="kw-chips" id="kwMine"></div>
      <div class="eyebrow" style="margin-top:12px">Bawaan</div>
      <div class="kw-chips" id="kwDefault"></div>
      <div class="row" style="margin-top:10px"><button class="btn sm ghost" id="kwRestore" type="button">Kembalikan kata bawaan</button></div>`)}
    ${laci('proyek', 'Proyek lapangan', '', `
      <p class="muted" style="margin-top:0">Dipakai untuk menata data lapangan di Berkas (<i>03 Data Lapangan/&lt;Proyek&gt;</i>).</p>
      <div class="kw-chips" id="projList"></div>
      <form class="addrow" id="projForm"><label class="sr-only" for="projIn">Proyek baru</label><input type="text" id="projIn" placeholder="mis. Kampung Sodan" autocomplete="off"><button class="btn" type="submit">Tambah</button></form>`)}
    </div><div class="laci-kolom">
    <h2 class="laci-judul">Aplikasi</h2>
    ${laci('tampilan', 'Tampilan &amp; gerak', TEMA_NAMA[themePref()], `
      <h3>Tema</h3>
      <p class="muted" style="margin-top:0">Mode malam lebih ramah mata saat membaca di malam hari.</p>
      <div class="seg" id="themeSeg" role="group" aria-label="Tema">${[['auto', '🌗 Ikut HP'], ['light', '☀️ Terang'], ['dark', '🌙 Malam']].map(([v, l]) => `<button type="button" data-v="${v}" class="${themePref() === v ? 'on' : ''}" aria-pressed="${themePref() === v}">${l}</button>`).join('')}</div>
      <h3 style="margin-top:16px">Pindah halaman</h3>
      <p class="muted" style="margin-top:0">Ngunguk dan Cegu mengantarmu dari halaman ke halaman. Kamu juga bisa menyeret salah satu dari mereka dan menaruhnya di menu atau di pintu mana pun.</p>
      <div class="seg" id="pindahSeg" role="group" aria-label="Pindah halaman">${[['antar', '🐒 Diantar'], ['langsung', 'Langsung']].map(([v, l]) => `<button type="button" data-v="${v}" class="${caraPindah() === v ? 'on' : ''}" aria-pressed="${caraPindah() === v}">${l}</button>`).join('')}</div>`)}
    ${laci('claude', '✦ Claude-ku', 'jembatan ke Claude', '<div id="claudeCard"><p class="muted">Memuat…</p></div>')}
    ${laci('pasang', 'Pasang sebagai aplikasi', isInstalled() ? 'sudah terpasang' : 'di layar utama', '<div id="appBody"></div>')}
    ${laci('cadangan', 'Cadangan &amp; pindah perangkat', 'unduh, muat, mulai ulang', `
      <p class="muted" style="margin-top:0">Unduh cadangan sesekali, lalu muat di laptop atau HP lain.</p>
      <div class="row"><button class="btn soft" id="exp" type="button">Unduh cadangan</button>
      <label class="btn ghost" style="cursor:pointer">Muat cadangan<input type="file" id="imp" accept=".json,application/json" hidden></label></div>
      <hr>
      <h3>Mulai dari awal</h3>
      <p class="muted">Menghapus pelajaran, XP, pantauan, catatan refleksi, dan bacaan tersimpan di browser ini. Berkas di Drive tidak tersentuh, dan kalau sinkron menyala, progres yang tersimpan di Drive akan kembali lagi ke sini.</p>
      <button class="btn danger" id="reset" type="button">Hapus semuanya</button>`)}
    ${laci('tentang', 'Tentang', `fromodyssey v${esc((CFG && CFG.VERSION) || '1')}`, `
      <p class="muted" style="margin:0;font-size:14px">Rimba kecil untuk mencari beasiswa PhD dan hibah riset, belajar antropologi, membaca, dan menyimpan berkas. Peluang dikumpulkan robot harian dari sumber publik dan si pengintai mingguan; bacaan dari indeks akses terbuka. Dibuat bersama Claude. Pelan-pelan, sampai juga.</p>${pulih ? `
      <p class="muted" style="margin:8px 0 0;font-size:13px">Terakhir pulih sendiri sesudah macet: ${esc(new Date(pulih.pada).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }))} (${esc(pulih.sebab)}).</p>` : ''}`)}
  </div></div>`;
  $$('[data-laci]', el).forEach(d => d.addEventListener('toggle', () => { if (d.open) laciBuka.add(d.dataset.laci); else laciBuka.delete(d.dataset.laci); }));
  const nilai = (id, t) => { const n = $(`[data-laci=${id}]>summary small`, el); if (n) n.textContent = t; };

  $$('#pindahSeg button').forEach(b => b.onclick = () => {
    pilihCara(b.dataset.v); if (b.dataset.v === 'antar') siapkan();
    $$('#pindahSeg button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
    toast(b.dataset.v === 'antar' ? 'Mereka siap mengantar' : 'Pindah halaman langsung, tanpa diantar');
  });

  /* theme */
  $$('#themeSeg button').forEach(b => b.onclick = () => {
    localStorage.setItem(THEME_KEY, b.dataset.v); applyTheme();
    $$('#themeSeg button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
    nilai('tampilan', TEMA_NAMA[b.dataset.v]); toast(THEME_MSG[b.dataset.v]);
  });

  appCard();

  /* profile */
  $('#saveProfile').onclick = () => {
    const split = v => v.split(',').map(x => x.trim()).filter(Boolean);
    s.profile.name = $('#pName').value.trim();
    s.profile.background = $('#pBg').value.trim();
    s.profile.avoid = split($('#pAvoid').value);
    s.profile.readingInterests = $('#pRead').value.trim();
    s.profile.homeScheme = $('#pHome').checked;
    save(); nilai('profil', s.profile.name || 'belum diisi'); toast('Profil disimpan'); sideStats();
  };

  /* keywords */
  const drawKw = () => {
    nilai('kata', `${(s.profile.keywords || []).length + s.customKeywords.length} kata`);
    $('#kwDefault').innerHTML = (s.profile.keywords || []).map((w, i) => `<span class="chip">${esc(w)}<button type="button" class="x" data-kd="${i}" aria-label="Hapus ${esc(w)}">×</button></span>`).join('') || '<small class="muted">Kosong.</small>';
    $('#kwMine').innerHTML = s.customKeywords.map((c, i) => `<span class="chip mine" title="ditambahkan ${esc(fmtDate(c.at))}">${esc(c.w)}<button type="button" class="x" data-km="${i}" aria-label="Hapus ${esc(c.w)}">×</button></span>`).join('') || '<small class="muted">Belum ada. Tambahkan kata yang sedang kamu kejar.</small>';
    $$('[data-kd]').forEach(b => b.onclick = () => { s.profile.keywords.splice(+b.dataset.kd, 1); save(); drawKw(); pushKw(); toast('Kata kunci dihapus'); });
    $$('[data-km]').forEach(b => b.onclick = () => { s.customKeywords.splice(+b.dataset.km, 1); save(); drawKw(); pushKw(); toast('Kata kunci dihapus'); });
  };
  drawKw();
  $('#kwForm').onsubmit = e => {
    e.preventDefault();
    const words = $('#kwIn').value.split(',').map(x => x.trim()).filter(Boolean);
    if (!words.length) return;
    const have = new Set([...(s.profile.keywords || []), ...s.customKeywords.map(c => c.w)].map(x => x.toLowerCase()));
    let n = 0;
    for (const w of words) if (!have.has(w.toLowerCase())) { s.customKeywords.push({ w, at: today() }); have.add(w.toLowerCase()); n++; }
    $('#kwIn').value = '';
    if (!n) return toast('Kata itu sudah ada');
    save(); drawKw(); pushKw(); toast(n > 1 ? `${n} kata kunci ditambahkan` : 'Kata kunci ditambahkan');
  };
  $('#kwRestore').onclick = () => {
    const have = new Set(s.profile.keywords.map(x => x.toLowerCase()));
    const add = DEFAULT_KEYWORDS.filter(w => !have.has(w.toLowerCase()));
    if (!add.length) return toast('Semua kata bawaan sudah ada');
    s.profile.keywords.push(...add); save(); drawKw(); pushKw(); toast(`${add.length} kata bawaan dikembalikan`);
  };

  /* field projects */
  const drawProj = () => {
    nilai('proyek', s.projects.length ? `${s.projects.length} proyek` : 'belum ada');
    $('#projList').innerHTML = s.projects.map((p, i) => `<span class="chip">${esc(p)}<button type="button" class="x" data-pj="${i}" aria-label="Hapus ${esc(p)}">×</button></span>`).join('') || '<small class="muted">Belum ada proyek.</small>';
    $$('[data-pj]').forEach(b => b.onclick = () => {
      if (!confirm(`Hapus “${s.projects[+b.dataset.pj]}” dari daftar? Folder di Drive tetap ada.`)) return;
      s.projects.splice(+b.dataset.pj, 1); save(); drawProj(); toast('Proyek dihapus dari daftar');
    });
  };
  drawProj();
  $('#projForm').onsubmit = e => {
    e.preventDefault();
    const v = $('#projIn').value.trim().replace(/[\\/]/g, ' ');
    if (!v) return;
    if (s.projects.some(p => p.toLowerCase() === v.toLowerCase())) return toast('Proyek itu sudah ada');
    s.projects.push(v); $('#projIn').value = ''; save(); drawProj(); toast('Proyek ditambahkan');
  };

  /* Claude-ku (js/claude.js → lib/claude-bridge): which Claude opens, project link, right-click menu on/off */
  import('./claude.js').then(m => { const c = $('#claudeCard'); if (c) m.renderClaudeCard(c); })
    .catch(e => { console.warn(e); const c = $('#claudeCard'); if (c) c.innerHTML = '<p class="muted">Jembatan ke Claude belum bisa dimuat. Coba muat ulang halaman.</p>'; });

  /* account / drive (owner: akun.js) */
  try { renderAkunCard($('#akunCard')); }
  catch (e) { console.error(e); $('#akunCard').innerHTML = `<p class="muted">Kartu akun belum bisa dimuat: ${esc(e.message)}</p>`; }

  /* backup / reset */
  $('#exp').onclick = () => download(`fromodyssey-cadangan-${today()}.json`, JSON.stringify(S(), null, 1));
  $('#imp').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const j = JSON.parse(await f.text());
      if (!j || typeof j !== 'object' || !('profile' in j || 'xp' in j)) throw new Error('bukan cadangan');
      replaceState(j); toast('Cadangan dimuat'); route();
    } catch (_) { toast('Berkas itu bukan cadangan fromodyssey'); }
  };
  $('#reset').onclick = () => { if (confirm('Hapus semua data fromodyssey di browser ini?')) { resetState(); toast('Sudah bersih, mulai lagi pelan-pelan'); route(); } };
}

/* ---- Aplikasi terpasang (PWA): service worker + kartu "Pasang sebagai aplikasi" di Aku ---- */
let installEvt = null;
const isInstalled = () => navigator.standalone === true ||
  (!!window.matchMedia && ['standalone', 'window-controls-overlay', 'minimal-ui', 'fullscreen'].some(m => matchMedia('(display-mode: ' + m + ')').matches));
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; appCard(); });
window.addEventListener('appinstalled', () => { installEvt = null; toast('fromodyssey sudah ada di layar utama 🌿'); appCard(); });
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {}));
}
function appCard() {
  const box = document.getElementById('appBody'); if (!box) return;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (isInstalled()) {
    box.innerHTML = `<p class="muted" style="margin-top:0">Kamu sedang di versi aplikasi ✓ Halaman yang pernah dibuka tetap bisa dibaca tanpa internet; peluang baru dan Drive tetap butuh sambungan.</p>`;
  } else if (installEvt) {
    box.innerHTML = `<p class="muted" style="margin-top:0">Taruh fromodyssey di layar utama: terbuka layar penuh seperti aplikasi, dan halaman yang pernah dibuka tetap bisa dibaca tanpa internet.</p>
      <button class="btn" id="appInstall" type="button">Pasang fromodyssey</button>`;
    box.querySelector('#appInstall').onclick = async () => { const e = installEvt; installEvt = null; e.prompt(); try { await e.userChoice; } catch (_) {} appCard(); };
  } else if (ios) {
    box.innerHTML = `<p class="muted" style="margin-top:0">Di iPhone: buka di Safari, ketuk <b>Bagikan</b> (kotak dengan panah), lalu <b>Tambah ke Layar Utama</b>. Buka fromodyssey dari ikon barunya.</p>
      <p class="muted" style="font-size:13.5px">Aplikasinya punya penyimpanan sendiri, terpisah dari Safari, jadi masuk sekali lagi di dalamnya. Kemajuanmu kembali dari Drive.</p>`;
  } else {
    box.innerHTML = `<p class="muted" style="margin-top:0">Di Chrome atau Edge, pakai ikon pasang di ujung kanan bilah alamat (atau menu → <b>Pasang fromodyssey</b>). Di iPhone: Safari → Bagikan → Tambah ke Layar Utama.</p>`;
  }
}

// Air terjun = pintu depan (1.24). Ikon di layar utama yang dipasang sebelumnya masih membuka #/home atau #/learn: saat aplikasi dibuka
// dari ikon itu (bukan dimuat ulang), arahkan sekali ke halaman depan. Alamat lain, misalnya tautan ke satu peluang, dibuka apa adanya.
try {
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const baru = (performance.getEntriesByType('navigation')[0] || {}).type !== 'reload';
  if (!location.hash.replace(/^#\/?/, '') || (standalone && baru && ['#/home', '#/learn'].includes(location.hash))) history.replaceState(null, '', '#/depan');
} catch (_) {}
jaga(latar);      // dipasang sebelum halaman pertama: aplikasi yang macet sesudah ditinggal memuat ulang dirinya
route();
jagaLevel();
// Asisten pojok (Ngunguk & Cegu): dimuat belakangan supaya Rimba tampil dulu; kalau gagal, aplikasi tetap jalan.
(window.requestIdleCallback || (f => setTimeout(f, 1200)))(() => {
  // Dialog mereka bisa diubah lewat Google Sheets (js/ingatan.js); kalau gagal, kalimat bawaan yang dipakai
  import('./ingatan.js').then(m => m.startIngatan()).catch(e => console.warn('ingatan', e));
  import('./asisten.js').then(m => { asisten = m; m.mountAsisten(); m.asistenRoute((location.hash.replace(/^#\/?/, '') || 'depan').split('/')[0]); setTimeout(() => siapkan(m), 400); })
    .catch(e => console.warn('asisten', e));
}, { timeout: 2500 });
// Jembatan ke Claude milik Berta (klik kanan / tahan lama → "Bawa ke Claude"); juga dimuat belakangan dan boleh gagal.
(window.requestIdleCallback || (f => setTimeout(f, 1500)))(() => {
  // di halaman depan belum perlu (dan tipnya akan menutupi air terjun): dipasang setelah halaman pertama dibuka
  const claude = () => document.body.classList.contains('di-depan') ? addEventListener('hashchange', () => setTimeout(claude, 6000), { once: true }) : import('./claude.js').then(m => m.mountClaude()).catch(e => console.warn('claude', e));
  claude();
  // Buku Perjalanan: baca catatan baru dari Claude di Drive, lalu tulis ulang bukunya bila ada yang berubah
  import('./perjalanan.js').then(m => m.startPerjalanan()).catch(e => console.warn('perjalanan', e));
}, { timeout: 3000 });
try { drive.initSync && drive.initSync(); } catch (e) { console.warn(e); }
