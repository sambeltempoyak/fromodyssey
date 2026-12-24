// node tests/templat.test.mjs : satu templat gradien untuk seluruh aplikasi (aturan tetap Ejak, 24 Des 2026; docs/SPEC.md, "Templat gradien").
// Empat tingkat di css/theme.css: emas (ditekan dulu), toska (kamu di sini / ke mana), dalam (tulisan di atas gambar), kertas (yang dibaca).
// Uji ini gagal kalau ada gradien UI baru di luar templat. Gambar (langit, kayu, bayangan, topeng, kertas bergaris) boleh, asal terdaftar di GAMBAR beserta alasannya.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const AKAR = join(dirname(fileURLToPath(import.meta.url)), '..'), baca = f => readFileSync(join(AKAR, f), 'utf8');
let gagal = 0, lulus = 0; const uji = (ok, kata) => { if (ok) lulus++; else { gagal++; console.log('GAGAL', kata); } };

// 1. keempat tingkatnya sendiri: satu sudut, warna yang sudah disetujui
const tema = baca('css/theme.css').replace(/\/\*[\s\S]*?\*\//g, '');
const TEMPLAT = {
  '--g-emas': 'linear-gradient(135deg,#FFE08A,#FFC24A 48%,#F59B3D)',
  '--g-toska': 'linear-gradient(135deg,#0F5A4B,#146B66 50%,#1C7E7B)',
  '--g-dalam': 'linear-gradient(135deg,#0A2E2E,#0F4744 60%,#17605A)',
  '--g-kertas': 'linear-gradient(135deg,var(--kertas-a),var(--kertas-b))',
};
for (const [n, g] of Object.entries(TEMPLAT)) { const semua = [...tema.matchAll(new RegExp(n + ':([^;]+);', 'g'))].map(m => m[1].trim()); uji(semua.length > 0 && semua.every(v => v === g), `${n} di css/theme.css berubah: ${semua.join(' | ')}`); }
for (const [n, w] of Object.entries({ '--kertas-a': '#FFFEF8', '--kertas-b': '#F5F0DC' })) uji(tema.includes(`${n}:${w}`), `${n} siang bukan ${w}`);

// 2. gradien lain hanya boleh untuk gambar. [berkas, potongan pemilihnya, alasannya]
const GAMBAR = [
  ['theme.css', ':root', 'templatnya sendiri, dan --terrace: garis-garis sawah'], ['theme.css', 'html[data-theme=dark]', 'kertas malam'],
  ['bingkai.css', ':root', '--sela: kayu polos di belakang papan'], ['bingkai.css', '.langit', 'langit'], ['bingkai.css', '.tp-papan::after', 'tiang kayu'], ['bingkai.css', '.hl-cincin', 'cincin kemajuan level (conic, satu warna)'],
  ['latar.css', 'html.ada-latar', 'cahaya di atas foto air terjun'], ['latar.css', '.ob-log', 'topeng: tepi atas obrolan memudar'], ['latar.css', '#latar.lp-', 'topeng: tepi air terjun saat melompat'],
  ['learn.css', '.note', 'garis buku tulis'], ['learn.css', '.reflect', 'garis buku tulis'], ['pindah.css', '.sd-bayang', 'bayangan'],
  ['pulau.css', '.dn-titik', 'titik setengah terisi dan tanda tambah (tepi tegas, satu warna)'], ['radar.css', '.sh-item::before', 'paku payung'], ['kanvas.css', '.kv-board', 'kertas bertitik'],
  ['scene.css', '.rimba', 'bingkai lukisan'], ['scene.css', '.rm-', 'busa dan kabut di lukisan Rimba'], ['scene.css', '.ngb-stage', 'peredup lukisan'], ['style.css', '.rd-body hr', 'garis sawah'],
  ['asisten.css', '.as-shadow', 'bayangan'], ['asisten.css', '.asisten.stage', 'cahaya panggung perayaan'], ['koleksi.css', '.tanpa-gl', 'papan dan kaca kalau WebGL tidak ada'],
  ['sapaan.css', '', 'sapaan hari istimewa: Ejak minta warnanya mengikuti adegannya'],
];
const rapikan = t => t.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' ')).replace(/url\((?:"[^"]*"|'[^']*'|[^)]*)\)/g, m => 'url(' + ' '.repeat(Math.max(0, m.length - 5)) + ')');
let gradien = 0; const terpakai = new Set();
for (const nama of readdirSync(join(AKAR, 'css')).filter(f => f.endsWith('.css'))) {
  const t = rapikan(baca('css/' + nama));
  for (const m of t.matchAll(/(?:linear|radial|conic)-gradient\(/g)) {
    gradien++; const buka = t.lastIndexOf('{', m.index), awal = Math.max(t.lastIndexOf('}', buka), t.lastIndexOf('{', buka - 1), t.lastIndexOf(';', buka)) + 1, pemilih = t.slice(awal, buka).trim();
    const i = GAMBAR.findIndex(([f, p]) => f === nama && pemilih.includes(p)); if (i >= 0) terpakai.add(i);
    uji(i >= 0, `css/${nama} baris ${t.slice(0, m.index).split('\n').length}: gradien baru di "${pemilih.slice(0, 80)}". Pakai var(--g-emas), var(--g-toska), var(--g-dalam), atau var(--g-kertas).`);
  }
  uji(!/--(?:g-warm|g-deep|g-pool|daun-[ab]|air-[ab]|k[12t])\b/.test(t), `css/${nama} memakai nama gradien lama`);
}
GAMBAR.forEach(([f, p], i) => { if (!terpakai.has(i)) console.log(`catatan: pengecualian "${f} ${p}" tidak dipakai lagi, boleh dihapus`); });

// 3. gradien yang ditulis JavaScript: hanya di berkas yang melukis gambar
const JS_GAMBAR = /^js\/(?:mata-jitu|kaca|sapaan)\/|^js\/(?:langit|kunang|rimba-geo|ruang-koleksi|kawan|asisten|sandung|badan|dunia-data|hidup|peta)\.js$/;
const jalan = d => readdirSync(join(AKAR, d)).flatMap(f => { const p = d + '/' + f; return statSync(join(AKAR, p)).isDirectory() ? jalan(p) : p.endsWith('.js') ? [p] : []; });
for (const f of jalan('js')) { const t = baca(f); if (/(?:linear|radial|conic)-gradient\(|create(?:Linear|Radial|Conic)Gradient/.test(t)) uji(JS_GAMBAR.test(f), `${f}: gradien di JavaScript. Pakai kelas atau var(--g-…).`); uji(!/(?:linear|conic)-gradient\(/.test(t), `${f}: gradien CSS ditulis di JavaScript`); }

// 4. emas sekali per potongan halaman: di satu templat string tidak ada dua tombol .emas yang tampil bersama
for (const f of jalan('js')) for (const m of baca(f).matchAll(/`(?:[^`\\]|\\.)*`/g)) { const n = (m[0].match(/class="btn[^"]*\bemas\b/g) || []).length; uji(n < 2, `${f}: ${n} tombol emas di satu potongan. Emas hanya untuk satu hal yang ditekan dulu.`); }

console.log(`${lulus} lulus, ${gagal} gagal (${gradien} gradien diperiksa)`);
process.exit(gagal ? 1 : 0);
