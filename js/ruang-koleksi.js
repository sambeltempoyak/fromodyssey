// Ruang Koleksi (#/koleksi, sejak 1.34): akuarium untuk ikan dan rak bibit untuk buah. Isinya yang sudah terbuka (js/koleksi.js).
// Pintunya kapsul Koleksi di air terjun (js/depan.js); Ngunguk & Cegu melompat ke sini (js/pintu.js) dan berdiri di papan di antara keduanya.
// Pot, bibit, dan dasar akuariumnya dirender scripts/dunia/koleksi.py; gambar ikan dan buahnya foto berlisensi bebas (scripts/koleksi/).
import { S, esc, $, $$ } from './util.js';
import { DAFTAR, terbuka, ukuran, gambarKoleksi, STATUS } from './koleksi.js';
import { kurangiGerak } from './badan.js';
import { hinggap } from './hinggap.js';

const aset = n => new URL('../assets/dunia/' + n, import.meta.url).href;
const BIBIT = ['a', 'b', 'c'], TUNAS = 6;      // TUNAS = berapa pot yang belum terbuka yang ikut dipajang
const BERDIRI = { ngunguk: .33, cegu: .60 };   // bagian lebar papannya
/** Pot untuk buah ke-i: selang-seling, tetapi buah yang sama selalu di pot yang sama. */
export const potDari = i => BIBIT[(i * 2 + (i / 3 | 0)) % 3];

/** Jalan renang ikan ke-i: ajek per ikan, jadi akuariumnya terasa sama tiap kali dibuka. W, T = ukuran airnya; l, h = ukuran ikannya. */
export function renang(i, t, W, T, l, h) {
  const a = (i * .7548777) % 1, b = (i * .5698403 + .13) % 1, v = 14 + 22 * ((i * .3819) % 1), jarak = Math.max(1, W - l), p = ((t * v + a * jarak * 2) % (jarak * 2) + jarak * 2) % (jarak * 2);
  const kanan = p < jarak, x = kanan ? p : jarak * 2 - p, y0 = b * Math.max(0, T - h), y = Math.max(0, Math.min(T - h, y0 + Math.sin(t * (.35 + .3 * a) + i) * Math.min(12, T * .04)));
  return { x, y, kanan, miring: Math.sin(t * .7 + i * 2) * 3 };
}

export function renderKoleksi(el) {
  const s = S(), ikan = terbuka('ikan', s), buah = terbuka('buah', s), nI = DAFTAR.ikan.length, nB = DAFTAR.buah.length, belajar = ukuran(s), diam = kurangiGerak();
  const penuh = ikan.length === nI && buah.length === nB, tunas = Math.min(TUNAS, nB - buah.length), sisa = nB - buah.length - tunas;
  const ajakan = penuh ? 'Semuanya sudah terbuka. Lengkap!' : belajar < 3 ? 'Tiga yang pertama hadiah. Sesudah pelajaran ketiga, tiap pelajaran membuka satu ikan dan satu buah.' : 'Satu pelajaran lagi membuka satu ikan dan satu buah baru.';
  el.innerHTML = `<div class="dunia koleksi">
  <header class="dn-kepala"><h1>Koleksi</h1><p>${esc(ajakan)}</p></header>
  <section class="kl-air" aria-labelledby="klIkan">
    <h2 id="klIkan">Akuarium <small>${ikan.length} dari ${nI} ikan</small></h2>
    <div class="kl-kaca"><i class="kl-sinar" aria-hidden="true"></i><img class="kl-dasar" src="${aset('koleksi/dasar.webp')}" alt="" draggable="false">
      <div class="kl-renang"${ikan.length > 24 ? ' data-ramai' : ''}>${ikan.map((x, i) => `<button type="button" class="kl-ikan" data-jenis="ikan" data-i="${i}" aria-label="${esc(x.nama)}"><img src="${gambarKoleksi('ikan', x.id)}" alt="" draggable="false"></button>`).join('')}</div>
      <i class="kl-gelembung" aria-hidden="true"></i><i class="kl-pantul" aria-hidden="true"></i></div>
  </section>
  <div class="kl-lantai" aria-hidden="true"></div>
  <section class="kl-bibit" aria-labelledby="klBuah">
    <h2 id="klBuah">Ruang bibit <small>${buah.length} dari ${nB} buah</small></h2>
    <ul class="kl-rak">${buah.map((x, i) => `<li><button type="button" data-jenis="buah" data-i="${i}"><img class="kl-pot" src="${aset(`koleksi/bibit_${potDari(i)}.webp`)}" alt="" draggable="false"><img class="kl-buah" src="${gambarKoleksi('buah', x.id)}" alt="" draggable="false" loading="lazy"><span>${esc(x.nama)}</span></button></li>`).join('')}${
      Array.from({ length: tunas }, () => `<li class="kl-tunas"><img class="kl-pot" src="${aset('koleksi/tunas.webp')}" alt="" draggable="false"><span>belum berbuah</span></li>`).join('')}</ul>
    ${sisa ? `<p class="kl-sisa">dan ${sisa} bibit lagi yang masih tidur</p>` : ''}
  </section></div>
  <dialog class="kl-kartu" aria-labelledby="klNama"></dialog>`;

  // kartu satu ikan atau satu buah
  const kartu = $('.kl-kartu', el);
  const buka = (jenis, i) => {
    const x = (jenis === 'ikan' ? ikan : buah)[i]; if (!x) return;
    kartu.innerHTML = `<div class="kl-foto" data-jenis="${jenis}"><img src="${gambarKoleksi(jenis, x.id)}" alt="${esc(x.nama)}"></div>
    <h2 id="klNama">${esc(x.nama)}</h2><p class="kl-latin"><i>${esc(x.latin)}</i></p>
    <p class="kl-cap"><b class="${x.endemik ? 'endemik' : ''}">${x.endemik ? 'Endemik Indonesia' : 'Asli Nusantara'}</b>${x.status ? `<span title="Daftar Merah IUCN">${esc(STATUS[x.status])}</span>` : ''}</p>
    <p>${esc(x.cat)}</p><p class="kl-asal"><b>Rumahnya:</b> ${esc(x.asal)}</p>
    <p class="kl-kredit">Foto: <a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.foto)}</a>, ${esc(x.lisensi)}. Latarnya dihapus.</p>
    <button type="button" class="btn">Tutup</button>`;
    $('button', kartu).onclick = () => kartu.close(); kartu.showModal();
  };
  kartu.addEventListener('click', e => { if (e.target === kartu) kartu.close(); });
  $$('[data-jenis][data-i]', el).forEach(b => b.onclick = () => buka(b.dataset.jenis, +b.dataset.i));

  // akuarium
  const air = $('.kl-renang', el), badan = $$('.kl-ikan', el); let raf = 0, W = 0, T = 0, mati = false, ukuranIkan = [];
  const ukurAir = () => { W = air.clientWidth; T = air.clientHeight; ukuranIkan = badan.map(b => [b.offsetWidth, b.offsetHeight]); };
  const gambar = ms => { const t = ms / 1000; badan.forEach((b, i) => { const [l, h] = ukuranIkan[i] || [0, 0], p = renang(i, t, W, T, l, h); b.style.transform = `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,0)`; b.firstElementChild.style.transform = `scaleX(${p.kanan ? 1 : -1}) rotate(${p.miring.toFixed(1)}deg)`; }); };
  const putar = ms => { if (mati) return; if (!document.hidden && !kartu.open) gambar(ms); raf = requestAnimationFrame(putar); };
  const mulai = () => { ukurAir(); gambar(40000); if (!diam && !raf) raf = requestAnimationFrame(putar); };
  badan.forEach(b => { b.firstElementChild.addEventListener('load', () => { ukurAir(); if (diam) gambar(40000); }); });
  mulai();

  // Ngunguk & Cegu berdiri di papan di antara akuarium dan rak bibit
  const lantai = $('.kl-lantai', el);
  const berdiri = cara => {
    if (mati || !lantai.isConnected || document.documentElement.classList.contains('lompat-pulau')) return;
    const r = lantai.getBoundingClientRect(), y = r.top + scrollY + Math.min(34, r.height * .3), titik = w => ({ x: r.left + scrollX + BERDIRI[w] * r.width, y });
    hinggap({ ngunguk: titik('ngunguk'), cegu: titik('cegu'), lebar: matchMedia('(max-width: 820px)').matches ? 112 : Math.max(118, Math.min(168, innerHeight * .19)), kunci: 'koleksi' }, { cara });
  };
  const ukur = () => { ukurAir(); if (diam) gambar(40000); berdiri('geser'); };
  berdiri('diam'); addEventListener('resize', ukur); addEventListener('fromodyssey:mendarat', ukur); const amati = new ResizeObserver(ukur); amati.observe($('.koleksi', el));
  return { destroy() { mati = true; cancelAnimationFrame(raf); if (kartu.open) kartu.close(); removeEventListener('resize', ukur); removeEventListener('fromodyssey:mendarat', ukur); amati.disconnect(); hinggap(null); } };
}
