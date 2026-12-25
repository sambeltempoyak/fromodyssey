// Hinggap (sejak 1.33): di Belajar dan di Kerja, Ngunguk & Cegu tidak berdiri di pojok layar, tetapi di pulaunya.
//
// Halaman yang punya pulau mengumumkan tempat berdiri mereka lewat hinggap(); js/asisten.js yang memindahkan bonekanya (css/asisten.css:
// body.hinggap). Berkas ini tidak tahu apa-apa soal halaman atau boneka, jadi bisa dimuat tanpa layar (tests/hinggap.test.mjs).
//
//   hinggap({ ngunguk: { x, y }, cegu: { x, y }, lebar, kunci, balon }, { cara })
//       x, y  = tengah tepi bawah kanvas boneka, px dari sudut kiri atas dokumen (bukan layar), jadi ikut tergulung bersama pulaunya
//       lebar = lebar kanvas Kakak Cegu dalam px (Ngunguk = lebar * ADIK)
//       kunci = nama tempatnya ('3:u3l2', 'kemah'); halaman yang memakainya untuk tahu apakah mereka pindah atau hanya tata letaknya bergeser
//       balon = 'bawah': balon katanya di bawah mereka (laptop: di bawah kakinya, HP: di bawah layar), karena mereka sedang berdiri di atas (js/rak-koleksi.js)
//       cara  = 'diam' (langsung di sana) | 'lompat' (ke batu lain di pulau yang sama) | 'terbang' (satu lompatan besar ke pulau lain)
//   hinggap(null)            kembali ke pojok layar
//   hinggapKini()            yang terakhir diumumkan (asisten dimuat belakangan dan menanyakannya sekali)
//
//   diBelakangBatu(J, n, k)  tempat berdiri di belakang batu ke-k: Ngunguk di kiri, Cegu di kanan, tidak ada batu yang tertutup badan mereka
import { RASIO } from './dunia-data.js';

let kini = null;
export const hinggapKini = () => kini;
export function hinggap(t, o = {}) {
  kini = t || null;
  if (typeof dispatchEvent === 'function' && typeof CustomEvent === 'function') dispatchEvent(new CustomEvent('fromodyssey:hinggap', { detail: { t: kini, ...o } }));
}

/** Lebar kanvas Cegu dibagi lebar gambar pulaunya; di Kemah gambarnya lebih lebar, jadi bagiannya lebih kecil. */
export const LEBAR = { pulau: .21, kemah: .17 };
/** Dedek Ngunguk dibanding kakaknya: sama dengan SIZE.ngunguk di lib/ngunguk-cegu/characters.js dan --u di css/asisten.css. */
export const ADIK = .68;
/** Bagian dari lebar kanvasnya: jarak telapak kaki ke tepi bawah kanvas, tinggi kanvas, dan setengah lebar badan yang padat. */
export const KAKI = .0928, TINGGI = 143 / 124, PADAT = .36;
/** Batu pijakan: sisi petaknya dalam persen lebar pulau (css/pulau.css: --batu), dan bagian petak yang benar-benar batu (elips). */
export const batu = n => Math.min(16.5, 108 / n);
const ELIPS = [.46, .28], SELA = .012, TEPI = [.11, .89];

const jepit = (x, a, b) => Math.max(a, Math.min(b, x));
/** Titik pada bagian t (0..1) dari panjang jalan setapak; sama dengan titik() di js/pulau.js. */
export function diJejak(J, t) {
  const P = J.map(([x, y]) => [x, y * RASIO]), d = [0]; for (let i = 1; i < P.length; i++) d.push(d[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const s = jepit(t, 0, 1) * d[d.length - 1]; let i = 1; while (i < d.length - 1 && d[i] < s) i++;
  const u = (s - d[i - 1]) / (d[i] - d[i - 1] || 1); return [J[i - 1][0] + (J[i][0] - J[i - 1][0]) * u, J[i - 1][1] + (J[i][1] - J[i - 1][1]) * u];
}
export const letakBatu = (J, n) => Array.from({ length: n }, (_, k) => diJejak(J, n === 1 ? .5 : (k + .5) / n));

/**
 * Tempat berdiri di belakang batu ke-k dari n batu di jalan setapak J (js/dunia-data.js: JEJAK).
 * → { ngunguk: [x, y], cegu: [x, y] }: tengah tepi bawah kanvas masing-masing, bagian 0..1 dari lebar dan tinggi gambar pulaunya.
 * Mereka berdiri berdampingan, celah di antara keduanya tepat di atas batunya; kaki mereka di atas tepi belakang setiap batu yang
 * ada di bawah badannya, jadi nomor batunya selalu terbaca.
 */
export function diBelakangBatu(J, n, k, lebar = LEBAR.pulau) {
  const B = letakBatu(J, n), S = batu(n) / 100, [ax, ay] = [ELIPS[0] * S, ELIPS[1] * S], [bx] = B[jepit(k, 0, n - 1)];
  const w = { ngunguk: lebar * ADIK, cegu: lebar }, r = { ngunguk: w.ngunguk * PADAT, cegu: w.cegu * PADAT };
  // berdampingan: tepi badan Ngunguk dan Cegu bertemu di atas tengah batunya; kalau itu keluar dari rumput pulaunya, keduanya digeser bersama
  let xn = bx - w.ngunguk * .4, xc = bx + w.cegu * .4; const geser = Math.max(0, TEPI[0] + r.ngunguk - xn) - Math.max(0, xc + r.cegu - TEPI[1]); xn += geser; xc += geser;
  const kaki = (x, rad) => {
    let y = Infinity; for (const [sx, sy] of B) if (Math.abs(sx - x) < ax + rad) y = Math.min(y, sy * RASIO - ay);
    if (y === Infinity) { let dekat = B[0]; for (const b of B) if (Math.abs(b[0] - x) < Math.abs(dekat[0] - x)) dekat = b; y = dekat[1] * RASIO - ay; }      // tidak ada batu di bawahnya: sejajar batu terdekat
    return y - SELA;
  };
  const jadi = (x, siapa) => [x, (kaki(x, r[siapa]) + KAKI * w[siapa]) / RASIO];
  return { ngunguk: jadi(xn, 'ngunguk'), cegu: jadi(xc, 'cegu') };
}
