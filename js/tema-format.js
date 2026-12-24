// Tema Belajar buatan Claude: format "fromodyssey-tema" v1, pembersih HTML, dan validator.
// Murni (tanpa DOM, tanpa localStorage) supaya bisa diuji di Node: node tests/tema.test.mjs
//
// Satu tema = satu unit, strukturnya sama dengan unit bawaan di js/lessons.js:
//   {id, title, icon, blurb, lessons:[{id, title, blurb, steps:[{t:'learn'|'mcq'|'fill'|'order'|'reflect'|'read', ...}]}]}
// ditambah keterangan: format, version, rev (revisi tema), made, by, source {kind, title, link}.
// Id tema diawali "t-"; id pelajaran "<id tema>-l1", "-l2", … Jangan diganti setelah dipakai: kemajuan Berta tersimpan per id.

export const TEMA_FORMAT = 'fromodyssey-tema';
export const TEMA_VERSION = 1;
export const STEP_TYPES = ['learn', 'mcq', 'fill', 'order', 'reflect', 'read'];
export const LIMITS = { lessons: 10, steps: 14, bytes: 220000 };

/* ---------------- teks & HTML ---------------- */
const INLINE = new Set(['b', 'i', 'em', 'strong', 'br', 'sub', 'sup']);
const BLOCK = new Set([...INLINE, 'p', 'ul', 'ol', 'li', 'blockquote', 'a']);

/** mode 'text' (tanpa tag; aplikasi yang meng-escape), 'inline' (b, i, em, strong, br), 'block' (+ p, ul, ol, li, blockquote, a https). */
export function cleanHtml(s, mode = 'inline') {
  let x = String(s == null ? '' : s).replace(/\u0000/g, '');
  x = x.replace(/<(script|style|iframe|object|embed|svg|math|template|noscript)\b[\s\S]*?<\/\1\s*>/gi, '').replace(/<!--[\s\S]*?-->/g, '');
  if (mode === 'text') return x.replace(/<[^>]*>/g, ' ').replace(/[ \t ]+/g, ' ').replace(/\s*\n\s*/g, ' ').trim();
  const allowed = mode === 'block' ? BLOCK : INLINE;
  x = x.replace(/<\/?([a-zA-Z][a-zA-Z0-9]*)\b([^<>]*)>|<|>/g, (m, tag, attrs) => {
    if (!tag) return m === '<' ? '&lt;' : '&gt;';
    tag = tag.toLowerCase();
    if (!allowed.has(tag)) return '';
    if (m[1] === '/') return tag === 'br' ? '' : `</${tag}>`;
    if (tag === 'br') return '<br>';
    if (tag === 'a') {
      const hm = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(attrs || '');
      const href = hm ? (hm[1] != null ? hm[1] : hm[2]) : '';
      return /^https:\/\/[^\s"'<>`]+$/i.test(href) ? `<a href="${href.replace(/&(?!amp;)/g, '&amp;')}" target="_blank" rel="noopener">` : '<a>';
    }
    return `<${tag}>`;
  });
  return x.replace(/[ \t ]+/g, ' ').trim();
}

export function slugify(s, max = 40) {
  return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, max).replace(/-+$/g, '');
}
const ID_RE = /^t-[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$/;
const httpsOk = u => typeof u === 'string' && /^https:\/\/[^\s"'<>`]+$/i.test(u.trim());
const str = v => typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '';
const cap = (s, n) => s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + '…' : s;

/* ---------------- mengambil JSON dari tempelan ---------------- */
function stripLoose(t) {
  // buang komentar // dan /* */ di luar string, lalu koma sebelum } atau ]
  let out = '', inStr = false, q = '', i = 0;
  while (i < t.length) {
    const c = t[i], n = t[i + 1];
    if (inStr) { out += c; if (c === '\\') { out += n || ''; i += 2; continue; } if (c === q) inStr = false; i++; continue; }
    if (c === '"') { inStr = true; q = c; out += c; i++; continue; }
    if (c === '/' && n === '/') { while (i < t.length && t[i] !== '\n') i++; continue; }
    if (c === '/' && n === '*') { i += 2; while (i < t.length && !(t[i] === '*' && t[i + 1] === '/')) i++; i += 2; continue; }
    out += c; i++;
  }
  return out.replace(/,\s*([}\]])/g, '$1');
}
function parseLoose(t) {
  try { return JSON.parse(t); } catch (e) {
    try { return JSON.parse(stripLoose(t)); } catch (_) {
      // last resort: keys and strings quoted with curly quotes (copied from rich text)
      return JSON.parse(stripLoose(t.replace(/[“”]/g, '"')));
    }
  }
}
function balancedFrom(t, start) {
  let depth = 0, inStr = false;
  for (let i = start; i < t.length; i++) {
    const c = t[i];
    if (inStr) { if (c === '\\') { i++; continue; } if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return t.slice(start, i + 1);
  }
  return null;
}
/** Ambil objek JSON dari teks tempelan: JSON murni, blok ```json```, atau objek pertama di tengah jawaban Claude. */
export function extractJson(text) {
  const t = String(text || '').replace(/^﻿/, '').trim();
  if (!t) throw new Error('Kosong. Tempel jawaban Claude yang berisi tema (blok ```json```).');
  const tries = [];
  if (/^[{[]/.test(t)) tries.push(t);
  const fences = [...t.matchAll(/```(?:json|JSON)?\s*\n([\s\S]*?)```/g)].map(m => m[1].trim());
  tries.push(...fences.filter(f => /^[{[]/.test(f)));
  const at = t.indexOf('{');
  if (at >= 0) { const b = balancedFrom(t, at); if (b) tries.push(b); }
  let lastErr = null;
  for (const c of tries) { try { return parseLoose(c); } catch (e) { lastErr = e; } }
  throw new Error(lastErr ? `JSON-nya tidak terbaca (${lastErr.message}). Minta Claude mengirim ulang temanya dalam satu blok kode json.` : 'Tidak menemukan tema (JSON) di teks itu.');
}

/* ---------------- validator ---------------- */
function step(st, where, warn) {
  if (!st || typeof st !== 'object') { warn(`${where}: bukan langkah, dibuang.`); return null; }
  const t = str(st.t || st.type).toLowerCase();
  if (!STEP_TYPES.includes(t)) { warn(`${where}: jenis “${t || '?'}” tidak dikenal, dibuang.`); return null; }
  const inl = v => cap(cleanHtml(str(v), 'inline'), 900);
  const txt = (v, n = 300) => cap(cleanHtml(str(v), 'text'), n);
  if (t === 'learn') {
    const body = cap(cleanHtml(str(st.body || st.text), 'block'), 6000);
    if (!body) { warn(`${where}: kartu "learn" tanpa isi, dibuang.`); return null; }
    return { t, title: inl(st.title), body };
  }
  if (t === 'mcq') {
    const q = inl(st.q || st.question); const opts = (Array.isArray(st.options) ? st.options : []).map(inl).filter(Boolean).slice(0, 6);
    const a = [st.a, st.answer].map(v => typeof v === 'string' && /^\d+$/.test(v.trim()) ? +v : v).find(Number.isInteger) ?? -1;
    if (!q || opts.length < 2 || a < 0 || a >= opts.length) { warn(`${where}: soal pilihan ganda tidak lengkap (perlu q, 2–6 options, a = indeks benar), dibuang.`); return null; }
    return { t, q, options: opts, a, why: inl(st.why) };
  }
  if (t === 'fill') {
    const q = inl(st.q || st.question);
    const answers = (Array.isArray(st.answers) ? st.answers : [st.answers || st.answer]).map(v => txt(v, 120)).filter(Boolean).slice(0, 8);
    if (!q || !answers.length) { warn(`${where}: isian tanpa pertanyaan atau jawaban, dibuang.`); return null; }
    return { t, q, answers, why: inl(st.why) };
  }
  if (t === 'order') {
    const q = inl(st.q || st.question) || 'Urutkan.';
    const items = (Array.isArray(st.items) ? st.items : []).map(v => txt(v, 200)).filter(Boolean).slice(0, 8);
    if (items.length < 2 || new Set(items).size !== items.length) { warn(`${where}: urutan perlu 2–8 butir yang berbeda, dibuang.`); return null; }
    return { t, q, items, why: inl(st.why) };
  }
  if (t === 'reflect') {
    const q = inl(st.q || st.question);
    if (!q) { warn(`${where}: refleksi tanpa pertanyaan, dibuang.`); return null; }
    return { t, q, hint: txt(st.hint, 400) };
  }
  // read
  const title = txt(st.title, 240);
  if (!title) { warn(`${where}: bacaan tanpa judul, dibuang.`); return null; }
  const out = { t, title, author: txt(st.author, 200), why: inl(st.why) };
  const yr = str(st.year).trim(); if (/^\d{3,4}[a-z]?$/.test(yr)) out.year = /^\d+$/.test(yr) ? +yr : yr;
  if (st.url) { if (httpsOk(st.url)) out.url = st.url.trim(); else warn(`${where}: tautan bacaan bukan https, dihapus.`); }
  return out;
}

/**
 * Periksa dan rapikan tema. Mengembalikan {ok, tema, errors, warnings}.
 * opts.today = 'YYYY-MM-DD' (untuk "made" bila kosong).
 */
export function validateTema(input, opts = {}) {
  const errors = [], warnings = [];
  const warn = m => warnings.push(m);
  let x = input;
  if (typeof x === 'string') { try { x = extractJson(x); } catch (e) { return { ok: false, tema: null, errors: [e.message], warnings }; } }
  if (Array.isArray(x)) x = x[0];
  if (x && typeof x === 'object' && x.tema && typeof x.tema === 'object') x = x.tema;
  if (!x || typeof x !== 'object') return { ok: false, tema: null, errors: ['Bukan tema: harus berupa objek JSON.'], warnings };
  try { if (JSON.stringify(x).length > LIMITS.bytes) return { ok: false, tema: null, errors: ['Temanya terlalu besar (lebih dari ±200 KB). Minta Claude memecahnya jadi dua tema.'], warnings }; } catch (_) {}
  if (x.format && x.format !== TEMA_FORMAT) warn(`format “${x.format}” bukan “${TEMA_FORMAT}”; tetap dicoba.`);
  if (x.version && +x.version > TEMA_VERSION) warn(`versi format ${x.version} lebih baru dari yang dikenal aplikasi (${TEMA_VERSION}); tetap dicoba.`);

  const title = cap(cleanHtml(str(x.title || x.judul), 'text'), 90);
  if (!title) errors.push('Tema perlu "title".');
  let id = str(x.id).trim().toLowerCase();
  if (id && !id.startsWith('t-') && /^[a-z0-9-]+$/.test(id)) { warn(`id “${id}” diberi awalan t-.`); id = 't-' + id; }
  if (!ID_RE.test(id)) {
    const made = 't-' + (slugify(title) || 'tema');
    if (id) warn(`id “${id}” tidak sah (huruf kecil, angka, tanda minus, diawali t-); diganti “${made}”.`);
    id = made.length >= 5 ? made : made + '-baru';
  }
  const rawLessons = Array.isArray(x.lessons) ? x.lessons : Array.isArray(x.pelajaran) ? x.pelajaran : [];
  if (!rawLessons.length) errors.push('Tema perlu "lessons" (minimal satu pelajaran).');
  if (rawLessons.length > LIMITS.lessons) warn(`Lebih dari ${LIMITS.lessons} pelajaran; sisanya dibuang.`);
  const lessons = [], ids = new Set();
  rawLessons.slice(0, LIMITS.lessons).forEach((L, li) => {
    if (!L || typeof L !== 'object') { warn(`Pelajaran ${li + 1}: bukan objek, dibuang.`); return; }
    const n = lessons.length + 1;
    let lid = str(L.id).trim().toLowerCase();
    if (!lid.startsWith(id + '-') || !/^[a-z0-9-]+$/.test(lid) || ids.has(lid)) {
      const fresh = `${id}-l${n}`;
      if (lid) warn(`Pelajaran ${li + 1}: id “${lid}” diganti “${fresh}” (harus diawali id tema dan unik).`);
      lid = ids.has(fresh) ? `${id}-l${n}-${li}` : fresh;
    }
    const steps = (Array.isArray(L.steps) ? L.steps : []).slice(0, LIMITS.steps).map((s, si) => step(s, `Pelajaran ${li + 1}, langkah ${si + 1}`, warn)).filter(Boolean);
    if ((L.steps || []).length > LIMITS.steps) warn(`Pelajaran ${li + 1}: lebih dari ${LIMITS.steps} langkah; sisanya dibuang.`);
    if (steps.length < 2) { warn(`Pelajaran ${li + 1} dibuang: kurang dari 2 langkah yang sah.`); return; }
    ids.add(lid);
    lessons.push({ id: lid, title: cap(cleanHtml(str(L.title), 'text'), 90) || `Pelajaran ${n}`, blurb: cap(cleanHtml(str(L.blurb), 'text'), 160), steps });
  });
  if (rawLessons.length && !lessons.length) errors.push('Tidak ada pelajaran yang sah setelah diperiksa.');

  const src = x.source && typeof x.source === 'object' ? x.source : null;
  const tema = {
    format: TEMA_FORMAT, version: TEMA_VERSION,
    rev: Number.isInteger(x.rev) && x.rev > 0 ? x.rev : 1,
    id, title,
    icon: cap(cleanHtml(str(x.icon), 'text'), 8) || '✦',
    blurb: cap(cleanHtml(str(x.blurb), 'text'), 240),
    made: /^\d{4}-\d{2}-\d{2}$/.test(str(x.made)) ? x.made : (opts.today || new Date().toISOString().slice(0, 10)),
    by: cap(cleanHtml(str(x.by), 'text'), 60) || 'Claude',
    lessons,
  };
  if (src) {
    const s = { kind: cap(cleanHtml(str(src.kind), 'text'), 30), title: cap(cleanHtml(str(src.title), 'text'), 160) };
    if (httpsOk(src.link)) s.link = src.link.trim();
    if (s.kind || s.title) tema.source = s;
  }
  return { ok: !errors.length, tema: errors.length ? null : tema, errors, warnings };
}

export const temaToJson = t => JSON.stringify(t, null, 2);
export const countSteps = t => (t.lessons || []).reduce((n, l) => n + l.steps.length, 0);

/* ---------------- petunjuk untuk Claude (dipakai di brief dan di docs/claude/tema-belajar.md) ---------------- */
export const TEMA_GUIDE_URL = 'https://github.com/sambeltempoyak/fromodyssey/blob/main/docs/claude/tema-belajar.md';

export const TEMA_SPEC = `Tema Belajar fromodyssey = satu unit seperti unit bawaan di js/lessons.js: beberapa pelajaran pendek (±5 menit), tiap pelajaran berisi langkah-langkah. Kirim sebagai JSON format "fromodyssey-tema" versi 1:

\`\`\`json
{
  "format": "fromodyssey-tema", "version": 1, "rev": 1,
  "id": "t-etnografi-bunyi",
  "title": "Etnografi bunyi untuk lamaran PhD",
  "icon": "🎧",
  "blurb": "Satu kalimat: apa yang dikuasai setelah tema ini.",
  "made": "2026-12-11", "by": "Claude Berta",
  "source": {"kind": "peluang", "title": "Judul peluang atau topik asal", "link": "https://..."},
  "lessons": [
    {"id": "t-etnografi-bunyi-l1", "title": "Judul pelajaran", "blurb": "Subjudul pendek", "steps": [
      {"t": "learn", "title": "Judul kartu", "body": "<p>Penjelasan singkat.</p><ul><li>poin</li></ul>"},
      {"t": "mcq", "q": "Pertanyaan?", "options": ["A", "B", "C", "D"], "a": 2, "why": "Kenapa C benar."},
      {"t": "fill", "q": "Istilah untuk … adalah … (satu kata)", "answers": ["jawaban", "variasi ejaan"], "why": "Penjelasan."},
      {"t": "order", "q": "Urutkan dari yang paling awal.", "items": ["pertama", "kedua", "ketiga"], "why": "Penjelasan."},
      {"t": "reflect", "q": "Pertanyaan refleksi dari pengalaman lapangan.", "hint": "Petunjuk menulis."},
      {"t": "read", "title": "Judul bacaan", "author": "Penulis", "year": 2015, "why": "Kenapa ini dibaca.", "url": "https://contoh.org/bacaan"}
    ]}
  ]
}
\`\`\`

Aturan:
- 3–6 pelajaran, tiap pelajaran 5–9 langkah: 1–2 "learn" dulu, lalu soal ("mcq", "fill", "order"), satu "reflect", tutup dengan satu "read".
- "id" tema: huruf kecil, angka dan tanda minus, diawali "t-". Id pelajaran = id tema + "-l1", "-l2", dan seterusnya.
- "url" di bacaan dan "source" boleh dihilangkan kalau tidak ada tautan yang pasti.
- "a" = nomor urut jawaban benar, mulai dari 0. "order": tulis "items" dalam urutan yang BENAR (aplikasi yang mengacak). "fill": jawaban pendek, beri beberapa variasi ejaan.
- HTML hanya boleh di "body", "q", "options", dan "why": p, ul, ol, li, b, i, em, strong, blockquote, br, dan a dengan tautan https. Kolom lain teks biasa. Tanpa komentar di dalam JSON.
- Bahasa Indonesia santai ("kamu"); istilah akademik boleh dalam bahasa Inggris. Pakai contoh dari lapangan Berta (Orang Rimba, Sumba, Semarang) kalau pas.
- Pilihan mcq: panjang dan gaya keempatnya mirip, pengecohnya masuk akal, dan jawaban benar tidak selalu yang terpanjang. Urutan pilihan diacak di layar, jadi di "why" sebut isinya, bukan "opsi ketiga".
- Jangan mengarang kutipan, tahun, atau judul. Bacaan hanya yang kamu yakin ada; kalau ragu, katakan di "why" dan jangan beri "url".
- Memperbaiki tema yang sudah ada: id tema dan id pelajaran JANGAN diganti (kemajuan Berta tersimpan per id); naikkan "rev".`;

export const TEMA_DELIVERY = [
  'Kirim temanya utuh dalam SATU blok kode ```json``` di jawabanmu. Aku akan menyalinnya ke fromodyssey → Belajar → Tema → “Tempel tema dari Claude”; aplikasinya memeriksa format dan memberi tahu kalau ada yang salah.',
  'Kalau kamu bisa membuat berkas di Google Drive-ku dan menemukan folder “tema” di dalam “99 Sistem” milik fromodyssey (ada BACA-AKU.md di dalamnya), simpan juga sebagai berkas baru “<id>.json” di sana: aplikasinya mengambil sendiri. Jangan menimpa atau menghapus berkas lain.',
  'Kalau kamu bekerja di repo sambeltempoyak/fromodyssey (Claude Code) dan aku setuju temanya terbuka untuk umum: simpan sebagai tema/<id>.json, tambahkan nama berkasnya ke tema/index.json, ikuti CLAUDE.md. Repo itu publik, jadi jangan memasukkan hal pribadi atau strategi lamaranku.',
  `Panduan lengkap (dengan contoh dan cara mengecek): ${TEMA_GUIDE_URL}`,
];
