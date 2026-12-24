// Sapaan hari istimewa (js/sapaan-data.js): tanggalnya, dan adegannya bisa dihitung. node tests/sapaan.test.mjs
import assert from 'node:assert/strict';
import { SAPAAN, sapaanUntuk, pilihSapaan, kalimatSapaan } from '../js/sapaan-data.js';
import { Rig } from '../lib/ngunguk-cegu/rig.js';

const di = (th, b, t, j = 12) => sapaanUntuk(new Date(th, b - 1, t, j))?.id || null;
assert.equal(di(2026, 12, 24, 17), null); assert.equal(di(2026, 12, 24, 18), 'natal'); assert.equal(di(2026, 12, 25, 0), 'natal'); assert.equal(di(2026, 12, 26, 23), 'natal'); assert.equal(di(2026, 12, 27, 0), null);
assert.equal(di(2027, 12, 25), 'natal'); assert.equal(di(2027, 6, 1), 'pancasila'); assert.equal(di(2027, 6, 3), null);
assert.equal(sapaanUntuk(new Date(2027, 5, 1), 'natal').id, 'natal'); assert.equal(sapaanUntuk(new Date(2026, 11, 25), 'entah'), null);
// hari yang berpindah tiap tahun hanya berlaku di tahunnya
const pindah = [{ id: 'nyepi', dari: '2027-03-08' }]; assert.equal(sapaanUntuk(new Date(2027, 2, 8), '', pindah).id, 'nyepi'); assert.equal(sapaanUntuk(new Date(2028, 2, 8), '', pindah), null); assert.equal(sapaanUntuk(new Date(2027, 2, 9), '', pindah), null);
assert.equal(new Set(SAPAAN.map(s => s.id)).size, SAPAAN.length);
// hari yang dipilih Ejak, 24 Des 2026: tanggal tetap, tanggal 2027, tanggal kedua (juga), dan hari yang tidak dipilih
assert.equal(di(2027, 5, 1), 'mayday'); assert.equal(di(2028, 5, 1), 'mayday'); assert.equal(di(2027, 3, 10), 'lebaran'); assert.equal(di(2027, 3, 11), 'lebaran'); assert.equal(di(2028, 3, 10), null);
assert.equal(di(2027, 8, 11), 'galungan'); assert.equal(di(2027, 1, 22), null); assert.equal(di(2027, 10, 28), null); assert.equal(di(2027, 11, 3), null, 'musim tidak ikut sapaanUntuk');
// ulang tahun Berta: tanggalnya hanya ada di ingatan bersama, tidak di repo
const ingat = { ngunguk: { 'sapaan.ultah.tanggal': ['bulan-tanggal: 07-04'] } }; assert.equal(sapaanUntuk(new Date(2027, 6, 4), '', SAPAAN, ingat).id, 'ultah'); assert.equal(sapaanUntuk(new Date(2027, 6, 4)), null); assert.equal(sapaanUntuk(new Date(2027, 6, 5), '', SAPAAN, ingat), null);
assert.equal(sapaanUntuk(new Date(2027, 6, 4), '', SAPAAN, { cegu: { 'sapaan.ultah.tanggal': ['99-99'] } }), null);
// dua hari di tanggal yang sama bergiliran; yang kedua kali tampil dipersingkat
{ const d = new Date(2027, 1, 6, 9); let p = pilihSapaan(d); assert.equal(p.acara.id, 'imlek'); assert.equal(p.singkat, false); p = pilihSapaan(d, '', null, p.catatan); assert.equal(p.acara.id, 'pram'); assert.equal(p.singkat, false);
  p = pilihSapaan(d, '', null, p.catatan); assert.equal(p.acara.id, 'imlek'); assert.equal(p.singkat, true); p = pilihSapaan(d, '', null, p.catatan); assert.equal(p.acara.id, 'pram'); assert.equal(p.singkat, true);
  p = pilihSapaan(new Date(2027, 1, 7, 9), '', null, p.catatan); assert.ok(p && p.acara.musim, 'esoknya: musim'); }
// musim: sekali dalam empat hari, bergiliran, kalah oleh hari bertanggal, dan musim durian melewati tahun baru
{ let c = null; const urut = []; for (let i = 0; i < 12; i++) { const p = pilihSapaan(new Date(2027, 2, 12 + i, 9), '', null, c); if (p) { urut.push([i, p.acara.id]); c = p.catatan; assert.equal(pilihSapaan(new Date(2027, 2, 12 + i, 15), '', null, c)?.acara.musim ? 'musim lagi' : 'beres', 'beres'); } }
  assert.deepEqual(urut.map(u => u[0]), [0, 4, 5, 8], JSON.stringify(urut)); assert.equal(urut[2][1], 'hkman'); assert.equal(new Set([urut[0][1], urut[1][1], urut[3][1]]).size, 3, 'bergiliran: ' + JSON.stringify(urut));
  assert.equal(pilihSapaan(new Date(2027, 11, 3)).acara.id, 'durian'); assert.equal(pilihSapaan(new Date(2028, 0, 30), '', null, { musim: { rambutan: 1 } }).acara.id, 'durian'); assert.equal(pilihSapaan(new Date(2027, 5, 10)), null); assert.equal(pilihSapaan(new Date(2027, 5, 10), 'duku').acara.id, 'duku'); }

// kalimatnya dari ingatan bersama (Google Sheets); yang kosong di sana memakai bawaannya
const natal = SAPAAN.find(s => s.id === 'natal');
assert.deepEqual(kalimatSapaan(natal, null), { ucap: natal.ucap, seru: natal.seru });
assert.deepEqual(kalimatSapaan(natal, { ngunguk: { 'greet.pagi': ['Pagi'] }, cegu: {} }).ucap, natal.ucap);
assert.deepEqual(kalimatSapaan(natal, { ngunguk: { 'sapaan.natal': [' Halo! ', '', 'Dua'], 'sapaan.natal.seru': ['Wek!'] }, cegu: { 'sapaan.natal': ['Cegu'] } }), { ucap: ['Halo!', 'Dua'], seru: { ngunguk: 'Wek!', cegu: 'Hm?' } });
assert.deepEqual(kalimatSapaan(natal, { cegu: { 'sapaan.natal': ['Dari Cegu'] } }).ucap, ['Dari Cegu']);
assert.equal(kalimatSapaan(natal, { ngunguk: { 'sapaan.natal': ['a', 'b', 'c', 'd'] } }).ucap.length, 3);
assert.equal(kalimatSapaan(natal, { ngunguk: { 'sapaan.natal': 'bukan daftar' } }).ucap, natal.ucap);
// tinta gelembungnya terbaca di atas setiap ronanya (WCAG AA 4,5:1)
const terang = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
const kontras = (a, b) => { const [x, y] = [terang(a), terang(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
for (const s of SAPAAN) for (const t of s.tinta) for (const r of s.rona) assert.ok(kontras(t, r) >= 4.5, `${s.id}: ${t} di atas ${r} = ${kontras(t, r).toFixed(2)}`);

const { BENDA } = await import('../js/sapaan/benda.js'); const dicoba = new Set();
for (const s of SAPAAN) {
  assert.ok(!s.benda || BENDA[s.benda[0]], s.id + ': benda'); const kunci = JSON.stringify([s.benda, s.suasana, s.langit]); if (s.id !== 'natal' && dicoba.has(kunci)) continue; dicoba.add(kunci);
  assert.ok(s.nama && s.ucap.length && s.ucap.every(u => u.length < 34) && s.rona.length === 4 && s.tinta.length === 2, s.id);
  const m = await s.adegan(); for (const o of [{}, { singkat: true }, { tenang: true }]) {
    const a = m.adegan({ rig: { ngunguk: new Rig('ngunguk'), cegu: new Rig('cegu') }, mutu: .5, acara: s, ...o }); let segitiga = 0;
    for (const [n, md] of a.aktor) for (const k of md.nodes) { segitiga += k.mesh.idx.length / 3; for (const d of ['pos', 'nrm', 'col']) assert.ok(k.mesh[d].every(Number.isFinite), `${s.id} ${n} ${k.name} ${d}`); }
    assert.ok(segitiga < 90000, `${s.id}: ${segitiga} segitiga`); if (!o.tenang) assert.ok(a.ucapPada >= 0 && a.ucapPada < 5 && a.usai < 10);
    for (let t = 0; t < 10; t += 1 / 30) { const q = a.maju(t, 1 / 30); for (const n in q.letak) for (const k in q.letak[n]) assert.ok(Number.isFinite(q.letak[n][k]), `${n}.${k}`); }
  }
}
console.log('sapaan: beres');
