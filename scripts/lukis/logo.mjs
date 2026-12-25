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
const TERANG = .22;      // seberapa jauh muka tulisan dan uratnya lebih terang dari daunnya (0 = persis sama: tinggal bayangannya yang terbaca)
const DAUN = ['#E4F2B4', '#A9D9A0', '#5DB7A4'];      // warna daunnya, terang di kanan atas: cahayanya dari kanan, semua bayangan jatuh ke kiri

/**
 * Bayangan yang sama untuk daun dan bunganya: jatuh ke kiri, hijau tua di dekat bendanya lalu toska, dan makin jauh makin buram
 * (N lapis, tiap lapis lebih jauh dan lebih buram), bukan satu bayangan rata. rupa = isi svg benda itu (fill-nya currentColor); jauh, buram = lapis terjauhnya.
 * → [filter untuk <defs>, lapisannya]
 */
function bayangan(rupa, id, { gelap, warna: w, N = 12, dekat = [-6, 5], jauh = [-40, 16], buram = 11, pekat = [.55, .22] }) {
  const warna = w || (gelap ? ['#04181A', '#0A3432'] : ['#0A3432', '#35AE9C']); let saring = '', lapis = '';
  for (let i = N - 1; i >= 0; i--) { const u = i / (N - 1); saring += `<filter id="${id}${i}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${f(.3 + buram * u * u)}"/></filter>`;
    lapis += `<g color="${campur(warna[0], warna[1], u)}" opacity="${f(pekat[0] + (pekat[1] - pekat[0]) * u)}" filter="url(#${id}${i})" transform="translate(${f(dekat[0] + (jauh[0] - dekat[0]) * u)} ${f(dekat[1] + (jauh[1] - dekat[1]) * u)})">${rupa}</g>`; }
  return [saring, lapis];
}

/** Bunga dilihat dari atas: tiga lingkar kelopak (merah muda ke krem), tengahnya emas. Bayangannya seperti bayangan daunnya, lebih pendek karena bunganya lebih kecil. → [filter, gambarnya] */
function bunga(x, y, k, id, gelap, putar = 12) {
  const kelopak = (p, w) => `M0 0C${w} ${f(-p * .35)} ${f(w * .8)} ${f(-p * .8)} 0 ${-p}C${f(-w * .8)} ${f(-p * .8)} ${-w} ${f(-p * .35)} 0 0Z`;
  // tiap kelopak menjatuhkan bayangannya sendiri ke kiri, ke kelopak di bawah dan di sebelahnya (digambar berurutan: bayangan dulu, lalu kelopaknya)
  const lingkar = (n, p, w, geser, isi, jatuh = 1) => Array.from({ length: n }, (_, i) => { const d = kelopak(p, w), t = `transform="rotate(${f(geser + i * 360 / n + putar)})"`; return `<g transform="translate(${f(-2.6 * jatuh)} ${f(1.3 * jatuh)})" filter="url(#bp${id})" opacity=".34"><path d="${d}" ${t} fill="#8E3F5C"/></g><g transform="translate(${f(-.9 * jatuh)} ${f(.5 * jatuh)})" opacity=".3"><path d="${d}" ${t} fill="#8E3F5C"/></g><path d="${d}" ${t} fill="${isi}"/>`; }).join('');
  const [saring, lapis] = bayangan(Array.from({ length: 9 }, (_, i) => `<path d="${kelopak(40, 12)}" transform="rotate(${i * 40 + putar})" fill="currentColor"/>`).join(''), 'bb' + id, { gelap, N: 8, dekat: [-2.5, 2], jauh: [-17, 8], buram: 4.5, pekat: [.5, .2] });
  return [saring + `<filter id="bp${id}" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="1.5"/></filter>`, `<g transform="translate(${x} ${y}) scale(${k})">${lapis}
${lingkar(9, 40, 12, 0, `url(#k1${id})`)}${lingkar(9, 31, 10.5, 20, `url(#k2${id})`, .85)}${lingkar(7, 21, 8, 8, `url(#k3${id})`, .7)}
<circle r="8.5" fill="url(#e${id})"/><g fill="#B8690F">${Array.from({ length: 8 }, (_, i) => `<circle r="1.1" cx="${f(5 * Math.cos(i * .785))}" cy="${f(5 * Math.sin(i * .785))}"/>`).join('')}</g></g>`];
}

/**
 * Logonya, di kotak 256 x 256. tulisan: dengan "from Odyssey" (kalau kecil sekali, daun dan bunganya saja).
 * gelap: di atas latar toska/gelap bayangannya lebih gelap dari latarnya; di atas kertas bayangannya hijau tua ke toska.
 * Di belakang tulisannya urat daunnya memudar, supaya garisnya tidak memotong huruf.
 */
export function logo({ id = 'a', tulisan = true, gelap = false, terang = TERANG } = {}) {
  const cx = 141, cy = 135, r = 100, p = daun(cx, cy, r, { arah: -138 }), lin = (n, w, lain = ' x1="0" y1="0" x2="1" y2="1"') => `<linearGradient id="${n}${id}"${lain}>${w.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  const kel = (n, p, a, b) => lin(n, [[0, a], [1, b]], ` x1="0" y1="0" x2="0" y2="${-p}" gradientUnits="userSpaceOnUse"`);
  const [sd, bd] = bayangan(`<path d="${p.d}" fill="currentColor"/>`, 'bd' + id, { gelap }), [sb, gb] = bunga(cx + 68, cy - 76, tulisan ? 1 : 1.25, id, gelap);
  // Tulisan dan uratnya adalah relief di muka daun, disinari dari kanan: bentuknya dijadikan peta tinggi (buram sedikit = punggungnya membulat) lalu dihitung terangnya
  // (feDiffuseLighting, lampu dari kanan agak atas), jadi lereng kanannya terang dan lereng kirinya teduh, tanpa garis tepi. Mukanya warna daun itu sendiri, sedikit lebih terang.
  // Bayangannya jatuh ke kiri dengan cara yang sama dengan bayangan daun dan bunganya, hanya pendek. Tulisannya memang hanya terbaca dari bayangannya.
  const relief = (n, tinggi, bulat) => `<filter id="${n}${id}" x="-20%" y="-30%" width="140%" height="160%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="${bulat}" result="t"/><feDiffuseLighting in="t" surfaceScale="${tinggi}" diffuseConstant="1.22" lighting-color="#fff" result="c"><feDistantLight azimuth="-22" elevation="55"/></feDiffuseLighting><feComposite in="c" in2="SourceGraphic" operator="arithmetic" k1="1" k2="0" k3="0" k4="0" result="w"/><feComposite in="w" in2="SourceAlpha" operator="in"/></filter>`;
  const TEDUH = ['#1F6F60', '#4FA592'], teduh = (rupa, n, o) => { const [a, b] = bayangan(rupa, n + id, { gelap: false, warna: TEDUH, ...o }); return [a, b]; };
  const teks = isi => `<text x="${cx}" y="${cy - 9}" text-anchor="middle" font-family="Caveat" font-size="38" font-weight="700" fill="${isi}">from</text><text x="${cx}" y="${cy + 32}" text-anchor="middle" font-family="Newsreader" font-size="44" font-weight="600" letter-spacing="-.5" fill="${isi}">Odyssey</text>`;
  const garis = isi => `<path d="${p.urat}" fill="none" stroke="${isi}" stroke-width="1.5" stroke-linecap="round"/>`;
  const [st, bt] = tulisan ? teduh(teks('currentColor'), 'bt', { N: 7, dekat: [-.7, .35], jauh: [-5.5, 2.4], buram: 1.7, pekat: [.5, .12] }) : ['', ''];
  const [su, bu] = teduh(garis('currentColor'), 'bu', { N: 4, dekat: [-.5, .25], jauh: [-2.4, 1.1], buram: .8, pekat: [.4, .12] });
  const muka = ` gradientUnits="userSpaceOnUse" x1="${cx + r}" y1="${cy - r}" x2="${cx - r}" y2="${cy + r}"`;
  return `<defs>${lin('l', DAUN.map((c, i) => [i / 2, c]), ' x1="1" y1="0" x2="0" y2="1"')}${lin('m', DAUN.map((c, i) => [i / 2, campur(c, '#FFFFE8', terang)]), muka)}${sd}${sb}${st}${su}${relief('rt', 1.8, 1)}${relief('ru', .8, .7)}
<clipPath id="d${id}"><path d="${p.d}"/></clipPath>
<filter id="tk${id}" x="-30%" y="-50%" width="160%" height="200%"><feGaussianBlur stdDeviation="7"/></filter><mask id="t${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="300" height="300"><rect width="300" height="300" fill="#fff"/><ellipse cx="${cx}" cy="${cy + 6}" rx="84" ry="36" fill="#000" fill-opacity=".85" filter="url(#tk${id})"/></mask>
${kel('k1', 40, '#FFF4EC', '#F2A7B0')}${kel('k2', 31, '#FFFAF2', '#F7C3C4')}${kel('k3', 21, '#FFE9B0', '#FFFDF4')}${lin('e', [[0, '#FFE08A'], [.48, '#FFC24A'], [1, '#F59B3D']], ' x1="1" y1="0" x2="0" y2="1"')}</defs>
<g transform="translate(30 16) scale(.86)">${bd}<path d="${p.d}" fill="url(#l${id})"/>
<g clip-path="url(#d${id})"><g${tulisan ? ` mask="url(#t${id})"` : ''}>${bu}<g filter="url(#ru${id})">${garis(`url(#m${id})`)}</g></g>
${tulisan ? `${bt}<g filter="url(#rt${id})">${teks(`url(#m${id})`)}</g>` : ''}</g>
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
