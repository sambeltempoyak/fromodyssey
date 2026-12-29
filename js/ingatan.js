// Ingatan Ngunguk & Cegu di Google Sheets (sejak 1.17; server: apps-script/Ingatan.gs, v6).
// 1. Dialog pojok dan fakta dibaca dari sheet, lalu menggantikan isi LINES/FACTS pustaka saat aplikasi berjalan (pustakanya tidak diedit).
// 2. Setelah progres terkirim ke Drive, jawaban esai dan pelajaran selesai disalin ke sheet supaya bisa dibaca orang.
// 3. Obrolan rahasia: disimpan di berkas terpisah, dan tidak ikut dikirim sebagai konteks obrolan biasa.
// Server lama (v5) tidak kenal aksi ini: semuanya diam-diam kembali ke bawaan.
import { LINES, FACTS } from '../lib/ngunguk-cegu/lines.js';
import { S } from './util.js';
import { call, connected } from './drive.js';
import { allLessons } from './tema.js';
import { noteContext } from './tanggap.js';
import { susunHafalan } from './hafalan.js';

const KEY = 'fromodyssey.ingatan';            // {at, dialog, kirim}
const KEY_RAHASIA = 'fromodyssey.rahasia';    // sidik pesan rahasia di perangkat ini (bukan isinya)
const KEY_LOKAL = 'fromodyssey.lokal';        // sidik pesan yang dijawab Bot (hafalan, js/obrol.js): tinggal di perangkat ini
const KEY_HAFAL = 'fromodyssey.hafalan';      // {at, pasangan, kenangan}: obrolan AI yang boleh dipakai Bot (js/hafalan.js)
const SEGAR = 10 * 60000, HAFAL_SEGAR = 60 * 60000;
const baca = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') || d; } catch (_) { return d; } };
const tulis = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
export const sidik = s => { let h = 5381; for (const c of String(s || '')) h = ((h * 33) ^ c.codePointAt(0)) >>> 0; return h.toString(36) + '.' + String(s || '').length; };

/* ---------- dialog ---------- */
const BAWAAN = JSON.parse(JSON.stringify({ L: LINES, F: FACTS }));
/** Semua tempat kalimat: [['ngunguk','greet.pagi',[...]], …]. */
export function daftarDialog(lines = BAWAAN.L) {
  const out = [];
  const jalan = (who, o, p) => { for (const k of Object.keys(o)) { if (Array.isArray(o[k])) out.push([who, p + k, o[k]]); else if (o[k] && typeof o[k] === 'object') jalan(who, o[k], p + k + '.'); } };
  for (const who of ['ngunguk', 'cegu']) jalan(who, lines[who], '');
  return out;
}
/** Isi yang ada di sheet menang; tempat yang kosong di sheet memakai kalimat bawaan. Kunci yang tidak dikenal diabaikan. */
export function terapkanDialog(d) {
  const bersih = a => (Array.isArray(a) ? a : []).filter(x => typeof x === 'string' && x.trim()).map(x => x.trim().slice(0, 400));
  for (const [who, kunci, asli] of daftarDialog()) {
    const milik = d && d[who], isi = bersih(milik && Object.hasOwn(milik, kunci) ? milik[kunci] : null);
    const p = kunci.split('.'), akhir = p.pop();
    p.reduce((o, k) => o[k], LINES[who])[akhir] = isi.length ? isi : asli.slice();
  }
  const f = bersih(d && d.fakta);
  FACTS.splice(0, FACTS.length, ...(f.length ? f : BAWAAN.F));
}
export async function muatDialog(paksa) {
  const c = baca(KEY, {});
  if (!connected() || (!paksa && Date.now() - (c.at || 0) < SEGAR)) return false;
  try {
    const j = await call('ingatan.dialog');
    if (!j || !j.dialog) return false;
    terapkanDialog(j.dialog);
    tulis(KEY, { ...baca(KEY, {}), at: Date.now(), dialog: j.dialog });
    return true;
  } catch (_) { tulis(KEY, { ...baca(KEY, {}), at: Date.now() }); return false; }   // server lama atau sedang luring: coba lagi nanti
}
/** Server sudah punya berkas rahasia terpisah? */
export const adaIngatan = () => !!baca(KEY, {}).dialog;

/* ---------- esai dan pelajaran ---------- */
export function ringkasan(st = S()) {
  const semua = new Map(allLessons().map(l => [l.id, l]));
  const esai = Object.entries(st.notes || {}).filter(([, n]) => n && String(n.text || '').trim()).map(([key, n]) => {
    const c = noteContext(key);
    return { key, at: n.at || '', unit: c.unit, judul: c.judul, q: c.q, jawab: String(n.text) };
  });
  const pelajaran = Object.entries(st.lessons || {}).filter(([, l]) => l && l.done).map(([id, l]) => {
    const x = semua.get(id);
    return { id, unit: x?.unit?.title || '', judul: x?.title || id, best: l.best ?? '', at: l.at || '' };
  });
  return { esai, pelajaran, xp: st.xp || 0, ulang: (st.review || []).length };
}
let mengirim = false;
export async function kirimRingkasan() {
  if (mengirim || !connected() || !adaIngatan()) return false;
  const r = ringkasan(), tanda = new Date().toDateString() + sidik(JSON.stringify(r));
  if (baca(KEY, {}).kirim === tanda) return false;
  mengirim = true;
  try { await call('ingatan.simpan', r); tulis(KEY, { ...baca(KEY, {}), kirim: tanda }); return true; }
  catch (_) { return false; } finally { mengirim = false; }
}

/* ---------- rahasia ---------- */
export function tandaiRahasia(teks) {
  const a = baca(KEY_RAHASIA, []); for (const t of teks) a.push(sidik(t));
  tulis(KEY_RAHASIA, a.slice(-200));
}
/** Buang pesan rahasia dari konteks obrolan biasa, dan pesan untuk Bot dari konteks apa pun. Diubah di tempat: layar Ngobrol memakai daftar yang sama untuk jalur suara.
 *  rahasiaJuga = false: giliran ini sendiri rahasia, jadi pesan rahasia sebelumnya boleh ikut (supaya jawabannya nyambung); yang untuk Bot tetap tidak. */
export function saringTurns(turns, rahasiaJuga = true) {
  const a = new Set([...(rahasiaJuga ? baca(KEY_RAHASIA, []) : []), ...baca(KEY_LOKAL, [])]);
  if (Array.isArray(turns) && a.size) turns.splice(0, turns.length, ...turns.filter(t => !a.has(sidik(t.text))));
  return turns;
}
/** Obrolan dengan Bot (hafalan) tidak dikirim ke mana pun. Sidiknya dicatat supaya nanti juga tidak terbawa sebagai konteks ke Gemini. */
export function tandaiLokal(teks) {
  const a = baca(KEY_LOKAL, []); for (const t of teks) a.push(sidik(t));
  tulis(KEY_LOKAL, a.slice(-240));
}
/** Jalan ke server obrolan untuk kedua layarnya (halaman #/ngobrol dan kotak obrolan di halaman depan): yang rahasia ditandai, konteksnya disaring. */
export const apiNgobrol = async (action, payload) => {
  const chat = action === 'ngobrol' || action === 'ngobrol.catat', rahasia = chat && payload.ingat === false;
  if (rahasia) { tandaiRahasia([payload.text]); saringTurns(payload.turns, false); }
  else if (chat) saringTurns(payload.turns);
  try {
    const r = await call(action, payload);
    if (action === 'memori.lupakan' && r && r.ok) { hapusHafalan(); muatHafalan(true); }
    if (rahasia && r && r.balasan) tandaiRahasia(r.balasan.map(b => b.teks));
    return r;
  } catch (e) { return { ok: false, error: e.message }; }
};
/* ---------- hafalan Bot ---------- */
let hafal = null;
/** Bahan yang siap dicari Bot; dari perangkat ini, jadi tetap ada tanpa internet. */
export const hafalan = () => hafal || (hafal = susunHafalan(baca(KEY_HAFAL, {})));
export function hapusHafalan() { hafal = null; try { localStorage.removeItem(KEY_HAFAL); } catch (_) {} }
export async function muatHafalan(paksa) {
  if (!connected() || (!paksa && Date.now() - (baca(KEY_HAFAL, {}).at || 0) < HAFAL_SEGAR)) return false;
  try { const j = await call('ingatan.hafalan'); if (!Array.isArray(j.pasangan)) return false; tulis(KEY_HAFAL, { at: Date.now(), pasangan: j.pasangan, kenangan: j.kenangan || [] }); hafal = null; return true; }
  catch (_) { return false; }      // server lama atau luring: pakai yang ada
}
/** Yang baru saja dijawab AI langsung bisa diingat Bot. Jangan dipanggil untuk pesan rahasia. */
export function tambahHafalan(q, balasan) {
  const d = baca(KEY_HAFAL, {}); if (!q || q.length > 240) return;
  d.pasangan = [{ at: Date.now(), q, b: balasan.slice(0, 3).map(x => ({ s: x.siapa, x: String(x.teks).slice(0, 320) })) }, ...(d.pasangan || [])].slice(0, 400); tulis(KEY_HAFAL, d); hafal = null;
}

/** Satu baris di bawah kotak obrolan: siapa yang menjawab, tokennya (↑ dikirim, ↓ dijawab), dan jatah Claude bulan ini. p = r.pakai dari server (apps-script/Claude.gs). */
export function kalimatPakai(p) {
  if (!p || !p.nama) return ''; const n = x => Number(x || 0).toLocaleString('id-ID');
  const token = p.masuk ? `↑${n(p.masuk)} ↓${n(p.keluar)} token` : p.total ? `${n(p.total)} token` : '';
  return [p.nama, token, kalimatJatah(p.bagian)].filter(Boolean).join(' · ');
}
export const kalimatJatah = b => typeof b !== 'number' ? '' : `${b > 0 && b < 1 ? '<1' : Math.round(b)}% jatah terpakai`;
export const daftarRahasia = () => call('rahasia.daftar').then(j => j.daftar || []);
export const izinkanRahasia = id => call('rahasia.izin', { id, on: true });

/* ---------- mulai ---------- */
export function startIngatan() {
  const c = baca(KEY, {}); if (c.dialog) terapkanDialog(c.dialog);
  const segarkan = () => muatDialog().then(() => kirimRingkasan());
  window.addEventListener('fromodyssey:pushed', () => { segarkan(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') muatDialog(); });
  return segarkan();
}
