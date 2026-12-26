// baru.js: yang baru dari Koleksi di kedua permainan (sejak 1.44). Buah dan ikan yang pelajarannya sudah selesai tetapi belum tertangkap muncul di sini, jarang dan
// bercahaya terang; begitu tertangkap ia masuk Koleksi, lalu datang sesering yang lain. Yang paling akhir tertangkap tetap bercahaya, lebih lembut, sampai
// ada yang lebih baru. Aturan siapa yang menunggu ada di js/koleksi.js; berkas ini hanya mengatur gilirannya, cahayanya, dan barisnya di kartu akhir.
//
//   const B = new Baru('buah', K, x => …)   K dari js/depan.js: { emas: id yang terakhir tertangkap, awal: yang menunggu, { id, nama, latin, img } atau null, peluang(n),
//                                           dapat(id), berikut() → janji yang menunggu sesudahnya, alamat(id) }; tanpa K tidak ada yang baru.
//                                           Fungsi ketiga dipanggil begitu gambarnya siap dipakai.
//   B.id · B.emas · B.giliran(tampak)       siapa yang baru, siapa yang tetap bercahaya, dan apakah yang muncul berikutnya si baru itu
//   B.dapat() · B.pulang()                  tertangkap · lolos: giliran berikutnya pasti ia lagi
//   const C = cahaya(px); sinari(g, C, …)   di belakang bendanya; kilaui(g, C, …) di depannya
//   barisBaru(wadah, B)                     "Masuk Koleksi" di kartu akhir, dengan pintu ke kartunya
const TAU = Math.PI * 2, lewat = {};      // lewat: berapa yang lain sudah lewat sejak si baru terakhir tampak, per jenis. Diingat selama aplikasinya terbuka, jadi ronde pendek pun dihitung

export class Baru {
  constructor(jenis, K, siap = () => {}) { this.jenis = jenis; this.K = K || null; this.siap = siap; this.emas = K ? K.emas : null; this.isi = null; this.janji = false; this.dapatan = []; this.tutup = false; if (K && K.awal) { siap(K.awal); this.isi = K.awal; } }
  get id() { return this.isi ? this.isi.id : null; }
  minta() { this.isi = null; if (this.K) this.K.berikut().then(x => { if (x && !this.tutup) { this.siap(x); this.isi = x; } }).catch(e => console.warn('yang baru', e)); }
  /** Dipanggil tiap kali satu buah tumbuh atau satu ikan melompat. tampak = si baru sedang ada di layar: ia tidak pernah berdua. */
  giliran(tampak, rnd = Math.random) {
    if (!this.isi || tampak) return false; const n = lewat[this.jenis] || 0;
    if (this.janji || rnd() < this.K.peluang(n)) { this.janji = false; lewat[this.jenis] = 0; return true; } lewat[this.jenis] = n + 1; return false;
  }
  pulang() { this.janji = true; }
  /** → yang baru saja tertangkap. Sejak ini ia yang bercahaya lembut, dan yang menunggu berikutnya boleh datang. */
  dapat() { const x = this.isi; if (!x) return null; this.K.dapat(x.id); this.emas = x.id; this.dapatan.push(x); this.minta(); return x; }
  /** Ronde baru. */
  ulang() { this.dapatan = []; }
}

/* ---------- cahayanya: tiga gambar yang dilukis sekali, lalu hanya diputar dan dibesarkan ---------- */
const kanvas = r => { const c = document.createElement('canvas'); c.width = c.height = Math.max(2, Math.ceil(r * 2)); const g = c.getContext('2d'); g.translate(c.width / 2, c.height / 2); return [c, g]; };
/** px = jari-jari auranya dalam piksel kanvas tempat ia akan digambar. */
export function cahaya(px) {
  const R = Math.min(190, Math.max(40, px)), [aura, a] = kanvas(R), q = a.createRadialGradient(0, 0, 0, 0, 0, R);
  for (const [u, w] of [[0, '255,253,240,1'], [.36, '255,246,204,.97'], [.56, '255,224,122,.76'], [.78, '255,194,78,.30'], [1, '255,170,48,0']]) q.addColorStop(u, `rgba(${w})`); a.fillStyle = q; a.fillRect(-R, -R, R * 2, R * 2);
  // sinarnya: 14 berkas panjang dan pendek yang memudar di ujungnya; tepinya dilunakkan dengan menumpuk beberapa lebar yang tipis
  const P = R * 1.62, [sinar, s] = kanvas(P), pudar = p => { const w = s.createRadialGradient(0, 0, R * .30, 0, 0, p); w.addColorStop(0, 'rgba(255,250,222,.36)'); w.addColorStop(.55, 'rgba(255,226,130,.22)'); w.addColorStop(1, 'rgba(255,196,80,0)'); return w; }, beda = [1, .72, .90, .66, .96, .78, .86];
  for (let i = 0; i < 14; i++) { const f = i / 14 * TAU, p = P * beda[i * 3 % 7], l = i % 2 ? .075 : .125; s.fillStyle = pudar(p); for (let k = 1; k <= 5; k++) { const b = l * k / 5; s.beginPath(); s.moveTo(0, 0); s.arc(0, 0, p, f - b, f + b); s.closePath(); s.fill(); } }
  // kilau bersudut empat
  const r = Math.max(8, R * .22), [kilau, c] = kanvas(r), h = c.createRadialGradient(0, 0, 0, 0, 0, r * .62); h.addColorStop(0, 'rgba(255,238,170,.85)'); h.addColorStop(1, 'rgba(255,214,110,0)'); c.fillStyle = h; c.fillRect(-r, -r, r * 2, r * 2);
  c.fillStyle = '#FFFDF2'; c.beginPath(); c.moveTo(r * .96, 0); for (let i = 1; i <= 4; i++) c.quadraticCurveTo(0, 0, Math.cos(i / 4 * TAU) * r * .96, Math.sin(i / 4 * TAU) * r * .96); c.fill();
  return { aura, sinar, kilau };
}
const gambar = (g, c, l) => g.drawImage(c, -l / 2, -l / 2, l, l);
/** Di belakang bendanya. r = jari-jarinya; baru = terang dengan sinar yang berputar pelan, selain itu lingkaran lembut; kuat 0..1; inti = seberapa terang tengahnya (dikecilkan kalau ada
 *  boneka di baliknya: mereka di kanvas yang lebih bawah); diam = tanpa gerak. */
export function sinari(g, C, x, y, r, t, { baru = false, kuat = 1, inti = 1, diam = false } = {}) {
  if (kuat <= .01) return; if (diam) t = 0; const a0 = g.globalAlpha, n = 1 + (baru ? .07 : .04) * Math.sin(t * (baru ? 3.1 : 1.9)); g.save(); g.translate(x, y);
  if (baru) for (const [f, k, a] of [[t * .42, 3.24, 1], [.22 - t * .27, 2.62, .75]]) { g.save(); g.rotate(f); g.globalAlpha = a0 * kuat * a; gambar(g, C.sinar, r * k * n); g.restore(); }
  g.globalAlpha = a0 * kuat * inti * (baru ? 1 : .92); gambar(g, C.aura, r * (baru ? 2 : 2.7) * n); g.restore(); g.globalAlpha = a0;
}
const acak = (i, s) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
/** Di depan bendanya: kilau kecil yang menyala bergantian di tepinya. */
export function kilaui(g, C, x, y, r, t, { baru = false, kuat = 1, diam = false } = {}) {
  const a0 = g.globalAlpha; for (let i = 0, n = baru ? 6 : 3; i < n; i++) {
    const v = diam ? .5 + i : t * (baru ? .62 : .34) + i / n, k = Math.floor(v), u = v - k, f = acak(i, k) * TAU, d = r * (.52 + .40 * acak(i, k + .5)), b = Math.sin(Math.PI * u), l = r * (baru ? .46 : .34) * (.55 + .45 * acak(k, i)) * b; if (b < .04) continue;
    g.save(); g.globalAlpha = a0 * kuat * Math.min(1, b * 1.6); g.translate(x + Math.cos(f) * d, y + Math.sin(f) * d * .92); g.rotate(u * .5); gambar(g, C.kilau, l); g.restore();
  } g.globalAlpha = a0;
}

/** Baris di kartu akhir untuk tiap yang baru tertangkap di ronde ini. Kosong = tidak ada barisnya. */
export function barisBaru(wadah, B) {
  wadah.textContent = ''; wadah.hidden = !B.dapatan.length;
  for (const x of B.dapatan) {
    const a = document.createElement('a'), s = document.createElement('span'), i = new Image(), b = document.createElement('b'), k = document.createElement('small'); a.className = 'tk-baru'; a.href = B.K.alamat(x.id); i.src = x.img.src; i.alt = ''; s.append(i); b.textContent = x.nama; k.textContent = 'Masuk Koleksi. Lihat kartunya'; b.append(k); a.append(s, b); wadah.append(a);
  }
}
