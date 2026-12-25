// Logo fromodyssey: daun teratai dengan tulisan "from Odyssey" di dalamnya, bunga teratai di kanan atas, bayangan hijau tua ke toska yang jatuh ke kiri dan makin jauh makin buram.
// node scripts/lukis/logo.mjs   → assets/ikon/icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png, favicon.svg, logo.webp (layar pemuat)
// Hurufnya Caveat dan Newsreader (huruf aplikasinya), diambil dari Google Fonts waktu melukis; hasilnya gambar, jadi aplikasinya tidak bergantung padanya.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { studio, AKAR } from './alat.mjs';

const HURUF = 'https://fonts.googleapis.com/css2?family=Caveat:wght@700&family=Newsreader:opsz,wght@6..72,600&display=block';
const TOSKA = ['#0F5A4B', '#146B66', '#1C7E7B'];      // --g-toska, latar ikonnya
const f = v => v.toFixed(1);

/** Daun: lingkaran yang sedikit tak rata dengan satu belahan, urat-uratnya berpangkal di ujung belahan itu. */
function daun(cx, cy, r, { arah = -128, lebar = 5, dalam = .34 } = {}) {
  const a0 = arah * Math.PI / 180, s = lebar * Math.PI / 180, n = 96, ax = cx + r * (1 - dalam) * Math.cos(a0), ay = cy + r * (1 - dalam) * Math.sin(a0);
  let d = `M${f(ax)} ${f(ay)}`;
  for (let i = 0; i <= n; i++) { const t = a0 + s + (2 * Math.PI - 2 * s) * i / n, w = r * (1 + .007 * Math.sin(t * 5 + 1) + .004 * Math.sin(t * 9)); d += `L${f(cx + w * Math.cos(t))} ${f(cy + w * Math.sin(t))}`; }
  let urat = ''; const nu = 11;
  for (let i = 0; i < nu; i++) { const t = a0 + s + .25 + (2 * Math.PI - 2 * s - .5) * i / (nu - 1), ex = cx + r * .93 * Math.cos(t), ey = cy + r * .93 * Math.sin(t); urat += `M${f(ax)} ${f(ay)}Q${f((ax + ex) / 2 + 6 * Math.cos(t + 1.57))} ${f((ay + ey) / 2 + 6 * Math.sin(t + 1.57))} ${f(ex)} ${f(ey)}`; }
  return { d: d + 'Z', urat };
}

const campur = (a, b, u) => '#' + [1, 3, 5].map(k => Math.round(parseInt(a.slice(k, k + 2), 16) * (1 - u) + parseInt(b.slice(k, k + 2), 16) * u).toString(16).padStart(2, '0')).join('');
const DALAM = .5;      // seberapa jauh warna tulisannya lebih dalam dari daunnya (0 = persis sama: tinggal tepinya yang terbaca)
const DAUN = ['#E4F2B4', '#A9D9A0', '#5DB7A4'];      // warna daunnya, terang di kiri atas

/**
 * Bayangan yang sama untuk daun dan bunganya: jatuh ke kiri, hijau tua di dekat bendanya lalu toska, dan makin jauh makin buram
 * (N lapis, tiap lapis lebih jauh dan lebih buram), bukan satu bayangan rata. rupa = isi svg benda itu (fill-nya currentColor); jauh, buram = lapis terjauhnya.
 * → [filter untuk <defs>, lapisannya]
 */
function bayangan(rupa, id, { gelap, N = 12, dekat = [-6, 5], jauh = [-40, 16], buram = 11, pekat = [.55, .22] }) {
  const warna = gelap ? ['#04181A', '#0A3432'] : ['#0A3432', '#35AE9C']; let saring = '', lapis = '';
  for (let i = N - 1; i >= 0; i--) { const u = i / (N - 1); saring += `<filter id="${id}${i}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${f(.3 + buram * u * u)}"/></filter>`;
    lapis += `<g color="${campur(warna[0], warna[1], u)}" opacity="${f(pekat[0] + (pekat[1] - pekat[0]) * u)}" filter="url(#${id}${i})" transform="translate(${f(dekat[0] + (jauh[0] - dekat[0]) * u)} ${f(dekat[1] + (jauh[1] - dekat[1]) * u)})">${rupa}</g>`; }
  return [saring, lapis];
}

/** Bunga dilihat dari atas: tiga lingkar kelopak (merah muda ke krem), tengahnya emas. Bayangannya seperti bayangan daunnya, lebih pendek karena bunganya lebih kecil. → [filter, gambarnya] */
function bunga(x, y, k, id, gelap, putar = 12) {
  const kelopak = (p, w) => `M0 0C${w} ${f(-p * .35)} ${f(w * .8)} ${f(-p * .8)} 0 ${-p}C${f(-w * .8)} ${f(-p * .8)} ${-w} ${f(-p * .35)} 0 0Z`;
  const lingkar = (n, p, w, geser, isi) => Array.from({ length: n }, (_, i) => `<path d="${kelopak(p, w)}" transform="rotate(${f(geser + i * 360 / n + putar)})" fill="${isi}" stroke="#D98A8E" stroke-opacity=".35" stroke-width=".6"/>`).join('');
  const [saring, lapis] = bayangan(Array.from({ length: 9 }, (_, i) => `<path d="${kelopak(40, 12)}" transform="rotate(${i * 40 + putar})" fill="currentColor"/>`).join(''), 'bb' + id, { gelap, N: 8, dekat: [-2.5, 2], jauh: [-17, 8], buram: 4.5, pekat: [.5, .2] });
  return [saring, `<g transform="translate(${x} ${y}) scale(${k})">${lapis}
${lingkar(9, 40, 12, 0, `url(#k1${id})`)}${lingkar(9, 31, 10.5, 20, `url(#k2${id})`)}${lingkar(7, 21, 8, 8, `url(#k3${id})`)}
<circle r="8.5" fill="url(#e${id})"/><g fill="#B8690F">${Array.from({ length: 8 }, (_, i) => `<circle r="1.1" cx="${f(5 * Math.cos(i * .785))}" cy="${f(5 * Math.sin(i * .785))}"/>`).join('')}</g></g>`];
}

/**
 * Logonya, di kotak 256 x 256. tulisan: dengan "from Odyssey" (kalau kecil sekali, daun dan bunganya saja).
 * gelap: di atas latar toska/gelap bayangannya lebih gelap dari latarnya; di atas kertas bayangannya hijau tua ke toska.
 * Di belakang tulisannya urat daunnya memudar, supaya garisnya tidak memotong huruf.
 * Tulisan dan urat daunnya sewarna dengan daunnya (selangkah lebih dalam) dan timbul seperti tulang daun: tepi kiri atasnya kena cahaya, tepi kanan bawahnya teduh.
 */
export function logo({ id = 'a', tulisan = true, gelap = false, dalam = DALAM } = {}) {
  const cx = 141, cy = 135, r = 100, p = daun(cx, cy, r, { arah: -138 }), lin = (n, w, lain = ' x1="0" y1="0" x2="1" y2="1"') => `<linearGradient id="${n}${id}"${lain}>${w.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  const kel = (n, p, a, b) => lin(n, [[0, a], [1, b]], ` x1="0" y1="0" x2="0" y2="${-p}" gradientUnits="userSpaceOnUse"`);
  const [sd, bd] = bayangan(`<path d="${p.d}" fill="currentColor"/>`, 'bd' + id, { gelap }), [sb, gb] = bunga(cx + 68, cy - 76, tulisan ? 1 : 1.25, id, gelap);
  // timbul: salinan terang digeser ke kiri atas, salinan teduh ke kanan bawah, lalu mukanya; mukanya gradasi daun itu sendiri, dibentang selebar daunnya supaya tiap huruf mengikuti warna di bawahnya
  const TERANG = '#FBFFE6', TEDUH = '#1B6B5E', timbul = (buat, t = 1) => buat(`transform="translate(${f(-.9 * t)} ${f(-1 * t)})"`, TERANG, .9) + buat(`transform="translate(${f(1 * t)} ${f(1.2 * t)})"`, TEDUH, .7) + buat('', `url(#m${id})`, 1);
  const huruf = (isi, y, lain) => timbul((geser, warna, pekat) => `<text x="${cx}" y="${y}" text-anchor="middle" ${lain} ${geser} fill="${warna}" fill-opacity="${pekat}">${isi}</text>`);
  const urat = `<path d="${p.urat}" transform="translate(-.6 -.7)" fill="none" stroke="${TERANG}" stroke-opacity=".6" stroke-width="1.5" stroke-linecap="round"/><path d="${p.urat}" transform="translate(.7 .8)" fill="none" stroke="${TEDUH}" stroke-opacity=".3" stroke-width="1.5" stroke-linecap="round"/><path d="${p.urat}" fill="none" stroke="url(#m${id})" stroke-opacity=".55" stroke-width="1.5" stroke-linecap="round"/>`;
  return `<defs>${lin('l', DAUN.map((c, i) => [i / 2, c]))}${lin('m', DAUN.map((c, i) => [i / 2, campur(c, '#0C4A43', dalam)]), ` gradientUnits="userSpaceOnUse" x1="${cx - r}" y1="${cy - r}" x2="${cx + r}" y2="${cy + r}"`)}${sd}${sb}<filter id="tk${id}" x="-30%" y="-50%" width="160%" height="200%"><feGaussianBlur stdDeviation="7"/></filter><mask id="t${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="300" height="300"><rect width="300" height="300" fill="#fff"/><ellipse cx="${cx}" cy="${cy + 6}" rx="84" ry="36" fill="#000" fill-opacity=".8" filter="url(#tk${id})"/></mask>
${kel('k1', 40, '#FFF4EC', '#F2A7B0')}${kel('k2', 31, '#FFFAF2', '#F7C3C4')}${kel('k3', 21, '#FFE9B0', '#FFFDF4')}${lin('e', [[0, '#FFE08A'], [.48, '#FFC24A'], [1, '#F59B3D']])}</defs>
<g transform="translate(30 16) scale(.86)">${bd}<path d="${p.d}" fill="url(#l${id})"/><g${tulisan ? ` mask="url(#t${id})"` : ''}>${urat}</g>
${tulisan ? huruf('from', cy - 9, 'font-family="Caveat" font-size="38" font-weight="700"') + huruf('Odyssey', cy + 32, 'font-family="Newsreader" font-size="44" font-weight="600" letter-spacing="-.5"') : ''}
${gb}</g>`;
}

const latar = id => `<defs><linearGradient id="t${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${TOSKA[0]}"/><stop offset=".5" stop-color="${TOSKA[1]}"/><stop offset="1" stop-color="${TOSKA[2]}"/></linearGradient></defs>`;
/** Ikon persegi: latar toska penuh, logonya di tengah. isi = bagian sisi yang dipakai logonya (maskable: 0,7 supaya selamat dari potongan bulat). */
const ikon = (id, isi = .94, tulisan = true) => { const k = isi, g = 256 * (1 - k) / 2; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">${latar(id)}<rect width="256" height="256" fill="url(#t${id})"/><g transform="translate(${f(g - 4 * k)} ${f(g - 6 * k)}) scale(${k})">${logo({ id, tulisan, gelap: true })}</g></svg>`; };

if (process.argv[1] && process.argv[1].endsWith('logo.mjs')) await studio(async p => {
  const DAFTAR = [['icon-512.png', 512, 1.04], ['icon-192.png', 192, 1.04], ['icon-maskable-512.png', 512, .76], ['apple-touch-icon.png', 180, 1.04]];
  await p.setContent(`<link href="${HURUF}" rel="stylesheet"><style>body{margin:0}div{display:block;line-height:0}svg{display:block}</style>` + DAFTAR.map(([n, z, isi], i) => `<div id="i${i}" style="width:${z}px;height:${z}px">${ikon('i' + i, isi)}</div>`).join(''), { waitUntil: 'networkidle' });
  const ada = await p.evaluate(async () => { await Promise.all([document.fonts.load('700 38px Caveat'), document.fonts.load('600 47px Newsreader')]); return document.fonts.check('700 38px Caveat') && document.fonts.check('600 47px Newsreader'); });
  if (!ada) throw new Error('huruf Caveat/Newsreader tidak termuat: ikon tidak ditulis');
  for (const [i, [n, z]] of DAFTAR.entries()) { await (await p.$('#i' + i)).screenshot({ path: join(AKAR, 'assets/ikon', n) }); console.log('assets/ikon/' + n, z + ' px'); }
  // layar pemuat: logonya saja di atas gambar, tembus pandang; dipotret sebagai png lalu dijadikan webp di halaman yang sama
  await p.setViewportSize({ width: 600, height: 600 });
  await p.evaluate(s => { document.body.innerHTML = `<div id="lg" style="width:512px;height:512px">${s}</div>`; }, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><g transform="translate(-4 -6)">${logo({ id: 'lg', gelap: true })}</g></svg>`);
  const png = (await (await p.$('#lg')).screenshot({ omitBackground: true })).toString('base64');
  const webp = await p.evaluate(async b => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const k = document.createElement('canvas'); k.width = k.height = 512; k.getContext('2d').drawImage(i, 0, 0); return k.toDataURL('image/webp', .9).split(',')[1]; }, png);
  writeFileSync(join(AKAR, 'assets/ikon/logo.webp'), Buffer.from(webp, 'base64')); console.log('assets/ikon/logo.webp', (webp.length * .75 / 1024).toFixed(0) + ' KB');
  // ikon tab: terlalu kecil untuk tulisan, jadi daun dan bunganya saja, sudutnya membulat
  writeFileSync(join(AKAR, 'assets/ikon/favicon.svg'), ikon('f', .9, false).replace('<rect width="256" height="256"', '<rect width="256" height="256" rx="56"').replace(/\n/g, '') + '\n'); console.log('assets/ikon/favicon.svg');
});
