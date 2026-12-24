// Melompat dari pulau ke pulau (sejak 1.33; sebelumnya berkas ini "pintu" halaman depan, 1.24).
//
// Tempatnya berjajar dari kiri ke kanan: Koleksi · Belajar · Mata Jitu · Kerja (LOMPAT di js/ruang.js). Berpindah di antara ketiganya = dunianya bergeser
// ke samping dan Ngunguk & Cegu melompat menyeberang, lalu mendarat di tempat mereka berdiri di pulau tujuan (js/hinggap.js):
//   dari air terjun (kapsul Belajar / Kerja)   mereka beraksi dulu di kolam (Belajar: girang; Kerja: tenang), lalu melompat
//   dari tombol pulau di kiri atas              mereka langsung melompat
//   tiba di air terjun                          mereka melompat keluar lewat atas layar, lalu tercebur dari arah datangnya (js/mata-jitu/ulah.js: datang)
// Langit di belakangnya (js/langit.js) diam di tempat; yang bergeser pulau dan kartu-kartunya. Air terjun (#latar) bergeser dengan tepi yang memudar.
//
// Seperti di js/pindah.js: halaman baru sudah jadi dan utuh, yang digerakkan hanya transform-nya. Kurangi gerak atau "Langsung" = tanpa gerak.
//   bukakan('belajar' | 'koleksi' | 'kerja', { ulah }) dari kapsul di halaman depan (js/depan.js)
//   lompati(dari, ke, { latar, langit })               dipanggil js/app.js di antara dua halaman → { jalan(), selesai(), langit? }
//                                                      undefined = bukan urusan berkas ini: js/pindah.js (foto) yang mengantar
//   dariMana() → -1 | 0 | 1                            untuk js/depan.js: mereka sedang datang ke air terjun dari kiri, tidak sedang melompat, atau dari kanan
import { panggung, pojok, sapa, potret, tr, kulit, caraPindah, akhiri } from './pindah.js';
import { kurangiGerak } from './badan.js';
import { LOMPAT, pulauDari } from './ruang.js';

const hp = () => matchMedia('(max-width: 820px)').matches;
const jepit = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), halus = u => u * u * (3 - 2 * u), antara = (u, a, b) => jepit((u - a) / (b - a)), campur = (a, b, u) => a + (b - a) * u;
const TINGGI = { ngunguk: .95, cegu: .90 };                      // tinggi badan dibagi lebar kanvasnya di PlushView; dipakai supaya ukurannya sama dengan di dalam adegan
const MS = 860, MULUS = 'cubic-bezier(.5,0,.2,1)';               // lama dan irama satu geseran
let kini = null;

const tunggu = ms => new Promise(r => setTimeout(r, ms));
const usai = (a, ms) => Promise.race([a.finished.catch(() => {}), tunggu(ms + 500)]);
const diam = () => kurangiGerak() || caraPindah() === 'langsung' || document.hidden || !Element.prototype.animate;
/** Gerakkan boneka di panggung: f(u) → { x, y, s, r, sx, sy }. x, y = tengah telapak kakinya di layar. */
function gerak(p, w, ms, f) {
  const a = p.aktor[w], N = Math.max(6, Math.round(ms / 25)), F = Array.from({ length: N + 1 }, (_, i) => f(i / N)), o = { duration: ms, fill: 'both', easing: 'linear' };
  kini.anim.push(a.b.animate(F.map(k => ({ transform: tr(k) })), o), a.k.animate(F.map(k => ({ transform: kulit(k) })), o)); kini.letak[w] = F[N]; return usai(kini.anim[kini.anim.length - 1], ms);
}
/** Satu lompatan melengkung dari letak terakhir. */
function lompat(p, w, ke, ms, { tinggi, putar = 0, remas = .2 } = {}) {
  const a = { r: 0, s: 1, ...kini.letak[w] }, c = kini.c, t = tinggi ?? c * .6;
  return gerak(p, w, ms, u => { const j = jepit(u / .9), e = antara(u, .9, 1), g = Math.sin(Math.PI * e); return { x: campur(a.x, ke.x, j), y: campur(a.y, ke.y, j) - 4 * t * j * (1 - j), s: campur(a.s, ke.s ?? a.s, j), r: putar * 2 * Math.PI * halus(j) + (ke.x - a.x) / c * .12 * Math.sin(Math.PI * j), sx: 1 - .07 * Math.sin(Math.PI * j) + remas * g, sy: 1 + .09 * Math.sin(Math.PI * j) - remas * g }; });
}

/* ---------- anggota badan ---------- */
const tangan = (p, k, g = 0) => { p.arm_L.rz = -k - g; p.arm_R.rz = k + g; };
const POSE = {
  girang: (p, t) => { tangan(p, 2.0, Math.sin(t * 22) * .4); p.leg_L.rx = -.5 + Math.sin(t * 15) * .4; p.leg_R.rx = -.5 - Math.sin(t * 15) * .4; },
  digendong: (p, t) => { tangan(p, .9, Math.sin(t * 5) * .1); p.leg_L.rx = p.leg_R.rx = -.7; },
  menggendong: p => { tangan(p, 1.35); },
  melayang: (p, t) => { tangan(p, 1.75, Math.sin(t * 9) * .14); p.ear_L.rz = (p.ear_L.rz || 0) + .22; p.ear_R.rz = (p.ear_R.rz || 0) - .22; },      // Cegu di udara: tangan terentang, telinga tertiup
};
const pakai = (w, n) => { if (kini && kini.ikut[w]) kini.ikut[w].pose = (p, t) => { const f = POSE[n]; if (f) f(p, t); }; };

/* ---------- boneka panggung menggantikan yang asli ---------- */
const baru = (p, o) => ({ p, anim: [], letak: {}, ikut: {}, c: hp() ? jepit(innerWidth * .4, 130, 168) : 210, ...o });
const dariAir = (me, ulah, w) => { const q = ulah && !ulah.sembunyi.has(w) && ulah.diLayar(w); return q ? { x: q.x, y: q.y, s: q.tinggi / TINGGI[w] / me.c, r: 0 } : null; };
const dariPulau = (me, w) => { const q = pojok(w); return q ? { x: q.x, y: q.y - q.w * .04, s: q.w / me.c, r: 0 } : null; };
/** Mereka muncul di panggung tepat di tempat yang asli berdiri: L = { ngunguk: letak, cegu: letak }. */
function naik(me, L) {
  for (const w in L) { me.letak[w] = L[w]; me.ikut[w] = { w: me.c, hadap: 0 }; }
  me.p.nyalakan(me.ikut); for (const w in L) { const a = me.p.aktor[w]; a.b.style.transform = tr(L[w]); a.k.style.transform = ''; }
}
const ulahDepan = () => { const d = document.querySelector('.depan'); return d && d.__depan ? d.__depan.ulah : null; };
/** Ancang-ancang: semuanya merendah sebentar sebelum melompat. */
const jongkok = me => Promise.all(Object.keys(me.ikut).map(w => { const a = { ...me.letak[w] }; return gerak(me.p, w, 150, u => ({ ...a, sx: 1 + .16 * Math.sin(Math.PI * u * .5), sy: 1 - .2 * Math.sin(Math.PI * u * .5) })); }));

/* ---------- berangkat dari air terjun: beraksi dulu, lalu alamatnya diganti ---------- */
export async function bukakan(ke, { ulah }) {
  const hash = '#/' + (ke === 'belajar' ? 'learn' : ke); if (kini) return;
  const p = !diam() && ulah ? panggung() : null;
  if (!p || p.ikut) { location.hash = hash; return; }
  await ulah.kumpul(); if (kini || p.ikut || !document.body.classList.contains('di-depan')) return;
  const me = kini = baru(p, { tujuan: hash, ulah }), L = { cegu: dariAir(me, ulah, 'cegu'), ngunguk: dariAir(me, ulah, 'ngunguk') };
  if (!L.cegu || !L.ngunguk) { kini = null; location.hash = hash; return; }
  document.body.classList.add('sedang-pindah'); ulah.sembunyi.add('cegu'); ulah.sembunyi.add('ngunguk'); naik(me, L);
  try {
    const n = { ...L.ngunguk }, c = { ...L.cegu };
    if (ke !== 'kerja') {      // girang: Ngunguk meloncat turun dari kepala Cegu dan berputar di atas kolam, Cegu melonjak dua kali di rakitnya
      pakai('ngunguk', 'girang'); p.aktor.cegu.rig.fidget('earflap');
      const loncat = async (nama, ms, o) => { const q = ulah.titik(nama); await lompat(p, 'ngunguk', { x: jepit(q.x, me.c * .3, innerWidth - me.c * .3), y: q.y, s: n.s * 1.12 }, ms, o); if (me.mati) throw 0; ulah.cebur(nama, 1); };
      gerak(p, 'cegu', 860, u => { const g = Math.abs(Math.sin(Math.PI * 2 * u)); return { ...c, y: c.y - me.c * c.s * .16 * g, sy: 1 + .07 * g, sx: 1 - .04 * g }; });
      await loncat('depanKiri', 400, { tinggi: me.c * .5 }); await loncat('depanKanan', 460, { tinggi: me.c * .85, putar: 1 });
    } else {                     // tenang: Cegu menurunkan Ngunguk pelan-pelan dari kepalanya, lalu mengangguk
      pakai('cegu', 'menggendong'); pakai('ngunguk', 'digendong'); const sisiX = c.x + me.c * c.s * .82, muat = sisiX + me.c * .3 < innerWidth ? sisiX : c.x - me.c * c.s * .82, arah = Math.sign(muat - c.x);
      gerak(p, 'cegu', 980, u => ({ ...c, r: arah * .13 * Math.sin(Math.PI * jepit(u * 1.05)), sy: 1 - .04 * Math.sin(Math.PI * u), sx: 1 + .03 * Math.sin(Math.PI * u) }));
      await gerak(p, 'ngunguk', 980, u => { const g = halus(antara(u, .08, .92)), e = Math.sin(Math.PI * antara(u, .92, 1)); return { x: campur(n.x, muat, halus(antara(u, .05, .62))), y: campur(n.y, c.y, g * g) - me.c * .07 * Math.sin(Math.PI * jepit(u * 1.6)), s: n.s, r: arah * .10 * Math.sin(Math.PI * g), sx: 1 + .08 * e, sy: 1 - .09 * e }; });
      if (kini !== me) return; ulah.cebur('rakit', .4); pakai('cegu', ''); pakai('ngunguk', ''); p.aktor.cegu.rig.fidget('nod'); await tunggu(200);
    }
    if (kini !== me) return; await jongkok(me);
    if (kini !== me) return; me.siap = true; location.hash = hash;
  } catch (e) { if (me.mati) return; console.warn('pintu', e); batal(me);      // sudah pindah ke halaman lain di tengah adegan: jangan ditarik balik
    location.hash = hash; }
}

/** Untuk js/depan.js: dari sisi mana mereka sedang datang ke air terjun (-1 kiri = dari Belajar, 1 kanan = dari Kerja, 0 = tidak sedang melompat). */
export const dariMana = () => kini && kini.ke === 'depan' && Object.keys(kini.ikut).length ? -kini.arah : 0;

/* ---------- di antara dua halaman ---------- */
/** Panggil SEBELUM halaman lama dihapus (js/app.js). Halaman tujuannya lalu digambar, dan jalan() memulai geserannya. */
export function lompati(dariHash, keHash, alat = {}) {
  const dari = pulauDari(dariHash), ke = pulauDari(keHash), lanjut = kini && kini.siap && kini.tujuan === '#/' + keHash ? kini : null;
  if (kini && kini !== lanjut) batal(kini);
  if (!dari || !ke || dari === ke) {                              // bukan dari pulau ke pulau
    if (lanjut) batal(lanjut);
    if (dari !== 'depan' && ke !== 'depan') return undefined;      // antara dua halaman biasa: js/pindah.js
    akhiri(); return pudar(dari !== 'depan');
  }
  akhiri();
  if (diam()) { if (lanjut) batal(lanjut); return { jalan() {}, selesai() {} }; }
  let p = lanjut ? lanjut.p : null; if (!lanjut) { try { p = panggung(); } catch (_) { p = null; } if (p && p.ikut) p = null; }
  const me = lanjut || baru(p, {}); Object.assign(me, { dari, ke, arah: Math.sign(LOMPAT.indexOf(ke) - LOMPAT.indexOf(dari)), alat }); kini = me;
  if (!lanjut && p) {
    const L = {}, ulah = dari === 'depan' ? ulahDepan() : null;
    for (const w of ['cegu', 'ngunguk']) { const q = dari === 'depan' ? dariAir(me, ulah, w) : dariPulau(me, w); if (q) { L[w] = q; if (ulah) ulah.sembunyi.add(w); } }
    if (Object.keys(L).length) naik(me, L);
  }
  if (dari !== 'depan') { const q = potret({ langit: false }); if (q) { me.lama = q.lama; q.lama.classList.add('pd-lompat'); } }
  document.body.classList.add('pindah-ngunguk', 'pindah-cegu');             // yang asli tidak tampak sampai mereka mendarat
  document.body.classList.add('sedang-pindah');
  return { langit: ke === 'depan', jalan: () => terbang(me).catch(e => { console.warn('pintu', e); }).finally(() => batal(me)), selesai: () => batal(me) };
}

/** Dari atau ke air terjun tanpa melompat (Setelan, Ngobrol, …): memudar singkat. */
function pudar(denganFoto) {
  if (diam()) return { jalan() {}, selesai() {} };
  const q = denganFoto && !document.body.classList.contains('reading') ? potret() : null, lama = q && q.lama, buang = () => { if (lama) lama.remove(); };
  return { selesai: buang, jalan() {
    if (!lama) { document.getElementById('app').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' }); return; }
    document.body.append(lama); lama.addEventListener('pointerdown', buang); usai(lama.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: 'ease-out', fill: 'both' }), 300).then(buang);
  } };
}

/** Tepi air terjun yang menghadap pulau sebelah memudar selama ia bergeser, supaya tidak ada garis tegas di antara dua lukisan cahaya. */
function tabir(me, L, kanan, pergi) {
  const tutup = kanan ? '0% 0%' : '100% 0%', buka = kanan ? '100% 0%' : '0% 0%', k = (v, offset) => ({ maskPosition: v, webkitMaskPosition: v, ...(offset == null ? {} : { offset }) });
  L.classList.add(kanan ? 'lp-kanan' : 'lp-kiri'); me.tabir = L;
  try { me.anim.push(L.animate(pergi ? [k(tutup), k(buka, .3), k(buka)] : [k(buka), k(buka, .7), k(tutup)], { duration: MS, fill: 'both', easing: 'linear' })); } catch (_) {}
}

async function terbang(me) {
  const { dari, ke, arah, p, alat } = me, D = document.documentElement, W = D.clientWidth, jauh = W + Math.max(120, Math.round(W * .22)), app = document.getElementById('app'), L = alat.latar ? alat.latar.el : null;
  kini = me; D.classList.add('lompat-pulau'); if (dari === 'depan' || ke === 'depan') D.classList.add('lompat-air');      // lompat-air: air terjunnya ikut bergeser, di atas langit
  const awalGeser = me.anim.length, o = { duration: MS, fill: 'both', easing: MULUS }, geser = (el, a, b) => { if (el) me.anim.push(el.animate([{ transform: `translateX(${a}px)` }, { transform: `translateX(${b}px)` }], o)); };
  // yang pergi: foto pulau lama (tanpa langit), atau air terjunnya sendiri
  if (me.lama) { document.body.append(me.lama); me.lama.addEventListener('pointerdown', () => batal(me)); geser(me.lama, 0, -arah * jauh); }
  if (dari === 'depan' && L) { geser(L, 0, -arah * jauh); tabir(me, L, arah > 0, true); }
  // yang datang
  if (ke === 'depan') { geser(L, arah * jauh, 0); geser(app.querySelector('.depan'), arah * jauh, 0); if (L) tabir(me, L, arah < 0, false); }
  else {
    geser(app, arah * jauh, 0); const hud = document.getElementById('hud');      // benda kecil di atas turun sesudah pulaunya hampir tiba
    if (dari === 'depan' && hud) me.anim.push(hud.animate([{ transform: 'translateY(-140%)' }, { transform: 'none' }], { duration: MS * .5, delay: MS * .5, fill: 'both', easing: 'cubic-bezier(.2,.8,.3,1)' }));
  }
  // mereka: satu lompatan panjang ke tempat berdirinya di pulau tujuan; ke air terjun: keluar lewat atas, lalu tercebur (ulah.datang)
  const tugas = Object.keys(me.ikut).map(async w => {
    const a = me.letak[w], c = me.c, q = ke === 'depan' ? null : pojok(w), adik = w === 'ngunguk';
    const tuju = q ? { x: q.x, y: q.y - q.w * .04, s: q.w / c } : ke === 'depan' ? { x: a.x + arah * W * .1, y: -c * a.s * 1.25, s: a.s } : { x: arah > 0 ? W + c : -c, y: a.y, s: a.s };
    const tinggi = q ? jepit(Math.max(innerHeight * .3, Math.abs(tuju.y - a.y) * .5 + c * .4), 60, Math.max(60, (a.y + tuju.y) / 2 - c * .45)) : c * .3;
    if (adik) await tunggu(90); if (kini !== me) return;
    pakai(w, adik ? 'girang' : 'melayang'); await lompat(p, w, tuju, q ? MS + 30 : ke === 'depan' ? 520 : MS, { tinggi, putar: adik && q ? arah : 0, remas: q ? .2 : 0 });
    if (kini !== me) return; p.aktor[w].b.classList.remove('ada'); document.body.classList.remove('pindah-' + w); if (q) sapa(w, b => b.remas(.7));
  });
  await Promise.all([me.anim[awalGeser] ? usai(me.anim[awalGeser], MS) : tunggu(MS), ...tugas]); if (kini !== me) return; me.tuntas = true;
  // yang tidak diantar boneka panggung melompat masuk sendiri dari atas, sesudah pulaunya tiba
  if (ke !== 'depan') for (const w of ['cegu', 'ngunguk']) if (!me.ikut[w]) { document.body.classList.remove('pindah-' + w); sapa(w, b => { b.taruh(b.x - arah * b.w, -b.w * 1.3); b.pulang({ cara: 'lompat', ms: 520 }); }); }
}

function batal(me) {
  if (!me || me.mati) return; me.mati = true; if (kini === me) kini = null;
  if (me.lama) me.lama.remove(); me.anim.forEach(a => a.cancel()); if (me.tabir) me.tabir.classList.remove('lp-kiri', 'lp-kanan');
  if (me.p) { for (const w in me.p.aktor) me.p.aktor[w].b.style.transform = ''; me.p.padam(); }
  const melompat = document.documentElement.classList.contains('lompat-pulau');
  document.documentElement.classList.remove('lompat-pulau', 'lompat-air'); document.body.classList.remove('sedang-pindah', 'pindah-ngunguk', 'pindah-cegu');
  if (me.ke === 'depan' && me.alat && me.alat.langit && pulauDari(location.hash) === 'depan') me.alat.langit.keluar();      // langitnya ditahan selama air terjunnya masuk
  // HP: deret alat di Belajar menempel di layar (position:fixed), jadi selama halamannya bergeser ia ikut tergulir; sesudahnya ia turun dari atas
  const alatHP = me.tuntas && me.ke === 'learn' && hp() ? document.querySelector('#app .dn-alat') : null;
  if (melompat) window.dispatchEvent(new Event('fromodyssey:mendarat'));      // halamannya sudah diam: js/pulau.js dan js/kerja.js mengukur lagi tempat mereka berdiri
  if (alatHP) alatHP.animate([{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'ease-out' });
}
