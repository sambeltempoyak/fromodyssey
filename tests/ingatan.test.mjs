// Uji ingatan di Sheets, rahasia, dan cadangan progres: skrip server asli di atas tiruan Drive/Sheets (tests/gas-mock.mjs).
import assert from 'node:assert/strict';
import { buatServer } from './gas-mock.mjs';
let n = 0; const ok = (name, fn) => { fn(); n++; console.log(' ok ', name); };
const SYS = '99 Sistem', J = JSON.stringify;
const prog = (les, notes = {}, x = 0) => J({ app: 'fromodyssey', updatedAt: 1, state: { xp: x, lessons: Object.fromEntries(les.map(i => [i, { done: true, best: 90, at: '2026-12-20' }])), notes } });
const simpan = (s, t) => s.minta('put', { path: SYS + '/progress.json', text: t, mime: 'application/json' });
const HARI = Date.UTC(2026, 11, 23, 3, 0, 0);

ok('progres: berkas yang sama ditulis ulang, cadangan sekali sehari', () => {
  const s = buatServer(); s.st.jam = HARI;
  const a = simpan(s, prog(['a'])); assert.equal(a.ok, true, J(a));
  const b = simpan(s, prog(['a', 'b'])); simpan(s, prog(['a', 'b', 'c']));
  assert.equal(a.file.id, b.file.id); assert.equal(s.anak(SYS).filter(f => f.name === 'progress.json').length, 1);
  assert.equal(s.jalur(SYS + '/progress.json').isi, prog(['a', 'b', 'c']));
  assert.deepEqual(s.anak(SYS + '/cadangan').map(f => [f.name, f.isi]), [['progress 2026-12-23.json', prog(['a'])]]);
  s.st.jam += 86400000; simpan(s, prog(['a', 'b', 'c', 'd']));
  assert.equal(s.jalur(SYS + '/cadangan/progress 2026-12-24.json').isi, prog(['a', 'b', 'c']));
});
ok('progres: versi yang kehilangan pelajaran atau catatan memicu cadangan tambahan; isi rusak ditolak', () => {
  const s = buatServer(); s.st.jam = HARI; simpan(s, prog(['a', 'b'], { 'a:1': { text: 'x' } })); simpan(s, prog(['a', 'b'], { 'a:1': { text: 'y' } }));
  simpan(s, prog(['a'], {}));
  assert.ok(s.anak(SYS + '/cadangan').some(f => /sebelum berkurang/.test(f.name) && /"y"/.test(f.isi)));
  assert.equal(simpan(s, '{"state":').ok, false); assert.equal(s.jalur(SYS + '/progress.json').isi, prog(['a'], {}));
});
ok('progres kembar: yang terbaru dipakai, yang lain dipindah ke cadangan, bukan dibuang', () => {
  const s = buatServer(); s.st.jam = HARI; simpan(s, prog(['a']));
  const dir = s.ctx.sysFolder_(); s.st.jam += 200; dir.createFile('progress.json', prog(['a', 'b']), 'application/json');
  simpan(s, prog(['a', 'b', 'c']));
  assert.equal(s.anak(SYS).filter(f => f.name === 'progress.json').length, 1);
  const c = s.anak(SYS + '/cadangan'); assert.ok(c.some(f => /kembar/.test(f.name) && f.isi === prog(['a']))); assert.ok(c.some(f => f.isi === prog(['a', 'b'])));
});
ok('pulihkanProgres mengembalikan hari itu dan mencadangkan yang sekarang', () => {
  const s = buatServer(); s.st.jam = HARI; simpan(s, prog(['a'])); simpan(s, prog(['a', 'b'])); s.ctx.pulihkanProgres('2026-12-23');
  assert.equal(s.jalur(SYS + '/progress.json').isi, prog(['a'])); assert.ok(s.anak(SYS + '/cadangan').some(f => /sebelum dipulihkan/.test(f.name) && f.isi === prog(['a', 'b'])));
  assert.throws(() => s.ctx.pulihkanProgres(''), /Tidak ada cadangan/);
});

const chat = { mode: 'bersama', text: '=Aku kangen Bukit Duabelas', turns: [], hour: 10, ingat: true, rumah: {} };
ok('obrolan biasa: satu baris per gelembung, dan tidak pernah jadi rumus', () => {
  const s = buatServer(); const r = s.minta('ngobrol', chat); assert.equal(r.ok, true, J(r));
  const t = s.tab('Obrolan'); assert.deepEqual(t.map(x => x.Siapa), ['Berta', 'Ngunguk', 'Cegu']); assert.equal(t[0].Teks, chat.text); assert.equal(t[1].Model, 'Gemini 4 Hydrogen');
  assert.ok(s.anak(SYS + '/ngunguk-cegu/obrolan').length, 'arsip lama tetap ditulis');
});
ok('rahasia: hanya ada di berkas terpisah, tidak di arsip, antrean, tab Obrolan, atau prompt berikutnya', () => {
  const s = buatServer(); s.ctx.pasangIngatan();
  const r = s.minta('ngobrol', { ...chat, text: 'RAHASIAKU', ingat: false }); assert.equal(r.balasan.length, 2);
  assert.equal(s.minta('ngobrol.catat', { ...chat, text: 'RAHASIALIVE', raw: 'Cegu: aku simpan', ingat: false }).ok, true);
  const lain = [...s.nodes.values()].filter(x => x.isi).map(x => x.isi).join(); assert.doesNotMatch(lain, /RAHASIA(KU|LIVE)/);
  assert.equal(s.tab('Obrolan').length, 0); assert.equal(s.tab('Rahasia').filter(x => x.Siapa === 'Berta').length, 2);
  assert.ok(s.jalur(SYS + '/ngunguk-cegu/rahasia/Rahasia Berta')); assert.ok(s.jalur(SYS + '/ngunguk-cegu/Ingatan Ngunguk & Cegu'));
  s.minta('ngobrol', { ...chat, text: 'halo' }); assert.doesNotMatch(s.prompts.at(-1), /RAHASIA/);
});
ok('rahasia: dengan izin Berta (aplikasi atau sheet) masuk antrean, sekali saja', () => {
  const s = buatServer(); s.st.jam = HARI; s.minta('ngobrol', { ...chat, text: 'SATU', ingat: false }); s.st.jam += 60000; s.minta('ngobrol', { ...chat, text: 'DUA', ingat: false });
  const d = s.minta('rahasia.daftar').daftar; assert.deepEqual(d.map(x => x.baris[0].teks), ['DUA', 'SATU']);
  assert.equal(s.minta('rahasia.izin', { id: d[1].id }).masuk, 1); assert.equal(s.minta('rahasia.izin', { id: d[1].id }).masuk, 0);
  const antri = () => s.jalur(SYS + '/ngunguk-cegu/antrian.json').isi; assert.match(antri(), /SATU/); assert.doesNotMatch(antri(), /DUA/);
  const l = s.lembar('Rahasia'), i = l.baris.findIndex(r => r && r[4] === 'DUA'); l.baris[i][5] = 'Ya'; s.ctx.igSerapRahasia_(); assert.match(antri(), /DUA/);
  assert.equal(s.minta('rahasia.izin', { id: 'r0' }).ok, false);
});
ok('dialog: hanya baris aktif (ya/kosong) yang sampai ke aplikasi', () => {
  const s = buatServer(); s.ctx.pasangIngatan();
  s.ctx.igTambah_('Dialog Ngunguk', [{ Kapan: 'poke', Kalimat: 'Geli!', Aktif: 'ya' }, { Kapan: 'poke', Kalimat: 'Usul', Aktif: 'usulan' }, { Kapan: 'greet.pagi', Kalimat: 'Pagi {call}' }]);
  s.ctx.igTambah_('Fakta', [{ Kalimat: 'Kula', Aktif: 'tidak' }]);
  assert.deepEqual(s.minta('ingatan.dialog').dialog, { ngunguk: { poke: ['Geli!'], 'greet.pagi': ['Pagi {call}'] }, cegu: {}, fakta: [] });
});
ok('aturan: tab kosong = jiwa bawaan; isi sheet sampai ke prompt; batas aman tidak bisa terhapus', () => {
  const s = buatServer(); s.ctx.pasangIngatan(); s.minta('ngobrol', chat); const asli = s.prompts.at(-1); assert.match(asli, /Hard lines/);
  s.ctx.igTambah_('Aturan balasan', [{ Bagian: 'readme', Aturan: '# Baru' }, { Bagian: 'persona.cegu', Aturan: 'Cegu suka teh UNIK' }, { Bagian: 'persona.cegu', Aturan: 'MATI', Aktif: 'tidak' }]);
  s.minta('ngobrol', chat); assert.doesNotMatch(s.prompts.at(-1), /UNIK/, 'masih segar');
  delete s.cache['ig.segar']; s.minta('ngobrol', chat); const p = s.prompts.at(-1); assert.match(p, /UNIK/); assert.doesNotMatch(p, /MATI/); assert.match(p, /Hard lines/);
});
ok('esai: jawaban berubah jadi versi baru, yang sama tidak dobel; pelajaran tidak berkurang; satu baris per hari', () => {
  const s = buatServer(); s.st.jam = HARI; const e = { key: 'a:3', at: '2026-12-23', unit: 'U', judul: 'L', q: 'Q?', jawab: 'satu' }, l = i => ({ id: i, unit: 'U', judul: i, best: 80, at: '2026-12-20' });
  s.minta('ingatan.simpan', { esai: [e], pelajaran: [l('a'), l('b')], xp: 10, ulang: 1 });
  s.minta('ingatan.simpan', { esai: [e], pelajaran: [{ ...l('a'), best: 100 }], xp: 20, ulang: 0 });
  assert.equal(s.minta('ingatan.simpan', { esai: [{ ...e, jawab: 'dua\r\nbaris' }], pelajaran: [l('b')], xp: 30, ulang: 0 }).esaiBaru, 1);
  assert.deepEqual(s.tab('Esai Berta').map(x => [x.Jawaban, x.Versi]), [['satu', '1'], ['dua\nbaris', '2']]);
  assert.deepEqual(s.tab('Pelajaran').map(x => [x.ID, x['Nilai terbaik']]), [['a', '100'], ['b', '80']]);
  assert.deepEqual(s.tab('Cadangan harian').map(x => [x.Tanggal, x.XP]), [['2026-12-23', '30']]);
});
ok('esai yang diawali = atau sangat panjang tidak dobel saat dikirim lagi', () => { const s = buatServer(); for (const j of ['=1+1', '- satu', "'-x", 'p'.repeat(50000)]) { const e = [{ key: 'k', jawab: j }]; assert.equal(s.minta('ingatan.simpan', { esai: e }).esaiBaru, 1, j.slice(0, 9)); assert.equal(s.minta('ingatan.simpan', { esai: e }).esaiBaru, 0, j.slice(0, 9)); } });
ok('arsip lama masuk sekali: biasa ke Obrolan, "jangan diingat" ke Rahasia, arsipnya utuh', () => {
  const s = buatServer(), b = [{ siapa: 'cegu', teks: 'ya' }];
  const isi = [{ at: '2026-12-05T10:00:00Z', mode: 'cegu', berta: 'hai', balasan: b, model: 'G', ingat: true }, { at: '2026-12-05T11:00:00Z', mode: 'cegu', berta: 'LAMA', balasan: b, ingat: false }, { at: '2026-12-06T11:00:00Z', mode: 'bersama', berta: '[Belajar · Kula] jawabku', balasan: b, ingat: true }].map(x => J(x)).join('\n') + '\n';
  s.ctx.ngWrite_('obrolan', '2026-12-05.jsonl', isi);
  assert.deepEqual({ ...s.ctx.pasangIngatan() }, { biasa: 2, rahasia: 1 }); assert.deepEqual({ ...s.ctx.pasangIngatan() }, { biasa: 0, rahasia: 0 });
  assert.equal(s.tab('Obrolan').length, 4); assert.equal(s.tab('Obrolan')[2].Tempat, 'Belajar: Kula'); assert.equal(s.tab('Rahasia')[0].Teks, 'LAMA'); assert.equal(s.ctx.ngRead_('obrolan', '2026-12-05.jsonl'), isi);
});
ok('kenangan dicerminkan setelah dirapikan atau dilupakan', () => {
  const s = buatServer(); s.ctx.ngWrite_('', 'INDEX.json', J({ v: 1, notes: [{ id: 'kita-hujan', who: 'bersama', jenis: 'kita', title: 'Hujan', gist: 'g', updated: '2026-12-01' }, { id: 'x', who: 'cegu', jenis: 'kita', title: 'X', gist: 'g', updated: '2026-12-01' }] })); s.ctx.ngWrite_('catatan', 'kita-hujan.md', 'Suka hujan');
  s.ctx.pasangIngatan(); assert.deepEqual(s.tab('Kenangan').map(x => x.ID), ['kita-hujan', 'x']); assert.equal(s.tab('Kenangan')[0].Isi, 'Suka hujan');
  assert.equal(s.minta('memori.lupakan', { id: 'x' }).ok, true); assert.deepEqual(s.tab('Kenangan').map(x => x.ID), ['kita-hujan']);
});
ok('tanpa izin Sheets: ngobrol, belajar, dan progres tetap jalan; rahasia tetap terpisah', () => {
  const s = buatServer({ tanpaSheets: true }); assert.equal(s.minta('ngobrol', chat).ok, true); assert.equal(simpan(s, prog(['a'])).ok, true);
  assert.equal(s.minta('belajar.tanggap', { q: 'Q', jawab: 'J', judul: 'L', turns: [] }).ok, true);
  assert.equal(s.minta('ngobrol', { ...chat, text: 'RHS', ingat: false }).ok, true); assert.match(s.jalur(SYS + '/ngunguk-cegu/rahasia/tertunda.jsonl').isi, /RHS/);
  assert.equal(s.minta('ingatan.dialog').ok, false);
  s.st.tanpaSheets = false; assert.equal(s.ctx.pasangIngatan().rahasia, 1); assert.equal(s.tab('Rahasia')[0].Teks, 'RHS'); assert.equal(s.ctx.pasangIngatan().rahasia, 0);
});
ok('tanpa Ingatan.gs: Code.gs v6 tetap jalan seperti v5', () => { const s = buatServer({ tanpaIngatan: true }); assert.equal(s.minta('ngobrol', chat).ok, true); assert.equal(s.minta('ingatan.dialog').ok, false); });
ok('diskusi esai di Belajar ikut tercatat', () => { const s = buatServer(); s.minta('belajar.tanggap', { q: 'Q', jawab: 'Jawabku', judul: 'Kula', turns: [] }); assert.equal(s.tab('Obrolan')[0].Tempat, 'Belajar: Kula'); assert.equal(s.tab('Obrolan')[0].Teks, 'Jawabku'); });
const antri = (s, a) => s.ctx.ngWrite_('', 'antrian.json', J(a.map((isi, i) => ({ at: '2026-12-20T0' + i, jenis: 'tentang-berta', who: 'bersama', isi })))), isiAntre = s => JSON.parse(s.jalur(SYS + '/ngunguk-cegu/antrian.json').isi);
const tulis = (o = {}) => ({ op: 'tulis', id: 'tentang-berta-metode', title: 'Metode', who: 'bersama', jenis: 'tentang-berta', gist: 'g', isi: 'Isi metode', ...o });
ok('rapikan: kolom kacau (kejadian 23 Des) dibetulkan dan jadi kenangan', () => {
  const s = buatServer(); antri(s, ['x']); s.st.balas = { patches: [tulis({ who: 'bersamajoule_or_whatever_wait', jenis: undefined, isi: undefined, gist: 'Berta minta izin komunitas dulu' })] };
  const r = s.minta('ngobrol.rapikan', { paksa: true }); assert.equal(r.ditulis, 1, J(r)); assert.deepEqual(isiAntre(s), []);
  assert.equal(s.tab('Kenangan')[0].Isi, 'Berta minta izin komunitas dulu'); assert.equal(s.tab('Kenangan')[0].Milik, 'Berdua'); assert.match(s.prompts.at(-1), /"enum":\["ngunguk","cegu","bersama"\]/);
});
ok('rapikan: jawaban rusak tidak membuang antrean; setelah 3 kali disisihkan utuh', () => {
  const s = buatServer(); antri(s, ['PENTING']); s.st.balas = { ngawur: 1 };
  assert.equal(s.minta('ngobrol.rapikan', { paksa: true }).gagal, true); assert.equal(isiAntre(s)[0].isi, 'PENTING'); s.minta('ngobrol.rapikan', { paksa: true });
  assert.equal(s.minta('ngobrol.rapikan', { paksa: true }).disisihkan, 1); assert.deepEqual(isiAntre(s), []); assert.match(s.jalur(SYS + '/ngunguk-cegu/antrian-gagal.json').isi, /PENTING/);
});
ok('rapikan: jawaban terpotong tetap menyelamatkan patch yang lengkap; yang disisihkan bisa dicoba lagi', () => {
  const s = buatServer(); antri(s, ['x']); s.st.balas = '{"patches":[' + J(tulis({ isi: 'kurung { dan "kutip"' })) + ',{"op":"tulis","id":"pot'; assert.equal(s.minta('ngobrol.rapikan', { paksa: true }).ditulis, 1);
  antri(s, ['LAGI']); s.st.balas = 'maaf'; for (let i = 0; i < 3; i++) s.minta('ngobrol.rapikan', { paksa: true }); assert.deepEqual(isiAntre(s), []);
  s.st.balas = { patches: [tulis({ id: 'tentang-berta-lagi' })] }; s.ctx.bangunUlangIngatan(); assert.match(s.prompts.at(-1), /LAGI/); assert.equal(s.tab('Kenangan').length, 2); assert.doesNotMatch(s.jalur(SYS + '/ngunguk-cegu/antrian-gagal.json').isi, /LAGI/);
});
ok('rapikan: bentuk baru (daftar per jenis), dan patch tanpa isi (kejadian 23 Des) dicoba lagi', () => {
  const s = buatServer(); antri(s, ['x']); s.st.balas = { patches: [{ op: 'tulis', id: 'tentang-berta', title: 'Tentang Berta', who: 'bersama' }, { op: 'harian', who: 'ngunguk' }] };
  assert.equal(s.minta('ngobrol.rapikan', { paksa: true }).gagal, true); assert.equal(isiAntre(s).length, 1);
  const { op, ...c } = tulis(); s.st.balas = { catatan: [c], harian: [{ who: 'cegu', teks: 'Halo' }], ikatan: [{ who: 'cegu', delta: 2 }], arsip: [] };
  assert.equal(s.minta('ngobrol.rapikan', { paksa: true }).ditulis, 1); assert.match(s.jalur(SYS + '/ngunguk-cegu/buku-harian').id, /ID/); assert.match(s.jalur(SYS + '/ngunguk-cegu/INDEX.json').isi, /"level": 12/); assert.equal((s.prompts.at(-1).match(/## Format/g) || []).length, 1);
  antri(s, ['y']); s.st.balas = { catatan: [] }; assert.equal(s.minta('ngobrol.rapikan', { paksa: true }).ditulis, 0); assert.deepEqual(isiAntre(s), []);
});
ok('rapikan: sedikit demi sedikit, dan pesan yang masuk di tengah jalan tidak hilang', () => {
  const s = buatServer(); antri(s, ['a', 'b', 'c', 'd', 'e', 'f']); s.st.balas = { patches: [tulis()] };
  const asli = s.ctx.ngApplyPatches; s.ctx.ngApplyPatches = (...x) => { const q = isiAntre(s); s.ctx.ngWrite_('', 'antrian.json', J([...q, { at: 'z', isi: 'BARU' }])); s.ctx.ngApplyPatches = asli; return asli(...x); };
  assert.equal(s.minta('ngobrol.rapikan', { paksa: true }).sisa, 2); assert.deepEqual(isiAntre(s).map(x => x.isi), ['e', 'f', 'BARU']);
});
ok('bangunUlangIngatan: dari obrolan biasa saja, sekali, tanpa rahasia', () => {
  const s = buatServer(); const o = (i, b, ingat) => J({ at: '2026-12-0' + i + 'T00:00:00Z', mode: 'bersama', berta: b, balasan: [], ingat });
  s.ctx.ngWrite_('obrolan', '2026-12-01.jsonl', [o(1, 'SATU', true), o(2, 'RHS', false), o(3, 'TIGA', true)].join('\n')); s.st.balas = { patches: [tulis(), { op: 'harian', who: 'cegu', teks: 'h' }] };
  assert.equal(s.ctx.bangunUlangIngatan().dibaca, 2); assert.match(s.prompts.at(-1), /SATU/); assert.doesNotMatch(s.prompts.join(), /RHS/); assert.equal(s.tab('Kenangan').length, 1); assert.equal(s.jalur(SYS + '/ngunguk-cegu/buku-harian/2026-12.md'), null);
  const n0 = s.prompts.length; assert.equal(s.ctx.bangunUlangIngatan().dibaca, 0); assert.equal(s.prompts.length, n0);
});
console.log(`ingatan: ${n} uji lulus`);
