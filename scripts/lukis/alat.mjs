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

/**
 * Satu lembar (atlas) dari beberapa potongan. potongan = [{ n: nama, isi: svg, kotak: [x0, y0, x1, y1] dalam satuan svg, k: px per satuan svg, r: px per satuan adegan, ubin }].
 * Tiap potongan dipangkas ke isinya; yang `ubin` menyambung ke kiri dan kanan, jadi lebarnya utuh dan tepinya disalin dari sisi seberangnya.
 * → { w, h, isi: { nama: [x, y, lebar, tinggi, asal-x, asal-y, px per satuan] } } dalam px; asal = titik (0, 0) svg-nya.
 */
export async function lembar(p, ke, potongan, { mutu = .90, sela = 3 } = {}) {
  const kirim = potongan.map(q => { const [x0, y0, x1, y1] = q.kotak, w = Math.round((x1 - x0) * q.k), h = Math.round((y1 - y0) * q.k); return { n: q.n, w, h, ox: -x0 * q.k, oy: -y0 * q.k, r: q.r, ubin: !!q.ubin, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${x0} ${y0} ${x1 - x0} ${y1 - y0}" preserveAspectRatio="none">${q.isi}</svg>` }; });      // none: ukurannya dibulatkan ke px, dan tepi ruas yang menyambung harus tepat di tepi
  const { b64, peta } = await p.evaluate(async ({ kirim, mutu, sela }) => {
    const G = []; for (const q of kirim) {
      const k = document.createElement('canvas'); k.width = q.w; k.height = q.h; const c = k.getContext('2d', { willReadFrequently: true }), i = new Image(); i.src = URL.createObjectURL(new Blob([q.svg], { type: 'image/svg+xml' })); await i.decode(); c.drawImage(i, 0, 0, q.w, q.h);
      const d = c.getImageData(0, 0, q.w, q.h).data; let a = q.w, b = q.h, e = -1, f = -1; for (let y = 0; y < q.h; y++) for (let x = 0; x < q.w; x++) if (d[(y * q.w + x) * 4 + 3] > 4) { if (x < a) a = x; if (x > e) e = x; if (y < b) b = y; if (y > f) f = y; }
      if (q.ubin) { a = 0; e = q.w - 1; } if (!q.ubin && (a === 0 || b === 0 || e === q.w - 1 || f === q.h - 1)) throw new Error(q.n + ': gambarnya keluar dari kotaknya');
      G.push({ ...q, k, x0: a, y0: b, w: e - a + 1, h: f - b + 1 });
    }
    // garis langit: dari yang tertinggi, di tempat yang puncaknya paling rendah
    const susun = lebar => { let L = [[0, 0, lebar]], T = 0; const O = {}; for (const q of [...G].sort((a, b) => b.h - a.h || b.w - a.w)) { const w = q.w + 2 * sela, h = q.h + 2 * sela; let pilih = null; for (let i = 0; i < L.length; i++) { const x = L[i][0]; if (x + w > lebar) break; let y = 0; for (let j = i; j < L.length && L[j][0] < x + w; j++) y = Math.max(y, L[j][1]); if (!pilih || y < pilih[1]) pilih = [x, y]; }
      const [x, y] = pilih; O[q.n] = [x + sela, y + sela]; T = Math.max(T, y + h); const B = []; for (const [a, b, c] of L) { if (a < x) B.push([a, b, Math.min(c, x - a)]); } B.push([x, y + h, w]); for (const [a, b, c] of L) if (a + c > x + w) { const s = Math.max(a, x + w); B.push([s, b, a + c - s]); } L = B; } return [T, O]; };
    const min = Math.max(...G.map(q => q.w)) + 2 * sela, luas = G.reduce((a, q) => a + (q.w + 2 * sela) * (q.h + 2 * sela), 0); let W = 0, baik = Infinity; for (let l = Math.max(min, Math.ceil(Math.sqrt(luas) * .7 / 4) * 4); l < Math.max(min + 8, Math.sqrt(luas) * 2) && l <= 2048; l += 4) { const t = susun(l)[0]; if (t <= 2048 && t * l < baik) { baik = t * l; W = l; } }
    const [t, O] = susun(W), H = Math.ceil(t / 4) * 4, k = document.createElement('canvas'); k.width = W; k.height = H; const c = k.getContext('2d'), peta = {};
    for (const q of G) { const [x, y] = O[q.n]; c.drawImage(q.k, q.x0, q.y0, q.w, q.h, x, y, q.w, q.h); if (q.ubin) for (let i = 1; i <= sela; i++) { c.drawImage(q.k, q.w - i, q.y0, 1, q.h, x - i, y, 1, q.h); c.drawImage(q.k, i - 1, q.y0, 1, q.h, x + q.w + i - 1, y, 1, q.h); } peta[q.n] = [x, y, q.w, q.h, +(q.ox - q.x0).toFixed(1), +(q.oy - q.y0).toFixed(1), q.r]; }
    const b = await new Promise(r => k.toBlob(r, 'image/webp', mutu)), u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768));
    return { b64: btoa(s), peta: { w: W, h: H, isi: peta } };
  }, { kirim, mutu, sela });
  const f = join(AKAR, ke), d = Buffer.from(b64, 'base64'); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, d); console.log(ke, `${peta.w}x${peta.h}`, (d.length / 1024).toFixed(1) + ' KB'); return peta;
}
