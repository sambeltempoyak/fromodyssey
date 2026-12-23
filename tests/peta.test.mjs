// Peta perjalanan: node tests/peta.test.mjs
import assert from 'node:assert/strict';
import { BAWAAN, rapikan, susun, kelompok, bingkai, bekalTeks } from '../js/peta-data.js';
let n = 0; const uji = (nama, f) => { f(); n++; console.log('ok', nama); };
const contoh = { sekarang: 'Kerja A', kini: { isi: ['x'], lapangan: ['a', 'tidak-ada'] },
  pos: [{ id: 'awal-ui', judul: 'S1', tahun: '2015', jenis: 'belajar', isi: ['skripsi'], lapangan: ['a'] }, { id: 'baru', judul: 'Riset', jenis: 'aneh' }, { judul: 'tanpa id' }, null],
  lapangan: [{ id: 'a', nama: 'A', lat: -2, lon: 102 }, { id: 'b', nama: 'B', lat: 60, lon: 5 }, { id: 'c', nama: 'C' }],
  bekal: { tulisan: [{ judul: 'T', tahun: 2024, url: 'javascript:alert(1)' }, { judul: 'U', url: 'https://contoh.org' }], hibah: 'rusak' } };

uji('bukan profil = null', () => { for (const x of [null, 1, 'x', {}, { pos: 'x' }]) assert.equal(rapikan(x), null); });
uji('bagian rusak dibuang', () => {
  const r = rapikan(contoh);
  assert.deepEqual(r.pos.map(p => p.id), ['awal-ui', 'baru']); assert.equal(r.pos[1].jenis, 'kerja');
  assert.deepEqual(r.lapangan.map(l => l.id), ['a']); assert.deepEqual(r.kini.lapangan, ['a']);
  assert.equal(r.bekal.tulisan[0].url, ''); assert.equal(r.bekal.tulisan[1].url, 'https://contoh.org'); assert.deepEqual(r.bekal.hibah, []);
});
uji('tanpa profil: bawaan publik', () => { const p = susun({}, null); assert.equal(p.pos.length, BAWAAN.pos.length); assert.equal(p.puncak, 'PhD berdana penuh'); assert.equal(p.lapangan.length, 3); });
uji('suntingan Berta menang, rincian tetap menempel', () => {
  const simpanan = { edited: true, puncak: 'PhD Leiden', sekarang: 'Cuti', pos: [{ id: 'awal-ui', judul: 'Kuliah di UI', tahun: '', jenis: 'belajar' }, { id: 'miliknya', judul: 'Pos sendiri', jenis: 'karya' }] };
  const beku = JSON.stringify(simpanan), p = susun(simpanan, rapikan(contoh));
  assert.deepEqual(p.pos.map(x => x.judul), ['Kuliah di UI', 'Pos sendiri']); assert.deepEqual(p.pos[0].isi, ['skripsi']); assert.deepEqual(p.pos[1].isi, []);
  assert.equal(p.sekarang, 'Cuti'); assert.deepEqual(p.kini.isi, []); assert.deepEqual(p.belumDipasang.map(x => x.id), ['baru']);
  assert.equal(JSON.stringify(simpanan), beku);
});
uji('titik berdekatan bergabung, tidak ada yang hilang', () => {
  const g = kelompok([{ id: 1, x: 0, y: 0 }, { id: 2, x: 10, y: 0 }, { id: 3, x: 200, y: 0 }], 38);
  assert.deepEqual(g.map(x => x.isi.length).sort(), [1, 2]);
});
uji('bingkai memuat semua titik dengan rasio kotak', () => {
  const t = [{ x: 10, y: 10 }, { x: 300, y: 90 }];
  for (const r of [.8, 1.4, 3]) { const b = bingkai(t, r); assert.ok(Math.abs(b.w / b.h - r) < 1e-9); for (const p of t) assert.ok(p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h); }
});
uji('bekal jadi teks', () => { const t = bekalTeks(rapikan(contoh).bekal); assert.match(t, /^Tulisan\n- 2024 · T\n- U\n  https:\/\/contoh\.org$/); });
console.log(n + ' uji lulus');
