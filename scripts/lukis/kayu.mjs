// Kayu yang dilukis, satu untuk seluruh aplikasi: papan nama (assets/dunia/papan.webp) dan dinding papan (assets/dunia/kayu.webp).
// node scripts/lukis/kayu.mjs      Tulisan di atasnya krem (--kayu-teks); terang mukanya dijaga tests/contrast.mjs.
import { acak, campur, grad, kabur, lengkung, KAYU } from './seni.mjs';
import { studio, simpan, svg } from './alat.mjs';

/** Satu bilah: muka polos, beberapa serat panjang, tepi atas kena cahaya, tepi bawah gelap. */
function bilah(x, y, w, h, benih, { muka = KAYU.papan, goyah = 3, ujung = true, mata = 0 } = {}) {
  const N = 26, atas = [], bawah = []; for (let i = 0; i <= N; i++) { const u = i / N; atas.push([x + u * w, y + goyah * (acak(i, benih) - .5)]); bawah.push([x + u * w, y + h + goyah * (acak(i, benih + 9) - .5)]); }
  const id = 'b' + benih, badan = lengkung(atas) + 'L' + bawah.reverse().map(q => q.map(v => v.toFixed(1)).join(',')).join('L') + 'Z'; bawah.reverse();
  const [g, dg] = grad([[0, campur(muka[0], '#ffe6c4', .10)], [.14, muka[0]], [1, muka[1]]]), [f, df] = kabur(5, .4), [gu, du] = grad([[0, '#2c1a0d', .42], [1, '#2c1a0d', 0]], 0, 0, 1, 0), [gk, dk] = grad([[0, '#2c1a0d', 0], [1, '#2c1a0d', .42]], 0, 0, 1, 0);
  let s = ''; const n = 5; for (let i = 0; i < n; i++) { const yy = y + h * (i + .5 + .55 * (acak(i, benih + 1) - .5)) / n, a = h * .055 * (acak(i, benih + 2) - .3), b = h * .045 * (acak(i, benih + 3) - .5), q = []; for (let k = 0; k <= 30; k++) { const u = k / 30, dm = mata ? Math.exp(-(((u - mata) * w) ** 2) / (2 * (h * .55) ** 2)) * (yy < y + h * .5 ? -1 : 1) * h * .10 : 0; q.push([x + u * w, yy + a * Math.sin(6.28 * (1 + (i % 2)) * u + i * 2.1) + b * Math.sin(6.28 * 3 * u + i) + dm]); } s += `<path d="${lengkung(q)}" fill="none" stroke="${KAYU.garis}" stroke-opacity="${(.15 + .13 * acak(i, benih + 4)).toFixed(2)}" stroke-width="${(h * (.016 + .020 * acak(i, benih + 5))).toFixed(1)}" stroke-linecap="round"/>`; }
  if (mata) { const mx = x + mata * w, my = y + h * .5; s += `<ellipse cx="${mx}" cy="${my}" rx="${h * .13}" ry="${h * .075}" fill="${KAYU.garis}" fill-opacity=".38"/><ellipse cx="${mx}" cy="${my}" rx="${h * .24}" ry="${h * .14}" fill="none" stroke="${KAYU.garis}" stroke-opacity=".20" stroke-width="${h * .018}"/>`; }
  return `<g><defs>${dg}${df}${du}${dk}<clipPath id="${id}"><path d="${badan}"/></clipPath></defs><path d="${badan}" fill="url(#${g})"/><g clip-path="url(#${id})">${s}
    ${ujung ? `<rect x="${x}" y="${y - 6}" width="${h * .22}" height="${h + 12}" fill="url(#${gu})"/><rect x="${x + w - h * .22}" y="${y - 6}" width="${h * .22}" height="${h + 12}" fill="url(#${gk})"/>` : ''}
    <path d="${lengkung(atas.map(q => [q[0], q[1] + h * .022]))}" fill="none" stroke="#ffe3bb" stroke-opacity=".50" stroke-width="${h * .030}"/><path d="${lengkung(bawah.map(q => [q[0], q[1] - h * .03]))}" fill="none" stroke="#27160a" stroke-opacity=".50" stroke-width="${h * .075}" filter="url(#${f})"/></g></g>`;
}
const paku = (x, y, r) => { const [g, d] = grad([[0, '#b9c4bd'], [.45, '#6c7a74'], [1, '#2f3a37']], 0, 0, .8, 1); return `<g><defs>${d}</defs><ellipse cx="${x + r * .25}" cy="${y + r * .5}" rx="${r * 1.12}" ry="${r}" fill="#1c0f06" fill-opacity=".45"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${g})"/><circle cx="${x - r * .32}" cy="${y - r * .36}" r="${r * .26}" fill="#fff" fill-opacity=".55"/></g>`; };

await studio(async p => {
  // papan nama: dua bilah. Diiris tiga oleh border-image (50% 144 fill): ujung kiri dan kanan 144 px tetap, tengahnya melar.
  const W = 1620, H = 291, T = 138, a = bilah(3, 3, W - 6, T - 1, 3, {}) + bilah(16, T + 9, W - 32, T, 11, {});
  await simpan(p, 'assets/dunia/papan.webp', W, H, [{ svg: svg(W, H, a + paku(64, 72, 13) + paku(W - 64, 72, 13) + paku(64, T + 78, 13) + paku(W - 64, T + 78, 13)), x: 0, y: 0, w: W, h: H }], { mutu: .96 });
  // dinding papan: lima bilah mendatar dengan sela gelap
  const w = 1800, h = 1080, t = h / 5; let s = `<rect width="${w}" height="${h}" fill="#2f1d10"/>`; for (let i = 0; i < 5; i++) s += bilah(-10, i * t + 3, w + 20, t - 8, 21 + i * 7, { goyah: 2, ujung: false, muka: i % 2 ? KAYU.dinding : KAYU.dinding2, mata: [0, .71, 0, .26, 0][i] });
  await simpan(p, 'assets/dunia/kayu.webp', w, h, [{ svg: svg(w, h, s), x: 0, y: 0, w, h }], { mutu: .94 });
});
