// Kepulauan pelajaran (sejak 1.29): muka Belajar. Tiap unit satu pulau (assets/dunia/pulau/, dirender dengan ray tracing), tiap pelajaran satu batu
// pijakan di jalan setapaknya. Di laptop pulaunya berjajar dan digeser ke samping (roda tetikus, seret, panah, atau titik di atas); di HP bersusun ke bawah.
// Berkas ini hanya menggambar dan menggerakkan petanya. Apa yang terbuka, selesai, atau setengah jalan dihitung js/learn.js dan dikirim lewat `o`:
//
//   const peta = bukaDunia(el, { units, selesai(id), terbuka(lesson), kini: id | null, sedang: Map(id → { pos, n }), skor(id), ulang, catatan, pilihan(idTema) });
//   peta.destroy()
//
// Nama kelas .trail-unit[data-unit] dan .node a dipertahankan: jembatan ke Claude (js/claude.js) mengenali unit dan pelajaran dari situ.
//
// Sejak 1.33 Ngunguk & Cegu tinggal di petanya: mereka berdiri di belakang batu yang dipilih, di pulau yang sedang di tengah layar, dan melompat
// ke pulau berikutnya saat petanya digeser atau digulir (berdiri() di bawah; bonekanya sendiri milik js/asisten.js lewat js/hinggap.js).
// Batu dibuka dengan mengetuknya, atau dengan menaruh salah satu dari mereka di atasnya (js/pindah.js mengirim 'fromodyssey:batu').
import { esc, $, $$, fmtDate } from './util.js';
import { kurangiGerak } from './badan.js';
import { potret } from './debat.js';
import { JEJAK, PULAU } from './dunia-data.js';
import { hidupkan } from './hidup.js';
import { hinggap, diBelakangBatu, LEBAR } from './hinggap.js';

const aset = n => new URL('../assets/dunia/' + n, import.meta.url).href;
const jepit = (x, a, b) => Math.max(a, Math.min(b, x));

/** Selebar apa pulau tampil, untuk memilih berkas yang pas: HP 1200 px, laptop biasa 720 px, laptop Retina 1600 px, penghemat data atau sinyal lemah 720 px. */
const UKURAN = () => { const n = navigator.connection; return n && (n.saveData || /2g/.test(n.effectiveType || '')) ? '240px' : '(max-width: 820px) min(108vw, 620px), (max-width: 1180px) 56vw, min(46vw, 107vh)'; };
/** Daftar ukuran satu pulau. HP tidak ditawari yang 1600 px: di layarnya tidak kelihatan bedanya, padahal beratnya satu setengah kali. */
const BERKAS = (p, besar) => [['-k', 720], ['', 1200], ['-b', 1600]].slice(0, besar ? 3 : 2).map(([x, w]) => aset(`pulau/${p}${x}.webp`) + ` ${w}w`).join(', ');

/** Di ujung peta tidak ada batu: mereka berdiri di kiri dan kanan pulau kecilnya (bagian 0..1 dari gambar itu). */
const UJUNG = { ngunguk: [.10, .70], cegu: [.93, .74] };
let terakhir = null;       // pelajaran yang terakhir dipilih, supaya kembali dari pelajaran tetap di pulau yang sama
let tadi = null;           // yang sudah selesai saat peta terakhir digambar; yang baru dirayakan

/** Titik pada bagian t (0..1) dari panjang jalan setapak. */
export function titik(J, t) {
  const P = J.map(([x, y]) => [x, y * 1.1]), d = [0]; for (let i = 1; i < P.length; i++) d.push(d[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const s = jepit(t, 0, 1) * d[d.length - 1]; let i = 1; while (i < d.length - 1 && d[i] < s) i++;
  const u = (s - d[i - 1]) / (d[i] - d[i - 1] || 1); return [J[i - 1][0] + (J[i][0] - J[i - 1][0]) * u, J[i - 1][1] + (J[i][1] - J[i - 1][1]) * u];
}

export function bukaDunia(el, o) {
  const laptop = matchMedia('(min-width: 821px)');
  const U = o.units, semua = U.flatMap(u => u.lessons.map((l, k) => ({ l, u, k }))), cari = new Map(semua.map(x => [x.l.id, x]));
  const inti = semua.filter(x => !x.u.claude), nSelesai = inti.filter(x => o.selesai(x.l.id)).length, tenang = kurangiGerak();
  const beres = new Set(semua.filter(x => o.selesai(x.l.id)).map(x => x.l.id)), baru = tadi ? [...beres].filter(id => !tadi.has(id)) : []; tadi = beres;

  /* ---------- gambar ---------- */
  const keadaan = l => o.selesai(l.id) ? 'done' : l.id === o.kini ? 'open kini' : o.terbuka(l) ? 'open' : 'locked';
  const batu = k => k.includes('kini') ? 'kini' : k === 'done' ? 'selesai' : k === 'open' ? 'buka' : 'kunci';
  const SEBUT = { done: 'selesai', open: 'terbuka', 'open kini': 'berikutnya', locked: 'terbuka setelah pelajaran sebelumnya' };
  const node = (l, k, n, J) => {
    const c = keadaan(l), [x, y] = titik(J, n === 1 ? .5 : (k + .5) / n), isi = `<img src="${aset(`ikon/pijak_${batu(c)}.webp`)}" alt="" draggable="false"><b aria-hidden="true">${c === 'done' ? '✓' : k + 1}</b><span class="node-txt">${esc(l.title)}<span class="sr-only">, ${SEBUT[c]}</span></span>`;
    return `<li class="node ${c}" data-id="${esc(l.id)}" style="left:${(x * 100).toFixed(2)}%;top:${(y * 100).toFixed(2)}%;z-index:${Math.round(y * 100)}">${c === 'locked' ? `<button type="button" class="node-in">${isi}</button>` : `<a class="node-in" href="#/lesson/${encodeURIComponent(l.id)}" draggable="false">${isi}</a>`}</li>`;
  };
  const pulau = (u, i) => {
    const p = PULAU[u.id] || 'tema', n = u.lessons.length, nd = u.lessons.filter(l => o.selesai(l.id)).length;
    return `<section class="trail-unit pulau${u.claude ? ' is-claude' : ''}${nd === n ? ' tuntas' : ''}" data-unit="${esc(u.id)}" data-i="${i}" aria-labelledby="pl-${i}" style="--batu:${Math.min(16.5, 108 / n).toFixed(1)}">
      <div class="pl-gambar" data-gambar="${p}"><img data-src="${aset(`pulau/${p}.webp`)}" data-srcset="${BERKAS(p, laptop.matches)}" sizes="${UKURAN()}" alt="" width="1200" height="1320" decoding="async" draggable="false"></div>
      <h2 class="pl-papan" id="pl-${i}"><span>${esc(u.title)}</span><small>${nd === n ? '✓ ' : ''}${nd}/${n}<span class="sr-only"> pelajaran selesai</span></small></h2>
      <ol class="nodes">${u.lessons.map((l, k) => node(l, k, n, JEJAK[p])).join('')}</ol>
      <img class="pl-loncat" src="${aset(`ikon/loncat_${'abc'[i % 3]}.webp`)}" alt="" draggable="false">
    </section>`;
  };
  const ujung = `<section class="pulau ujung" data-i="${U.length}" aria-labelledby="pl-ujung"><img class="uj-gambar" src="${aset('ikon/tema.webp')}" alt="" width="320" height="320" draggable="false">
    <h2 id="pl-ujung">Pulau berikutnya belum ada di peta</h2><p>Minta Claude-mu membuatnya, misalnya untuk satu lamaran PhD yang sedang kamu kejar.</p><a class="btn emas" href="#/learn/tema">Buat pulau baru</a></section>`;
  el.innerHTML = `<div class="dunia">
    <header class="dn-kepala"><h1>Kepulauan antropologi</h1><p><b>${nSelesai}</b> dari ${inti.length} pelajaran</p>
      <nav class="dn-titik" aria-label="Lompat ke pulau">${U.map((u, i) => { const nd = u.lessons.filter(l => o.selesai(l.id)).length; return `<button type="button" data-ke="${i}" class="${nd === u.lessons.length ? 'penuh' : nd ? 'mulai' : ''}${u.claude ? ' tema' : ''}" title="${esc(u.title)}" aria-label="${esc(u.title)}"></button>`; }).join('')}<button type="button" data-ke="${U.length}" class="tambah" title="Pulau baru" aria-label="Pulau baru"></button></nav></header>
    <nav class="dn-alat" aria-label="Alat belajar">
      <a href="#/learn/buku"><img src="${aset('ikon/catatan.webp')}" alt=""><span>Catatan</span>${o.catatan ? `<i>${o.catatan}</i>` : ''}</a>
      ${o.ulang ? `<a href="#/lesson/review" title="${o.ulang} soal untuk diulang"><img src="${aset('ikon/baca.webp')}" alt=""><span>Ulang</span><i>${o.ulang}</i></a>` : ''}
      <a href="#/learn/tema"><img src="${aset('ikon/tema.webp')}" alt=""><span>Tema</span></a>
    </nav>
    <div class="dn-laut">${U.map(pulau).join('')}${ujung}</div>
    <button type="button" class="dn-panah" data-arah="-1" aria-label="Pulau sebelumnya"></button><button type="button" class="dn-panah" data-arah="1" aria-label="Pulau berikutnya"></button>
    <section class="dn-kartu" aria-label="Pelajaran yang dipilih" hidden></section>
  </div>`;
  const dunia = $('.dunia', el), laut = $('.dn-laut', el), kartu = $('.dn-kartu', el), P = $$('.pulau', laut), titikan = $$('.dn-titik button', el), N = P.length;

  /* ---------- kartu pelajaran ---------- */
  let dipilih = null;
  function pilih(id, { fokus = false, gulir = false } = {}) {
    const x = cari.get(id); if (!x) return; dipilih = terakhir = id; const { l, u, k } = x, c = keadaan(l), sv = o.sedang.get(id), skor = o.skor(id), n = u.lessons.length;
    $$('.node.dipilih', laut).forEach(e => e.classList.remove('dipilih')); const nd = laut.querySelector(`.node[data-id="${CSS.escape(id)}"]`); nd.classList.add('dipilih');
    const alamat = `#/lesson/${encodeURIComponent(id)}`, sebelum = k ? u.lessons[k - 1] : null;
    kartu.innerHTML = `<p class="kt-atas">${esc(u.icon || '🌿')} ${esc(u.title)} · ${k + 1} dari ${n}</p><h3>${esc(l.title)}</h3>
      ${l.blurb ? `<p class="kt-isi">${esc(l.blurb)}</p>` : ''}
      ${sv ? `<div class="progress" aria-hidden="true"><i style="width:${(sv.pos / sv.n * 100).toFixed(0)}%"></i></div><p class="kt-kecil">Langkah ${sv.pos + 1} dari ${sv.n}, tersimpan otomatis</p>` : `<p class="kt-kecil">${l.steps.length} langkah, sekitar 5 menit${skor != null ? ` · terbaik ${skor}%` : ''}</p>`}
      ${c === 'locked' ? `<p class="kt-kunci">Terbuka setelah <button type="button" class="linkish" data-ke-batu="${esc(sebelum.id)}">${esc(sebelum.title)}</button></p>`
        : `<a class="btn big ${c === 'done' && !sv ? 'soft' : 'emas'}" href="${alamat}">${sv ? 'Lanjutkan' : c === 'done' ? 'Ulangi' : 'Mulai'}</a>`}
      ${u.claude ? `<p class="kt-tema"><span>✦ dari Claude${(u.rev || 1) > 1 ? `, rev ${esc(String(u.rev))}` : ''} · ${esc(fmtDate(u.made))}${u.source && u.source.title ? ` · untuk ${esc(u.source.title)}` : ''}</span><button type="button" class="btn sm ghost tema-more" data-tema-more="${esc(u.id)}" aria-label="Pilihan untuk tema ${esc(u.title)}">⋯</button></p>` : ''}`;
    kartu.hidden = false; tempatKartu(nd); if (fokus) (kartu.querySelector('.btn') || kartu.querySelector('button'))?.focus({ preventScroll: laptop.matches });
    if (gulir && !laptop.matches) kartu.scrollIntoView({ block: 'nearest', behavior: tenang ? 'auto' : 'smooth' });
    if (siap) { tengahHP = U.indexOf(u); tahan = performance.now() + 900; berdiri(); }
  }
  /** Laptop: kartunya papan tetap di sisi kanan peta. HP: menempel di bawah pulaunya. */
  function tempatKartu(nd = laut.querySelector('.node.dipilih')) {
    if (laptop.matches) { if (kartu.parentNode !== dunia) dunia.append(kartu); } else if (nd) nd.closest('.pulau').append(kartu);
  }
  const usul = i => { const u = U[i]; if (!u) return null; return (u.lessons.find(l => l.id === o.kini) || u.lessons.find(l => o.sedang.has(l.id)) || u.lessons.find(l => !o.selesai(l.id)) || u.lessons[0]).id; };

  /* ---------- mengunduh gambar pulau: hanya yang tampak dan tetangganya ---------- */
  // loading="lazy" tidak cukup: Chrome di HP sudah mengunduh sepuluh pulau sekaligus begitu halamannya dibuka.
  const G = $$('.pl-gambar img', laut); let siapkanNanti = 0;
  const muatkan = i => { const g = G[i]; if (!g || !g.dataset.src) return; g.srcset = g.dataset.srcset; g.src = g.dataset.src; g.removeAttribute('data-src'); };
  let mendekat = null, ancang = 200;      // HP: seberapa jauh dari layar (px) sebuah pulau mulai diunduh
  const amati = () => {
    mendekat?.disconnect(); if (laptop.matches) return;
    mendekat = new IntersectionObserver(L => { for (const l of L) if (l.isIntersecting) { muatkan(G.indexOf(l.target)); mendekat.unobserve(l.target); } }, { rootMargin: `${ancang}px 0px` }); G.forEach(g => { if (g.dataset.src) mendekat.observe(g); });
  };
  const mulaiGulung = () => { if (ancang < 900) { ancang = 900; amati(); } };      // begitu ia menggulung, pulau di depannya disiapkan lebih awal
  dunia.addEventListener('touchmove', mulaiGulung, { passive: true, once: true }); dunia.addEventListener('wheel', mulaiGulung, { passive: true, once: true });

  /* ---------- laptop: menggeser kepulauan ---------- */
  let p = 0, ke = 0, tengah = -1, raf = 0, lalu = 0, seret = null, roda = 0, kunci = 0;
  const jarak = () => P[0].offsetWidth * 1.035;
  function letakkan() {
    if (!laptop.matches) return; const s = jarak();
    P.forEach((e, i) => { const d = i - p, a = Math.abs(d), k = 1 - .2 * Math.min(1, a) ** 1.2; if (a * s < innerWidth / 2 + s * .6) muatkan(i); e.style.visibility = a > 2.1 ? 'hidden' : ''; e.style.transform = `translate(-50%,-50%) translate3d(${(d * s - Math.sign(d) * Math.min(1, a) * s * .035).toFixed(1)}px,${(a * a * 7).toFixed(1)}px,0) scale(${k.toFixed(4)})`; });
    const c = jepit(Math.round(p), 0, N - 1); if (c === tengah) return; tengah = c;
    clearTimeout(siapkanNanti); siapkanNanti = setTimeout(() => { muatkan(c + 2); muatkan(c - 2); }, 1600);      // dua pulau berikutnya disiapkan sesudah layarnya tenang
    P.forEach((e, i) => e.classList.toggle('di-tengah', i === c)); titikan.forEach((b, i) => { b.classList.toggle('on', i === c); if (i === c) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    for (const b of $$('.dn-panah', el)) b.disabled = b.dataset.arah < 0 ? c === 0 : c === N - 1;
    if (!U[c]) kartu.hidden = true; else if (!dipilih || cari.get(dipilih).u !== U[c]) pilih(usul(c)); else kartu.hidden = false;
  }
  function putar(now) {
    raf = 0; const dt = Math.min(.05, (now - lalu) / 1000); lalu = now;
    p += (ke - p) * (1 - Math.exp(-dt * (seret ? 22 : 8.5))); if (Math.abs(ke - p) < .0015) p = ke; letakkan(); if (p !== ke || seret) raf = requestAnimationFrame(putar);
  }
  const jalan = () => { if (tenang) { p = ke; letakkan(); } else if (!raf) { lalu = performance.now(); raf = requestAnimationFrame(putar); } };
  const geser = i => { ke = jepit(i, 0, N - 1); if (laptop.matches) { jalan(); if (siap) berdiri(); } else P[Math.round(ke)].scrollIntoView({ block: 'center', behavior: tenang ? 'auto' : 'smooth' }); };
  const langkah = a => geser(Math.round(ke) + a);

  const saatRoda = e => {
    if (!laptop.matches || e.ctrlKey || e.target.closest('.dn-kartu')) return; e.preventDefault(); const now = performance.now(); if (now < kunci) return;
    roda += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (Math.abs(roda) > 46) { langkah(Math.sign(roda)); roda = 0; kunci = now + 330; }
  };
  const turun = e => { if (!laptop.matches || e.button || e.target.closest('.dn-kartu,.dn-alat,.dn-kepala,.dn-panah,.btn')) return; seret = { x: e.clientX, p: ke, v: 0, t: performance.now(), jauh: 0, id: e.pointerId }; };
  const gerak = e => {
    if (!seret) return; const dx = e.clientX - seret.x, now = performance.now(); if (Math.abs(dx) > 6 && !seret.jauh) { dunia.setPointerCapture(seret.id); dunia.classList.add('diseret'); } if (Math.abs(dx) <= 6 && !seret.jauh) return;
    const t = jepit(seret.p - dx / jarak(), -.25, N - .75); seret.v = .7 * seret.v + .3 * (t - ke) / Math.max(.004, (now - seret.t) / 1000); seret.t = now; seret.jauh = Math.abs(dx); ke = t; jalan();
  };
  const lepas = () => { if (!seret) return; const s = seret; seret = null; dunia.classList.remove('diseret'); if (!s.jauh) return; telan = true; setTimeout(() => { telan = false; }, 60); const t = ke + jepit(s.v * .16, -1, 1); geser(Math.abs(t - s.p) > .16 && Math.round(t) === Math.round(s.p) ? s.p + Math.sign(t - s.p) : Math.round(t)); };
  let telan = false;      // klik sesudah menyeret bukan memilih batu
  const papan = e => { if (!laptop.matches || !/^Arrow(Left|Right)$/.test(e.key) || e.target.closest('input,textarea,select,[contenteditable]') || document.querySelector('.modal-bg')) return; e.preventDefault(); langkah(e.key === 'ArrowRight' ? 1 : -1); };
  dunia.addEventListener('wheel', saatRoda, { passive: false }); dunia.addEventListener('pointerdown', turun); dunia.addEventListener('pointermove', gerak); dunia.addEventListener('pointerup', lepas); dunia.addEventListener('pointercancel', lepas); addEventListener('keydown', papan);

  dunia.addEventListener('click', e => {
    if (telan) { e.preventDefault(); e.stopPropagation(); return; }
    const t = e.target.closest('[data-ke]'), a = e.target.closest('.dn-panah'), b = e.target.closest('.node-in'), s = e.target.closest('[data-ke-batu]'), m = e.target.closest('[data-tema-more]');
    if (t) return geser(+t.dataset.ke); if (a) return langkah(+a.dataset.arah); if (m) return o.pilihan(m.dataset.temaMore); if (s) return pilih(s.dataset.keBatu, { gulir: true });
    if (b) { const id = b.parentNode.dataset.id, i = +b.closest('.pulau').dataset.i; if (id === dipilih && b.matches('a') && (laptop.matches ? tengah === i : true) && !kartu.hidden) return;      // ketukan kedua: masuk ke pelajarannya
      e.preventDefault(); pilih(id, { fokus: e.detail === 0, gulir: true }); if (laptop.matches) geser(i); return; }
    const q = e.target.closest('.pulau'); if (q && laptop.matches && +q.dataset.i !== tengah) geser(+q.dataset.i);
  }, true);
  dunia.addEventListener('focusin', e => { const q = e.target.closest('.pulau'); if (q && laptop.matches && e.target.matches(':focus-visible')) geser(+q.dataset.i); });

  /* ---------- tempat Ngunguk & Cegu berdiri (sejak 1.33): di belakang batu yang dipilih, di pulau yang sedang di tengah ---------- */
  let siap = false, pijak = '', tengahHP = 0, tahan = 0, tahanY = null, gulirRaf = 0;
  const pulauTengah = () => laptop.matches ? jepit(Math.round(ke), 0, N - 1) : jepit(tengahHP, 0, N - 1);
  /** cara dikosongkan = dipilih sendiri: pulau lain 'terbang', batu lain 'lompat', tempat yang sama (tata letaknya saja yang bergeser) 'geser'. */
  function berdiri(cara) {
    if (!dunia.isConnected || document.documentElement.classList.contains('lompat-pulau')) return;      // selama melompat antarpulau halamannya sedang bergeser: diukur lagi saat mendarat
    const c = pulauTengah(), e = P[c], u = U[c], x = dipilih && cari.get(dipilih), id = u ? (x && x.u === u ? dipilih : usul(c)) : '', kunci = `${c}:${id}`;
    // kotak pulaunya saat sudah diam di tengah, dalam px dokumen. Laptop: tanpa geseran dan skala yang sedang berjalan (css/pulau.css: letaknya = left/top, lalu digeser -50%).
    let l, t; const w = e.offsetWidth;
    if (laptop.matches) { const g = getComputedStyle(e), q = e.offsetParent.getBoundingClientRect(); l = q.left + parseFloat(g.left) - w / 2; t = q.top + parseFloat(g.top) - e.offsetHeight / 2; }
    else { const q = e.getBoundingClientRect(); l = q.left; t = q.top; }
    const k = e.querySelector(u ? '.nodes' : '.uj-gambar'), f = u ? diBelakangBatu(JEJAK[PULAU[u.id] || 'tema'], u.lessons.length, u.lessons.findIndex(z => z.id === id)) : UJUNG;
    const titik = s => ({ x: l + scrollX + k.offsetLeft + f[s][0] * k.offsetWidth, y: t + scrollY + k.offsetTop + f[s][1] * k.offsetHeight });
    hinggap({ ngunguk: titik('ngunguk'), cegu: titik('cegu'), lebar: P[0].offsetWidth * LEBAR.pulau, kunci },
      { cara: cara || (!pijak ? 'diam' : kunci === pijak ? 'geser' : kunci.split(':')[0] === pijak.split(':')[0] ? 'lompat' : 'terbang') });
    pijak = kunci;
  }
  // HP: pulau yang paling dekat ke tengah layar; baru berganti kalau yang baru jelas lebih dekat, supaya mereka tidak bolak-balik di perbatasan
  const saatGulir = () => {
    if (laptop.matches || gulirRaf || !siap) return;
    gulirRaf = requestAnimationFrame(() => {
      gulirRaf = 0; if (!dunia.isConnected || laptop.matches) return;
      if (performance.now() < tahan) { tahanY = scrollY; return; } if (tahanY != null) { if (Math.abs(scrollY - tahanY) < 120) return; tahanY = null; }      // baru memilih batu: tetap di pulau itu sampai ia menggulir lagi
      const y = innerHeight * .5, jarak = i => { const r = (P[i].querySelector('.nodes') || P[i]).getBoundingClientRect(); return Math.abs(r.top + r.height * .6 - y); };
      let c = tengahHP, d = jarak(c) - 36; for (let i = 0; i < N; i++) { const j = jarak(i); if (j < d) { d = j; c = i; } }
      if (c !== tengahHP) { tengahHP = c; berdiri(); }
    });
  };
  addEventListener('scroll', saatGulir, { passive: true });
  // salah satu dari mereka ditaruh di sebuah batu (js/pindah.js): batunya terpilih, kartunya terbuka
  const ditaruh = e => { const id = e.detail && e.detail.id, x = id && cari.get(id); if (!x) return; pilih(id, { gulir: true }); if (laptop.matches) geser(U.indexOf(x.u)); };
  addEventListener('fromodyssey:batu', ditaruh); const mendarat = () => berdiri(); addEventListener('fromodyssey:mendarat', mendarat);

  /* ---------- penanda "kamu di sini", dan merayakan batu yang baru selesai ---------- */
  const pin = document.createElement('div'); pin.className = 'pl-pin'; pin.setAttribute('aria-hidden', 'true'); pin.innerHTML = '<i></i>';
  potret().then(f => { if (f) pin.firstChild.style.backgroundImage = `url(${f.ngunguk})`; });
  const diBatu = nd => { if (!nd) return; pin.style.left = nd.style.left; pin.style.top = nd.style.top; const ol = nd.parentNode; if (pin.parentNode !== ol) ol.append(pin); };
  const batuKini = o.kini && laut.querySelector(`.node[data-id="${CSS.escape(o.kini)}"]`), batuBaru = baru.length ? laut.querySelector(`.node[data-id="${CSS.escape(baru[baru.length - 1])}"]`) : null;
  if (batuBaru && !tenang) {
    batuBaru.classList.add('baru-selesai'); diBatu(batuBaru);
    if (batuKini) setTimeout(() => { if (!pin.isConnected) return; if (batuKini.parentNode === batuBaru.parentNode) { pin.classList.add('melompat'); void pin.offsetWidth; } diBatu(batuKini); setTimeout(() => pin.classList.remove('melompat'), 900); }, 1300);
  } else diBatu(batuKini);

  /* ---------- mulai ---------- */
  const awalId = batuBaru && !tenang ? baru[baru.length - 1] : (terakhir && cari.has(terakhir) && cari.get(terakhir).u.lessons.some(l => l.id === o.kini || !o.selesai(l.id)) ? terakhir : o.kini || semua[0]?.l.id), awal = cari.get(awalId), iAwal = awal ? U.indexOf(awal.u) : 0;
  p = ke = iAwal; if (awal) pilih(o.kini && cari.get(o.kini).u === awal.u ? o.kini : awalId);
  const atur = () => { tengah = -1; if (laptop.matches) letakkan(); else P.forEach(e => { e.style.transform = ''; e.style.visibility = ''; }); amati(); tempatKartu(); };
  atur();
  if (!laptop.matches && iAwal > 0) {      // HP: pulaunya di bawah bilah atas, dan kartunya di atas kepala Ngunguk dan Cegu
    const g = $('.pl-gambar', P[iAwal]).getBoundingClientRect(), k = kartu.getBoundingClientRect(), y = scrollY;
    scrollTo(0, Math.min(Math.max(y + P[iAwal].getBoundingClientRect().top - 76, y + k.bottom - innerHeight + 168), y + g.top + g.height * (innerHeight < 720 ? .4 : .15) - 70));
  }
  tengahHP = iAwal; siap = true; berdiri();
  if (batuBaru && batuKini && !tenang && batuKini.parentNode !== batuBaru.parentNode) setTimeout(() => { if (dunia.isConnected) { pilih(o.kini); geser(U.indexOf(cari.get(o.kini).u)); } }, 2100);
  const ubahUkuran = () => { atur(); berdiri(); }; addEventListener('resize', ubahUkuran); const padam = hidupkan($$('.pl-gambar', laut), { kunang: true, tampak: e => { if (!laptop.matches) return true; const q = e.closest('.pulau'); return q.style.visibility !== 'hidden'; } });

  // sesekali Ngunguk atau Cegu tersandung pulaunya; dimuat belakangan karena cuma hiasan
  let sandung = null, masih = true; const nanti = tenang ? 0 : setTimeout(() => import('./sandung.js').then(m => { if (masih) sandung = m.jaga(dunia); }).catch(() => {}), 2500);

  return {
    ke(id) { const i = U.findIndex(u => u.id === id); if (i >= 0) { pilih(usul(i)); geser(i); } },
    destroy() { masih = false; siap = false; hinggap(null); removeEventListener('scroll', saatGulir); removeEventListener('fromodyssey:batu', ditaruh); removeEventListener('fromodyssey:mendarat', mendarat); cancelAnimationFrame(gulirRaf); clearTimeout(nanti); sandung?.henti(); cancelAnimationFrame(raf); clearTimeout(siapkanNanti); mendekat?.disconnect(); removeEventListener('keydown', papan); removeEventListener('resize', ubahUkuran); padam(); },
  };
}
