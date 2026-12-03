// node tests/kanvas.test.mjs : logika kanvas artifak (normalize, saring, kelompok, pindah, folder)
import assert from 'node:assert/strict';
import { normalize, filterItems, groupBoard, moveItem, addFolder, editFolder, removeFolder, countByType, slugify } from '../js/kanvas-data.js';

const raw = {
  updated: '2026-12-03',
  zones: [{ id: 'a', name: 'Zona A' }, { id: 'b', name: 'Zona B' }],
  folders: [
    { id: 'f1', zone: 'a', name: 'Satu', color: 'toska' },
    { id: 'f2', zone: 'b', name: 'Dua', color: 'warna-aneh' },
    { id: 'f1', zone: 'a', name: 'Duplikat' },
    { id: 'f3', zone: 'tidak-ada', name: 'Tiga' },
  ],
  items: [
    { id: 'i1', title: 'Alur Kerja MEL', type: 'design', url: 'https://claude.ai/artifact/x', updated: '2026-11-21T00:00:00Z', folder: 'f1' },
    { id: 'i2', title: 'Formulir INSPIRASI', type: 'docs', url: 'javascript:alert(1)', updated: '2026-11-22', folder: 'f2' },
    { id: 'i3', title: 'Yatim', type: 'entah', updated: '2026-11-01', folder: 'hilang' },
    { id: 'i1', title: 'duplikat id' },
    { id: 'i4' },
  ],
};
let n = 0; const t = (name, fn) => { fn(); n++; console.log(' ok  ' + name); };

const db = normalize(raw);
t('folder duplikat dibuang, zona tak dikenal jatuh ke zona terakhir', () => {
  assert.deepEqual(db.folders.filter(f => f.id === 'f1').length, 1);
  assert.equal(db.folders.find(f => f.id === 'f3').zone, 'b');
});
t('warna tak dikenal jadi toska', () => assert.equal(db.folders.find(f => f.id === 'f2').color, 'toska'));
t('item duplikat / tanpa judul dibuang', () => assert.deepEqual(db.items.map(i => i.id), ['i1', 'i2', 'i3']));
t('url bukan https dikosongkan', () => assert.equal(db.items.find(i => i.id === 'i2').url, ''));
t('jenis tak dikenal jadi other, tanggal dipotong', () => { assert.equal(db.items.find(i => i.id === 'i3').type, 'other'); assert.equal(db.items[0].updated, '2026-11-21'); });
t('item yatim masuk folder "lepas"', () => { assert.equal(db.items.find(i => i.id === 'i3').folder, 'lepas'); assert.ok(db.folders.some(f => f.id === 'lepas')); });
t('normalize tahan isian kosong', () => { const e = normalize(null); assert.equal(e.items.length, 0); assert.equal(e.zones.length, 1); });

t('saring kata dan jenis', () => {
  assert.deepEqual(filterItems(db.items, { q: 'mel' }).map(i => i.id), ['i1']);
  assert.deepEqual(filterItems(db.items, { type: 'docs' }).map(i => i.id), ['i2']);
  assert.equal(filterItems(db.items, { q: 'inspirasi formulir' }).length, 1);
});
t('kelompok: tanpa saringan semua folder tampil', () => {
  const g = groupBoard(db); assert.equal(g.length, 2); assert.equal(g[0].folders.length, 1); assert.equal(g[1].folders.length, 3);
});
t('kelompok: dengan saringan folder & zona kosong disembunyikan', () => {
  const g = groupBoard(db, { q: 'MEL' }); assert.equal(g.length, 1); assert.equal(g[0].folders[0].items[0].id, 'i1');
});
t('hitung per jenis', () => assert.deepEqual(countByType(db.items), { design: 1, docs: 1, other: 1 }));

t('pindah ke folder yang ada / tidak ada', () => {
  assert.equal(moveItem(db, 'i1', 'f2').items.find(i => i.id === 'i1').folder, 'f2');
  assert.equal(moveItem(db, 'i1', 'nggak-ada'), db);
  assert.equal(db.items.find(i => i.id === 'i1').folder, 'f1', 'data lama tidak diubah');
});
t('folder baru: id unik, warna belum terpakai, nama wajib', () => {
  const r1 = addFolder(db, { name: 'Satu', zone: 'a' }); assert.equal(r1.id, 'satu');
  const r2 = addFolder(r1.db, { name: 'Satu', zone: 'a' }); assert.equal(r2.id, 'satu-2');
  assert.notEqual(r1.db.folders.find(f => f.id === 'satu').color, 'toska');
  assert.throws(() => addFolder(db, { name: '  ' }));
});
t('ubah folder', () => { const e = editFolder(db, 'f1', { name: 'Baru', zone: 'b', emoji: '' }); const f = e.folders.find(x => x.id === 'f1'); assert.equal(f.name, 'Baru'); assert.equal(f.zone, 'b'); assert.equal(f.emoji, '📁'); });
t('hapus folder hanya kalau kosong', () => {
  assert.throws(() => removeFolder(db, 'f1'));
  assert.equal(removeFolder(db, 'f3').folders.some(f => f.id === 'f3'), false);
});
t('slugify', () => assert.equal(slugify('Hakola Huba · INSPIRASI!'), 'hakola-huba-inspirasi'));

// data asli yang ditaruh di Drive (kalau ada di ruang kerja) harus lolos tanpa item yatim
import { readFileSync, existsSync } from 'node:fs';
const real = process.env.ARTIFAK_JSON;
if (real && existsSync(real)) t('artifak.json asli: semua item punya folder', () => {
  const d = normalize(JSON.parse(readFileSync(real, 'utf8')));
  assert.ok(!d.folders.some(f => f.id === 'lepas')); assert.ok(d.items.length > 0);
});
console.log(`\n${n} uji lolos`);
