// Teman sekelas dan obrolan Rimba: data harus cocok dengan pelajaran.   node tests/debat.test.mjs
import assert from 'node:assert/strict';
import { UNITS } from '../js/lessons.js'; import { DEBAT, cariDebat, sesudahDebat } from '../js/debat.js'; import { DUET, TEMUAN, pilihDuet } from '../js/duet.js';
let n = 0; const uji = (nama, f) => { f(); n++; };
const les = Object.fromEntries(UNITS.flatMap(u => u.lessons).map(l => [l.id, l]));
const semua = []; for (const l of Object.values(les)) l.steps.forEach((s, i) => { const d = cariDebat(l.id, i, l.steps); if (d) semua.push([l, i, d]); });
uji('setiap entri menemukan soalnya', () => assert.equal(semua.length, Object.keys(DEBAT).length));
uji('opsi ada dan berbeda', () => semua.forEach(([l, i, d]) => { assert.ok(l.steps[i].options[d.n.k] && l.steps[i].options[d.c.k], l.id); assert.notEqual(d.n.k, d.c.k); }));
uji('yang benar bergantian', () => { const h = { n: 0, c: 0, 0: 0 }; semua.forEach(([, , d]) => h[d.benar]++); assert.ok(h.n && h.c && h[0], JSON.stringify(h)); assert.ok(Math.max(h.n, h.c) <= semua.length / 2, JSON.stringify(h)); });
uji('semua soal unit 3 punya debat', () => assert.equal(semua.length, UNITS.find(u => u.id === 'u3').lessons.flatMap(l => l.steps).filter(s => s.t === 'mcq').length));
uji('langkah lain tidak ikut', () => assert.equal(cariDebat('u3l1', 0, les.u3l1.steps), null));
uji('tanggapan sesudahnya lengkap', () => { for (const b of ['n', 'c', 0]) for (const ok of [true, false]) { const x = sesudahDebat({ benar: b }, ok); assert.ok(x.n && x.c); } });
uji('temuan hanya untuk unit yang ada', () => Object.keys(TEMUAN).forEach(k => assert.ok(UNITS.find(u => u.id === k), k)));
uji('obrolan: siapa, teks, gerak', () => [...Object.values(DUET).flat(), ...Object.values(TEMUAN).map(t => t.duet)].flat().forEach(([w, t, g]) => { assert.ok(['ngunguk', 'cegu'].includes(w) && t && g); assert.ok(t.length < 110, t); }));
uji('isian terganti', () => { for (let i = 0; i < 200; i++) pilihDuet({ judul: 'X', ulang: 3, jam: i % 24 }).forEach(([, t]) => assert.ok(!/[{}]/.test(t), t)); });
uji('tanpa judul tidak menyebut pelajaran', () => { for (let i = 0; i < 100; i++) pilihDuet({ jam: 12 }).forEach(([, t]) => assert.ok(!t.includes('""'))); });
console.log(n + ' uji lolos');
