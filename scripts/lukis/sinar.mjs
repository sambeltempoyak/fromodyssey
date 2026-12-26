// Cahaya yang baru untuk halaman yang bukan kanvas (rak Koleksi, kartu "Pelajaran selesai", kapsul di air terjun): persis cahaya di kedua permainannya,
// dilukis cahaya() dan sinari() di js/mata-jitu/baru.js. Ubah di sana dulu, lalu jalankan ini.
//
//   NODE_PATH=$(npm root -g) node scripts/lukis/sinar.mjs
//
//   assets/koleksi/sinar.webp    yang menunggu ditangkap: terang, dengan sinarnya. Aura di tengahnya 0,6 kali lebar gambarnya
//   assets/koleksi/pendar.webp   yang paling akhir tertangkap: lingkaran lembut saja
// Kecil saja: cahayanya kabur, jadi boleh dibesarkan dua tiga kali.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { studio, AKAR } from './alat.mjs';

const modul = 'data:text/javascript;base64,' + readFileSync(join(AKAR, 'js/mata-jitu/baru.js')).toString('base64');
await studio(async p => {
  for (const [nama, sisi, r, baru] of [['sinar', 216, 66, true], ['pendar', 112, 40, false]]) {
    const b64 = await p.evaluate(async ({ modul, sisi, r, baru }) => {
      const { cahaya, sinari } = await import(modul), k = document.createElement('canvas'); k.width = k.height = sisi; sinari(k.getContext('2d'), cahaya(100), sisi / 2, sisi / 2, r, 0, { baru, diam: true });
      const b = await new Promise(ok => k.toBlob(ok, 'image/webp', .80)), u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (const x of u) s += String.fromCharCode(x); return btoa(s);
    }, { modul, sisi, r, baru });
    const d = Buffer.from(b64, 'base64'), ke = `assets/koleksi/${nama}.webp`; writeFileSync(join(AKAR, ke), d); console.log(ke, `${sisi}x${sisi}`, (d.length / 1024).toFixed(1) + ' KB');
  }
});
