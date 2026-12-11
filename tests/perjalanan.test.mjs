// node tests/perjalanan.test.mjs : Buku Perjalanan (isi untuk Claude), ringkasan brief, catatan dari Claude
import assert from 'node:assert/strict';
import { journeyMarkdown, summaryLines, parseNote, noteFileName, noteMarkdown, bookHash, NOTE_MARK, DEFAULT_SWITCHES } from '../js/perjalanan-format.js';

let n = 0; const t = (name, fn) => { fn(); n++; console.log(' ok  ' + name); };

const data = {
  now: '2026-12-11 21:30', switches: { ...DEFAULT_SWITCHES },
  profile: ['Berta: antropolog.'], goals: ['PhD berdana penuh.'], keywords: ['pluriverse', 'bunyi'],
  tracker: [{ title: 'PhD Leiden', org: 'Leiden', type: 'PhD', applicant: 'Pribadi', stage: 'Menyiapkan', deadline: '2027-02-01', daysLeft: 52, link: 'https://x.org', steps: [{ t: 'Kirim email ke Dr X', done: true }, { t: 'Minta rekomendasi', done: false }], notes: 'Dr X membalas!', added: '2026-12-01', claudeAt: '2026-12-11' }],
  saved: [{ title: 'Hibah Y', org: 'Y' }], rejected: [{ title: 'Postdoc Z', reason: 'butuh gelar doktor', note: '', at: '2026-12-02T10:00:00Z' }],
  learning: { done: 5, total: 44, streak: 3, xp: 120, review: 2, next: 'Konsep kebudayaan', units: [{ title: 'Akar', done: 4, total: 4 }], recent: [{ title: 'Etnografi', unit: 'Akar', at: '2026-12-10', best: 80 }], themes: [{ title: 'Etnografi bunyi', done: 1, total: 4, source: 'PhD Leiden', made: '2026-12-11' }] },
  papers: [{ title: 'Sensory Ethnography', authors: 'Pink', year: 2009, status: 'to-read' }],
  reflections: [{ q: 'Apa yang goyah?', text: 'Waktu menimba air…', lesson: 'Akar', at: '2026-12-09' }],
  files: [{ title: 'CV Berta', cat: 'CV & Surat', path: '02 Dokumen Pribadi/CV & Surat/CV.pdf' }], projects: ['Sumba'],
  kanvas: [{ title: 'Draf statement', type: 'docs', url: 'https://claude.ai/artifact/a', updated: '2026-12-09' }],
  ngobrol: { notes: [{ title: 'Kangen hujan', gist: 'Berta suka bunyi hujan di Sumba', updated: '2026-12-05', pinned: true }], harian: ['5 Des: ngobrol soal hujan'] },
  notes: [{ at: '2026-12-11', topik: 'Leiden: supervisor', terkait: 'PhD Leiden', diputuskan: ['Fokus ke Dr X'], dikerjakan: [], berikutnya: ['Kirim proposal satu halaman'], terbuka: [], isi: '' }],
  events: [{ at: '2026-12-11', kind: 'claude', text: 'Tindak lanjuti: PhD Leiden' }],
};

t('buku berisi semua bagian yang menyala, dengan cara menulis catatan', () => {
  const md = journeyMarkdown(data);
  for (const s of ['# Buku Perjalanan Berta', 'Untuk Claude Berta', '## Siapa aku', '## Catatan terbaru dari Claude', 'Fokus ke Dr X', '## Lamaran yang sedang jalan', 'Belum: Minta rekomendasi', 'Sudah: Kirim email ke Dr X', 'Catatanku: Dr X membalas!', '## Peluang yang kutolak', 'butuh gelar doktor', '## Belajar', 'Etnografi bunyi 1/4', '## Catatan refleksi terbaru', 'Waktu menimba air', '## Berkas', 'CV Berta', '## Kanvas', '## Yang diingat Ngunguk & Cegu', '📌 Kangen hujan', '## Jejak terbaru', '## Cara menulis catatan']) assert.ok(md.includes(s), 'missing: ' + s);
});
t('bagian yang dimatikan tidak muncul, dan Claude diberi tahu', () => {
  const md = journeyMarkdown({ ...data, switches: { ...DEFAULT_SWITCHES, refleksi: false, ngobrol: false } });
  assert.ok(!md.includes('Waktu menimba air') && !md.includes('Kangen hujan'));
  assert.match(md, /Bagian yang Berta matikan: Catatan refleksi, Ingatan Ngunguk & Cegu/);
});
t('ringkasan untuk brief pendek dan menyebut lamaran, belajar, catatan terakhir', () => {
  const s = summaryLines(data); assert.ok(s.length <= 7);
  assert.match(s[0], /Lamaran aktif \(1\): PhD Leiden \[Menyiapkan, tenggat 2027-02-01\]/);
  assert.match(s.join('\n'), /Etnografi bunyi/); assert.match(s.join('\n'), /Kirim proposal satu halaman/);
});
t('sidik buku tidak berubah hanya karena jam', () => { assert.equal(bookHash(journeyMarkdown(data)), bookHash(journeyMarkdown({ ...data, now: '2026-12-12 08:00' }))); assert.notEqual(bookHash(journeyMarkdown(data)), bookHash(journeyMarkdown({ ...data, keywords: ['x'] }))); });

const fileNote = `---\njenis: catatan-claude\ntanggal: 2026-12-11\ntopik: Lamaran PhD Leiden: calon supervisor\nterkait: PhD Leiden\n---\n## Yang diputuskan\n- Fokus ke **Dr X**\n## Yang sudah dikerjakan\n- Cari 4 calon\n## Langkah berikutnya\n- Kirim email Senin\n- …\n## Pertanyaan terbuka\n- Perlu IELTS baru?\n`;
t('catatan berkas dengan frontmatter terbaca', () => {
  const r = parseNote(fileNote); assert.equal(r.ok, true);
  assert.deepEqual([r.note.at, r.note.topik, r.note.terkait], ['2026-12-11', 'Lamaran PhD Leiden: calon supervisor', 'PhD Leiden']);
  assert.deepEqual(r.note.diputuskan, ['Fokus ke Dr X']); assert.deepEqual(r.note.berikutnya, ['Kirim email Senin']); assert.deepEqual(r.note.terbuka, ['Perlu IELTS baru?']);
});
t('jawaban Claude yang ditempel: hanya bagian sesudah judulnya', () => {
  const ans = `Oke, ini ringkasannya.\n- bukan bagian catatan\n\n**${NOTE_MARK}**\n\`\`\`markdown\n${fileNote}\`\`\``;
  const r = parseNote(ans); assert.equal(r.ok, true); assert.equal(r.note.dikerjakan[0], 'Cari 4 calon'); assert.ok(!JSON.stringify(r.note).includes('bukan bagian'));
});
t('tanpa frontmatter: tanggal dan topik dari nama berkas, butir lepas jadi "dikerjakan"', () => {
  const r = parseNote('- baca Ingold\n- tulis 1 halaman', { name: '2026-12-10 0930 latihan-proposal.md' });
  assert.equal(r.note.at, '2026-12-10'); assert.equal(r.note.topik, 'latihan proposal'); assert.deepEqual(r.note.dikerjakan, ['baca Ingold', 'tulis 1 halaman']);
});
t('judul bahasa Inggris juga dikenali', () => { const r = parseNote('## Decisions\n- apply now\n## Next steps\n- write email'); assert.deepEqual([r.note.diputuskan, r.note.berikutnya], [['apply now'], ['write email']]); });
t('tanpa judul: topik dari keputusan pertama', () => { assert.equal(parseNote('## Yang diputuskan\n- Ajukan lewat Sokola\n## Langkah berikutnya\n- Minta laporan').note.topik, 'Ajukan lewat Sokola'); });
t('teks kosong ditolak dengan pesan jelas', () => { assert.equal(parseNote('').ok, false); });
t('nama berkas dan markdown catatan bolak-balik', () => {
  const r = parseNote(fileNote); assert.equal(noteFileName(r.note, '2130'), '2026-12-11 2130 lamaran-phd-leiden-calon-supervisor.md');
  const again = parseNote(noteMarkdown(r.note)); assert.deepEqual(again.note, r.note);
});
console.log(`\n${n} uji lolos`);
