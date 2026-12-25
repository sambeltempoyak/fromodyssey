// Isi rak di #/koleksi (tampilan Rak, sejak 1.43): tiap buah di potnya, tiap ikan di lukisan berbingkai, dan papan raknya. Potnya persis yang ada di
// ruang bibit (bentuk dari seni.mjs, letak buah dari js/kaca/rumah.js); lukisan ikannya memakai warna air wilayahnya sendiri (WILAYAH di js/kaca/air.js).
//
//   NODE_PATH=$(npm root -g) node scripts/lukis/rak.mjs [papan] [tunas] [kosong] [id …]      tanpa nama: semuanya
//
//   assets/koleksi/rak/<id>.webp          satu gambar per jenis, jadi raknya hanya <img> biasa yang dimuat malas
//   assets/koleksi/rak/tunas-*.webp       pot yang belum berbuah; bingkai-kosong.webp: bingkai yang belum terisi
//   assets/dunia/koleksi/rak-*.webp       satu baris rak: dinding dan papannya, siang dan malam. Diulang css ke segala arah (.rk-rak)
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as S from './seni.mjs';
import { studio, simpan, svg, AKAR } from './alat.mjs';
import { IKAN, BUAH } from '../../js/koleksi-data.js';
import { FOTO } from '../../js/kaca/foto.js';
import { WILAYAH } from '../../js/kaca/air.js';
import { bentukDari, potDari, letakBuah } from '../../js/kaca/rumah.js';
const { U, KAYU, acak, grad, bulat, kabur, batu, pita, roset, campur } = S;

const mau = process.argv.slice(2), perlu = n => !mau.length || mau.includes(n), K = 236 / U;      // px per satuan svg: sama dengan ruang bibitnya
const data = (jenis, id) => 'data:image/webp;base64,' + readFileSync(join(AKAR, `assets/koleksi/lukis/${jenis}/${id}.webp`)).toString('base64');
const def = isi => `<defs>${S.SARING}${S.SARING_AIR}</defs>${isi}`, r1 = x => Math.round(x * 10) / 10;

/* ---------- buah di potnya: kotak 1,54 x 1,74 satuan, alas potnya 0,12 satuan di atas tepi bawah (ruang untuk bayangannya) ---------- */
const POT = [-.77 * U, -1.62 * U, 1.54 * U, 1.74 * U];
function buah(x, i) {
  const [b, d] = S.TANAMAN[bentukDari(x.id)](), [w, h] = FOTO.buah[x.id], { tengah, besar, miring } = letakBuah(x.id), k = besar * U / Math.max(w, h), W = w * k, H = h * k, y = -S.TANAH - tengah * U, [f, df] = kabur(12, .4), [g, dg] = kabur(9, .6);
  return def(`<defs>${df}${dg}</defs><ellipse cx="14" cy="2" rx="104" ry="15" fill="#160b05" fill-opacity=".55" filter="url(#${g})"/>${S.pot(potDari(i))}<g transform="translate(0,${-S.TANAH})">${b}</g>
    <ellipse cx="5" cy="${r1(y + 18)}" rx="${r1(W * .56)}" ry="${r1(H * .55)}" fill="#0b1f19" fill-opacity=".46" filter="url(#${f})"/><image href="${data('buah', x.id)}" x="${r1(-W / 2)}" y="${r1(y - H / 2)}" width="${r1(W)}" height="${r1(H)}" preserveAspectRatio="none"${miring ? ` transform="rotate(${r1(miring * 180 / Math.PI)} 0 ${r1(y)})"` : ''}/><g transform="translate(0,${-S.TANAH})">${d}</g>`);
}
const tunas = n => { const [g, dg] = kabur(9, .6); return def(`<defs>${dg}</defs><ellipse cx="12" cy="2" rx="92" ry="14" fill="#160b05" fill-opacity=".5" filter="url(#${g})"/><g transform="scale(.9)">${S.pot(n)}<g transform="translate(0,${-S.TANAH})">${S.tunas()}</g></g>`); };

/* ---------- ikan di lukisan berbingkai: bingkainya 1,06 x 0,94 satuan di dalam kotak 1,24 x 1,08 (kanan dan bawahnya untuk bayangan) ---------- */
const LB = 1.06 * U, TB = .94 * U, KOTAK = [-.56 * U, -.96 * U, 1.24 * U, 1.08 * U];
/** Air wilayahnya di dalam bingkai: terang dari kiri atas, bukit kabur, pasir, dan satu dua benda yang diam di belakang ikannya. */
function air(w, x0, y0, l, t, benih) {
  const [a, b, c] = w.air.split(' '), [p1, p2] = w.pasir.split(' '), sinar = '#DFF7E6', [g, d] = grad([[0, a], [.42, b], [1, c]]), [gs, ds] = grad([[0, p1], [.35, campur(p1, p2, .6)], [1, p2]]), [gt, dt] = bulat([[0, sinar, .62], [.5, sinar, .20], [1, sinar, 0]], x0 + l * .22, y0 - t * .06, l * .72), [f1, e1] = kabur(9, .5), [f2, e2] = kabur(3.2, .3), [f3, e3] = kabur(.9, .2), klip = 'kl' + benih;
  const bukit = (dasar, tinggi, n, warna, alfa) => { const P = [[x0 - 20, y0 + t + 20]]; for (let i = 0; i <= 12; i++) P.push([x0 - 20 + (l + 40) * i / 12, y0 + t * (dasar - tinggi * (.35 + .65 * acak(i, benih + n)) * (.6 + .4 * Math.sin(i * 1.1 + benih + n)))]); P.push([x0 + l + 20, y0 + t + 20]); return `<path d="${S.lengkung(P)}Z" fill="${warna}" fill-opacity="${alfa}" filter="url(#${f2})"/>`; };
  const berkas = (u, v, k) => `<path d="M${x0 + l * u},${y0 - 10}L${x0 + l * (u + v)},${y0 - 10}L${x0 + l * (u + v * 1.5 + .22)},${y0 + t}L${x0 + l * (u + .22)},${y0 + t}Z" fill="${sinar}" fill-opacity="${k}" filter="url(#${f1})"/>`;
  const B = ['#8fb0a8', '#527a7c', '#28505a'].map(v => campur(v, b, .34)), hijau = (W, k = .30) => W.map(v => campur(v, b, k)), taruh = (x, y, s, isi) => `<g transform="translate(${r1(x)},${r1(y)}) scale(${s})">${isi}</g>`, kiri = acak(benih, 5) > .5, sisi = u => x0 + l * (kiri ? u : 1 - u), y = y0 + t * .86;
  const BENDA = {
    rawa: [taruh(sisi(.16), y + 6, .62, S.kayu('b')), taruh(sisi(.86), y + 6, .50, roset(6, 104, 14, 9 + benih, hijau(S.MERAH_AIR, .2)))],
    jawa: [taruh(sisi(.13), y + 6, .66, batu(118, 84, 14 + benih, B, { lumut: true })), taruh(sisi(.84), y + 8, .46, pita(7, 220, 11, 4 + benih, hijau(S.HIJAU_AIR[1])))],
    sulawesi: [taruh(sisi(.14), y + 8, .58, S.otelia(3 + benih)), taruh(sisi(.88), y + 8, .60, batu(112, 60, 9 + benih, B))],
    poso: [taruh(sisi(.14), y + 6, .70, batu(120, 92, 4 + benih, B)), taruh(sisi(.90), y + 10, .50, batu(96, 46, 21 + benih, B))],
    malili: [taruh(sisi(.88), y + 6, .72, batu(124, 88, 12 + benih, B)), taruh(sisi(.10), y + 10, .52, batu(110, 52, 3 + benih, B, { lumut: true }))],
    papua: [taruh(sisi(.12), y + 8, .48, pita(8, 236, 12, 6 + benih, hijau(S.HIJAU_AIR[0]))), taruh(sisi(.88), y + 8, .58, batu(104, 58, 17 + benih, B, { lumut: true }))],
  }[w.id];
  return `<defs>${d}${ds}${dt}${e1}${e2}${e3}<clipPath id="${klip}"><rect x="${x0}" y="${y0}" width="${l}" height="${t}"/></clipPath></defs><g clip-path="url(#${klip})"><rect x="${x0}" y="${y0}" width="${l}" height="${t}" fill="url(#${g})"/><rect x="${x0}" y="${y0}" width="${l}" height="${t}" fill="url(#${gt})"/>${berkas(.08, .10, .15)}${berkas(.36, .07, .11)}${bukit(.80, .34, 1, campur(b, c, .32), .55)}${bukit(.88, .24, 3, campur(b, c, .66), .75)}
    <path d="M${x0 - 5},${y0 + t * .865}Q${x0 + l * .3},${y0 + t * .825} ${x0 + l * .6},${y0 + t * .862}T${x0 + l + 5},${y0 + t * .85}V${y0 + t + 5}H${x0 - 5}Z" fill="url(#${gs})"/><g filter="url(#${f3})">${BENDA.join('')}</g></g>`;
}
/** Bingkai kayu bersudut, terang di sisi atas dan kiri; isi = yang di dalamnya. */
function bingkai(isi, lis = 24) {
  const x = -LB / 2, y = -TB, X = LB / 2, Y = 0, q = lis, [f, df] = kabur(8, .3), [f2, e2] = kabur(5, .3), sisi = (P, a, b, x1, y1, x2, y2) => { const [n, d] = grad([[0, a], [.55, campur(a, b, .55)], [1, b]], x1, y1, x2, y2, 'u'); return `<defs>${d}</defs><path d="M${P.map(p => p.join(',')).join('L')}Z" fill="url(#${n})"/>`; };
  const A = '#9a6f4b', B = '#6d4a31', C = '#7d583b', D = '#4b3120';
  return `<defs>${df}${e2}</defs><rect x="${x + 10}" y="${y + 14}" width="${LB}" height="${TB - 8}" rx="4" fill="#06120f" fill-opacity=".62" filter="url(#${f})"/>${isi}
    <g><path d="M${x + q},${y + q}H${X - q}V${Y - q}H${x + q}Z" fill="none" stroke="#04110f" stroke-opacity=".50" stroke-width="13" filter="url(#${f2})"/></g>
    ${sisi([[x, y], [X, y], [X - q, y + q], [x + q, y + q]], A, B, 0, y, 0, y + q)}${sisi([[x, y], [x + q, y + q], [x + q, Y - q], [x, Y]], A, B, x, 0, x + q, 0)}${sisi([[X, y], [X, Y], [X - q, Y - q], [X - q, y + q]], C, D, X - q, 0, X, 0)}${sisi([[x, Y], [x + q, Y - q], [X - q, Y - q], [X, Y]], C, D, 0, Y - q, 0, Y)}
    <path d="M${x + 1},${Y - 1}V${y + 1}H${X - 1}" fill="none" stroke="#f0cfa2" stroke-opacity=".62" stroke-width="2.4"/><path d="M${x + q},${Y - q}H${X - q}V${y + q}" fill="none" stroke="#e7c391" stroke-opacity=".60" stroke-width="2.2"/><path d="M${x + q},${Y - q}V${y + q}H${X - q}" fill="none" stroke="#1d1008" stroke-opacity=".55" stroke-width="2.2"/><path d="M${x},${y}h${LB}v${TB}h${-LB}Z" fill="none" stroke="#28170c" stroke-opacity=".5" stroke-width="1.6"/>`;
}
function ikan(x) {
  const w = WILAYAH.find(q => q.ikan.includes(x.id)), q = 24, x0 = -LB / 2 + q, y0 = -TB + q, l = LB - 2 * q, t = TB - 2 * q, [a, b] = FOTO.ikan[x.id], k = Math.min(l * .90 / a, t * .66 / b), W = a * k, H = b * k, cy = y0 + t * .46, [f, df] = kabur(7, .5), [f2, e2] = kabur(4, .4);
  return def(bingkai(`${air(w, x0, y0, l, t, IKAN.indexOf(x))}<defs>${df}${e2}</defs><ellipse cx="6" cy="${r1(y0 + t * .90)}" rx="${r1(W * .40)}" ry="7" fill="#04191f" fill-opacity=".42" filter="url(#${f})"/><ellipse cx="4" cy="${r1(cy + 9)}" rx="${r1(W * .46)}" ry="${r1(H * .40)}" fill="#04191f" fill-opacity=".30" filter="url(#${f2})"/><image href="${data('ikan', x.id)}" x="${r1(-W / 2)}" y="${r1(cy - H / 2)}" width="${r1(W)}" height="${r1(H)}"/>`, q));
}
/** Bingkai yang menunggu isinya: air gelap yang tenang dan garis pensil seekor ikan yang bukan jenis mana pun. */
function kosong() {
  const q = 24, x0 = -LB / 2 + q, y0 = -TB + q, l = LB - 2 * q, t = TB - 2 * q, [g, d] = grad([[0, '#2b5a58'], [.55, '#1d4246'], [1, '#143036']]), [gt, dt] = bulat([[0, '#cfe9dc', .20], [1, '#cfe9dc', 0]], x0 + l * .22, y0, l * .7), cy = y0 + t * .5;
  return def(bingkai(`<defs>${d}${dt}</defs><rect x="${x0}" y="${y0}" width="${l}" height="${t}" fill="url(#${g})"/><rect x="${x0}" y="${y0}" width="${l}" height="${t}" fill="url(#${gt})"/><g transform="translate(0,${r1(cy)})" fill="none" stroke="#cfe9dc" stroke-opacity=".46" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="9 8"><path d="M-78,0C-56,-34 -8,-40 34,-10L74,-32C68,-12 68,12 74,32L34,10C-8,40 -56,34 -78,0Z"/><path d="M-26,-27C-14,-46 8,-44 16,-23M-44,-15C-36,-6 -36,6 -44,15"/></g>`, q));
}

/* ---------- satu baris rak: dinding 1,5 satuan, papan 0,55 satuan (js/rak-koleksi.js: --baris). Menyambung ke segala arah ---------- */
const PANJANG = 4.5 * U, DINDING = 1.5 * U, PAPAN = .55 * U;
function papanRak(gelap) {
  const y1 = .22 * U, y2 = y1 + .33 * U, w = c => gelap ? campur(c, '#132230', .34) : c, [g, d] = grad([[0, '#1b0f08', .50], [1, '#1b0f08', 0]]), [g2, d2] = grad([[0, '#24140b', 0], [1, '#24140b', .36]]);
  return `<defs>${d}${d2}</defs>${S.papan(PANJANG, 0, y1, w(KAYU.muka[1]), w(KAYU.muka[0]), { serat: 3, benih: 3, tebal: 3.4, kuat: .20 })}<rect y="0" width="${PANJANG}" height="26" fill="url(#${g})"/>${S.papan(PANJANG, y1, y2, w(KAYU.bibir[0]), w(KAYU.bibir[1]), { serat: 2, benih: 8, tebal: 3, kuat: .15 })}<rect y="${y2 - 18}" width="${PANJANG}" height="18" fill="url(#${g2})"/><rect y="${y1 - 2.6}" width="${PANJANG}" height="5.4" fill="${w(KAYU.kilau)}" fill-opacity=".62"/><rect y="${y2 - 4}" width="${PANJANG}" height="4" fill="#24140b" fill-opacity=".62"/>`;
}
/** Dinding satu tingkat rak: papan tegak yang tenang, gelap di bawah papan di atasnya, sedikit lebih terang di tengah. */
function dinding(gelap, w, h) {
  const [a, b] = gelap ? ['#0d1f20', '#16302f'] : ['#1c332d', '#2f5146'], [g, d] = grad([[0, a], [.42, b], [.78, b], [1, campur(b, a, .5)]]), [g2, d2] = grad([[0, '#050f0d', .72], [1, '#050f0d', 0]]), n = 15, p = w / n; let s = '';
  for (let i = 0; i < n; i++) s += `<rect x="${i * p}" y="0" width="${p}" height="${h}" fill="${acak(i, 3) > .5 ? '#ffffff' : '#000000'}" fill-opacity="${r1(.022 * acak(i, 4) * 100) / 100}"/><rect x="${i * p}" y="0" width="2" height="${h}" fill="#0a1714" fill-opacity=".50"/><rect x="${i * p + 2}" y="0" width="1.6" height="${h}" fill="#9fc2ae" fill-opacity="${gelap ? .06 : .10}"/>`;
  return `<defs>${d}${d2}</defs><rect width="${w}" height="${h}" fill="url(#${g})"/>${s}<rect width="${w}" height="${h * .20}" fill="url(#${g2})"/>`;
}

/** Kotak dalam satuan svg → { lebar, tinggi, isinya, mutu } untuk simpan(). */
const gambar = (isi, [x, y, w, h], mutu = .86) => { const W = Math.round(w * K), H = Math.round(h * K); return [W, H, [{ svg: svg(W, H, isi, `${x} ${y} ${w} ${h}`), x: 0, y: 0, w: W, h: H }], { mutu }]; };

await studio(async p => {
  if (perlu('papan')) for (const [n, gelap] of [['siang', false], ['malam', true]]) {
    await simpan(p, `assets/dunia/koleksi/rak-${n}.webp`, ...gambar(`${dinding(gelap, PANJANG, DINDING)}<g transform="translate(0,${DINDING})">${papanRak(gelap)}</g>`, [0, 0, PANJANG, DINDING + PAPAN], .90));
  }
  if (perlu('tunas')) for (const n of ['a', 'b', 'c']) await simpan(p, `assets/koleksi/rak/tunas-${n}.webp`, ...gambar(tunas(n), POT));
  if (perlu('kosong')) await simpan(p, 'assets/koleksi/rak/bingkai-kosong.webp', ...gambar(kosong(), KOTAK));
  for (const [i, x] of BUAH.entries()) if (perlu(x.id)) await simpan(p, `assets/koleksi/rak/${x.id}.webp`, ...gambar(buah(x, i), POT));
  for (const x of IKAN) if (perlu(x.id)) await simpan(p, `assets/koleksi/rak/${x.id}.webp`, ...gambar(ikan(x), KOTAK));
});
