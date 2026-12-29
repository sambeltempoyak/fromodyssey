// Buku Perjalanan Berta: isi yang dibaca Claude-nya di awal obrolan, ringkasan untuk setiap pesan "Bawa ke Claude",
// dan format catatan yang Claude tulis balik. Murni (tanpa DOM / localStorage), diuji di tests/perjalanan.test.mjs.
//
// Alur: aplikasi menulis BOOK_NAME di Drive (99 Sistem/perjalanan/) → Claude Berta membacanya dulu (lewat Gudang-nya)
// → setelah obrolan penting Claude membuat berkas BARU di 99 Sistem/perjalanan/catatan/ → aplikasi membacanya, menampilkannya
// di halaman Perjalanan, dan memasukkannya ke buku. Konektor Drive Claude hanya bisa membuat berkas, tidak menimpa:
// karena itu buku ditulis oleh aplikasi, catatan ditulis oleh Claude.

export const BOOK_NAME = 'BUKU PERJALANAN BERTA (fromodyssey).md';
export const BOOK_DIR = '99 Sistem/perjalanan';
export const NOTES_DIR = BOOK_DIR + '/catatan';
export const NOTE_MARK = 'Untuk Buku Perjalanan fromodyssey';
export const DEFAULT_SWITCHES = { lamaran: true, belajar: true, refleksi: true, ngobrol: true, berkas: true, kanvas: true };
export const SWITCH_LABELS = {
  lamaran: ['Lamaran & peluang', 'Pelacak (tahap, tenggat, checklist, catatan), peluang yang kusimpan dan yang kutolak beserta alasannya'],
  belajar: ['Belajar', 'kemajuan unit, pelajaran terakhir, tema dari Claude, bacaan tersimpan'],
  refleksi: ['Catatan refleksi', 'jawaban refleksimu dari pelajaran (yang terbaru)'],
  ngobrol: ['Ingatan Ngunguk & Cegu', 'yang mereka ingat dari obrolan kalian (Buku Kenangan)'],
  berkas: ['Berkas', 'nama dokumen pribadimu (CV, proposal, tulisan) dan proyek lapangan'],
  kanvas: ['Kanvas', 'judul dan tautan artefak Claude-mu yang terbaru'],
};

const t = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
const cut = (s, n) => { s = t(s); return s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + '…' : s; };
const dd = s => (String(s || '').match(/^\d{4}-\d{2}-\d{2}/) || [''])[0];
const bullets = (a, n = 99) => (a || []).filter(Boolean).slice(0, n).map(x => '- ' + x).join('\n');

/**
 * d = {
 *   now: 'YYYY-MM-DD HH:MM', switches,
 *   profile: ['…'], goals: ['…'], keywords: ['…'],
 *   tracker: [{title, org, type, applicant, stage, deadline, daysLeft, link, steps:[{t,done}], notes, added, claudeAt}],
 *   saved: [{title, org, deadline}], rejected: [{title, reason, note, at}],
 *   learning: {done, total, aktif (hari aktif dalam 7 hari terakhir), xp, review, next, units:[{title, done, total, claude}], recent:[{title, unit, at, best}], themes:[{title, source, done, total, made}]},
 *   papers: [{title, authors, year, status}], reflections: [{q, text, lesson, at, diskusi?: [{who, text}], claudeAt?}],
 *   files: [{title, cat, path}], projects: ['…'], kanvas: [{title, type, url, updated}],
 *   ngobrol: {notes: [{title, who, gist, updated, pinned}], harian: ['…']},
 *   notes: [parsed notes, newest first], events: [{at, kind, text}]
 * }
 */
export function journeyMarkdown(d) {
  const sw = { ...DEFAULT_SWITCHES, ...(d.switches || {}) };
  const L = [];
  L.push('---', 'judul: Buku Perjalanan Berta', `diperbarui: ${d.now || ''}`, 'ditulis-oleh: aplikasi fromodyssey (otomatis, jangan diedit di sini)', 'format: buku-perjalanan v1', '---', '');
  L.push('# Buku Perjalanan Berta', '');
  L.push(`> **Untuk Claude Berta.** Baca buku ini dulu setiap kali Berta membahas PhD, hibah, lamaran, belajar, atau mengirim pesan dari fromodyssey. Buku ini ditulis ulang otomatis oleh aplikasi fromodyssey dari data Berta, jadi jangan diedit atau disalin ke tempat lain: baca saja, dan rujuk lewat Gudang-nya. Setelah obrolan yang menghasilkan keputusan, rencana, atau kemajuan, tulis **satu catatan baru** di folder \`catatan\` di sebelah berkas ini (format di bagian terakhir). Aplikasi membacanya dan memasukkannya ke buku ini, jadi obrolan berikutnya tahu.`, '');
  const off = Object.entries(sw).filter(([, v]) => !v).map(([k]) => SWITCH_LABELS[k] ? SWITCH_LABELS[k][0] : k);
  if (off.length) L.push(`_Bagian yang Berta matikan: ${off.join(', ')}. Jangan menebak isinya._`, '');

  L.push('## Siapa aku', bullets(d.profile), '');
  if ((d.goals || []).length) L.push('## Yang sedang kukejar', bullets(d.goals), '');
  if ((d.keywords || []).length) L.push(`**Kata kunciku:** ${d.keywords.join(', ')}`, '');

  if ((d.notes || []).length) {
    L.push('## Catatan terbaru dari Claude', '_Yang sudah diputuskan dan dikerjakan bersama Claude, terbaru dulu._', '');
    for (const n of d.notes.slice(0, 8)) {
      L.push(`### ${n.at || ''} · ${n.topik}${n.terkait ? ` (${n.terkait})` : ''}`);
      if (n.diputuskan.length) L.push('Diputuskan:', bullets(n.diputuskan, 6));
      if (n.dikerjakan.length) L.push('Dikerjakan:', bullets(n.dikerjakan, 6));
      if (n.berikutnya.length) L.push('Berikutnya:', bullets(n.berikutnya, 6));
      if (n.terbuka.length) L.push('Masih terbuka:', bullets(n.terbuka, 4));
      if (!n.diputuskan.length && !n.dikerjakan.length && !n.berikutnya.length && !n.terbuka.length && n.isi) L.push(cut(n.isi, 500));
      L.push('');
    }
  }

  if (sw.lamaran) {
    const tr = d.tracker || [];
    L.push('## Lamaran yang sedang jalan (Pelacak)');
    if (!tr.length) L.push('_Belum ada yang dilacak._');
    for (const x of tr) {
      const done = x.steps.filter(s => s.done).length;
      const dl = x.deadline ? `tenggat ${x.deadline}${x.daysLeft != null ? (x.daysLeft < 0 ? ' (lewat)' : ` (sisa ${x.daysLeft} hari)`) : ''}` : 'tenggat belum dicatat';
      L.push('', `### ${x.title}${x.org ? ' — ' + x.org : ''}`);
      L.push(`- Tahap: ${x.stage} · ${dl} · ${x.type || ''}${x.applicant ? ' · ' + x.applicant : ''} · checklist ${done}/${x.steps.length}${x.added ? ' · dilacak sejak ' + x.added : ''}${x.claudeAt ? ' · terakhir dibahas dengan Claude ' + x.claudeAt : ''}`);
      if (x.link) L.push(`- Tautan: ${x.link}`);
      const open = x.steps.filter(s => !s.done).map(s => s.t), fin = x.steps.filter(s => s.done).map(s => s.t);
      if (open.length) L.push(`- Belum: ${open.slice(0, 8).join('; ')}`);
      if (fin.length) L.push(`- Sudah: ${fin.slice(0, 8).join('; ')}`);
      if (t(x.notes)) L.push(`- Catatanku: ${cut(x.notes, 600)}`);
    }
    L.push('');
    if ((d.saved || []).length) L.push('## Peluang yang kusimpan (belum dilacak)', bullets(d.saved.slice(0, 12).map(s => `${s.title}${s.org ? ' — ' + s.org : ''}${s.deadline ? ' · tenggat ' + s.deadline : ''}`)), '');
    if ((d.rejected || []).length) L.push('## Peluang yang kutolak dan alasannya', '_Supaya Claude tidak menyarankan yang serupa tanpa alasan baru._', bullets(d.rejected.slice(0, 12).map(r => `${r.title}: ${r.reason}${r.note ? ' (' + cut(r.note, 160) + ')' : ''}${r.at ? ' · ' + dd(r.at) : ''}`)), '');
  }

  if (sw.belajar && d.learning) {
    const g = d.learning;
    L.push('## Belajar', `- Jalur bawaan: ${g.done}/${g.total} pelajaran selesai · aktif ${g.aktif || 0} dari 7 hari terakhir · ${g.xp || 0} XP${g.review ? ` · ${g.review} soal menunggu diulang` : ''}`);
    if (g.next) L.push(`- Pelajaran berikutnya: ${g.next}`);
    if ((g.units || []).length) L.push(`- Per unit: ${g.units.map(u => `${u.title} ${u.done}/${u.total}`).join(' · ')}`);
    if ((g.themes || []).length) L.push('- Tema dari Claude:', ...g.themes.map(m => `  - ${m.title} ${m.done}/${m.total}${m.source ? ' (untuk: ' + m.source + ')' : ''}${m.made ? ' · dibuat ' + m.made : ''}`));
    if ((g.recent || []).length) L.push('- Terakhir selesai:', ...g.recent.slice(0, 6).map(r => `  - ${r.at || ''} · ${r.title} (${r.unit})${r.best != null ? ' · ' + r.best + '%' : ''}`));
    if ((d.papers || []).length) L.push('- Bacaan tersimpan:', ...d.papers.slice(0, 10).map(p => `  - ${p.title}${p.authors ? ' — ' + cut(p.authors, 80) : ''}${p.year ? ' (' + p.year + ')' : ''}${p.status ? ' · ' + p.status : ''}`));
    L.push('');
  }
  if (sw.refleksi && (d.reflections || []).length) {
    L.push('## Catatan refleksi terbaru', '_Jawaban Berta sendiri dari pelajaran. Pribadi: pakai untuk memahami arah dan suaranya, jangan dikutip ke dokumen tanpa izinnya._', '');
    const WHO = { berta: 'Berta', ngunguk: 'Dedek Ngunguk', cegu: 'Kakak Cegu' };
    for (const r of d.reflections.slice(0, 10)) {
      L.push(`### ${r.at || ''} · ${cut(r.lesson, 80)}`, `> ${cut(r.q, 240)}`, '', cut(r.text, 1500), '');
      const dk = (r.diskusi || []).slice(-10);
      if (dk.length) L.push('**Diskusi di aplikasi dengan Ngunguk & Cegu** (tanggapan dari Claude atau Gemini; teman belajar, bukan sumber):', ...dk.map(x => `- ${WHO[x.who] || x.who}: ${cut(x.text, 400)}`), '');
      if (r.claudeAt) L.push(`_Dibawa ke Claude: ${r.claudeAt}_`, '');
    }
  }
  if (sw.berkas && ((d.files || []).length || (d.projects || []).length)) {
    L.push('## Berkas');
    if ((d.projects || []).length) L.push(`- Proyek lapangan: ${d.projects.join(', ')}`);
    if ((d.files || []).length) L.push('- Dokumen pribadi & tulisan (di Drive fromodyssey):', ...d.files.slice(0, 15).map(f => `  - ${f.title} · ${f.cat}${f.path ? ' · ' + f.path : ''}`));
    L.push('');
  }
  if (sw.kanvas && (d.kanvas || []).length) L.push('## Kanvas: artefak Claude terbaru', bullets(d.kanvas.slice(0, 10).map(k => `${k.title} (${k.type}${k.updated ? ', ' + k.updated : ''})${k.url ? ' — ' + k.url : ''}`)), '');
  if (sw.ngobrol && d.ngobrol && ((d.ngobrol.notes || []).length || (d.ngobrol.harian || []).length)) {
    L.push('## Yang diingat Ngunguk & Cegu', '_Dari obrolan Berta dengan dua boneka di aplikasi (Buku Kenangan). Hangat dan pribadi; pakai sebagai konteks, jangan diumbar._');
    if ((d.ngobrol.notes || []).length) L.push(bullets(d.ngobrol.notes.slice(0, 20).map(n => `${n.pinned ? '📌 ' : ''}${n.title}${n.gist ? ': ' + cut(n.gist, 200) : ''}${n.updated ? ' · ' + dd(n.updated) : ''}`)));
    if ((d.ngobrol.harian || []).length) L.push('- Buku harian terbaru:', ...d.ngobrol.harian.slice(-8).map(h => '  - ' + cut(h, 200)));
    L.push('');
  }
  if ((d.events || []).length) L.push('## Jejak terbaru di aplikasi', bullets(d.events.slice(0, 15).map(e => `${e.at} · ${e.text}`)), '');
  L.push('---', '## Cara menulis catatan untuk buku ini', NOTE_SPEC, '');
  return L.join('\n').replace(/\n{3,}/g, '\n\n');
}

/** Ringkasan pendek (≤7 baris) untuk setiap pesan "Bawa ke Claude". */
export function summaryLines(d) {
  const sw = { ...DEFAULT_SWITCHES, ...(d.switches || {}) };
  const out = [];
  if (sw.lamaran) {
    const act = (d.tracker || []).filter(x => x.stage !== 'Hasil' && x.stage !== 'Outcome');
    if (act.length) out.push(`Lamaran aktif (${act.length}): ` + act.slice(0, 4).map(x => `${cut(x.title, 60)} [${x.stage}${x.deadline ? ', tenggat ' + x.deadline : ''}]`).join('; ') + (act.length > 4 ? '; …' : ''));
    else out.push('Belum ada lamaran yang dilacak.');
  }
  if (sw.belajar && d.learning) {
    const th = (d.learning.themes || []).slice(0, 2).map(m => m.title);
    out.push(`Belajar: ${d.learning.done}/${d.learning.total} pelajaran bawaan${d.learning.next ? `; berikutnya “${cut(d.learning.next, 60)}”` : ''}${th.length ? `; tema dari Claude: ${th.join(', ')}` : ''}.`);
  }
  const n = (d.notes || [])[0];
  if (n) out.push(`Catatan Claude terakhir (${n.at}): ${cut(n.topik, 60)}${n.berikutnya.length ? ' → berikutnya: ' + cut(n.berikutnya.slice(0, 2).join('; '), 160) : ''}.`);
  const ev = (d.events || []).filter(e => e.kind === 'claude').slice(0, 2);
  if (ev.length) out.push('Terakhir dibawa ke Claude: ' + ev.map(e => `${e.at} ${cut(e.text, 80)}`).join('; ') + '.');
  return out;
}

/* ---------------- catatan dari Claude ---------------- */
export const NOTE_SPEC = `Setelah obrolan yang menghasilkan keputusan, rencana, atau kemajuan, buat **satu berkas BARU** (jangan menimpa berkas lain) di folder \`catatan\` di sebelah buku ini, bernama \`YYYY-MM-DD HHmm topik-singkat.md\`, dengan isi:

\`\`\`markdown
---
jenis: catatan-claude
tanggal: YYYY-MM-DD
topik: Lamaran PhD Leiden: calon supervisor
terkait: judul peluang di Pelacak atau tema Belajar (opsional)
---
## Yang diputuskan
- …
## Yang sudah dikerjakan
- …
## Langkah berikutnya
- … (diawali kata kerja)
## Pertanyaan terbuka
- …
\`\`\`

Singkat saja (≤ 15 butir). Kalau kamu tidak bisa membuat berkas di Drive, akhiri jawabanmu dengan judul **${NOTE_MARK}** lalu catatan yang sama, supaya Berta bisa menempelnya di halaman Perjalanan.`;

const SECTION = [
  ['diputuskan', /(diputuskan|keputusan|decided|decisions?)/i],
  ['dikerjakan', /(dikerjakan|sudah|selesai|done|progress|kemajuan)/i],
  ['berikutnya', /(berikutnya|selanjutnya|next|langkah)/i],
  ['terbuka', /(terbuka|pertanyaan|open|questions?)/i],
];
/**
 * Baca catatan Claude: berkas dengan frontmatter, atau jawaban yang ditempel (mencari judul NOTE_MARK).
 * opts: {name (nama berkas), today}. Mengembalikan {ok, note, error}.
 */
export function parseNote(text, opts = {}) {
  let s = String(text || '').replace(/\r/g, '').replace(/^﻿/, '');
  const mark = s.search(new RegExp(NOTE_MARK.replace(/ /g, '\\s+'), 'i'));
  if (mark >= 0) s = s.slice(s.indexOf('\n', mark) + 1);
  s = s.replace(/^\s*```(?:markdown|md)?\s*\n/, '').replace(/\n```\s*$/, '');
  const meta = {};
  const fm = s.match(/^\s*---\n([\s\S]*?)\n---\s*\n?/);
  if (fm) { for (const line of fm[1].split('\n')) { const m = line.match(/^\s*([\w-]+)\s*:\s*(.*)$/); if (m) meta[m[1].toLowerCase()] = m[2].replace(/^["']|["']$/g, '').trim(); } s = s.slice(fm[0].length); }
  const note = { at: '', topik: '', terkait: '', diputuskan: [], dikerjakan: [], berikutnya: [], terbuka: [], isi: '' };
  let cur = null, loose = [];
  for (const raw of s.split('\n')) {
    const h = raw.match(/^\s*#{1,4}\s+(.+?)\s*$/) || raw.match(/^\s*\*\*([^*]+)\*\*\s*:?\s*$/);
    if (h) {
      const hit = SECTION.find(([, re]) => re.test(h[1]));
      if (hit) { cur = hit[0]; continue; }
      if (!note.topik && !cur) { note.topik = h[1].replace(/[#*]/g, '').trim(); continue; }
      if (cur) cur = null;
      continue;
    }
    const b = raw.match(/^\s*(?:[-*•–]|\d+[.)])\s+(.+)$/);
    if (b) { const v = b[1].replace(/\*\*|__|`/g, '').trim(); if (v.length > 1 && v !== '…') (cur ? note[cur] : loose).push(cut(v, 300)); continue; }
    if (t(raw) && !cur) note.isi += (note.isi ? '\n' : '') + t(raw);
  }
  for (const k of ['diputuskan', 'dikerjakan', 'berikutnya', 'terbuka']) note[k] = note[k].slice(0, 12);
  if (!note.diputuskan.length && !note.dikerjakan.length && !note.berikutnya.length && !note.terbuka.length && loose.length) note.dikerjakan = loose.slice(0, 12);
  note.isi = cut(note.isi, 1200);
  const fromName = String(opts.name || '').match(/^(\d{4}-\d{2}-\d{2})(?:\s+(\d{4}))?\s*(.*?)(?:\.md)?$/i);
  note.at = dd(meta.tanggal || meta.date) || (fromName ? fromName[1] : '') || opts.today || '';
  note.topik = cut(meta.topik || meta.topic || note.topik || (fromName && fromName[3] ? fromName[3].replace(/-/g, ' ') : '') || cut(note.diputuskan[0] || note.berikutnya[0] || note.dikerjakan[0] || '', 70) || 'Catatan dari Claude', 120);
  note.terkait = cut(meta.terkait || meta.related || '', 160);
  const has = note.diputuskan.length + note.dikerjakan.length + note.berikutnya.length + note.terbuka.length;
  if (!has && !note.isi) return { ok: false, note: null, error: 'Tidak ada isi catatan yang terbaca. Tempel catatan dengan judul “Yang diputuskan”, “Langkah berikutnya”, dan seterusnya.' };
  return { ok: true, note, error: '' };
}
export function noteFileName(n, time = '') {
  const slug = String(n.topik || 'catatan').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'catatan';
  return `${n.at || 'tanpa-tanggal'}${time ? ' ' + time : ''} ${slug}.md`;
}
export function noteMarkdown(n) {
  const sec = (h, a) => a.length ? `## ${h}\n${a.map(x => '- ' + x).join('\n')}\n` : '';
  return `---\njenis: catatan-claude\ntanggal: ${n.at}\ntopik: ${n.topik}\n${n.terkait ? 'terkait: ' + n.terkait + '\n' : ''}---\n${sec('Yang diputuskan', n.diputuskan)}${sec('Yang sudah dikerjakan', n.dikerjakan)}${sec('Langkah berikutnya', n.berikutnya)}${sec('Pertanyaan terbuka', n.terbuka)}${n.isi && !(n.diputuskan.length + n.dikerjakan.length + n.berikutnya.length + n.terbuka.length) ? n.isi + '\n' : ''}`;
}
/** Sidik isi (tanpa baris "diperbarui") supaya buku tidak ditulis ulang kalau isinya sama. */
export function bookHash(md) {
  let h = 2166136261; const s = String(md).replace(/^diperbarui:.*$/m, '');
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36) + ':' + s.length;
}
