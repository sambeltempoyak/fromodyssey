// Kunang-kunang di pulau yang sedang di layar (sejak 1.30). Berkas ini hanya menghitung: di mana tiap ekor berada dan seberapa terang.
// Yang melukisnya js/hidup.js, di dalam gambar pulaunya, jadi mereka lewat di belakang pohon dan menerangi daun di dekatnya.
//
// Tiap ekor melayang di ruang pulaunya sendiri (u = ke kanan layar, v = menjauh, t = tinggi; satuan yang sama dengan scripts/dunia/).
// Jalurnya jumlah beberapa ayunan yang periodenya tidak pernah bertemu, jadi tidak terasa berulang.

export const BANYAK = 6;                                   // paling banyak dalam satu gambar; shader di js/hidup.js memakai angka ini
const E = 31 * Math.PI / 180, SIN = Math.sin(E), COS = Math.cos(E);      // tinggi kamera perender
/** Kamera perender (scripts/dunia/pulau.py): lebar gambar dalam satuan, tinggi : lebar, tinggi titik yang dilihat. */
export const KAMERA = { L: 3.05, R: 1.10, z: .578 };

/** Titik di pulau ke letaknya di gambar: [x, y] dalam bagian 0..1, dan seberapa dekat ke kamera, skala yang sama dengan peta datanya (merah). */
export function diGambar(u, v, t, K = KAMERA) {
  return [.5 + u / K.L, .5 - ((t - K.z) * COS + v * SIN) / K.L / K.R, .5 + ((t - K.z) * SIN - v * COS) / 4];
}

const acak = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const halus = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Ekor ke-i pada detik `d`: { x, y, dekat, terang (0..1) }. `benih` membedakan pulau yang satu dari yang lain. */
export function kunang(i, d, benih = 0) {
  const a = k => acak(i + 1 + benih * 17, k), ayun = (k, p) => .68 * Math.sin(d * p * (.8 + .4 * a(k)) + 6.283 * a(k + 1)) + .32 * Math.sin(d * p * (1.9 + .7 * a(k + 2)) + 6.283 * a(k + 3));
  const sudut = 6.283 * ((i + .5) / BANYAK + .11 * benih), jauh = .34 + .34 * a(20);                   // tersebar mengelilingi pulau, tidak berkerumun; dua di antaranya terbang setinggi tajuk
  const u = Math.cos(sudut) * jauh * 1.25 + .27 * ayun(1, .23), v = Math.sin(sudut) * jauh + .24 * ayun(5, .19), t = (i % 3 ? .34 : .80) + .26 * a(21) + .13 * ayun(9, .37) + .012 * Math.sin(d * 2.3 + i);
  const [x, y, dekat] = diGambar(u, v, t), p = 3.6 + 2.8 * a(22), f = (d / p + a(23)) % 1;              // berkedip pelan: menyala, bertahan sebentar, padam
  return { x, y, dekat, terang: halus(0, .16, f) * (1 - halus(.34, .66, f)) };
}
