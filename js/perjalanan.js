// Buku Perjalanan: aplikasi merangkum perjalanan Berta jadi satu berkas di Drive yang dibaca Claude-nya dulu,
// lalu membaca catatan yang Claude tulis balik. Format & teks: js/perjalanan-format.js. Halaman: js/perjalanan-ui.js.
import { S, save, today, daysLeft, allKeywords, jejak } from './util.js';
import * as drive from './drive.js';
import { oppById, flagReasonLabel } from './radar.js';
import { allLessons, claudeThemes } from './tema.js';
import { nextLesson, reviewCount } from './learn.js';
import { hariAktif } from './peta.js';
import { APPLICANT, TYPE_LABEL } from './analyze.js';
import { CATS } from './classify.js';
import { journeyMarkdown, summaryLines, parseNote, noteFileName, noteMarkdown, bookHash, BOOK_NAME, BOOK_DIR, NOTES_DIR, DEFAULT_SWITCHES, NOTE_SPEC } from './perjalanan-format.js';

export { BOOK_NAME, NOTES_DIR };
const LOCAL = 'fromodyssey.perjalanan';   // per perangkat: {hash, at, url, readme, seen:{fileId: updated}}
const local = () => { try { return { seen: {}, ...JSON.parse(localStorage.getItem(LOCAL) || '{}') }; } catch (_) { return { seen: {} }; } };
const setLocal = p => { try { localStorage.setItem(LOCAL, JSON.stringify({ ...local(), ...p })); } catch (_) {} };
export const bookStatus = () => local();

const STAGE = { Saved: 'Disimpan', Preparing: 'Menyiapkan', Applied: 'Terkirim', Interview: 'Wawancara', Outcome: 'Hasil' };
const PERSONAL_CATS = ['cv', 'ijazah', 'proposal', 'rekomendasi', 'tulisan'];
const strip = s => String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

export function switches() { const s = S(); s.perjalanan = s.perjalanan || {}; return { ...DEFAULT_SWITCHES, ...(s.perjalanan.switches || {}) }; }
export function setSwitch(k, on) { const s = S(); s.perjalanan = s.perjalanan || {}; s.perjalanan.switches = { ...switches(), [k]: !!on }; save(); scheduleWrite(2500, true); }

/** Fakta profesional (publik, sama dengan config/profil.md) + latar yang Berta tulis sendiri di Aku. */
export function profileLines() {
  const p = S().profile || {};
  return [
    `${p.name || 'Berta'}: ${p.background || 'antropolog; S2 Anthropology and Planetary Futures (ANU); peneliti di Sokola Institute'}.`,
    'S1 Antropologi Universitas Indonesia; Master of Anthropology and Planetary Futures, ANU (2026). Research, Knowledge Management & Campaign Manager di Sokola Institute. Pernah menjadi asisten riset proyek doktoral University of Amsterdam tentang pendidikan Orang Rimba.',
    'Lapangan: Orang Rimba (Bukit Duabelas, Jambi); kelompok perempuan pengelola sampah (Semarang); kelompok perempuan di Kampung Sodan (Sumba). Metode multimodal: film, stop-motion, foto, bunyi.',
    'Warga negara Indonesia, belum bergelar doktor.',
  ];
}
const GOALS = [
  'PhD berdana penuh (biaya kuliah + biaya hidup, atau posisi PhD bergaji) di antropologi atau bidang dekat; favorit Australia, Belanda, juga Eropa lain, Inggris, Asia.',
  'Beasiswa doktor yang bisa dibawa sendiri (LPDP, Australia Awards, beasiswa universitas, Wenner-Gren Wadsworth).',
  'Hibah riset dan fellowship perorangan (kerja lapangan, menulis, film/multimodal, residensi).',
  'Hibah lembaga yang bisa diajukan lewat Sokola Institute.',
];

/* ---------------- mengumpulkan ---------------- */
/** Bagian yang bisa dikumpulkan seketika (dipakai juga untuk ringkasan di setiap brief). */
export function collectSync() {
  const s = S();
  const lessons = allLessons(), done = id => !!s.lessons[id]?.done;
  const core = lessons.filter(l => !l.unit.claude);
  const unitsSeen = new Map();
  for (const l of core) { const u = unitsSeen.get(l.unit.id) || { title: l.unit.title, done: 0, total: 0 }; u.total++; if (done(l.id)) u.done++; unitsSeen.set(l.unit.id, u); }
  const nl = nextLesson();
  return {
    now: new Date().toLocaleString('sv-SE', { hour12: false }).slice(0, 16),
    switches: switches(), profile: profileLines(), goals: GOALS, keywords: allKeywords().slice(0, 30),
    tracker: (s.tracker || []).map(x => ({
      title: x.title, org: x.org, type: TYPE_LABEL[x.type] || x.type, applicant: APPLICANT[x.applicant] || '', stage: STAGE[x.stage] || x.stage,
      deadline: x.deadline || '', daysLeft: daysLeft(x.deadline), link: x.link, steps: x.steps || [], notes: x.notes, added: x.added, claudeAt: x.claudeAt || '',
    })),
    learning: {
      done: core.filter(l => done(l.id)).length, total: core.length, aktif: hariAktif(), xp: s.xp || 0, review: reviewCount(),
      next: nl ? `${nl.lesson.title} (${nl.unit.title})` : '',
      units: [...unitsSeen.values()].filter(u => u.done > 0 && u.done < u.total),
      recent: lessons.filter(l => done(l.id)).map(l => ({ title: l.title, unit: l.unit.title, at: s.lessons[l.id].at, best: s.lessons[l.id].best })).sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 6),
      themes: claudeThemes().map(t => ({ title: t.title, done: t.lessons.filter(l => done(l.id)).length, total: t.lessons.length, source: t.source && t.source.title, made: t.made })),
    },
    papers: (s.papers || []).slice(0, 10).map(p => ({ title: p.title, authors: Array.isArray(p.authors) ? p.authors.slice(0, 3).join(', ') : p.authors, year: p.year, status: p.status })),
    reflections: Object.entries(s.notes || {}).filter(([, v]) => v && v.text).map(([k, v]) => {
      const lid = k.slice(0, k.lastIndexOf(':')), idx = +k.slice(k.lastIndexOf(':') + 1);
      const l = lessons.find(x => x.id === lid);
      const diskusi = (v.diskusi || []).filter(d => d && !d.meta && d.text).map(d => ({ who: d.role, text: d.text }));
      return { q: strip(l?.steps?.[idx]?.q) || '(pertanyaan)', text: v.text, lesson: l ? l.title : lid, at: v.at, diskusi, claudeAt: v.claudeAt || '' };
    }).sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 10),
    projects: s.projects || [],
    notes: (s.catatanClaude || []).slice().sort((a, b) => String(b.at).localeCompare(String(a.at)) || String(b.added).localeCompare(String(a.added))),
    events: (s.jejak || []).slice(0, 20),
  };
}
/** Semua bagian, termasuk yang perlu Drive / data peluang. */
export async function collect() {
  const d = collectSync(), sw = d.switches, s = S();
  const titleOf = async id => { try { return await oppById(id); } catch (_) { return null; } };
  if (sw.lamaran) {
    const tracked = new Set((s.tracker || []).map(t => t.oppId));
    const savedIds = Object.entries(s.seen || {}).filter(([id, v]) => v === 'saved' && !tracked.has(id)).map(([id]) => id).slice(0, 15);
    d.saved = (await Promise.all(savedIds.map(titleOf))).filter(Boolean).map(o => ({ title: o.title, org: o.org, deadline: o.an?.deadline || o.deadline || '' }));
    const flags = Object.entries(s.flags || {}).sort((a, b) => String(b[1].at || '').localeCompare(String(a[1].at || ''))).slice(0, 15);
    d.rejected = (await Promise.all(flags.map(async ([id, f]) => { const o = await titleOf(id); return o ? { title: o.title, reason: flagReasonLabel(f.reason), note: f.note, at: f.at } : null; }))).filter(Boolean);
  }
  if (sw.berkas && drive.connected()) {
    try { const idx = await drive.loadIndex(); d.files = idx.files.filter(f => PERSONAL_CATS.includes(f.cat)).slice(0, 15).map(f => ({ title: f.title || f.name, cat: (CATS[f.cat] || {}).label || f.cat, path: f.path })); } catch (_) {}
  }
  if (sw.kanvas) {
    try { const k = JSON.parse(localStorage.getItem('fromodyssey.artifak') || 'null'); d.kanvas = k && Array.isArray(k.items) ? k.items.slice().sort((a, b) => String(b.updated || '').localeCompare(String(a.updated || ''))).slice(0, 10) : []; } catch (_) {}
  }
  if (sw.ngobrol && drive.connected()) {
    try {
      const r = await drive.call('memori.daftar', {});
      const notes = (r.index && r.index.notes || []).filter(n => !n.forgotten && !n.archived);
      notes.sort((a, b) => (b.pinned - a.pinned) || String(b.updated || '').localeCompare(String(a.updated || '')));
      d.ngobrol = { notes: notes.slice(0, 20), harian: r.harian || [] };
    } catch (_) { /* Ngobrol belum aktif di server: lewati */ }
  }
  return d;
}

/** Ringkasan untuk setiap pesan "Bawa ke Claude" (sinkron, dari data yang ada di perangkat). */
export function briefSection() {
  const lines = summaryLines(collectSync());
  return { heading: 'Perjalananku sejauh ini (ringkas)', body: [...lines.map(l => '- ' + l), `- Buku lengkapnya ada di Google Drive-ku: berkas “${BOOK_NAME}”. Kalau kamu bisa membuka Drive-ku, baca itu dulu.`].join('\n') };
}

/* ---------------- menulis buku ---------------- */
let writing = null, timer = 0;
/** force: write even inside the 3-minute throttle (switches changed, a note arrived). */
let pendingForce = false;   // a forced write that is waiting is never downgraded by a later ordinary save
export function scheduleWrite(ms = 45000, force = false) {
  pendingForce = pendingForce || force;
  clearTimeout(timer);
  timer = setTimeout(() => { const f = pendingForce; pendingForce = false; writeBook(f).catch(() => {}); }, pendingForce ? Math.min(ms, 3000) : ms);
}
/** Tulis buku ke Drive bila isinya berubah. Mengembalikan {ok, same?, url?, md?, why?}. */
let again = null;   // a write asked for while one is running: run once more afterwards (it may carry newer data)
export function writeBook(force) {
  if (writing) { again = { force: !!(force || (again && again.force)) }; return writing; }
  writing = (async () => {
    if (!drive.connected()) return { ok: false, why: 'login' };
    const st0 = local();
    if (!force && st0.at && Date.now() - new Date(st0.at).getTime() < 180000) { scheduleWrite(180000 - (Date.now() - new Date(st0.at).getTime()) + 1000); return { ok: true, later: true, url: st0.url }; }
    try { await drive.syncLearning(); } catch (_) {}   // jangan menulis buku dari progres Belajar yang basi (mis. laptop yang lama tak dipakai)
    const md = journeyMarkdown(await collect());
    const h = bookHash(md), st = local();
    if (!force && st.hash === h) return { ok: true, same: true, url: st.url, md };
    const file = await drive.putText(`${BOOK_DIR}/${BOOK_NAME}`, md, 'text/markdown');
    setLocal({ hash: h, at: new Date().toISOString(), url: file && file.url || st.url });
    if (!st.readme) {
      const readme = `# Folder catatan dari Claude\n\nClaude Berta: taruh catatan BARU di sini, satu berkas per obrolan penting. Aplikasi fromodyssey membacanya dan memasukkannya ke "${BOOK_NAME}" (satu folder di atas).\n\n${NOTE_SPEC}\n`;
      drive.putText(`${NOTES_DIR}/BACA-AKU.md`, readme, 'text/markdown').then(() => setLocal({ readme: today() })).catch(() => {});
    }
    return { ok: true, url: file && file.url, md };
  })().finally(() => { writing = null; if (again) { const f = again.force; again = null; writeBook(f).catch(() => {}); } });
  return writing;
}

/* ---------------- catatan dari Claude ---------------- */
function addNote(note, source, fileId = '') {
  const s = S(); s.catatanClaude = s.catatanClaude || [];
  const key = fileId || 'tempel-' + bookHash(JSON.stringify(note));
  if (s.catatanClaude.some(n => n.id === key)) return false;
  s.catatanClaude.unshift({ ...note, id: key, src: source, added: new Date().toISOString() });
  s.catatanClaude = s.catatanClaude.slice(0, 60);
  jejak('catatan', `Catatan dari Claude: ${note.topik}`);
  return true;
}
/** Baca catatan baru di Drive (99 Sistem/perjalanan/catatan). Mengembalikan catatan yang baru masuk. */
let scanning = null;
export function scanNotes() {
  if (scanning) return scanning;
  scanning = (async () => {
    if (!drive.connected()) return [];
    const files = (await drive.list(NOTES_DIR)).filter(f => /\.(md|txt)$/i.test(f.name) && !/^BACA-AKU/i.test(f.name) && !/\/arsip\//i.test(f.path || '') && f.size < 200000);
    const st = local(), seen = st.seen || {}, added = [];
    for (const f of files.slice(0, 40)) {
      if (seen[f.id] === f.updated) continue;
      seen[f.id] = f.updated;
      try {
        const txt = await drive.getById(f.id);
        const r = txt == null ? null : parseNote(txt, { name: f.name, today: today() });
        if (r && r.ok && addNote(r.note, 'drive', f.id)) added.push(r.note);
      } catch (e) { console.warn('catatan', f.name, e); delete seen[f.id]; }
    }
    setLocal({ seen });
    if (added.length) { save(); scheduleWrite(1500, true); }
    return added;
  })().finally(() => { scanning = null; });
  return scanning;
}
/** Tempel catatan dari jawaban Claude. Disimpan di progres, dan (kalau tersambung) juga sebagai berkas di folder catatan. */
export async function pasteNote(text) {
  const r = parseNote(text, { today: today() });
  if (!r.ok) return r;
  if (!addNote(r.note, 'tempel')) return { ok: false, error: 'Catatan ini sudah ada.' };
  save();
  if (drive.connected()) {
    const hhmm = new Date().toTimeString().slice(0, 5).replace(':', '');
    try {
      const f = await drive.putText(`${NOTES_DIR}/${noteFileName(r.note, hhmm)}`, noteMarkdown(r.note), 'text/markdown');
      if (f && f.id) { const st = local(); st.seen[f.id] = f.updated; setLocal({ seen: st.seen }); const n = S().catatanClaude.find(x => x.id.startsWith('tempel-') && x.topik === r.note.topik); if (n) { n.fileId = f.id; save(); } }
    } catch (_) {}
    scheduleWrite(1500, true);
  }
  return r;
}
export function removeNote(id) { const s = S(); s.catatanClaude = (s.catatanClaude || []).filter(n => n.id !== id); save(); scheduleWrite(3000, true); }

/* ---------------- mulai ---------------- */
let started = false;
export function startPerjalanan() {
  if (started) return; started = true;
  window.addEventListener('fromodyssey:saved', () => { if (drive.autoSyncOn && drive.autoSyncOn()) scheduleWrite(); });
  window.addEventListener('fromodyssey:progress', () => { if (drive.autoSyncOn && drive.autoSyncOn()) scheduleWrite(6000, true); });
  if (drive.autoSyncOn && drive.autoSyncOn()) scanNotes().catch(() => {}).finally(() => scheduleWrite(8000));
}
