// Pintu dari halaman depan (sejak 1.24).
//   Main   Ngunguk melompat-lompat girang di atas kolam, meloncat ke tepi kiri, lalu halamannya berayun terbuka seperti pintu dengan ia bergelayut di tepinya.
//   Kerja  Cegu menurunkan Ngunguk pelan-pelan dari kepalanya, lalu menarik halamannya turun dari atas dengan sulur, tiga tarikan tenang.
// Sesudah itu masing-masing pulang ke pojoknya: Ngunguk kiri, Cegu kanan (js/asisten.js), dan tetap bisa diseret.
//
// Seperti di js/pindah.js: halamannya sendiri sudah jadi dan utuh, yang digerakkan hanya transform-nya. Kurangi gerak, "Langsung", atau tanpa boneka = memudar singkat.
//   bukakan('main' | 'kerja', { ulah, latar })   dari tombol pilihan
//   masuk(hash) / keluar(hash) → { jalan(), selesai() }   dipanggil js/app.js di antara dua halaman
import { badan, panggung, pojok, sapa, potret, tr, kulit, caraPindah } from './pindah.js';
import { kurangiGerak, tepiLayar } from './badan.js';
import { SISI, sisiDari, tempat } from './ruang.js';

const hp = () => matchMedia('(max-width: 820px)').matches;
const jepit = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), halus = u => u * u * (3 - 2 * u), antara = (u, a, b) => jepit((u - a) / (b - a)), campur = (a, b, u) => a + (b - a) * u;
const TINGGI = { ngunguk: .95, cegu: .90 };                      // tinggi badan dibagi lebar kanvasnya di PlushView; dipakai supaya ukurannya sama dengan di dalam adegan
let kini = null;

const tunggu = ms => new Promise(r => setTimeout(r, ms));
const usai = (a, ms) => Promise.race([a.finished.catch(() => {}), tunggu(ms + 500)]);
/** Gerakkan boneka di panggung: f(u) → { x, y, s, r, sx, sy }. */
function gerak(p, w, ms, f) {
  const a = p.aktor[w], N = Math.max(6, Math.round(ms / 25)), F = Array.from({ length: N + 1 }, (_, i) => f(i / N)), o = { duration: ms, fill: 'both', easing: 'linear' };
  kini.anim.push(a.b.animate(F.map(k => ({ transform: tr(k) })), o), a.k.animate(F.map(k => ({ transform: kulit(k) })), o)); kini.letak[w] = F[N]; return usai(kini.anim[kini.anim.length - 1], ms);
}
const gerakEl = (el, F, ms, o = {}) => { const a = el.animate(F, { duration: ms, fill: 'both', easing: 'linear', ...o }); kini.anim.push(a); return usai(a, ms); };
/** Satu lompatan melengkung dari letak terakhir. */
function lompat(p, w, ke, ms, { tinggi, putar = 0, remas = .2 } = {}) {
  const a = { r: 0, s: 1, ...kini.letak[w] }, c = kini.c, t = tinggi ?? c * .6;
  return gerak(p, w, ms, u => { const j = jepit(u / .9), e = antara(u, .9, 1), g = Math.sin(Math.PI * e); return { x: campur(a.x, ke.x, j), y: campur(a.y, ke.y, j) - 4 * t * j * (1 - j), s: campur(a.s, ke.s ?? a.s, j), r: putar * 2 * Math.PI * halus(j) + (ke.x - a.x) / c * .12 * Math.sin(Math.PI * j), sx: 1 - .07 * Math.sin(Math.PI * j) + remas * g, sy: 1 + .09 * Math.sin(Math.PI * j) - remas * g }; });
}

/* ---------- anggota badan ---------- */
const tangan = (p, k, g = 0) => { p.arm_L.rz = -k - g; p.arm_R.rz = k + g; };
const POSE = {
  girang: (p, t) => { tangan(p, 2.0, Math.sin(t * 22) * .4); p.leg_L.rx = -.5 + Math.sin(t * 15) * .4; p.leg_R.rx = -.5 - Math.sin(t * 15) * .4; },
  gelayut: (p, t) => { tangan(p, 2.5); p.leg_L.rx = -.6 + Math.sin(t * 8) * .4; p.leg_R.rx = -.6 - Math.sin(t * 8) * .4; },
  digendong: (p, t) => { tangan(p, .9, Math.sin(t * 5) * .1); p.leg_L.rx = p.leg_R.rx = -.7; },
  menggendong: p => { tangan(p, 1.35); },
  tarik: (p, t) => { p.arm_L.rz = -1.5 - Math.sin(t * 7.2) * .45; p.arm_R.rz = 1.5 - Math.sin(t * 7.2) * .45; p.ear_L.rz = (p.ear_L.rz || 0) + .12; p.ear_R.rz = (p.ear_R.rz || 0) - .12; },
};
const pakai = (w, n) => { if (kini && kini.ikut[w]) kini.ikut[w].pose = (p, t) => { const f = POSE[n]; if (f) f(p, t); }; };

/* ---------- berangkat dari halaman depan ---------- */
export async function bukakan(sisi, { ulah, latar }) {
  const ke = '#/' + SISI.find(s => s.id === sisi).ke; if (kini) return;
  const p = !kurangiGerak() && caraPindah() !== 'langsung' && ulah ? panggung() : null;
  if (!p) { location.hash = ke; return; }
  await ulah.kumpul();
  const me = kini = { sisi, ke, p, anim: [], letak: {}, ikut: {}, ulah, latar, c: hp() ? jepit(innerWidth * .4, 130, 168) : 210 }; document.body.classList.add('sedang-pindah');
  const awal = w => { const q = ulah.diLayar(w); return { x: q.x, y: q.y, s: q.tinggi / TINGGI[w] / me.c, r: 0 }; };
  const naik = ws => { for (const w of ws) { me.letak[w] = awal(w); me.ikut[w] = { w: me.c, hadap: 0 }; ulah.sembunyi.add(w); } p.nyalakan(me.ikut); for (const w of ws) { const a = p.aktor[w]; a.b.style.transform = tr(me.letak[w]); a.k.style.transform = ''; } };
  try {
    if (sisi === 'main') {
      naik(['ngunguk']); pakai('ngunguk', 'girang'); ulah.R.cegu.setState('happy'); const s0 = me.letak.ngunguk.s, k = me.c * badan('ngunguk'), loncat = async (nama, ms, o) => { const q = ulah.titik(nama); await lompat(p, 'ngunguk', { x: jepit(q.x, me.c * .3, innerWidth - me.c * .3), y: q.y, s: s0 * (nama === 'rakit' ? 1 : 1.12) }, ms, o); if (me.mati) throw 0; ulah.cebur(nama, 1); };
      await loncat('depanKiri', 400, { tinggi: me.c * .5 }); await loncat('depanKanan', 460, { tinggi: me.c * .85, putar: 1 }); await loncat('rakit', 380, { tinggi: me.c * .5 }); if (kini !== me) return;
      const L = tepiKiri(), a = me.letak.ngunguk; await gerak(p, 'ngunguk', 150, u => ({ ...a, sx: 1 + .16 * Math.sin(Math.PI * u * .5), sy: 1 - .2 * Math.sin(Math.PI * u * .5) }));
      me.engsel = { x: L + k * .22, y: innerHeight * .56 }; await lompat(p, 'ngunguk', { ...me.engsel, s: badan('ngunguk') }, 480, { tinggi: me.c * .7, remas: .05 }); pakai('ngunguk', 'gelayut');
    } else {
      naik(['cegu', 'ngunguk']); pakai('cegu', 'menggendong'); pakai('ngunguk', 'digendong'); const n = { ...me.letak.ngunguk }, c = { ...me.letak.cegu }, sisiX = c.x + me.c * c.s * .82, muat = sisiX + me.c * .3 < innerWidth ? sisiX : c.x - me.c * c.s * .82, arah = Math.sign(muat - c.x);
      gerak(p, 'cegu', 1150, u => ({ ...c, r: arah * .13 * Math.sin(Math.PI * jepit(u * 1.05)), sy: 1 - .04 * Math.sin(Math.PI * u), sx: 1 + .03 * Math.sin(Math.PI * u) }));
      await gerak(p, 'ngunguk', 1150, u => { const g = halus(antara(u, .08, .92)), e = Math.sin(Math.PI * antara(u, .92, 1)); return { x: campur(n.x, muat, halus(antara(u, .05, .62))), y: campur(n.y, c.y, g * g) - me.c * .07 * Math.sin(Math.PI * jepit(u * 1.6)), s: n.s, r: arah * .10 * Math.sin(Math.PI * g), sx: 1 + .08 * e, sy: 1 - .09 * e }; });
      if (kini !== me) return; ulah.cebur('rakit', .4); pakai('cegu', ''); pakai('ngunguk', ''); p.aktor.cegu.rig.fidget('nod'); await tunggu(420);
    }
    if (kini !== me) return; me.siap = true; location.hash = ke;
  } catch (e) { if (me.mati) return; console.warn('pintu', e); batal(me);      // sudah pindah ke halaman lain di tengah adegan: jangan ditarik balik
    location.hash = ke; }
}
const tepiKiri = () => 0;                                         // sejak 1.29 halamannya selebar layar

/** Halaman tujuan sudah tergambar di bawah: kembalikan { jalan } yang membukanya. */
export function masuk(hash) {
  const me = kini, cocok = me && me.siap && me.ke === '#/' + hash; if (cocok) document.body.classList.add('pindah-ngunguk', 'pindah-cegu');      // pojoknya kosong sampai mereka tiba
  if (cocok) return { jalan: () => (me.sisi === 'main' ? ayunkan(me) : turunkan(me)).catch(e => { console.warn('pintu', e); }).finally(() => batal(me)), selesai: () => batal(me) };
  if (me) batal(me); return { jalan() { if (!kurangiGerak() && !document.hidden) document.getElementById('app').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' }); }, selesai() {} };
}
/** Kembali ke air terjun: halamannya mengayun tertutup (Main) atau terangkat (Kerja), dan mereka sudah bermain di belakangnya. */
export function keluar(hash) {
  if (kini) batal(kini); if (kurangiGerak() || caraPindah() === 'langsung' || document.hidden || document.body.classList.contains('reading')) return null; const q = potret(); if (!q) return null; const s = sisiDari(tempat(hash).page), { lama } = q;
  return { selesai: () => lama.remove(), jalan() {
    document.body.append(lama); lama.addEventListener('pointerdown', () => lama.remove()); const main = s && s.id === 'main'; if (main) lama.style.transformOrigin = '0 50%';
    const F = main ? Array.from({ length: 19 }, (_, i) => ({ transform: `perspective(1500px) rotateY(${(88 * halus(i / 18)).toFixed(2)}deg)` })) : Array.from({ length: 19 }, (_, i) => ({ transform: `translateY(${(-104 * halus(i / 18)).toFixed(2)}%)` }));
    usai(lama.animate(F, { duration: 560, fill: 'both', easing: 'linear' }), 560).then(() => lama.remove());
  } };
}

/* ---------- Main: halaman berayun dari kiri ---------- */
const PER = 1500;
async function ayunkan(me) {
  const { p } = me, s = badan('ngunguk') * 1.1, c = me.c * s, app = document.getElementById('app'), r = app.getBoundingClientRect(), H = innerHeight, W = r.width, L = r.left, tua = H / 2, ms = 1050; app.classList.add('pt-lembar', 'pt-ayun'); menu(ms);
  app.style.transformOrigin = `0 ${tua}px`; const N = 42, sudut = u => { if (u < .72) return 89 * (1 - (u / .72) ** 2.1); const v = (u - .72) / .28; return 7 * Math.sin(Math.PI * v) * (1 - v * .4); };
  const F = Array.from({ length: N + 1 }, (_, i) => sudut(i / N)); gerakEl(app, F.map(d => ({ transform: `perspective(${PER}px) rotateY(${d.toFixed(2)}deg)` })), ms);
  const a = { ...me.letak.ngunguk }; await gerak(p, 'ngunguk', ms, u => { const th = sudut(u) * Math.PI / 180, k = PER / (PER + W * Math.sin(th)), g = halus(antara(u, 0, .16)); return { x: campur(a.x, L + W * Math.cos(th) * k - c * .20, g), y: campur(a.y, tua + H * .06 * k + c * .3, g), s: campur(a.s, s, g), r: .32 * Math.sin(Math.PI * antara(u, .1, .72)) - .30 * Math.sin(Math.PI * antara(u, .72, 1)) }; });
  if (kini !== me) return; app.classList.remove('pt-lembar', 'pt-ayun'); pakai('ngunguk', 'girang'); datangkan('cegu'); await pulang(me, 'ngunguk', 620);
}
/* ---------- Kerja: halaman ditarik dari atas ---------- */
async function turunkan(me) {
  const { p, c } = me, app = document.getElementById('app'), H = innerHeight, a = { ...me.letak.cegu }, n = { ...me.letak.ngunguk }, pegang = a.y - c * a.s * .98, ms = 2050; app.classList.add('pt-lembar', 'pt-turun'); menu(ms);
  const sl = p.sulur; sl.classList.add('ada'); Object.assign(sl.style, { left: a.x + 'px', top: 0, height: Math.max(40, pegang + c * .12) + 'px', zIndex: 0 });
  // tiga tarikan, tiap tarikan melambat di ujungnya; yang terakhir mendarat dengan sedikit pantulan
  const TAHAP = [0, .30, .64, 1], tarikan = u => { const v = jepit((u - .14) / .74) * 3, i = Math.min(2, Math.floor(v)), f = v - i; return campur(TAHAP[i], TAHAP[i + 1], 1 - (1 - jepit(f / .8)) ** 2.2); }, mendarat = u => { const v = antara(u, .88, 1); return v ? Math.sin(Math.PI * v) * (1 - v) * 9 : 0; };
  const N = 82, U = Array.from({ length: N + 1 }, (_, i) => i / N), bawah = u => H * tarikan(u); gerakEl(app, U.map(u => ({ transform: `translateY(${(bawah(u) - H * 1.0 - mendarat(u)).toFixed(1)}px)` })), ms);
  gerakEl(sl, U.map(u => ({ transform: `translate(-50%,${(-(1 - halus(antara(u, 0, .13))) * pegang * 1.1).toFixed(1)}px)`, clipPath: `inset(${Math.max(0, bawah(u)).toFixed(1)}px 0 0 0)`, opacity: bawah(u) > pegang ? 0 : 1 })), ms);
  setTimeout(() => { if (kini === me) pakai('cegu', 'tarik'); }, 230); p.aktor.ngunguk.rig.look(-.4, .9);
  gerak(p, 'ngunguk', ms, u => ({ ...n, sy: 1 + .03 * Math.sin(u * 30) * (u < .9 ? 1 : 0) }));
  await gerak(p, 'cegu', ms, u => { const v = jepit((u - .14) / .74) * 3, f = v % 1, t = u > .14 && u < .88 ? Math.sin(Math.PI * jepit(f / .8)) : 0; return { ...a, sy: 1 + .05 * Math.sin(Math.PI * antara(u, .02, .14)) - .07 * t, sx: 1 + .05 * t }; });
  if (kini !== me) return; sl.classList.remove('ada'); app.classList.remove('pt-lembar', 'pt-turun'); pakai('cegu', ''); p.aktor.cegu.rig.fidget('slowblink'); p.aktor.ngunguk.rig.fidget('cheer'); await tunggu(160); if (kini !== me) return;
  await Promise.all([pulang(me, 'cegu', 560), tunggu(140).then(() => kini === me && pulang(me, 'ngunguk', 520))]);
}

/** Dok naik dari bawah dan benda kecil di atas turun, bersama halamannya. */
function menu(ms) {
  const o = { easing: 'cubic-bezier(.2,.8,.3,1)' }, atas = document.getElementById('hud'), bawah = document.getElementById('tabbar');
  if (atas) gerakEl(atas, [{ transform: 'translateY(-140%)' }, { transform: 'none' }], ms * .5, { ...o, delay: ms * .5 }); if (bawah) gerakEl(bawah, [{ transform: 'translateY(170%)' }, { transform: 'none' }], ms * .5, { ...o, delay: ms * .45 });
}
/** Melompat ke pojoknya sendiri; kalau pojoknya sedang kosong (disembunyikan atau belum dimuat), keluar lewat tepi layar. */
async function pulang(me, w, ms) {
  const { p, c } = me, ke = pojok(w), kiri = w === 'ngunguk'; await lompat(p, w, ke ? { x: ke.x, y: ke.y - ke.w * .04, s: ke.w / c } : { x: kiri ? tepiKiri() - c : innerWidth + c, y: tepiLayar().bottom, s: .6 }, ms, { tinggi: c * .45 });
  if (kini !== me) return; document.body.classList.remove('pindah-' + w); p.aktor[w].b.classList.remove('ada'); if (ke) sapa(w, b => b.remas(.7));
}
/** Yang tidak ikut mengantar datang sendiri dari tepi layarnya. */
function datangkan(w) { document.body.classList.remove('pindah-' + w); sapa(w, b => { const W = document.documentElement.clientWidth; b.taruh(b.x > W / 2 ? W + b.w : -b.w, b.y); b.pulang({ cara: 'lompat', ms: 520 }); }); }

function batal(me) {
  if (!me || me.mati) return; me.mati = true; if (kini === me) kini = null; const app = document.getElementById('app'); me.anim.forEach(a => a.cancel()); app.style.transformOrigin = ''; app.classList.remove('pt-lembar', 'pt-ayun', 'pt-turun');
  me.p.sulur.classList.remove('ada'); me.p.sulur.removeAttribute('style'); for (const w in me.p.aktor) { const a = me.p.aktor[w]; a.b.style.transform = ''; } me.p.padam(); document.body.classList.remove('sedang-pindah', 'pindah-ngunguk', 'pindah-cegu');
}
