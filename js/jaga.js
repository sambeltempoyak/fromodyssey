// Penjaga aplikasi yang macet sesudah ditinggal (sejak 1.42).
//
// Waktu aplikasinya di latar belakang, Android boleh mengambil kembali ingatan kartu grafis. Semua kanvas WebGL lalu mati sekaligus: air terjunnya tinggal
// gambar buram, langitnya putih, Ngunguk dan Cegu hilang, dan tidak ada yang membangunnya lagi. Di sini hal itu dikenali, lalu aplikasinya dimuat ulang
// sendiri dengan layar pemuatnya, di halaman yang sama. Tiga tanda macet:
//   grafis   sebuah kanvas WebGL kehilangan konteksnya (webglcontextlost), atau air terjunnya padam (fromodyssey:latar-hilang)
//   layar    sesudah kembali, layarnya tidak menggambar satu bingkai pun selama 4 detik, padahal kodenya jalan
//   air      sesudah kembali, air terjunnya di halaman depan tidak bergerak, atau pemuatannya tidak maju, selama 12 detik (pemuatan: 25)
//
// Yang sedang dikerjakan Berta tidak boleh hilang: di pelajaran, di ruang baca, di halaman dengan isian, atau selagi ada tulisan yang belum terkirim,
// pemuatan ulangnya menunggu sampai ia pindah halaman (kecuali layarnya memang mati). Paling banyak dua kali dalam tiga menit, supaya HP yang ingatannya
// memang tidak cukup tidak berputar-putar memuat; sesudah itu gambar diamnya yang tampil, seperti sebelum 1.42.
export const LAYAR = 4000, AIR = 12000, MUAT = 25000, BATAS = 2, JENDELA = 180e3;
const KUNCI = 'fromodyssey.jaga';                                            // hanya di perangkat ini: { kali: [ms, …], sebab, y, hash }
/** Halaman yang boleh dimuat ulang kapan saja: tidak ada isian atau unggahan yang bisa terputus di situ. */
export const RINGAN = ['depan', 'learn', 'kerja', 'koleksi', 'radar', 'peta'];

/** Boleh dimuat ulang lagi? kali = waktu pemuatan ulang yang sudah terjadi. */
export const boleh = (kali, kini) => (kali || []).filter(t => kini - t >= 0 && kini - t < JENDELA).length < BATAS;
/** Muat ulang sekarang, atau tunggu sampai pindah halaman? */
export const tunda = ({ sebab, page, menulis, terbuka, sibuk }) => sebab !== 'layar' && (!RINGAN.includes(page) || menulis || terbuka || sibuk);

const baca = () => { try { return JSON.parse(localStorage.getItem(KUNCI) || '{}') || {}; } catch (_) { return {}; } };
const tulis = o => { try { localStorage.setItem(KUNCI, JSON.stringify(o)); return true; } catch (_) { return false; } };
/** Kapan terakhir kali aplikasinya pulih sendiri: { pada, sebab } atau null (tampil di Aku → Tentang). */
export const terakhirPulih = () => { const o = baca(), t = (o.kali || []).at(-1); return t ? { pada: t, sebab: o.sebab } : null; };

/** Dipanggil sekali oleh js/app.js. latar = js/latar.js. */
export function jaga(latar) {
  let rusak = '', berangkat = false, menyerah = false, periksaT = 0, tungguT = 0;
  const halaman = () => (location.hash.replace(/^#\/?/, '') || 'depan').split('/')[0];
  const isian = n => n.matches('textarea,[contenteditable=true],input:not([type=checkbox],[type=radio],[type=button],[type=submit],[type=file],[type=range])');
  const keadaan = sebab => ({
    sebab, page: halaman(), terbuka: !!document.querySelector('.modal-bg,dialog[open]'), sibuk: document.body.matches('.in-lesson,.reading') || !!document.querySelector('.dp-obrol.menunggu'),
    menulis: [...document.querySelectorAll('textarea,input,[contenteditable=true]')].some(n => isian(n) && (n === document.activeElement || (n.isContentEditable ? false : n.value !== n.defaultValue))),
  });

  function pulihkan(sebab) {
    if (berangkat || menyerah) return; rusak = rusak || sebab; if (document.hidden) return;           // masih di belakang: tunggu sampai dibuka lagi
    if (!tungguT) tungguT = setInterval(() => pulihkan(rusak), 3000);                                 // tulisannya sudah terkirim atau kartunya sudah ditutup: baru dimuat ulang
    if (tunda(keadaan(sebab))) return;
    if (!navigator.onLine && !navigator.serviceWorker?.controller) return;      // tanpa internet dan tanpa salinan: yang tampil sekarang masih lebih baik
    const o = baca(), kini = Date.now(); if (!boleh(o.kali, kini)) { berhenti(); return; }
    if (!tulis({ kali: [...(o.kali || []), kini].slice(-BATAS), sebab: rusak, y: window.scrollY, hash: location.hash })) { berhenti(); return; }      // tidak bisa mencatat = tidak bisa membatasi
    berangkat = true; tabir(); setTimeout(() => location.reload(), 80);                               // sempat tergambar satu kali
  }

  /** Sudah dua kali dan masih mati: biarkan gambar diamnya, dan jangan mengejutkan Berta di tengah jalan. Dicoba lagi kalau aplikasinya ditinggal lalu dibuka lagi. */
  const berhenti = () => { menyerah = true; clearInterval(tungguT); tungguT = 0; };

  addEventListener('webglcontextlost', e => {      // tidak menggelembung, jadi ditangkap di jalan turunnya; kanvas yang sengaja dibuang sudah tidak di halaman
    if (!e.target.isConnected) return; e.target.classList.add('kanvas-mati'); pulihkan('grafis');
  }, true);
  addEventListener('fromodyssey:latar-hilang', () => pulihkan('grafis'));
  addEventListener('hashchange', () => { if (rusak) pulihkan(rusak); });

  /** Sesudah kembali: apakah layarnya menggambar, dan apakah air terjunnya bergerak? Yang dihitung hanya waktu selama kodenya sendiri jalan, jadi HP yang lambat tidak salah disangka macet. */
  function periksa() {
    clearInterval(periksaT); let bingkai = 0, layar = 0, air = 0, jejak = tanda(), n = 0, lalu = performance.now(); requestAnimationFrame(() => { bingkai++; });
    periksaT = setInterval(() => {
      if (document.hidden || berangkat) return clearInterval(periksaT);
      const t = performance.now(), dt = Math.min(600, t - lalu); lalu = t; n += dt;
      if (!bingkai) { if ((layar += dt) >= LAYAR) pulihkan('layar'); return; }
      const j = tanda(); air = j === null || j !== jejak ? 0 : air + dt; jejak = j; if (air >= (j && j.startsWith('muat') ? MUAT : AIR)) { clearInterval(periksaT); pulihkan('air'); } else if (n > MUAT * 2) clearInterval(periksaT);
    }, 500);
  }
  /** Sesuatu yang berubah selama air terjunnya hidup; null = tidak ada yang perlu dijaga (halaman lain, permainan, sapaan yang menunggu diketuk, atau memang tanpa WebGL). */
  function tanda() {
    if (!latar.diDepan || latar.isi === 'luar' || document.querySelector('.tanpa-boneka,.sapaan.siap')) return null; const d = latar.dunia;
    return d && d.siap ? 'air ' + d.waktu : 'muat ' + [...document.querySelectorAll('.dp-kabar,.sp-muat')].map(n => n.textContent).join();
  }
  const kembali = () => { if (document.hidden) return; menyerah = false; if (rusak) pulihkan(rusak); if (!berangkat) periksa(); };
  document.addEventListener('visibilitychange', kembali); document.addEventListener('resume', kembali); addEventListener('pageshow', e => { if (e.persisted) kembali(); });

  // baru saja dimuat ulang oleh penjaga ini: kembali ke guliran yang tadi (isi halamannya kadang datang belakangan)
  const o = baca(); if (o.y != null) {
    const { y, hash } = o, segar = Date.now() - (o.kali || []).at(-1) < 60e3; delete o.y; delete o.hash; tulis(o);
    if (segar && y > 0 && hash === location.hash) {
      let kali = 0, henti = false; const acara = ['wheel', 'touchstart', 'pointerdown', 'keydown'], stop = () => { henti = true; }; acara.forEach(a => addEventListener(a, stop, { passive: true, once: true }));
      const coba = () => { if (henti || location.hash !== hash) return; window.scrollTo(0, y); if (Math.abs(window.scrollY - y) > 2 && kali++ < 40) setTimeout(coba, 100); }; setTimeout(coba, 60);
    }
  }
}

/** Layar pemuat yang menutupi yang macet sampai halamannya dimuat ulang: sama rupanya dengan "Menuju Mata Jitu". */
function tabir() {
  const el = document.createElement('div'); el.className = 'jaga-tabir'; el.setAttribute('role', 'status');
  el.innerHTML = `<img src="${new URL('../assets/mata-jitu/sampul.webp', import.meta.url).href}" alt=""><div class="lt-logo"></div><p class="dp-kabar">${halaman0() ? 'Menuju Mata Jitu…' : 'Sebentar, ya…'}</p>`; document.body.append(el);
}
const halaman0 = () => /^#?\/?(depan.*)?$/.test(location.hash);
