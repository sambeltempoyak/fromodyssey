// Tampilan Rak di #/koleksi (sejak 1.43): pot buah dan lukisan ikan berbingkai, berselang-seling di rak kayu yang digulir ke bawah.
//
// Tanpa WebGL dan tanpa jam: isinya <img> biasa yang dimuat waktu raknya hampir sampai di layar, jadi ini tampilan yang paling ringan. Papan dan
// dindingnya satu gambar yang diulang (assets/dunia/koleksi/rak-*.webp). Semua gambarnya dibuat scripts/lukis/rak.mjs dari pot, daun, buah, dan ikan yang
// sama dengan tampilan Ruang, jadi ukurannya dalam satuan yang sama: --u = px per satuan, satu petak = 1,17 satuan lebarnya dan 2,05 tingginya.
//
// Urutannya pelajaran: buah ke-n lalu ikan ke-n. Tiap sepuluh pelajaran ada satu petak bertulisan "Pelajaran 11–20" tempat Ngunguk & Cegu berdiri; mereka
// melompat ke petak yang sedang tampak. Yang belum terbuka hanya diperlihatkan sampai akhir puluhannya: pot yang baru bertunas dan bingkai yang masih kosong.
// Tiap yang belum terbuka menyebut apa yang membukanya (sejak 1.44): yang tinggal ditangkap bercahaya dan bertombol toska ke permainannya; yang lain menyebut
// berapa pelajaran lagi, dan membuka Belajar kalau ditekan. Yang paling akhir tertangkap bercahaya lembut, seperti di permainannya.
import { esc, $, $$, toast } from './util.js';
import { DAFTAR, ajakBuka, jalanBuka } from './koleksi.js';
import { hinggap, KAKI } from './hinggap.js';
import { potDari } from './kaca/rumah.js';

const gambar = n => new URL(`../assets/koleksi/rak/${n}.webp`, import.meta.url).href, jepit = (x, a, b) => Math.max(a, Math.min(b, x));
export const PULUHAN = 10;

/** Berapa petak per papan yang w px lebarnya. Selalu ganjil: pot dan bingkainya jadi berselang-seling ke samping dan ke bawah. */
export const kolom = w => w < 560 ? 3 : w < 900 ? 5 : 7;

/**
 * Isi raknya, berurutan: { tanda: [1, 10] } lalu { jenis, i, x } atau { jenis, i, perlu } (i = pelajaran ke-(i+1); perlu = apa yang membukanya, js/koleksi.js: sisa()).
 * ikan, buah = yang sudah terbuka; sisa = { ikan, buah } yang belum; saring = 'semua' | 'buah' | 'ikan'.
 */
export function susunRak(ikan, buah, sisa, saring = 'semua') {
  const isi = { ikan, buah }, J = saring === 'semua' ? ['buah', 'ikan'] : [saring], tunggu = j => sisa[j].filter(q => q.perlu === 'tangkap').length, n = Math.max(...J.map(j => isi[j].length + tunggu(j))), N = Math.max(...J.map(j => DAFTAR[j].length)), akhir = Math.min(N, (Math.floor(n / PULUHAN) + 1) * PULUHAN), L = [];
  for (let i = 0; i < akhir; i++) { if (i % PULUHAN === 0) L.push({ tanda: [i + 1, Math.min(N, i + PULUHAN)] }); for (const jenis of J) { const x = isi[jenis][i], q = sisa[jenis][i - isi[jenis].length]; if (x) L.push({ jenis, i, x }); else if (q) L.push({ jenis, i, perlu: q.perlu }); } }
  return L;
}

const SARING = [['semua', 'Semua'], ['buah', 'Buah'], ['ikan', 'Ikan']];
let saring = 'semua';      // diingat selama aplikasinya terbuka

/** Pasang di dalam wadah. → { tunjukkan(jenis, i), destroy() } */
export function pasangRak({ akar, panggung, ikan, buah, sisa, emas, kartu, diam, penuhi, fokus, awal }) {
  const isi = { ikan, buah }; if (fokus && saring !== 'semua' && saring !== fokus.jenis) saring = 'semua';
  panggung.innerHTML = `<div class="kl-pilih rk-saring" role="radiogroup" aria-label="Yang ditampilkan">${SARING.map(([k, n]) => `<button type="button" role="radio" data-saring="${k}">${n}${isi[k] ? ` <small aria-label="${isi[k].length} dari ${DAFTAR[k].length}">${isi[k].length}/${DAFTAR[k].length}</small>` : ''}</button>`).join('')}</div>
  <div class="rk-lemari"><ul class="rk-rak" aria-label="Rak koleksi"></ul></div>`;
  const pemilih = $('.rk-saring', panggung), rak = $('.rk-rak', panggung), lemari = $('.rk-lemari', panggung), henti = new AbortController(), di = { signal: henti.signal }; let u = 100, tempat = -1, balon = '', mati = false, tungguT = 0;

  const lukisan = n => `<img src="${gambar(n)}" alt="" loading="lazy" decoding="async" draggable="false">`, kunci = q => `<li class="rk-kunci${q.perlu === 'tangkap' ? ' rk-tunggu' : ''}" data-rupa="${q.jenis}"><a href="${jalanBuka(q.jenis, q.perlu)}" tabindex="-1" draggable="false">${lukisan(q.jenis === 'buah' ? 'tunas-' + potDari(q.i) : 'bingkai-kosong')}<span><i class="sr-only">Belum terbuka, ${q.jenis}: </i>${ajakBuka(q.jenis, q.perlu)}</span></a></li>`;
  const petak = q => q.tanda ? `<li class="rk-tanda"><h2><small>Pelajaran</small> ${q.tanda[0]}–${q.tanda[1]}</h2></li>` : q.perlu ? kunci(q)
    : `<li data-rupa="${q.jenis}"${q.x.id === emas[q.jenis] ? ' class="rk-emas"' : ''}><button type="button" tabindex="-1" data-jenis="${q.jenis}" data-i="${q.i}">${lukisan(q.x.id)}<span>${esc(q.x.nama).replace(/\S+-\S+/g, '<i class="rk-utuh">$&</i>')}<i class="sr-only">, ${q.jenis}</i></span></button></li>`;
  const tulis = () => { rak.innerHTML = susunRak(ikan, buah, sisa, saring).map(petak).join(''); const b = $('button', rak); if (b) b.tabIndex = 0; $$('button', pemilih).forEach(b => { const on = b.dataset.saring === saring; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; }); tempat = -1; };

  /** Ukurannya dihitung dari lebar halaman, dibulatkan ke px penuh: papannya diulang setinggi satu baris, jadi satu baris yang tidak bulat makin lama makin meleset. */
  const ukur = () => { const W = rak.clientWidth || innerWidth, kol = kolom(W); u = W / kol / 1.17; for (const [k, v] of [['--u', u.toFixed(2) + 'px'], ['--kol', kol], ['--baris', Math.round(u * 2.05) + 'px']]) akar.style.setProperty(k, v); };

  /* ---------- Ngunguk & Cegu di petak bertulisan yang sedang tampak ---------- */
  const berdiri = cara => {
    if (mati || !rak.isConnected || document.documentElement.classList.contains('lompat-pulau')) return;
    const T = $$('.rk-tanda', rak), kotak = T.map(t => t.getBoundingClientRect()), tampak = r => r.top > -r.height * .25 && r.bottom < innerHeight + r.height * .30, tengah = r => Math.abs(r.top + r.height / 2 - innerHeight / 2);
    let k = tempat; if (k < 0 || !tampak(kotak[k])) { k = -1; kotak.forEach((r, i) => { if (tampak(r) && (k < 0 || tengah(r) < tengah(kotak[k]))) k = i; }); if (k < 0) k = tempat < 0 ? 0 : tempat; }
    const r = kotak[k], w = jepit(u * .70, 66, 112), y = r.top + scrollY + u * 1.605 + KAKI * w, x = b => r.left + scrollX + r.width * b, sisi = y - scrollY < innerHeight * .56 ? 'bawah' : '';      // balon katanya di sisi layar yang lebih lapang
    if (cara === undefined) { if (k !== tempat) cara = Math.abs(k - tempat) > 1 ? 'terbang' : 'lompat'; else if (sisi !== balon) cara = 'geser'; else return; }
    hinggap({ ngunguk: { x: x(.29), y }, cegu: { x: x(.67), y }, lebar: w, kunci: 'rak:' + saring + k, balon: sisi }, { cara }); tempat = k; balon = sisi;
  };

  /* ---------- gambar yang gagal dimuat: tempatnya kosong (bukan gambar pecah), lalu dicoba lagi begitu tersambung atau sesudah raknya digulir ---------- */
  let dikabari = false;
  const cobaLagi = () => { if (!mati && navigator.onLine) $$('.rk-hilang', rak).forEach(g => { g.classList.remove('rk-hilang'); g.src = g.src; }); };
  rak.addEventListener('error', e => { e.target.classList.add('rk-hilang'); if (!dikabari && !navigator.onLine) { dikabari = true; toast('Gambar yang belum pernah kamu buka butuh internet'); } }, true);
  const bergulir = () => { clearTimeout(tungguT); tungguT = setTimeout(() => { berdiri(); cobaLagi(); }, 170); };      // sesudah layarnya berhenti: mereka tidak ikut mengejar guliran yang cepat

  /* ---------- memilih ---------- */
  const semua = () => $$('li>:is(button,a)', rak), satu = b => { $$('[tabindex="0"]', rak).forEach(q => { q.tabIndex = -1; }); b.tabIndex = 0; };
  const saringKe = ke => { if (ke === saring) return; saring = ke; tulis(); const atas = lemari.getBoundingClientRect().top; if (atas < 0) scrollBy({ top: atas - innerHeight * .16, behavior: 'instant' }); berdiri(diam ? 'diam' : 'lompat'); };
  pemilih.addEventListener('click', e => { const b = e.target.closest('[data-saring]'); if (b) saringKe(b.dataset.saring); });
  pemilih.addEventListener('keydown', e => { const k = SARING.findIndex(s => s[0] === saring), ke = { ArrowRight: k + 1, ArrowDown: k + 1, ArrowLeft: k - 1, ArrowUp: k - 1 }[e.key]; if (ke === undefined) return; e.preventDefault(); saringKe(SARING[(ke + SARING.length) % SARING.length][0]); $('[tabindex="0"]', pemilih).focus({ preventScroll: true }); });
  rak.addEventListener('click', e => { const b = e.target.closest('[data-jenis][data-i]'); if (b) { satu(b); kartu.buka(b.dataset.jenis, +b.dataset.i); } });
  /** Satu perhentian Tab untuk seluruh raknya; panah berpindah di dalamnya, ke atas dan ke bawah menurut letaknya di papan. */
  rak.addEventListener('keydown', e => {
    const b = e.target.closest('li>:is(button,a)'); if (!b) return; const B = semua(), i = B.indexOf(b), r = b.getBoundingClientRect(); let ke = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: B.length - 1 }[e.key];
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { const s = e.key === 'ArrowDown' ? 1 : -1; let dekat = Infinity; ke = i; B.forEach((q, k) => { const p = q.getBoundingClientRect(), dy = (p.top - r.top) * s; if (dy < 4) return; const d = dy * 4 + Math.abs(p.left - r.left); if (d < dekat) { dekat = d; ke = k; } }); }
    if (ke === undefined) return; e.preventDefault(); const t = B[jepit(ke, 0, B.length - 1)]; satu(t); keTampak(t); t.focus({ preventScroll: true });
  });
  /** Gulir hanya kalau petaknya belum utuh di layar. */
  const keTampak = b => { const r = b.getBoundingClientRect(); if (r.top < 84 || r.bottom > innerHeight - 84) scrollBy({ top: r.top + r.height / 2 - innerHeight / 2, behavior: diam ? 'instant' : 'smooth' }); };
  const cari = (jenis, i) => $(`[data-jenis="${jenis}"][data-i="${i}"]`, rak);

  ukur(); tulis(); if (fokus) { const b = cari(fokus.jenis, fokus.i); if (b) { satu(b); keTampak(b); } }
  berdiri(awal || diam ? 'diam' : 'terbang'); penuhi();
  addEventListener('scroll', bergulir, { passive: true, ...di }); addEventListener('fromodyssey:mendarat', () => berdiri('geser'), di); addEventListener('online', () => { cobaLagi(); setTimeout(cobaLagi, 3000); }, di);
  let lebar = panggung.clientWidth; const amati = new ResizeObserver(() => { if (panggung.clientWidth !== lebar) { lebar = panggung.clientWidth; ukur(); } berdiri('geser'); }); amati.observe(panggung);
  return {
    tunjukkan(jenis, i) { const b = cari(jenis, i); if (b) { satu(b); keTampak(b); b.focus({ preventScroll: true }); } },
    destroy() { mati = true; clearTimeout(tungguT); henti.abort(); amati.disconnect(); },
  };
}
