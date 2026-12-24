// Alat bersama untuk membuat gambar lukis (scripts/lukis/*.mjs): SVG dari seni.mjs digambar Chromium ke kanvas, lalu disimpan sebagai webp.
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
export const AKAR = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const { chromium } = createRequire(import.meta.url)('playwright');

/** Buka satu halaman kosong; kerja(page) dipanggil dengannya. */
export async function studio(kerja) { const b = await chromium.launch(); try { const p = await b.newPage(); p.on('pageerror', e => console.log('galat', e.message)); await p.goto('about:blank'); return await kerja(p); } finally { await b.close(); } }

/** Satu gambar: w x h px. isi = [{ svg, x, y, w, h }] (svg utuh, digambar di kotak itu). → berkas webp */
export async function simpan(p, ke, w, h, isi, { mutu = .92, latar = '' } = {}) {
  const b64 = await p.evaluate(async ({ w, h, isi, mutu, latar }) => {
    const k = document.createElement('canvas'); k.width = w; k.height = h; const c = k.getContext('2d'); if (latar) { c.fillStyle = latar; c.fillRect(0, 0, w, h); }
    for (const q of isi) { const i = new Image(); i.src = URL.createObjectURL(new Blob([q.svg], { type: 'image/svg+xml' })); await i.decode(); c.drawImage(i, q.x, q.y, q.w, q.h); URL.revokeObjectURL(i.src); }
    const b = await new Promise(r => k.toBlob(r, 'image/webp', mutu)), u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s);
  }, { w, h, isi, mutu, latar });
  const f = join(AKAR, ke); mkdirSync(dirname(f), { recursive: true }); const d = Buffer.from(b64, 'base64'); writeFileSync(f, d); console.log(ke, `${w}x${h}`, (d.length / 1024).toFixed(1) + ' KB'); return d.length;
}
export const svg = (w, h, isi, kotak = `0 0 ${w} ${h}`) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${kotak}">${isi}</svg>`;
