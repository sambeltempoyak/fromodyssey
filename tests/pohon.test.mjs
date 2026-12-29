// Kulit batang pohon Mata Jitu terbagi di dua bagian ('tanah' dan 'daun'). Di titik yang sama keduanya harus berayun sama jauh; kalau tidak, batangnya terbelah waktu bergerak (1.45.1).
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import assert from 'node:assert/strict';
const src = readFileSync(new URL('../js/mata-jitu/dunia.js', import.meta.url), 'utf8'), nama = src.match(/mata-jitu-\d+\.bin/)[0];
const u = gunzipSync(readFileSync(new URL('../assets/mata-jitu/' + nama, import.meta.url))), hl = u.readUInt32LE(0), { parts } = JSON.parse(u.subarray(4, 4 + hl));
const urai = p => {
  let o = 4 + hl + p.off; const delta = k => { const q = new Int32Array(p.nv), r = new Uint32Array(p.nv); for (let b = 0; b < k; b++) for (let i = 0; i < p.nv; i++) r[i] |= u[o++] << (8 * b); let a = 0; for (let i = 0; i < p.nv; i++) q[i] = a += (r[i] >>> 1) ^ -(r[i] & 1); return q; };
  const xyz = [delta(3), delta(3), delta(3)], e = p.extra.map(k => delta(k + 1)); return { n: p.nv, kunci: i => xyz.map(q => q[i]).join(), w: e[2] };
};
const t = urai(parts.find(p => p.name === 'tanah')), d = urai(parts.find(p => p.name === 'daun'));
assert.ok(t.w, "'tanah' punya saluran bobot"); for (const m of [t, d]) assert.ok(m.w.every(v => v >= 0 && v <= 255), 'bobot 0..255');
const peta = new Map(); for (let i = 0; i < t.n; i++) peta.set(t.kunci(i), t.w[i]);
let bertemu = 0, celah = 0; for (let i = 0; i < d.n; i++) { const a = peta.get(d.kunci(i)); if (a === undefined) continue; bertemu++; celah = Math.max(celah, Math.abs((a / 255) ** 2 - (d.w[i] / 255) ** 2) * .0205); }
assert.ok(bertemu > 100, 'kedua bagian bertemu'); assert.ok(celah < .003, 'batang terbelah: celah ' + celah.toFixed(4));
assert.match(src, /padat\('tanah', 'tanah', VP, ay\)/, "'tanah' ikut berayun");
console.log(`pohon: ${bertemu} titik temu, celah terbesar ${celah.toFixed(4)} · lulus`);
