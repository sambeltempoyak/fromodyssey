// Panggung sapaan untuk semua hari selain Natal: lempeng rumput, satu benda di tengah (js/sapaan/benda.js), Cegu datang dari kanan dan Ngunguk dari kiri,
// lalu keduanya mengucapkan. Yang berbeda tiap hari hanya datanya (js/sapaan-data.js): benda, suasana, langit.
//   suasana 'riang' (bawaan): melompat-lompat masuk, kertas warna. 'hening': berjalan pelan, tanpa sorak dan tanpa kertas.
//   langit  'bintang', 'kembangapi', 'hujan': dilukis di kanvas depan.
import { buildGraph } from '../../lib/ngunguk-cegu/geo.js';
import { CHARACTERS, sizeScale } from '../../lib/ngunguk-cegu/characters.js';
import { Bahan, model, warna, campur } from './bahan.js';
import { BENDA } from './benda.js';

const TAU = Math.PI * 2, jepit = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), halus = u => u * u * (3 - 2 * u), antara = (t, a, b) => jepit((t - a) / (b - a));
const membal = u => { const x = u - 1; return u <= 0 ? 0 : u >= 1 ? 1 : 1 + 2.9 * x ** 3 + 1.9 * x ** 2; };
const TEMPAT = [0, 0, -.55], CEGU = [1.22, .28], NGUNGUK = [-1.22, .42];
const acak = n => { let s = n * 9301 + 49297; return () => (s = (s * 9301 + 49297) % 233280) / 233280; };

function tanah(teduh) {
  const b = new Bahan(), rumput = warna('#7DBB55', 1.12), tepi = warna('#A6D66E', 1.1), bumi = warna('#9A6A40'), R = 2.02;
  const gelap = p => { let k = 0; for (const [x, z, r] of teduh) k = Math.max(k, .5 * (1 - halus(jepit((Math.hypot(p[0] - x, (p[2] - z) * 1.05) - r * .45) / (r * .6))))); return 1 - k; };
  b.permukaan((u, v) => { const a = v * TAU, g = 1 + .025 * Math.sin(a * 5 + 1) + .02 * Math.sin(a * 9); if (u < .7) { const r = R * u / .7 * g; return [Math.sin(a) * r, -.03 * (u / .7) ** 6, Math.cos(a) * r * .9]; } const t = (u - .7) / .3, r = R * g * (1 + .03 * Math.sin(t * Math.PI) - .34 * t * t); return [Math.sin(a) * r, -.03 - .50 * t, Math.cos(a) * r * .9]; }, 26, 72,
    (u, v, p) => u < .7 ? campur(rumput, tepi, (u / .7) ** 5).map(x => x * gelap(p)) : campur(tepi, bumi, halus(jepit((u - .72) / .09 + .25 * Math.sin(v * TAU * 17)))), { balik: true });
  return model('tanah', [{ nama: 'tanah', bahan: b }], 1);
}

export function adegan({ rig, tenang = false, singkat = false, mutu = .8, seru = {}, acara = {} }) {
  const N = rig.ngunguk, C = rig.cegu, skala = sizeScale('ngunguk'), hening = acara.suasana === 'hening', [jenis, opsi = {}] = acara.benda || ['kosong'];
  const b = new Bahan(), S = { sinar: [], r: .8 }; (BENDA[jenis] || BENDA.kosong)(b, opsi, S);
  const UCAP = hening ? 2.3 : 1.75, tanda = new Set(), pada = (t, k, w, f) => { if (t >= w && !tanda.has(k)) { tanda.add(k); f(); } }, kertas = [], r = acak(7);
  let t0 = tenang ? 60 : singkat ? UCAP - .5 : 0; for (const x of [N, C]) { x.autoFidget = false; x.setState('idle'); }
  const bintang = Array.from({ length: 46 }, () => [(r() - .5) * 6.4, 1.5 + r() * 3.6, -2.2, r() * TAU, .5 + r()]), tetes = Array.from({ length: 60 }, () => [(r() - .5) * 5.4, r() * 5, (r() - .5) * 2, .8 + r() * .5]);
  const WARNA = ['#FFD257', '#FF8F7A', '#8FE3DC', '#FFF3DC', '#9BD86A'];
  const tabur = () => { for (let i = 0; i < 60; i++) { const a = Math.random() * TAU, l = .5 + Math.random() * 1.7; kertas.push({ p: [TEMPAT[0] + (Math.random() - .5) * .9, .5, TEMPAT[2] + .3], v: [Math.sin(a) * l * .8, 3.4 + Math.random() * 2.6, Math.cos(a) * l * .5 + .3], w: WARNA[i % 5], u: 0, f: 5 + Math.random() * 9, g: Math.random() * TAU, b: .035 + Math.random() * .035 }); } };
  return {
    aktor: [['tanah', tanah([[TEMPAT[0], TEMPAT[2], S.r * 1.3 * (opsi.s || 1)], [CEGU[0], CEGU[1], .78], [NGUNGUK[0], NGUNGUK[1], .5]]), 1], ['benda', model('benda', [{ nama: 'benda', bahan: b }], 2.4), 1], ['cegu', buildGraph(CHARACTERS.cegu, { quality: mutu }), 1], ['ngunguk', buildGraph(CHARACTERS.ngunguk, { quality: mutu }), skala]],
    bingkai: { tegak: { w: 3.85, h: 4.2, cy: 1.42 }, lebar: { w: 3.85, h: 5.7, cy: .96 } }, pitch: .17, ucapPada: tenang ? 0 : UCAP - t0, usai: tenang ? 5 : UCAP - t0 + 4.4, kepala: { ngunguk: [NGUNGUK[0], 0, NGUNGUK[1]], cegu: [CEGU[0], 0, CEGU[1]] }, dasar: [0, -.5, 1.6],
    maju(t, dt) {
      t += t0; const P = {}, L = {}, e = membal(antara(t, .1, .75)) * (opsi.s || 1);
      P.benda = { benda: { sx: .001 + e, sy: .001 + e, sz: .001 + e, rz: Math.sin(t * .9) * (hening ? .006 : .014), py: S.melayang ? Math.sin(t * 1.3) * .05 : 0 } }; L.benda = { x: TEMPAT[0], z: TEMPAT[2] };
      const lama = hening ? 1.5 : .9, masuk = (u, n) => hening ? Math.abs(Math.sin(u * Math.PI * 4)) * .035 : Math.abs(Math.sin(u * Math.PI * n)) * .24 * (1 - u * .4);
      const cu = antara(t, .3, .3 + lama), nu = antara(t, .5, .5 + lama), ke = halus(antara(t, UCAP - .3, UCAP + .2));
      L.cegu = { x: CEGU[0] + (1 - halus(cu)) * 2.7, z: CEGU[1], py: cu < 1 ? masuk(cu, 3) : 0, ry: -.5 + .34 * ke, rz: cu < 1 && !hening ? -.07 * Math.cos(cu * Math.PI * 6) : 0 };
      L.ngunguk = { x: NGUNGUK[0] - (1 - halus(nu)) * 2.7, z: NGUNGUK[1], py: nu < 1 ? masuk(nu, 4) * 1.2 : 0, ry: .5 - .34 * ke, rz: nu < 1 && !hening ? .08 * Math.cos(nu * Math.PI * 8) : 0 };
      pada(t, 'lihat', .9, () => { C.look(-.8, .1); N.look(.8, .25); }); pada(t, 'senang', UCAP - .1, () => { N.look(.25, 0); C.look(-.25, 0); });
      pada(t, 'tabur', UCAP, () => { if (!tenang && !hening && acara.langit !== 'bintang') tabur(); });
      N.update(dt); C.update(dt); P.ngunguk = N.pose; P.cegu = C.pose;
      for (const k of kertas) { k.u += dt; k.v[1] -= 5.2 * dt; const q = Math.exp(-dt * 1.3); k.v[0] *= q; k.v[2] *= q; k.v[1] = Math.max(k.v[1], -1.15); for (let i = 0; i < 3; i++) k.p[i] += k.v[i] * dt; k.p[0] += Math.sin(k.u * 3 + k.g) * .22 * dt; }
      return { pose: P, letak: L, t };
    },
    hias(g, titik, t) {
      const ada = antara(t, .5, 1.0), W = g.canvas.clientWidth; g.globalCompositeOperation = 'lighter';
      if (acara.langit === 'bintang') for (const [x, y, z, f, s] of bintang) { const q = titik([x, y, z]), n = tenang ? .7 : .45 + .55 * Math.sin(t * 1.4 * s + f) ** 2; sinar(g, q.x, q.y, q.s * .07 * s, '255,244,214', n * .85); }
      if (acara.langit === 'kembangapi' && !tenang) for (let i = 0; i < 3; i++) { const u = ((t * .55 + i * .37) % 1), putaran = Math.floor(t * .55 + i * .37), c = titik([[-1.5, .2, 1.5][i] + Math.sin(putaran * 7.3 + i) * .5, 3.2 + Math.cos(putaran * 3.1 + i) * .45, -1.5]), w = ['255,190,110', '255,140,150', '150,230,235'][(i + putaran) % 3]; if (t < .8) continue; for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, d = c.s * 1.0 * (1 - (1 - u) ** 3); sinar(g, c.x + Math.cos(a) * d, c.y + Math.sin(a) * d + c.s * .3 * u * u, c.s * .09, w, (1 - u) ** 1.5 * .95); } }
      for (const [p, rr, w, kuat] of S.sinar) { const q = titik([p[0] + TEMPAT[0], p[1], p[2] + TEMPAT[2]]); sinar(g, q.x, q.y, q.s * rr * (tenang ? 1 : .94 + .06 * Math.sin(t * 9) * Math.sin(t * 5.3)), w, ada * kuat); }
      g.globalCompositeOperation = 'source-over';
      if (acara.langit === 'hujan') { g.strokeStyle = 'rgba(200,220,235,.42)'; g.lineWidth = 1.4; g.beginPath(); for (const [x, y, z, v] of tetes) { const yy = tenang ? y : ((y - t * 3.2 * v) % 5 + 5) % 5; if (Math.hypot(x - TEMPAT[0], z - TEMPAT[2]) < 1.15 && yy < 1.9) continue; const a = titik([x, yy, z]), c = titik([x + .03, yy + .22, z]); g.moveTo(a.x, a.y); g.lineTo(c.x, c.y); } g.stroke(); }
      for (const c of kertas) { if (c.p[1] < .02) continue; const q = titik(c.p), a = jepit((c.p[1] - .02) / .5); g.save(); g.translate(q.x, q.y); g.rotate(c.g + c.u * c.f * .4); g.scale(1, Math.cos(c.u * c.f)); g.globalAlpha = a; g.fillStyle = c.w; g.fillRect(-c.b * q.s, -c.b * q.s * .62, c.b * 2 * q.s, c.b * 1.24 * q.s); g.restore(); }
    },
    sentuh(w) { if (!hening) (w === 'cegu' ? C : N).poke(.6); },
    ucap(baris) { this.usai += Math.max(0, baris.length - 2) * 1.6; const s = baris.join(' '); N.say(s); C.say(s); if (hening) return; N.setState('happy'); C.setState('happy'); setTimeout(() => { if (!tenang) { N.fidget('cheer'); C.fidget('earflap'); } }, 250); },
    seru: tenang || hening ? [] : [[1.0 - t0, 'kado', seru.ngunguk || ''], [1.3 - t0, 'cegu', seru.cegu || '']].filter(s => s[2]), titikSeru: { kado: [NGUNGUK[0], 1.35, NGUNGUK[1]], cegu: [CEGU[0], 1.95, CEGU[1]] },
  };
}
function sinar(g, x, y, r, w, a) { if (a <= 0 || r <= 0) return; const h = g.createRadialGradient(x, y, 0, x, y, r); h.addColorStop(0, `rgba(${w},${a})`); h.addColorStop(.35, `rgba(${w},${a * .36})`); h.addColorStop(1, `rgba(${w},0)`); g.fillStyle = h; g.fillRect(x - r, y - r, r * 2, r * 2); }
