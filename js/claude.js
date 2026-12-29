// fromodyssey ↔ Claude milik Berta. Adaptor tipis di atas pustaka lib/claude-bridge (app-agnostic, versi di README-nya).
// - Klik kanan (laptop) / tahan lama (HP) di mana saja → menu "Bawa ke Claude" dengan konteks bagian itu.
// - Tombol "Tindak lanjuti di Claude" hanya di tempat kunci: rincian peluang dan kartu Pelacak; "Minta Claude membuat tema" di Belajar.
// - Konteks tiap bagian disusun oleh "provider" di bawah; brief-nya ditulis untuk Claude, bukan untuk manusia.
// Arsitektur dan alasannya: docs/claude/README.md · lib/claude-bridge/README.md
import { createBridge } from '../lib/claude-bridge/ui.js';
import { clip, tidy } from '../lib/claude-bridge/brief.js';
import { S, save, toast, fmtDate, daysLeft, allKeywords, jejak, today } from './util.js';
import { profileLines, briefSection, BOOK_NAME, NOTES_DIR } from './perjalanan.js';
import { NOTE_SPEC, NOTE_MARK } from './perjalanan-format.js';
import { oppById } from './radar.js';
import { VERDICT, APPLICANT, TYPE_LABEL } from './analyze.js';
import { terbuka, STATUS, muatIsi, kartuDua } from './koleksi.js';
import { UNITS } from './lessons.js';
import { allLessons, units, findTheme, claudeThemes } from './tema.js';
import { TEMA_SPEC, TEMA_DELIVERY, temaToJson } from './tema-format.js';
import { readerDoc } from './reader.js';
import { kanvasLookup } from './kanvas.js';
import * as drive from './drive.js';
import { noteContext, diskusiText } from './tanggap.js';

const REPO = { name: 'sambeltempoyak/fromodyssey', branch: 'main' };
const base = () => location.origin + location.pathname;
const appLink = hash => base() + hash;
const lines = a => (a || []).filter(Boolean).map(x => '- ' + tidy(x)).join('\n');

/* ---------------- tentang Berta (fakta profesional; sama dengan config/profil.md yang publik) ---------------- */
function profile() {
  const kw = allKeywords().slice(0, 18).join(', ');
  return [...profileLines(), kw ? `Minat dan kata kunciku: ${kw}.` : '', 'Mencari PhD berdana penuh atau hibah riset, sebagai pribadi atau lewat Sokola.'].filter(Boolean);
}
const RULES = [
  'Jawab dalam bahasa Indonesia yang santai dan hangat (pakai "kamu"); istilah akademik boleh dalam bahasa Inggris.',
  'Kalau ada yang belum jelas, tanyakan dulu satu atau dua hal singkat sebelum bekerja panjang.',
  'Jangan mengarang nama orang, tenggat, judul, kutipan, atau angka. Kalau kamu bisa mencari di web, cek dan sertakan tautannya; kalau tidak bisa memastikan, katakan terus terang.',
  'Kalau kamu punya akses ke Google Drive-ku atau repo sambeltempoyak/fromodyssey, boleh dipakai untuk membaca konteks. Jangan menghapus atau menimpa apa pun tanpa bertanya.',
  `Kalau obrolan ini menghasilkan keputusan, rencana, atau kemajuan: tulis satu catatan baru untuk Buku Perjalanan-ku (format ada di bagian akhir buku itu; foldernya “catatan” di sebelah “${BOOK_NAME}”). Kalau kamu tidak bisa menulis ke Drive-ku, akhiri jawabanmu dengan judul **${NOTE_MARK}** lalu catatannya, supaya bisa kutempel di aplikasi.`,
];

const PAGE = { home: 'Rimba', kerja: 'Kemah', koleksi: 'Koleksi', radar: 'Peluang', learn: 'Belajar', lesson: 'Belajar › pelajaran', read: 'Baca', files: 'Berkas', kanvas: 'Berkas › Lemari artifak', ngobrol: 'Rimba › Ngobrol', settings: 'Aku', perjalanan: 'Aku › Buku Perjalanan' };
function page() {
  if (document.querySelector('.reader-ov')) return 'Pembaca dokumen';
  const [p, sub] = (location.hash.replace(/^#\/?/, '') || 'learn').split('/');
  if (p === 'radar' && sub === 'item') return 'Peluang › rincian';
  if (p === 'radar' && sub) return 'Peluang › ' + sub;
  return PAGE[p] || 'fromodyssey';
}

/* ---------------- peluang ---------------- */
const ftaskBack = [
  'Akhiri jawabanmu dengan bagian berjudul **Untuk Pelacak fromodyssey**: 3–8 langkah berikutnya, satu baris per langkah, tiap baris diawali "- " dan dimulai dengan kata kerja (mis. "- Kirim email perkenalan ke Dr X"). Aku akan menempelnya ke checklist Pelacak di aplikasi.',
  'Kalau kamu menulis draf (email, proposal, CV), buat sebagai artefak atau dokumen terpisah supaya muncul di Kanvas-ku.',
];
const temaTask = (on = false) => ({
  id: 'tema', icon: '🪶', label: 'Buat tema Belajar baru', hint: 'Claude menyusun pelajaran dengan format Belajar; kamu tempel di Belajar', on, code: true,
  ask: 'Setelah semuanya jelas, buatkan satu tema Belajar untuk aplikasiku dari bahan yang paling perlu kukuasai untuk ini, mengikuti format di lampiran. Tanyakan dulu apakah aku mau sekarang atau nanti.',
  appendix: [{ heading: 'format tema Belajar', body: TEMA_SPEC }], back: TEMA_DELIVERY,
});
function oppTasks(o, tracked) {
  const a = o.an || {}; const type = a.type || o.type || 'grant';
  const applicant = a.applicant || o.applicant;
  const person = type === 'phd' ? 'supervisor' : 'mentor atau tuan rumah';
  return [
    { id: 'cek', icon: '✅', label: 'Cek laman resmi & kelayakan', on: true,
      ask: 'Buka laman resminya (tautan di atas) dan pastikan info terbaru: tenggat (dengan zona waktu), syarat kelayakan untuk warga Indonesia, apa yang didanai, dan cara mendaftar. Tandai apa pun yang membuatku tidak memenuhi syarat. Kalau laman itu tidak bisa kamu buka, katakan, dan sebutkan apa yang harus kucek sendiri.' },
    { id: 'dokumen', icon: '📄', label: 'Dokumen lamaran yang harus kubuat', on: true,
      ask: 'Daftar semua dokumen yang diminta (mis. CV, research proposal/statement, motivation letter, writing sample, transkrip, surat rekomendasi, bukti bahasa Inggris), lengkap dengan batas kata atau halaman bila disebut. Untuk tiap dokumen: apa yang sudah bisa kusiapkan dari pengalamanku, kerangka isinya, dan siapa yang perlu kuhubungi (mis. pemberi rekomendasi).' },
    ['phd', 'fellowship'].includes(type) && { id: 'supervisor', icon: '🧑‍🏫', label: `Calon ${person} yang perlu kuhubungi`, on: true,
      ask: `Cari 3–5 calon ${person} di lembaga ini yang karyanya paling dekat dengan minatku. Untuk tiap orang: nama, jabatan, 2 karya terbaru (judul, tahun, tautan), kenapa cocok denganku, dan satu kalimat pembuka email yang spesifik untuk orang itu. Tandai siapa yang tampaknya menerima mahasiswa atau fellow baru kalau bisa dicek. Jangan mengarang nama atau karya.` },
    { id: 'topik', icon: '📚', label: 'Topik, teori & bacaan yang perlu kukuasai', on: type !== 'course',
      ask: 'Apa topik, perdebatan teoretis, dan metode yang perlu kukuasai supaya lamaranku kuat untuk peluang ini? Sambungkan dengan minat dan lapanganku. Beri 5–8 bacaan inti (penulis, tahun, judul; hanya yang kamu yakin ada) dan kenapa masing-masing penting untuk lamaran ini.' },
    { id: 'jadwal', icon: '🗓', label: 'Rencana mundur dari tenggat', on: true,
      ask: 'Susun rencana per minggu, mundur dari tenggat (kalau tenggatnya belum pasti, pakai perkiraan dan tandai). Mulai dari minggu ini, realistis untuk orang yang juga bekerja penuh waktu.' },
    ['lembaga', 'keduanya'].includes(applicant) && { id: 'lembaga', icon: '🏛', label: 'Jalur lewat Sokola', on: applicant === 'lembaga',
      ask: 'Peluang ini bisa (atau harus) diajukan lewat lembaga. Apa yang perlu disiapkan Sokola Institute (dokumen legal, anggaran, mitra, rekam jejak), siapa sebaiknya pengusulnya, dan apakah lebih baik lewat Sokola atau pribadi?' },
    temaTask(false),
  ].filter(Boolean);
}
function oppFields(o, tracked) {
  const a = o.an || {}, R = a.requirements || {};
  const V = VERDICT[a.verdict];
  const dl = a.deadline ? `${fmtDate(a.deadline)}${a.daysLeft != null ? ` (${a.daysLeft < 0 ? 'sudah lewat' : 'sisa ' + a.daysLeft + ' hari'})` : ''}` : a.rolling ? 'dibuka terus (rolling)' : 'belum diketahui: cek laman resmi';
  const dana = [a.amount && 'dana ' + a.amount, a.stipend && 'stipend ' + a.stipend, a.fees, { full: 'didanai penuh', partial: 'didanai sebagian', none: 'tidak didanai' }[a.funded]].filter(Boolean).join('; ');
  const reqs = [...(R.eligibility || []), ...(R.degree || []), ...(R.english || []), ...(R.skills || [])].slice(0, 8);
  const f = [
    ['Lembaga', o.org], ['Sumber', o.source], ['Tautan resmi', o.link],
    ['Tenggat', dl], ['Mulai', a.start], ['Jenjang', a.level && a.level.toLowerCase() !== String(TYPE_LABEL[a.type || o.type] || '').toLowerCase() ? a.level : ''], ['Dana', dana], ['Lokasi', a.location],
    ['Siapa yang mengajukan', APPLICANT[a.applicant] ? `${APPLICANT[a.applicant]} (${a.applicant})` : ''],
    ['Ringkasan', a.summary || o.summary], ['Kenapa cocok menurut aplikasi', a.whyRelevant], ['Kata scout mingguan', o.why],
    ['Skor aplikasi', a.priority != null ? `${a.priority}/99${V ? ' · ' + V.label : ''}` : ''],
    ['Syarat yang terbaca', lines(reqs)], ['Cara daftar yang terbaca', lines(a.howToApply)],
    ['Penghalang yang terbaca', lines((a.blockers || []).map(b => (b.sev === 'high' ? '🚩 ' : '⚠️ ') + b.text))],
    ['Yang menguntungkanku', lines((a.positives || []).map(p => p.text))],
    ['Langkah dari scout', lines(o.steps)], ['Kontak di pengumuman', (a.contacts || []).join(', ')],
  ];
  if (tracked) f.push(['Di Pelacak-ku', `tahap ${tracked.stage}${tracked.deadline ? ', tenggat dicatat ' + fmtDate(tracked.deadline) : ''}`],
    ['Checklist-ku', tracked.steps.map(s => `${s.done ? '[x]' : '[ ]'} ${s.t}`).join('\n')], ['Catatanku', tracked.notes]);
  return f;
}
async function oppContext(id, target, trackedId) {
  const o = id ? await oppById(id) : null;
  const tracked = (S().tracker || []).find(t => (trackedId && t.id === trackedId) || (o && t.oppId === o.id));
  if (!o && !tracked) return null;
  const opp = o || { id: tracked.oppId, title: tracked.title, org: tracked.org, link: tracked.link, type: tracked.type, applicant: tracked.applicant, an: { type: tracked.type, applicant: tracked.applicant, deadline: tracked.deadline, daysLeft: daysLeft(tracked.deadline) } };
  const section = target && target.closest && target.closest('section.card, .flagrow, .verdict');
  return {
    kind: 'peluang', label: 'Peluang ' + (TYPE_LABEL[opp.an?.type || opp.type] || ''), title: opp.title, ref: { oppId: opp.id, trackedId: tracked && tracked.id },
    link: opp.id && o ? appLink('#/radar/item/' + encodeURIComponent(opp.id)) : appLink('#/radar/pelacak'),
    fields: oppFields(opp, tracked),
    text: section ? clip(section.innerText, 1500) : '',
    defaultIntent: 'tindak',
    intents: [{ id: 'tindak', icon: '🎯', label: 'Tindak lanjuti peluang ini', menuLabel: 'Tindak lanjuti di Claude',
      ask: 'Aku mau menindaklanjuti peluang ini dengan serius. Bantu aku memahami apa yang harus kulakukan, mulai dari yang paling mendesak, dengan langkah yang konkret.',
      tasks: oppTasks(opp, tracked), back: ftaskBack }],
  };
}

/* ---------------- Belajar ---------------- */
function lessonContext(lessonId, target) {
  const l = allLessons().find(x => x.id === lessonId); if (!l) return null;
  const inPlayer = target && target.closest && target.closest('.lesson');
  const step = inPlayer && document.querySelector('#stepBox');
  return {
    kind: 'pelajaran', label: l.unit.claude ? 'Pelajaran (tema dari Claude)' : 'Pelajaran', title: l.title,
    link: appLink('#/lesson/' + encodeURIComponent(l.id)),
    fields: [['Unit/tema', `${l.unit.icon || ''} ${l.unit.title}`], ['Tentang pelajaran', l.blurb], ['Isi pelajaran', l.steps.map(s => `${s.t}: ${tidy((s.title || s.q || '').replace(/<[^>]+>/g, ''))}`).join('\n')]],
    text: step ? clip(step.innerText, 2500) : '',
    defaultIntent: 'jelaskan',
    intents: [
      { id: 'jelaskan', icon: '🔎', label: 'Jelaskan lebih dalam', ask: 'Jelaskan bagian pelajaran ini lebih dalam: konteksnya, contoh dari lapanganku, perdebatan yang terkait, dan 2–3 bacaan lanjutan (hanya yang kamu yakin ada). Kalau ada yang kurang tepat di pelajarannya, katakan.' },
      { id: 'tema-lanjut', icon: '🪶', label: 'Jadikan tema Belajar baru', code: true, ask: 'Buatkan satu tema Belajar baru yang memperdalam pelajaran ini, mengikuti format di lampiran. Tanyakan dulu ke arah mana aku mau memperdalamnya.', appendix: [{ heading: 'format tema Belajar', body: TEMA_SPEC }], back: TEMA_DELIVERY },
    ],
  };
}
function unitContext(unitId) {
  const u = units().find(x => x.id === unitId); if (!u) return null;
  const done = u.lessons.filter(l => S().lessons[l.id]?.done).length;
  const ctx = {
    kind: 'unit', label: u.claude ? 'Tema Belajar dari Claude' : 'Unit Belajar', title: `${u.icon || ''} ${u.title}`.trim(),
    link: appLink('#/learn'),
    fields: [['Tentang', u.blurb], ['Pelajaran', u.lessons.map((l, i) => `${i + 1}. ${l.title}${S().lessons[l.id]?.done ? ' (selesai)' : ''}`).join('\n')], ['Kemajuanku', `${done}/${u.lessons.length} pelajaran selesai`],
      u.claude && u.source ? ['Asal tema', [u.source.kind, u.source.title, u.source.link].filter(Boolean).join(' · ')] : null].filter(Boolean),
    intents: [{ id: 'tema-lanjut', icon: '🪶', label: 'Buat tema lanjutan', code: true, ask: 'Buatkan satu tema Belajar baru yang melanjutkan unit ini (jangan mengulang isinya), mengikuti format di lampiran. Tanyakan dulu ke arah mana aku mau melanjutkannya.', appendix: [{ heading: 'format tema Belajar', body: TEMA_SPEC }], back: TEMA_DELIVERY }],
  };
  if (u.claude) {
    const t = findTheme(u.id);
    ctx.intents.unshift({ id: 'perbaiki-tema', icon: '✨', label: 'Perbaiki tema ini', code: true,
      ask: 'Perbaiki tema Belajar ini (JSON lengkapnya di lampiran): cek fakta dan bacaan, perjelas penjelasan, perbaiki soal yang ambigu, tambahkan yang kurang. Pertahankan "id" tema dan semua "id" pelajaran, lalu naikkan "rev" satu angka.',
      appendix: [{ heading: 'tema saat ini (JSON)', body: '```json\n' + temaToJson(stripMeta(t)) + '\n```' }, { heading: 'format tema Belajar', body: TEMA_SPEC }], back: TEMA_DELIVERY });
    ctx.defaultIntent = 'perbaiki-tema';
  }
  return ctx;
}
const stripMeta = t => { const { claude, src, at, ...rest } = t || {}; return rest; };

/** Belajar → Tema → "✦ Minta Claude membuat tema". */
export function requestTheme(seed = '') {
  const tracker = (S().tracker || []).filter(t => t.stage !== 'Outcome').slice(0, 8);
  const mine = claudeThemes();
  return bridge().open({
    kind: 'tema-baru', label: 'Tema Belajar baru', title: 'Tema Belajar baru bersama Claude', link: appLink('#/learn'),
    fields: [['Unit bawaan yang sudah ada', UNITS.map(u => `${u.icon} ${u.title}`).join('; ')],
      mine.length ? ['Tema dari Claude yang sudah ada', mine.map(t => `${t.icon} ${t.title} (${t.id})`).join('; ')] : null,
      tracker.length ? ['Peluang yang sedang kulacak', tracker.map(t => `${t.title}${t.org ? ' — ' + t.org : ''}${t.deadline ? ' (tenggat ' + fmtDate(t.deadline) + ')' : ''}`).join('\n')] : null].filter(Boolean),
    baseIntents: false, defaultIntent: 'tema',
    intents: [{ id: 'tema', icon: '🪶', label: 'Buatkan tema Belajar', code: true,
      ask: 'Buatkan satu tema Belajar baru untuk aplikasiku. Topiknya kutulis di bawah. Sebelum menulis, tanyakan dulu 1–2 hal: untuk apa tema ini (mis. lamaran tertentu), seberapa dalam, dan apakah ada bacaan yang sudah kupunya. Jangan mengulang unit yang sudah ada (daftarnya di atas). Lalu tulis temanya mengikuti format di lampiran.',
      tasks: tracker.length ? [{ id: 'lacak', icon: '🎯', label: 'Kaitkan dengan peluang yang kulacak', on: true, ask: 'Kalau relevan, kaitkan isi tema dengan peluang yang sedang kulacak (daftarnya di atas): apa yang perlu kukuasai untuk lamaran-lamaran itu.' }] : [],
      appendix: [{ heading: 'format tema Belajar', body: TEMA_SPEC }], back: TEMA_DELIVERY }],
  }, { question: seed });
}

/* ---------------- Kanvas, pembaca, berkas, bacaan ---------------- */
function kanvasContext(el) {
  if (el.matches('[data-item]')) {
    const r = kanvasLookup('item', el.dataset.item); if (!r) return null;
    const { item: i, folder: f } = r;
    return { kind: 'artifak', label: 'Artifak Claude (Kanvas)', title: i.title, link: i.url || appLink('#/kanvas'),
      fields: [['Jenis', i.type], ['Tautan artifak', i.url], ['Folder', f ? `${f.emoji || ''} ${f.name}` : ''], ['Terakhir diubah', i.updated], ['Catatan', i.note]],
      defaultIntent: 'lanjut',
      intents: [{ id: 'lanjut', icon: '🗂', label: 'Lanjutkan artifak ini', ask: 'Buka artifak ini (tautannya di atas; itu artefak Claude milikku) dan bantu aku melanjutkannya: ringkas dulu isinya dalam 3–5 poin, lalu tanyakan apa yang mau kukembangkan. Kalau kamu tidak bisa membukanya, katakan, nanti kutempel isinya.' }] };
  }
  const r = kanvasLookup('folder', el.dataset.drop); if (!r) return null;
  return { kind: 'folder', label: 'Folder di Kanvas', title: `${r.folder.emoji || ''} ${r.folder.name}`.trim(), link: appLink('#/kanvas'),
    fields: [['Tentang folder', r.folder.blurb], ['Isi', r.items.map(i => `${i.title} (${i.type})${i.url ? ' — ' + i.url : ''}`).join('\n')]] };
}
function readerContext(target) {
  const d = readerDoc(); if (!d) return null;
  const md = String(d.md || '');
  const para = target && target.closest && target.closest('.rd-body p, .rd-body li, .rd-body blockquote, .rd-body h2, .rd-body h3');
  const whole = md.length <= 12000;
  return {
    kind: 'dokumen', label: d.subtitle ? 'Dokumen · ' + d.subtitle : 'Dokumen', title: d.title,
    fields: [['Berkas', d.filename], ['Tautan asli', d.openUrl]],
    text: para ? clip(para.innerText, 1500) : '',
    sections: [{ heading: whole ? 'Isi dokumen (Markdown)' : 'Awal dokumen (Markdown, dipotong; dokumen lengkap ada di Drive-ku)', body: '````markdown\n' + (whole ? md : md.slice(0, 9000) + '\n…') + '\n````' }],
    defaultIntent: 'bahas',
    intents: [{ id: 'ringkas', icon: '📝', label: 'Ringkas & beri catatan kritis', ask: 'Ringkas dokumen ini dalam 5–8 poin, lalu beri catatan kritis: argumen utama, kekuatan, kelemahan, dan bagaimana ini berguna (atau tidak) untuk minat risetku.' }],
  };
}
async function fileContext(el) {
  let idx = null; try { idx = await drive.loadIndex(); } catch (_) {}
  const f = idx && idx.files.find(x => x.id === el.dataset.id);
  if (!f) return null;
  return { kind: 'berkas', label: 'Berkas di Drive', title: f.title || f.name, link: appLink('#/files'),
    fields: [['Nama berkas', f.name || f.orig], ['Kategori', f.cat], ['Proyek', f.project], ['Topik', f.topic], ['Letak di Drive', f.path], ['Tautan Drive', f.url], ['Cuplikan', f.snippet]],
    defaultIntent: 'bahas',
    intents: [{ id: 'buka', icon: '📄', label: 'Bahas berkas ini', ask: 'Buka berkas ini lewat tautan Drive di atas (kalau kamu punya akses Google Drive-ku) dan bahas bersamaku: ringkas dulu isinya, lalu tanyakan apa yang mau kukerjakan dengannya. Kalau tidak bisa membukanya, katakan, nanti kutempel isinya.' }] };
}
function paperContext(el) {
  const a = el.querySelector('h3 a'); const ext = [...el.querySelectorAll('a[href^="http"]')].map(x => x.href);
  return { kind: 'bacaan', label: 'Bacaan', title: a ? a.innerText : clip(el.innerText, 100), fields: [['Tautan', ext[0]]], text: clip(el.innerText, 1500),
    intents: [{ id: 'jelaskan', icon: '🔎', label: 'Jelaskan bacaan ini', ask: 'Jelaskan bacaan ini untukku: argumen utamanya, posisinya dalam perdebatan, dan apakah berguna untuk minat risetku. Kalau kamu bisa membukanya, baca dulu; kalau tidak, katakan apa yang kamu ketahui dan apa yang tidak pasti.' }] };
}

/* ---------------- jembatan ---------------- */
let B = null;
function bridge() {
  if (B) return B;
  B = createBridge({
    lang: 'id',
    app: { name: 'fromodyssey', url: base().replace(/\/$/, ''), about: 'aplikasi pribadiku (Berta) untuk peluang PhD & hibah, belajar antropologi, membaca, dan berkas' },
    roots: ['#app', '.reader-ov', '.modal-bg'],
    ignore: '.tabbar, .hud, .asisten, .as-kawan, .as-peek, #toast, .rimba-ctl, .dn-panah, .dn-titik, .kl-langkah',
    store: 'fromodyssey.claude', repo: REPO, profile, rules: RULES, page, link: () => location.href, toast,
    sections: ctx => ctx && ctx.kind === 'koleksi' ? [] : [briefSection()],   // ringkasan Buku Perjalanan di setiap pesan, kecuali obrolan tentang ikan dan buah
    onSend: ({ ctx, intent }) => {      // catat di jejak perjalanan; peluang: tanggal terakhir dibahas
      const it = (ctx.intents || []).find(i => i.id === intent);
      jejak('claude', `${it ? it.label : 'Dibawa ke Claude'}: ${ctx.title || ctx.label}`);
      if (ctx.ref && ctx.ref.noteKey && S().notes?.[ctx.ref.noteKey]) { const x = S().notes[ctx.ref.noteKey]; x.claudeAt = today(); x.upd = Date.now(); }
      if (ctx.ref && ctx.ref.oppId) (S().tracker || []).filter(t => t.oppId === ctx.ref.oppId).forEach(t => { t.claudeAt = today(); });
      save();
    },
    providers: [
      { match: '[data-claude-opp], .opp[data-id], a.opp[href*="#/radar/item/"]', get: (el, t) => oppContext(el.dataset.claudeOpp || el.dataset.id || decodeURIComponent((el.getAttribute('href') || '').split('/item/')[1] || ''), t) },
      { match: '[data-claude-track], .tcard[data-id]', get: (el, t) => { const x = (S().tracker || []).find(z => z.id === (el.dataset.claudeTrack || el.dataset.id)); return x ? oppContext(x.oppId, t, x.id) : null; } },
      { match: '.lesson', get: (el, t) => lessonContext(decodeURIComponent((location.hash.split('/lesson/')[1] || '').split('/')[0]), t) },
      { match: '.node a[href*="#/lesson/"]', get: (el, t) => lessonContext(decodeURIComponent(el.getAttribute('href').split('/lesson/')[1]), t) },
      { match: '.trail-unit[data-unit]', get: el => unitContext(el.dataset.unit) },
      { match: '.kv-tile[data-item], .kv-row[data-item], .kv-folder[data-drop]', get: el => kanvasContext(el) },
      { match: '.reader-ov', get: (el, t) => readerContext(t) },
      { match: '.filecard[data-id], .tr-row[data-kind="file"][data-id]', get: el => fileContext(el) },
      { match: '.paper[data-key]', get: el => paperContext(el) },
      { match: '.koleksi [data-jenis][data-i]', get: async el => { const x = terbuka(el.dataset.jenis, S())[+el.dataset.i]; return x ? speciesContext(el.dataset.jenis, x, await muatIsi().catch(() => null)) : null; } },
    ],
  });
  return B;
}

/** Dipanggil sekali dari app.js (saat senggang). */
export function mountClaude() { bridge().attach(); }

/** Rincian peluang / Pelacak → tombol "Tindak lanjuti di Claude". */
export async function followUpOpportunity(oppId, trackedId) {
  const ctx = await oppContext(oppId, null, trackedId);
  if (!ctx) { toast('Peluang ini tidak ketemu lagi di daftar'); return; }
  return bridge().open(ctx, { intent: 'tindak' });
}
/** Belajar → kartu pelajaran di pulau dari Claude → ⋯ → "Perbaiki atau lanjutkan di Claude". */
export function discussUnit(unitId) { const c = unitContext(unitId); return c ? bridge().open(c) : null; }
/** Belajar → jawaban esai/refleksi → "✦ Bahas lebih jauh di Claude": pertanyaan, jawaban, dan diskusi dengan Ngunguk & Cegu. */
export function discussReflection(key) {
  const n = S().notes?.[key]; if (!n || !n.text) { toast('Catatan ini tidak ketemu'); return null; }
  const c = noteContext(key), d = diskusiText(n, 5000);
  const ctx = {
    kind: 'refleksi', label: 'Jawaban esai di Belajar', title: `Refleksi: ${c.judul}`,
    link: appLink(c.lesson ? '#/lesson/' + encodeURIComponent(c.lesson.id) : '#/learn'),
    fields: [['Pelajaran', `${c.judul}${c.unit ? ' (' + c.unit + ')' : ''}`], c.isi ? ['Isi pelajaran (ringkas)', clip(c.isi, 2000)] : null,
      ['Pertanyaan esai', c.q], c.hint ? ['Petunjuk di pelajaran', c.hint] : null, ['Jawabanku', n.text],
      d ? ['Diskusiku dengan Ngunguk & Cegu (AI di aplikasi)', d] : null].filter(Boolean),
    baseIntents: false, defaultIntent: 'bahas',
    intents: [
      { id: 'bahas', icon: '💬', label: 'Bahas jawabanku', menuLabel: 'Bahas di Claude',
        ask: `Aku baru menjawab pertanyaan esai ini di pelajaran fromodyssey${d ? ', lalu sempat berdiskusi dengan Ngunguk & Cegu (tokoh boneka di aplikasiku; tanggapan mereka dari Claude atau Gemini, jadi periksa lagi kalau ada yang meragukan)' : ''}. Ajak aku membahasnya lebih jauh: apa yang sudah kuat, apa yang masih kabur atau perlu bukti, sudut atau perdebatan antropologi yang relevan, dan bagaimana ini nyambung dengan arah riset dan lamaran PhD-ku (lihat Buku Perjalanan). Mulai dengan satu-dua pertanyaan balik sebelum menjelaskan panjang. Kalau menyebut bacaan, hanya yang kamu yakin ada.` },
      { id: 'tulis-ulang', icon: '✍️', label: 'Bantu merapikan jadi paragraf esai',
        ask: 'Bantu aku mengembangkan jawabanku menjadi satu-dua paragraf esai yang rapi dengan suaraku sendiri (jangan ganti argumenku). Tunjukkan dulu kerangkanya, tanyakan apa yang mau kutambah, baru tulis.' },
    ],
    ref: { noteKey: key },
  };
  const back = [`Kalau pembahasan ini menghasilkan pemahaman baru, arah riset, atau rencana, tulis catatan untuk Buku Perjalanan-ku dengan topik "Refleksi: ${c.judul}".`];
  ctx.intents.forEach(i => { i.back = back; });
  return bridge().open(ctx, { intent: 'bahas' });
}
/* ---------------- koleksi (1.37, kedua kartunya sejak 1.43) ---------------- */
/** D = isi kartunya (muatIsi() di js/koleksi.js), atau null kalau belum sempat diunduh. */
function speciesContext(jenis, x, D) {
  const ikan = jenis === 'ikan', sections = [];
  if (D) {
    const kartu = (heading, isi, sumber, [doi, kata]) => {
      const [judul, oleh, tahun, di] = D.MAKALAH[doi], tautan = sumber.map((s, k) => k % 2 ? '' : `${s}: ${sumber[k + 1]}`).filter(Boolean).join('\n');
      sections.push({ heading, body: `${isi}\n\nSumber:\n${tautan}\n\nSatu penelitian: ${oleh} (${tahun}). ${judul}. ${di}. https://doi.org/${doi}\n${kata}` });
    };
    const [cerita, ...sumber] = D.CERITA[x.id], q = kartuDua(D, x.id);
    kartu(`Kartu pertama: ${x.nama}`, cerita, sumber, D.KARTU[x.id].makalah); kartu(`Kartu kedua: ${q.judul}`, `${q.teks}${q.juga ? ' ' + q.juga : ''}`, q.sumber, q.makalah);
  }
  return {
    kind: 'koleksi', label: ikan ? 'Ikan di Koleksi' : 'Buah di Koleksi', title: `${x.nama} (${x.latin})`, page: 'Koleksi', link: appLink(`#/koleksi/${jenis}/${x.id}`),
    fields: [['Nama ilmiah', x.latin], ['Asalnya', x.asal], ['Keberadaannya', x.endemik ? 'endemik Indonesia' : 'asli Nusantara, tetapi juga tumbuh di negeri lain'], x.status ? ['Daftar Merah IUCN', STATUS[x.status]] : null].filter(Boolean),
    sections, baseIntents: false, defaultIntent: 'kenali',
    intents: [{ id: 'kenali', icon: ikan ? '🐟' : '🌱', label: 'Kenali lebih jauh', menuLabel: 'Kenali lebih jauh di Claude',
      ask: `Aku baru membuka kartu ${x.nama} (${x.latin}) di ruang Koleksi, dan ingin mengenalnya lebih jauh. Buka dulu sumber dan penelitiannya kalau bisa. Lalu ceritakan yang penting dan belum ada di kartunya: bagaimana ia hidup, masyarakat mana yang mengenal, menamai, menjaga, atau memakainya, dan apa yang mengancamnya${ikan ? ' dan rumahnya' : ''}. Bedakan yang tercatat di sumber dari yang masih dugaan, sertakan tautannya, dan katakan terus terang kalau yang diketahui memang sedikit. Sesudah itu tanyakan sisi mana yang ingin kudalami.` }],
  };
}
/** Koleksi → kartu ikan atau buah → "✦ Buka di Claude": satu ketukan, langsung terbuka. D = isi kartunya, atau null. */
export function askSpecies(jenis, x, D) { return bridge().open(speciesContext(jenis, x, D), { intent: 'kenali', go: true }); }

/** Halaman Perjalanan → "Sambungkan ke Gudang-ku": pesan sekali jalan untuk Claude Berta. */
export const SETTINGS_LINE = `Untuk obrolan tentang PhD, hibah, lamaran, belajar, atau pesan dari fromodyssey: baca dulu berkas Google Drive “${BOOK_NAME}” (entitas fromodyssey di Gudang-ku). Setelah obrolan yang menghasilkan keputusan, rencana, atau kemajuan, tulis satu catatan BARU di folder “catatan” di sebelahnya, mengikuti format di bagian akhir buku itu.`;
export function connectGudang() {
  return bridge().open({
    kind: 'gudang', label: 'Menyambungkan Buku Perjalanan', title: 'Sambungkan fromodyssey ke Gudang-ku', link: appLink('#/perjalanan'),
    fields: [['Nama berkas buku', BOOK_NAME], ['Letaknya', `folder “99 Sistem/perjalanan” milik fromodyssey di shared drive Sokola (cari dengan judul persis di atas)`], ['Folder catatan', `“${NOTES_DIR.split('/').pop()}”, di dalam folder yang sama dengan buku`], ['Ditulis ulang oleh', 'aplikasi fromodyssey, otomatis setiap kali progresku tersinkron']],
    baseIntents: false, defaultIntent: 'gudang',
    intents: [{ id: 'gudang', icon: '📔', label: 'Sambungkan ke Gudang-ku',
      ask: `Aplikasi fromodyssey sekarang menulis “Buku Perjalanan” tentang aku di Google Drive: lamaran yang sedang jalan, apa yang sedang kupelajari, catatan refleksiku, yang diingat Ngunguk & Cegu, dan catatan darimu. Aku mau kamu selalu tahu perjalananku tanpa kujelaskan ulang. Tolong sambungkan buku itu ke Gudang-ku, sekali ini saja, mengikuti aturan Gudang-ku sendiri (berkas bertanggal, inbox, jangan menghapus apa pun):
1. Cari berkas buku itu di Drive-ku dan baca. Kalau tidak ketemu atau tidak bisa dibuka, berhenti dan beri tahu aku (mungkin konektor Google Drive belum menyala, atau aku belum masuk di aplikasi).
2. Buat entitas **fromodyssey** di Gudang-ku: card yang menjelaskan apa itu, nama dan letak buku, bahwa buku itu ditulis ulang oleh aplikasi (jadi baca saja, jangan disalin atau diedit), dan bahwa untuk entitas ini buku itulah "handover"-nya. Tambahkan barisnya di INDEX dengan alias seperti PhD, hibah, lamaran, peluang, belajar, Pelacak.
3. Di README Gudang-ku (urutan baca): untuk obrolan fokus tentang PhD, hibah, lamaran, atau belajar, baca buku itu; dan di akhir obrolan semacam itu, selain ritual Gudang biasa, tulis satu catatan baru di folder catatan di sebelah buku (format di bawah).
4. Periksa baris Gudang di pengaturan Claude-ku (Instructions for Claude). Tuliskan versi barunya yang juga menyebut Buku Perjalanan, untuk kutempel sendiri (contoh baris di bawah).
5. Sebagai uji, tulis catatan pertama di folder catatan: topik "Buku Perjalanan tersambung", isinya apa yang sudah kamu siapkan.
Lalu ringkas apa yang kamu tangkap tentang perjalananku sekarang dalam 5 poin, supaya aku tahu kamu benar-benar membacanya.`,
      appendix: [{ heading: 'contoh baris untuk pengaturan Claude', body: SETTINGS_LINE }, { heading: 'format catatan untuk Buku Perjalanan', body: NOTE_SPEC }] }],
  });
}
/** Aku → kartu "Claude-ku". */
export function renderClaudeCard(el) { bridge().renderSettings(el); }
