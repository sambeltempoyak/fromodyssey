// Kanvas (#/kanvas): semua artifak Claude milik Berta, ditata ke folder per tema di atas satu kanvas.
// Data: Drive 99 Sistem/artifak.json (dimuat setelah login), dicadangkan di browser untuk luring.
// Seret kartu ke folder lain (komputer) atau ketuk ⋯ (HP) untuk memindah; perubahan disimpan balik ke Drive.
import { esc, $, $$, toast, modal } from './util.js';
import * as drive from './drive.js';
import { TYPES, normalize, groupBoard, countByType, moveItem, addFolder, editFolder, removeFolder } from './kanvas-data.js';
import { tabBerkas } from './ruang.js';

const FILE = drive.DIR.sys + '/artifak.json';
const CACHE_KEY = 'fromodyssey.artifak';
const VIEW_KEY = 'fromodyssey.artifak.view';

let db = null;
let token = 0;
const ui = { q: '', type: 'all', view: 'kanvas', shut: {} };
try { ui.view = localStorage.getItem(VIEW_KEY) === 'daftar' ? 'daftar' : 'kanvas'; } catch (_) {}

const fmtD = d => { if (!d) return ''; const x = new Date(d + 'T00:00:00'); return isNaN(x) ? d : x.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }); };
const readCache = () => { try { const j = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null'); return j ? normalize(j) : null; } catch (_) { return null; } };
const writeCache = d => { try { localStorage.setItem(CACHE_KEY, JSON.stringify(d)); } catch (_) {} };

/** Untuk js/claude.js: ('item', id) -> {item, folder} · ('folder', id) -> {folder, items}. Null kalau tidak ada. */
export function kanvasLookup(kind, id) {
  const d = db || readCache(); if (!d) return null;
  if (kind === 'item') { const item = d.items.find(i => i.id === id); return item ? { item, folder: d.folders.find(f => f.id === item.folder) || null } : null; }
  const folder = d.folders.find(f => f.id === id);
  return folder ? { folder, items: d.items.filter(i => i.folder === id) } : null;
}

export function renderKanvas(el) {
  const my = ++token;
  el.innerHTML = `
  <div class="kv-head">
    <div>
      <div class="eyebrow">Berkas</div>
      <h1>Lemari artifak</h1>
      <p class="lede" style="margin-bottom:0">Semua yang pernah kita bikin di Claude, ditata per tema. Ketuk kartu untuk membukanya, seret ke folder lain kalau rumahnya kurang pas.</p>
    </div>
  </div>
  ${tabBerkas('kanvas')}
  <div id="kvBody"><p class="muted">Membuka lemari…</p></div>`;
  const body = $('#kvBody', el);
  const alive = () => my === token && body.isConnected;

  db = readCache();
  if (db) paint(body);
  if (!drive.connected()) { if (!db) emptyState(body, 'login'); return; }
  drive.getText(FILE).then(t => {
    if (!alive()) return;
    if (t == null) { if (!db) emptyState(body, 'nofile'); return; }
    let fresh;
    try { fresh = normalize(JSON.parse(t)); } catch (e) { toast('artifak.json di Drive tidak terbaca. Pakai salinan terakhir dulu.'); if (!db) emptyState(body, 'nofile'); return; }
    db = fresh; writeCache(db); paint(body);
  }).catch(e => { if (!alive()) return; toast(e.message); if (!db) emptyState(body, 'error', e.message); });
}

function emptyState(body, why, msg = '') {
  const txt = {
    login: `Lemari artifakmu tersimpan di Drive, jadi perlu masuk dulu. <a href="#/settings">Masuk dengan Google di halaman Aku</a>, lalu kembali ke sini.`,
    nofile: `Belum ada daftar artifak di Drive. Minta Claude: <i>"perbarui kanvas artifak fromodyssey"</i>, nanti semuanya muncul di sini.`,
    error: `Drive belum bisa dijangkau (${esc(msg)}). Coba lagi sebentar.`,
  }[why];
  body.innerHTML = `<div class="empty kv-empty"><div class="kv-empty-ico" aria-hidden="true">🗃️</div><p>${txt}</p></div>`;
}

async function persist(next, msg) {
  db = next; writeCache(db);
  const body = $('#kvBody'); if (body) paint(body);
  if (!drive.connected()) { toast(msg + ' (di browser ini saja; masuk dulu supaya tersimpan ke Drive)'); return; }
  try { await drive.putText(FILE, JSON.stringify({ ...db, updated: db.updated, edited: new Date().toISOString() }, null, 2), 'application/json'); toast(msg); }
  catch (e) { toast('Tersimpan di browser, tapi gagal ke Drive: ' + e.message); }
}

/* ---------------- gambar ---------------- */
function paint(body) {
  const counts = countByType(db.items);
  const typeChips = [['all', `Semua · ${db.items.length}`], ...Object.keys(TYPES).filter(t => counts[t]).map(t => [t, `${TYPES[t].icon} ${TYPES[t].label} · ${counts[t]}`])];
  body.innerHTML = `
  <div class="kv-bar">
    <label class="kv-search"><span class="sr-only">Cari artifak</span><input type="search" id="kvQ" placeholder="Cari judul… (mis. Sumba, zine, TdH)" value="${esc(ui.q)}"></label>
    <div class="seg" role="group" aria-label="Tampilan">
      <button type="button" data-view="kanvas" class="${ui.view === 'kanvas' ? 'on' : ''}" aria-pressed="${ui.view === 'kanvas'}">🗺 Kanvas</button>
      <button type="button" data-view="daftar" class="${ui.view === 'daftar' ? 'on' : ''}" aria-pressed="${ui.view === 'daftar'}">☰ Daftar</button>
    </div>
  </div>
  <div class="row kv-chips" role="group" aria-label="Saring jenis">${typeChips.map(([t, l]) => `<button type="button" class="chip ${ui.type === t ? 'on' : ''}" data-type="${t}" aria-pressed="${ui.type === t}">${esc(l)}</button>`).join('')}</div>
  <div id="kvView"></div>
  <p class="muted kv-foot">${db.items.length} artifak · ${db.folders.length} folder${db.updated ? ' · daftar dari Claude per ' + esc(fmtD(db.updated)) : ''}. Ada artifak baru? Minta Claude <i>"perbarui kanvas artifak fromodyssey"</i>.</p>`;

  const q = $('#kvQ', body);
  q.oninput = () => { ui.q = q.value; drawView(body); };
  $$('[data-type]', body).forEach(b => b.onclick = () => { ui.type = b.dataset.type; $$('[data-type]', body).forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); drawView(body); });
  $$('[data-view]', body).forEach(b => b.onclick = () => { ui.view = b.dataset.view; try { localStorage.setItem(VIEW_KEY, ui.view); } catch (_) {} paint(body); });
  drawView(body);
}

function drawView(body) {
  const box = $('#kvView', body);
  const zones = groupBoard(db, ui);
  if (!zones.length) { box.innerHTML = `<div class="empty">Tidak ada yang cocok dengan saringan ini.</div>`; return; }
  box.innerHTML = ui.view === 'daftar' ? listHTML(zones) : boardHTML(zones, box.clientWidth);
  wire(box);
}

// gambar ulang kolom kalau lebar layar berubah cukup jauh
let lastCols = '';
const colsKey = w => [w >= 2 * 330 + 120, Math.floor(w / 300)].join(':');
window.addEventListener('resize', () => {
  clearTimeout(window.__kvRz);
  window.__kvRz = setTimeout(() => {
    const body = document.getElementById('kvBody'); const box = body && document.getElementById('kvView');
    if (!box || !db || ui.view !== 'kanvas') return;
    const k = colsKey(box.clientWidth); if (k !== lastCols) drawView(body);
  }, 180);
});

/** Bagi folder ke n kolom: urutan tetap, kolom terpendek diisi dulu (bobot = kepala + jumlah kartu). */
export function balance(folders, n) {
  const cols = Array.from({ length: Math.max(1, n) }, () => ({ h: 0, f: [] }));
  folders.forEach(f => { const c = cols.reduce((a, b) => (b.h < a.h ? b : a)); c.f.push(f); c.h += 1.6 + (ui.shut[f.id] ? 0 : Math.max(1, f.items.length)); });
  return cols.map(c => c.f).filter(c => c.length);
}

const tileHTML = i => `
  <div class="kv-tile" draggable="true" data-item="${esc(i.id)}">
    <a class="kv-open" href="${esc(i.url || '#')}" ${i.url ? 'target="_blank" rel="noopener"' : 'aria-disabled="true"'}>
      <span class="kv-ty">${TYPES[i.type].icon} ${TYPES[i.type].label}</span>
      <b>${esc(i.title)}</b>
      <small>${esc(fmtD(i.updated))}${i.note ? ' · ' + esc(i.note) : ''}</small>
    </a>
    <button type="button" class="kv-more" data-move="${esc(i.id)}" aria-label="Pindahkan ${esc(i.title)} ke folder lain">⋯</button>
  </div>`;

function boardHTML(zones, width) {
  lastCols = colsKey(width);
  const pad = width > 820 ? 56 : 28;
  const inner = Math.max(260, width - pad);
  const twoUp = inner >= 2 * 330 + 30;                       // zona ke-2 dst. berdampingan?
  const colsIn = (zi) => {
    const zw = zi === 0 || !twoUp ? inner : (inner - 30) / 2;
    return Math.max(1, Math.floor((zw + 18) / (260 + 18)));
  };
  return `<div class="kv-board">${zones.map((z, zi) => `
    <section class="kv-zone" aria-labelledby="kvz-${esc(z.id)}">
      <header class="kv-zone-h">
        <h2 id="kvz-${esc(z.id)}" class="hand">${esc(z.name)}</h2>
        ${z.hint ? `<small>${esc(z.hint)}</small>` : ''}
        <button type="button" class="btn sm ghost kv-add" data-addfolder="${esc(z.id)}">＋ Folder</button>
      </header>
      <div class="kv-folders">${balance(z.folders, colsIn(zi)).map(col => `<div class="kv-col">${col.map(f => {
        const shut = !!ui.shut[f.id];
        return `
        <article class="kv-folder ${shut ? 'shut' : ''}" style="--fc:var(--${esc(f.color)})" data-drop="${esc(f.id)}"><div class="kv-card">
          <div class="kv-fh">
            <button type="button" class="kv-tog" data-toggle="${esc(f.id)}" aria-expanded="${!shut}">
              <span class="kv-emo" aria-hidden="true">${esc(f.emoji)}</span>
              <span class="kv-ft"><b>${esc(f.name)}</b>${f.blurb ? `<small>${esc(f.blurb)}</small>` : ''}</span>
              <span class="kv-n" title="${f.total} artifak">${f.items.length}</span>
            </button>
            <button type="button" class="kv-more" data-editfolder="${esc(f.id)}" aria-label="Ubah folder ${esc(f.name)}">✎</button>
          </div>
          <div class="kv-tiles">${f.items.length ? f.items.map(tileHTML).join('') : `<div class="kv-hole">Seret kartu ke sini</div>`}</div>
        </div></article>`; }).join('')}</div>`).join('')}
      </div>
    </section>`).join('')}</div>`;
}

function listHTML(zones) {
  const rows = zones.flatMap(z => z.folders.flatMap(f => f.items.map(i => ({ i, f }))))
    .sort((a, b) => (b.i.updated || '').localeCompare(a.i.updated || ''));
  return `<div class="kv-list">${rows.map(({ i, f }) => `
    <div class="kv-row" data-item="${esc(i.id)}">
      <span class="kv-row-ico" aria-hidden="true">${TYPES[i.type].icon}</span>
      <a class="kv-row-t" href="${esc(i.url || '#')}" ${i.url ? 'target="_blank" rel="noopener"' : ''}><b>${esc(i.title)}</b><small>${esc(TYPES[i.type].label)} · ${esc(fmtD(i.updated))}</small></a>
      <button type="button" class="chip kv-fchip" style="--fc:var(--${esc(f.color)})" data-move="${esc(i.id)}" aria-label="Folder: ${esc(f.name)}. Ketuk untuk memindah">${esc(f.emoji)} ${esc(f.name)}</button>
    </div>`).join('')}</div>`;
}

/* ---------------- interaksi ---------------- */
function wire(box) {
  $$('[data-toggle]', box).forEach(b => b.onclick = () => { const id = b.dataset.toggle; ui.shut[id] = !ui.shut[id]; drawView(box.closest('#kvBody')); });
  $$('[data-move]', box).forEach(b => b.onclick = e => { e.preventDefault(); moveDialog(b.dataset.move); });
  $$('[data-addfolder]', box).forEach(b => b.onclick = () => folderDialog(null, b.dataset.addfolder));
  $$('[data-editfolder]', box).forEach(b => b.onclick = () => folderDialog(b.dataset.editfolder));
  $$('a[aria-disabled]', box).forEach(a => a.onclick = e => { e.preventDefault(); toast('Artifak ini belum punya tautan'); });

  // seret & lepas (komputer). Di HP pakai tombol ⋯.
  let dragging = null;
  $$('.kv-tile', box).forEach(t => {
    t.addEventListener('dragstart', e => { dragging = t.dataset.item; t.classList.add('lift'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', dragging); } catch (_) {} });
    t.addEventListener('dragend', () => { t.classList.remove('lift'); dragging = null; $$('.kv-folder.over', box).forEach(f => f.classList.remove('over')); });
  });
  $$('[data-drop]', box).forEach(f => {
    f.addEventListener('dragover', e => { if (!dragging) return; e.preventDefault(); f.classList.add('over'); });
    f.addEventListener('dragleave', e => { if (!f.contains(e.relatedTarget)) f.classList.remove('over'); });
    f.addEventListener('drop', e => {
      e.preventDefault(); f.classList.remove('over');
      const id = dragging || e.dataTransfer.getData('text/plain'); const to = f.dataset.drop;
      const it = db.items.find(i => i.id === id); if (!it || it.folder === to) return;
      const fname = db.folders.find(x => x.id === to)?.name || to;
      persist(moveItem(db, id, to), `Dipindah ke ${fname}`);
    });
  });
}

function moveDialog(itemId) {
  const it = db.items.find(i => i.id === itemId); if (!it) return;
  modal(`<h2>Pindahkan ke…</h2><p class="muted" style="margin-top:0">${esc(it.title)}</p>
    <div class="kv-pick">${db.zones.map(z => {
      const fs = db.folders.filter(f => f.zone === z.id); if (!fs.length) return '';
      return `<div class="eyebrow">${esc(z.name)}</div>${fs.map(f => `<button type="button" class="kv-pick-b ${f.id === it.folder ? 'on' : ''}" style="--fc:var(--${esc(f.color)})" data-to="${esc(f.id)}" ${f.id === it.folder ? 'aria-current="true"' : ''}><span aria-hidden="true">${esc(f.emoji)}</span> ${esc(f.name)}${f.id === it.folder ? ' <small>(sekarang)</small>' : ''}</button>`).join('')}`;
    }).join('')}</div>
    <div class="row" style="margin-top:14px"><button type="button" class="btn ghost" data-close>Batal</button></div>`, (m, close) => {
    $$('[data-to]', m).forEach(b => b.onclick = () => {
      close(); if (b.dataset.to === it.folder) return;
      persist(moveItem(db, itemId, b.dataset.to), `Dipindah ke ${db.folders.find(f => f.id === b.dataset.to)?.name || ''}`);
    });
  });
}

function folderDialog(folderId, zoneId) {
  const f = folderId ? db.folders.find(x => x.id === folderId) : null;
  const zone = f ? f.zone : zoneId;
  const n = f ? db.items.filter(i => i.folder === f.id).length : 0;
  modal(`<h2>${f ? 'Ubah folder' : 'Folder baru'}</h2>
    <div class="kv-form">
      <label>Nama<input type="text" id="kfName" maxlength="60" value="${esc(f ? f.name : '')}" placeholder="mis. Kampanye Sokola"></label>
      <div class="kv-form-2">
        <label>Ikon<input type="text" id="kfEmo" maxlength="4" value="${esc(f ? f.emoji : '📁')}"></label>
        <label>Zona<select id="kfZone">${db.zones.map(z => `<option value="${esc(z.id)}" ${z.id === zone ? 'selected' : ''}>${esc(z.name)}</option>`).join('')}</select></label>
      </div>
      <label>Keterangan singkat<input type="text" id="kfBlurb" maxlength="90" value="${esc(f ? f.blurb : '')}" placeholder="boleh dikosongkan"></label>
    </div>
    <div class="row between" style="margin-top:16px">
      ${f ? `<button type="button" class="btn ghost kv-del" id="kfDel" ${n ? 'disabled title="Pindahkan isinya dulu"' : ''}>Hapus folder${n ? ` (berisi ${n})` : ''}</button>` : '<span></span>'}
      <div class="row"><button type="button" class="btn ghost" data-close>Batal</button><button type="button" class="btn" id="kfOk">${f ? 'Simpan' : 'Buat folder'}</button></div>
    </div>`, (m, close) => {
    const name = $('#kfName', m); name.focus();
    $('#kfOk', m).onclick = () => {
      const patch = { name: name.value, emoji: $('#kfEmo', m).value, zone: $('#kfZone', m).value, blurb: $('#kfBlurb', m).value };
      try {
        if (f) { close(); persist(editFolder(db, f.id, patch), 'Folder diperbarui'); }
        else { const r = addFolder(db, patch); close(); persist(r.db, `Folder "${patch.name.trim()}" dibuat`); }
      } catch (e) { toast(e.message); name.focus(); }
    };
    name.onkeydown = e => { if (e.key === 'Enter') $('#kfOk', m).click(); };
    const del = $('#kfDel', m);
    if (del && !n) del.onclick = () => { try { const next = removeFolder(db, f.id); close(); persist(next, 'Folder dihapus'); } catch (e) { toast(e.message); } };
  });
}
