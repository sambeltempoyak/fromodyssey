// Kartu keterangan di #/koleksi (sejak 1.43): dua kartu untuk tiap jenis, sama dari tampilan Ruang maupun Rak.
//   buah   Buahnya  (foto buahnya, namanya, ceritanya)  dan  Pohonnya  (foto tanamannya dan bagaimana ia tumbuh; semak, rumpun, dan palem disebut menurut wujudnya)
//   ikan   Ikannya  (foto ikannya, namanya, ceritanya)  dan  Rumahnya  (foto danau, sungai, atau rawanya)
// Kaki tiap kartu: sumber tulisannya, satu makalah yang isinya paling dekat dengan kartu itu, dan pembuat fotonya.
//
// Di HP kedua kartunya berjajar dan digeser ke samping; di laptop keduanya langsung tampak. Isinya data, bukan kode:
//   js/koleksi-data.js     nama, asal, foto guntingan          ← scripts/koleksi/pasang.py
//   js/koleksi-cerita.js   satu paragraf per jenis             ← scripts/koleksi/cerita.py
//   js/koleksi-kartu.js    kartu kedua dan semua makalahnya    ← scripts/koleksi/kartu.py
// Kedua berkas terakhir, dan foto kartu kedua, baru diunduh waktu kartunya dibuka.
import { esc, $, $$, toast } from './util.js';
import { gambarKoleksi, muatIsi, kartuDua, STATUS } from './koleksi.js';
import { FOTO } from './kaca/foto.js';

const foto = n => new URL(`../assets/koleksi/${n}.webp`, import.meta.url).href;
const luar = (url, isi, kelas = '') => `<a href="${esc(url)}"${kelas && ` class="${kelas}"`} target="_blank" rel="noopener">${isi}</a>`;

/** Kaki kartu. sumber = [nama, alamat, nama, alamat …] · makalah = [doi, isinya dalam satu kalimat] · kredit = pembuat fotonya (html) */
function kaki(D, sumber, [doi, isi], kredit) {
  const [judul, oleh, tahun, di, kutipan] = D.MAKALAH[doi], nama = sumber.map((s, k) => k % 2 ? '' : luar(sumber[k + 1], esc(s))).filter(Boolean);
  return `<p class="kk-kecil"><b>Sumber</b> ${nama.join(' · ')}</p>
  <h3>Satu penelitian</h3><p>${esc(isi)}</p>
  ${luar('https://doi.org/' + doi, `<b>${esc(judul)}</b><span>${esc(oleh)} (${tahun}), <i>${esc(di)}</i></span><span>${kutipan ? `Dirujuk ${kutipan.toLocaleString('id-ID')} kali` : 'Belum tercatat dirujuk'} (${esc(D.KUTIPAN)})</span>`, 'kk-makalah')}
  <p class="kk-kecil"><b>Foto</b> ${kredit}</p>`;
}

/** Isi bingkai foto kartu kedua; r = lebar dibagi tinggi fotonya. HP: bingkainya mengikuti bentuk fotonya. Laptop: bingkainya setinggi kartu pertama, jadi foto yang tegak
 *  (kebanyakan pohon) tampil utuh di atas salinannya sendiri yang dikaburkan. */
function pasangFoto(bingkai, [berkas, ket, , , , r]) {
  const src = foto(berkas); bingkai.classList.toggle('tegak', r < 1.2); bingkai.style.setProperty('--r', Math.max(.8, Math.min(1.3, r)));
  bingkai.innerHTML = `${r < 1.2 ? `<img class="kk-kabur" src="${src}" alt="" decoding="async">` : ''}<img src="${src}" alt="${esc(ket)}" decoding="async">`;
}

/** dialog = <dialog class="kl-kartu">, isi = { ikan, buah } yang sudah terbuka. tutup(jenis, i) dipanggil sesudah kartunya ditutup. → { buka(jenis, i), open, hancur() } */
export function pasangKartu(dialog, isi, { tutup }) {
  let kini = null, hidup = true, lembar = 0;
  const halus = () => matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth';
  const geser = (k, behavior) => { const j = $('.kk-jajar', dialog), q = $$('.kk-kartu', j)[k]; if (q) j.scrollTo({ left: q.offsetLeft - (j.clientWidth - q.offsetWidth) / 2, behavior }); };
  const tandai = k => { lembar = k; $$('.kk-tab button', dialog).forEach((b, i) => b.setAttribute('aria-current', String(i === k))); };

  function buka(jenis, i) {
    const L = isi[jenis], x = L[i]; if (!x) return;
    const n = L.length, ikan = jenis === 'ikan', miring = ikan && FOTO.ikan[x.id][2], ke = d => (i + d + n) % n, panah = (d, kata) => n > 1 ? `<button type="button" class="kl-geser" data-ke="${d}" aria-label="${kata}: ${esc(L[ke(d)].nama)}"></button>` : '';
    kini = { jenis, i }; dialog.dataset.jenis = jenis;
    dialog.innerHTML = `<div class="kk-atas"><div class="kl-pilih kk-tab" role="group" aria-label="Kartu">${(ikan ? ['Ikannya', 'Rumahnya'] : ['Buahnya', 'Pohonnya']).map((t, k) => `<button type="button" data-lembar="${k}">${t}</button>`).join('')}</div>
      <button type="button" class="kk-tutup" aria-label="Tutup"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div class="kk-jajar">
      <article class="kk-kartu" aria-labelledby="klNama"><div class="kl-foto"><img src="${gambarKoleksi(jenis, x.id)}" alt="${esc(x.nama)}"${miring ? ` style="rotate:${-miring}deg"` : ''}></div>
        <h2 id="klNama" tabindex="-1" autofocus>${esc(x.nama)}</h2><p class="kl-latin"><i>${esc(x.latin)}</i></p>
        <p class="kl-cap"><b class="${x.endemik ? 'endemik' : ''}">${x.endemik ? 'Endemik Indonesia' : 'Asli Nusantara'}</b>${x.status ? `<span title="Daftar Merah IUCN">${esc(STATUS[x.status])}</span>` : ''}</p>
        <p class="kl-cat">${esc(x.cat)}</p><p class="kk-kecil"><b>Asalnya</b> ${esc(x.asal)}</p><div class="kk-isi" aria-live="polite"></div></article>
      <article class="kk-kartu" aria-labelledby="kkDua"><div class="kl-foto kk-luas"></div><h2 id="kkDua">${ikan ? 'Rumahnya' : 'Pohonnya'}</h2><div class="kk-isi" aria-live="polite"></div></article></div>
    <div class="kk-bawah">${panah(-1, 'Sebelumnya')}<button type="button" class="btn emas kl-claude"><span aria-hidden="true">✦</span> Buka di Claude</button>${panah(1, 'Berikutnya')}</div>`;
    const [satu, dua] = $$('.kk-isi', dialog), kartu2 = dua.closest('.kk-kartu'), tab = $('.kk-tab', dialog); let D = null;
    muatIsi().then(d => {
      if (!satu.isConnected) return; D = d; const [cerita, ...sumber] = d.CERITA[x.id], q = kartuDua(d, x.id), [, ket, pembuat, lisensi, url] = q.foto;
      satu.innerHTML = `<p>${esc(cerita)}</p>${kaki(d, sumber, d.KARTU[x.id].makalah, `${luar(x.url, esc(x.foto))}, ${esc(x.lisensi)}. Latarnya dihapus.`)}`;
      dua.innerHTML = `<p class="kk-ket">${esc(ket)}</p><p>${esc(q.teks)}${q.juga ? ' ' + esc(q.juga) : ''}</p>${kaki(d, q.sumber, q.makalah, `${luar(url, esc(pembuat))}, ${esc(lisensi)}.`)}`;
      $('#kkDua', dialog).textContent = q.judul; if (q.tab) $('[data-lembar="1"]', tab).textContent = q.tab;
      pasangFoto($('.kk-luas', dialog), q.foto);
    }).catch(() => { if (satu.isConnected) { satu.innerHTML = '<p>Ceritanya belum bisa dimuat. Coba buka lagi sebentar lagi.</p>'; kartu2.remove(); tab.hidden = true; } });

    // pustaka jembatannya dimuat sejak kartunya terbuka, supaya ketukan Berta langsung membuka Claude (peramban hanya mengizinkannya di dalam ketukan)
    const jembatan = import('./claude.js'); let siap = null; jembatan.then(m => { siap = m; }).catch(() => {});
    $('.kl-claude', dialog).onclick = () => { const jalan = m => { dialog.close(); m.askSpecies(jenis, x, D); }; if (siap) jalan(siap); else jembatan.then(jalan).catch(() => toast('Jembatan ke Claude belum bisa dimuat')); };
    $('.kk-tutup', dialog).onclick = () => dialog.close();
    $$('button', tab).forEach(b => b.onclick = () => geser(+b.dataset.lembar, halus()));
    $$('.kl-geser', dialog).forEach(b => b.onclick = () => { const d = b.dataset.ke; buka(jenis, ke(+d)); $(`.kl-geser[data-ke="${d}"]`, dialog).focus(); });
    const j = $('.kk-jajar', dialog); j.addEventListener('scroll', () => { const sisa = j.scrollWidth - j.clientWidth, k = Math.round(j.scrollLeft / sisa); if (sisa > 8 && k !== lembar) tandai(k); }, { passive: true });
    if (!dialog.open) { lembar = 0; dialog.showModal(); } tandai(lembar); geser(lembar, 'instant');      // ke jenis berikutnya: tetap di kartu yang sama
  }
  dialog.addEventListener('error', e => { const b = e.target.closest('.kl-foto'); if (b) b.classList.add('hilang'); }, true);      // tanpa internet: bingkainya tetap, isinya satu kalimat (css/koleksi.css)
  dialog.addEventListener('click', e => { if (e.target.matches('.kl-kartu,.kk-jajar,.kk-atas,.kk-bawah')) dialog.close(); });      // di luar kartunya
  dialog.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d || e.altKey || e.ctrlKey || e.metaKey) return; const b = $(`.kl-geser[data-ke="${d}"]`, dialog); if (b) { e.preventDefault(); b.click(); } });
  dialog.addEventListener('close', () => { const k = kini; kini = null; dialog.innerHTML = ''; if (k && hidup) tutup(k.jenis, k.i); });
  return { buka, get open() { return dialog.open; }, hancur() { hidup = false; if (dialog.open) dialog.close(); } };
}
