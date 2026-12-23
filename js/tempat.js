// Setiap halaman punya petak hutannya sendiri (sejak 1.20): judul halaman berdiri di atas potongan lukisan Ejak
// (assets/tempat/<halaman>.webp, dipotong dari assets/rimba.webp), dan pengantar yang panjang dilipat di HP.
// Dipasang dari luar (js/app.js) pada tiga bagian pembuka yang sudah ada di tiap halaman: .eyebrow, h1, .lede.
// Halamannya sendiri tidak perlu tahu; halaman tanpa petak (Rimba, Ngobrol, pelajaran, rincian) dibiarkan.

const PETAK = {
  learn: 'burung yang mengembangkan sayap', peta: 'badak di tepi air', radar: 'gajah', read: 'tarsius bermata besar',
  files: 'burung hijau di balik daun', kanvas: 'lutung di dahan', settings: 'bunga rafflesia',
};
const anak = (el, sel) => [...el.children].find(c => c.matches(sel));

export function hiasTempat(app, page, dalam) {
  if (!(page in PETAK)) return;
  const el = anak(app, 'h1') ? app : app.querySelector(':scope > .kv-head > div');   // Kanvas membungkus pembukanya
  if (!el) return;
  if (dalam) { const l = page === 'radar' && anak(el, '.lede'); if (l) l.hidden = true; return; }   // rincian peluang: pengantarnya tidak perlu diulang
  const h1 = anak(el, 'h1'), eb = anak(el, '.eyebrow'), lede = anak(el, '.lede');
  const t = document.createElement('header'); t.className = 'tempat'; t.dataset.tempat = page;
  t.style.setProperty('--petak', `url("${new URL(`../assets/tempat/${page}.webp`, import.meta.url).href}")`);
  h1.before(t); if (eb) t.append(eb); t.append(h1);
  if (lede) lipat(lede);
}

// Di HP pengantar tampil dua baris; ketuk untuk membaca semuanya. Di laptop CSS tidak melipatnya.
function lipat(p) {
  if (!matchMedia('(max-width:820px)').matches) return;
  p.classList.add('lipat');
  if (p.scrollHeight < parseFloat(getComputedStyle(p).lineHeight) * 2.6) return;
  const b = document.createElement('button'); b.type = 'button'; b.className = 'lede-lagi'; b.textContent = 'selengkapnya'; b.setAttribute('aria-expanded', 'false');
  b.onclick = () => { const on = p.classList.toggle('buka'); b.setAttribute('aria-expanded', String(on)); b.textContent = on ? 'lipat lagi' : 'selengkapnya'; };
  p.after(b); p.classList.add('ada-lagi');
}

/** Pasang di #app dan jaga tetap terpasang saat halaman menggambar ulang dirinya sendiri. */
export function jagaTempat(app, kini) {
  const pasang = () => { const { page, dalam } = kini(); if (!app.querySelector('.tempat')) hiasTempat(app, page, dalam); };
  new MutationObserver(pasang).observe(app, { childList: true });
  return pasang;
}
