// Halaman #/perjalanan: Buku Perjalanan — apa yang Claude Berta tahu tentang perjalanannya, dan apa yang Claude tulis balik.
import { S, esc, $, $$, toast, fmtDate, copyText } from './util.js';
import * as drive from './drive.js';
import { openReader } from './reader.js';
import { switches, setSwitch, writeBook, scanNotes, pasteNote, removeNote, collect, bookStatus, BOOK_NAME } from './perjalanan.js';
import { journeyMarkdown, SWITCH_LABELS } from './perjalanan-format.js';

const ICON = { claude: '✦', catatan: '📝', tema: '🪶' };
const when = iso => { if (!iso) return 'belum pernah'; const d = new Date(iso); return isNaN(d) ? iso : d.toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); };

export function renderPerjalanan(el) {
  el.innerHTML = `
  <div class="eyebrow">Buku Perjalanan</div>
  <h1>Yang Claude-mu tahu tentang perjalananmu</h1>
  <p class="lede">Aplikasi menulis satu buku di Drive-mu: lamaran yang sedang jalan, yang sedang kamu pelajari, catatan-catatanmu. Claude-mu membacanya dulu sebelum menjawab, lalu menulis catatan balik setelah obrolan penting. Jadi kamu tidak perlu bercerita ulang dari awal. Kamu yang memutuskan isinya.</p>
  <div class="pj-cols">
    <div class="pj-col"><section class="card" id="pjStatus"></section><section class="card" id="pjNotes"></section></div>
    <div class="pj-col"><section class="card" id="pjConnect"></section><section class="card" id="pjSwitch"></section></div>
  </div>
  <div class="spacer"></div>
  <section class="card" id="pjJejak"></section>`;
  drawStatus(el); drawConnect(el); drawSwitches(el); drawNotes(el); drawJejak(el);
  if (drive.connected()) {
    scanNotes().catch(() => []).then(added => {
      if (el.isConnected && added.length) { toast(`${added.length} catatan baru dari Claude`); drawNotes(el); drawJejak(el); }
      if (!bookStatus().at) return writeBook(true).then(() => el.isConnected && drawStatus(el));
    }).catch(() => {});
  }
}

function drawStatus(el) {
  const box = $('#pjStatus', el); if (!box) return;
  const st = bookStatus();
  if (!drive.connected()) {
    box.innerHTML = `<h2>📔 Bukunya</h2><p class="muted">Bukunya ditulis ke Drive, jadi perlu masuk dulu. <a href="#/settings">Masuk dengan Google di halaman Aku</a>, lalu kembali ke sini.</p>
      <button class="btn ghost" id="pjLook" type="button">Lihat isinya</button>`;
  } else {
    box.innerHTML = `<h2>📔 Bukunya</h2>
      <p class="muted" style="margin-top:0">Berkas <b>${esc(BOOK_NAME)}</b> di Drive (<i>99 Sistem/perjalanan</i>). Ditulis ulang otomatis saat progresmu tersinkron.</p>
      <p style="margin:6px 0 12px">Terakhir ditulis: <b>${esc(when(st.at))}</b></p>
      <div class="row"><button class="btn" id="pjWrite" type="button">Tulis sekarang</button><button class="btn ghost" id="pjLook" type="button">Lihat isinya</button>${st.url ? `<a class="btn ghost" href="${esc(st.url)}" target="_blank" rel="noopener">Buka di Drive ↗</a>` : ''}</div>
      <small class="muted" id="pjMsg" role="status"></small>`;
    $('#pjWrite', box).onclick = async e => {
      const b = e.currentTarget; b.disabled = true; $('#pjMsg', box).textContent = 'Menulis…';
      try { const r = await writeBook(true); if (r.ok) toast('Buku Perjalanan tertulis di Drive'); else toast('Belum bisa menulis: masuk dulu'); }
      catch (err) { toast('Gagal menulis: ' + err.message); }
      if (el.isConnected) drawStatus(el);
    };
  }
  $('#pjLook', box).onclick = async () => {
    const md = journeyMarkdown(await collect());
    openReader({ title: 'Buku Perjalanan', md, key: 'perjalanan', subtitle: 'Yang dibaca Claude-mu', filename: BOOK_NAME });
  };
}

function drawConnect(el) {
  const box = $('#pjConnect', el); if (!box) return;
  box.innerHTML = `<h2>🔗 Sambungkan ke Claude-mu</h2>
    <p class="muted" style="margin-top:0">Sekali saja. Sesudah itu Claude-mu tahu perjalananmu di setiap obrolan, bukan hanya yang dibuka dari aplikasi.</p>
    <ol class="pj-steps">
      <li>Di Claude-mu, nyalakan konektor <b>Google Drive</b> (pengaturan konektor), supaya ia bisa membaca buku dan menulis catatan.</li>
      <li><button class="btn claude-btn sm" id="pjGudang" type="button">✦ Sambungkan ke Gudang-ku</button><br><small class="muted">Membuka Claude-mu dengan pesan yang memintanya menambahkan buku ini ke Gudang-mu, mengikuti aturan Gudang-mu sendiri.</small></li>
      <li>Tempel baris yang ia tuliskan di <b>Settings → Instructions for Claude</b>. Atau pakai baris ini:
        <textarea id="pjLine" rows="4" readonly></textarea>
        <button class="btn sm ghost" id="pjCopyLine" type="button">📋 Salin baris</button></li>
    </ol>`;
  const load = import('./claude.js');
  load.then(m => { const t = $('#pjLine', box); if (t) t.value = m.SETTINGS_LINE; }).catch(() => {});
  $('#pjGudang', box).onclick = () => load.then(m => m.connectGudang()).catch(e => { console.error(e); toast('Jembatan ke Claude belum bisa dimuat'); });
  $('#pjCopyLine', box).onclick = () => copyText($('#pjLine', box).value);
}

function drawSwitches(el) {
  const box = $('#pjSwitch', el); if (!box) return;
  const sw = switches();
  box.innerHTML = `<h2>🌿 Yang boleh dibaca Claude-mu</h2>
    <p class="muted" style="margin-top:0">Matikan yang tidak ingin kamu bagikan. Profil profesionalmu dan catatan dari Claude selalu ada.</p>
    <div class="pj-switches">${Object.entries(SWITCH_LABELS).map(([k, [label, desc]]) => `
      <label class="pj-sw"><input type="checkbox" data-sw="${k}" ${sw[k] ? 'checked' : ''}><span><b>${esc(label)}</b><small>${esc(desc)}</small></span></label>`).join('')}</div>
    <p class="muted" style="font-size:13px;margin-bottom:0">Bukunya ada di folder aplikasi di shared drive Sokola, yang juga bisa dibuka Ejak. Tidak pernah masuk ke repo publik.</p>`;
  $$('[data-sw]', box).forEach(cb => cb.onchange = () => { setSwitch(cb.dataset.sw, cb.checked); toast(cb.checked ? 'Dibagikan ke Claude-mu' : 'Tidak dibagikan lagi'); });
}

function drawNotes(el) {
  const box = $('#pjNotes', el); if (!box) return;
  const notes = (S().catatanClaude || []).slice().sort((a, b) => String(b.at).localeCompare(String(a.at)) || String(b.added).localeCompare(String(a.added)));
  const sec = (h, a) => a && a.length ? `<div class="pj-sec"><b>${h}</b><ul class="plain">${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : '';
  box.innerHTML = `<div class="row between"><h2 style="margin:0">📝 Catatan dari Claude</h2>${drive.connected() ? '<button class="btn sm ghost" id="pjScan" type="button">Periksa Drive</button>' : ''}</div>
    <p class="muted" style="margin-top:6px">Claude-mu menulisnya setelah obrolan penting. Masuk ke buku, jadi obrolan berikutnya tahu.</p>
    <div class="pj-notes">${notes.length ? notes.slice(0, 12).map(n => `
      <article class="pj-note">
        <div class="row between" style="gap:6px"><b class="pj-topik">${esc(n.topik)}</b><small class="muted">${esc(fmtDate(n.at))} · ${n.src === 'drive' ? 'dari Drive' : 'ditempel'}</small></div>
        ${n.terkait ? `<small class="muted">untuk: ${esc(n.terkait)}</small>` : ''}
        ${sec('Diputuskan', n.diputuskan)}${sec('Dikerjakan', n.dikerjakan)}${sec('Berikutnya', n.berikutnya)}${sec('Masih terbuka', n.terbuka)}
        ${!(n.diputuskan.length + n.dikerjakan.length + n.berikutnya.length + n.terbuka.length) && n.isi ? `<p>${esc(n.isi)}</p>` : ''}
        <button class="btn sm ghost" data-rm="${esc(n.id)}" type="button">Hapus dari buku</button>
      </article>`).join('') : '<div class="empty">Belum ada catatan. Setelah kamu membahas sesuatu dengan Claude-mu, catatannya muncul di sini.</div>'}</div>
    <details class="pj-paste"><summary>＋ Tempel catatan dari Claude</summary>
      <label class="sr-only" for="pjIn">Catatan dari Claude</label>
      <textarea id="pjIn" rows="5" placeholder="Tempel bagian “Untuk Buku Perjalanan fromodyssey” dari jawaban Claude (atau seluruh jawabannya)"></textarea>
      <div class="row" style="margin-top:6px"><button class="btn sm" id="pjAdd" type="button">Tambahkan ke buku</button><small class="muted" id="pjAddMsg" role="status"></small></div>
    </details>`;
  $$('[data-rm]', box).forEach(b => b.onclick = () => { if (!confirm('Hapus catatan ini dari Buku Perjalanan? Berkasnya di Drive tidak dihapus.')) return; removeNote(b.dataset.rm); drawNotes(el); toast('Catatan dihapus dari buku'); });
  const scan = $('#pjScan', box);
  if (scan) scan.onclick = async () => { scan.disabled = true; try { const a = await scanNotes(); toast(a.length ? `${a.length} catatan baru` : 'Belum ada catatan baru di Drive'); } catch (e) { toast(e.message); } if (el.isConnected) { drawNotes(el); drawJejak(el); } };
  $('#pjAdd', box).onclick = async () => {
    const r = await pasteNote($('#pjIn', box).value);
    if (!r.ok) { $('#pjAddMsg', box).textContent = r.error; return; }
    toast(`Catatan “${r.note.topik}” masuk ke buku`); drawNotes(el); drawJejak(el);
  };
}

function drawJejak(el) {
  const box = $('#pjJejak', el); if (!box) return;
  const ev = (S().jejak || []).slice(0, 20);
  box.innerHTML = `<h2>👣 Jejak terbaru</h2>
    ${ev.length ? `<ul class="pj-jejak">${ev.map(e => `<li><span aria-hidden="true">${ICON[e.kind] || '•'}</span><span>${esc(e.text)}</span><small class="muted">${esc(fmtDate(e.at))}</small></li>`).join('')}</ul>`
      : '<div class="empty">Yang kamu bawa ke Claude, catatan darinya, dan tema baru tercatat di sini.</div>'}`;
}
