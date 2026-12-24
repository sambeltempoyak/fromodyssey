// Uji berkas air terjun di belakang aplikasi: node tests/latar.test.mjs
// js/latar.js melepas tekstur besarnya selama halaman lain terbuka dan memasangnya lagi sebelum kembali. Daftarnya harus sama persis dengan yang dimuat
// Dunia.muat() (js/mata-jitu/dunia.js): kalau tidak, air terjunnya pulang dengan bagian yang hitam.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
const baca = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), dunia = baca('js/mata-jitu/dunia.js'), latar = baca('js/latar.js');

const muat = dunia.match(/daftar = (\[\[.*?\]\]); if \(this\.hutan\) daftar\.push\((\[.*?\])\)/); assert.ok(muat, 'daftar tekstur di Dunia.muat() tidak ditemukan');
const mip = dunia.match(/this\.X\[daftar\[i\]\[0\]\] = await this\.kirim\(im\[i\], \{ mip: (.*?) \}\)/); assert.ok(mip, 'cara mengirim tekstur di Dunia.muat() berubah: samakan pulih() di js/latar.js');
const kulit = latar.match(/const KULIT = (d => \{.*\});\n/); assert.ok(kulit, 'KULIT di js/latar.js tidak ditemukan');
for (const kecil of [false, true]) {
  const k = kecil ? '-1k' : '-2k', daftar = [...new Function('k', 'return ' + muat[1])(k), new Function('return ' + muat[2])()], pakai = new Function('i', 'return ' + mip[1]);
  assert.deepEqual(Object.entries(new Function('return ' + kulit[1])()({ kecil, hutan: true })).map(([n, [f, m]]) => [n, f, m]), daftar.map(([n, f], i) => [n, f, pakai(i)]));
  for (const [, f] of daftar) assert.ok(existsSync(new URL('../assets/mata-jitu/' + f, import.meta.url)), f);
}
// semua yang ada di daftar itu memang dilepas, dan tidak ada yang menggambar selama teksturnya belum kembali
const lepas = latar.match(/for \(const n of (\[[^\]]*\])\) if \(d\.X\[n\]\)/); assert.ok(lepas); assert.deepEqual(new Function('return ' + lepas[1])().sort(), ['air', 'atas', 'daun', 'hutan', 'kaki', 'tanah']);
assert.match(latar, /putar\(now\) \{\s*this\.raf = 0; const d = this\.dunia; if \(!d \|\| !d\.siap/); assert.match(dunia, /if \(!this\.siap\) return;/);
console.log('latar: ok');
