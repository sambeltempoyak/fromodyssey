// Tanggapan untuk jawaban esai/refleksi di Belajar (sejak 1.14).
// Setelah Berta menyimpan jawaban di langkah "reflect", Dedek Ngunguk & Kakak Cegu (Gemini, lewat server Drive:
// aksi belajar.tanggap di apps-script/Code.gs v5 + Ngobrol.gs) menanggapinya, lalu ia bisa lanjut berdiskusi di sini
// atau membawa semuanya ke Claude-nya. Jawaban + diskusi disimpan di S().notes[key].diskusi, ikut sinkron ke Drive
// dan tertulis di Buku Perjalanan (bagian refleksi), jadi Claude Berta juga tahu.
import { S, save, esc, $, toast, today } from './util.js';
import { call, connected } from './drive.js';
import { allLessons } from './tema.js';

const NAMA = { berta: 'Kamu', ngunguk: 'Dedek Ngunguk', cegu: 'Kakak Cegu' };
const IKON = { berta: '✎', ngunguk: '🐒', cegu: '🐶' };
const MAX_DISKUSI = 40;
const strip = s => String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

/** Konteks pelajaran untuk satu catatan ('lessonId:idx'). */
export function noteContext(key) {
  const i = key.lastIndexOf(':'), lid = key.slice(0, i), idx = +key.slice(i + 1);
  const lesson = allLessons().find(l => l.id === lid);
  const st = lesson?.steps?.[idx];
  const isi = lesson ? lesson.steps.filter(s => s.t === 'learn').map(s => strip([s.title, s.body].filter(Boolean).join(': '))).join('\n').slice(0, 2500) : '';
  return { key, lesson, idx, q: strip(st?.q), hint: strip(st?.hint), isi, judul: lesson?.title || lid, unit: lesson?.unit?.title || '' };
}

/** Pasang jawaban baru (atau yang diperbarui) di catatan; diskusi lama tetap ada. Mengembalikan catatannya. */
export function keepAnswer(key, text) {
  S().notes = S().notes || {};
  const prev = S().notes[key] || {};
  const changed = prev.text && prev.text !== text;
  const diskusi = Array.isArray(prev.diskusi) ? prev.diskusi.slice() : [];
  if (changed && diskusi.length) diskusi.push({ role: 'berta', text: '(jawabanku kuperbarui)', at: new Date().toISOString(), meta: true });
  S().notes[key] = { ...prev, text, at: today(), upd: Date.now(), diskusi };
  save();
  return { note: S().notes[key], changed: !!changed };
}

function push(key, entries) {
  const n = S().notes[key]; if (!n) return;
  n.diskusi = [...(n.diskusi || []), ...entries].slice(-MAX_DISKUSI);
  n.upd = Date.now();
  save();
  window.dispatchEvent(new Event('fromodyssey:progress'));   // kirim ke Drive + perbarui Buku Perjalanan
}

async function ask(key, text, perbarui) {
  const c = noteContext(key), n = S().notes[key];
  const turns = (n.diskusi || []).filter(d => !d.meta).slice(-10).map(d => ({ role: d.role, text: d.text }));
  const j = await call('belajar.tanggap', {
    judul: c.judul, unit: c.unit, isi: c.isi, q: c.q, hint: c.hint, jawab: n.text,
    turns, text: text || '', perbarui: !!perbarui, hour: new Date().getHours(),
  });
  return j;
}

/**
 * Panel diskusi di bawah jawaban. opts.auto: minta tanggapan pertama sekarang (setelah jawaban disimpan).
 * opts.perbarui: jawabannya baru diubah. Mengembalikan {destroy}.
 */
export function mountTanggap(host, key, opts = {}) {
  let busy = false, gone = false;
  const wrap = document.createElement('section');
  wrap.className = 'tanggap leaf';
  wrap.setAttribute('aria-label', 'Tanggapan Ngunguk dan Cegu');
  host.appendChild(wrap);

  const bubbles = () => (S().notes[key]?.diskusi || []).map(d => d.meta
    ? `<div class="tg-meta muted">${esc(d.text)}</div>`
    : `<div class="tg-b ${esc(d.role)}"><span class="tg-who">${IKON[d.role] || ''} ${esc(NAMA[d.role] || d.role)}</span><p>${esc(d.text).replace(/\n/g, '<br>')}</p></div>`).join('');

  const draw = (status = '') => {
    if (gone) return;
    const n = S().notes[key]; if (!n) { wrap.remove(); return; }
    const online = connected();
    const has = (n.diskusi || []).some(d => !d.meta);
    wrap.innerHTML = `
      <div class="eyebrow">💬 Ngobrolin jawabanmu</div>
      <div class="tg-list" aria-live="polite">${bubbles() || (online ? '' : '<p class="muted">Ngunguk & Cegu baru bisa nanggepin kalau kamu <a href="#/settings">masuk dengan Google</a> di Aku. Claude-mu tetap bisa diajak bahas sekarang.</p>')}</div>
      ${status}
      ${online ? `<form class="tg-form" autocomplete="off">
        <textarea rows="2" aria-label="Balas Ngunguk dan Cegu" placeholder="${has ? 'Balas, tanya, atau bantah mereka…' : 'Atau langsung tanya sesuatu tentang jawabanmu…'}" ${busy ? 'disabled' : ''}></textarea>
        <div class="row"><button class="btn sm" type="submit" ${busy ? 'disabled' : ''}>${has ? 'Kirim' : 'Minta tanggapan'}</button></div>
      </form>` : ''}
      <div class="row tg-foot">
        <button class="btn sm claude-btn" type="button" data-tg-claude>✦ Bahas lebih jauh di Claude</button>
        ${n.claudeAt ? `<small class="muted">Terakhir dibawa ke Claude ${esc(n.claudeAt)}</small>` : ''}
      </div>`;
    const list = $('.tg-list', wrap); if (list) list.scrollTop = list.scrollHeight;
    const form = $('.tg-form', wrap);
    if (form) {
      const ta = $('textarea', form);
      ta.onkeydown = e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); form.requestSubmit(); } };
      form.onsubmit = e => { e.preventDefault(); const t = ta.value.trim(); send(t); };
    }
    $('[data-tg-claude]', wrap).onclick = () => import('./claude.js').then(m => m.discussReflection(key)).then(() => draw()).catch(err => { console.error(err); toast('Jembatan ke Claude belum bisa dimuat'); });
  };

  async function send(text, perbarui) {
    if (busy || !connected()) return;
    const n = S().notes[key]; if (!n) return;
    const has = (n.diskusi || []).some(d => !d.meta);
    if (text) push(key, [{ role: 'berta', text: text.slice(0, 1000), at: new Date().toISOString() }]);
    else if (has && !perbarui) return;
    busy = true;
    draw('<p class="tg-wait muted"><span class="tg-dots" aria-hidden="true"><i></i><i></i><i></i></span> Ngunguk & Cegu lagi baca…</p>');
    try {
      const j = await ask(key, text, perbarui);
      if (j && j.ok && Array.isArray(j.balasan)) {
        const at = new Date().toISOString();
        push(key, j.balasan.map(b => ({ role: b.siapa === 'cegu' ? 'cegu' : 'ngunguk', text: String(b.teks || ''), at, model: j.model || '' })));
        busy = false; draw(); return;
      }
      busy = false; draw(`<p class="tg-err">${esc((j && j.error) || 'Belum bisa nanggepin sekarang.')} ${j && j.mati ? '' : 'Coba lagi nanti, atau bahas di Claude.'}</p>`);
    } catch (e) {
      busy = false;
      const msg = /tidak dikenal/i.test(e.message || '') ? 'Server Drive-mu belum versi terbaru (Ejak perlu menempel Code.gs v5).' : (e.message || 'Belum tersambung.');
      draw(`<p class="tg-err">${esc(msg)} Kamu tetap bisa membahasnya di Claude.</p>`);
    }
  }

  draw();
  if (opts.auto && connected()) send('', opts.perbarui);
  return { destroy() { gone = true; wrap.remove(); } };
}

/** Teks diskusi untuk brief Claude dan Buku Perjalanan. */
export function diskusiText(n, max = 4000) {
  const out = (n?.diskusi || []).map(d => d.meta ? `(${d.text})` : `${NAMA[d.role] === 'Kamu' ? 'Aku' : NAMA[d.role] || d.role}: ${d.text}`).join('\n');
  return out.length > max ? '…' + out.slice(-max) : out;
}
