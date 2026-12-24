// Kepala tiap ruang (sejak 1.28): papan kayu bernama ruangnya, berdiri di atas rumput di samping satu benda dari dunia itu
// (assets/dunia/ikon/, dirender dengan ray tracing). Dipasang dari luar (js/app.js) pada tiga bagian pembuka yang sudah ada di tiap halaman:
// .eyebrow, h1, .lede. Halamannya sendiri tidak perlu tahu. Pengantar yang panjang pindah ke balik tombol "?".
// Pulau pelajaran, Kemah, Rimba, pelajaran, dan rincian punya pembukanya sendiri, jadi dibiarkan.

/** Yang tertulis di papan dan benda di sampingnya. Kuncinya: bagian pertama alamat, atau "learn/buku" untuk ruang kecil di dalam Belajar. */
export const PAPAN = {
  radar: ['Peluang', 'peluang'], peta: ['Peta', 'peta'], read: ['Baca', 'baca'], files: ['Berkas', 'berkas'], kanvas: ['Berkas', 'berkas'], settings: ['Aku', 'aku'],
  perjalanan: ['Buku Perjalanan', 'catatan'], 'learn/buku': ['Buku catatan', 'catatan'], 'learn/tema': ['Tema baru', 'tema'],
};
export const benda = nama => new URL(`../assets/dunia/ikon/${nama}.webp`, import.meta.url).href;
const anak = (el, sel) => [...el.children].find(c => c.matches(sel));

export function hiasTempat(app, { asal, bagian, dalam }) {
  const p = PAPAN[`${asal}/${bagian}`] || PAPAN[asal]; if (!p) return;
  const el = anak(app, 'h1') ? app : app.querySelector(':scope > .kv-head > div');            // Kanvas membungkus pembukanya
  if (!el) return;
  const h1 = anak(el, 'h1'), eb = anak(el, '.eyebrow'), lede = anak(el, '.lede');
  if (dalam && (asal === 'radar' || asal === 'read')) { if (lede) lede.hidden = true; return; }   // rincian: judulnya sudah ada di dalamnya
  const t = document.createElement('header'); t.className = 'tempat'; t.dataset.tempat = asal;
  t.innerHTML = `<img class="tp-benda" src="${benda(p[1])}" alt="" width="150" height="150"><div class="tp-papan"><span class="tp-nama" aria-hidden="true">${p[0]}</span></div>`;
  h1.before(t); t.querySelector('.tp-papan').append(h1); if (eb) eb.hidden = true;
  if (lede) tanya(t, lede);
}

// Pengantar ruang: tidak lagi memakan tempat, tapi satu ketukan jauhnya
function tanya(t, lede) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'tp-tanya'; b.textContent = '?';
  b.setAttribute('aria-label', 'Tentang ruang ini'); b.setAttribute('aria-expanded', 'false'); lede.hidden = true; lede.classList.add('kertas');
  b.onclick = () => { lede.hidden = !lede.hidden; b.setAttribute('aria-expanded', String(!lede.hidden)); };
  t.append(b);
}

/** Pasang di #app dan jaga tetap terpasang saat halaman menggambar ulang dirinya sendiri. */
export function jagaTempat(app, kini) {
  const pasang = () => { if (!app.querySelector('.tempat')) hiasTempat(app, kini()); };
  new MutationObserver(pasang).observe(app, { childList: true });
  return pasang;
}
