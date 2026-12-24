// Gambar ruang Koleksi (#/koleksi): meja, pot, sepuluh bentuk tanaman, tunas, papan, dan isi akuariumnya. Semuanya dilukis di seni.mjs.
//
//   NODE_PATH=$(npm root -g) node scripts/lukis/koleksi.mjs [rumah] [air] [tanaman] [biasa]      tanpa nama: semuanya
//
//   assets/dunia/kaca/rumah.webp   meja dan bibirnya, papan di antara kedua ruang, tiga pot, tunas, pohon dan belukar kabur di balik kaca
//   assets/dunia/kaca/air.webp     batu, kayu, tumbuhan air, serasah, siput, udang, dan siluet jauhnya
//   assets/dunia/kaca/tn-*.webp    satu berkas per bentuk tanaman: lapis di belakang buah (b) dan di depannya (d)
//   assets/dunia/koleksi/bibit_*.webp   tanaman utuh di potnya, untuk perangkat tanpa WebGL
//   js/kaca/peta.js                letak tiap potongan
//
// Siluet jauh dilukis putih: warnanya diberikan saat digambar (js/kaca/), jadi siang, malam, dan keenam airnya memakai gambar yang sama.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import * as S from './seni.mjs';
import { studio, lembar, simpan, svg, AKAR } from './alat.mjs';
const { U, KAYU, acak, daun, grad, kabur, batu, pita, roset, campur } = S;

const mau = process.argv.slice(2), perlu = n => !mau.length || mau.includes(n);
const PETA = join(AKAR, 'js/kaca/peta.js'), J = {}; if (existsSync(PETA)) for (const [, n, isi] of readFileSync(PETA, 'utf8').matchAll(/export const (RUMAH|AIR|TANAMAN) = (\{.*\});/g)) J[n] = JSON.parse(isi);

/* ---------- rumah kaca: 1 satuan = 300 satuan svg ---------- */
const TAJAM = 236, PANJANG = 4.5 * U;      // px per satuan untuk yang dekat; panjang satu ruas meja
const def = isi => `<defs>${S.SARING}${S.SARING_AIR}</defs>${isi}`;
function meja() {
  const y0 = -.17 * U, y1 = .075 * U, y2 = y1 + .29 * U, [g, d] = grad([[0, '#1b0f08', .36], [1, '#1b0f08', 0]]), [g2, d2] = grad([[0, '#24140b', 0], [1, '#24140b', .34]]);
  return `<defs>${d}${d2}</defs>${S.papan(PANJANG, y0, y1, KAYU.muka[1], KAYU.muka[0], { serat: 3, benih: 3, tebal: 3.4, kuat: .20 })}<rect y="${y0}" width="${PANJANG}" height="17" fill="url(#${g})"/>
    ${S.papan(PANJANG, y1, y2, KAYU.bibir[0], KAYU.bibir[1], { serat: 2, benih: 8, tebal: 3, kuat: .15 })}<rect y="${y2 - 16}" width="${PANJANG}" height="16" fill="url(#${g2})"/><rect y="${y1 - 2.6}" width="${PANJANG}" height="5.4" fill="${KAYU.kilau}" fill-opacity=".62"/><rect y="${y2 - 4}" width="${PANJANG}" height="4" fill="#24140b" fill-opacity=".62"/>`;
}
/** Papan tempat mereka berdiri: 100 satuan svg tinggi, diregangkan ke tebal papannya di layar. */
const dek = () => `${S.papan(PANJANG, 0, 18, '#a67c56', '#96704d', { serat: 1, benih: 5, tebal: 2.4, kuat: .14 })}${S.papan(PANJANG, 18, 100, '#76543a', '#573a27', { serat: 3, benih: 12, tebal: 3, kuat: .14 })}<rect y="16" width="${PANJANG}" height="4.2" fill="${KAYU.kilau}" fill-opacity=".55"/><rect y="96" width="${PANJANG}" height="4" fill="#24140b" fill-opacity=".5"/>`;
/** Gambar yang menyambung: tiap bagian dilukis juga di kiri dan kanan ruasnya. */
const sambung = (w, isi) => [-w, 0, w].map(x => `<g transform="translate(${x},0)">${isi}</g>`).join('');
const POHON = 6 * U, abu = v => { const h = Math.round(v * 255).toString(16).padStart(2, '0'); return '#' + h + h + h; };
function pohon() { let s = ''; for (let i = 0; i < 11; i++) { const r = 185 * (.7 + .7 * acak(i, 2)); s += `<ellipse cx="${(i + .6 * acak(i, 1)) * POHON / 11}" cy="${-r * .9 - 60 * acak(i, 3)}" rx="${r}" ry="${r * 1.25}" fill="${abu(i % 2 ? 1 : .80)}" fill-opacity=".86"/>`; } const [f, d] = kabur(34, .2); return `<defs>${d}</defs><g filter="url(#${f})">${sambung(POHON, s)}</g>`; }
function belukar() { let s = ''; for (let i = 0; i < 6; i++) { const x = (i + .2 + .5 * acak(i, 4)) * POHON / 6; for (let k = 0; k < 6; k++) { const a = -75 + 30 * k + 12 * acak(i * 7 + k, 5); s += daun(x, 14, a * .9, 410 * (.8 + .35 * acak(i * 7 + k, 6)), 46, { w: [abu(.70), abu(.74), abu(.86), abu(1)], bayang: false, tulang: 0, k: a * .5, tepi: 0 }); } } const [f, d] = kabur(17, .2); return `<defs>${d}</defs><g filter="url(#${f})">${sambung(POHON, s)}</g>`; }

/* ---------- akuarium: 1 satuan = 100 satuan svg ---------- */
const AIR = 164, BATU = ['#8fb0a8', '#527a7c', '#28505a'], PUTIH = ['#ffffff', '#ffffff', '#ffffff', '#ffffff'], taruh = (x, y, s, isi) => `<g transform="translate(${x},${y}) scale(${s})">${isi}</g>`;
const siluet = (isi, px = 7) => { const [f, d] = kabur(px, .3); return `<defs>${d}<filter id="bair"><feOffset dx="0" dy="0"/></filter></defs><g filter="url(#${f})">${isi}</g>`; };
const DI_AIR = {
  batu_a: taruh(-38, 0, 1, batu(104, 66, 2, BATU, { lumut: true })) + taruh(44, 8, 1, batu(78, 42, 7, BATU)) + taruh(-2, 15, 1, batu(46, 22, 11, BATU)),
  batu_b: taruh(26, -2, 1, batu(84, 92, 14, BATU, { lumut: true })) + taruh(-34, 4, 1, batu(76, 50, 5, BATU)) + taruh(20, 13, 1, batu(56, 26, 19, BATU)),
  batu_c: taruh(-72, 2, 1, batu(66, 38, 23, BATU)) + taruh(8, 0, 1, batu(122, 58, 9, BATU, { lumut: true })) + taruh(80, 10, 1, batu(52, 28, 31, BATU)),
  kayu_a: S.kayu('a'), kayu_b: S.kayu('b'),
  pita: taruh(0, 0, .66, pita(9, 250, 11, 4)), pita_b: taruh(0, 0, .60, pita(7, 236, 11, 8)),
  roset: taruh(0, 0, .84, roset(7, 112, 17, 5)), merah: taruh(0, 0, .78, roset(7, 116, 14, 9, S.MERAH_AIR)),
  otelia: taruh(0, 0, .92, S.otelia()), batang: taruh(0, 0, .92, S.batangAir()), pakis: taruh(0, 0, .96, S.pakisAir()),
  serasah: S.serasah(), kerikil: S.kerikil(40, [campur(BATU[0], '#93b09b', .4), BATU[1], BATU[2]]), siput: S.siput(), udang: S.udang(),
};
const JAUH = {
  jauh_pita: siluet(taruh(0, 0, .72, pita(8, 250, 13, 4, PUTIH).replace(/stroke-opacity="[^"]*"/g, 'stroke-opacity="0"'))), jauh_batang: siluet(taruh(0, 0, 1.05, S.batangAir(6, PUTIH).replace(/stroke-opacity="[^"]*"/g, 'stroke-opacity="0"'))),
  jauh_kayu: siluet(S.kayu('b', { datar: '#fff' }) + S.kayu('a', { datar: '#fff' }).replace(/<path/g, '<path transform="translate(96,0)"')), jauh_batu: siluet([[-70, 0, 120, 84, 3], [30, 4, 160, 116, 9], [120, 4, 90, 60, 15]].map(([x, y, w, h, b]) => taruh(x, y, 1, batu(w, h, b, ['#ffffff', '#ffffff', '#ffffff'], { kilau: 0 }))).join('').replace(/fill="url\(#g[^"]*"/g, 'fill="none"').replace(/stroke-opacity="[^"]*"/g, 'stroke-opacity="0"')),
};

await studio(async p => {
  if (perlu('rumah')) J.RUMAH = await lembar(p, 'assets/dunia/kaca/rumah.webp', [
    { n: 'meja', isi: meja(), kotak: [0, -.17 * U, PANJANG, .365 * U], k: TAJAM / U, r: TAJAM, ubin: true }, { n: 'dek', isi: dek(), kotak: [0, 0, PANJANG, 100], k: TAJAM / U, r: TAJAM, ubin: true },
    ...['a', 'b', 'c'].map(n => ({ n: 'pot_' + n, isi: def(S.pot(n)), kotak: [-130, -190, 130, 30], k: TAJAM / U, r: TAJAM })), { n: 'tunas', isi: def(S.tunas()), kotak: [-150, -190, 150, 30], k: TAJAM / U, r: TAJAM },
    { n: 'pohon', isi: pohon(), kotak: [0, -760, POHON, 60], k: 36 / U, r: 36, ubin: true }, { n: 'belukar', isi: belukar(), kotak: [0, -640, POHON, 40], k: 54 / U, r: 54, ubin: true },
  ], { mutu: .92 });
  if (perlu('air')) J.AIR = await lembar(p, 'assets/dunia/kaca/air.webp', [...Object.entries(DI_AIR).map(([n, isi]) => ({ n, isi: def(isi), kotak: [-260, -230, 260, 70], k: AIR / 100, r: AIR })), ...Object.entries(JAUH).map(([n, isi]) => ({ n, isi, kotak: [-330, -290, 330, 90], k: .44, r: 44 }))], { mutu: .92 });
  if (perlu('tanaman')) { J.TANAMAN = {}; for (const [n, f] of Object.entries(S.TANAMAN)) { const [b, d] = f(), q = await lembar(p, `assets/dunia/kaca/tn-${n}.webp`, [['b', b], ['d', d]].map(([n, isi]) => ({ n, isi: def(isi), kotak: [-420, -460, 420, 110], k: TAJAM / U, r: TAJAM })), { mutu: .90 }); J.TANAMAN[n] = { w: q.w, h: q.h, ...q.isi }; } }
  if (perlu('biasa')) for (const [n, b] of [['a', 'rimbun'], ['b', 'mangga'], ['c', 'sirip']]) { const [bl, dp] = S.TANAMAN[b](); await simpan(p, `assets/dunia/koleksi/bibit_${n}.webp`, 396, 330, [{ svg: svg(396, 330, def(`${S.pot(n)}<g transform="translate(0,${-S.TANAH})">${bl}${dp}</g>`), '-300 -490 600 500'), x: 0, y: 0, w: 396, h: 330 }], { mutu: .88 }); }
});
const j = x => JSON.stringify(x); writeFileSync(PETA, `// DIBUAT OLEH scripts/lukis/koleksi.mjs. Ubah di sana, bukan di sini.
// Tiap potongan: [x, y, lebar, tinggi, asal-x, asal-y, px per satuan] dalam px lembarnya.
export const RUMAH = ${j(J.RUMAH)};
export const AIR = ${j(J.AIR)};
// satu berkas per bentuk tanaman: b = lapis di belakang buahnya, d = di depannya
export const TANAMAN = ${j(J.TANAMAN)};
`);
