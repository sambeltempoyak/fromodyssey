// Peta perjalanan: jalur setapak dari pos-pos yang sudah dilewati, "kamu di sini", quest aktif, sampai puncak (PhD).
// Tiga tampilan: Jalur (waktu), Lapangan (peta Nusantara), Bekal (tulisan, hibah, konferensi).
// Data: rincian dari Drive (js/peta-data.js); suntingan Berta di S().peta = { pos: [{id, judul, tahun, jenis}], puncak, sekarang, edited }.
// Quest = lamaran di Pelacak yang Berta tandai sendiri (tracker[i].quest = true, lihat radar.js openTracked).
import { S, save, esc, $, $$, toast, daysLeft, daysBetween, today, fmtDate, uid, modal, copyText } from './util.js';
import { allLessons } from './tema.js';
import * as drive from './drive.js';
import { JENIS, RAK, rapikan, susun, kelompok, bingkai, bekalTeks } from './peta-data.js';
import { INDONESIA, TETANGGA, proyeksi } from './nusantara.js';

// Profil lengkap dari Drive, dicadangkan di browser ini supaya halaman langsung terisi dan tetap terbuka saat luring.
const FILE = drive.DIR.sys + '/peta-profil.json';
const CACHE_KEY = 'fromodyssey.petaprofil';   // {at, profil}
const SEGAR = 5 * 60000;
const bacaCache = () => { try { return JSON.parse(localStorage.getItem(CACHE_KEY) || 'null') || {}; } catch (_) { return {}; } };
const tulisCache = c => { try { localStorage.setItem(CACHE_KEY, JSON.stringify(c)); } catch (_) { /* penuh/diblokir */ } };
const profil = () => rapikan(bacaCache().profil);
export const peta = () => susun(S().peta, profil());

function simpanPeta(ubah) {
  const cur = peta();
  S().peta = { pos: cur.pos, puncak: cur.puncak, sekarang: cur.sekarang, edited: true };
  ubah(S().peta);
  // hanya empat kolom ini milik suntingan Berta; rinciannya tetap dari profil (ditempel lewat id)
  S().peta.pos = S().peta.pos.map(({ id, judul, tahun, jenis }) => ({ id, judul, tahun: tahun || '', jenis }));
  save();
}
async function segarkanProfil(selesai) {
  const c = bacaCache();
  if (!drive.connected() || Date.now() - (c.at || 0) < SEGAR) return;
  try {
    const t = await drive.getText(FILE);
    const p = t ? rapikan(JSON.parse(t)) : null;
    const lama = JSON.stringify(rapikan(c.profil));
    tulisCache({ at: Date.now(), profil: p || c.profil });
    if (p && JSON.stringify(p) !== lama) selesai();
  } catch (e) { console.warn('peta-profil', e); }   // luring atau berkas rusak: pakai cadangan terakhir
}

/* ---------- level: 100 XP per level ---------- */
export function level(xp = S().xp || 0) {
  const n = Math.floor(xp / 100) + 1;
  return { n, isi: xp % 100, perlu: 100 };
}
/** Hari aktif dalam 7 hari terakhir. Sengaja bukan runtutan: tidak ada angka yang bisa "putus" dan bikin merasa bersalah. */
export function hariAktif() {
  const t = today();
  return Object.entries(S().activity || {}).filter(([d, n]) => n > 0 && daysBetween(d, t) >= 0 && daysBetween(d, t) < 7).length;
}
export const quests = () => (S().tracker || []).filter(t => t.quest);
export function questAktif() {
  return quests().filter(t => t.stage !== 'Outcome')
    .sort((a, b) => (daysLeft(a.deadline) ?? 9999) - (daysLeft(b.deadline) ?? 9999));
}

/** Pita kecil di atas Belajar: level, runtutan, quest aktif. */
export function gameStrip() {
  const lv = level(), q = questAktif().length;
  return `<a class="game-strip" href="#/peta" aria-label="Buka peta perjalanan">
    <span class="gs-lv">Lv ${lv.n}</span>
    <span class="gs-bar" aria-hidden="true"><i style="width:${lv.isi}%"></i></span>
    <span class="gs-txt">${lv.isi}/100 XP</span>
    <span class="gs-chip" title="hari aktif dalam 7 hari terakhir">🌱 ${hariAktif()}/7<span class="gs-lebar"> hari</span></span>
    <span class="gs-chip" title="quest aktif">⚔ ${q}<span class="gs-lebar"> quest</span></span>
    <span class="gs-go">Peta →</span></a>`;
}

/* ---------- halaman ---------- */
const TAB = { jalur: '🥾 Jalur', lapangan: '🏕 Lapangan', bekal: '🧺 Bekal' };
let tab = 'jalur', fokus = null;   // diingat selama aplikasi terbuka
let bersihkan = () => {};

export function renderPeta(el) {
  gambar(el);
  segarkanProfil(() => { if (el.isConnected && $('.peta-isi', el) && !document.querySelector('.modal-bg')) gambar(el); });
}
function gambar(el) {
  const lv = level(), p = peta(), aktif = questAktif();
  el.innerHTML = `
  <div class="eyebrow">Peta perjalanan</div>
  <h1>Menuju puncak: ${esc(p.puncak)}</h1>
  <div class="statline peta-stats">
    <div class="stat"><b>Lv ${lv.n}</b><small>${lv.isi}/100 XP ke Lv ${lv.n + 1}</small></div>
    <div class="stat"><b>🏕 ${p.lapangan.length}</b><small>tempat turun lapangan</small></div>
    <div class="stat"><b>⚔ ${aktif.length}</b><small>quest aktif</small></div>
  </div>
  <div class="peta-tab" role="group" aria-label="Tampilan peta">${Object.entries(TAB).map(([k, n]) => `<button type="button" data-tab="${k}">${n}</button>`).join('')}</div>
  <div class="peta-isi"></div>`;
  $$('[data-tab]', el).forEach(b => b.onclick = () => { fokus = null; buka(el, b.dataset.tab); });
  buka(el, tab);
}
function buka(el, t) {
  tab = t; bersihkan(); bersihkan = () => {};
  $$('[data-tab]', el).forEach(b => { const on = b.dataset.tab === t; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
  ({ jalur: isiJalur, lapangan: isiLapangan, bekal: isiBekal })[t]($('.peta-isi', el), el);
}
const ajakMasuk = () => drive.connected() || profil() ? '' : `<p class="muted small peta-masuk">Rincian perjalananmu tersimpan di Drive. <a href="#/settings">Masuk dengan Google</a> supaya semuanya muncul di sini.</p>`;

/* ---------- Jalur: dari puncak (atas) turun ke awal perjalanan (bawah) ---------- */
function isiJalur(box, el) {
  const p = peta(), aktif = questAktif().reverse(), tuntas = quests().filter(t => t.stage === 'Outcome');
  const nama = new Map(p.lapangan.map(l => [l.id, l]));
  const core = allLessons().filter(l => !l.unit.claude), done = core.filter(l => S().lessons[l.id]?.done).length;
  const pt = (kls, ikon, isi) => `<li class="pt pt-${kls}"><span class="pt-ikon" aria-hidden="true">${ikon}</span>${isi}</li>`;
  const quest = t => {
    const steps = t.steps || [], dn = steps.filter(s => s.done).length, dl = daysLeft(t.deadline);
    return pt('quest', '⚔', `<a class="pt-kartu" href="#/radar/pelacak/${encodeURIComponent(t.id)}"><small>Quest${dl != null ? ' · ' + (dl < 0 ? 'tenggat lewat' : dl === 0 ? 'tenggat hari ini' : dl + ' hari lagi') : ''}</small><b>${esc(t.title)}</b>
      ${steps.length ? `<span class="progress"><i style="width:${dn / steps.length * 100}%"></i></span><small>${dn}/${steps.length} langkah</small>` : ''}</a>`);
  };
  const rincian = x => {
    const lap = x.lapangan.map(id => nama.get(id)).filter(Boolean);
    return (x.isi.length ? `<ul>${x.isi.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : '') +
      (lap.length ? `<div class="pt-lap">${lap.map(l => `<button type="button" class="chip" data-lap="${esc(l.id)}">📍 ${esc(l.nama)}</button>`).join('')}</div>` : '');
  };
  const lipat = (kepala, isi) => isi ? `<details><summary>${kepala}</summary>${isi}</details>` : kepala;
  const pos = x => pt('pos', JENIS[x.jenis]?.[0] || '•', `<div class="pt-kartu">${lipat(`<small>${[x.tahun, JENIS[x.jenis]?.[1]].filter(Boolean).map(esc).join(' · ')}</small><b>${esc(x.judul)}</b>${x.tempat ? `<small>${esc(x.tempat)}</small>` : ''}`, rincian(x))}</div>`);
  box.innerHTML = `${ajakMasuk()}
  <div class="jalur-kotak"><svg class="jalur-svg" aria-hidden="true"><path class="jalur-depan"/><path class="jalur-lewat"/></svg>
  <ol class="jalur">
    ${pt('puncak', '🏔', `<div class="pt-kartu"><small>Puncak</small><b>${esc(p.puncak)}</b></div>`)}
    ${aktif.length ? aktif.map(quest).join('') : pt('kosong', '＋', `<a class="pt-kartu" href="#/radar/pelacak"><small>Langkah berikutnya</small><b>Pilih satu lamaran jadi quest</b><small>Di Pelacak, buka satu lamaran lalu ketuk “Jadikan quest”.</small></a>`)}
    ${pt('sini', '🎒', `<div class="pt-kartu">${lipat(`<small>${['Kamu di sini', p.kini.tahun].filter(Boolean).map(esc).join(' · ')}</small><b>${esc(p.sekarang)}</b>`, rincian(p.kini))}<a class="pt-belajar" href="#/learn"><span class="progress"><i style="width:${core.length ? done / core.length * 100 : 0}%"></i></span><small>${done}/${core.length} pelajaran di Belajar →</small></a></div>`)}
    ${tuntas.map(t => pt('qdone', '🏅', `<a class="pt-kartu" href="#/radar/pelacak/${encodeURIComponent(t.id)}"><small>Quest tuntas</small><b>${esc(t.title)}</b></a>`)).join('')}
    ${[...p.pos].reverse().map(pos).join('')}
  </ol></div>
  <div class="row" style="margin-top:16px"><button class="btn sm soft" id="petaUbah" type="button">✎ Ubah pos di peta</button></div>`;
  $('#petaUbah', box).onclick = () => editor(() => gambar(el));
  $$('[data-lap]', box).forEach(b => b.onclick = () => { fokus = b.dataset.lap; buka(el, 'lapangan'); $('.peta-tab', el).scrollIntoView({ block: 'start' }); });

  // jalur digambar menyusuri ikon, jadi ikut memanjang saat kartu dibuka
  const kotak = $('.jalur-kotak', box), svg = $('.jalur-svg', box);
  const tarik = () => {
    const k = kotak.getBoundingClientRect();
    const titik = $$('.pt', kotak).map(li => { const r = $('.pt-ikon', li).getBoundingClientRect(); return { x: r.left - k.left + r.width / 2, y: r.top - k.top + r.height / 2, sini: li.classList.contains('pt-sini') }; });
    const i = titik.findIndex(t => t.sini);
    svg.setAttribute('viewBox', `0 0 ${k.width} ${k.height}`);
    $('.jalur-depan', svg).setAttribute('d', jalurD(titik.slice(0, i + 1)));
    $('.jalur-lewat', svg).setAttribute('d', jalurD(titik.slice(i)));
  };
  const ro = new ResizeObserver(tarik); ro.observe(kotak); tarik();
  bersihkan = () => ro.disconnect();
}
function jalurD(t) {
  return t.map((b, i) => {
    if (!i) return `M${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
    const a = t[i - 1], my = ((a.y + b.y) / 2).toFixed(1);
    return `C${a.x.toFixed(1)} ${my} ${b.x.toFixed(1)} ${my} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
  }).join('');
}

/* ---------- Lapangan: peta Nusantara ---------- */
const SEMUA = [{ x: 12, y: 12 }, { x: 484, y: 178 }];   // Sabang sampai Merauke
function isiLapangan(box) {
  const p = peta(), lap = p.lapangan.map(l => ({ ...l, ...proyeksi(l.lat, l.lon) }));
  const urut = [...lap].sort((a, b) => a.lon - b.lon);
  const kartu = l => `<button type="button" class="lap-kartu" data-id="${esc(l.id)}"><small>${[l.tahun, l.wilayah].filter(Boolean).map(esc).join(' · ')}</small><b>${esc(l.nama)}</b><span>${esc(l.judul)}</span>${l.peran ? `<small>${esc(l.peran)}</small>` : ''}</button>`;
  box.innerHTML = `${ajakMasuk()}
  <div class="lap-atas"><p class="lap-kalimat">${urut.length > 1 ? `<b>${urut.length} tempat</b>, dari ${esc(urut[0].nama)} di barat sampai ${esc(urut[urut.length - 1].nama)} di timur.` : ''}</p><button type="button" class="btn sm soft lap-semua">↺ Semua</button></div>
  <div class="lap-peta"><svg aria-hidden="true" preserveAspectRatio="none"><defs><clipPath id="lapPulau"><path d="${INDONESIA}"/></clipPath></defs>
    <path class="lap-tetangga" d="${TETANGGA}"/><path class="lap-darat" d="${INDONESIA}"/>
    <image class="lap-lukisan" href="assets/rimba-kecil.webp" x="0" y="-190" width="480" height="646" preserveAspectRatio="xMidYMid slice" clip-path="url(#lapPulau)"/>
    <path class="lap-garis" d="${INDONESIA}"/></svg>
    <div class="lap-titik"></div></div>
  <div class="lap-daftar">${[...lap].sort((a, b) => akhir(b.tahun) - akhir(a.tahun)).map(kartu).join('')}</div>
  ${p.luar.length ? `<h2 class="lap-luar-j">Di luar Nusantara</h2><div class="lap-luar">${p.luar.map(l => `<div><small>${esc(l.tahun)}</small><b>${esc(l.nama)}</b><span>${esc(l.judul)}</span></div>`).join('')}</div>` : ''}`;

  const kotak = $('.lap-peta', box), svg = $('svg', kotak), wadah = $('.lap-titik', kotak), semua = $('.lap-semua', box);
  const tenang = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let v = null, raf = 0, sasaran = SEMUA, opsi = { tepi: 4 };
  const ukuran = () => ({ W: kotak.clientWidth, H: kotak.clientHeight });
  const layar = t => { const { W, H } = ukuran(); return { x: (t.x - v.x) / v.w * W, y: (t.y - v.y) / v.h * H }; };
  const pasang = () => {
    kotak.classList.toggle('dekat', v.w < 260);   // lukisannya kabur kalau diperbesar jauh
    svg.setAttribute('viewBox', `${v.x} ${v.y} ${v.w} ${v.h}`);
    wadah.innerHTML = kelompok(lap.map(l => ({ l, ...layar(l) }))).map(g => {
      const satu = g.isi.length === 1 ? g.isi[0].l : null, on = g.isi.some(t => t.l.id === fokus);
      const { W } = ukuran(), sisi = g.x > W * .68 ? ' kiri' : '';
      return `<button type="button" class="lap-pin${satu ? '' : ' banyak'}${on ? ' on' : ''}${sisi}" style="left:${g.x.toFixed(1)}px;top:${g.y.toFixed(1)}px" data-isi="${esc(g.isi.map(t => t.l.id).join(' '))}" aria-label="${esc(satu ? satu.nama : g.isi.length + ' tempat: ' + g.isi.map(t => t.l.nama).join(', '))}"><i>${satu ? '' : g.isi.length}</i>${satu && on ? `<span>${esc(satu.nama)}</span>` : ''}</button>`;
    }).join('');
  };
  const ke = (titik, o = {}, langsung) => {
    sasaran = titik; opsi = o; semua.classList.toggle('sembunyi', titik === SEMUA);
    const { W, H } = ukuran(); if (!W || !H) return;
    const b = bingkai(titik, W / H, o), a = v; cancelAnimationFrame(raf);
    if (!a || langsung || tenang) { v = b; pasang(); return; }
    const t0 = performance.now(), jalan = now => {
      const t = Math.min(1, (now - t0) / 620), e = 1 - Math.pow(1 - t, 3);
      v = { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e, w: a.w + (b.w - a.w) * e, h: a.h + (b.h - a.h) * e };
      pasang(); if (t < 1) raf = requestAnimationFrame(jalan);
    };
    raf = requestAnimationFrame(jalan);
  };
  const pilih = (id, langsung) => {
    const l = lap.find(x => x.id === id); if (!l) return;
    fokus = id; $$('.lap-kartu', box).forEach(k => { k.classList.toggle('on', k.dataset.id === id); k.setAttribute('aria-pressed', String(k.dataset.id === id)); });
    ke([l], { minW: 64 }, langsung);
  };
  const lepas = () => { fokus = null; $$('.lap-kartu', box).forEach(k => { k.classList.remove('on'); k.setAttribute('aria-pressed', 'false'); }); ke(SEMUA, { tepi: 4 }); };
  semua.onclick = lepas;
  wadah.onclick = e => {
    const b = e.target.closest('[data-isi]'); if (!b) return;
    const ids = b.dataset.isi.split(' ');
    if (ids.length > 1) { ke(lap.filter(l => ids.includes(l.id)), { tepi: 6, minW: 14 }); return; }
    pilih(ids[0]);
    $('.lap-kartu.on', box)?.scrollIntoView({ block: 'nearest', behavior: tenang ? 'auto' : 'smooth' });
  };
  $$('.lap-kartu', box).forEach(k => { k.setAttribute('aria-pressed', 'false'); k.onclick = () => { if (k.dataset.id === fokus) return lepas(); pilih(k.dataset.id); kotak.scrollIntoView({ block: 'nearest', behavior: tenang ? 'auto' : 'smooth' }); }; });
  const ro = new ResizeObserver(() => { if (v) ke(sasaran, opsi, true); }); ro.observe(kotak);
  ke(SEMUA, { tepi: 4 }, true);
  if (fokus) pilih(fokus);
  bersihkan = () => { ro.disconnect(); cancelAnimationFrame(raf); };
}
const akhir = t => { const n = String(t || '').match(/\d{4}/g); return /sekarang/i.test(t) ? 9999 : n ? Number(n[n.length - 1]) : 9998; };

/* ---------- Bekal: yang sudah ada di ransel untuk lamaran ---------- */
function isiBekal(box) {
  const { bekal } = peta(), ada = Object.keys(RAK).filter(k => bekal[k].length);
  if (!ada.length) { box.innerHTML = ajakMasuk() || `<div class="empty">Tulisan, hibah, dan konferensimu akan terkumpul di sini.</div>`; return; }
  box.innerHTML = `<div class="row between bekal-atas"><p class="muted">Yang sudah kamu punya untuk lamaran.</p><button class="btn sm soft" type="button" id="bekalSalin">Salin semuanya</button></div>
  ${ada.map(k => `<section class="bekal-rak"><h2>${RAK[k][0]} ${RAK[k][1]} <small>${bekal[k].length}</small></h2><ul>${bekal[k].map(x => `<li><small>${esc(x.tahun)}</small><div>${x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.judul)}</a>` : `<b>${esc(x.judul)}</b>`}${x.tempat ? `<small>${esc(x.tempat)}</small>` : ''}</div></li>`).join('')}</ul></section>`).join('')}`;
  $('#bekalSalin', box).onclick = () => copyText(bekalTeks(bekal));
}

/* ---------- penyunting pos ---------- */
function editor(onChange) {
  let p = peta(), pos = p.pos.map(x => ({ ...x }));
  modal(`<div class="row between"><h2 style="margin:0">Ubah peta</h2><button class="btn sm ghost" data-close>Tutup</button></div>
    <p class="muted small">Pos paling atas = yang paling dekat dengan posisimu sekarang.</p>
    <label class="f" for="pePuncak">Puncak</label><input id="pePuncak" value="${esc(p.puncak)}">
    <label class="f" for="peSini">Posisimu sekarang</label><input id="peSini" value="${esc(p.sekarang)}">
    <h3 style="margin-top:14px">Pos yang sudah dilewati</h3><div id="pePos"></div>
    <div class="row" style="margin-top:8px"><button class="btn sm soft" id="peTambah" type="button">＋ Tambah pos</button>
    ${p.belumDipasang.length ? `<button class="btn sm ghost" id="peProfil" type="button">＋ ${p.belumDipasang.length} pos dari profilmu</button>` : ''}</div>
    <div class="row between" style="margin-top:18px"><span></span><button class="btn" id="peSimpan" type="button">Simpan peta</button></div>`, (m, close) => {
    const draw = () => {
      // ditampilkan terbalik: yang terbaru di atas
      $('#pePos', m).innerHTML = pos.map((x, i) => ({ x, i })).reverse().map(({ x, i }) => `<div class="pe-row" data-i="${i}">
        <input class="pe-judul" aria-label="Nama pos" value="${esc(x.judul)}" placeholder="Nama pos">
        <div class="pe-sub"><input class="pe-tahun" aria-label="Tahun" value="${esc(x.tahun || '')}" placeholder="Tahun">
        <select class="pe-jenis" aria-label="Jenis">${Object.entries(JENIS).map(([k, [ic, l]]) => `<option value="${k}" ${k === x.jenis ? 'selected' : ''}>${ic} ${l}</option>`).join('')}</select>
        <button class="btn sm ghost" data-naik type="button" aria-label="Lebih baru">↑</button><button class="btn sm ghost" data-turun type="button" aria-label="Lebih lama">↓</button>
        <button class="btn sm ghost danger" data-hapus type="button" aria-label="Hapus pos">✕</button></div></div>`).join('') || '<p class="muted small">Belum ada pos.</p>';
      $$('.pe-row', m).forEach(r => {
        const i = +r.dataset.i;
        $('.pe-judul', r).oninput = e => { pos[i].judul = e.target.value; };
        $('.pe-tahun', r).oninput = e => { pos[i].tahun = e.target.value; };
        $('.pe-jenis', r).onchange = e => { pos[i].jenis = e.target.value; };
        $('[data-naik]', r).onclick = () => { if (i < pos.length - 1) { [pos[i], pos[i + 1]] = [pos[i + 1], pos[i]]; draw(); } };
        $('[data-turun]', r).onclick = () => { if (i > 0) { [pos[i], pos[i - 1]] = [pos[i - 1], pos[i]]; draw(); } };
        $('[data-hapus]', r).onclick = () => { pos.splice(i, 1); draw(); };
      });
    };
    draw();
    $('#peTambah', m).onclick = () => { pos.push({ id: uid(), judul: '', tahun: '', jenis: 'kerja' }); draw(); $('.pe-judul', m)?.focus(); };
    if ($('#peProfil', m)) $('#peProfil', m).onclick = e => { pos.push(...p.belumDipasang.map(x => ({ ...x }))); e.target.remove(); draw(); };
    $('#peSimpan', m).onclick = () => {
      simpanPeta(pt => {
        pt.pos = pos.filter(x => String(x.judul).trim()).map(x => ({ ...x, judul: x.judul.trim() }));
        pt.puncak = $('#pePuncak', m).value.trim() || 'PhD';
        pt.sekarang = $('#peSini', m).value.trim();
      });
      toast('Peta tersimpan'); close(); onChange();
    };
  });
}
