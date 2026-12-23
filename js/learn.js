// Belajar: jalur setapak pelajaran antropologi + pemutar pelajaran (learn, mcq, fill, order, reflect, read).
import { S, save, esc, $, $$, toast, addXP, today, fmtDate, download, copyText, modal } from './util.js';
import { cariDebat, sesudahDebat, potret } from './debat.js';
import { units, allLessons, claudeThemes, findTheme, checkTema, installTema, removeTema, existingRev, scanThemes } from './tema.js';
import { temaToJson, countSteps } from './tema-format.js';
import { randomJoke } from './jokes.js';
import { connected as driveConnected, autoSyncOn } from './drive.js';
import { mountTanggap, keepAnswer } from './tanggap.js';
import { gameStrip, hariAktif } from './peta.js';

const GRADED = new Set(['mcq', 'fill', 'order']);
// Ngunguk/Cegu menemani pelajaran (js/asisten.js mendengarkan): mulai, benar, beruntun, meleset, refleksi, selesai.
const coach = (kind, extra = {}) => { try { window.dispatchEvent(new CustomEvent('fromodyssey:pelajaran', { detail: { kind, ...extra } })); } catch (_) {} };
const noteKey = (lessonId, i) => `${lessonId}:${i}`;

/* ---------------- progress helpers ---------------- */
/* Kalau perangkat ini belum tersambung ke Drive, progres hanya tinggal di sini: bilang terus terang setelah pelajaran. */
function syncHint() {
  let on = false, signed = false;
  try { signed = driveConnected(); on = signed && autoSyncOn(); } catch (_) {}
  if (on) return '<p class="muted sync-ok">☁ Tersimpan ke Drive-mu dan Buku Perjalanan.</p>';
  return `<p class="sync-hint">📱 Progres ini baru tersimpan di perangkat ini. ${signed ? 'Nyalakan <b>Sinkronkan progresku</b>' : '<b>Masuk dengan Google</b>'} di <a href="#/settings">Aku</a> supaya ikut ke Drive, perangkat lain, dan Buku Perjalanan.</p>`;
}
const isDone = id => !!S().lessons[id]?.done;
function isOpen(lesson) {
  const u = units().find(u => u.lessons.some(l => l.id === lesson.id));
  if (!u) return true;
  const i = u.lessons.findIndex(l => l.id === lesson.id);
  return i === 0 || isDone(u.lessons[i - 1].id) || isDone(lesson.id);
}
export function nextLesson() {
  for (const u of units()) for (const l of u.lessons) if (!isDone(l.id) && isOpen(l)) return { unit: u, lesson: l, started: !!S().lessons[l.id] };
  return null;
}
export function reviewCount() { return S().review.length; }

/* kept so older imports do not break: the laptop-setup page no longer exists */
export function renderSetup() { location.hash = '#/learn'; }

/* ---------------- reflections notebook ---------------- */
function reflections() {
  const notes = S().notes || {};
  return Object.entries(notes).filter(([, v]) => v && v.text).map(([k, v]) => {
    const [lid, idx] = [k.slice(0, k.lastIndexOf(':')), +k.slice(k.lastIndexOf(':') + 1)];
    const lesson = allLessons().find(l => l.id === lid);
    const st = lesson?.steps?.[idx];
    return { key: k, lesson, q: st?.q || '(pertanyaan tidak ditemukan)', text: v.text, at: v.at, n: (v.diskusi || []).filter(d => !d.meta).length, diskusi: v.diskusi || [] };
  }).sort((a, b) => String(b.at).localeCompare(String(a.at)));
}
function notebookMarkdown() {
  const list = reflections();
  let md = `---\njudul: "Buku catatan refleksi"\ndiunduh: ${today()}\njumlah: ${list.length}\n---\n\n# Buku catatan refleksi\n\n`;
  for (const r of list) {
    md += `## ${r.lesson ? r.lesson.title : r.key}\n\n`;
    if (r.lesson?.unit) md += `*${r.lesson.unit.title}* · ${r.at || ''}\n\n`;
    md += `> ${String(r.q).replace(/<[^>]+>/g, '').replace(/\n/g, '\n> ')}\n\n${r.text}\n\n`;
    const d = r.diskusi.filter(x => !x.meta);
    if (d.length) md += `**Diskusi dengan Ngunguk & Cegu**\n\n${d.map(x => `- *${x.role === 'berta' ? 'Aku' : x.role === 'cegu' ? 'Kakak Cegu' : 'Dedek Ngunguk'}:* ${x.text}`).join('\n')}\n\n`;
  }
  return md;
}

/* ---------------- path view: jalur setapak ---------------- */
export function renderLearn(el) {
  const s = S();
  const core = allLessons().filter(l => !l.unit.claude);
  const total = core.length, done = core.filter(l => isDone(l.id)).length;
  const rc = reviewCount();
  const refl = reflections();
  const themes = claudeThemes();
  el.innerHTML = `
  ${gameStrip()}
  <div class="eyebrow">Belajar</div><h1>Jalur setapak antropologi</h1>
  <p class="lede">Lima menit sekali jalan. Ada bacaan pendek, pertanyaan kecil, dan sesekali ajakan menulis catatan refleksi. Alon-alon asal kelakon.</p>
  ${lanjutCard()}
  <div class="statline learn-stats">
    <div class="stat"><b>${done}/${total}</b><small>pelajaran selesai</small></div>
    ${rc ? `<a class="stat" href="#/lesson/review"><b>${rc} →</b><small>soal untuk diulang</small></a>` : '<div class="stat"><b>0</b><small>soal untuk diulang</small></div>'}
    <a class="stat" href="#notebook"><b>${refl.length}${refl.length ? ' ↓' : ''}</b><small>catatan refleksi</small></a>
  </div>
  ${(() => { const ip = inProgress().filter(x => x.lesson.id !== kartuId())[0]; return ip ? `<a class="card resume-card" href="#/lesson/${encodeURIComponent(ip.lesson.id)}"><div class="eyebrow">Setengah jalan</div><b class="head">Lanjutkan: ${esc(ip.lesson.title)} →</b><br><small class="muted">Langkah ${ip.sv.pos + 1} dari ${ip.sv.queue.length}${ip.again ? ' · diulang' : ''}. Tersimpan otomatis.</small></a>` : ''; })()}
  ${themes.length ? `<h2 class="trail-h">Tema dari Claude <small class="muted">${themes.length}</small></h2><div class="trail trail-claude">${themes.map(trailUnit).join('')}</div>
  <h2 class="trail-h">Jalur bawaan</h2>` : ''}
  <div class="trail">${units().filter(u => !u.claude).map(trailUnit).join('') || '<div class="empty">Pelajaran sedang disiapkan.</div>'}
  </div>
  <div class="spacer"></div>
  <section class="card tema-card" aria-labelledby="temaH">
    <div class="eyebrow">✦ Tema bersama Claude</div>
    <h2 id="temaH" style="margin:2px 0 6px">Belajar yang sedang kamu butuhkan</h2>
    <p class="muted" style="margin-top:0">Minta Claude-mu menyusun tema baru, misalnya untuk satu lamaran PhD. Bentuknya sama dengan unit di atas: pelajaran pendek, soal, refleksi, bacaan. Hasilnya kamu tempel di sini${themes.length ? '' : ', atau Claude menaruhnya sendiri di Drive'}.</p>
    <div class="row"><button class="btn claude-btn" id="temaMinta" type="button">✦ Minta Claude membuat tema</button><button class="btn ghost" id="temaTempel" type="button">＋ Tempel tema dari Claude</button></div>
  </section>
  <div class="spacer"></div>
  <section class="card" id="notebook">
    <div class="row between"><div><div class="eyebrow">Buku catatan refleksi</div><h2 style="margin:0">Catatan lapanganmu dari pelajaran</h2></div>
      ${refl.length ? '<button class="btn soft" id="dlNotes" type="button">⬇ Unduh semua (.md)</button>' : ''}</div>
    ${refl.length ? `<div class="notebook">${refl.map(r => `
      <article class="note">
        <div class="note-q">${esc(String(r.q).replace(/<[^>]+>/g, ''))}</div>
        <div class="note-a">${esc(r.text).replace(/\n/g, '<br>')}</div>
        <small class="muted">${esc(r.lesson ? r.lesson.title : r.key)}${r.at ? ' · ' + esc(fmtDate(r.at)) : ''}</small>
        <div class="row" style="margin-top:6px"><button class="btn sm soft" data-tg="${esc(r.key)}" type="button" aria-expanded="false">💬 ${r.n ? `Diskusi (${r.n})` : 'Minta tanggapan'}</button><button class="btn sm claude-btn" data-tgc="${esc(r.key)}" type="button">✦ Bahas di Claude</button><button class="btn sm ghost" data-del="${esc(r.key)}" type="button">Hapus</button>${r.lesson ? `<a class="btn sm ghost" href="#/lesson/${encodeURIComponent(r.lesson.id)}">Buka pelajaran</a>` : ''}</div>
        <div class="tg-host" data-tgh="${esc(r.key)}"></div>
      </article>`).join('')}</div>`
      : '<div class="empty">Belum ada catatan. Saat pelajaran mengajakmu merenung, jawabanmu disimpan di sini. Ora popo kalau dilewati dulu.</div>'}
  </section>`;
  const open = {};
  $$('[data-tg]', el).forEach(b => b.onclick = () => {
    const k = b.dataset.tg, host = el.querySelector(`[data-tgh="${CSS.escape(k)}"]`);
    if (open[k]) { open[k].destroy(); delete open[k]; b.setAttribute('aria-expanded', 'false'); return; }
    const n = S().notes[k], has = (n?.diskusi || []).some(d => !d.meta);
    open[k] = mountTanggap(host, k, { auto: !has }); b.setAttribute('aria-expanded', 'true');
  });
  $$('[data-tgc]', el).forEach(b => b.onclick = () => import('./claude.js').then(m => m.discussReflection(b.dataset.tgc)).catch(e => { console.error(e); toast('Jembatan ke Claude belum bisa dimuat'); }));
  const dl = $('#dlNotes', el);
  if (dl) dl.onclick = () => download(`buku-catatan-refleksi-${today()}.md`, notebookMarkdown(), 'text/markdown');
  $$('[data-del]', el).forEach(b => b.onclick = () => {
    if (!confirm('Hapus catatan refleksi ini?')) return;
    delete S().notes[b.dataset.del]; save(); toast('Catatan dihapus'); renderLearn(el);
  });
  $('#temaMinta', el).onclick = () => import('./claude.js').then(m => m.requestTheme()).catch(e => { console.error(e); toast('Jembatan ke Claude belum bisa dimuat'); });
  $('#temaTempel', el).onclick = () => pasteThemeModal(() => renderLearn(el));
  $$('[data-tema-more]', el).forEach(b => b.onclick = () => themeMenu(b.dataset.temaMore, () => renderLearn(el)));
  $$('[data-lipat]', el).forEach(b => b.onclick = () => {
    const id = b.dataset.lipat, box = b.closest('.trail-unit'), on = lipatan[id] = box.classList.contains('lipat');
    box.classList.toggle('lipat', !on); b.setAttribute('aria-expanded', String(on)); if (on) garis($('.nodes', box));
  });
  drawTrail(el);
  const nb = el.querySelector('a[href="#notebook"]');
  if (nb) nb.onclick = e => { e.preventDefault(); $('#notebook', el).scrollIntoView({ behavior: 'smooth' }); };
  // tema yang Claude taruh di Drive (99 Sistem/tema) atau di repo (tema/): dicek diam-diam, paling sering tiap 2 menit
  scanThemes().then(r => {
    if (!r.changed || !el.isConnected || !/^#\/learn/.test(location.hash)) return;
    if (r.added.length) toast(`Tema baru dari Claude: ${r.added[0].title}`);
    renderLearn(el);
  }).catch(() => {});
}

/* v1.19: satu kartu besar di atas: pelajaran yang setengah jalan, atau yang berikutnya */
function kartuId() { const ip = inProgress()[0], nl = nextLesson(); return ip ? ip.lesson.id : nl ? nl.lesson.id : null; }
function lanjutCard() {
  const ip = inProgress()[0], nl = nextLesson(), l = ip ? ip.lesson : nl && nl.lesson; if (!l) return '';
  const u = ip ? allLessons().find(x => x.id === l.id).unit : nl.unit;
  return `<a class="card lanjut-card" href="#/lesson/${encodeURIComponent(l.id)}"><span class="lc-ikon" aria-hidden="true">${esc(u.icon || '🌿')}</span>
    <span class="lc-isi"><span class="eyebrow">${ip ? 'Setengah jalan' : 'Berikutnya'} · ${esc(u.title)}</span><b class="head">${esc(l.title)}</b>
    <small>${ip ? `Langkah ${ip.sv.pos + 1} dari ${ip.sv.queue.length}. Tersimpan otomatis.` : esc(l.blurb || '')}</small></span><span class="btn">${ip ? 'Lanjutkan' : 'Mulai'} →</span></a>`;
}

/* one unit on the trail: same markup for built-in units and Claude themes */
// 1.23: hanya unit yang sedang dijalani (dan tema Claude terbaru yang belum tuntas) terbuka; yang lain satu baris, ketuk untuk membuka.
// Pilihan Berta diingat selama aplikasi dibuka.
const lipatan = {};
function terbuka(u) {
  if (u.id in lipatan) return lipatan[u.id];
  const kini = kartuId(); if (u.lessons.some(l => l.id === kini)) return true;
  return !!u.claude && u.id === claudeThemes()[0]?.id && u.lessons.some(l => !isDone(l.id));
}
function trailUnit(u) {
  const s = S();
  const n = u.lessons.filter(l => isDone(l.id)).length, tuntas = n === u.lessons.length, buka = terbuka(u);
  return `
    <section class="trail-unit${u.claude ? ' is-claude' : ''}${buka ? '' : ' lipat'}" data-unit="${esc(u.id)}">
      <div class="unit leaf"><div class="unit-atas"><h2><button type="button" class="unit-buka" data-lipat="${esc(u.id)}" aria-expanded="${buka}">${esc(u.icon || '🌿')} ${esc(u.title)}</button></h2><small>${tuntas ? '✓ ' : ''}${n}/${u.lessons.length}</small></div><small>${esc(u.blurb || '')}</small>
      ${u.claude ? `<div class="tema-meta"><span class="chip">✦ dari Claude${(u.rev || 1) > 1 ? ' · rev ' + esc(u.rev) : ''}</span><small>${esc(fmtDate(u.made))}${u.source && u.source.title ? ' · untuk: ' + esc(u.source.title) : ''}</small><button class="btn sm ghost tema-more" type="button" data-tema-more="${esc(u.id)}" aria-label="Pilihan untuk tema ${esc(u.title)}">⋯</button></div>` : ''}</div>
      <ol class="nodes">${u.lessons.map((l, li) => {
        const cls = isDone(l.id) ? 'done' : isOpen(l) ? 'open' : 'locked';
        const ic = cls === 'done' ? '✓' : cls === 'locked' ? '·' : l.steps.some(x => x.t === 'reflect') ? '✎' : l.steps.some(x => x.t === 'read') ? '📖' : '★';
        const best = s.lessons[l.id]?.best;
        return `<li class="node ${cls} side-${li % 4}">${cls === 'locked'
          ? `<span class="node-in" aria-disabled="true"><span class="disc" aria-hidden="true">${ic}</span><span class="node-txt"><b>${esc(l.title)}</b><small class="muted">Terbuka setelah pelajaran sebelumnya</small></span></span>`
          : `<a class="node-in" href="#/lesson/${encodeURIComponent(l.id)}"><span class="disc" aria-hidden="true">${ic}</span><span class="node-txt"><b>${esc(l.title)}</b><small class="muted">${esc(l.blurb || '')}${best != null ? ` · terbaik ${best}%` : ''}</small></span></a>`}</li>`;
      }).join('')}</ol>
    </section>`;
}

/* ---------------- tema dari Claude: tempel, pilihan, hapus ---------------- */
function pasteThemeModal(onDone) {
  modal(`
    <div class="row between"><div class="eyebrow">✦ Tema dari Claude</div><button class="btn sm ghost" data-close type="button">Tutup</button></div>
    <h2>Tempel tema dari Claude</h2>
    <p class="muted">Salin jawaban Claude yang berisi blok kode <b>json</b> (boleh seluruh jawabannya), lalu tempel di sini. Aplikasi memeriksanya dulu sebelum memasang.</p>
    <label class="sr-only" for="tmIn">Teks tema dari Claude</label>
    <textarea id="tmIn" rows="8" spellcheck="false" placeholder='{"format": "fromodyssey-tema", "id": "t-…", "title": "…", "lessons": [ … ]}'></textarea>
    <div class="row" style="margin-top:8px"><button class="btn" id="tmCheck" type="button">Periksa</button>
      <label class="btn ghost" style="cursor:pointer">Pilih berkas .json<input type="file" id="tmFile" accept=".json,application/json,text/plain" hidden></label></div>
    <div id="tmOut" role="status"></div>`, (m, close) => {
    const out = $('#tmOut', m);
    const check = text => {
      const r = checkTema(text);
      if (!r.ok) { out.innerHTML = `<div class="notice bad-notice" style="margin-top:12px"><b>Belum bisa dipasang:</b><ul class="plain">${r.errors.map(e => `<li>${esc(e)}</li>`).join('')}</ul>${r.warnings.length ? `<small class="muted">${r.warnings.map(esc).join('<br>')}</small>` : ''}</div>`; return; }
      const t = r.tema, had = existingRev(t.id);
      out.innerHTML = `<div class="card tema-preview" style="margin-top:12px">
        <div class="eyebrow">Siap dipasang</div>
        <h3 style="margin:2px 0">${esc(t.icon)} ${esc(t.title)}</h3>
        <p class="muted" style="margin:0 0 8px">${esc(t.blurb)}</p>
        <small class="muted">${t.lessons.length} pelajaran · ${countSteps(t)} langkah · id <code>${esc(t.id)}</code> · rev ${t.rev}${t.source && t.source.title ? ' · untuk: ' + esc(t.source.title) : ''}</small>
        <ol class="plain-ol">${t.lessons.map(l => `<li><b>${esc(l.title)}</b> <small class="muted">${l.steps.length} langkah</small></li>`).join('')}</ol>
        ${r.warnings.length ? `<details><summary>${r.warnings.length} hal kecil yang dirapikan</summary><ul class="plain">${r.warnings.map(w => `<li>${esc(w)}</li>`).join('')}</ul></details>` : ''}
        ${had ? `<p class="notice dew" style="margin:10px 0 0">Tema dengan id ini sudah ada (rev ${had}). Memasang akan menggantinya dengan rev ${t.rev}; kemajuanmu tetap ada karena id pelajarannya sama.</p>` : ''}
        <div class="row" style="margin-top:12px"><button class="btn" id="tmGo" type="button">${had ? 'Ganti dengan yang ini' : 'Pasang tema'}</button></div>
      </div>`;
      $('#tmGo', m).onclick = () => {
        const res = installTema(t, 'tempel');
        toast(res === 'baru' ? `Tema “${t.title}” dipasang 🌱` : `Tema “${t.title}” diperbarui`);
        close(); onDone && onDone();
        setTimeout(() => { const u = document.querySelector(`.trail-unit[data-unit="${CSS.escape(t.id)}"]`); if (u) u.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 120);
      };
    };
    $('#tmCheck', m).onclick = () => check($('#tmIn', m).value);
    $('#tmFile', m).onchange = async e => { const f = e.target.files[0]; if (!f) return; const txt = await f.text(); $('#tmIn', m).value = txt; check(txt); };
    setTimeout(() => $('#tmIn', m).focus(), 30);
  });
}
function themeMenu(id, onDone) {
  const t = findTheme(id); if (!t) return;
  const clean = (({ claude, src, at, ...rest }) => rest)(t);
  const where = { tempel: 'ditempel di aplikasi', drive: 'diambil dari Drive (99 Sistem/tema)', repo: 'dari repo (folder tema/)' }[t.src] || '';
  modal(`
    <div class="row between"><div class="eyebrow">✦ Tema dari Claude</div><button class="btn sm ghost" data-close type="button">Tutup</button></div>
    <h2>${esc(t.icon)} ${esc(t.title)}</h2>
    <p class="muted">${esc(t.blurb)}</p>
    <small class="muted">${t.lessons.length} pelajaran · rev ${esc(t.rev || 1)} · dibuat ${esc(fmtDate(t.made))} oleh ${esc(t.by || 'Claude')}${where ? ' · ' + esc(where) : ''}</small>
    <div class="row" style="margin-top:14px">
      <button class="btn claude-btn" id="tmTalk" type="button">✨ Perbaiki atau lanjutkan di Claude</button>
      <button class="btn ghost" id="tmCopy" type="button">📋 Salin JSON</button>
      <button class="btn ghost" id="tmDl" type="button">⤓ Unduh .json</button>
    </div>
    <hr>
    <p class="muted" style="font-size:13.5px">Menghapus tema tidak menghapus kemajuan dan catatan refleksimu; kalau dipasang lagi, semuanya kembali.</p>
    <button class="btn danger" id="tmDel" type="button">Hapus tema ini</button>`, (m, close) => {
    $('#tmTalk', m).onclick = () => { close(); import('./claude.js').then(x => x.discussUnit(id)).catch(e => { console.error(e); toast('Jembatan ke Claude belum bisa dimuat'); }); };
    $('#tmCopy', m).onclick = () => copyText(temaToJson(clean));
    $('#tmDl', m).onclick = () => download(`${t.id}.json`, temaToJson(clean));
    $('#tmDel', m).onclick = () => { if (!confirm(`Hapus tema “${t.title}” dari Belajar?`)) return; removeTema(id); close(); toast('Tema dihapus'); onDone && onDone(); };
  });
}

/* winding footpath: a dashed curve through the node discs, redrawn when the layout changes */
function garis(ol) {      // jalur bertitik di antara pelajaran satu unit
  ol.querySelector('svg.trail-line')?.remove();
  const box = ol.getBoundingClientRect(); if (!box.width) return;      // unitnya sedang dilipat
  const pts = $$('.disc', ol).map(d => { const r = d.getBoundingClientRect(); return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top]; });
  if (pts.length < 2) return;
  let d = `M${pts[0][0]},0 L${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], my = (y0 + y1) / 2;
    d += ` C${x0},${my} ${x1},${my} ${x1},${y1}`;
  }
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'trail-line'); svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('width', box.width); svg.setAttribute('height', box.height);
  svg.innerHTML = `<path d="${d}" />`;
  ol.prepend(svg);
}
function drawTrail(el) {
  const draw = () => $$('.nodes', el).forEach(garis);
  requestAnimationFrame(draw);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => el.isConnected && draw());
  if (window.ResizeObserver) {
    const t = el.querySelector('.trail'); if (!t) return;
    let w = t.clientWidth;
    const ro = new ResizeObserver(() => { if (!t.isConnected) return ro.disconnect(); if (t.clientWidth !== w) { w = t.clientWidth; draw(); } });
    ro.observe(t);
  }
}

/* ---------------- lesson runner ---------------- */
/* Posisi yang tersimpan di tengah pelajaran, kalau masih cocok dengan isi pelajarannya. */
function resumable(lesson) {
  const sv = S().lanjutan?.[lesson.id];
  if (!sv || !Array.isArray(sv.queue) || sv.n !== lesson.steps.length) return null;
  if (!(sv.pos > 0 && sv.pos < sv.queue.length) || sv.queue.some(i => !(i >= 0 && i < lesson.steps.length))) return null;
  return sv;
}
/** Pelajaran yang sedang setengah jalan (paling baru dulu) untuk kartu "Lanjutkan" di Belajar. */
function inProgress() {
  return Object.entries(S().lanjutan || {}).map(([id, sv]) => {
    const l = allLessons().find(x => x.id === id);
    return l && resumable(l) && !isDone(id) ? { lesson: l, sv } : (l && resumable(l) ? { lesson: l, sv, again: true } : null);
  }).filter(Boolean).sort((a, b) => (b.sv.at || 0) - (a.sv.at || 0));
}

export async function renderLesson(el, id) {
  let lesson, isReview = id === 'review';
  if (isReview) {
    const items = S().review.slice(0, 8).map(r => {
      const l = allLessons().find(x => x.id === r.lesson); const st = l?.steps[r.idx];
      return st && GRADED.has(st.t) ? { ...st, _ref: r } : null;
    }).filter(Boolean);
    if (!items.length) { S().review = S().review.filter(r => { const l = allLessons().find(x => x.id === r.lesson); return l && GRADED.has(l.steps[r.idx]?.t); }); save(); location.hash = '#/learn'; return; }
    lesson = { id: 'review', title: 'Ulang sebentar', steps: items };
  } else {
    lesson = allLessons().find(l => l.id === id);
    if (!lesson) { el.innerHTML = '<div class="empty">Pelajaran tidak ditemukan. <a href="#/learn">Kembali ke jalur</a></div>'; return; }
  }

  let queue = lesson.steps.map((_, i) => i);
  let firstTry = {}; let retried = new Set();
  let pos = 0, streak = 0, reflected = false;
  const questions = lesson.steps.filter(s => GRADED.has(s.t)).length;

  // Simpan otomatis di tengah pelajaran (sejak 1.14): posisi, jawaban percobaan pertama, dan draf refleksi
  // ada di S().lanjutan[id], ikut sinkron ke perangkat lain. Dihapus saat pelajaran selesai.
  const saved = !isReview && resumable(lesson);
  if (saved) {
    queue = saved.queue.slice(); pos = saved.pos; firstTry = { ...(saved.firstTry || {}) };
    retried = new Set(saved.retried || []); streak = Number(saved.streak) || 0;
  }
  let draftTimer = null;
  const slot = () => { S().lanjutan = S().lanjutan || {}; return S().lanjutan[lesson.id] || (S().lanjutan[lesson.id] = { draft: {} }); };
  const remember = () => {
    if (isReview) return;
    const sl = slot();
    Object.assign(sl, { n: lesson.steps.length, pos, queue: queue.slice(), firstTry: { ...firstTry }, retried: [...retried], streak, at: Date.now(), day: today() });
    save();
  };
  const forget = () => { clearTimeout(draftTimer); if (S().lanjutan && S().lanjutan[lesson.id]) { delete S().lanjutan[lesson.id]; } };
  const getDraft = i => (!isReview && S().lanjutan?.[lesson.id]?.draft?.[i]) || '';
  const setDraft = (i, v) => {
    if (isReview) return;
    const sl = slot(); sl.draft = sl.draft || {};
    if (v) sl.draft[i] = String(v).slice(0, 20000); else delete sl.draft[i];
    clearTimeout(draftTimer); draftTimer = setTimeout(save, 700);
  };

  el.innerHTML = `<div class="lesson">
    <div class="lesson-top"><a href="#/learn" title="Keluar dari pelajaran" aria-label="Keluar dari pelajaran">✕</a><div class="progress" role="progressbar" aria-label="Kemajuan pelajaran"><i id="lp" style="width:0%"></i></div><span class="muted" id="lcount"></span></div>
    <div class="lesson-title muted">${esc(lesson.title)}${saved ? ` <span class="resume-note">· lanjut dari langkah ${saved.pos + 1} <button class="linkish" id="restartBtn" type="button">mulai dari awal</button></span>` : ''}</div>
    <div id="stepBox"></div>
    <div class="lesson-foot"><button class="btn ghost" id="skipBtn" type="button">Lewati</button><button class="btn big" id="mainBtn" type="button">Lanjut</button></div>
    <div class="lesson-bar" aria-hidden="true"></div>
  </div>`;
  const box = $('#stepBox', el), main = $('#mainBtn', el), skip = $('#skipBtn', el);
  coach('l_start', { title: lesson.title });
  const rb = $('#restartBtn', el);
  if (rb) rb.onclick = () => { forget(); save(); renderLesson(el, id); };

  const finish = () => {
    const correct = Object.values(firstTry).filter(Boolean).length;
    const pct = questions ? Math.round(correct / questions * 100) : 100;
    const xp = 10 + correct * 2;
    addXP(xp);
    forget();
    if (!isReview) {
      const prev = S().lessons[lesson.id];
      S().lessons[lesson.id] = { done: true, best: Math.max(pct, prev?.best || 0), at: today() };
      lesson.steps.forEach((s, i) => {
        if (GRADED.has(s.t) && firstTry[i] === false && !S().review.some(r => r.lesson === lesson.id && r.idx === i))
          S().review.push({ lesson: lesson.id, idx: i, due: today() });
      });
    }
    save();
    window.dispatchEvent(new Event('fromodyssey:stats'));
    window.dispatchEvent(new Event('fromodyssey:progress'));   // drive.js: kirim ke Drive segera; perjalanan.js: perbarui buku
    coach(questions && pct === 100 ? 'l_perfect' : 'l_done', { title: lesson.title, score: pct });
    const nl = nextLesson();
    el.innerHTML = `<div class="lesson"><div class="card celebrate leaf">
      <div class="big" aria-hidden="true">${pct >= 80 ? '🌺' : pct >= 50 ? '🌱' : '🐢'}</div>
      <h2>${isReview ? 'Ulangan selesai' : 'Pelajaran selesai'}</h2>
      <div class="xp">+${xp} XP</div>
      <p class="muted">${questions ? `${correct} dari ${questions} benar di percobaan pertama (${pct}%).` : ''} ${pct < 60 ? 'Yang meleset akan kembali di "Ulang sebentar", begitulah cara ingatan menempel.' : 'Bagus sekali, pelan-pelan tapi sampai.'}</p>
      ${syncHint()}
      <div class="joke-done"><span class="hand">sambil istirahat…</span><p>${esc(randomJoke())}</p></div>
      <div class="row" style="justify-content:center">${nl ? `<a class="btn big" href="#/lesson/${encodeURIComponent(nl.lesson.id)}">Berikutnya: ${esc(nl.lesson.title)} →</a>` : ''}<a class="btn ghost" href="#/learn">Kembali ke jalur</a></div>
    </div></div>`;
  };

  const show = () => {
    if (pos >= queue.length) return finish();
    remember();
    const i = queue[pos], st = lesson.steps[i];
    $('#lp', el).style.width = (pos / queue.length * 100) + '%';
    $('#lcount', el).textContent = `${pos + 1}/${queue.length}`;
    skip.style.visibility = GRADED.has(st.t) ? 'visible' : 'hidden';
    skip.textContent = 'Lewati';
    box.innerHTML = '';
    const step = document.createElement('div'); step.className = 'step'; box.appendChild(step);
    const done = (ok, diam = false) => {
      if (GRADED.has(st.t)) {
        if (ok) { streak++; coach(streak >= 3 && streak % 3 === 0 ? 'l_streak' : 'l_right', { n: streak, diam: diam && !(streak >= 3 && streak % 3 === 0) }); }
        else { streak = 0; coach('l_wrong', { diam }); }
      }
      if (GRADED.has(st.t) && !(i in firstTry)) firstTry[i] = ok;
      if (isReview && ok && st._ref) { S().review = S().review.filter(r => !(r.lesson === st._ref.lesson && r.idx === st._ref.idx)); save(); }
      if (!ok && GRADED.has(st.t) && !retried.has(i)) { retried.add(i); queue.push(i); }
      main.textContent = 'Lanjut'; main.disabled = false;
      main.onclick = () => { pos++; show(); };
    };
    skip.onclick = () => { if (GRADED.has(st.t) && !(i in firstTry)) firstTry[i] = false; pos++; show(); };
    const fn = STEP[st.t];
    if (!fn) { step.innerHTML = `<div class="notice">Jenis langkah “${esc(st.t)}” belum dikenal. Lewati saja.</div>`; main.textContent = 'Lanjut'; main.disabled = false; main.onclick = () => { pos++; show(); }; return; }
    if (st.t === 'reflect' && !reflected) { reflected = true; coach('l_reflect'); }
    const ref = st._ref ? st._ref : { lesson: lesson.id, idx: i };
    fn(step, st, main, done, ref, { pos, next: () => { pos++; show(); }, draft: () => getDraft(i), setDraft: v => setDraft(i, v) });
  };
  show();
}

function feedback(step, ok, why, extra = '') {
  const f = document.createElement('div');
  f.className = 'feedback ' + (ok ? 'ok' : 'no');
  f.setAttribute('role', 'status');
  f.innerHTML = `<b>${ok ? pick(['Betul!', 'Tepat.', 'Nah, itu dia.', 'Mantap.', 'Iya, persis.']) : 'Belum pas.'}</b>${why || ''}${extra}`;
  step.appendChild(f);
  f.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

const muka = (who, sr = '') => `<span class="db-muka" data-who="${who}">${sr ? `<span class="sr-only">${sr}</span>` : ''}<span aria-hidden="true">${who === 'cegu' ? '🐶' : '🐒'}</span></span>`;

const STEP = {
  learn(step, st, main, done) {
    step.innerHTML = `<div class="card leaf"><h2>${st.title || ''}</h2><div class="learn-body">${st.body || ''}</div></div>`;
    main.textContent = 'Paham →'; main.disabled = false;
    main.onclick = () => { done(true); main.click(); };
  },
  mcq(step, st, main, done, ref) {
    const asli = allLessons().find(l => l.id === ref.lesson), d = asli && cariDebat(ref.lesson, ref.idx, asli.steps);   // v1.19: mereka beda pendapat (js/debat.js)
    const order = shuffle(st.options.map((o, k) => k));
    const cap = k => !d ? '' : d.n.k === k ? muka('ngunguk', 'Pilihan Ngunguk: ') : d.c.k === k ? muka('cegu', 'Pilihan Cegu: ') : '';
    step.innerHTML = `<div class="prompt">${st.q}</div>${d ? `<div class="debat" role="group" aria-label="Ngunguk dan Cegu beda pendapat">
      <p class="db-kata" data-who="ngunguk">${muka('ngunguk')}<span><b>Ngunguk</b><i>${esc(d.n.teks)}</i></span></p><p class="db-kata" data-who="cegu">${muka('cegu')}<span><b>Cegu</b><i>${esc(d.c.teks)}</i></span></p>
      <small class="muted">Mereka beda pendapat. Kamu ikut siapa, atau tidak dua-duanya?</small></div>` : ''}<div class="opts">${order.map(k => `<button class="opt${cap(k) ? ' dibela' : ''}" type="button" data-k="${k}"><span>${st.options[k]}</span>${cap(k)}</button>`).join('')}</div>`;
    if (d) potret().then(p => p && $$('.db-muka', step).forEach(m => { m.style.backgroundImage = `url(${p[m.dataset.who]})`; m.classList.add('siap'); }));
    let sel = null, checked = false;
    main.textContent = 'Periksa'; main.disabled = true;
    $$('.opt', step).forEach(b => b.onclick = () => { if (checked) return; $$('.opt', step).forEach(x => x.classList.remove('sel')); b.classList.add('sel'); sel = +b.dataset.k; main.disabled = false; });
    main.onclick = () => {
      checked = true;
      const ok = sel === st.a;
      $$('.opt', step).forEach(b => { b.disabled = true; if (+b.dataset.k === st.a) b.classList.add('right'); else if (+b.dataset.k === sel) b.classList.add('wrong'); });
      feedback(step, ok, st.why ? ' ' + st.why : ''); done(ok, !!d);
      if (d) { const x = sesudahDebat(d, ok); for (const [w, t] of [['ngunguk', x.n], ['cegu', x.c]]) { const e = $(`.db-kata[data-who=${w}]`, step); $('i', e).textContent = t; e.classList.add('jawab'); } $('.debat small', step).remove(); }
    };
  },
  fill(step, st, main, done) {
    step.innerHTML = `<div class="prompt">${st.q}</div><input type="text" id="fillIn" placeholder="Ketik jawabanmu" autocomplete="off" aria-label="Jawaban">`;
    const inp = $('#fillIn', step); inp.focus();
    main.textContent = 'Periksa'; main.disabled = true;
    inp.oninput = () => main.disabled = !inp.value.trim();
    const norm = v => String(v).trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[.\s]+$/, '').replace(/\s+/g, ' ');
    const check = () => {
      const v = norm(inp.value);
      const ok = st.answers.some(a => norm(a) === v);
      inp.disabled = true;
      feedback(step, ok, ' ' + (ok ? '' : `Jawabannya: <b>${esc(st.answers[0])}</b>. `) + (st.why || '')); done(ok);
    };
    inp.onkeydown = e => { if (e.key === 'Enter' && inp.value.trim() && !inp.disabled) check(); };
    main.onclick = check;
  },
  order(step, st, main, done) {
    const pool = shuffle(st.items.map((t, k) => k));
    const ans = []; let checked = false;
    step.innerHTML = `<div class="prompt">${st.q}</div><div class="order-ans" id="oa" aria-label="Urutanmu"></div><div class="order-pool" id="op"></div><small class="muted">Ketuk sesuai urutan. Ketuk yang sudah ditaruh untuk mengembalikannya.</small>`;
    const draw = () => {
      $('#oa', step).innerHTML = ans.map(k => `<button class="opt" type="button" data-k="${k}">${esc(st.items[k])}</button>`).join('') || '<span class="muted" style="padding:6px">…</span>';
      $('#op', step).innerHTML = pool.filter(k => !ans.includes(k)).map(k => `<button class="opt" type="button" data-k="${k}">${esc(st.items[k])}</button>`).join('');
      $$('#oa .opt', step).forEach(b => b.onclick = () => { if (checked) return; ans.splice(ans.indexOf(+b.dataset.k), 1); draw(); });
      $$('#op .opt', step).forEach(b => b.onclick = () => { if (checked) return; ans.push(+b.dataset.k); draw(); });
      main.disabled = ans.length !== st.items.length;
    };
    main.textContent = 'Periksa'; draw();
    main.onclick = () => {
      checked = true;
      const ok = ans.every((k, idx) => k === idx);
      $$('#oa .opt', step).forEach((b, idx) => b.classList.add(+b.dataset.k === idx ? 'right' : 'wrong'));
      feedback(step, ok, ' ' + (ok ? '' : `Urutan yang tepat: ${st.items.map(esc).join(' → ')}. `) + (st.why || '')); done(ok);
    };
  },
  /* reflect {q, hint}: free-text field note, never graded, can be skipped.
     Sejak 1.14: draf tersimpan otomatis; setelah disimpan, Ngunguk & Cegu menanggapi (js/tanggap.js) dan bisa diajak diskusi
     atau dibawa ke Claude. */
  reflect(step, st, main, done, ref, nav) {
    const key = noteKey(ref.lesson, ref.idx);
    const saved = () => S().notes?.[key];
    const prev = saved();
    const draft = nav.draft ? nav.draft() : '';
    const restored = draft && draft !== (prev?.text || '');
    step.innerHTML = `<div class="reflect leaf">
      <div class="eyebrow">Catatan lapangan · refleksi</div>
      <div class="prompt">${st.q}</div>
      ${st.hint ? `<p class="margin-note">${esc(st.hint)}</p>` : ''}
      <textarea id="refIn" rows="6" aria-label="Catatan refleksimu" placeholder="Tulis sebebasnya. Tidak dinilai. Setelah disimpan, Ngunguk & Cegu ikut menanggapi.">${esc(restored ? draft : (prev?.text || ''))}</textarea>
      <small class="muted" id="refState">${restored ? 'Draf yang belum disimpan kupulihkan. Tersimpan otomatis selama kamu menulis.' : prev ? `Tersimpan ${esc(fmtDate(prev.at))}. Ubah kalau mau.` : 'Drafmu tersimpan otomatis, aman kalau aplikasinya ditutup.'}</small>
      <div class="row" style="margin-top:8px"><button class="btn ghost sm" id="refSkip" type="button">Lewati dulu</button></div>
    </div><div class="tg-host"></div>`;
    const ta = $('#refIn', step), host = $('.tg-host', step), stateEl = $('#refState', step);
    let panel = null;
    if (prev && (prev.diskusi || []).length) panel = mountTanggap(host, key);
    const dirty = () => ta.value.trim() !== (saved()?.text || '');
    const label = () => {
      const v = ta.value.trim();
      main.disabled = !v && !panel;
      main.textContent = panel && !dirty() ? 'Lanjut →' : saved() ? 'Simpan jawaban baru →' : 'Simpan & minta tanggapan →';
      if (panel && !v) main.textContent = 'Lanjut →';
    };
    label();
    ta.oninput = () => { if (nav.setDraft) nav.setDraft(dirty() ? ta.value : ''); stateEl.textContent = dirty() ? 'Draf tersimpan otomatis…' : 'Tersimpan.'; label(); };
    $('#refSkip', step).onclick = () => nav.next();
    main.onclick = () => {
      const text = ta.value.trim();
      if (panel && (!text || !dirty())) { nav.next(); return; }
      if (!text) return;
      const { changed } = keepAnswer(key, text);
      if (nav.setDraft) nav.setDraft('');
      stateEl.textContent = 'Tersimpan di buku refleksi.';
      toast('Catatan disimpan di buku refleksi');
      if (panel) panel.destroy();
      panel = mountTanggap(host, key, { auto: true, perbarui: changed });
      label();
      host.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
  },
  /* read {title, author, year, why, url?}: reading pointer card */
  read(step, st, main, done, ref, nav) {
    const key = noteKey(ref.lesson, ref.idx);
    const isRead = () => !!S().readDone?.[key];
    const draw = () => {
      step.innerHTML = `<article class="readcard leaf">
        <div class="eyebrow">Bacaan pilihan</div>
        <h2>${esc(st.title || '')}</h2>
        <div class="muted">${esc(st.author || '')}${st.year ? ' · ' + esc(st.year) : ''}</div>
        ${st.why ? `<p class="read-why">${st.why}</p>` : ''}
        <div class="row">
          ${st.url ? `<a class="btn soft" href="${esc(st.url)}" target="_blank" rel="noopener">Buka bacaan ↗</a>` : ''}
          <button class="btn ${isRead() ? '' : 'ghost'}" id="readTog" type="button" aria-pressed="${isRead()}">${isRead() ? '✓ Sudah kubaca' : 'Sudah kubaca'}</button>
        </div>
        ${isRead() ? `<small class="muted">Ditandai ${esc(fmtDate(S().readDone[key]))}.</small>` : '<small class="muted">Tidak harus sekarang. Tandai kalau sudah sempat.</small>'}
      </article>`;
      $('#readTog', step).onclick = () => {
        S().readDone = S().readDone || {};
        if (isRead()) delete S().readDone[key]; else S().readDone[key] = today();
        save(); toast(isRead() ? 'Ditandai sudah dibaca' : 'Tanda dibaca dihapus'); draw();
      };
    };
    draw();
    main.textContent = 'Lanjut →'; main.disabled = false;
    main.onclick = () => nav.next();
  },
};
