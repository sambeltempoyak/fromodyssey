// Peta perjalanan: jalur setapak dari pos-pos yang sudah dilewati, "kamu di sini", quest aktif, sampai puncak (PhD).
// Data: S().peta = { pos: [{id, judul, tahun, jenis}], puncak, edited } (bagian baru; tidak mengganti kunci lama).
// Quest = lamaran di Pelacak yang Berta tandai sendiri (tracker[i].quest = true, lihat radar.js openTracked).
import { S, save, esc, $, $$, toast, daysLeft, daysBetween, today, fmtDate, uid, modal } from './util.js';
import { allLessons } from './tema.js';

export const JENIS = { belajar: ['🎓', 'Studi'], kerja: ['🌿', 'Kerja'], riset: ['🔎', 'Riset'], karya: ['✍️', 'Karya'] };
// Pos awal diambil dari profil publik (config/profil.md); baru disimpan kalau Berta mengubahnya,
// supaya perangkat yang belum sinkron tidak menimpa peta yang sudah ia sunting.
const AWAL = [
  { id: 'awal-ui', judul: 'S1 Antropologi, Universitas Indonesia', tahun: '', jenis: 'belajar' },
  { id: 'awal-sokola', judul: 'Sokola Institute: pendidikan masyarakat adat', tahun: '', jenis: 'kerja' },
  { id: 'awal-uva', judul: 'Asisten riset proyek doktoral UvA (Orang Rimba)', tahun: '', jenis: 'riset' },
  { id: 'awal-anu', judul: 'Master of Anthropology & Planetary Futures, ANU', tahun: '2026', jenis: 'belajar' },
];
const SEKARANG = 'Research, KM & Campaign Manager, Sokola';

export function peta() {
  const p = S().peta && typeof S().peta === 'object' ? S().peta : {};
  return { pos: p.edited && Array.isArray(p.pos) ? p.pos : AWAL, puncak: p.puncak || 'PhD berdana penuh', sekarang: p.sekarang || SEKARANG };
}
function simpanPeta(ubah) {
  const cur = peta();
  S().peta = { pos: cur.pos.map(x => ({ ...x })), puncak: cur.puncak, sekarang: cur.sekarang, edited: true };
  ubah(S().peta); save();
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

/* ---------- jalur: titik-titik dari bawah ke atas ---------- */
function titik() {
  const p = peta();
  const lewat = p.pos.map(x => ({ k: 'pos', x }));
  const selesai = quests().filter(t => t.stage === 'Outcome').map(t => ({ k: 'qdone', t }));
  const aktif = questAktif().map(t => ({ k: 'quest', t }));
  return [...lewat, ...selesai, { k: 'sini' }, ...aktif, { k: 'puncak' }];
}
const GAP = 96, W = 340;
function koord(n) {
  // bawah ke atas, berkelok kiri-kanan
  const H = (n - 1) * GAP + 84;   // 44 di atas puncak, 40 di bawah pos pertama
  return { H, pts: Array.from({ length: n }, (_, i) => ({ x: W / 2 + Math.sin(i * 1.15 + 0.9) * 95, y: H - 40 - i * GAP })) };
}
function jalurD(pts) {
  if (!pts.length) return '';
  let d = `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], my = (a.y + b.y) / 2;
    d += ` C${a.x.toFixed(1)} ${my.toFixed(1)}, ${b.x.toFixed(1)} ${my.toFixed(1)}, ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
  }
  return d;
}
// pecah judul jadi paling banyak dua baris
function bungkus(s, n) {
  const kata = String(s || '').split(/\s+/); const out = [''];
  for (const k of kata) {
    const cur = out[out.length - 1];
    if (!cur || (cur + ' ' + k).length <= n) out[out.length - 1] = cur ? cur + ' ' + k : k;
    else if (out.length < 2) out.push(k);
    else { out[1] = potong(out[1] + ' ' + k, n); break; }
  }
  return out.map(t => potong(t, n));
}
const potong = (s, n = 26) => { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

function label(node, pt) {
  const kanan = pt.x <= W / 2;
  const x = kanan ? pt.x + 24 : pt.x - 24, anchor = kanan ? 'start' : 'end';
  let a = '', b = '';
  if (node.k === 'pos') { a = node.x.judul; b = [JENIS[node.x.jenis]?.[1], node.x.tahun].filter(Boolean).join(' · '); }
  else if (node.k === 'qdone') { a = node.t.title; b = 'Quest tuntas'; }
  else if (node.k === 'sini') { a = 'Kamu di sini'; b = peta().sekarang; }
  else if (node.k === 'quest') {
    const t = node.t, dn = t.steps.filter(s => s.done).length, dl = daysLeft(t.deadline);
    a = '⚔ ' + t.title; b = `${dn}/${t.steps.length} langkah${dl != null ? ' · ' + (dl < 0 ? 'tenggat lewat' : dl + ' hari lagi') : ''}`;
  } else { a = '🏔 ' + peta().puncak; b = 'Puncak'; }
  const ruang = kanan ? W - x : x;   // lebar yang tersedia sampai tepi kartu
  const baris = bungkus(a, Math.floor(ruang / 7.4));
  const y0 = pt.y - (baris.length - 1) * 8;
  return baris.map((t, j) => `<text class="pt-a" x="${x.toFixed(1)}" y="${(y0 - 2 + j * 16).toFixed(1)}" text-anchor="${anchor}">${esc(t)}</text>`).join('') +
    `<text class="pt-b" x="${x.toFixed(1)}" y="${(y0 + 14 + (baris.length - 1) * 16).toFixed(1)}" text-anchor="${anchor}">${esc(potong(b, Math.floor(ruang / 6.2)))}</text>`;
}

function petaSvg() {
  const nodes = titik();
  const { H, pts } = koord(nodes.length);
  const iSini = nodes.findIndex(n => n.k === 'sini');
  const icon = n => n.k === 'pos' ? (JENIS[n.x.jenis]?.[0] || '•') : n.k === 'qdone' ? '🏅' : n.k === 'sini' ? '🎒' : n.k === 'quest' ? '⚔' : '🏔';
  const href = n => n.k === 'quest' || n.k === 'qdone' ? `#/radar/pelacak/${encodeURIComponent(n.t.id)}` : n.k === 'pos' ? `#peta-ubah` : '';
  const body = nodes.map((n, i) => {
    const pt = pts[i], r = n.k === 'puncak' ? 24 : n.k === 'sini' ? 20 : 16;
    const kls = `pt pt-${n.k}`;
    const isi = `<circle class="pt-c" cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${r}"/>
      <text class="pt-i" x="${pt.x.toFixed(1)}" y="${(pt.y + 6).toFixed(1)}" text-anchor="middle" aria-hidden="true">${icon(n)}</text>${label(n, pt)}`;
    const h = href(n);
    return h ? `<a class="${kls}" href="${h}">${isi}</a>` : `<g class="${kls}">${isi}</g>`;
  }).join('');
  return `<svg class="peta-svg" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="petaT petaD">
    <title id="petaT">Peta perjalanan menuju ${esc(peta().puncak)}</title>
    <desc id="petaD">${nodes.length - 2} pos dari bawah ke atas: pos yang sudah dilewati, posisimu sekarang, ${questAktif().length} quest aktif, lalu puncak.</desc>
    <path class="jalur-depan" d="${jalurD(pts.slice(iSini))}"/>
    <path class="jalur-lewat" d="${jalurD(pts.slice(0, iSini + 1))}"/>
    ${body}</svg>`;
}

export function renderPeta(el) {
  const s = S(), lv = level();
  const core = allLessons().filter(l => !l.unit.claude);
  const done = core.filter(l => s.lessons[l.id]?.done).length;
  const aktif = questAktif();
  el.innerHTML = `
  <div class="eyebrow">Peta perjalanan</div>
  <h1>Menuju puncak: ${esc(peta().puncak)}</h1>
  <p class="lede">Jalur setapakmu dari bawah ke atas. Yang sudah dilewati berwarna, yang di depan masih putus-putus. Quest muncul di sini kalau kamu memilihnya di Pelacak.</p>
  <div class="statline peta-stats">
    <div class="stat"><b>Lv ${lv.n}</b><small>${lv.isi}/100 XP ke Lv ${lv.n + 1}</small></div>
    <div class="stat"><b>🌱 ${hariAktif()}/7</b><small>hari aktif minggu ini</small></div>
    <div class="stat"><b>⚔ ${aktif.length}</b><small>quest aktif</small></div>
  </div>
  <div class="card peta-card">${petaSvg()}</div>
  <div class="grid g2" style="margin-top:16px">
    <a class="card leaf peta-bekal" href="#/learn"><div class="eyebrow">Bekal dari Belajar</div><b class="head">${done}/${core.length} pelajaran</b>
      <div class="progress" style="margin:8px 0"><i style="width:${core.length ? done / core.length * 100 : 0}%"></i></div><small class="muted">Lanjut jalur setapak →</small></a>
    <div class="card"><div class="eyebrow">Quest</div>
      ${aktif.length ? aktif.slice(0, 3).map(t => `<a class="quest-row" href="#/radar/pelacak/${encodeURIComponent(t.id)}"><b>⚔ ${esc(t.title)}</b><small class="muted">${t.deadline ? 'tenggat ' + fmtDate(t.deadline) : 'tanpa tenggat'}</small></a>`).join('')
        : `<p class="muted" style="margin:4px 0 10px">Belum ada quest. Buka <b>Peluang → Pelacak</b>, ketuk satu lamaran, lalu pilih <b>⚔ Jadikan quest</b>.</p>`}
      <a class="btn sm ghost" href="#/radar/pelacak">Ke Pelacak</a></div>
  </div>
  <div class="row" style="margin-top:16px"><button class="btn sm soft" id="petaUbah" type="button">✎ Ubah pos di peta</button></div>`;
  $('#petaUbah', el).onclick = () => editor(() => renderPeta(el));
  $$('a[href="#peta-ubah"]', el).forEach(a => a.onclick = e => { e.preventDefault(); editor(() => renderPeta(el)); });
}

/* ---------- penyunting pos ---------- */
function editor(onChange) {
  let p = peta(), pos = p.pos.map(x => ({ ...x }));
  modal(`<div class="row between"><h2 style="margin:0">Ubah peta</h2><button class="btn sm ghost" data-close>Tutup</button></div>
    <p class="muted small">Pos paling atas = yang paling dekat dengan posisimu sekarang.</p>
    <label class="f" for="pePuncak">Puncak</label><input id="pePuncak" value="${esc(p.puncak)}">
    <label class="f" for="peSini">Posisimu sekarang</label><input id="peSini" value="${esc(p.sekarang)}">
    <h3 style="margin-top:14px">Pos yang sudah dilewati</h3><div id="pePos"></div>
    <button class="btn sm soft" id="peTambah" type="button" style="margin-top:8px">＋ Tambah pos</button>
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
