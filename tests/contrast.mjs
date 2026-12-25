// node tests/contrast.mjs : kontras tulisan dan latarnya di kedua tema (WCAG AA, minimal 4.5). Warnanya dibaca langsung dari css/theme.css dan css/bingkai.css.
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const baca = f => readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const hex = h => { h = h.replace('#', ''); if (h.length === 3) h = [...h].map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255); };
const lum = c => { const [r, g, b] = hex(c).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };

// token kedua tema: siang = semua blok :root, malam = siang ditimpa html[data-theme=dark]
const siang = {}, malam = {}; for (const f of ['css/theme.css', 'css/bingkai.css']) for (const m of baca(f).matchAll(/([^{}]+)\{([^{}]*)\}/g)) { const s = m[1].trim(), ke = /^:root/.test(s) ? siang : s === 'html[data-theme=dark]' ? malam : null; if (ke) for (const d of m[2].split(';')) { const i = d.indexOf(':'); if (d.trim().startsWith('--')) ke[d.slice(0, i).trim()] = d.slice(i + 1).trim(); } }
const T = { siang, malam: { ...siang, ...malam } }, nilai = (t, n) => { let v = n.startsWith('#') ? n : T[t]['--' + n]; for (let i = 0; i < 6 && /var\(/.test(v || ''); i++) v = v.replace(/var\((--[\w-]+)\)/g, (_, k) => T[t][k]); if (!v) throw new Error(`warna ${n} tidak ada`); return v; }, warna = (t, n) => nilai(t, n).match(/#[0-9A-Fa-f]{3,6}\b/g);

let gagal = 0; const uji = (t, tulisan, latar, kata = '') => { const f = warna(t, tulisan)[0]; for (const b of warna(t, latar)) { const r = cr(f, b), ok = r >= 4.5; if (!ok) gagal++; console.log(`${ok ? ' ok ' : 'GAGAL'} ${r.toFixed(2).padStart(5)}  ${t}: ${tulisan} di atas ${latar}${b === nilai(t, latar) ? '' : ' (' + b + ')'}${kata ? '  · ' + kata : ''}`); } };
for (const t of ['siang', 'malam']) {
  // templat gradien: tulisan tiap tingkat, diukur di setiap perhentian gradiennya
  for (const [a, b] of [['emas-teks', 'g-emas'], ['toska-teks', 'g-toska'], ['on-primary', 'g-toska'], ['dalam-teks', 'g-dalam'], ['toska-terang', 'g-dalam'], ['kertas-teks', 'g-kertas'], ['kertas-tautan', 'g-kertas'], ['kertas-redup', 'g-kertas']]) uji(t, a, b);
  for (const a of ['ink', 'head', 'muted', 'link', 'good', 'warn', 'bad']) for (const b of ['lempeng', 'g-kertas']) uji(t, a, b);
  for (const [a, b] of [['ink', 'paper'], ['ink', 'card'], ['muted', 'paper'], ['muted', 'card'], ['link', 'paper'], ['link', 'card'], ['ink', 'dew'], ['muted', 'dew'], ['link', 'dew'], ['ink', 'water'], ['head', 'water'], ['muted', 'water'], ['good', 'good-bg'], ['warn', 'warn-bg'], ['bad', 'bad-bg'], ['tanah', 'card']]) uji(t, a, b);
}
// kayu yang dilukis (scripts/lukis/kayu.mjs): titik paling terang di bawah tulisannya, diukur dari berkas gambarnya
for (const [a, b, k] of [['kayu-teks', '#8D6441', 'nama di papan'], ['kayu-teks-2', '#8D6441', 'baris kedua di papan']]) uji('siang', a, b, k);
// ruang Koleksi (js/kaca/): titik paling terang di bawah tulisannya (persentil ke-98), diukur dari potret ruangannya di ponsel dan laptop. Kalau dinding atau kayunya diterangkan, ukur lagi
for (const [t, a, b, k] of [['siang', 'dalam-teks', '#5B7160', 'judul Koleksi di dinding'], ['malam', 'dalam-teks', '#335253', 'judul Koleksi di dinding'], ['siang', 'dalam-teks', '#274139', 'Ruang bibit di papan gelap'], ['siang', 'dalam-teks', '#72523A', 'Akuarium di papannya'], ['siang', '#FBF0D9', '#745136', 'nama buah di bibir meja']]) uji(t, a, b, k);
// rak Koleksi (scripts/lukis/rak.mjs): titik paling terang di bawah tulisannya, diukur dari berkas papannya (assets/dunia/koleksi/rak-*.webp); lalu pil kecil di kartunya
for (const [t, a, b, k] of [['siang', '#FBF0D9', '#765439', 'nama di bibir rak'], ['siang', '#E2D2B8', '#765439', 'yang belum terbuka'], ['siang', 'dalam-teks', '#335549', 'judul di dinding rak'], ['malam', '#FBF0D9', '#554335', 'nama di bibir rak'], ['malam', '#E2D2B8', '#554335', 'yang belum terbuka'], ['malam', 'dalam-teks', '#1B3432', 'judul di dinding rak'], ['siang', 'kertas-teks', 'kertas-garis', 'status IUCN di kartu'], ['malam', 'kertas-teks', 'kertas-garis', 'status IUCN di kartu']]) uji(t, a, b, k);
console.log(gagal ? `${gagal} pasangan kurang dari 4.5` : 'semua pasangan 4.5 atau lebih'); process.exit(gagal ? 1 : 0);
