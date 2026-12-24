// Dua dunia (sejak 1.23): Main dan Kerja, ditambah Aku. Ini satu-satunya tempat susunan aplikasi ditulis.
//
//   Main   bermain: Belajar (kepulauan pelajaran) dan Koleksi (#/koleksi, sejak 1.34: ruang bibit dan akuarium, js/ruang-koleksi.js). Permainan buah dan Ngobrol ada di air terjun (js/depan.js), di luar kedua dunia ini.
//   Kerja  urusan serius: Kemah (#/kerja) membuka ke Peluang, Peta, Baca, Berkas. Kanvas (lemari artifak) ada di dalam Berkas.
//   Aku    profil dan setelan; pintunya gir kecil di atas, bukan dunia ketiga.
//
// Sejak 1.33 tidak ada dok di bawah. Dunianya tiga pulau berjajar, kiri ke kanan: Belajar, Mata Jitu (air terjun, js/depan.js), Kerja (Kemah).
// Ngunguk & Cegu melompat dari satu pulau ke pulau lain (js/pintu.js), dan di kiri atas selalu ada dua tombol: pulau yang bisa dilompati dari
// halaman ini (jalanKeluar di bawah; tombolnya di index.html, dipilih js/bingkai.js). Ruang-ruang Kerja dibuka dari Kemah: posnya diketuk, atau
// salah satu dari mereka ditaruh di situ (js/kerja.js, js/pindah.js).
// Menambah ruang di Kerja: tulis di SISI dan NAMA di sini, satu pos di gambar Kemah (scripts/dunia/kemah.py, js/dunia-data.js), satu `case` di
// js/app.js, dan kalau mau papan nama: PAPAN di js/tempat.js. tests/pindah.test.mjs menjaga supaya index.html dan berkas ini tetap sama.
//
// Alamat lama tidak pernah dihapus (#/kanvas, #/ngobrol, #/radar/…): tautan di dialog, di Drive, dan di percakapan Claude tetap jalan.
//
// Rimba (#/home), rumah lama Ngunguk & Cegu, disimpan dulu sejak 1.32: tidak ada di dok, dan alamatnya membuka air terjun (DISIMPAN di js/app.js).
// Halamannya tidak dihapus. Mengembalikannya: tambahkan 'home' ke `ruang` Main dan `home: 'Rimba'` ke NAMA di sini, beri ia pintu (misalnya
// kapsul kelima di air terjun, js/depan.js; ikonnya assets/dunia/ikon/rimba.webp), lalu kosongkan DISIMPAN.

export const SISI = [
  { id: 'main', nama: 'Main', ikon: '🪁', ke: 'learn', ruang: ['learn', 'koleksi'] },
  { id: 'kerja', nama: 'Kerja', ikon: '🧭', ke: 'kerja', ruang: ['radar', 'peta', 'read', 'files'] },
  { id: 'aku', nama: 'Aku', ikon: '🌺', ke: 'settings', ruang: [] },
];
export const NAMA = {
  learn: 'Belajar', koleksi: 'Koleksi', kerja: 'Kemah', radar: 'Peluang', peta: 'Peta', read: 'Baca', files: 'Berkas', settings: 'Aku',
};
/** Halaman yang tinggal di dalam ruang lain. */
export const INDUK = { lesson: 'learn', kanvas: 'files', perjalanan: 'settings', connect: 'settings' };
/** Urutan semua ruang, kiri ke kanan; menentukan arah Ngunguk & Cegu mengantar. */
export const URUT = SISI.flatMap(s => s.ruang.includes(s.ke) ? s.ruang : [s.ke, ...s.ruang]);

export const sisiDari = page => SISI.find(s => s.ke === page || s.ruang.includes(page)) || null;
/** Apakah `page` meja depan sebuah sisi (bukan salah satu ruangnya)? Dari meja, masuk ke ruang = masuk lebih dalam. */
export const mejaDari = page => { const s = sisiDari(page); return s && s.ke !== page && !s.ruang.includes(s.ke) ? s.ke : null; };

/** Tiga pulau, kiri ke kanan seperti letaknya di dunia; nama yang tampil di tombolnya. Melompat ke yang di kiri = ke kiri. */
export const PULAU3 = ['learn', 'depan', 'kerja'];
export const NAMA_PULAU = { learn: 'Belajar', depan: 'Mata Jitu', kerja: 'Kerja' };
/** Tempat yang dilompati, kiri ke kanan. Koleksi ada di sebelah kiri Belajar dan tidak punya tombol pulau sendiri: pintunya kapsul Koleksi di air terjun. */
export const LOMPAT = ['koleksi', ...PULAU3];
/** Alamat → tempatnya kalau alamat itu memang muka sebuah pulau (#/koleksi, #/learn, #/depan, #/kerja), selain itu null. */
export const pulauDari = hash => { const [a, b] = String(hash || '').replace(/^#\/?/, '').split('/'), p = a || 'depan'; return LOMPAT.includes(p) && !b ? p : null; };
/** Dua tombol pulau di kiri atas: ke mana bisa melompat dari halaman ini, kiri ke kanan. `terakhir` = dunia yang terakhir dibuka ('main' | 'kerja'),
    dipakai halaman yang bukan milik keduanya (Aku, Buku Perjalanan). Di air terjun sendiri bilah atas tidak tampil. */
export function jalanKeluar(hash, terakhir = 'main') {
  const p = pulauDari(hash); if (p === 'learn') return ['depan', 'kerja']; if (p === 'kerja' || p === 'koleksi') return ['learn', 'depan'];
  const s = sisiDari(tempat(hash).page);
  if (s && s.id === 'main') return ['learn', 'depan'];                  // di dalam Belajar: pelajaran, catatan, tema
  if (s && s.id === 'kerja') return ['depan', 'kerja'];                 // di salah satu ruang Kerja: pulang ke Kemah, atau ke air terjun
  return terakhir === 'kerja' ? ['depan', 'kerja'] : ['learn', 'depan'];
}

/** Dua bagian Berkas: berkas di Drive dan lemari artifak (alamatnya tetap #/kanvas). */
export const tabBerkas = kini => `<nav class="tabs" aria-label="Bagian Berkas">${[['files', 'Berkasku'], ['kanvas', 'Lemari artifak']].map(([k, l]) => `<a href="#/${k}"${k === kini ? ' class="on" aria-current="page"' : ''}>${l}</a>`).join('')}</nav>`;

/** Alamat → { asal, bagian: dua bagian pertama alamatnya, page: ruangnya, i: urutannya, dalam: apakah lebih dalam dari muka ruang }. */
export function tempat(hash) {
  const [asal, a] = (String(hash || '').replace(/^#\/?/, '') || 'learn').split('/'), page = INDUK[asal] || asal;
  return { asal, bagian: a || '', page, i: URUT.indexOf(page), dalam: ['lesson', 'ngobrol', 'perjalanan'].includes(asal) || (asal === 'radar' && a === 'item') || (asal === 'read' && a === 'paper') || (asal === 'learn' && (a === 'buku' || a === 'tema')) };
}
