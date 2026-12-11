// Menggabungkan progres Belajar dari dua perangkat (HP + laptop) tanpa ada yang hilang.
// Murni (tanpa DOM/Drive), diuji di tests/sync-merge.test.mjs.
//
// Kenapa: progres disimpan per perangkat (localStorage) lalu dikirim utuh ke Drive (progress.json).
// Dulu yang terakhir menulis yang menang, jadi perangkat yang belum dipakai belajar (mis. laptop)
// bisa menimpa pelajaran yang diselesaikan di HP, dan Buku Perjalanan ditulis dari data yang basi.
// Sekarang bagian Belajar selalu DIGABUNG: pelajaran selesai di salah satu perangkat = selesai.

const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const arr = v => (Array.isArray(v) ? v : []);
const later = (a, b) => (String(a || '') >= String(b || '') ? a : b);

/** Gabungkan bagian Belajar dari `other` ke salinan `mine`. Mengembalikan {state, changed}. */
export function mergeLearning(mine, other) {
  const a = obj(mine), b = obj(other);
  const out = { ...a };

  // pelajaran: selesai kalau selesai di salah satu; nilai terbaik = yang tertinggi; tanggal = yang terbaru
  const lessons = { ...obj(a.lessons) };
  for (const [id, r] of Object.entries(obj(b.lessons))) {
    const l = lessons[id];
    if (!l) { lessons[id] = { ...r }; continue; }
    lessons[id] = {
      ...l, ...r,
      done: !!(l.done || r.done),
      best: Math.max(Number(l.best) || 0, Number(r.best) || 0),
      at: later(l.at, r.at),
    };
  }
  out.lessons = lessons;

  // catatan refleksi: per langkah, yang paling baru menang
  const notes = { ...obj(a.notes) };
  for (const [k, v] of Object.entries(obj(b.notes))) {
    if (!notes[k] || String(obj(v).at || '') > String(obj(notes[k]).at || '')) notes[k] = v;
  }
  out.notes = notes;

  // bacaan yang dicentang: gabungan
  out.readDone = { ...obj(b.readDone), ...obj(a.readDone) };

  // XP per hari: ambil yang lebih besar tiap hari (hari yang sama di dua perangkat tidak dijumlah dua kali)
  const activity = { ...obj(a.activity) };
  for (const [d, x] of Object.entries(obj(b.activity))) activity[d] = Math.max(Number(activity[d]) || 0, Number(x) || 0);
  out.activity = activity;
  const sumAct = Object.values(activity).reduce((s, x) => s + (Number(x) || 0), 0);
  out.xp = Math.max(Number(a.xp) || 0, Number(b.xp) || 0, sumAct);

  // runtutan: yang terakhir belajar paling baru; kalau sama harinya, yang lebih panjang
  const sa = obj(a.streak), sb = obj(b.streak);
  if (String(sb.last || '') > String(sa.last || '')) out.streak = { ...sb };
  else if (sb.last && sb.last === sa.last) out.streak = { count: Math.max(Number(sa.count) || 0, Number(sb.count) || 0), last: sa.last };
  else out.streak = { count: Number(sa.count) || 0, last: sa.last || null };

  // soal untuk diulang: gabungan unik per (pelajaran, langkah), jatuh tempo paling awal
  const rev = new Map();
  for (const r of [...arr(a.review), ...arr(b.review)]) {
    if (!r || r.lesson == null) continue;
    const k = r.lesson + ':' + r.idx, p = rev.get(k);
    if (!p || String(r.due || '') < String(p.due || '')) rev.set(k, { ...r });
  }
  out.review = [...rev.values()];

  const changed = JSON.stringify(pick(out)) !== JSON.stringify(pick(a));
  return { state: out, changed };
}

const KEYS = ['lessons', 'notes', 'readDone', 'activity', 'xp', 'streak', 'review'];
function pick(s) { const o = {}; for (const k of KEYS) o[k] = s[k]; return o; }

/** Ringkas untuk pesan: berapa pelajaran selesai di `merged` tapi belum di `mine`. */
export function newlyDone(mine, merged) {
  const m = obj(obj(mine).lessons);
  return Object.entries(obj(obj(merged).lessons)).filter(([id, r]) => r && r.done && !(m[id] && m[id].done)).map(([id]) => id);
}
