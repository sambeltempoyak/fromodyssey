// Menggabungkan progres Belajar dari dua perangkat (HP + laptop) tanpa ada yang hilang.
// Murni (tanpa DOM/Drive), diuji di tests/sync-merge.test.mjs.
//
// Kenapa: progres disimpan per perangkat (localStorage) lalu dikirim utuh ke Drive (progress.json).
// Dulu yang terakhir menulis yang menang, jadi perangkat yang belum dipakai belajar (mis. laptop)
// bisa menimpa pelajaran yang diselesaikan di HP, dan Buku Perjalanan ditulis dari data yang basi.
// Sekarang bagian Belajar selalu DIGABUNG: pelajaran selesai di salah satu perangkat = selesai.
// Sejak 1.44 Koleksi juga: yang tertangkap di salah satu perangkat = miliknya.
import { gabung } from './koleksi.js';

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
  // (sejak 1.14 ada `upd` dalam ms, jadi dua perubahan di hari yang sama, mis. diskusi dengan Ngunguk & Cegu, tetap terurut)
  const nKey = v => String(obj(v).at || '') + '|' + String(Number(obj(v).upd) || 0).padStart(15, '0');
  const notes = { ...obj(a.notes) };
  for (const [k, v] of Object.entries(obj(b.notes))) {
    if (!notes[k] || nKey(v) > nKey(notes[k])) notes[k] = v;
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

  // koleksi: gabungan. a dan b masih keadaan sebelum digabung: perangkat yang belum punya catatannya dihitung dari pelajarannya sendiri
  const koleksi = gabung(a, b); if (koleksi) out.koleksi = koleksi;

  const changed = JSON.stringify(pick(out)) !== JSON.stringify(pick(a));
  return { state: out, changed };
}

const KEYS = ['lessons', 'notes', 'readDone', 'activity', 'xp', 'streak', 'review', 'koleksi'];
function pick(s) { const o = {}; for (const k of KEYS) o[k] = s[k]; return o; }

/** Ringkas untuk pesan: berapa pelajaran selesai di `merged` tapi belum di `mine`. */
export function newlyDone(mine, merged) {
  const m = obj(obj(mine).lessons);
  return Object.entries(obj(obj(merged).lessons)).filter(([id, r]) => r && r.done && !(m[id] && m[id].done)).map(([id]) => id);
}

/* ---------------------------------------------------------------------------------------------
 * Seluruh progres (bukan hanya Belajar), sejak 1.13.
 * Tiap bagian teratas (tracker, papers, seen, profile, tema, ...) punya cap waktu sendiri di
 * `stamps` (diisi save() di util.js hanya untuk bagian yang benar-benar berubah). Saat dua
 * perangkat bertemu lewat Drive, tiap bagian diambil dari sisi yang mengubahnya paling akhir.
 * Bagian Belajar tetap digabung seperti di atas. Tidak ada lagi "pakai versi mana?".
 * Data lama tanpa cap waktu: dibandingkan lewat updatedAt (perilaku lama).
 * ------------------------------------------------------------------------------------------- */
const META = new Set(['updatedAt', 'stamps']);
const LEARN = new Set(KEYS);
const stampOf = (s, k) => Number(obj(obj(s).stamps)[k]) || 0;
const clone = v => (v === undefined ? v : JSON.parse(JSON.stringify(v)));

/** Gabungkan seluruh `other` ke salinan `mine`. Mengembalikan {state, changed, keys}. */
export function mergeAll(mine, other) {
  const a = obj(mine), b = obj(other);
  if (!other || typeof other !== 'object') return { state: { ...a }, changed: false, keys: [] };
  const out = mergeLearning(a, b).state;
  const ua = Number(a.updatedAt) || 0, ub = Number(b.updatedAt) || 0;
  const stamps = { ...obj(a.stamps) };
  for (const k of Object.keys(b)) {
    if (META.has(k) || LEARN.has(k)) continue;
    const ta = stampOf(a, k), tb = stampOf(b, k);
    const otherWins = !(k in a) || (tb || ta ? tb > ta : ub > ua);
    if (otherWins) out[k] = clone(b[k]);
  }
  for (const [k, v] of Object.entries(obj(b.stamps))) stamps[k] = Math.max(Number(stamps[k]) || 0, Number(v) || 0);
  out.stamps = stamps;
  out.updatedAt = Math.max(ua, ub);
  const keys = [...new Set([...Object.keys(a), ...Object.keys(out)])]
    .filter(k => !META.has(k) && JSON.stringify(a[k]) !== JSON.stringify(out[k]));
  return { state: out, changed: keys.length > 0, keys };
}

/** Bagian mana yang berubah dibanding potret terakhir (dipakai save()). */
export function changedKeys(state, snap) {
  const out = [];
  for (const k of Object.keys(obj(state))) {
    if (META.has(k)) continue;
    const s = JSON.stringify(state[k]);
    if (snap[k] !== s) { out.push(k); snap[k] = s; }
  }
  return out;
}
export function snapshot(state) { const snap = {}; changedKeys(state, snap); return snap; }
