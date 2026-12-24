// Dua dunia (sejak 1.23): Main dan Kerja, ditambah Aku. Ini satu-satunya tempat susunan aplikasi ditulis.
//
//   Main   bermain: Belajar (kepulauan pelajaran) dan Rimba, rumah Ngunguk & Cegu. Ngobrol ada di dalam Rimba.
//   Kerja  urusan serius: Kemah (#/kerja) membuka ke Peluang, Peta, Baca, Berkas. Kanvas (lemari artifak) ada di dalam Berkas.
//   Aku    profil dan setelan; pintunya gir kecil di atas, bukan dunia ketiga.
//
// Sejak 1.29 tidak ada menu samping: dok di bawah hanya memuat ruang di dunia yang sedang dibuka, plus satu tombol ke dunia satunya (js/bingkai.js).
// Menambah ruang (misalnya satu permainan lagi di Main): tulis di SISI dan NAMA di sini, tambah satu baris di dok index.html (ikonnya di
// assets/dunia/ikon/), satu `case` di js/app.js, dan kalau mau papan nama: PAPAN di js/tempat.js.
// tests/pindah.test.mjs menjaga supaya index.html dan berkas ini tetap sama.
//
// Alamat lama tidak pernah dihapus (#/kanvas, #/ngobrol, #/radar/…): tautan di dialog, di Drive, dan di percakapan Claude tetap jalan.

export const SISI = [
  { id: 'main', nama: 'Main', ikon: '🪁', ke: 'learn', ruang: ['learn', 'home'] },
  { id: 'kerja', nama: 'Kerja', ikon: '🧭', ke: 'kerja', ruang: ['radar', 'peta', 'read', 'files'] },
  { id: 'aku', nama: 'Aku', ikon: '🌺', ke: 'settings', ruang: [] },
];
export const NAMA = {
  learn: 'Belajar', home: 'Rimba', kerja: 'Kemah', radar: 'Peluang', peta: 'Peta', read: 'Baca', files: 'Berkas', settings: 'Aku',
};
/** Halaman yang tinggal di dalam ruang lain. */
export const INDUK = { lesson: 'learn', ngobrol: 'home', kanvas: 'files', perjalanan: 'settings', connect: 'settings' };
/** Urutan semua ruang, kiri ke kanan; menentukan arah Ngunguk & Cegu mengantar. */
export const URUT = SISI.flatMap(s => s.ruang.includes(s.ke) ? s.ruang : [s.ke, ...s.ruang]);

export const sisiDari = page => SISI.find(s => s.ke === page || s.ruang.includes(page)) || null;
/** Apakah `page` meja depan sebuah sisi (bukan salah satu ruangnya)? Dari meja, masuk ke ruang = masuk lebih dalam. */
export const mejaDari = page => { const s = sisiDari(page); return s && s.ke !== page && !s.ruang.includes(s.ke) ? s.ke : null; };

/** Dua bagian Berkas: berkas di Drive dan lemari artifak (alamatnya tetap #/kanvas). */
export const tabBerkas = kini => `<nav class="tabs" aria-label="Bagian Berkas">${[['files', 'Berkasku'], ['kanvas', 'Lemari artifak']].map(([k, l]) => `<a href="#/${k}"${k === kini ? ' class="on" aria-current="page"' : ''}>${l}</a>`).join('')}</nav>`;

/** Alamat → { asal, bagian: dua bagian pertama alamatnya, page: ruangnya, i: urutannya, dalam: apakah lebih dalam dari muka ruang }. */
export function tempat(hash) {
  const [asal, a] = (String(hash || '').replace(/^#\/?/, '') || 'learn').split('/'), page = INDUK[asal] || asal;
  return { asal, bagian: a || '', page, i: URUT.indexOf(page), dalam: ['lesson', 'ngobrol', 'perjalanan'].includes(asal) || (asal === 'radar' && a === 'item') || (asal === 'read' && a === 'paper') || (asal === 'learn' && (a === 'buku' || a === 'tema')) };
}
