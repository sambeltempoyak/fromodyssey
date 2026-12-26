// Koleksi (sejak 1.34): ikan dan buah endemik yang terbuka satu per satu seiring pelajaran yang Berta selesaikan.
//
//   js/koleksi-data.js   daftarnya, sudah urut dari yang paling umum ke yang paling langka; dibuat scripts/koleksi/pasang.py
//   js/koleksi.js        berkas ini: mana yang sudah miliknya, mana yang menunggu ditangkap, dan apa yang membuka sisanya
//   js/ruang-koleksi.js  halaman #/koleksi: ruangannya, raknya, dan kartunya
//   js/koleksi-cerita.js dan js/koleksi-kartu.js   isi kartunya; baru diunduh lewat muatIsi() waktu sebuah kartu dibuka
//
// Aturannya dua langkah (sejak 1.44; sebelumnya langkah pertama saja sudah cukup):
//   1. belajar     tiap pelajaran yang selesai melepas satu buah dan satu ikan baru ke permainannya. Tiga yang pertama hadiah: miliknya sejak awal, supaya
//                  permainannya bisa dimainkan sebelum pelajaran pertama. Jadi yang baru mulai datang dari pelajaran keempat. Pelajaran dari tema yang
//                  dibuat Claude ikut dihitung; kalau suatu hari ukurannya diganti (misalnya level XP), cukup ganti isi ukuran().
//   2. menangkap   yang baru masuk Koleksi kalau tertangkap: buahnya di Petik buah (js/mata-jitu/tangkap.js), ikannya di Tangkap ikan (js/mata-jitu/tangkap-ikan.js).
//                  Datangnya jarang dan bercahaya. Sampai tertangkap ia menunggu, dan tidak pernah hangus; kalau beberapa menunggu, datangnya satu per satu,
//                  menurut urutan daftarnya. Yang paling akhir tertangkap tetap bercahaya sampai ada yang lebih baru.
//
// Catatannya s.koleksi = { ikan: { id: ms }, buah: { id: ms } }: kapan tertangkapnya, atau 0 = sudah miliknya sebelum aturan ini. Selama catatan itu belum ada, miliknya
// dihitung dengan aturan lama, jadi tidak ada yang hilang waktu aplikasinya diperbarui. Catatannya ditulis tepat sebelum sesuatu berubah: sebelum sebuah
// pelajaran ditandai selesai (js/learn.js), dan waktu ada yang tertangkap (js/depan.js). Pelajarannya sendiri tidak pernah disentuh dari sini.
// Dua perangkat: digabung, tertangkap di salah satunya = miliknya (js/sync-merge.js). Id di luar daftar dibiarkan: mungkin dari versi yang lebih baru.
import { IKAN, BUAH } from './koleksi-data.js';

export const MODAL = 3;
export const DAFTAR = { ikan: IKAN, buah: BUAH };
/** Ukuran kemajuannya: jumlah pelajaran yang selesai. s = keadaan aplikasi (S()). */
export const ukuran = s => Object.values((s && s.lessons) || {}).filter(l => l && l.done).length;
/** Paling banyak berapa yang bisa jadi miliknya dengan pelajaran yang sudah selesai. */
export const jatah = (jenis, s) => Math.min(DAFTAR[jenis].length, Math.max(MODAL, ukuran(s)));

const peta = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
/** Catatan satu jenis; kalau belum ada: yang terbuka menurut aturan lama, bertanda 0. */
const catatan = (jenis, s) => peta((peta(s && s.koleksi) || {})[jenis]) || Object.fromEntries((DAFTAR[jenis] || []).slice(0, DAFTAR[jenis] ? jatah(jenis, s) : 0).map(x => [x.id, 0]));
/** Yang sudah miliknya, urut dari yang paling umum. */
export const terbuka = (jenis, s) => { const c = catatan(jenis, s); return DAFTAR[jenis].filter((x, i) => i < MODAL || x.id in c); };
/** Yang pelajarannya sudah selesai tetapi belum tertangkap, urut. Yang pertama inilah yang bisa muncul di permainannya. */
export const menunggu = (jenis, s) => { const milik = new Set(terbuka(jenis, s)); return DAFTAR[jenis].filter(x => !milik.has(x)).slice(0, Math.max(0, jatah(jenis, s) - milik.size)); };
/** Yang paling akhir jadi miliknya: ia yang bercahaya. null selama isinya baru tiga hadiah itu. */
export const terbaru = (jenis, s) => { const c = catatan(jenis, s), milik = terbuka(jenis, s); return milik.length > MODAL ? milik.reduce((a, b) => ((Number(c[b.id]) || 0) >= (Number(c[a.id]) || 0) ? b : a)) : null; };
/** Yang belum jadi miliknya, urut, dan apa yang membukanya: [{ x, perlu }]. perlu = 'tangkap' (tinggal ditangkap di permainannya) atau n (masih n pelajaran lagi). */
export function sisa(jenis, s) { const milik = new Set(terbuka(jenis, s)), bisa = jatah(jenis, s), selesai = ukuran(s); let k = milik.size; return DAFTAR[jenis].filter(x => !milik.has(x)).map(x => ({ x, perlu: ++k <= bisa ? 'tangkap' : k - selesai })); }
/** Kata-katanya dan jalannya, sama di Ruang dan di Rak. */
export const ajakBuka = (jenis, perlu) => (perlu === 'tangkap' ? { buah: 'Petik buahnya', ikan: 'Tangkap ikannya' }[jenis] : `Selesaikan ${perlu} pelajaran lagi`);
export const jalanBuka = (jenis, perlu) => (perlu === 'tangkap' ? '#/depan/' + jenis : '#/learn');

/** Satu kalimat di bawah judul Koleksi: langkah berikutnya. */
export function langkahBerikut(s) {
  const [b, i] = ['buah', 'ikan'].map(j => menunggu(j, s).length);
  if (b || i) return `${[b && b + ' buah', i && i + ' ikan'].filter(Boolean).join(' dan ')} baru menunggu ${i ? 'ditangkap' : 'dipetik'} di Main.`;
  if (!Object.keys(DAFTAR).some(j => sisa(j, s).length)) return 'Semuanya sudah terbuka. Lengkap!';
  return ukuran(s) < MODAL ? 'Tiga yang pertama hadiah. Buah dan ikan baru datang mulai pelajaran keempat.' : 'Selesaikan satu pelajaran lagi, lalu tangkap buah dan ikan barunya di Main.';
}

/** Tulis dulu apa yang sudah miliknya. Dipanggil sebelum jumlah pelajarannya bertambah: sejak itu yang baru harus ditangkap. */
export function tetapkan(s) { const k = { ...peta(s.koleksi) }; for (const j of Object.keys(DAFTAR)) k[j] = catatan(j, s); s.koleksi = k; }
/** Tertangkap! → true kalau memang ia yang sedang menunggu, dan sekarang jadi miliknya. */
export function dapat(jenis, id, s, kini = Date.now()) { if (!menunggu(jenis, s).some(x => x.id === id)) return false; tetapkan(s); s.koleksi[jenis] = { ...s.koleksi[jenis], [id]: kini }; return true; }
/** Gabungkan catatan dua perangkat (a, b = keadaannya sebelum digabung). → catatan, atau undefined kalau keduanya belum punya. Yang belum punya dihitung dari pelajarannya sendiri. */
export function gabung(a, b) {
  const A = peta(a && a.koleksi), B = peta(b && b.koleksi); if (!A && !B) return undefined; const k = { ...A };
  for (const j of new Set([...Object.keys(k), ...Object.keys(DAFTAR), ...Object.keys(B || {})])) { const m = k[j] = { ...catatan(j, a) }; for (const [id, t] of Object.entries(catatan(j, b))) { const u = Number(m[id]) || 0, v = Number(t) || 0; m[id] = u && v ? Math.min(u, v) : u || v; } }      // waktu yang sama di semua perangkat: tangkapan yang pertama
  return k;
}

/** Seberapa sering yang baru muncul: sekali dalam 20. Kalau sudah 20 yang lain lewat dan ia belum juga datang, peluangnya naik pelan-pelan: tidak ada yang harus menunggu berlama-lama. */
export const PELUANG = .05, SABAR = 20;
export const peluangBaru = sejak => Math.min(1, PELUANG * (1 + Math.max(0, sejak - SABAR)));

export const gambarKoleksi = (jenis, id) => new URL(`../assets/koleksi/${jenis}/${id}.png`, import.meta.url).href;
/** Status Daftar Merah IUCN dengan kata-kata. */
export const STATUS = {
  LC: 'Risiko rendah', NT: 'Hampir terancam', VU: 'Rentan', EN: 'Terancam', CR: 'Kritis', EW: 'Punah di alam liar', EX: 'Pernah dinyatakan punah', DD: 'Data belum cukup', NE: 'Belum dinilai',
};
/** Muat gambar-gambarnya; yang gagal dilewati. → [{ ...isi, img }] */
export const muatGambar = (jenis, isi) => Promise.all(isi.map(x => new Promise(r => { const img = new Image(); img.onload = () => r({ ...x, img }); img.onerror = () => r(null); img.src = gambarKoleksi(jenis, x.id); }))).then(a => a.filter(Boolean));

let bekal = null;
/** Isi semua kartu: { CERITA, KARTU, TEMPAT, MAKALAH, KUTIPAN }; bentuknya tertulis di kepala kedua berkasnya. Yang gagal diunduh boleh diminta lagi. */
export const muatIsi = () => bekal ||= Promise.all([import('./koleksi-cerita.js'), import('./koleksi-kartu.js')]).then(([a, b]) => ({ ...a, ...b })).catch(e => { bekal = null; throw e; });
/** Kartu kedua sebuah jenis: { judul, teks, sumber, foto, makalah }. Tiap buah punya sendiri (tab = nama tabnya); ikan memakai kartu tempat hidupnya (juga = tambahan kalimat untuk ikan itu saja). */
export const kartuDua = (D, id) => { const k = D.KARTU[id]; return k && (k.tempat ? { ...D.TEMPAT[k.tempat], juga: k.juga } : k.dua); };
