// node tests/tema.test.mjs : tema Belajar dari Claude (format, pembersih HTML, tempelan), langkah Pelacak, brief & tautan Claude
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateTema, cleanHtml, extractJson, slugify, TEMA_SPEC, STEP_TYPES } from '../js/tema-format.js';
import { stepsFromClaude } from '../js/claude-steps.js';
import { buildBrief, claudeLink, projectId, clip, URL_MAX } from '../lib/claude-bridge/brief.js';

let n = 0; const t = (name, fn) => { fn(); n++; console.log(' ok  ' + name); };

const good = {
  format: 'fromodyssey-tema', version: 1, rev: 1, id: 't-etnografi-bunyi', title: 'Etnografi bunyi', icon: '🎧', blurb: 'Mendengar sebagai metode.',
  made: '2026-12-11', by: 'Claude Berta', source: { kind: 'peluang', title: 'PhD X', link: 'https://example.org/phd' },
  lessons: [
    { id: 't-etnografi-bunyi-l1', title: 'Mendengar', blurb: 'Dasar', steps: [
      { t: 'learn', title: 'Kartu <b>satu</b>', body: '<p>Isi <a href="https://x.org/a?b=1&c=2" onclick="evil()">tautan</a></p><script>alert(1)</script><img src=x onerror=alert(2)>' },
      { t: 'mcq', q: 'Apa?', options: ['A', 'B', '<i>C</i>', 'D'], a: 2, why: 'Karena C.' },
      { t: 'fill', q: 'Isi', answers: 'jawaban', why: '' },
      { t: 'order', q: 'Urutkan', items: ['1', '2', '3'] },
      { t: 'reflect', q: 'Refleksi?', hint: '<b>petunjuk</b>' },
      { t: 'read', title: 'Buku', author: 'Penulis', year: '2015', why: 'ok', url: 'javascript:alert(1)' },
      { t: 'video', src: 'x' },
    ] },
  ],
};

t('tema yang baik lolos, tanpa galat', () => { const r = validateTema(good, { today: '2026-12-11' }); assert.equal(r.ok, true, r.errors.join('; ')); assert.equal(r.tema.lessons[0].steps.length, 6); });
t('script, img, onclick, javascript: dibuang', () => {
  const s = validateTema(good).tema.lessons[0].steps;
  assert.ok(!/script|onerror|onclick|<img/i.test(s[0].body), s[0].body);
  assert.match(s[0].body, /<a href="https:\/\/x\.org\/a\?b=1&amp;c=2" target="_blank" rel="noopener">tautan<\/a>/);
  assert.equal(s[5].url, undefined);
  assert.equal(s[5].year, 2015);
});
t('kolom teks tidak membawa tag; kolom inline hanya tag aman', () => {
  const s = validateTema(good).tema.lessons[0].steps;
  assert.equal(s[4].hint, 'petunjuk');
  assert.equal(s[1].options[2], '<i>C</i>');
  assert.equal(s[0].title, 'Kartu <b>satu</b>');
  assert.deepEqual(s[2].answers, ['jawaban']);
});
t('jenis langkah tak dikenal jadi peringatan, bukan galat', () => { const r = validateTema(good); assert.ok(r.warnings.some(w => /video/.test(w))); });
t('id tak sah diperbaiki; id pelajaran diselaraskan', () => {
  const r = validateTema({ ...good, id: 'Etnografi Bunyi!', lessons: [{ ...good.lessons[0], id: 'u1l1' }] });
  assert.equal(r.ok, true); assert.equal(r.tema.id, 't-etnografi-bunyi'); assert.equal(r.tema.lessons[0].id, 't-etnografi-bunyi-l1');
  const r2 = validateTema({ ...good, id: 'sumba-air' }); assert.equal(r2.tema.id, 't-sumba-air');
});
t('id pelajaran bawaan (u1l1) tak bisa dipakai tema', () => { const r = validateTema({ ...good, lessons: [{ ...good.lessons[0], id: 'u1l1' }] }); assert.ok(!r.tema.lessons[0].id.startsWith('u')); });
t('mcq dengan "a" di luar jangkauan dibuang', () => {
  const r = validateTema({ ...good, lessons: [{ id: 't-etnografi-bunyi-l1', title: 'x', steps: [good.lessons[0].steps[0], { t: 'mcq', q: 'q', options: ['a', 'b'], a: 5 }, good.lessons[0].steps[4]] }] });
  assert.equal(r.tema.lessons[0].steps.length, 2); assert.ok(r.warnings.some(w => /pilihan ganda/.test(w)));
});
t('"a" berupa teks angka diterima', () => { const r = validateTema({ ...good, lessons: [{ id: 't-etnografi-bunyi-l1', title: 'x', steps: [{ t: 'mcq', q: 'q', options: ['a', 'b'], a: '1' }, good.lessons[0].steps[4]] }] }); assert.equal(r.tema.lessons[0].steps[0].a, 1); });
t('tanpa judul / tanpa pelajaran = galat', () => {
  assert.equal(validateTema({ lessons: good.lessons }).ok, false);
  assert.equal(validateTema({ title: 'x', lessons: [] }).ok, false);
  assert.equal(validateTema({ title: 'x', lessons: [{ title: 'y', steps: [{ t: 'learn', body: '' }] }] }).ok, false);
});
t('source.link hanya https', () => { const r = validateTema({ ...good, source: { kind: 'x', title: 'y', link: 'http://a' } }); assert.equal(r.tema.source.link, undefined); });

t('extractJson: jawaban Claude dengan teks + blok ```json```', () => {
  const ans = 'Ini temanya!\n\n```json\n' + JSON.stringify(good, null, 2) + '\n```\n\nSemoga membantu 🌱';
  assert.equal(extractJson(ans).id, 't-etnografi-bunyi');
});
t('extractJson: JSON murni, objek di tengah teks, komentar dan koma ekstra', () => {
  assert.equal(extractJson(JSON.stringify(good)).title, 'Etnografi bunyi');
  assert.equal(extractJson('Berikut: ' + JSON.stringify(good) + ' selesai.').title, 'Etnografi bunyi');
  assert.equal(extractJson('{\n "title": "a", // komentar\n "lessons": [1,2,],\n}').lessons.length, 2);
});
t('extractJson: kutipan melengkung di dalam teks tidak merusak', () => { assert.equal(extractJson('{"title": "kata “adat” itu"}').title, 'kata “adat” itu'); });
t('extractJson: teks kosong / tanpa JSON memberi pesan jelas', () => { assert.throws(() => extractJson(''), /Kosong/); assert.throws(() => extractJson('halo saja'), /tidak menemukan|Tidak menemukan/i); });
t('validateTema menerima string tempelan langsung', () => { assert.equal(validateTema('```json\n' + JSON.stringify(good) + '\n```').ok, true); });
t('cleanHtml: < tanpa tag di-escape, tag terlarang hilang', () => { assert.equal(cleanHtml('a < b <u>c</u>', 'inline'), 'a &lt; b c'); assert.equal(cleanHtml('<p>x</p>', 'text'), 'x'); });
t('slugify tanpa aksen', () => assert.equal(slugify('Écologie sonore & Sumba'), 'ecologie-sonore-sumba'));
t('contoh di TEMA_SPEC sendiri sah', () => {
  const ex = extractJson(TEMA_SPEC);
  const r = validateTema(ex); assert.equal(r.ok, true, r.errors.join('; ')); assert.deepEqual(r.warnings, []);
  assert.deepEqual([...new Set(r.tema.lessons[0].steps.map(s => s.t))].sort(), [...STEP_TYPES].sort());
});
t('contoh di docs/claude dan tema di repo (tema/) sah', () => {
  const ex = validateTema(JSON.parse(readFileSync(new URL('../docs/claude/contoh-tema.json', import.meta.url))));
  assert.equal(ex.ok, true, ex.errors.join('; ')); assert.deepEqual(ex.warnings, []);
  const idx = JSON.parse(readFileSync(new URL('../tema/index.json', import.meta.url)));
  for (const f of idx.themes) { const r = validateTema(JSON.parse(readFileSync(new URL('../tema/' + f, import.meta.url)))); assert.equal(r.ok, true, f + ': ' + r.errors.join('; ')); }
});

t('stepsFromClaude: hanya bagian "Untuk Pelacak"', () => {
  const ans = `Rencana kita panjang…\n- bukan langkah ini\n\n**Untuk Pelacak fromodyssey**\n- Kirim email ke **Dr X**\n- [ ] Minta surat rekomendasi\n2. Cek [laman](https://a.org)\n- kirim email ke dr x\n\n## Catatan\n- lain`;
  assert.deepEqual(stepsFromClaude(ans), ['Kirim email ke Dr X', 'Minta surat rekomendasi', 'Cek laman (https://a.org)']);
});
t('stepsFromClaude: tanpa judul, ambil semua butir', () => assert.deepEqual(stepsFromClaude('- satu langkah\n* dua langkah\nteks biasa'), ['satu langkah', 'dua langkah']));

const spec = {
  app: { name: 'fromodyssey', url: 'https://alberta.sokola.org', about: 'aplikasi Berta' },
  intent: { label: 'Tindak lanjuti', ask: 'Bantu aku.' }, question: 'fokus Belanda',
  context: { label: 'Peluang PhD', title: 'PhD Leiden', page: 'Peluang › rincian', link: 'https://alberta.sokola.org/#/radar/item/x',
    fields: [['Tenggat', '1 Feb 2027'], ['Kosong', ''], ['Syarat', '- satu\n- dua']], selection: 'teks pilihan', text: 'isi kartu' },
  tasks: [{ label: 'Dokumen', ask: 'Daftar dokumen.' }, { label: 'Supervisor', ask: 'Cari 3–5.' }],
  profile: ['Antropolog.'], rules: ['Bahasa Indonesia.'], back: ['Akhiri dengan Untuk Pelacak.'], appendix: [{ heading: 'format', body: 'JSON…' }],
};
t('buildBrief: bagian-bagian muncul berurutan, kolom kosong dilewati', () => {
  const b = buildBrief(spec);
  const order = ['Halo Claude', '## Yang aku mau', 'Dengan kata-kataku sendiri', '## Yang sedang aku lihat', '- Tenggat: 1 Feb 2027', '### Teks yang aku tandai', '### Isi bagian ini', '## Tolong bantu dengan', '1. **Dokumen.**', '2. **Supervisor.**', '## Tentang aku', '## Cara kerjamu', '## Supaya hasilnya', '## Lampiran: format'];
  let at = -1; for (const o of order) { const i = b.indexOf(o); assert.ok(i > at, 'urutan: ' + o); at = i; }
  assert.ok(!b.includes('Kosong'));
  assert.match(b, /- Syarat:\n {2}- satu\n {2}- dua/);
});
t('buildBrief: bahasa Inggris tersedia', () => assert.match(buildBrief({ ...spec, lang: 'en' }), /## What I want/));
t('claudeLink: web, desktop, project, code', () => {
  assert.match(claudeLink('halo kamu').url, /^https:\/\/claude\.ai\/new\?q=halo%20kamu$/);
  assert.match(claudeLink('x', { door: 'desktop' }).url, /^claude:\/\/claude\.ai\/new\?q=x$/);
  const pid = '12345678-aaaa-4bbb-8ccc-1234567890ab';
  assert.equal(claudeLink('x', { door: 'project', project: 'https://claude.ai/project/' + pid }).url, `https://claude.ai/project/${pid}?q=x`);
  assert.equal(claudeLink('x', { door: 'project', project: pid, app: 'desktop' }).url, `claude://claude.ai/project/${pid}?q=x`);
  assert.equal(claudeLink('x', { door: 'code', repo: 'sambeltempoyak/fromodyssey', branch: 'main' }).url, 'https://claude.ai/code/new?q=x&repo=sambeltempoyak%2Ffromodyssey&branch=main');
  assert.equal(claudeLink('x', { door: 'project', project: 'bukan' }).url, 'https://claude.ai/new?q=x');
});
t('claudeLink: teks terlalu panjang dibuka tanpa q (andalkan papan klip)', () => {
  const long = 'kata '.repeat(3000);
  const l = claudeLink(long); assert.equal(l.prefilled, false); assert.equal(l.url, 'https://claude.ai/new');
  const c = claudeLink(long, { door: 'code', repo: 'a/b' }); assert.equal(c.url, 'https://claude.ai/code/new?repo=a%2Fb'); assert.ok(URL_MAX > 1000);
});
t('projectId dan clip', () => { assert.equal(projectId('lihat https://claude.ai/project/12345678-AAAA-4BBB-8CCC-1234567890AB/x'), '12345678-aaaa-4bbb-8ccc-1234567890ab'); assert.equal(clip('satu dua tiga empat', 10), 'satu dua …'); });

console.log(`\n${n} uji lolos`);
