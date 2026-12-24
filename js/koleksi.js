// Koleksi (sejak 1.34): ikan dan buah endemik yang terbuka satu per satu seiring pelajaran yang Berta selesaikan.
//
//   js/koleksi-data.js   daftarnya, sudah urut dari yang paling umum ke yang paling langka; dibuat scripts/koleksi/pasang.py
//   js/koleksi.js        berkas ini: berapa yang sudah terbuka. Hanya membaca progres Berta, tidak pernah menulisnya
//   js/ruang-koleksi.js  halaman #/koleksi: rak bibit dan akuarium
//
// Aturannya: satu pelajaran selesai = satu ikan dan satu buah. Tiga yang pertama terbuka sejak awal, supaya permainannya bisa dimainkan
// sebelum pelajaran pertama; sesudah itu jumlahnya persis sama dengan jumlah pelajaran yang selesai (10 pelajaran = 10 ikan, 10 buah).
// Pelajaran dari tema yang dibuat Claude ikut dihitung. Kalau suatu hari ukurannya diganti (misalnya level XP), cukup ganti isi ukuran().
import { IKAN, BUAH } from './koleksi-data.js';

export const MODAL = 3;
export const DAFTAR = { ikan: IKAN, buah: BUAH };
/** Ukuran kemajuannya: jumlah pelajaran yang selesai. s = keadaan aplikasi (S()). */
export const ukuran = s => Object.values((s && s.lessons) || {}).filter(l => l && l.done).length;
export const berapa = (jenis, s) => Math.min(DAFTAR[jenis].length, Math.max(MODAL, ukuran(s)));
/** Yang sudah terbuka, urut dari yang paling umum. */
export const terbuka = (jenis, s) => DAFTAR[jenis].slice(0, berapa(jenis, s));
export const gambarKoleksi = (jenis, id) => new URL(`../assets/koleksi/${jenis}/${id}.png`, import.meta.url).href;
/** Status Daftar Merah IUCN dengan kata-kata. */
export const STATUS = {
  LC: 'Risiko rendah', NT: 'Hampir terancam', VU: 'Rentan', EN: 'Terancam', CR: 'Kritis', EW: 'Punah di alam liar', EX: 'Pernah dinyatakan punah', DD: 'Data belum cukup', NE: 'Belum dinilai',
};
/** Muat gambar-gambarnya; yang gagal dilewati. → [{ ...isi, img }] */
export const muatGambar = (jenis, isi) => Promise.all(isi.map(x => new Promise(r => { const img = new Image(); img.onload = () => r({ ...x, img }); img.onerror = () => r(null); img.src = gambarKoleksi(jenis, x.id); }))).then(a => a.filter(Boolean));
