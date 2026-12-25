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

/** Bunga dilihat dari atas: tiga lingkar kelopak (merah muda ke krem), tengahnya emas. */
function bunga(x, y, k, id, putar = 12) {
  const kelopak = (p, w) => `M0 0C${w} ${f(-p * .35)} ${f(w * .8)} ${f(-p * .8)} 0 ${-p}C${f(-w * .8)} ${f(-p * .8)} ${-w} ${f(-p * .35)} 0 0Z`;
  const lingkar = (n, p, w, geser, isi) => Array.from({ length: n }, (_, i) => `<path d="${kelopak(p, w)}" transform="rotate(${f(geser + i * 360 / n)})" fill="${isi}" stroke="#D98A8E" stroke-opacity=".35" stroke-width=".6"/>`).join('');
  return `<g transform="translate(${x} ${y}) scale(${k}) rotate(${putar})"><g transform="translate(-6 6)" opacity=".5" filter="url(#bk${id})">${Array.from({ length: 9 }, (_, i) => `<path d="${kelopak(40, 12)}" transform="rotate(${i * 40})" fill="#0A3432"/>`).join('')}</g>
${lingkar(9, 40, 12, 0, `url(#k1${id})`)}${lingkar(9, 31, 10.5, 20, `url(#k2${id})`)}${lingkar(7, 21, 8, 8, `url(#k3${id})`)}
<circle r="8.5" fill="url(#e${id})"/><g fill="#B8690F">${Array.from({ length: 8 }, (_, i) => `<circle r="1.1" cx="${f(5 * Math.cos(i * .785))}" cy="${f(5 * Math.sin(i * .785))}"/>`).join('')}</g></g>`;
}

/**
 * Logonya, di kotak 256 x 256. tulisan: dengan "from Odyssey" (kalau kecil sekali, daun dan bunganya saja).
 * gelap: di atas latar toska/gelap bayangannya lebih gelap dari latarnya; di atas kertas bayangannya gradasi toska.
 */
export function logo({ id = 'a', tulisan = true, gelap = false } = {}) {
  const cx = 141, cy = 135, p = daun(cx, cy, 100, { arah: -138 }), lin = (n, w, x2 = 1, y2 = 1, lain = '') => `<linearGradient id="${n}${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"${lain}>${w.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;
  const kel = (n, p, a, b) => lin(n, [[0, a], [1, b]], 0, -p, ' gradientUnits="userSpaceOnUse"');
  // bayangan: jatuh ke kiri, hijau tua di dekat daunnya lalu toska, dan makin jauh makin buram (dua belas lapis, tiap lapis lebih jauh dan lebih buram), bukan satu bayangan rata
  const N = 12, warna = gelap ? ['#04181A', '#0A3432'] : ['#0A3432', '#35AE9C'], campur = (a, b, u) => '#' + [1, 3, 5].map(k => Math.round(parseInt(a.slice(k, k + 2), 16) * (1 - u) + parseInt(b.slice(k, k + 2), 16) * u).toString(16).padStart(2, '0')).join('');
  let saring = `<filter id="bk${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.6"/></filter>`, bayang = '';
  for (let i = N - 1; i >= 0; i--) { const u = i / (N - 1); saring += `<filter id="b${i}${id}" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="${f(.3 + 11 * u * u)}"/></filter>`; bayang += `<path d="${p.d}" fill="${campur(warna[0], warna[1], u)}" fill-opacity="${f(.55 - .33 * u)}" filter="url(#b${i}${id})" transform="translate(${f(-6 - 34 * u)} ${f(5 + 11 * u)})"/>`; }
  return `<defs>${lin('l', [[0, '#E4F2B4'], [.5, '#A9D9A0'], [1, '#5DB7A4']])}${saring}
${kel('k1', 40, '#FFF4EC', '#F2A7B0')}${kel('k2', 31, '#FFFAF2', '#F7C3C4')}${kel('k3', 21, '#FFE9B0', '#FFFDF4')}${lin('e', [[0, '#FFE08A'], [.48, '#FFC24A'], [1, '#F59B3D']])}</defs>
<g transform="translate(30 16) scale(.86)">${bayang}<path d="${p.d}" fill="url(#l${id})"/>
<path d="${p.urat}" fill="none" stroke="#FFFEF8" stroke-opacity=".45" stroke-width="1.6" stroke-linecap="round"/>
${tulisan ? `<text x="${cx}" y="${cy - 12}" text-anchor="middle" font-family="Caveat" font-size="38" font-weight="700" fill="#0F5A4B">from</text><text x="${cx}" y="${cy + 36}" text-anchor="middle" font-family="Newsreader" font-size="47" font-weight="600" fill="#0A2E2E" letter-spacing="-.5">Odyssey</text>` : ''}
${bunga(cx + 68, cy - 76, tulisan ? 1 : 1.25, id)}</g>`;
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
