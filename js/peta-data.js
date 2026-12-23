// Data untuk Peta perjalanan. Murni (tanpa DOM/Drive), diuji di tests/peta.test.mjs.
// Profil lengkap Berta TIDAK di repo (repo publik): ada di Drive, 99 Sistem/peta-profil.json. Yang di sini hanya
// bawaan dari profil publik (config/profil.md), dipakai kalau belum masuk atau berkasnya belum ada.
// Skema: { version, updated, sekarang, kini:{tahun,isi[],lapangan[]}, pos:[{id,judul,tahun,jenis,tempat,isi[],lapangan[]}],
//          lapangan:[{id,nama,wilayah,lat,lon,tahun,judul,peran}], luar:[{nama,tahun,judul}],
//          bekal:{tulisan[],hibah[],panggung[]} } dengan butir bekal {judul,tahun,tempat,url}
export const JENIS = { belajar: ['🎓', 'Studi'], kerja: ['🌿', 'Kerja'], riset: ['🔎', 'Riset'], karya: ['✍️', 'Karya'] };
export const RAK = { tulisan: ['✍️', 'Tulisan'], hibah: ['🌺', 'Hibah & penghargaan'], panggung: ['🎙', 'Konferensi & lokakarya'] };

export const BAWAAN = {
  sekarang: 'Research, KM & Campaign Manager, Sokola',
  pos: [
    { id: 'awal-ui', judul: 'S1 Antropologi, Universitas Indonesia', tahun: '', jenis: 'belajar' },
    { id: 'awal-sokola', judul: 'Sokola Institute: pendidikan masyarakat adat', tahun: '', jenis: 'kerja' },
    { id: 'awal-uva', judul: 'Asisten riset proyek doktoral UvA (Orang Rimba)', tahun: '', jenis: 'riset', lapangan: ['bukit-duabelas'] },
    { id: 'awal-anu', judul: 'Master of Anthropology & Planetary Futures, ANU', tahun: '2026', jenis: 'belajar' },
  ],
  lapangan: [
    { id: 'bukit-duabelas', nama: 'Bukit Duabelas', wilayah: 'Jambi', lat: -1.95, lon: 102.75, judul: 'Orang Rimba' },
    { id: 'semarang', nama: 'Semarang', wilayah: 'Jawa Tengah', lat: -6.99, lon: 110.42, judul: 'Kelompok perempuan pengelola sampah' },
    { id: 'sodan', nama: 'Kampung Sodan', wilayah: 'Sumba', lat: -9.72, lon: 119.38, judul: 'Kelompok perempuan' },
  ],
};

const teks = (v, n = 300) => (typeof v === 'string' || typeof v === 'number' ? String(v).trim().slice(0, n) : '');
const larik = v => (Array.isArray(v) ? v : []).filter(x => x && typeof x === 'object');
const daftar = v => (Array.isArray(v) ? v : []).map(x => teks(x, 400)).filter(Boolean);
const tautan = v => (/^https:\/\//i.test(teks(v, 600)) ? teks(v, 600) : '');

/** Rapikan isi berkas Drive. Bagian yang rusak dibuang, bukan membuat halaman gagal. Null kalau bukan profil. */
export function rapikan(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.pos)) return null;
  const lapangan = larik(raw.lapangan).map(l => ({ id: teks(l.id, 60), nama: teks(l.nama, 80), wilayah: teks(l.wilayah, 80), lat: Number(l.lat), lon: Number(l.lon), tahun: teks(l.tahun, 40), judul: teks(l.judul), peran: teks(l.peran) }))
    .filter(l => l.id && l.nama && l.lat >= -11.5 && l.lat <= 6.5 && l.lon >= 94.5 && l.lon <= 141.5);
  const ada = new Set(lapangan.map(l => l.id));
  const k = raw.kini && typeof raw.kini === 'object' ? raw.kini : {};
  const b = raw.bekal && typeof raw.bekal === 'object' ? raw.bekal : {};
  return {
    updated: teks(raw.updated, 20), sekarang: teks(raw.sekarang, 160),
    kini: { tahun: teks(k.tahun, 40), isi: daftar(k.isi), lapangan: daftar(k.lapangan).filter(id => ada.has(id)) },
    pos: larik(raw.pos).map(p => ({ id: teks(p.id, 60), judul: teks(p.judul, 160), tahun: teks(p.tahun, 40), jenis: JENIS[p.jenis] ? p.jenis : 'kerja', tempat: teks(p.tempat, 100), isi: daftar(p.isi), lapangan: daftar(p.lapangan).filter(id => ada.has(id)) })).filter(p => p.id && p.judul),
    lapangan,
    luar: larik(raw.luar).map(l => ({ nama: teks(l.nama, 80), tahun: teks(l.tahun, 40), judul: teks(l.judul) })).filter(l => l.nama),
    bekal: Object.fromEntries(Object.keys(RAK).map(k => [k, larik(b[k]).map(x => ({ judul: teks(x.judul), tahun: teks(x.tahun, 40), tempat: teks(x.tempat, 160), url: tautan(x.url) })).filter(x => x.judul)])),
  };
}

/** Peta yang tampil. Suntingan Berta (simpanan.edited) selalu menang; rincian dari profil ditempelkan lewat id. */
export function susun(simpanan, profil) {
  const s = simpanan && typeof simpanan === 'object' ? simpanan : {};
  const dasar = profil || rapikan(BAWAAN);
  const rinci = new Map(dasar.pos.map(p => [p.id, p]));
  const milikku = s.edited && Array.isArray(s.pos);
  const pos = milikku ? s.pos.filter(p => p && typeof p === 'object').map(p => ({ tempat: '', isi: [], lapangan: [], ...rinci.get(p.id), ...p })) : dasar.pos;
  const punya = new Set(pos.map(p => p.id));
  const tetap = !s.sekarang || s.sekarang === dasar.sekarang;   // posisi yang ia ganti sendiri tidak memakai rincian lama
  return {
    ...dasar, pos, kini: tetap ? dasar.kini : { tahun: '', isi: [], lapangan: [] }, puncak: s.puncak || 'PhD berdana penuh', sekarang: s.sekarang || dasar.sekarang || BAWAAN.sekarang,
    belumDipasang: milikku ? dasar.pos.filter(p => !punya.has(p.id)) : [],
  };
}

/** Gabungkan titik yang jaraknya di layar kurang dari `jarak` px. titik: [{id,x,y}] */
export function kelompok(titik, jarak = 38) {
  const g = titik.map(t => ({ x: t.x, y: t.y, isi: [t] }));
  for (;;) {
    let dekat = null, d = jarak;
    for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) {
      const r = Math.hypot(g[i].x - g[j].x, g[i].y - g[j].y);
      if (r < d) { d = r; dekat = [i, j]; }
    }
    if (!dekat) return g;
    const [a, b] = [g[dekat[0]], g[dekat[1]]], n = a.isi.length + b.isi.length;
    a.x = (a.x * a.isi.length + b.x * b.isi.length) / n; a.y = (a.y * a.isi.length + b.y * b.isi.length) / n;
    a.isi.push(...b.isi); g.splice(dekat[1], 1);
  }
}

/** Kotak pandang {x,y,w,h} yang memuat semua titik peta, dengan perbandingan `rasio` (lebar/tinggi). */
export function bingkai(titik, rasio, { tepi = 12, minW = 60 } = {}) {
  const xs = titik.map(t => t.x), ys = titik.map(t => t.y);
  const x0 = Math.min(...xs) - tepi, x1 = Math.max(...xs) + tepi, y0 = Math.min(...ys) - tepi, y1 = Math.max(...ys) + tepi;
  const w = Math.max(x1 - x0, (y1 - y0) * rasio, minW), h = w / rasio;
  return { x: (x0 + x1) / 2 - w / 2, y: (y0 + y1) / 2 - h / 2, w, h };
}

/** Bekal sebagai teks polos, siap ditempel ke CV atau formulir lamaran. */
export function bekalTeks(bekal) {
  return Object.entries(RAK).filter(([k]) => bekal?.[k]?.length).map(([k, [, nama]]) =>
    nama + '\n' + bekal[k].map(x => '- ' + [x.tahun, x.judul, x.tempat].filter(Boolean).join(' · ') + (x.url ? `\n  ${x.url}` : '')).join('\n')).join('\n\n');
}
